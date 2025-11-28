from fastapi import FastAPI, UploadFile, File, HTTPException
from ocr_service import OCRService
from ai_client import AIClient
import uvicorn
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()
ocr_service = OCRService()
ai_client = AIClient()

@app.get("/")
def read_root():
    return {"message": "AI Service is running"}

@app.post("/process_receipt")
async def process_receipt(file: UploadFile = File(...)):
    try:
        # 1. OCR
        raw_text = await ocr_service.extract_text(file)
        
        # 2. AI Analysis
        structured_data = ai_client.analyze_receipt(raw_text)
        
        return {
            "status": "success",
            "raw_text": raw_text,
            "data": structured_data
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
