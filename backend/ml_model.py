"""
ml_model.py  —  Expense prediction using Linear Regression + Random Forest
                Trained on the real expense_income_savings_dataset.csv
"""

import os
import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor, IsolationForest
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error
import joblib

BASE_DIR  = os.path.dirname(os.path.abspath(__file__))
CSV_PATH  = os.path.join(BASE_DIR, "..", "data", "expense_income_savings_dataset.csv")
MODEL_DIR = os.path.join(BASE_DIR, "..", "data", "models")

MONTH_ORDER = ["January","February","March","April","May","June",
               "July","August","September","October","November","December"]

CATEGORIES = ["Entertainment","Bills","Recharge","Petrol","Food",
              "Subscription","Shopping","Medical","Travel","Rent"]

PAYMENT_MODES = ["UPI","Net Banking","Card","Cash"]

# Cache in memory after first train
_rf_model  = None
_lr_model  = None
_iso_model = None
_le_cat    = None
_le_pay    = None
_cat_stats = {}   # {category: {mean, std}}


def _encode(df: pd.DataFrame):
    global _le_cat, _le_pay
    _le_cat = LabelEncoder().fit(CATEGORIES + list(df["Category"].unique()))
    _le_pay = LabelEncoder().fit(PAYMENT_MODES + list(df["Payment_Mode"].unique()))

    df = df.copy()
    df["cat_enc"] = _le_cat.transform(df["Category"].apply(
        lambda x: x if x in _le_cat.classes_ else CATEGORIES[0]
    ))
    df["pay_enc"] = _le_pay.transform(df["Payment_Mode"].apply(
        lambda x: x if x in _le_pay.classes_ else PAYMENT_MODES[0]
    ))
    df["month_num"] = df["Month"].apply(
        lambda m: MONTH_ORDER.index(m) + 1 if m in MONTH_ORDER else 1
    )
    df["weekend_num"] = (df["Weekend"] == "Yes").astype(int)
    return df


def train_and_cache():
    global _rf_model, _lr_model, _iso_model, _cat_stats

    os.makedirs(MODEL_DIR, exist_ok=True)

    rf_path  = os.path.join(MODEL_DIR, "rf.pkl")
    lr_path  = os.path.join(MODEL_DIR, "lr.pkl")
    iso_path = os.path.join(MODEL_DIR, "iso.pkl")
    enc_path = os.path.join(MODEL_DIR, "encoders.pkl")

    # Load and prepare
    df = pd.read_csv(CSV_PATH)
    expenses = df[df["Expense_Type"] == "Expense"].copy()
    expenses = _encode(expenses)

    # Per-category stats for z-score
    for cat in CATEGORIES:
        sub = expenses[expenses["Category"] == cat]["Amount"]
        if len(sub) > 0:
            _cat_stats[cat] = {"mean": float(sub.mean()), "std": float(sub.std()) or 1.0,
                               "min": float(sub.min()), "max": float(sub.max()),
                               "median": float(sub.median())}

    features = ["cat_enc", "pay_enc", "month_num", "weekend_num", "Year"]
    X = expenses[features]
    y = expenses["Amount"]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    # Train or load
    if os.path.exists(rf_path):
        _rf_model  = joblib.load(rf_path)
        _lr_model  = joblib.load(lr_path)
        _iso_model = joblib.load(iso_path)
        print("[ML] Loaded cached models")
    else:
        _lr_model = LinearRegression()
        _lr_model.fit(X_train, y_train)

        _rf_model = RandomForestRegressor(n_estimators=200, random_state=42, n_jobs=-1)
        _rf_model.fit(X_train, y_train)

        _iso_model = IsolationForest(contamination=0.05, random_state=42)
        _iso_model.fit(expenses[["Amount", "cat_enc", "month_num"]])

        joblib.dump(_rf_model,  rf_path)
        joblib.dump(_lr_model,  lr_path)
        joblib.dump(_iso_model, iso_path)

        lr_mae = mean_absolute_error(y_test, _lr_model.predict(X_test))
        rf_mae = mean_absolute_error(y_test, _rf_model.predict(X_test))
        print(f"[ML] Trained — LR MAE: ₹{lr_mae:.0f}  RF MAE: ₹{rf_mae:.0f}")


def predict_expense(category: str, amount: float, month: str = "January", payment_mode: str = "UPI"):
    global _rf_model, _lr_model, _iso_model, _le_cat, _le_pay, _cat_stats

    if _rf_model is None:
        train_and_cache()

    if _le_cat is None or _le_pay is None:
        return None

    cat_enc = int(_le_cat.transform([category if category in _le_cat.classes_ else CATEGORIES[0]])[0])
    pay_enc = int(_le_pay.transform([payment_mode if payment_mode in _le_pay.classes_ else PAYMENT_MODES[0]])[0])
    month_num   = MONTH_ORDER.index(month) + 1 if month in MONTH_ORDER else 1

    X_pred = pd.DataFrame([[cat_enc, pay_enc, month_num, 0, 2024]],
                           columns=["cat_enc","pay_enc","month_num","weekend_num","Year"])

    rf_pred = float(_rf_model.predict(X_pred)[0])
    lr_pred = float(_lr_model.predict(X_pred)[0])
    ensemble = round((rf_pred * 0.7 + lr_pred * 0.3), 2)

    # Z-score vs category history
    stats  = _cat_stats.get(category, {"mean": ensemble, "std": 1.0, "median": ensemble, "min": 0, "max": 9999})
    zscore = round((amount - stats["mean"]) / stats["std"], 2)
    pct_of_avg = round((amount / stats["mean"]) * 100, 1) if stats["mean"] > 0 else 100

    anomaly_score = float(_iso_model.decision_function([[amount, cat_enc, month_num]])[0])
    anomaly = bool(_iso_model.predict([[amount, cat_enc, month_num]])[0] == -1)

    if pct_of_avg > 130:
        status = "HIGH"
    elif pct_of_avg < 70:
        status = "LOW"
    else:
        status = "NORMAL"

    return {
        "category":       category,
        "input_amount":   round(amount, 2),
        "predicted_avg":  ensemble,
        "lr_prediction":  round(lr_pred, 2),
        "rf_prediction":  round(rf_pred, 2),
        "typical_mean":   round(stats["mean"], 2),
        "typical_median": round(stats["median"], 2),
        "typical_min":    round(stats["min"], 2),
        "typical_max":    round(stats["max"], 2),
        "pct_of_avg":     pct_of_avg,
        "zscore":         zscore,
        "anomaly":        anomaly,
        "anomaly_score":  round(anomaly_score, 4),
        "status":         status,
        "message":        _status_message(category, amount, status, stats, pct_of_avg),
    }


def _status_message(category, amount, status, stats, pct):
    avg = stats["mean"]
    if status == "HIGH":
        return f"₹{amount:,.0f} is {pct:.0f}% of your usual {category} spend (avg ₹{avg:,.0f}). Unusually high."
    elif status == "LOW":
        return f"₹{amount:,.0f} is well below your typical {category} spend of ₹{avg:,.0f}."
    else:
        return f"₹{amount:,.0f} is within your normal {category} range (avg ₹{avg:,.0f})."


def get_category_forecasts():
    """Return next-month forecast + confidence range per expense category."""
    global _rf_model, _le_cat, _le_pay, _cat_stats

    if _rf_model is None:
        train_and_cache()

    results = []
    for cat in CATEGORIES:
        cat_enc = int(_le_cat.transform([cat])[0])
        pay_enc = 0  # UPI default
        X = pd.DataFrame([[cat_enc, pay_enc, 7, 0, 2025]],
                          columns=["cat_enc","pay_enc","month_num","weekend_num","Year"])
        pred = float(_rf_model.predict(X)[0])
        stats = _cat_stats.get(cat, {"mean": pred, "std": pred * 0.2})
        low  = round(max(0, pred - stats["std"]), 2)
        high = round(pred + stats["std"], 2)
        results.append({
            "category":   cat,
            "forecast":   round(pred, 2),
            "low":        low,
            "high":       high,
            "historical_avg": round(stats.get("mean", pred), 2),
        })
    return results
