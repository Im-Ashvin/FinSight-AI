# FinSight AI — Financial Intelligence Platform v2.0

A full-stack AI-powered personal finance platform with ML forecasting,
OCR scanning, chatbot, PDF reports, and multi-user authentication.

---

## Project Structure

```
finsight/
├── backend/
│   ├── main.py              ← FastAPI app — all 20+ routes
│   ├── database.py          ← SQLite + CSV auto-seeding + CRUD
│   ├── analytics.py         ← Dashboard analytics engine
│   ├── ml_model.py          ← Random Forest + Linear Regression + Isolation Forest
│   ├── auth.py              ← JWT auth, signup/login, password hashing
│   ├── ai_advisor.py        ← Dynamic AI financial recommendations
│   ├── chatbot.py           ← NLP chatbot — answers finance questions from data
│   ├── pdf_report.py        ← ReportLab PDF report with charts + AI insights
│   ├── ocr_scanner.py       ← Tesseract OCR bill/receipt scanner
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx               ← Main shell — 7 tabs, auth guard, user menu
│   │   ├── api.js                ← All Axios API calls (40+ functions)
│   │   ├── constants.js          ← Colors, formatters, category maps
│   │   ├── main.jsx              ← React entry point
│   │   └── components/
│   │       ├── UI.jsx            ← Card, Button, Input, Tooltip, Spinner
│   │       ├── KPICards.jsx      ← Top metrics row
│   │       ├── Charts.jsx        ← 7 Recharts components
│   │       ├── HeatmapBudget.jsx ← Daily heatmap + budget burn bars
│   │       ├── PredictionPanel.jsx   ← Live ML prediction + forecasts
│   │       ├── Transactions.jsx      ← Full paginated table + CRUD
│   │       ├── InsightsPanel.jsx     ← AI insight cards
│   │       ├── AuthPage.jsx          ← Login / Signup page
│   │       ├── AIAdvisor.jsx         ← Expandable AI advice cards
│   │       ├── Chatbot.jsx           ← Floating NLP chatbot
│   │       ├── OCRScanner.jsx        ← Drag-drop bill scanner
│   │       └── PDFReport.jsx         ← Month selector + PDF download
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── data/
│   └── expense_income_savings_dataset.csv   ← 4000 rows, 2024–2026
├── README.md
├── start_windows.bat      ← Double-click to launch everything (Windows)
└── start_mac_linux.sh     ← Run to launch everything (Mac/Linux)
```

---

## Quick Start

### Option A — One command (Mac/Linux)
```bash
cd finsight
chmod +x start_mac_linux.sh
./start_mac_linux.sh
```

### Option B — One command (Windows)
Double-click `start_windows.bat`

### Option C — Manual (PyCharm recommended)

**Terminal 1 — Backend:**
```bash
cd finsight/backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**Terminal 2 — Frontend:**
```bash
cd finsight/frontend
npm install
npm run dev
```

Open: **http://localhost:5173**

---

## Features

### 1. Multi-User Authentication
- Signup / Login with JWT tokens
- Password hashing (PBKDF2-SHA256 — no external dependencies)
- Session persistence via localStorage
- Protected routes — dashboard only accessible when logged in
- User menu with sign out

### 2. Overview Dashboard
- KPI cards: Income, Expense, Savings, Savings Rate (with MoM trend)
- 3-line area cash flow chart (18 months)
- Category donut chart
- Daily spending heatmap calendar (click month/year to change)
- Recent 12 transactions list
- Budget burn-rate bars (green/amber/red)
- AI insight cards

### 3. Analytics Tab
- Monthly grouped bar chart
- Spending DNA radar chart
- Cumulative savings trajectory
- Payment mode horizontal bar chart
- Location spend breakdown

### 4. AI Expense Predictor
- Type any amount + select category + month
- Ensemble ML model (RF 70% + LR 30%)
- Shows: your input vs typical mean, RF prediction, LR prediction,
  % of average, z-score, anomaly flag (Isolation Forest)
- 30-day category forecasts with confidence range
- Power BI CSV export button

### 5. AI Financial Advisor
- 8 dynamic advice cards generated from your actual data
- Priority levels: High (red), Medium (amber), Low (teal), Positive (green)
- Click any card to expand full detail + action step
- Analyses: spending spikes, category budget overruns, savings rate,
  subscription creep, emergency fund, weekend habits, location patterns

### 6. OCR Bill Scanner
- Drag-and-drop or click to upload receipt/bill image
- Tesseract OCR extracts: amount, date, merchant name, category
- Auto category detection via keyword matching
- Editable form before saving (review before confirm)
- Falls back to demo mode if Tesseract not installed

### 7. AI PDF Report
- Month + year selector
- Downloadable PDF with: KPI summary, category bar chart,
  budget comparison table, top 10 transactions, AI advice, improvement tips
- Generated with ReportLab + Matplotlib
- Dark fintech theme in the PDF

### 8. Floating AI Chatbot
- WhatsApp-style floating button (bottom-right)
- Typing animation
- Quick suggestion chips
- Understands: category questions, month comparisons, top expenses,
  savings queries, income totals, trend analysis, breakdowns
- Example: "How much did I spend on Food in March?"
  "What was my highest spending month?"
  "Show my top 5 expenses"

### 9. Transactions Table
- 4000+ rows paginated (20 per page)
- First/prev/next/last pagination
- Filter by: expense type, category, search text
- Add new transaction form
- Delete with confirmation
- All fields correctly mapped (date, category, amount, payment_mode, location, expense_type)

### 10. Power BI Integration
- GET /export/powerbi → clean CSV download
- Power BI Desktop: Get Data → Web → http://localhost:8000/export/powerbi

---

## Dashboard Tabs

| # | Tab | Description |
|---|-----|-------------|
| 1 | Overview | KPIs, cash flow chart, heatmap, recent transactions, budget bars |
| 2 | Analytics | Bar chart, radar, savings trajectory, payment & location charts |
| 3 | Predict | Live ML prediction + 30-day forecasts + Power BI export |
| 4 | AI Advisor | 8 expandable AI advice cards with priority levels |
| 5 | Scan Bill | OCR receipt scanner — upload image, auto-extract data |
| 6 | PDF Report | Download monthly AI-generated PDF financial report |
| 7 | Transactions | Full paginated table with add/delete and filters |

---

## API Routes

| Method | Route | Description |
|--------|-------|-------------|
| POST | /auth/signup | Register new user |
| POST | /auth/login | Login, get JWT token |
| GET | /auth/me | Get current user |
| GET | /transactions | Paginated transaction list |
| POST | /transactions | Add transaction |
| DELETE | /transactions/{id} | Delete transaction |
| GET | /analytics/monthly | Monthly income/expense/savings |
| GET | /analytics/categories | Category totals + averages |
| GET | /analytics/budget | Current month budget status |
| GET | /analytics/recent | Recent N transactions |
| GET | /analytics/heatmap | Daily spend for a month |
| GET | /analytics/insights | AI insight cards |
| GET | /analytics/payment-modes | Payment mode breakdown |
| GET | /analytics/locations | Location spend breakdown |
| GET | /analytics/savings-trajectory | Cumulative savings |
| POST | /predict | ML expense prediction |
| GET | /predict/forecasts | 30-day category forecasts |
| GET | /ai-advisor | AI financial advice cards |
| POST | /chat | Chatbot NLP answer |
| POST | /ocr/scan | OCR bill image scan |
| GET | /report/pdf | Download PDF report |
| GET | /report/months | Available months for report |
| GET | /export/powerbi | Power BI CSV export |

---

## OCR Setup (Optional — for real bill scanning)

**Linux/Mac:**
```bash
sudo apt install tesseract-ocr    # Ubuntu/Debian
brew install tesseract            # Mac
pip install pytesseract Pillow
```

**Windows:**
1. Download installer: https://github.com/UB-Mannheim/tesseract/wiki
2. Add to PATH
3. `pip install pytesseract Pillow`

Without Tesseract, the scanner runs in demo mode with mock data.

---

## PDF Report Setup
```bash
pip install reportlab matplotlib
```

---

## ML Models

| Model | Purpose | Features Used |
|-------|---------|---------------|
| Random Forest (200 trees) | Primary amount predictor | Category, Payment Mode, Month, Weekend, Year |
| Linear Regression | Secondary predictor (30% weight) | Same features |
| Isolation Forest | Anomaly detection | Amount, Category, Month |

Models are trained on first run and cached as `.pkl` files in `data/models/`.
Delete that folder to force retraining.

---

## Dataset

Your real dataset: `data/expense_income_savings_dataset.csv`
- 4,000 rows
- Date range: Jan 2024 – May 2026
- Categories: Bills, Entertainment, Food, Freelance, Medical, Petrol, Recharge, Rent, Salary, Savings, Shopping, Subscription, Travel
- Locations: Bangalore, Calicut, Chennai, Kannur, Kochi, Trivandrum
- Payment modes: UPI, Net Banking, Card, Cash

---

## PyCharm Setup Tips

1. Open `finsight/` as project root
2. Go to File → Settings → Python Interpreter → Add → Virtualenv
3. Open two terminals: one for backend, one for frontend
4. Mark `backend/` as Sources Root (right-click → Mark Directory As)
5. Run backend: `uvicorn main:app --reload --port 8000`
6. Run frontend: `npm install && npm run dev`
