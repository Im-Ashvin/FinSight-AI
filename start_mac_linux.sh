#!/bin/bash
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
echo "======================================="
echo "  FinSight AI — Starting Backend"
echo "======================================="
cd "$ROOT/backend"
pip install -r requirements.txt --quiet
uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!
echo "Backend PID: $BACKEND_PID"
sleep 3
echo "======================================="
echo "  FinSight AI — Starting Frontend"
echo "======================================="
cd "$ROOT/frontend"
npm install --silent
npm run dev &
FRONTEND_PID=$!
echo ""
echo "  Backend:   http://localhost:8000"
echo "  Frontend:  http://localhost:5173"
echo "  API Docs:  http://localhost:8000/docs"
echo "  Chatbot:   Floating button (bottom-right)"
echo ""
echo "Press Ctrl+C to stop"
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null" EXIT
wait
