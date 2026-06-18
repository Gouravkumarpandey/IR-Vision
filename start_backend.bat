@echo off
echo ============================================
echo  ISRO IR Vision Platform — Backend Startup
echo ============================================
echo.

cd /d "%~dp0backend"

echo [1/3] Checking Python...
python --version 2>nul || (echo Python not found! Please install Python 3.10+. & pause & exit)

echo [2/3] Installing dependencies...
pip install -r requirements.txt

echo.
echo [3/3] Starting FastAPI server on http://localhost:8000
echo       API Docs: http://localhost:8000/docs
echo.
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
pause
