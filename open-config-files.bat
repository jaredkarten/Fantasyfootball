@echo off
cls
echo ========================================
echo Opening Configuration Files
echo ========================================
echo.
echo This will open:
echo   1. SECRET_KEY.txt (your generated secret)
echo   2. .env (where you enter credentials)
echo.
echo In Notepad so you can copy the secret key
echo into the .env file easily!
echo.
pause
echo.

echo Opening SECRET_KEY.txt...
if exist backend\SECRET_KEY.txt (
    notepad backend\SECRET_KEY.txt
    echo ✅ Opened SECRET_KEY.txt
) else (
    echo ❌ SECRET_KEY.txt not found!
    echo    Run setup.bat first to generate it.
    echo.
    pause
    exit
)

echo.
echo Opening .env file...
if exist backend\.env (
    notepad backend\.env
    echo ✅ Opened .env file
) else (
    echo ❌ .env file not found!
    echo    Run setup.bat first to create it.
    echo.
    pause
    exit
)

echo.
echo ========================================
echo Both files are now open!
echo ========================================
echo.
echo INSTRUCTIONS:
echo.
echo 1. Look at SECRET_KEY.txt
echo 2. Copy the long secret key
echo 3. Switch to the .env file
echo 4. Find the line: FLASK_SECRET_KEY=your_random_secret_key_here
echo 5. Replace "your_random_secret_key_here" with your actual secret
echo 6. Fill in your Yahoo credentials too:
echo    - YAHOO_CLIENT_ID
echo    - YAHOO_CLIENT_SECRET
echo    - YAHOO_APP_ID
echo 7. Save the .env file (Ctrl+S)
echo 8. Close both Notepad windows
echo.
echo Press any key when done...
pause > nul
