"""
FinSight - FastAPI Backend (v2 — AI-Powered)
Run: uvicorn main:app --reload --port 8000
"""

from fastapi import FastAPI, HTTPException, Depends, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional
import pandas as pd
import io, os, shutil, tempfile

from database import (
    get_all_transactions, insert_transaction, delete_transaction
)
from analytics import (
    get_monthly_summary, get_category_summary, get_budget_status,
    get_recent_transactions, get_heatmap_data, get_insights,
    get_payment_mode_summary, get_location_summary, get_savings_trajectory
)
from ml_model    import predict_expense, get_category_forecasts, train_and_cache
from auth        import (register_user, login_user, get_current_user,
                          optional_user, UserCreate, UserLogin, create_user_tables)
from health_score import calculate_financial_health
from ai_advisor   import get_ai_advice
from persona      import classify_persona
from chatbot      import answer as chatbot_answer

app = FastAPI(title="FinSight AI API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    create_user_tables()
    train_and_cache()

# ── Health ────────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {"status": "FinSight AI API v2 running", "docs": "/docs"}

# ════════════════════════════════════════════════════════════════════════
# AUTH
# ════════════════════════════════════════════════════════════════════════
@app.post("/auth/signup")
def signup(body: UserCreate):
    return register_user(body.username, body.password, body.email)

@app.post("/auth/login")
def login(body: UserLogin):
    return login_user(body.username, body.password)

@app.get("/auth/me")
def me(user = Depends(get_current_user)):
    return user

# ════════════════════════════════════════════════════════════════════════
# TRANSACTIONS
# ════════════════════════════════════════════════════════════════════════
def _normalise_transactions(df: pd.DataFrame) -> list:
    records = []
    for _, r in df.iterrows():
        records.append({
            "id":           int(r.get("id", 0)),
            "date":         str(r.get("Date", "") or "")[:10],
            "category":     str(r.get("Category", "") or ""),
            "amount":       float(r.get("Amount", 0) or 0),
            "payment_mode": str(r.get("Payment_Mode", "") or ""),
            "location":     str(r.get("Location", "") or ""),
            "expense_type": str(r.get("Expense_Type", "") or ""),
            "weekend":      str(r.get("Weekend", "") or ""),
            "month":        str(r.get("Month", "") or ""),
            "year":         int(r.get("Year", 0) or 0),
            "day":          str(r.get("Day", "") or ""),
        })
    return records

@app.get("/transactions")
def list_transactions(limit: int = 100, offset: int = 0):
    df    = get_all_transactions()
    total = len(df)
    data  = _normalise_transactions(df.iloc[offset: offset + limit])
    return {"total": total, "data": data}

class TransactionIn(BaseModel):
    Date: str
    Category: str
    Amount: float
    Payment_Mode: str
    Location: str
    Expense_Type: str
    Weekend: str = "No"
    Month: str = ""
    Year: int = 2024
    Day: str = ""

@app.post("/transactions")
def add_transaction(txn: TransactionIn):
    data = txn.dict()
    try:
        dt = pd.to_datetime(data["Date"])
        data["Month"]   = dt.strftime("%B")
        data["Year"]    = dt.year
        data["Day"]     = dt.strftime("%A")
        data["Weekend"] = "Yes" if dt.weekday() >= 5 else "No"
    except Exception:
        pass
    insert_transaction(data)
    return {"status": "ok", "message": "Transaction added"}

@app.delete("/transactions/{txn_id}")
def remove_transaction(txn_id: int):
    delete_transaction(txn_id)
    return {"status": "ok"}

# ════════════════════════════════════════════════════════════════════════
# ANALYTICS
# ════════════════════════════════════════════════════════════════════════
@app.get("/analytics/monthly")
def monthly_summary():   return get_monthly_summary()

@app.get("/analytics/categories")
def category_summary():  return get_category_summary()

@app.get("/analytics/budget")
def budget_status():     return get_budget_status()

@app.get("/analytics/recent")
def recent_transactions(n: int = 10): return get_recent_transactions(n)

@app.get("/analytics/heatmap")
def heatmap(year: int = 2024, month: int = 6): return get_heatmap_data(year, month)

@app.get("/analytics/insights")
def insights():          return get_insights()

@app.get("/analytics/payment-modes")
def payment_modes():     return get_payment_mode_summary()

@app.get("/analytics/locations")
def locations():         return get_location_summary()

@app.get("/analytics/savings-trajectory")
def savings_trajectory(): return get_savings_trajectory()

# ════════════════════════════════════════════════════════════════════════
# ML PREDICTION
# ════════════════════════════════════════════════════════════════════════
class PredictRequest(BaseModel):
    category: str
    amount: float
    month: str = "January"
    payment_mode: str = "UPI"

@app.post("/predict")
def predict(req: PredictRequest):
    result = predict_expense(req.category, req.amount, req.month, req.payment_mode)
    if result is None:
        raise HTTPException(status_code=400, detail="Prediction failed")
    return result

@app.get("/predict/forecasts")
def forecasts():
    return get_category_forecasts()

# ════════════════════════════════════════════════════════════════════════
# FINANCIAL HEALTH SCORE
# ════════════════════════════════════════════════════════════════════════
@app.get("/health-score")
def health_score():
    return calculate_financial_health()

# ════════════════════════════════════════════════════════════════════════
# AI ADVISOR
# ════════════════════════════════════════════════════════════════════════
@app.get("/ai-advisor")
def ai_advisor():
    return get_ai_advice()

# ════════════════════════════════════════════════════════════════════════
# PERSONA
# ════════════════════════════════════════════════════════════════════════
@app.get("/persona")
def persona():
    return classify_persona()

# ════════════════════════════════════════════════════════════════════════
# CHATBOT
# ════════════════════════════════════════════════════════════════════════
class ChatRequest(BaseModel):
    question: str

@app.post("/chat")
def chat(req: ChatRequest):
    return chatbot_answer(req.question)

# ════════════════════════════════════════════════════════════════════════
# OCR SCANNER
# ════════════════════════════════════════════════════════════════════════
@app.post("/ocr/scan")
async def ocr_scan(file: UploadFile = File(...)):
    from ocr_scanner import extract_from_image, UPLOAD_DIR
    suffix = os.path.splitext(file.filename or "bill.jpg")[1] or ".jpg"
    tmp_path = os.path.join(UPLOAD_DIR, f"upload{suffix}")
    with open(tmp_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    result = extract_from_image(tmp_path)
    return result

# ════════════════════════════════════════════════════════════════════════
# PDF REPORT
# ════════════════════════════════════════════════════════════════════════
@app.get("/report/pdf")
def pdf_report(year: int = None, month: str = None):
    try:
        from pdf_report import generate_report
        pdf_bytes = generate_report(year=year, month=month)
        filename  = f"finsight_report_{month or 'latest'}_{year or 'latest'}.pdf"
        return StreamingResponse(
            io.BytesIO(pdf_bytes),
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Report generation failed: {e}")

@app.get("/report/months")
def report_months():
    """Return available year+month combinations for the report selector."""
    df = get_all_transactions()
    if df.empty:
        return []
    result = df[["Year","Month"]].drop_duplicates().sort_values(["Year","Month"]).to_dict("records")
    return [{"year": int(r["Year"]), "month": r["Month"]} for r in result]

# ════════════════════════════════════════════════════════════════════════
# POWER BI EXPORT
# ════════════════════════════════════════════════════════════════════════
@app.get("/export/powerbi")
def export_powerbi():
    df = get_all_transactions()
    df["Date"] = pd.to_datetime(df["Date"], errors="coerce").dt.strftime("%Y-%m-%d")
    df["Weekend_Numeric"] = (df["Weekend"] == "Yes").astype(int)
    df = df.fillna("")
    buf = io.StringIO()
    df.to_csv(buf, index=False)
    buf.seek(0)
    return StreamingResponse(
        io.BytesIO(buf.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=finsight_powerbi.csv"},
    )
