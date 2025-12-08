from fastapi import FastAPI, UploadFile, File, HTTPException, WebSocket, WebSocketDisconnect
from ocr_service import OCRService
from ai_client import AIClient
from category_learner import CategoryLearner
from webrtc_handler import WebRTCHandler
import uvicorn
from dotenv import load_dotenv
import os
import asyncio
import json

import websockets

load_dotenv()

app = FastAPI()
ocr_service = OCRService()
ai_client = AIClient()
category_learner = CategoryLearner()
webrtc_handler = WebRTCHandler()

# Gemini Realtime configuration (fill these from your environment or Docker secrets)
GEMINI_REALTIME_URL = os.getenv("GEMINI_REALTIME_URL", "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContent")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or os.getenv("VERTEX_AI_KEY")

@app.get("/")
def read_root():
    return {"message": "AI Service is running"}

@app.post("/process_receipt")
async def process_receipt(file: UploadFile = File(...)):
    try:
        # Read file bytes
        contents = await file.read()
        
        # AI Analysis (Multimodal)
        structured_data = ai_client.analyze_receipt(contents, file.content_type or "image/jpeg")
        
        # Apply smart categorization
        if structured_data.get("merchant_name"):
            learned_category = category_learner.get_category(structured_data["merchant_name"])
            
            # Override item categories if we have a learned merchant category
            if learned_category != "Other" and structured_data.get("items"):
                for item in structured_data["items"]:
                    if not item.get("category") or item.get("category") == "Other":
                        item["category"] = learned_category
        
        return {
            "status": "success",
            "raw_text": "Multimodal analysis - no raw text",
            "data": structured_data
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/analyze_spending")
async def analyze_spending(data: dict):
    try:
        return ai_client.analyze_spending(data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/generate_goals")
async def generate_goals(data: dict):
    try:
        return ai_client.generate_goals(data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/predict_spending")
async def predict_spending(data: dict):
    try:
        return ai_client.predict_spending(data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.websocket("/ws/multimodal/{user_id}")
async def multimodal_assistant(websocket: WebSocket, user_id: int):
    """
    WebSocket endpoint for multimodal AI assistant
    Handles real-time video frames, audio chunks, and text messages
    
    Expected message formats:
    - {"type": "set_context", "user_data": {...}}
    - {"type": "process", "video_frame": "base64...", "audio_chunk": "base64...", "text": "..."}
    - {"type": "analyze_receipt", "image": "base64..."}
    - {"type": "reset"}
    """
    await webrtc_handler.handle_connection(websocket, user_id)


@app.websocket("/ws/assistant")
async def assistant_websocket(websocket: WebSocket):
    """
    Bidirectional streaming endpoint that proxies messages between the browser
    and the Gemini Realtime API.

    Design:
    - Browser opens WebSocket to /ws/assistant
    - Browser sends JSON messages of the form:
        { "type": "input_text", "text": "..." }
        { "type": "input_audio", "audio": "<base64-encoded-audio-chunk>" }
        { "type": "input_image", "image": "<base64-encoded-image-frame>" }
    - This server is responsible for translating those into the exact Gemini
      Realtime protocol messages and streaming responses back as JSON:
        { "type": "response_text", "text": "...", "final": false }
        { "type": "response_text", "text": "...", "final": true }

    NOTE: The exact Gemini Realtime WebSocket URL and message schema evolve.
    Fill in GEMINI_REALTIME_URL from the official docs and, if necessary,
    adapt the payloads in _forward_client_to_gemini and _forward_gemini_to_client.
    """
    await websocket.accept()

    if not GEMINI_REALTIME_URL or not GEMINI_API_KEY:
        # Fail fast if not configured
        await websocket.send_json({
            "type": "error",
            "message": "Gemini Realtime API is not configured on the server."
        })
        await websocket.close()
        return

    try:
        async with websockets.connect(
            GEMINI_REALTIME_URL,
            extra_headers={
                # Adjust header name according to Gemini Realtime docs if needed
                "Authorization": f"Bearer {GEMINI_API_KEY}",
            },
        ) as gemini_ws:

            async def _forward_client_to_gemini():
                try:
                    while True:
                        # Receive message from browser
                        msg = await websocket.receive()

                        if "text" in msg:
                            # Text frame from client
                            data = json.loads(msg["text"])
                            # TODO: translate this generic schema into Gemini's expected input event
                            await gemini_ws.send(json.dumps(data))
                        elif "bytes" in msg and msg["bytes"] is not None:
                            # Binary data (e.g., raw audio chunks)
                            # TODO: wrap in appropriate Gemini audio event if required
                            await gemini_ws.send(msg["bytes"])
                except WebSocketDisconnect:
                    # Client disconnected; close Gemini side as well
                    await gemini_ws.close()
                except Exception:
                    # Any other error: try to clean up but don't crash the server
                    await gemini_ws.close()

            async def _forward_gemini_to_client():
                try:
                    async for g_msg in gemini_ws:
                        # g_msg can be str (JSON) or bytes (audio/other data)
                        if isinstance(g_msg, (str, bytes)):
                            # For now, forward as-is, wrapping into JSON for the browser
                            if isinstance(g_msg, str):
                                try:
                                    parsed = json.loads(g_msg)
                                except json.JSONDecodeError:
                                    parsed = {"type": "raw_text", "text": g_msg}
                                await websocket.send_json(parsed)
                            else:
                                # Binary – send as base64-encoded payload
                                await websocket.send_bytes(g_msg)
                except Exception:
                    # If Gemini closes or errors out, we just stop sending more data
                    if websocket.application_state.value == "CONNECTED":
                        await websocket.close()

            await asyncio.gather(
                _forward_client_to_gemini(),
                _forward_gemini_to_client(),
            )

    finally:
        if websocket.application_state.value == "CONNECTED":
            await websocket.close()

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
