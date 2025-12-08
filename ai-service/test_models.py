
import google.generativeai as genai
import os
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("GOOGLE_API_KEY", os.getenv("VERTEX_AI_KEY"))
genai.configure(api_key=api_key)

models_to_test = [
    "gemini-2.0-flash",
    "gemini-2.0-flash-exp",
    "gemini-1.5-flash",
    "gemini-pro",
    "gemini-pro-latest",
    "gemini-flash-latest"
]

print(f"Testing models with key: {api_key[:5]}...")

for model_name in models_to_test:
    print(f"\nTesting {model_name}...")
    try:
        model = genai.GenerativeModel(model_name)
        response = model.generate_content("Hello, can you hear me?")
        print(f"SUCCESS: {model_name}")
    except Exception as e:
        print(f"FAILED: {model_name} - {str(e)}")
