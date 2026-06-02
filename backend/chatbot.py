"""
chatbot.py  —  AI Expense Chatbot
Parses natural language financial questions and returns data-driven answers.
No external API needed — pure Python NLP with pandas query generation.
"""

import re
import pandas as pd
from database import get_all_transactions

MONTH_MAP = {
    "jan": "January", "feb": "February", "mar": "March", "apr": "April",
    "may": "May",     "jun": "June",     "jul": "July",  "aug": "August",
    "sep": "September","oct": "October", "nov": "November","dec": "December",
    "january": "January", "february": "February", "march": "March",
    "april": "April", "june": "June", "july": "July", "august": "August",
    "september": "September", "october": "October", "november": "November",
    "december": "December",
}

CATEGORY_ALIASES = {
    "food": "Food", "eating": "Food", "restaurant": "Food", "dining": "Food",
    "grocery": "Food", "groceries": "Food",
    "medical": "Medical", "health": "Medical", "medicine": "Medical", "doctor": "Medical",
    "petrol": "Petrol", "fuel": "Petrol", "gas": "Petrol",
    "shopping": "Shopping", "clothes": "Shopping", "fashion": "Shopping",
    "bill": "Bills", "bills": "Bills", "electricity": "Bills", "utility": "Bills",
    "entertainment": "Entertainment", "movie": "Entertainment", "movies": "Entertainment",
    "subscription": "Subscription", "subscriptions": "Subscription",
    "travel": "Travel", "transport": "Travel", "cab": "Travel", "uber": "Travel",
    "rent": "Rent", "house": "Rent",
    "recharge": "Recharge", "mobile": "Recharge",
    "salary": "Salary", "income": "Salary",
    "savings": "Savings", "saving": "Savings",
    "freelance": "Freelance",
}

def _df():
    return get_all_transactions()

def _fmt(n: float) -> str:
    n = abs(n)
    if n >= 100000:
        return f"₹{n/100000:.1f}L"
    if n >= 1000:
        return f"₹{n/1000:.1f}K"
    return f"₹{n:,.0f}"

def _detect_category(text: str) -> str | None:
    text = text.lower()
    for alias, cat in CATEGORY_ALIASES.items():
        if alias in text:
            return cat
    return None

def _detect_month(text: str) -> str | None:
    text = text.lower()
    for alias, month in MONTH_MAP.items():
        if alias in text:
            return month
    return None

def _detect_year(text: str) -> int | None:
    m = re.search(r'\b(202[0-9])\b', text)
    return int(m.group(1)) if m else None


def answer(question: str) -> dict:
    """Parse question and return structured answer."""
    q    = question.lower().strip()
    df   = _df()

    if df.empty:
        return {"answer": "No transaction data available yet.", "data": None, "chart_hint": None}

    df["Amount"] = pd.to_numeric(df["Amount"], errors="coerce").fillna(0)
    df["Date"]   = pd.to_datetime(df["Date"], errors="coerce")

    expenses = df[df["Expense_Type"] == "Expense"]
    income   = df[df["Expense_Type"] == "Income"]
    savings  = df[df["Expense_Type"] == "Savings"]

    cat   = _detect_category(q)
    month = _detect_month(q)
    year  = _detect_year(q)

    # ── Top expenses ─────────────────────────────────────────────────────
    if any(w in q for w in ["top 5", "top five", "highest", "largest", "biggest", "most expensive"]):
        n = 5
        for num in ["3","5","10"]:
            if num in q:
                n = int(num)
        top = expenses.nlargest(n, "Amount")[["Date","Category","Amount","Location","Payment_Mode"]]
        rows = [{"date": str(r["Date"])[:10], "category": r["Category"],
                 "amount": float(r["Amount"]), "location": r["Location"]} for _, r in top.iterrows()]
        txt = f"Your top {n} expenses:\n" + "\n".join(
            f"{i+1}. {r['date']} — {r['category']}: {_fmt(r['amount'])} ({r['location']})"
            for i, r in enumerate(rows)
        )
        return {"answer": txt, "data": rows, "chart_hint": "bar"}

    # ── Spending on category ─────────────────────────────────────────────
    if cat and any(w in q for w in ["spend", "spent", "how much", "total", "expense", "cost"]):
        subset = expenses[expenses["Category"] == cat]
        if month:
            subset = subset[subset["Month"] == month]
        if year:
            subset = subset[subset["Year"] == year]
        total = float(subset["Amount"].sum())
        count = len(subset)
        period = f"in {month} {year}" if month and year else (f"in {month}" if month else ("in " + str(year) if year else "overall"))
        txt = f"You spent {_fmt(total)} on {cat} {period} across {count} transactions."
        if count > 0:
            avg = total / count
            txt += f" Average transaction: {_fmt(avg)}."
        return {"answer": txt, "data": {"category": cat, "total": total, "count": count}, "chart_hint": "number"}

    # ── Highest spending month ────────────────────────────────────────────
    if any(w in q for w in ["highest", "most", "worst", "peak"]) and any(w in q for w in ["month", "monthly"]):
        monthly = expenses.groupby(["Year","Month"])["Amount"].sum()
        if not monthly.empty:
            peak = monthly.idxmax()
            peak_amt = float(monthly.max())
            txt = f"Your highest spending month was {peak[1]} {peak[0]} with total expenses of {_fmt(peak_amt)}."
            return {"answer": txt, "data": {"month": peak[1], "year": peak[0], "amount": peak_amt}, "chart_hint": "number"}

    # ── Lowest spending month ─────────────────────────────────────────────
    if any(w in q for w in ["lowest", "least", "best", "minimum"]) and any(w in q for w in ["month", "monthly"]):
        monthly = expenses.groupby(["Year","Month"])["Amount"].sum()
        if not monthly.empty:
            low = monthly.idxmin()
            low_amt = float(monthly.min())
            txt = f"Your lowest spending month was {low[1]} {low[0]} with total expenses of {_fmt(low_amt)}."
            return {"answer": txt, "data": {"month": low[1], "year": low[0], "amount": low_amt}, "chart_hint": "number"}

    # ── Total income ──────────────────────────────────────────────────────
    if any(w in q for w in ["income", "earn", "salary", "earned"]):
        subset = income
        if month:
            subset = subset[subset["Month"] == month]
        if year:
            subset = subset[subset["Year"] == year]
        total = float(subset["Amount"].sum())
        period = f"in {month} {year}" if month and year else (f"in {month}" if month else ("in " + str(year) if year else "overall"))
        txt = f"Total income {period}: {_fmt(total)} across {len(subset)} entries."
        return {"answer": txt, "data": {"total": total}, "chart_hint": "number"}

    # ── Savings ───────────────────────────────────────────────────────────
    if any(w in q for w in ["saving", "savings", "saved"]):
        total_sav = float(savings["Amount"].sum())
        total_inc = float(income["Amount"].sum())
        rate = (total_sav / total_inc * 100) if total_inc > 0 else 0
        txt = f"Total savings: {_fmt(total_sav)}. Your savings rate is {rate:.1f}% of income."
        return {"answer": txt, "data": {"savings": total_sav, "rate": round(rate,1)}, "chart_hint": "number"}

    # ── Category that increased most ─────────────────────────────────────
    if any(w in q for w in ["increased", "grew", "rising", "trend"]):
        monthly_cat = expenses.groupby(["Month","Category"])["Amount"].sum().reset_index()
        months = sorted(monthly_cat["Month"].unique(), key=lambda m: ["January","February","March","April","May","June","July","August","September","October","November","December"].index(m) if m in ["January","February","March","April","May","June","July","August","September","October","November","December"] else 0)
        if len(months) >= 2:
            prev_m = monthly_cat[monthly_cat["Month"] == months[-2]].set_index("Category")["Amount"]
            curr_m = monthly_cat[monthly_cat["Month"] == months[-1]].set_index("Category")["Amount"]
            common = set(prev_m.index) & set(curr_m.index)
            changes = {c: float(curr_m[c] - prev_m[c]) for c in common if prev_m[c] > 0}
            if changes:
                top_cat = max(changes, key=changes.get)
                change_amt = changes[top_cat]
                pct = change_amt / float(prev_m[top_cat]) * 100
                txt = f"{top_cat} increased the most: +{_fmt(change_amt)} (+{pct:.1f}%) from {months[-2]} to {months[-1]}."
                return {"answer": txt, "data": {"category": top_cat, "change": change_amt, "pct": round(pct,1)}, "chart_hint": "number"}

    # ── Category breakdown ────────────────────────────────────────────────
    if any(w in q for w in ["breakdown", "categories", "category", "split", "distribution"]):
        cat_totals = expenses.groupby("Category")["Amount"].sum().sort_values(ascending=False)
        total_exp  = float(cat_totals.sum())
        rows = [{"category": c, "amount": float(a), "pct": round(float(a)/total_exp*100,1)}
                for c, a in cat_totals.head(8).items()]
        txt = "Expense breakdown by category:\n" + "\n".join(
            f"• {r['category']}: {_fmt(r['amount'])} ({r['pct']}%)" for r in rows
        )
        return {"answer": txt, "data": rows, "chart_hint": "pie"}

    # ── Average monthly spend ─────────────────────────────────────────────
    if any(w in q for w in ["average", "avg", "typical", "usually"]):
        monthly = expenses.groupby(["Year","Month"])["Amount"].sum()
        if not monthly.empty:
            avg = float(monthly.mean())
            txt = f"Your average monthly expense is {_fmt(avg)} across {len(monthly)} months."
            return {"answer": txt, "data": {"avg": avg, "months": len(monthly)}, "chart_hint": "number"}

    # ── Default ────────────────────────────────────────────────────────────
    total_exp = float(expenses["Amount"].sum())
    total_inc = float(income["Amount"].sum())
    total_sav = float(savings["Amount"].sum())
    txt = (f"Here's your financial summary:\n"
           f"• Total Income: {_fmt(total_inc)}\n"
           f"• Total Expenses: {_fmt(total_exp)}\n"
           f"• Total Savings: {_fmt(total_sav)}\n"
           f"• Savings Rate: {total_sav/total_inc*100:.1f}%\n\n"
           f"Try asking: 'How much did I spend on Food?', 'What was my highest spending month?', or 'Show my top 5 expenses.'")
    return {"answer": txt, "data": None, "chart_hint": None}
