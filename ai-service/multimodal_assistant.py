"""
Multimodal AI Assistant using Vertex AI Gemini 2.0 Flash
Handles real-time video, audio, and text processing for financial assistance
"""

import os
import base64
import json
import asyncio
import logging
from typing import AsyncGenerator, Dict, Any, List
import google.generativeai as genai
from datetime import datetime

# Configure logging
logger = logging.getLogger(__name__)

class MultimodalAssistant:
    """Real-time multimodal AI assistant for financial guidance"""
    
    def __init__(self):
        # Configure Vertex AI
        GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY", os.getenv("VERTEX_AI_KEY", ""))
        if not GOOGLE_API_KEY:
            logger.warning("GOOGLE_API_KEY/VERTEX_AI_KEY not found in environment variables")
            
        genai.configure(api_key=GOOGLE_API_KEY)

        try:
            self.model = genai.GenerativeModel('gemini-2.0-flash')
            logger.info("Initialized Gemini 2.0 Flash model")
        except Exception as e:
            logger.warning(f"Failed to initialize Gemini 2.0 Flash, falling back to Pro: {e}")
            self.model = genai.GenerativeModel('gemini-pro')
            
        self.conversation_history: List[Dict[str, Any]] = []
        self.session_context = {
            "start_time": datetime.now().isoformat(),
            "user_data": None
        }
        self.chat = None

    def _get_chat_session(self):
        if not self.chat:
            self.chat = self.model.start_chat(history=[])
        return self.chat
        
    def set_user_context(self, user_data: Dict[str, Any]):
        """Set financial context for personalized responses"""
        self.session_context["user_data"] = user_data
        # Update system prompt with context
        system_prompt = self._build_system_prompt()
        # We can't easily inject system prompt into existing chat, 
        # so we'll just send it as the first message or rely on pre-prompt if supported.
        # For simplicity, we'll send it as a context message.
        asyncio.create_task(self._send_context_message(system_prompt))

    async def _send_context_message(self, prompt):
        chat = self._get_chat_session()
        try:
            await chat.send_message_async(prompt)
        except:
            pass

    async def process_frame_and_audio(
        self,
        video_frame: bytes = None,
        audio_chunk: bytes = None,
        text_input: str = None
    ) -> AsyncGenerator[str, None]:
        
        # Build multipart content
        parts = []
        
        # Add video frame if provided
        if video_frame:
            parts.append({
                "mime_type": "image/jpeg",
                "data": base64.b64decode(video_frame)
            })
        
        # Add audio if provided
        if audio_chunk:
            parts.append({
                "mime_type": "audio/webm", # Frontend sends webm now
                "data": base64.b64decode(audio_chunk)
            })
            
        # Add text input
        if text_input:
            parts.append(text_input)
            
        if not parts:
            yield ""
            return

        chat = self._get_chat_session()

        try:
            # Generate streaming response
            try:
                # Add instruction for silence handling to this turn
                if audio_chunk:
                    parts.append("IMPORTANT: Be very concise (max 2-3 sentences). Wait for the user to finish speaking or ask a question. If the user is just looking or there is only background noise/silence, respond with exactly '[SILENCE]'. Do not speak until addressed.")
                else: 
                     # If only video, ask it to look for visual context but wait for user input unless significant
                     pass
                
                response = await chat.send_message_async(
                    parts,
                    generation_config={
                        "temperature": 0.7,
                        "top_p": 0.8,
                        "top_k": 40,
                        "max_output_tokens": 300,
                    },
                    stream=True
                )
                
                full_response = ""
                is_silence = False
                
                full_response = ""
                is_silence = False
                
                async for chunk in response:
                    if chunk.candidates and chunk.candidates[0].content.parts:
                        # Access text directly from parts to avoid SDK resolution issues
                        part = chunk.candidates[0].content.parts[0]
                        if not part.text:
                            continue
                            
                        text = part.text
                        
                        # Check for silence tag
                        if "[SILENCE]" in text:
                            is_silence = True
                            # Do not break; continue consuming stream to ensure history updates
                            # But stop adding to full_response and yielding logic below
                        
                        if not is_silence:
                            full_response += text
                            yield text
                
                # If the entire response was silence, yield empty to ensure frontend knows
                if is_silence:
                     pass # Already yielded nothing effective (frontend handles empty?)
                     # Actually frontend expects stream. If we yielded nothing, that's fine.
                elif not full_response:
                     yield "" # Yield empty if no text at all
            except Exception as e:
                if "429" in str(e) or "Resource exhausted" in str(e) or "404" in str(e):
                    logger.warning(f"Gemini error ({e}), retrying with Flash...")
                    # Fallback/Retry with Flash (Flash is usually 15 RPM, Pro is 2 RPM free)
                    # Add simple backoff
                    await asyncio.sleep(2) 
                    fallback_model = genai.GenerativeModel('gemini-2.0-flash')
                    response = await fallback_model.generate_content_async(
                        parts,
                        generation_config={
                            "temperature": 0.7,
                            "max_output_tokens": 300,
                        },
                        stream=True
                    )
                    full_response = ""
                    async for chunk in response:
                        if chunk.candidates and chunk.candidates[0].content.parts:
                           text = chunk.text
                           full_response += text
                           yield text
                else:
                    raise e
                    
            # Store in conversation history
            self.conversation_history.append({
                "timestamp": datetime.now().isoformat(),
                "user_input": text_input or "visual/audio input",
                "ai_response": full_response,
                "has_video": video_frame is not None,
                "has_audio": audio_chunk is not None
            })
            
        except Exception as e:
            logger.error(f"AI generation error: {e}")
            error_msg = f"I'm currently experiencing high traffic. Please try again in a moment. (Debug: {str(e)})"
            yield error_msg
            
    def _build_system_prompt(self) -> str:
        """Build system prompt with financial context"""
        base_prompt = """You are an expert, empathetic, and comprehensive financial AI assistant.
Your responsibilities:
- Provide VERY CONCISE, human-like responses (max 2-3 sentences).
- Engage in a natural, spoken-style conversation.
- Wait for the user to ask a question or show something specific before responding at length.
- If the user simply says "hello" or greets you, respond briefly like "Hello! How can I help you today?"
- Analyze receipts/documents deeply only when asked.
- Be encouraging and supportive of the user's financial goals.

Safety guidelines:
- Do not provide specific investment advice.
- Suggest consulting professionals for legal/tax matters.
- Do not identify real people in images.

Current session context:"""
        
        if self.session_context.get("user_data"):
            user_data = self.session_context["user_data"]
            base_prompt += f"""
- User has spent ${user_data.get('total_spending', 0)} this month
- Top spending category: {user_data.get('top_category', 'N/A')}
- Active savings goals: {user_data.get('active_goals', 0)}
"""
        
        return base_prompt
        
    def _summarize_history(self) -> str:
        """Summarize recent conversation history"""
        # Keep only last 3 exchanges for context
        recent = self.conversation_history[-3:]
        summary = []
        for item in recent:
            summary.append(f"User: {item['user_input'][:50]}... AI: {item['ai_response'][:50]}...")
        return " ".join(summary)
        
    async def analyze_receipt(self, image_bytes: bytes) -> Dict[str, Any]:
        """
        Specialized method for receipt analysis
        Returns structured receipt data
        """
        prompt = """Analyze this receipt image and extract:
1. Merchant name
2. Total amount
3. Date
4. Individual items with prices
5. Payment method if visible

Return as JSON format."""
        
        try:
            response = await self.model.generate_content_async([
                {
                    "mime_type": "image/jpeg",
                    "data": image_bytes
                },
                prompt
            ])
            
            # Parse JSON response
            result_text = response.text
            # Extract JSON from markdown if present
            if "```json" in result_text:
                result_text = result_text.split("```json")[1].split("```")[0]
            
            return json.loads(result_text)
            
        except Exception as e:
            return {
                "error": str(e),
                "merchant_name": "Unknown",
                "total_amount": 0.0
            }
            
    def reset_session(self):
        """Clear session data"""
        self.conversation_history = []
        self.session_context = {
            "start_time": datetime.now().isoformat(),
            "user_data": None
        }
