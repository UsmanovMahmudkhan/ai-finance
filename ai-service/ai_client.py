import google.generativeai as genai
import os
import json
import time
import logging
from typing import Dict, Any, List, Union

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class AIClient:
    def __init__(self):
        # Try to find any valid API key
        api_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY") or os.getenv("VERTEX_AI_KEY")
        if not api_key:
            logger.warning("GOOGLE_API_KEY not set")
        else:
            genai.configure(api_key=api_key)
            try:
                # Just log on init, don't fail
                logger.info("AI Client initialized")
            except Exception as e:
                logger.error(f"Error initializing AI Client: {e}")

        # Models to try in order of preference (speed -> quality fallback)
        self.models = [
            'gemini-2.5-flash',      # Fastest, newest
            'gemini-2.0-flash-lite', # Fast fallback
            'gemini-2.0-flash',      # Standard
            'gemini-flash-latest',   # Alias fallback
        ]

    def _clean_json_text(self, text: str) -> str:
        """Clean markdown JSON formatting from text"""
        text = text.strip()
        if text.startswith("```json"):
            text = text[7:]
        elif text.startswith("```"):
            text = text[3:]
        
        if text.endswith("```"):
            text = text[:-3]
            
        return text.strip()

    def _generate_with_fallback(self, content: Union[str, List[Any]], retries_per_model: int = 1) -> Dict[str, Any]:
        """
        Generate content trying multiple models in sequence if rate limits are hit.
        Returns parsed JSON or raises exception.
        """
        last_error = None

        for model_name in self.models:
            logger.info(f"Attempting generation with model: {model_name}")
            model = genai.GenerativeModel(model_name)
            
            for attempt in range(retries_per_model + 1):
                try:
                    response = model.generate_content(content)
                    
                    # Parse JSON
                    text = self._clean_json_text(response.text)
                    return json.loads(text)
                    
                except Exception as e:
                    error_str = str(e)
                    logger.warning(f"Error with {model_name} (Attempt {attempt+1}): {error_str}")
                    
                    # Check for rate limit or quota errors
                    if "429" in error_str or "Resource exhausted" in error_str or "Quota exceeded" in error_str:
                        if attempt < retries_per_model:
                            time.sleep(2) # Brief wait before retry on same model
                            continue
                        else:
                            # Move to next model
                            break 
                    else:
                        # Non-retriable error (like JSON decode error on bad output), try next model maybe?
                        # For now, treat as failure of this model
                        last_error = e
                        break
        
        # If we get here, all models failed
        logger.error("All models failed to generate content")
        raise last_error or Exception("Failed to generate content with any model")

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
        
        image_part = {
            "mime_type": mime_type,
            "data": image_data
        }
        
        try:
            return self._generate_with_fallback([prompt, image_part])
        except Exception as e:
            logger.error(f"Receipt Analysis Failed: {e}")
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
            return self._generate_with_fallback(prompt)
        except Exception as e:
            logger.error(f"Spending Analysis Failed: {e}")
            return {
                "tips": ["Track your expenses regularly.", "Set a budget for each category.", "Avoid impulse buying."],
                "analysis": "Unable to generate specific analysis at this time due to high service load."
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
            return self._generate_with_fallback(prompt)
        except Exception as e:
            logger.error(f"Goal Generation Failed: {e}")
            return {
                "goals": [
                    {"title": "Reduce Food Spending", "targetAmount": 100.0, "category": "Food", "deadline": "2025-03-01"},
                    {"title": "Save on Shopping", "targetAmount": 150.0, "category": "Shopping", "deadline": "2025-04-01"},
                    {"title": "Cut Entertainment Costs", "targetAmount": 75.0, "category": "Entertainment", "deadline": "2025-05-01"}
                ]
            }

    def predict_spending(self, historical_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Predict future spending based on historical transaction data.
        Uses time-series analysis and AI to forecast spending patterns.
        """
        prompt = f"""
        You are a financial data analyst specializing in spending predictions.
        
        Analyze the following historical spending data and predict future spending for the next 3-6 months.
        
        Historical Data:
        {json.dumps(historical_data, indent=2)}
        
        For each category, analyze:
        1. Historical trends (increasing, decreasing, stable)
        2. Seasonal patterns
        3. Average monthly spending
        4. Volatility/consistency
        
        Generate predictions for the next 6 months with:
        - Predicted amount for each month
        - Confidence level (high/medium/low)
        - Trend direction (up/down/stable)
        - Key insights about the prediction
        
        Return JSON format:
        {{
            "predictions": [
                {{
                    "month": "2025-01",
                    "category": "Food",
                    "predicted_amount": 450.0,
                    "confidence": "high",
                    "trend": "stable",
                    "lower_bound": 400.0,
                    "upper_bound": 500.0
                }},
                // ... more predictions for different categories and months
            ],
            "overall_insights": [
                "Your food spending has been consistent at around $450/month",
                "Transport costs are trending upward, expect 10% increase",
                "Shopping spending shows high volatility"
            ],
            "total_predicted": {{
                "2025-01": 1200.0,
                "2025-02": 1250.0,
                // ... next 6 months
            }}
        }}
        
        Base predictions on actual historical patterns. Be realistic and data-driven.
        """
        
        try:
            result = self._generate_with_fallback(prompt)
            # Add simple statistical predictions as fallback/enhancement if needed
            result = self._enhance_predictions_with_stats(historical_data, result)
            return result
        except Exception as e:
            logger.error(f"AI Prediction Error: {e}")
            # Fallback to simple statistical prediction
            return self._simple_statistical_prediction(historical_data)
    
    def _enhance_predictions_with_stats(self, historical_data: Dict[str, Any], ai_predictions: Dict[str, Any]) -> Dict[str, Any]:
        """Enhance AI predictions with statistical analysis"""
        # This adds a layer of statistical validation to AI predictions
        # For now, just return AI predictions as-is
        return ai_predictions
    
    def _simple_statistical_prediction(self, historical_data: Dict[str, Any]) -> Dict[str, Any]:
        """Fallback: Simple moving average prediction"""
        from datetime import datetime, timedelta
        from collections import defaultdict
        
        # Parse historical data
        category_spending = defaultdict(list)
        
        if 'monthly_spending' in historical_data:
            for month_data in historical_data['monthly_spending']:
                if 'category_breakdown' in month_data:
                    for cat_data in month_data['category_breakdown']:
                        category_spending[cat_data['category']].append(float(cat_data['total']))
        
        # Generate predictions
        predictions = []
        total_predicted = {}
        
        current_date = datetime.now()
        
        for i in range(6):
            future_month = (current_date + timedelta(days=30 * (i + 1))).strftime("%Y-%m")
            month_total = 0
            
            for category, amounts in category_spending.items():
                if amounts:
                    avg = sum(amounts) / len(amounts)
                    # Simple trend calculation
                    if len(amounts) >= 2:
                        recent_avg = sum(amounts[-2:]) / 2
                        trend = "up" if recent_avg > avg else "down" if recent_avg < avg else "stable"
                    else:
                        trend = "stable"
                    
                    predictions.append({
                        "month": future_month,
                        "category": category,
                        "predicted_amount": round(avg, 2),
                        "confidence": "medium",
                        "trend": trend,
                        "lower_bound": round(avg * 0.8, 2),
                        "upper_bound": round(avg * 1.2, 2)
                    })
                    month_total += avg
            
            total_predicted[future_month] = round(month_total, 2)
        
        return {
            "predictions": predictions,
            "overall_insights": [
                "Predictions based on historical averages (Fallback Mode)",
                "Consider seasonal variations in your spending",
                "Track actual vs predicted to improve accuracy"
            ],
            "total_predicted": total_predicted
        }

