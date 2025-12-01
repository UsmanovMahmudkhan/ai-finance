import google.generativeai as genai
import os
import json
from typing import Dict, Any

class AIClient:
    def __init__(self):
        api_key = os.getenv("GOOGLE_API_KEY")
        if not api_key:
            print("Warning: GOOGLE_API_KEY not set")
        else:
            genai.configure(api_key=api_key)
            try:
                print("Listing available models:")
                for m in genai.list_models():
                    if 'generateContent' in m.supported_generation_methods:
                        print(f" - {m.name}")
            except Exception as e:
                print(f"Error listing models: {e}")
            self.model = genai.GenerativeModel('gemini-2.0-flash')

    def analyze_receipt(self, ocr_text: str) -> Dict[str, Any]:
        prompt = f"""
        Analyze the following receipt text and extract structured data in JSON format.
        Fields required: merchant_name, date (YYYY-MM-DD), total_amount (number), currency, 
        items (list of objects with description, quantity, unit_price, category).
        
        For category, choose from: Food, Transport, Utilities, Entertainment, Shopping, Health, Other.

        Receipt Text:
        {ocr_text}
        
        Return ONLY valid JSON.
        """
        
        try:
            response = self.model.generate_content(prompt)
            # Basic cleanup to ensure JSON
            text = response.text.strip()
            if text.startswith("```json"):
                text = text[7:-3]
            return json.loads(text)
        except Exception as e:
            print(f"AI Error: {e}")
            return {
                "merchant_name": "Unknown",
                "date": None,
                "total_amount": 0.0,
                "items": []
            }
