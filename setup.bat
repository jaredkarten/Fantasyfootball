@echo off
cls
echo ========================================
echo Yahoo Fantasy Football Dashboard
echo Setup Helper
echo ========================================
echo.
echo This will:
echo   1. Create your .env file
echo   2. Generate a secret key
echo   3. Save it to SECRET_KEY.txt
echo.
echo Press any key to continue...
pause > nul
echo.

cd backend
python setup_helper.py

echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo NEXT STEPS:
echo.
echo 1. Open: backend\SECRET_KEY.txt (with Notepad)
echo 2. Copy the secret key from that file
echo 3. Open: backend\.env (with Notepad)
echo 4. Fill in your Yahoo API credentials:
echo    - YAHOO_CLIENT_ID
echo    - YAHOO_CLIENT_SECRET
echo    - YAHOO_APP_ID
echo    - FLASK_SECRET_KEY (paste the secret from step 2)
echo.
echo 5. Then come back here and press any key to finish...
echo.
pause
