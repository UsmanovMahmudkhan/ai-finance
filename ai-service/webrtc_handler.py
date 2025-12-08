from fastapi import WebSocket, WebSocketDisconnect
import logging
from multimodal_assistant import MultimodalAssistant

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class WebRTCHandler:
    """Handles WebRTC media streams and AI processing"""
    
    def __init__(self):
        self.active_sessions: dict[str, MultimodalAssistant] = {}
        
    async def handle_connection(self, websocket: WebSocket, user_id: int):
        """
        Handle WebSocket connection for a user session
        """
        await websocket.accept()
        
        # Create new assistant instance for this session
        session_id = f"user_{user_id}_{id(websocket)}"
        logger.info(f"New session started: {session_id}")
        
        try:
            assistant = MultimodalAssistant()
            self.active_sessions[session_id] = assistant
            
            # Send welcome message
            await websocket.send_json({
                "type": "connected",
                "session_id": session_id,
                "message": "Multimodal AI assistant connected!"
            })
            
            while True:
                # Receive message from client
                data = await websocket.receive_json()
                message_type = data.get("type")
                # Reduce log noise for periodic video frames
                if message_type != "process" or (message_type == "process" and "text" in data):
                     logger.info(f"Received message type: {message_type} for session {session_id}")

                
                if message_type == "set_context":
                    # Set user financial context
                    user_data = data.get("user_data", {})
                    assistant.set_user_context(user_data)
                    await websocket.send_json({
                        "type": "context_set",
                        "message": "Financial context updated"
                    })
                    
                elif message_type == "process":
                    # Process multimodal input
                    video_frame = data.get("video_frame")  # Base64 encoded
                    audio_chunk = data.get("audio_chunk")  # Base64 encoded
                    text_input = data.get("text")
                    
                    # Indicate processing started
                    await websocket.send_json({
                        "type": "processing",
                        "message": "Analyzing..."
                    })
                    
                    if text_input:
                        logger.info(f"Processing text input: {text_input}")
                    
                    # Stream AI response
                    chunk_count = 0
                    try:
                        async for chunk in assistant.process_frame_and_audio(
                            video_frame=video_frame,
                            audio_chunk=audio_chunk,
                            text_input=text_input
                        ):
                            chunk_count += 1
                            # logger.info(f"Sending chunk {chunk_count}: {chunk[:20]}...") 
                            await websocket.send_json({
                                "type": "response_chunk",
                                "text": chunk
                            })
                    except Exception as process_err:
                        logger.error(f"Error calling process_frame_and_audio: {process_err}", exc_info=True)
                        await websocket.send_json({
                             "type": "error",
                             "message": f"Processing error: {str(process_err)}"
                        })
                    
                    logger.info(f"Response complete, sent {chunk_count} chunks")
                    # Indicate completion
                    await websocket.send_json({
                        "type": "response_complete"
                    })
                    
                elif message_type == "analyze_receipt":
                    # Specialized receipt analysis
                    image_data = data.get("image")
                    if image_data:
                        image_bytes = base64.b64decode(image_data)
                        result = await assistant.analyze_receipt(image_bytes)
                        await websocket.send_json({
                            "type": "receipt_analysis",
                            "data": result
                        })
                        
                elif message_type == "reset":
                    # Reset conversation
                    assistant.reset_session()
                    await websocket.send_json({
                        "type": "reset_complete",
                        "message": "Session reset"
                    })
                    
                elif message_type == "ping":
                    # Keepalive
                    await websocket.send_json({"type": "pong"})
                    
        except WebSocketDisconnect:
            logger.info(f"WebSocket disconnected for session {session_id}")
        except Exception as e:
            logger.error(f"WebSocket error for session {session_id}: {e}", exc_info=True)
            try:
                await websocket.send_json({
                    "type": "error",
                    "message": f"Internal server error: {str(e)}"
                })
            except:
                pass
        finally:
            # Cleanup session
            if session_id in self.active_sessions:
                del self.active_sessions[session_id]
            # Only close if not already closed
            try:
                if websocket.client_state.name != "DISCONNECTED":
                    await websocket.close()
            except Exception as e:
                logger.error(f"Error closing websocket: {e}")
            
    def get_active_session_count(self) -> int:
        """Get number of active sessions"""
        return len(self.active_sessions)
