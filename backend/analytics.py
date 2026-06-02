"""
analytics.py  —  All data analytics functions powered by the real dataset
Categories: Entertainment, Bills, Recharge, Petrol, Savings, Food,
            Subscription, Shopping, Medical, Travel, Salary, Freelance, Rent
Locations:  Kannur, Bangalore, Calicut, Chennai, Kochi, Trivandrum
"""

import pandas as pd
from database import get_all_transactions

MONTH_ORDER = ["January","February","March","April","May","June",
               "July","August","September","October","November","December"]

# Budgets derived from dataset averages (category avg * 1.1 as a sensible cap)
BUDGETS = {
    "Food":          350,
    "Bills":         3100,
    "Entertainment": 1450,
    "Medical":       3600,
    "Petrol":        1850,
    "Recharge":      680,
    "Rent":          17000,
    "Shopping":      4100,
    "Subscription":  500,
    "Travel":        450,
    "Savings":       8500,
}

CATEGORY_COLORS = {
    "Food":          "#2DD4BF",
    "Bills":         "#F43F5E",
    "Entertainment": "#F59E0B",
    "Medical":       "#10B981",
    "Petrol":        "#38BDF8",
    "Recharge":      "#8B5CF6",
    "Rent":          "#FB923C",
    "Shopping":      "#E879F9",
    "Subscription":  "#A78BFA",
    "Travel":        "#34D399",
    "Savings":       "#D4A843",
    "Salary":        "#D4A843",
    "Freelance":     "#FCD34D",
}


def _df():
    return get_all_transactions()


def get_monthly_summary():
    df = _df()
    df["Year"] = pd.to_numeric(df["Year"], errors="coerce")
    result = []
    for (year, month), g in df.groupby(["Year", "Month"]):
        inc  = g[g["Expense_Type"] == "Income"]["Amount"].sum()
        exp  = g[g["Expense_Type"] == "Expense"]["Amount"].sum()
        sav  = g[g["Expense_Type"] == "Savings"]["Amount"].sum()
        result.append({
            "month": month,
            "year":  int(year),
            "label": f"{month[:3]} {str(year)[2:]}",
            "income":   round(float(inc),  2),
            "expense":  round(float(exp),  2),
            "savings":  round(float(sav),  2),
            "net":      round(float(inc - exp), 2),
        })
    # Sort by year then month
    result.sort(key=lambda x: (x["year"], MONTH_ORDER.index(x["month"]) if x["month"] in MONTH_ORDER else 0))
    return result


def get_category_summary():
    df = _df()
    expenses = df[df["Expense_Type"] == "Expense"]
    result = []
    for cat, g in expenses.groupby("Category"):
        total = round(float(g["Amount"].sum()), 2)
        avg   = round(float(g["Amount"].mean()), 2)
        count = int(len(g))
        result.append({
            "name":    cat,
            "value":   total,
            "avg":     avg,
            "count":   count,
            "color":   CATEGORY_COLORS.get(cat, "#6B7280"),
            "budget":  BUDGETS.get(cat, 5000),
        })
    result.sort(key=lambda x: x["value"], reverse=True)
    return result


def get_budget_status():
    df = _df()
    # Use most recent month's data for budget tracking
    df["Date"] = pd.to_datetime(df["Date"], errors="coerce")
    latest = df["Date"].max()
    if pd.isnull(latest):
        return []
    month_df = df[
        (df["Date"].dt.month == latest.month) &
        (df["Date"].dt.year  == latest.year)  &
        (df["Expense_Type"]  == "Expense")
    ]
    result = []
    for cat, budget in BUDGETS.items():
        spent = float(month_df[month_df["Category"] == cat]["Amount"].sum())
        pct   = round((spent / budget * 100), 1) if budget > 0 else 0
        status = "over" if pct > 100 else "warning" if pct > 80 else "ok"
        result.append({
            "category": cat,
            "spent":    round(spent, 2),
            "budget":   budget,
            "pct":      pct,
            "status":   status,
            "color":    CATEGORY_COLORS.get(cat, "#6B7280"),
        })
    return result


def get_recent_transactions(n: int = 10):
    df = _df()
    df["Date"] = pd.to_datetime(df["Date"], errors="coerce")
    df = df.sort_values("Date", ascending=False).head(n)
    rows = []
    for _, r in df.iterrows():
        rows.append({
            "id":           int(r["id"]) if "id" in r else 0,
            "date":         str(r["Date"])[:10],
            "category":     r["Category"],
            "amount":       float(r["Amount"]),
            "payment_mode": r["Payment_Mode"],
            "location":     r["Location"],
            "expense_type": r["Expense_Type"],
            "weekend":      r["Weekend"],
            "color":        CATEGORY_COLORS.get(r["Category"], "#6B7280"),
        })
    return rows


def get_heatmap_data(year: int, month: int):
    df = _df()
    df["Date"] = pd.to_datetime(df["Date"], errors="coerce")
    mask = (df["Date"].dt.year == year) & (df["Date"].dt.month == month) & (df["Expense_Type"] == "Expense")
    month_df = df[mask].copy()
    day_totals = month_df.groupby(month_df["Date"].dt.day)["Amount"].sum()
    import calendar
    days_in_month = calendar.monthrange(year, month)[1]
    result = []
    for day in range(1, days_in_month + 1):
        result.append({"day": day, "value": round(float(day_totals.get(day, 0)), 2)})
    return result


def get_insights():
    df = _df()
    insights = []

    expenses = df[df["Expense_Type"] == "Expense"]
    income   = df[df["Expense_Type"] == "Income"]
    savings  = df[df["Expense_Type"] == "Savings"]

    total_income  = float(income["Amount"].sum())
    total_expense = float(expenses["Amount"].sum())
    total_savings = float(savings["Amount"].sum())

    # Savings rate
    if total_income > 0:
        rate = round((total_savings / total_income) * 100, 1)
        if rate < 20:
            insights.append({"icon":"⚠️","title":f"Low Savings Rate: {rate}%","body":"Financial advisors recommend saving at least 20% of income.","color":"#F43F5E"})
        else:
            insights.append({"icon":"✅","title":f"Healthy Savings Rate: {rate}%","body":"You're saving well above the recommended 20% threshold.","color":"#10B981"})

    # Top spend category
    if not expenses.empty:
        top = expenses.groupby("Category")["Amount"].sum().idxmax()
        top_amt = expenses.groupby("Category")["Amount"].sum().max()
        insights.append({"icon":"🛒","title":f"Top Spend: {top}","body":f"₹{top_amt:,.0f} total across all months. Review if reducible.","color":"#F59E0B"})

    # Weekend vs weekday
    wknd = expenses[expenses["Weekend"]=="Yes"]["Amount"].sum()
    wkdy = expenses[expenses["Weekend"]=="No"]["Amount"].sum()
    if wknd > 0 and wkdy > 0:
        ratio = round(wknd / max(wkdy, 1) * 100, 1)
        insights.append({"icon":"📅","title":"Weekend Spending Pattern","body":f"Weekend spend is {ratio}% of weekday spend. {'Higher than expected.' if ratio > 40 else 'Within normal range.'}","color":"#38BDF8"})

    # Location with highest spend
    if not expenses.empty:
        top_loc = expenses.groupby("Location")["Amount"].sum().idxmax()
        loc_amt = expenses.groupby("Location")["Amount"].sum().max()
        insights.append({"icon":"📍","title":f"Highest Spend Location: {top_loc}","body":f"₹{loc_amt:,.0f} spent in {top_loc}. Check if travel/local costs are optimised.","color":"#8B5CF6"})

    # UPI dominance
    upi_count = len(df[df["Payment_Mode"]=="UPI"])
    total_count = len(df)
    if total_count > 0:
        upi_pct = round(upi_count / total_count * 100, 1)
        insights.append({"icon":"📱","title":f"UPI Usage: {upi_pct}%","body":f"{upi_pct}% of all transactions use UPI — easiest to track digitally.","color":"#2DD4BF"})

    # Rent burden
    rent_total = float(expenses[expenses["Category"]=="Rent"]["Amount"].sum())
    if rent_total > 0 and total_income > 0:
        rent_pct = round(rent_total / total_income * 100, 1)
        color = "#F43F5E" if rent_pct > 30 else "#10B981"
        insights.append({"icon":"🏠","title":f"Rent Burden: {rent_pct}% of Income","body":f"{'Above' if rent_pct > 30 else 'Below'} the 30% rent-to-income rule of thumb.","color": color})

    return insights


def get_payment_mode_summary():
    df = _df()
    result = []
    for mode, g in df.groupby("Payment_Mode"):
        result.append({
            "name":  mode,
            "value": round(float(g["Amount"].sum()), 2),
            "count": int(len(g)),
        })
    return result


def get_location_summary():
    df = _df()
    expenses = df[df["Expense_Type"] == "Expense"]
    result = []
    for loc, g in expenses.groupby("Location"):
        result.append({
            "name":  loc,
            "value": round(float(g["Amount"].sum()), 2),
            "count": int(len(g)),
        })
    result.sort(key=lambda x: x["value"], reverse=True)
    return result


def get_savings_trajectory():
    df = _df()
    df["Date"] = pd.to_datetime(df["Date"], errors="coerce")
    df["YM"] = df["Date"].dt.to_period("M")
    sav = df[df["Expense_Type"]=="Savings"].groupby("YM")["Amount"].sum().reset_index()
    sav["YM"] = sav["YM"].astype(str)
    result = []
    cumulative = 0
    for _, r in sav.iterrows():
        cumulative += float(r["Amount"])
        result.append({
            "period":     r["YM"],
            "monthly":    round(float(r["Amount"]), 2),
            "cumulative": round(cumulative, 2),
        })
    return result
