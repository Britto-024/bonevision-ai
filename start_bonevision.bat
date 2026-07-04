@echo off
echo ========================================================
echo               BoneVision AI - Startup
echo ========================================================
echo.

echo [1/3] Starting Backend Server (FastAPI)...
start "BoneVision Backend" cmd /k ".\venv\Scripts\activate.bat && uvicorn server.main:app --host 0.0.0.0 --port 8000"

echo [2/3] Starting Frontend Server (React)...
cd client
start "BoneVision Frontend" cmd /k "npm run dev"

echo [3/3] Waiting for servers to initialize...
timeout /t 5 /nobreak > nul

echo Opening BoneVision AI in your default browser...
start http://localhost:5173

echo.
echo ========================================================
echo Done! 
echo Keep the two newly opened black windows running in the 
echo background while you use the app.
echo ========================================================
timeout /t 3 > nul
exit
