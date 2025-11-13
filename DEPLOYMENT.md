# Deployment Guide

This guide will help you deploy your Yahoo Fantasy Football dashboard to the internet so you can access it from anywhere.

## Deployment Strategy

Since this app has two parts (frontend and backend), you have several options:

### Option 1: Full Stack on a Single Platform (Recommended for Beginners)

**Platforms**: Heroku, Railway, Render

**Pros**: Everything in one place, simpler setup
**Cons**: May cost money after free tier

### Option 2: Split Deployment

**Frontend**: GitHub Pages, Netlify, Vercel (free)
**Backend**: Heroku, Railway, Render, PythonAnywhere

**Pros**: Frontend hosting is free
**Cons**: Need to configure CORS and update API URLs

## Option 1: Deploy to Render (Free Tier Available)

### Step 1: Prepare Your Code

1. Create a `requirements.txt` in the root directory (not just in backend):

```bash
cd yahoo-fantasy-app
cp backend/requirements.txt requirements.txt
```

2. Create a `render.yaml` file:

```yaml
services:
  - type: web
    name: yahoo-fantasy-backend
    env: python
    buildCommand: pip install -r requirements.txt
    startCommand: cd backend && python app.py
    envVars:
      - key: YAHOO_CLIENT_ID
        sync: false
      - key: YAHOO_CLIENT_SECRET
        sync: false
      - key: YAHOO_APP_ID
        sync: false
      - key: LEAGUE_ID
        value: 44817
      - key: GAME_ID
        value: 449
      - key: FLASK_SECRET_KEY
        generateValue: true
      - key: REDIRECT_URI
        sync: false
```

### Step 2: Deploy to Render

1. Create account at https://render.com
2. Click "New +" → "Web Service"
3. Connect your GitHub repository
4. Render will detect your `render.yaml`
5. Add environment variables in the Render dashboard
6. Deploy!

### Step 3: Update Yahoo Developer Settings

Once deployed, update your Yahoo app:
- Redirect URI: `https://your-app-name.onrender.com/callback`

### Step 4: Deploy Frontend

1. Update `frontend/app.js`:
```javascript
const API_BASE_URL = 'https://your-app-name.onrender.com';
```

2. Push to GitHub Pages:
```bash
cd frontend
git init
git add .
git commit -m "Deploy frontend"
git branch -M gh-pages
git remote add origin https://github.com/yourusername/your-repo.git
git push -u origin gh-pages
```

3. Enable GitHub Pages in your repo settings

## Option 2: Deploy to Heroku

### Step 1: Prepare Your Code

1. Create a `Procfile` in the root:
```
web: cd backend && gunicorn app:app
```

2. Add `gunicorn` to `requirements.txt`:
```
gunicorn==21.2.0
```

### Step 2: Deploy to Heroku

```bash
# Install Heroku CLI
# Then:
heroku login
heroku create your-fantasy-app
heroku config:set YAHOO_CLIENT_ID=your_client_id
heroku config:set YAHOO_CLIENT_SECRET=your_secret
heroku config:set YAHOO_APP_ID=your_app_id
heroku config:set LEAGUE_ID=44817
heroku config:set GAME_ID=449
heroku config:set FLASK_SECRET_KEY=$(python -c "import secrets; print(secrets.token_hex(32))")
heroku config:set REDIRECT_URI=https://your-fantasy-app.herokuapp.com/callback
git push heroku main
```

### Step 3: Update Yahoo Settings

- Redirect URI: `https://your-fantasy-app.herokuapp.com/callback`

## Option 3: Deploy Backend to PythonAnywhere

Great for Python apps, free tier available.

1. Sign up at https://www.pythonanywhere.com
2. Upload your backend folder
3. Create a new web app (Flask)
4. Set up virtual environment
5. Configure WSGI file
6. Add environment variables in web app settings

## Frontend Deployment Options

### GitHub Pages (Free)

```bash
cd frontend
git init
git add .
git commit -m "Deploy"
git branch -M gh-pages
git push -u origin gh-pages
```

Then enable GitHub Pages in repository settings.

### Netlify (Free)

1. Sign up at https://netlify.com
2. Drag and drop your `frontend` folder
3. Done!

### Vercel (Free)

```bash
cd frontend
npx vercel
```

## Important Security Notes

### Environment Variables

NEVER commit your `.env` file to GitHub. Always use:
- Heroku: `heroku config:set`
- Render: Environment Variables in dashboard
- Netlify: Site settings → Build & deploy → Environment

### CORS Configuration

When frontend and backend are on different domains, update `app.py`:

```python
from flask_cors import CORS

# Change from:
CORS(app)

# To:
CORS(app, origins=[
    'https://your-frontend-domain.com',
    'http://localhost:8000'  # for local development
])
```

## Update API URL

In `frontend/app.js`, change:

```javascript
// Development
const API_BASE_URL = 'http://localhost:5000';

// Production
const API_BASE_URL = 'https://your-backend-domain.com';
```

Consider using:
```javascript
const API_BASE_URL = window.location.hostname === 'localhost'
    ? 'http://localhost:5000'
    : 'https://your-backend-domain.com';
```

## Monitoring and Maintenance

### Check Logs

**Heroku**:
```bash
heroku logs --tail
```

**Render**: View logs in dashboard

### Keep Free Dynos Awake

Free Heroku/Render apps sleep after 30 minutes. Use:
- https://uptimerobot.com (free monitoring)
- Ping your app every 25 minutes to keep it awake

### Database Backup

Your data is stored in `data/league_data.json`. On free tiers, this may be wiped during deploys. Consider:
- Using a database (PostgreSQL, MongoDB)
- Downloading backups regularly
- Using persistent storage add-ons

## Cost Estimates

### Free Tier Options
- Render: 750 hours/month free
- Heroku: 1000 hours/month free (with credit card)
- PythonAnywhere: Limited free tier
- GitHub Pages: Free forever
- Netlify: Free for personal projects

### Paid Tiers
- Heroku: $7/month for hobby dyno
- Render: $7/month for starter
- Railway: $5/month credit

## Troubleshooting Deployment

### OAuth Errors After Deployment

1. Verify Redirect URI in Yahoo Developer Console matches exactly
2. Check that environment variables are set correctly
3. Ensure HTTPS is used in production URLs

### CORS Errors

Update Flask CORS configuration to include your frontend domain

### App Crashes on Startup

Check logs for missing environment variables or import errors

### Database/Data Storage Issues

Free tiers often have ephemeral filesystems. Consider:
- Upgrade to persistent storage
- Use external database
- Accept data loss on redeploys (acceptable for this use case)

## Next Steps After Deployment

1. Test all functionality in production
2. Share the URL with league members
3. Monitor for errors
4. Set up regular backups if storing important data
5. Consider adding authentication for multi-league support

## Custom Domain (Optional)

Most platforms support custom domains:

1. Buy domain from Namecheap, Google Domains, etc.
2. Add domain in hosting platform settings
3. Update DNS records as instructed
4. Update OAuth redirect URI to use custom domain

Example: `https://myleague.com/callback`
