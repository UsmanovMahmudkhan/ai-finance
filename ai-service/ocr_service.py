import cv2
import pytesseract
import numpy as np
from fastapi import UploadFile

class OCRService:
    def __init__(self):
        # Ensure tesseract is in path or configured
        pass

    async def extract_text(self, file: UploadFile) -> str:
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        # Preprocessing
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        # Denoising
        denoised = cv2.fastNlMeansDenoising(gray)
        # Thresholding
        _, thresh = cv2.threshold(denoised, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

        # Extraction
        text = pytesseract.image_to_string(thresh)
        return text
