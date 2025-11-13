@echo off
echo ========================================
echo Yahoo Fantasy Football Dashboard
echo Starting Frontend Server...
echo ========================================
echo.
echo Open your browser to: http://localhost:8000
echo.
echo Press CTRL+C to stop the server
echo.

cd frontend
python -m http.server 8000

pause
