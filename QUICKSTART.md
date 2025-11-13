# Quick Start Guide

Follow these steps to get your Yahoo Fantasy Football dashboard up and running in minutes!

## Step 1: Install Dependencies

```bash
cd yahoo-fantasy-app/backend
pip install -r requirements.txt
```

## Step 2: Create Your Environment File

```bash
cp .env.example .env
```

## Step 3: Generate a Secret Key

Run this command to generate a random secret key:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

Copy the output - you'll need it for the next step.

## Step 4: Fill in Your Credentials

Open `backend/.env` in a text editor and fill in:

```env
YAHOO_CLIENT_ID=<your Client ID from Yahoo Developer>
YAHOO_CLIENT_SECRET=<your Client Secret from Yahoo Developer>
YAHOO_APP_ID=<your App ID from Yahoo Developer>
LEAGUE_ID=44817
GAME_ID=449
FLASK_SECRET_KEY=<paste the secret key you generated above>
REDIRECT_URI=http://localhost:5000/callback
```

### Where to find your Yahoo credentials:

1. Go to https://developer.yahoo.com/apps/
2. Find your app (or create one if you haven't)
3. You'll see:
   - **App ID** (at the top)
   - **Client ID** (OAuth section)
   - **Client Secret** (OAuth section - click "Show" to reveal)

### Important: Update Yahoo Developer Settings

Make sure your Yahoo app has:
- **Redirect URI**: `http://localhost:5000/callback`
- **API Permissions**: Fantasy Sports (Read)
- **OAuth Client Type**: Confidential Client

## Step 5: Start the Backend

```bash
cd backend
python run.py
```

You should see:
```
🏈 Yahoo Fantasy Football Dashboard - Starting...
✅ Environment configured correctly
✅ Data directory ready
🚀 Server starting on http://localhost:5000
```

## Step 6: Start the Frontend

Open a **NEW terminal window** and run:

```bash
cd yahoo-fantasy-app/frontend
python -m http.server 8000
```

## Step 7: Open Your Dashboard

1. Open your web browser
2. Go to: http://localhost:8000
3. Click "Login with Yahoo"
4. Authorize the app
5. You're done! 🎉

## Troubleshooting

### Port already in use?

If port 5000 or 8000 is already taken, you can use different ports:

Backend:
```python
# In app.py, change the last line to:
app.run(debug=True, port=5001)  # or any port you want
```

Frontend:
```bash
python -m http.server 8001  # or any port you want
```

Don't forget to update `API_BASE_URL` in `frontend/app.js` if you change the backend port!

### OAuth Error?

Make sure your Redirect URI in Yahoo Developer Console **exactly matches**:
```
http://localhost:5000/callback
```

No trailing slash, no extra spaces!

### Still having issues?

Check the full README.md for detailed troubleshooting steps.
