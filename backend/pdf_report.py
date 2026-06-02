"""
pdf_report.py  —  Monthly AI-powered PDF Financial Report
Uses ReportLab for PDF generation with charts via matplotlib.
"""

import os, io
from datetime import datetime

import pandas as pd
import numpy as np

BASE_DIR   = os.path.dirname(os.path.abspath(__file__))
REPORT_DIR = os.path.join(BASE_DIR, "..", "data", "reports")
os.makedirs(REPORT_DIR, exist_ok=True)

# ── Color palette ─────────────────────────────────────────────────────────
GOLD   = (212/255, 168/255, 67/255)
TEAL   = (45/255,  212/255, 191/255)
ROSE   = (244/255, 63/255,  94/255)
DARK   = (10/255,  12/255,  16/255)
CARD   = (22/255,  26/255,  34/255)
MUTED  = (107/255, 114/255, 128/255)
WHITE  = (1.0, 1.0, 1.0)
AMBER  = (245/255, 158/255, 11/255)
GREEN  = (16/255,  185/255, 129/255)

BUDGETS = {
    "Food": 350, "Bills": 3100, "Entertainment": 1450, "Medical": 3600,
    "Petrol": 1850, "Recharge": 680, "Rent": 17000, "Shopping": 4100,
    "Subscription": 500, "Travel": 450,
}

MONTH_ORDER = ["January","February","March","April","May","June",
               "July","August","September","October","November","December"]


def _rl_color(rgb):
    try:
        from reportlab.lib.colors import Color
        return Color(*rgb)
    except Exception:
        return None


def _fmt(n: float) -> str:
    n = abs(n)
    if n >= 100000: return f"Rs.{n/100000:.1f}L"
    if n >= 1000:   return f"Rs.{n/1000:.1f}K"
    return f"Rs.{n:,.0f}"


def _make_bar_chart(labels, values, colors, title, width=400, height=160):
    """Returns a matplotlib PNG as bytes."""
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt

        fig, ax = plt.subplots(figsize=(width/72, height/72))
        fig.patch.set_facecolor((*CARD, 1))
        ax.set_facecolor((*CARD, 1))

        bars = ax.bar(labels, values, color=[(*c, 0.85) for c in colors], width=0.5, edgecolor='none')
        ax.set_title(title, color=WHITE, fontsize=8, pad=6)
        ax.tick_params(colors=(*MUTED, 1), labelsize=6)
        ax.spines[['top','right','left','bottom']].set_visible(False)
        ax.yaxis.set_visible(False)
        for bar, val in zip(bars, values):
            ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + max(values)*0.02,
                    _fmt(val), ha='center', va='bottom', color=WHITE, fontsize=5)
        plt.tight_layout(pad=0.5)
        buf = io.BytesIO()
        plt.savefig(buf, format='png', dpi=150, bbox_inches='tight', facecolor=fig.get_facecolor())
        plt.close()
        buf.seek(0)
        return buf.getvalue()
    except Exception:
        return None


def _make_pie_chart(labels, values, colors, title, size=160):
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt

        fig, ax = plt.subplots(figsize=(size/72, size/72))
        fig.patch.set_facecolor((*CARD, 1))
        wedges, _ = ax.pie(values, colors=[(*c, 0.9) for c in colors],
                           startangle=90, wedgeprops=dict(width=0.55))
        ax.set_title(title, color=WHITE, fontsize=7, pad=4)
        plt.tight_layout(pad=0)
        buf = io.BytesIO()
        plt.savefig(buf, format='png', dpi=150, bbox_inches='tight', facecolor=fig.get_facecolor())
        plt.close()
        buf.seek(0)
        return buf.getvalue()
    except Exception:
        return None


def generate_report(year: int = None, month: str = None) -> bytes:
    """Generate full PDF report. Returns bytes."""
    from database import get_all_transactions
    from health_score import calculate_financial_health
    from ai_advisor import get_ai_advice

    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.units import mm
        from reportlab.lib.colors import Color, HexColor
        from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer,
                                        Table, TableStyle, HRFlowable, Image as RLImage)
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
    except ImportError:
        raise RuntimeError("reportlab not installed. Run: pip install reportlab")

    df = get_all_transactions()
    df["Amount"] = pd.to_numeric(df["Amount"], errors="coerce").fillna(0)
    df["Date"]   = pd.to_datetime(df["Date"], errors="coerce")

    if year is None:
        year = int(df["Year"].max()) if not df.empty else datetime.today().year
    if month is None:
        available = df[df["Year"] == year]["Month"].unique().tolist()
        month = available[-1] if available else datetime.today().strftime("%B")

    month_df  = df[(df["Year"] == year) & (df["Month"] == month)]
    expenses  = df[df["Expense_Type"] == "Expense"]
    month_exp = month_df[month_df["Expense_Type"] == "Expense"]
    month_inc = month_df[month_df["Expense_Type"] == "Income"]
    month_sav = month_df[month_df["Expense_Type"] == "Savings"]

    total_inc = float(month_inc["Amount"].sum())
    total_exp = float(month_exp["Amount"].sum())
    total_sav = float(month_sav["Amount"].sum())
    sav_rate  = (total_sav / total_inc * 100) if total_inc > 0 else 0

    health    = calculate_financial_health()
    advisor   = get_ai_advice()

    # ── PDF setup ─────────────────────────────────────────────────────────
    buf  = io.BytesIO()
    doc  = SimpleDocTemplate(buf, pagesize=A4,
                             leftMargin=15*mm, rightMargin=15*mm,
                             topMargin=15*mm, bottomMargin=15*mm)

    BG   = Color(*DARK)
    GOLD_C = Color(*GOLD)
    TEAL_C = Color(*TEAL)
    ROSE_C = Color(*ROSE)
    CARD_C = Color(*CARD)
    WHITE_C= Color(*WHITE)
    MUTED_C= Color(*MUTED)
    GREEN_C= Color(*GREEN)
    AMBER_C= Color(*AMBER)

    styles = getSampleStyleSheet()
    def S(name, **kw):
        return ParagraphStyle(name, **{
            "fontName": "Helvetica", "textColor": WHITE_C, "backColor": None, **kw
        })

    H1   = S("H1",   fontSize=22, leading=28, alignment=TA_CENTER, textColor=GOLD_C,   fontName="Helvetica-Bold")
    H2   = S("H2",   fontSize=14, leading=20, alignment=TA_LEFT,   textColor=GOLD_C,   fontName="Helvetica-Bold")
    H3   = S("H3",   fontSize=10, leading=14, alignment=TA_LEFT,   textColor=TEAL_C,   fontName="Helvetica-Bold")
    BODY = S("BODY", fontSize=8,  leading=13, alignment=TA_LEFT,   textColor=WHITE_C)
    MUTE = S("MUTE", fontSize=7,  leading=11, alignment=TA_LEFT,   textColor=MUTED_C)
    CENT = S("CENT", fontSize=8,  leading=13, alignment=TA_CENTER, textColor=WHITE_C)
    BIG  = S("BIG",  fontSize=28, leading=34, alignment=TA_CENTER, textColor=GOLD_C,   fontName="Helvetica-Bold")

    story = []

    def hr():
        story.append(HRFlowable(width="100%", thickness=0.5, color=Color(0.12,0.14,0.18)))
        story.append(Spacer(1, 4*mm))

    def space(n=3):
        story.append(Spacer(1, n*mm))

    def kv_table(rows, col_widths=None):
        """Two-column key-value table."""
        if col_widths is None:
            col_widths = [80*mm, 80*mm]
        t = Table(rows, colWidths=col_widths)
        t.setStyle(TableStyle([
            ("BACKGROUND",  (0,0),(-1,-1), CARD_C),
            ("TEXTCOLOR",   (0,0),(-1,-1), WHITE_C),
            ("FONTSIZE",    (0,0),(-1,-1), 8),
            ("FONTNAME",    (0,0),(0,-1),  "Helvetica-Bold"),
            ("ROWBACKGROUNDS",(0,0),(-1,-1),[CARD_C, Color(0.1,0.12,0.16)]),
            ("TOPPADDING",  (0,0),(-1,-1), 4),
            ("BOTTOMPADDING",(0,0),(-1,-1),4),
            ("LEFTPADDING", (0,0),(-1,-1), 6),
            ("RIGHTPADDING",(0,0),(-1,-1), 6),
            ("GRID",        (0,0),(-1,-1), 0.3, Color(0.15,0.17,0.22)),
        ]))
        story.append(t)

    # ═══════════════════════════════════════════════════════════════════════
    # PAGE 1 — COVER
    # ═══════════════════════════════════════════════════════════════════════
    space(10)
    story.append(Paragraph("◈ FinSight", H1))
    space(2)
    story.append(Paragraph("AI-Powered Financial Intelligence Report", S("sub", fontSize=11, alignment=TA_CENTER, textColor=MUTED_C)))
    space(4)
    story.append(Paragraph(f"{month} {year}", S("period", fontSize=18, alignment=TA_CENTER, textColor=TEAL_C, fontName="Helvetica-Bold")))
    space(2)
    story.append(Paragraph(f"Generated: {datetime.today().strftime('%d %b %Y, %I:%M %p')}", MUTE))
    hr()

    # KPI boxes
    kpi_data = [
        [Paragraph("TOTAL INCOME", MUTE), Paragraph("TOTAL EXPENSES", MUTE),
         Paragraph("NET SAVINGS",  MUTE), Paragraph("SAVINGS RATE",   MUTE)],
        [Paragraph(_fmt(total_inc), S("kv", fontSize=16, alignment=TA_CENTER, textColor=GOLD_C, fontName="Helvetica-Bold")),
         Paragraph(_fmt(total_exp), S("kv", fontSize=16, alignment=TA_CENTER, textColor=ROSE_C, fontName="Helvetica-Bold")),
         Paragraph(_fmt(total_sav), S("kv", fontSize=16, alignment=TA_CENTER, textColor=TEAL_C, fontName="Helvetica-Bold")),
         Paragraph(f"{sav_rate:.1f}%", S("kv", fontSize=16, alignment=TA_CENTER, textColor=GREEN_C, fontName="Helvetica-Bold"))],
    ]
    kpi_t = Table(kpi_data, colWidths=[42*mm]*4)
    kpi_t.setStyle(TableStyle([
        ("BACKGROUND",   (0,0),(-1,-1), CARD_C),
        ("TEXTCOLOR",    (0,0),(-1,-1), WHITE_C),
        ("ALIGN",        (0,0),(-1,-1), "CENTER"),
        ("VALIGN",       (0,0),(-1,-1), "MIDDLE"),
        ("TOPPADDING",   (0,0),(-1,-1), 8),
        ("BOTTOMPADDING",(0,0),(-1,-1), 8),
        ("GRID",         (0,0),(-1,-1), 0.4, Color(0.15,0.17,0.22)),
        ("ROUNDEDCORNERS",(0,0),(-1,-1), 4),
    ]))
    story.append(kpi_t)
    space(6)

    # Health Score
    story.append(Paragraph("Financial Health Score", H2))
    space(2)
    score = health.get("score", 0)
    s_color = GREEN_C if score >= 70 else (AMBER_C if score >= 50 else ROSE_C)
    score_data = [
        [Paragraph(f"{score}/100", S("sc", fontSize=36, alignment=TA_CENTER, textColor=s_color, fontName="Helvetica-Bold")),
         Paragraph(health.get("label","—"), S("sl", fontSize=18, alignment=TA_CENTER, textColor=s_color))],
    ]
    score_t = Table(score_data, colWidths=[85*mm, 85*mm])
    score_t.setStyle(TableStyle([
        ("BACKGROUND", (0,0),(-1,-1), CARD_C),
        ("ALIGN",      (0,0),(-1,-1), "CENTER"),
        ("VALIGN",     (0,0),(-1,-1), "MIDDLE"),
        ("TOPPADDING", (0,0),(-1,-1), 10),
        ("BOTTOMPADDING",(0,0),(-1,-1),10),
        ("GRID",       (0,0),(-1,-1), 0.4, Color(0.15,0.17,0.22)),
    ]))
    story.append(score_t)
    space(4)

    # Score breakdown
    breakdown = health.get("breakdown", [])
    if breakdown:
        story.append(Paragraph("Score Breakdown", H3))
        space(2)
        bd_rows = [[Paragraph("Factor", MUTE), Paragraph("Score", MUTE),
                    Paragraph("Max", MUTE), Paragraph("Value", MUTE)]]
        for b in breakdown:
            bd_rows.append([
                Paragraph(b["factor"], BODY),
                Paragraph(str(b["score"]), S("s", fontSize=8, textColor=Color(*TEAL))),
                Paragraph(str(b["max"]),   MUTE),
                Paragraph(str(b["value"]), BODY),
            ])
        bd_t = Table(bd_rows, colWidths=[70*mm, 25*mm, 20*mm, 55*mm])
        bd_t.setStyle(TableStyle([
            ("BACKGROUND",    (0,0),(-1,0),  Color(0.1,0.12,0.16)),
            ("BACKGROUND",    (0,1),(-1,-1), CARD_C),
            ("ROWBACKGROUNDS",(0,1),(-1,-1), [CARD_C, Color(0.1,0.12,0.16)]),
            ("TEXTCOLOR",     (0,0),(-1,-1), WHITE_C),
            ("FONTSIZE",      (0,0),(-1,-1), 8),
            ("TOPPADDING",    (0,0),(-1,-1), 4),
            ("BOTTOMPADDING", (0,0),(-1,-1), 4),
            ("LEFTPADDING",   (0,0),(-1,-1), 6),
            ("GRID",          (0,0),(-1,-1), 0.3, Color(0.15,0.17,0.22)),
        ]))
        story.append(bd_t)
        space(4)

    # ═══════════════════════════════════════════════════════════════════════
    # PAGE 2 — EXPENSE ANALYSIS
    # ═══════════════════════════════════════════════════════════════════════
    hr()
    story.append(Paragraph(f"Expense Analysis — {month} {year}", H2))
    space(3)

    # Category breakdown table
    cat_totals = month_exp.groupby("Category")["Amount"].sum().sort_values(ascending=False)
    if not cat_totals.empty:
        story.append(Paragraph("Category Breakdown", H3))
        space(2)
        total_month_exp = float(cat_totals.sum())
        cat_rows = [[Paragraph("Category", MUTE), Paragraph("Amount", MUTE),
                     Paragraph("% of Total", MUTE), Paragraph("vs Budget", MUTE)]]
        for cat, amt in cat_totals.items():
            pct  = amt / total_month_exp * 100 if total_month_exp > 0 else 0
            bud  = BUDGETS.get(cat, 0)
            bud_txt = f"{(amt/bud*100):.0f}%" if bud > 0 else "N/A"
            bud_color = ROSE_C if bud > 0 and amt > bud else GREEN_C
            cat_rows.append([
                Paragraph(cat,       BODY),
                Paragraph(_fmt(amt), BODY),
                Paragraph(f"{pct:.1f}%", BODY),
                Paragraph(bud_txt,   S("bt", fontSize=8, textColor=bud_color)),
            ])
        cat_t = Table(cat_rows, colWidths=[55*mm, 40*mm, 35*mm, 40*mm])
        cat_t.setStyle(TableStyle([
            ("BACKGROUND",    (0,0),(-1,0),  Color(0.1,0.12,0.16)),
            ("ROWBACKGROUNDS",(0,1),(-1,-1), [CARD_C, Color(0.1,0.12,0.16)]),
            ("TEXTCOLOR",     (0,0),(-1,-1), WHITE_C),
            ("FONTSIZE",      (0,0),(-1,-1), 8),
            ("TOPPADDING",    (0,0),(-1,-1), 4),
            ("BOTTOMPADDING", (0,0),(-1,-1), 4),
            ("LEFTPADDING",   (0,0),(-1,-1), 6),
            ("GRID",          (0,0),(-1,-1), 0.3, Color(0.15,0.17,0.22)),
        ]))
        story.append(cat_t)
        space(4)

        # Bar chart
        cat_colors = [TEAL, GOLD, ROSE, AMBER, GREEN, (139/255,92/255,246/255),
                      (56/255,189/255,248/255), (251/255,146/255,60/255)]
        chart_bytes = _make_bar_chart(
            list(cat_totals.index[:8]),
            [float(v) for v in cat_totals.values[:8]],
            cat_colors[:len(cat_totals)],
            f"Category Spend — {month} {year}",
            width=500, height=180,
        )
        if chart_bytes:
            story.append(RLImage(io.BytesIO(chart_bytes), width=170*mm, height=60*mm))
            space(4)

    # Top 10 transactions
    story.append(Paragraph("Top 10 Transactions", H3))
    space(2)
    top10 = month_exp.nlargest(10, "Amount")
    txn_rows = [[Paragraph("Date",     MUTE), Paragraph("Category", MUTE),
                 Paragraph("Amount",   MUTE), Paragraph("Location", MUTE),
                 Paragraph("Payment",  MUTE)]]
    for _, r in top10.iterrows():
        txn_rows.append([
            Paragraph(str(r["Date"])[:10],        BODY),
            Paragraph(str(r["Category"]),         BODY),
            Paragraph(_fmt(float(r["Amount"])),   BODY),
            Paragraph(str(r.get("Location","")),  BODY),
            Paragraph(str(r.get("Payment_Mode","")), BODY),
        ])
    txn_t = Table(txn_rows, colWidths=[32*mm, 32*mm, 32*mm, 32*mm, 32*mm])
    txn_t.setStyle(TableStyle([
        ("BACKGROUND",    (0,0),(-1,0),  Color(0.1,0.12,0.16)),
        ("ROWBACKGROUNDS",(0,1),(-1,-1), [CARD_C, Color(0.1,0.12,0.16)]),
        ("TEXTCOLOR",     (0,0),(-1,-1), WHITE_C),
        ("FONTSIZE",      (0,0),(-1,-1), 7.5),
        ("TOPPADDING",    (0,0),(-1,-1), 3),
        ("BOTTOMPADDING", (0,0),(-1,-1), 3),
        ("LEFTPADDING",   (0,0),(-1,-1), 4),
        ("GRID",          (0,0),(-1,-1), 0.3, Color(0.15,0.17,0.22)),
    ]))
    story.append(txn_t)
    space(4)

    # ═══════════════════════════════════════════════════════════════════════
    # PAGE 3 — AI INSIGHTS & FORECASTS
    # ═══════════════════════════════════════════════════════════════════════
    hr()
    story.append(Paragraph("AI Financial Advisor Insights", H2))
    space(2)
    story.append(Paragraph(advisor.get("summary",""), BODY))
    space(3)

    for adv in advisor.get("advice", [])[:6]:
        p = adv.get("priority","low")
        c = ROSE_C if p=="high" else (AMBER_C if p=="medium" else (GREEN_C if p=="positive" else TEAL_C))
        story.append(Paragraph(f"{adv.get('icon','')} {adv.get('title','')}", S("at",fontSize=9,textColor=c,fontName="Helvetica-Bold")))
        story.append(Paragraph(adv.get("detail",""), MUTE))
        story.append(Paragraph(f"→ {adv.get('action','')}", S("ac",fontSize=7.5,textColor=TEAL_C)))
        space(2)

    # Suggestions
    space(2)
    story.append(Paragraph("Improvement Suggestions", H3))
    space(2)
    for sug in health.get("suggestions",[])[:4]:
        p = sug.get("priority","low")
        c = ROSE_C if p=="high" else (AMBER_C if p=="medium" else TEAL_C)
        story.append(Paragraph(f"  {sug.get('icon','')}  {sug.get('text','')}", S("sg",fontSize=8,textColor=c)))
        space(1)

    # Footer
    space(6)
    hr()
    story.append(Paragraph(
        f"FinSight AI Financial Intelligence Platform  ·  Report for {month} {year}  ·  Confidential",
        S("ft", fontSize=7, alignment=TA_CENTER, textColor=MUTED_C)
    ))

    doc.build(story)
    buf.seek(0)
    return buf.read()
