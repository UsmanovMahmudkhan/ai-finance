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

    def analyze_receipt(self, image_data: bytes, mime_type: str = "image/jpeg") -> Dict[str, Any]:
        prompt = """
        Analyze the provided receipt image and extract structured data in JSON format.
        Fields required: merchant_name, date (YYYY-MM-DD), total_amount (number), currency, 
        items (list of objects with description, quantity, unit_price, category).
        
        SMART CATEGORIZATION RULES:
        - Food: Restaurants, cafes, grocery stores, food delivery (e.g., McDonald's, Starbucks, Whole Foods, Uber Eats)
        - Transport: Gas stations, parking, public transit, ride-sharing (e.g., Shell, Uber, Lyft, Metro)
        - Utilities: Electric, water, internet, phone bills (e.g., AT&T, Comcast, PG&E)
        - Entertainment: Movies, streaming, games, concerts (e.g., Netflix, AMC, Spotify)
        - Shopping: Clothing, electronics, general retail (e.g., Amazon, Target, Best Buy, H&M)
        - Health: Pharmacy, medical, fitness (e.g., CVS, Walgreens, Planet Fitness)
        - Other: Anything that doesn't fit above categories
        
        IMPORTANT: Use the merchant name to intelligently determine the most likely category for each item.
        For example, if the merchant is "Starbucks", all items should be categorized as "Food".
        If the merchant is "Shell" or "Chevron", items should be "Transport".

        Return ONLY valid JSON.
        """
        
        try:
            image_part = {
                "mime_type": mime_type,
                "data": image_data
            }
            
            response = self.model.generate_content([prompt, image_part])
            
            # Basic cleanup to ensure JSON
            text = response.text.strip()
            if text.startswith("```json"):
                text = text[7:-3]
            elif text.startswith("```"):
                text = text[3:-3]
                
            return json.loads(text)
        except Exception as e:
            print(f"AI Error: {e}")
            return {
                "merchant_name": "Unknown",
                "date": None,
                "total_amount": 0.0,
                "items": []
            }

    def analyze_spending(self, spending_data: Dict[str, Any]) -> Dict[str, Any]:
        prompt = f"""
        You are a financial advisor. Analyze the following spending data and provide 3 specific, actionable tips to save money.
        
        Spending Data:
        {json.dumps(spending_data, indent=2)}
        
        Return the response in this JSON format:
        {{
            "tips": [
                "Tip 1...",
                "Tip 2...",
                "Tip 3..."
            ],
            "analysis": "Brief summary of the financial health..."
        }}
        """
        
        try:
            response = self.model.generate_content(prompt)
            text = response.text.strip()
            if text.startswith("```json"):
                text = text[7:-3]
            elif text.startswith("```"):
                text = text[3:-3]
            return json.loads(text)
        except Exception as e:
            print(f"AI Error: {e}")
            return {
                "tips": ["Track your expenses regularly.", "Set a budget for each category.", "Avoid impulse buying."],
                "analysis": "Unable to generate specific analysis at this time."
            }

    def generate_goals(self, spending_data: Dict[str, Any]) -> Dict[str, Any]:
        prompt = f"""
        You are a financial advisor. Based on the following spending data, generate 3 personalized savings goals.
        
        Spending Data:
        {json.dumps(spending_data, indent=2)}
        
        For each goal, provide:
        - title: A motivating goal name
        - targetAmount: Realistic savings target based on their spending
        - category: Which spending category to reduce (Food, Transport, Shopping, etc.)
        - deadline: Suggested deadline (YYYY-MM-DD format, 1-6 months from now)
        
        Return JSON format:
        {{
            "goals": [
                {{"title": "...", "targetAmount": 100.0, "category": "Food", "deadline": "2025-03-01"}},
                {{"title": "...", "targetAmount": 200.0, "category": "Shopping", "deadline": "2025-04-01"}},
                {{"title": "...", "targetAmount": 150.0, "category": "Entertainment", "deadline": "2025-05-01"}}
            ]
        }}
        """
        
        try:
            response = self.model.generate_content(prompt)
            text = response.text.strip()
            if text.startswith("```json"):
                text = text[7:-3]
            elif text.startswith("```"):
                text = text[3:-3]
            return json.loads(text)
        except Exception as e:
            print(f"AI Error: {e}")
            return {
                "goals": [
                    {"title": "Reduce Food Spending", "targetAmount": 100.0, "category": "Food", "deadline": "2025-03-01"},
                    {"title": "Save on Shopping", "targetAmount": 150.0, "category": "Shopping", "deadline": "2025-04-01"},
                    {"title": "Cut Entertainment Costs", "targetAmount": 75.0, "category": "Entertainment", "deadline": "2025-05-01"}
                ]
            }

