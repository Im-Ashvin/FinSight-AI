"""
ocr_scanner.py  —  OCR Bill/Receipt Scanner
Extracts Amount, Date, Merchant, Category from uploaded images.
Uses pytesseract + Pillow. Falls back to mock extraction if OCR unavailable.
"""

import re, os
from datetime import datetime

# ── Try importing OCR libs ────────────────────────────────────────────────
try:
    from PIL import Image, ImageFilter, ImageEnhance
    import pytesseract
    _OCR_AVAILABLE = True
except ImportError:
    _OCR_AVAILABLE = False

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

CATEGORY_KEYWORDS = {
    "Food":          ["restaurant","hotel","cafe","swiggy","zomato","food","kitchen","bakery","dhaba","coffee","tea","lunch","dinner","breakfast","eat","bites","pizza","burger","noodles"],
    "Medical":       ["pharmacy","medical","hospital","clinic","doctor","health","medicine","chemist","labs","diagnostic","apollo","medplus"],
    "Petrol":        ["petrol","fuel","bunk","shell","bp","hp","ioc","indian oil","filling station","cng","diesel"],
    "Shopping":      ["amazon","flipkart","mall","store","shop","mart","retail","fashion","clothes","myntra","meesho","ajio"],
    "Bills":         ["electricity","water","bill","recharge","broadband","wifi","internet","airtel","jio","bsnl","byjus","telephone"],
    "Entertainment": ["cinema","pvr","inox","movie","ticket","netflix","hotstar","prime","spotify","concert","event","game"],
    "Travel":        ["uber","ola","bus","train","irctc","airport","airlines","cab","taxi","rapido","metro","toll"],
    "Subscription":  ["subscription","premium","plan","renewal","monthly","annual","membership"],
    "Recharge":      ["recharge","topup","top up","prepaid","mobile"],
    "Rent":          ["rent","house rent","pgm","flat","room"],
}


def _detect_category(text: str) -> str:
    text_lower = text.lower()
    best_cat   = "Shopping"
    best_count = 0
    for cat, keywords in CATEGORY_KEYWORDS.items():
        count = sum(1 for kw in keywords if kw in text_lower)
        if count > best_count:
            best_count = count
            best_cat   = cat
    return best_cat


def _extract_amount(text: str) -> float:
    """Find the largest currency-like number in the text (likely total)."""
    # Match patterns: Rs. 1,234.50 / ₹1234 / 1,234.00 / Total: 450
    patterns = [
        r'(?:total|amount|grand total|net amount|payable|pay|rs\.?|₹)\s*[:\-]?\s*([\d,]+(?:\.\d{1,2})?)',
        r'([\d,]{3,}(?:\.\d{1,2})?)',
    ]
    candidates = []
    for pat in patterns:
        for m in re.finditer(pat, text, re.IGNORECASE):
            try:
                val = float(m.group(1).replace(",", ""))
                if 1 < val < 500000:
                    candidates.append(val)
            except ValueError:
                pass
    return float(max(candidates)) if candidates else 0.0


def _extract_date(text: str) -> str:
    """Extract date from OCR text."""
    patterns = [
        r'(\d{4}[-/]\d{2}[-/]\d{2})',
        r'(\d{2}[-/]\d{2}[-/]\d{4})',
        r'(\d{2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})',
        r'(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})',
    ]
    for pat in patterns:
        m = re.search(pat, text, re.IGNORECASE)
        if m:
            raw = m.group(1)
            for fmt in ["%Y-%m-%d", "%Y/%m/%d", "%d-%m-%Y", "%d/%m/%Y",
                        "%d %b %Y", "%d-%b-%Y", "%d/%m/%y"]:
                try:
                    return datetime.strptime(raw, fmt).strftime("%Y-%m-%d")
                except ValueError:
                    pass
    return datetime.today().strftime("%Y-%m-%d")


def _extract_merchant(text: str) -> str:
    lines = [l.strip() for l in text.split("\n") if l.strip() and len(l.strip()) > 2]
    # First non-numeric, non-short line is usually the merchant name
    for line in lines[:5]:
        if not re.match(r'^[\d\s\-\./]+$', line) and len(line) >= 3:
            return line[:40]
    return "Unknown Merchant"


def preprocess_image(image_path: str):
    """Enhance image for better OCR accuracy."""
    img = Image.open(image_path).convert("L")  # grayscale
    img = img.filter(ImageFilter.SHARPEN)
    enhancer = ImageEnhance.Contrast(img)
    img = enhancer.enhance(2.0)
    # Scale up for better OCR
    w, h = img.size
    if w < 1000:
        img = img.resize((w * 2, h * 2), Image.LANCZOS)
    return img


def extract_from_image(image_path: str) -> dict:
    """Run OCR pipeline on uploaded bill image."""
    if not _OCR_AVAILABLE:
        # Return mock data if OCR not installed — clearly labelled
        return {
            "success":       True,
            "ocr_available": False,
            "raw_text":      "(OCR not installed — showing demo data)",
            "merchant":      "Demo Merchant",
            "date":          datetime.today().strftime("%Y-%m-%d"),
            "amount":        1500.0,
            "category":      "Shopping",
            "confidence":    "low",
            "note":          "Install pytesseract + tesseract-ocr for real scanning.",
        }

    try:
        img  = preprocess_image(image_path)
        text = pytesseract.image_to_string(img, config="--psm 6")

        amount   = _extract_amount(text)
        date     = _extract_date(text)
        merchant = _extract_merchant(text)
        category = _detect_category(text)

        confidence = "high" if amount > 0 and len(text) > 50 else "low"

        return {
            "success":       True,
            "ocr_available": True,
            "raw_text":      text[:500],
            "merchant":      merchant,
            "date":          date,
            "amount":        amount,
            "category":      category,
            "confidence":    confidence,
            "note":          None,
        }
    except Exception as e:
        return {
            "success":       False,
            "ocr_available": True,
            "raw_text":      "",
            "merchant":      "",
            "date":          datetime.today().strftime("%Y-%m-%d"),
            "amount":        0.0,
            "category":      "Shopping",
            "confidence":    "low",
            "note":          f"OCR error: {str(e)}",
        }
