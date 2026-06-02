@echo off
echo =======================================
echo   FinSight AI - Starting Backend
echo =======================================
cd /d "%~dp0backend"
start cmd /k "pip install -r requirements.txt && uvicorn main:app --reload --port 8000"
timeout /t 5 >nul
echo =======================================
echo   FinSight AI - Starting Frontend
echo =======================================
cd /d "%~dp0frontend"
start cmd /k "npm install && npm run dev"
echo.
echo Backend:   http://localhost:8000
echo Frontend:  http://localhost:5173
echo API Docs:  http://localhost:8000/docs
echo Chatbot:   Floating button bottom-right
echo.
pause
