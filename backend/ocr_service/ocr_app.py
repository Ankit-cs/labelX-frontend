import io
import re
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

app = FastAPI(title="LabelX Offline OCR Microservice")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_ocr_engine = None


def _get_ocr():
    global _ocr_engine
    if _ocr_engine is None:
        from rapidocr_onnxruntime import RapidOCR
        _ocr_engine = RapidOCR()
    return _ocr_engine


def _preprocess(image_bytes: bytes) -> Image.Image:
    image = Image.open(io.BytesIO(image_bytes))
    try:
        image = ImageOps.exif_transpose(image)
    except Exception:
        pass
    if image.mode in ("RGBA", "LA", "P"):
        image = image.convert("RGB")
    max_dim = 2048
    if max(image.size) < 1500:
        scale = min(2.0, max_dim / max(image.size))
        image = image.resize((int(image.width * scale), int(image.height * scale)), Image.Resampling.LANCZOS)
    elif max(image.size) > max_dim:
        image.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    image = ImageEnhance.Contrast(image).enhance(1.25)
    image = image.filter(ImageFilter.UnsharpMask(radius=1.5, percent=130, threshold=3))
    return image


def _parse_ingredients(sanitized: str) -> list[str]:
    lower = sanitized.lower()
    match = re.search(r"\bingredients?\b\s*[:\-]?\s*", lower)
    if match:
        sub = sanitized[match.end():].lstrip(" :-\n")
        stop_words = [
            "directions", "warning", "caution", "manufactured by",
            "dist. by", "made in", "storage", "best before", "nutrition",
            "nutritional", "allergen", "net weight", "net vol",
        ]
        stop_idx = len(sub)
        for sw in stop_words:
            f_idx = sub.lower().find(sw)
            if 0 <= f_idx < stop_idx:
                stop_idx = f_idx
        ing_block = sub[:stop_idx].strip()
    else:
        ing_block = sanitized

    noise_patterns = re.compile(
        r"^(?:nutrients?|qty/?serving|energy|total\s*(?:carbohydrat\w*|sugar|fat)|added\s*sugar|"
        r"protein|saturated\s*fat|trans\s*fat|sodium\*?|duration\s*of\s*usage|storage|broken|"
        r"not\s*for\s*medicinal\s*use|\d+(?:\.\d+)?\s*(?:k?cal|g|mg|mcg|iu|%)\.?|"
        r"\d{4,}|.*(?:country|county)\s*of\s*origin.*|.*(?:lic|uc)\.?no.*|.*\+91.*|.*number.*)$",
        re.IGNORECASE,
    )
    items = []
    seen = set()
    for raw in re.split(r"[,;•\n]+", ing_block):
        cleaned = raw.strip(" .:-*•()")
        compact = re.sub(r"\s+", "", cleaned).lower()
        if len(cleaned) <= 2 or noise_patterns.match(cleaned) or noise_patterns.match(compact):
            continue
        if cleaned.lower() not in seen:
            seen.add(cleaned.lower())
            items.append(cleaned)
    return items


@app.get("/")
@app.get("/health")
def health():
    return {"status": "ok", "service": "labelx-ocr"}


@app.post("/extract-label")
async def extract_label(file: UploadFile = File(...)):
    try:
        content = await file.read()
        img = _preprocess(content)
        result, _ = _get_ocr()(np.array(img))
        lines = [item[1] for item in (result or []) if len(item) >= 2 and item[1]]
        raw_text = "\n".join(lines).strip()
        if not raw_text:
            raise RuntimeError("No text detected in image.")
        non_empty = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
        m_vol = re.search(r"\b(\d+(?:\.\d+)?\s*(?:ml|l|g|kg|oz|fl\.?\s*oz))\b", raw_text, re.IGNORECASE)
        return {
            "ok": True,
            "data": {
                "brand_name": (non_empty[0] if non_empty else "Offline OCR Brand")[:80],
                "product_name": (non_empty[1] if len(non_empty) >= 2 else (non_empty[0] if non_empty else "Offline OCR Product"))[:100],
                "net_volume": m_vol.group(1) if m_vol else None,
                "ingredients": _parse_ingredients(raw_text),
                "nutritional_info": {},
                "raw_text": raw_text,
                "ocr_engine": "offline_rapidocr_microservice",
                "from_cache": False,
            },
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
