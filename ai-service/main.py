from fastapi import FastAPI, UploadFile, File, HTTPException
from ocr_service import OCRService
from ai_client import AIClient
from category_learner import CategoryLearner
import uvicorn
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()
ocr_service = OCRService()
ai_client = AIClient()
category_learner = CategoryLearner()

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

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
