@echo off
echo Starting CardioRisk AI Hospital Heart Disease System...
echo --------------------------------------------------------
echo Running on http://127.0.0.1:8080
echo Press Ctrl+C to stop the server.
echo --------------------------------------------------------
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8080
pause
