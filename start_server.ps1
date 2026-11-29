Write-Host "Starting CardioRisk AI Hospital Heart Disease System..." -ForegroundColor Cyan
Write-Host "Running on http://127.0.0.1:8080" -ForegroundColor Green
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8080
