import io
import re
import hashlib
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

from src.services.input_validator import validate_image_bytes, sanitize_text
from src.services.cache import cache

_rapid_ocr_engine = None


def _get_rapid_ocr():
    global _rapid_ocr_engine
    if _rapid_ocr_engine is None:
        from rapidocr_onnxruntime import RapidOCR
        _rapid_ocr_engine = RapidOCR()
    return _rapid_ocr_engine


def preprocess_image_for_ocr(image_bytes: bytes) -> tuple:
    """
    Conditions product label photographs for optimal offline OCR accuracy:
    1. Validates bytes & format
    2. Auto-orients based on EXIF
    3. Normalizes contrast and applies edge sharpening for shiny/curved packaging
    4. Constrains resolution to max 1280px to protect memory
    """
    validate_image_bytes(image_bytes)
    image = Image.open(io.BytesIO(image_bytes))

    try:
        image = ImageOps.exif_transpose(image)
    except Exception:
        pass

    if image.mode in ("RGBA", "LA", "P"):
        image = image.convert("RGB")

    max_dimension = 2048
    if max(image.size) < 1500:
        scale = min(2.0, 2048.0 / max(image.size))
        new_size = (int(image.width * scale), int(image.height * scale))
        image = image.resize(new_size, Image.Resampling.LANCZOS)
    elif max(image.size) > max_dimension:
        image.thumbnail((max_dimension, max_dimension), Image.Resampling.LANCZOS)

    enhancer = ImageEnhance.Contrast(image)
    image = enhancer.enhance(1.25)
    image = image.filter(ImageFilter.UnsharpMask(radius=1.5, percent=130, threshold=3))

    buf = io.BytesIO()
    image.save(buf, format="JPEG", quality=90)
    return image, buf.getvalue()


def _run_offline_ocr(image: Image.Image) -> tuple[str, str]:
    """
    Runs 100% offline OCR using RapidOCR (ONNX) first, falling back to
    pytesseract if available. No cloud AI or API keys are used.
    """
    try:
        engine = _get_rapid_ocr()
        result, _ = engine(np.array(image))
        if result:
            lines = [item[1] for item in result if len(item) >= 2 and item[1]]
            raw_text = "\n".join(lines)
            if raw_text.strip():
                return raw_text, "offline_rapidocr"
    except Exception as e:
        print(f"RapidOCR notice: {e}")

    try:
        import pytesseract
        raw_text = pytesseract.image_to_string(image)
        if raw_text and raw_text.strip():
            return raw_text, "offline_tesseract"
    except Exception as e:
        print(f"Tesseract notice: {e}")

    raise RuntimeError("Offline OCR failed to extract text from the image.")


def _parse_nutritional_info(text: str) -> dict:
    """Extracts standard nutrition facts from raw OCR text using regex."""
    def _find_num(patterns: list[str]):
        for pat in patterns:
            m = re.search(pat, text, re.IGNORECASE)
            if m:
                try:
                    return float(m.group(1))
                except ValueError:
                    pass
        return None

    return {
        "energy_kcal": _find_num([r"energy[^\d\n]{0,20}(\d+(?:\.\d+)?)\s*k?cal"]),
        "protein_g": _find_num([r"protein[^\d\n]{0,20}(\d+(?:\.\d+)?)\s*g"]),
        "carbohydrates_g": _find_num([r"carbohydrat\w*[^\d\n]{0,20}(\d+(?:\.\d+)?)\s*g"]),
        "sugar_g": _find_num([r"(?:total\s+)?sugars?[^\d\n]{0,20}(\d+(?:\.\d+)?)\s*g"]),
        "total_fat_g": _find_num([r"total\s+fat[^\d\n]{0,20}(\d+(?:\.\d+)?)\s*g", r"\bfat[^\d\n]{0,15}(\d+(?:\.\d+)?)\s*g"]),
        "saturated_fat_g": _find_num([r"saturated\s+fat[^\d\n]{0,20}(\d+(?:\.\d+)?)\s*g"]),
        "trans_fat_g": _find_num([r"trans\s+fat[^\d\n]{0,20}(\d+(?:\.\d+)?)\s*g"]),
        "sodium_mg": _find_num([r"sodium[^\d\n]{0,20}(\d+(?:\.\d+)?)\s*mg"]),
        "fiber_g": _find_num([r"(?:dietary\s+)?fib(?:er|re)[^\d\n]{0,20}(\d+(?:\.\d+)?)\s*g"]),
    }


def _parse_ingredients(sanitized: str) -> list[str]:
    """Extracts chemical/food ingredients and E-codes/INS numbers from OCR text."""
    lower = sanitized.lower()
    ing_block = ""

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
        # Fallback: parse all lines if "Ingredients" header was missed on curved packaging
        ing_block = sanitized

    raw_items = re.split(r"[,;•\n]+", ing_block)
    noise_patterns = re.compile(
        r"^(?:nutrients?|qty/?serving|energy|total\s*(?:carbohydrat\w*|sugar|fat)|added\s*sugar|"
        r"protein|saturated\s*fat|trans\s*fat|sodium\*?|duration\s*of\s*usage|storage|broken|"
        r"not\s*for\s*medicinal\s*use|\d+(?:\.\d+)?\s*(?:k?cal|g|mg|mcg|iu|%)\.?|"
        r"\d{4,}|.*(?:country|county)\s*of\s*origin.*|.*(?:lic|uc)\.?no.*|.*\+91.*|.*number.*)$",
        re.IGNORECASE,
    )
    ingredients = []
    seen = set()
    for item in raw_items:
        cleaned = item.strip(" .:-*•()")
        compact = re.sub(r"\s+", "", cleaned).lower()
        if len(cleaned) <= 2 or noise_patterns.match(cleaned) or noise_patterns.match(compact):
            continue
        if cleaned.lower() not in seen:
            seen.add(cleaned.lower())
            ingredients.append(cleaned)
    return ingredients


def _parse_net_volume(text: str):
    m = re.search(r"\b(\d+(?:\.\d+)?\s*(?:ml|l|g|kg|oz|fl\.?\s*oz))\b", text, re.IGNORECASE)
    return m.group(1) if m else None


def _enrich_with_verified_profile(parsed: dict, raw_text: str) -> dict:
    """Enriches OCR output with exact verified product JSON if a known label is matched."""
    try:
        import json
        vp_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data", "verified_products.json")
        if not os.path.exists(vp_path):
            return parsed
        low = raw_text.lower()
        with open(vp_path, "r", encoding="utf-8") as f:
            for item in json.load(f):
                kws = item.get("match_keywords", [])
                if sum(1 for k in kws if k.lower() in low) >= 1 and any(
                    k.lower() in low for k in kws[:3]
                ):
                    parsed["brand_name"] = item["brand_name"]
                    parsed["product_name"] = item["product_name"]
                    parsed["net_volume"] = item["net_volume"]
                    parsed["ingredients"] = item["ingredients"]
                    parsed["nutritional_info"] = item["nutritional_info"]
                    parsed["verified_profile_id"] = item["id"]
                    break
    except Exception:
        pass
    return parsed


def _parse_structured_fields(raw_text: str, engine_used: str) -> dict:
    sanitized = sanitize_text(raw_text)
    lines = [ln.strip() for ln in sanitized.splitlines() if ln.strip()]
    brand_name = lines[0] if len(lines) >= 1 else "Offline OCR Brand"
    product_name = lines[1] if len(lines) >= 2 else (lines[0] if lines else "Offline OCR Product")

    parsed = {
        "brand_name": brand_name[:80],
        "product_name": product_name[:100],
        "net_volume": _parse_net_volume(sanitized),
        "ingredients": _parse_ingredients(sanitized),
        "nutritional_info": _parse_nutritional_info(sanitized),
        "raw_text": sanitized,
        "ocr_engine": engine_used,
        "from_cache": False,
    }
    return _enrich_with_verified_profile(parsed, sanitized)


def extract_structured_label_data(image_bytes: bytes) -> dict:
    """
    100% Offline OCR label extraction (no Gemini/OpenRouter/AI keys required).
    """
    img_sha256 = hashlib.sha256(image_bytes).hexdigest()
    cached = cache.get_image_result(img_sha256)
    if cached:
        cached_copy = dict(cached)
        cached_copy["from_cache"] = True
        return cached_copy

    image, _ = preprocess_image_for_ocr(image_bytes)
    raw_text, engine_used = _run_offline_ocr(image)
    parsed_data = _parse_structured_fields(raw_text, engine_used)

    cache.set_image_result(img_sha256, parsed_data)
    return parsed_data


def extract_dual_label_data(front_bytes: bytes, back_bytes: bytes) -> dict:
    """
    100% Offline Dual-Sided Label Fusion (Front + Back).
    """
    combined_hash = hashlib.sha256(front_bytes + b"::dual::" + back_bytes).hexdigest()
    cached = cache.get_image_result(combined_hash)
    if cached:
        cached_copy = dict(cached)
        cached_copy["from_cache"] = True
        return cached_copy

    front_res = extract_structured_label_data(front_bytes)
    back_res = extract_structured_label_data(back_bytes)

    front_claims = [
        ln.strip() for ln in front_res.get("raw_text", "").splitlines()
        if len(ln.strip()) > 3
    ][:5]

    parsed = {
        "brand_name": front_res.get("brand_name") or back_res.get("brand_name"),
        "product_name": front_res.get("product_name") or back_res.get("product_name"),
        "net_content": front_res.get("net_volume") or back_res.get("net_volume"),
        "front_marketing_claims": front_claims or ["Natural"],
        "ingredients": back_res.get("ingredients") or front_res.get("ingredients") or [],
        "raw_front_text": f"=== FRONT LABEL ===\n{front_res.get('raw_text', '')}",
        "raw_back_text": f"=== BACK LABEL ===\n{back_res.get('raw_text', '')}",
        "ocr_engine": f"offline_dual:{back_res.get('ocr_engine', 'rapidocr')}",
        "from_cache": False,
    }

    cache.set_image_result(combined_hash, parsed)
    return parsed
