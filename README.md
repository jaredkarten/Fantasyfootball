# Yahoo Fantasy Football League Dashboard

A custom web application to track your Yahoo Fantasy Football league with live results, standings, awards, and statistics.

## 🚀 New to This? Start Here!

**First time setting up?** We have super easy guides for you:

1. **START_HERE.txt** - Quick 5-step overview (start with this!)
2. **EASY_SETUP.md** - Detailed step-by-step guide with explanations
3. **SETUP_CHECKLIST.txt** - Printable checklist to follow along

**Windows users**: Just double-click the `.bat` files! They do everything for you.

## Features

- **Live Standings**: Real-time league standings with wins, losses, points for/against
- **Weekly Matchups**: View current and past week matchups with scores
- **Awards & Achievements**: Track season records like highest score, biggest blowout, closest matchup
- **Statistics Dashboard**: League-wide stats and analytics
- **Auto-refresh**: Automatically updates data every 30 minutes during game days
- **OAuth Integration**: Secure login with your Yahoo account

## Prerequisites

- Python 3.8 or higher
- A Yahoo Developer account with API credentials
- Your Fantasy Football League ID

## Quick Start (Windows Users)

If you're on Windows, we've created easy-to-use scripts for you:

1. **Run Setup Helper**: Double-click `setup.bat` to generate your secret key and get setup instructions
2. **Configure Credentials**: Edit `backend/.env` with your Yahoo API credentials
3. **Start Backend**: Double-click `start-backend.bat`
4. **Start Frontend**: Double-click `start-frontend.bat` (in a new window)
5. **Open Browser**: Go to http://localhost:8000

For detailed setup instructions, see below or check `QUICKSTART.md`

## Setup Instructions

### 1. Install Python Dependencies

```bash
cd backend
pip install -r requirements.txt
```

Or on Windows:
```cmd
cd backend
pip install -r requirements.txt
```

### 2. Configure Environment Variables

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Open `.env` and fill in your credentials:

```env
YAHOO_CLIENT_ID=your_client_id_here
YAHOO_CLIENT_SECRET=your_client_secret_here
YAHOO_APP_ID=your_app_id_here
LEAGUE_ID=44817
GAME_ID=449
FLASK_SECRET_KEY=generate_a_random_string_here
REDIRECT_URI=http://localhost:5000/callback
```

**Important Notes:**
- Get your Client ID and Client Secret from https://developer.yahoo.com/apps/
- `LEAGUE_ID` is `44817` (your league ID)
- `GAME_ID` is `449` for 2024 NFL season, `423` for 2023, etc.
- For `FLASK_SECRET_KEY`, generate a random string (you can use: `python -c "import secrets; print(secrets.token_hex(32))"`)
- Make sure `REDIRECT_URI` matches what you set in Yahoo Developer Console

### 3. Update Yahoo Developer Settings

Go to your Yahoo Developer app settings and make sure:
- **Redirect URI** is set to: `http://localhost:5000/callback`
- **API Permissions** include "Fantasy Sports" (Read)
- **OAuth Client Type** is "Confidential Client"

### 4. Run the Backend Server

```bash
cd backend
python app.py
```

The backend will start on `http://localhost:5000`

### 5. Run the Frontend

Open a new terminal and start a simple HTTP server in the frontend directory:

```bash
cd frontend
python -m http.server 8000
```

Or if you prefer Node.js:
```bash
npx http-server -p 8000
```

### 6. Access Your App

Open your browser and go to: `http://localhost:8000`

Click "Login with Yahoo" and authorize the app to access your fantasy league data.

## Usage

### First Time Setup

1. Click "Login with Yahoo"
2. Authorize the app to access your fantasy data
3. You'll be redirected back to the dashboard
4. Your league data will automatically load

### Navigating the Dashboard

- **Standings Tab**: View current league standings
- **This Week Tab**: See current/past week matchups (select week from dropdown)
- **Awards Tab**: View season records and achievements
- **Stats Tab**: League-wide statistics and analytics

### Data Updates

- The app automatically refreshes data every 30 minutes
- You can manually refresh any tab using the "Refresh" button
- Historical data is stored locally in `data/league_data.json`

## Project Structure

```
yahoo-fantasy-app/
├── backend/
│   ├── app.py              # Flask server with Yahoo OAuth
│   ├── requirements.txt    # Python dependencies
│   ├── .env.example        # Environment variables template
│   └── .env                # Your credentials (DO NOT COMMIT)
├── frontend/
│   ├── index.html          # Main HTML file
│   ├── styles.css          # Styling
│   └── app.js              # JavaScript logic
├── data/
│   └── league_data.json    # Historical data storage
├── .gitignore              # Git ignore rules
└── README.md               # This file
```

## Deploying to GitHub Pages (Frontend Only)

To host the frontend on GitHub Pages:

1. Create a new repository on GitHub
2. Push your code:
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/yourusername/your-repo.git
git push -u origin main
```

3. For the backend, you'll need to deploy to a service like:
   - **Heroku**: Free tier available
   - **Railway**: Easy deployment
   - **PythonAnywhere**: Python-specific hosting
   - **Render**: Free tier for web services

4. Update the `API_BASE_URL` in `frontend/app.js` to point to your deployed backend

## Troubleshooting

### "Not authenticated" error
- Make sure you've logged in with Yahoo
- Check that your OAuth credentials are correct in `.env`
- Verify the redirect URI matches in both `.env` and Yahoo Developer Console

### "Failed to fetch" errors
- Ensure the backend server is running on port 5000
- Check the browser console for CORS errors
- Verify your Client ID and Secret are correct

### No data appearing
- Make sure your league ID is correct (44817)
- Check that the current week has games/data
- Look at the backend terminal for error messages

### Rate limiting
- Yahoo allows 1,000 API requests per hour
- If you hit the limit, wait an hour or reduce refresh frequency

## Yahoo API Game IDs

- 2024 NFL: 449
- 2023 NFL: 423
- 2022 NFL: 406
- 2021 NFL: 399

Update `GAME_ID` in `.env` for different seasons.

## Security Notes

- **NEVER commit your `.env` file** - it contains sensitive credentials
- The `.gitignore` file is set up to exclude `.env` automatically
- When deploying, use environment variables or secrets management
- Keep your Client Secret private

## Future Enhancements

Ideas for expansion:
- [ ] Player stats and trending
- [ ] Trade analyzer
- [ ] Playoff bracket visualization
- [ ] Email notifications for close games
- [ ] Historical season comparisons
- [ ] Custom scoring breakdowns
- [ ] Waiver wire recommendations

## Support

For issues with:
- **Yahoo API**: https://developer.yahoo.com/fantasysports/guide/
- **Flask**: https://flask.palletsprojects.com/
- **This app**: Check the troubleshooting section above

## License

This project is for personal use. Yahoo Fantasy Sports API terms apply.
