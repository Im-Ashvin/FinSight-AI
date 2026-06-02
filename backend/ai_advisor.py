"""
ai_advisor.py  —  AI Financial Advisor
Generates dynamic, data-driven financial recommendations from transaction data.
No external API key required — all insights are computed from the SQLite dataset.
"""

import pandas as pd
import numpy as np
from database import get_all_transactions

MONTH_ORDER = ["January","February","March","April","May","June",
               "July","August","September","October","November","December"]

BUDGETS = {
    "Food": 350, "Bills": 3100, "Entertainment": 1450, "Medical": 3600,
    "Petrol": 1850, "Recharge": 680, "Rent": 17000, "Shopping": 4100,
    "Subscription": 500, "Travel": 450,
}

LUXURY = {"Entertainment", "Shopping", "Travel", "Subscription"}
ESSENTIAL = {"Food", "Bills", "Medical", "Rent", "Petrol", "Recharge"}


def get_ai_advice() -> dict:
    df = get_all_transactions()
    if df.empty:
        return {"advice": [], "summary": "No data available yet.", "persona": None}

    df["Amount"] = pd.to_numeric(df["Amount"], errors="coerce").fillna(0)
    df["Date"]   = pd.to_datetime(df["Date"],   errors="coerce")

    expenses = df[df["Expense_Type"] == "Expense"]
    income   = df[df["Expense_Type"] == "Income"]
    savings  = df[df["Expense_Type"] == "Savings"]

    total_income  = float(income["Amount"].sum())
    total_expense = float(expenses["Amount"].sum())
    total_savings = float(savings["Amount"].sum())

    advice = []

    # ── Month-over-month analysis ────────────────────────────────────────
    monthly_exp = expenses.groupby(["Year","Month"])["Amount"].sum().reset_index()
    monthly_exp["sort_key"] = monthly_exp["Month"].apply(
        lambda m: MONTH_ORDER.index(m) if m in MONTH_ORDER else 0
    )
    monthly_exp = monthly_exp.sort_values(["Year","sort_key"])

    if len(monthly_exp) >= 2:
        last2  = monthly_exp.tail(2)
        prev_m = float(last2.iloc[0]["Amount"])
        cur_m  = float(last2.iloc[1]["Amount"])
        chg    = ((cur_m - prev_m) / prev_m * 100) if prev_m > 0 else 0
        month_name = last2.iloc[1]["Month"]

        if chg > 20:
            advice.append({
                "priority": "high",
                "category": "Spending Surge",
                "icon": "🔥",
                "title": f"Spending spiked +{chg:.1f}% in {month_name}",
                "detail": f"Total expenses jumped from ₹{prev_m:,.0f} to ₹{cur_m:,.0f}. Review large one-time purchases.",
                "action": "Review this month's transactions and identify the spike source.",
                "color": "#F43F5E",
            })
        elif chg < -15:
            advice.append({
                "priority": "positive",
                "category": "Great Control",
                "icon": "✅",
                "title": f"Spending reduced by {abs(chg):.1f}% in {month_name}",
                "detail": f"Expenses fell from ₹{prev_m:,.0f} to ₹{cur_m:,.0f}. Excellent discipline!",
                "action": "Keep this momentum and redirect savings to investments.",
                "color": "#10B981",
            })

    # ── Category trend analysis ──────────────────────────────────────────
    cat_monthly = expenses.groupby(["Year","Month","Category"])["Amount"].sum().reset_index()
    if len(cat_monthly) > 0:
        last_month_data = cat_monthly.tail(50)
        recent_cats = last_month_data.groupby("Category")["Amount"].sum()

        for cat in BUDGETS:
            budget = BUDGETS[cat]
            spent  = float(expenses[expenses["Category"] == cat]["Amount"].sum())
            months = max(1, len(monthly_exp))
            avg_monthly = spent / months

            if avg_monthly > budget * 1.3:
                over_pct = ((avg_monthly - budget) / budget * 100)
                savings_possible = round((avg_monthly - budget) * 12)
                advice.append({
                    "priority": "high",
                    "category": cat,
                    "icon": "⚠️",
                    "title": f"{cat} is {over_pct:.0f}% over monthly budget",
                    "detail": f"Average ₹{avg_monthly:,.0f}/month vs budget ₹{budget:,.0f}. You could save ₹{savings_possible:,} annually by staying within budget.",
                    "action": f"Set a strict ₹{budget:,}/month cap for {cat}.",
                    "color": "#F59E0B",
                })

    # ── Savings rate advice ──────────────────────────────────────────────
    sav_rate = (total_savings / total_income * 100) if total_income > 0 else 0
    if sav_rate < 10:
        target = round(total_income * 0.20)
        gap    = round(target - total_savings)
        advice.append({
            "priority": "high",
            "category": "Savings",
            "icon": "💰",
            "title": f"Savings rate critically low at {sav_rate:.1f}%",
            "detail": f"You need to save ₹{gap:,} more to reach the recommended 20% savings rate.",
            "action": "Automate a ₹5,000 monthly SIP transfer before spending.",
            "color": "#F43F5E",
        })
    elif sav_rate < 20:
        advice.append({
            "priority": "medium",
            "category": "Savings",
            "icon": "📈",
            "title": f"Savings rate {sav_rate:.1f}% — room to grow",
            "detail": "You're saving, but below the 20% benchmark. Small adjustments in lifestyle spend can bridge the gap.",
            "action": "Try the 50/30/20 rule: 50% needs, 30% wants, 20% savings.",
            "color": "#F59E0B",
        })
    else:
        advice.append({
            "priority": "positive",
            "category": "Savings",
            "icon": "🏆",
            "title": f"Strong savings rate of {sav_rate:.1f}%",
            "detail": "You're saving above the 20% benchmark. Consider moving surplus to mutual funds or FDs.",
            "action": "Explore index funds or ELSS for tax-saving investment.",
            "color": "#10B981",
        })

    # ── Subscription creep ───────────────────────────────────────────────
    sub_total = float(expenses[expenses["Category"] == "Subscription"]["Amount"].sum())
    if sub_total > 0:
        months = max(1, len(monthly_exp))
        sub_monthly = sub_total / months
        advice.append({
            "priority": "low" if sub_monthly < 1000 else "medium",
            "category": "Subscriptions",
            "icon": "📱",
            "title": f"Subscriptions cost ₹{sub_monthly:,.0f}/month",
            "detail": f"Annual subscription spend: ₹{sub_total:,.0f}. Audit for unused services.",
            "action": "Cancel subscriptions you haven't used in 30 days.",
            "color": "#8B5CF6",
        })

    # ── Emergency fund check ─────────────────────────────────────────────
    months_saved = (total_savings / (total_expense / max(1, len(monthly_exp)))) if total_expense > 0 else 0
    if months_saved < 3:
        advice.append({
            "priority": "high",
            "category": "Emergency Fund",
            "icon": "🛡️",
            "title": f"Emergency fund covers only {months_saved:.1f} months",
            "detail": "Financial experts recommend 3–6 months of expenses as emergency reserve.",
            "action": f"Build emergency fund of ₹{round(total_expense / max(1, len(monthly_exp)) * 3):,} (3 months expenses).",
            "color": "#F43F5E",
        })

    # ── Weekend spending ─────────────────────────────────────────────────
    wknd_exp = float(expenses[expenses["Weekend"] == "Yes"]["Amount"].sum())
    wkdy_exp = float(expenses[expenses["Weekend"] == "No"]["Amount"].sum())
    if wkdy_exp > 0:
        wknd_ratio = wknd_exp / wkdy_exp
        if wknd_ratio > 0.5:
            advice.append({
                "priority": "low",
                "category": "Weekend Habits",
                "icon": "🎭",
                "title": f"Weekend spending is {wknd_ratio*100:.0f}% of weekday spend",
                "detail": f"₹{wknd_exp:,.0f} on weekends vs ₹{wkdy_exp:,.0f} on weekdays. Weekend impulse buying detected.",
                "action": "Plan weekend activities in advance with a fixed budget.",
                "color": "#38BDF8",
            })

    # ── Location-based insight ───────────────────────────────────────────
    if not expenses.empty:
        top_loc = expenses.groupby("Location")["Amount"].sum().idxmax()
        top_loc_amt = expenses.groupby("Location")["Amount"].sum().max()
        advice.append({
            "priority": "low",
            "category": "Location Insight",
            "icon": "📍",
            "title": f"Highest spend in {top_loc}: ₹{top_loc_amt:,.0f}",
            "detail": f"Most of your money flows out in {top_loc}. Check if this aligns with where you live/work.",
            "action": f"Compare prices in nearby areas to see if spending in {top_loc} is optimised.",
            "color": "#D4A843",
        })

    # ── Summary text ────────────────────────────────────────────────────
    priority_counts = {"high": 0, "medium": 0, "positive": 0}
    for a in advice:
        p = a.get("priority", "low")
        if p in priority_counts:
            priority_counts[p] += 1

    if priority_counts["high"] > 3:
        summary = f"⚠️ {priority_counts['high']} critical areas need immediate attention. Your financial health needs improvement."
    elif priority_counts["high"] > 0:
        summary = f"📊 {priority_counts['high']} high-priority area(s) detected. Address these to significantly improve your score."
    elif priority_counts["positive"] >= 2:
        summary = "🌟 Your finances are in great shape! A few optimisations can make them even better."
    else:
        summary = "✅ Your finances are stable. Focus on the medium-priority suggestions to reach the next level."

    # Sort: high → medium → low → positive
    order = {"high": 0, "medium": 1, "low": 2, "positive": 3}
    advice.sort(key=lambda x: order.get(x.get("priority","low"), 2))

    return {
        "advice":  advice[:8],
        "summary": summary,
        "stats": {
            "total_advice":    len(advice),
            "high_priority":   priority_counts["high"],
            "savings_rate":    round(sav_rate, 1),
            "months_of_data":  len(monthly_exp),
        }
    }
