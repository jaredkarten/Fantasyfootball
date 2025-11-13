# Super Easy Setup Guide

Follow these steps EXACTLY and you'll be up and running in 5 minutes!

## Before You Start

Make sure you have:
- [ ] Python installed (check by opening Command Prompt and typing `python --version`)
- [ ] Your Yahoo Developer credentials ready (Client ID, Client Secret, App ID)

If you don't have Yahoo credentials yet, go to https://developer.yahoo.com/apps/ and create an app first.

---

## Step 1: Run the Setup Script

1. Find the file called **`setup.bat`** in the `yahoo-fantasy-app` folder
2. **Double-click it**
3. A black window will open - **DON'T CLOSE IT YET!**
4. Press any key when it asks

**What this does:**
- Creates a file called `.env` for your credentials
- Generates a secret key
- Saves the secret key to `SECRET_KEY.txt`

---

## Step 2: Get Your Secret Key

After the setup script runs, you'll see a message that says:
```
✅ Secret key saved to: backend/SECRET_KEY.txt
```

1. Open the folder: `yahoo-fantasy-app/backend`
2. Find the file: **`SECRET_KEY.txt`**
3. Open it with Notepad (right-click → Open with → Notepad)
4. You'll see a long random string like: `a7f8c3d9e2b1f4a6c8d0e3b5f7a9c2d4e6b8f0a2c4d6e8f0a2c4d6e8f0a2c4d6`
5. **Keep this file open** - you'll need to copy this in the next step

---

## Step 3: Fill In Your Credentials

1. Open the folder: `yahoo-fantasy-app/backend`
2. Find the file: **`.env`** (it might show as just `.env` or `env`)
3. Open it with Notepad (right-click → Open with → Notepad)

You'll see something like this:
```
YAHOO_CLIENT_ID=your_client_id_here
YAHOO_CLIENT_SECRET=your_client_secret_here
YAHOO_APP_ID=your_app_id_here
LEAGUE_ID=44817
GAME_ID=449
FLASK_SECRET_KEY=your_random_secret_key_here
REDIRECT_URI=http://localhost:5000/callback
```

4. **Replace each value** with your actual credentials:

   - `YAHOO_CLIENT_ID` → Get this from https://developer.yahoo.com/apps/ (look for "Client ID")
   - `YAHOO_CLIENT_SECRET` → Click "Show" next to Client Secret on Yahoo
   - `YAHOO_APP_ID` → The App ID at the top of your Yahoo app page
   - `FLASK_SECRET_KEY` → Copy the long string from `SECRET_KEY.txt`
   - Leave `LEAGUE_ID`, `GAME_ID`, and `REDIRECT_URI` as they are!

5. **Save the file** (File → Save or Ctrl+S)
6. **Close Notepad**

**Example of what it should look like when filled in:**
```
YAHOO_CLIENT_ID=dj0yJmk9TXhZNGRlMnBTVmxjJmQ9WVdrOWFHZzBOV2d4TkRBbWNHbz0tLTRiYjI1NjAx
YAHOO_CLIENT_SECRET=1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p7q8r9s0t
YAHOO_APP_ID=AbCdEf123
LEAGUE_ID=44817
GAME_ID=449
FLASK_SECRET_KEY=a7f8c3d9e2b1f4a6c8d0e3b5f7a9c2d4e6b8f0a2c4d6e8f0a2c4d6e8f0a2c4d6
REDIRECT_URI=http://localhost:5000/callback
```

---

## Step 4: Install Python Dependencies

1. Open **Command Prompt** (search for "cmd" in Windows search)
2. Type these commands one at a time:

```cmd
cd yahoo-fantasy-app\backend
pip install -r requirements.txt
```

**Wait for it to finish installing** (might take a minute or two)

You should see messages about downloading and installing packages.

---

## Step 5: Check Your Yahoo Developer Settings

**VERY IMPORTANT!** Go to https://developer.yahoo.com/apps/ and open your app:

1. Find the section called **"Redirect URI(s)"**
2. Make sure it says EXACTLY: `http://localhost:5000/callback`
   - No extra spaces
   - No trailing slash
   - Must be exactly this!

3. Check that **"API Permissions"** includes:
   - ✅ Fantasy Sports (Read)

4. Check that **"OAuth Client Type"** is:
   - ✅ Confidential Client

5. **Click Save** if you made any changes

---

## Step 6: Start the Backend Server

1. Find the file: **`start-backend.bat`**
2. **Double-click it**
3. A black window will open showing:
   ```
   🏈 Yahoo Fantasy Football Dashboard - Starting...
   ✅ Environment configured correctly
   🚀 Server starting on http://localhost:5000
   ```
4. **KEEP THIS WINDOW OPEN!** (Don't close it)

If you see errors, check that you filled in the `.env` file correctly.

---

## Step 7: Start the Frontend Server

1. Find the file: **`start-frontend.bat`**
2. **Double-click it**
3. Another black window will open
4. **KEEP THIS WINDOW OPEN TOO!**

Now you have TWO black windows open - that's correct!

---

## Step 8: Open Your Dashboard!

1. Open your web browser (Chrome, Firefox, Edge, etc.)
2. Go to: **http://localhost:8000**
3. You should see your Fantasy Football Dashboard!
4. Click **"Login with Yahoo"**
5. Yahoo will ask you to authorize the app - click **"Agree"**
6. You'll be redirected back to your dashboard
7. **You're done!** 🎉

Your league data should now load automatically!

---

## Troubleshooting

### "Module not found" error when starting backend
- You forgot Step 4 (installing dependencies)
- Run: `cd yahoo-fantasy-app\backend` then `pip install -r requirements.txt`

### "Not authenticated" error in browser
- Your `.env` file credentials might be wrong
- Double-check you copied them correctly from Yahoo Developer Console
- Make sure there are no extra spaces

### "Failed to fetch" error in browser
- The backend server isn't running
- Check that the `start-backend.bat` window is still open
- Look for error messages in that window

### Page won't load at localhost:8000
- The frontend server isn't running
- Check that the `start-frontend.bat` window is still open
- Try a different port: `python -m http.server 8001` and go to localhost:8001

### Yahoo OAuth error / redirect error
- Your Redirect URI in Yahoo Developer Console doesn't match
- It MUST be exactly: `http://localhost:5000/callback`

---

## What the Black Windows Are

When you run the `.bat` files, you'll see black Command Prompt windows:

**Window 1 (Backend)**: This is your Python Flask server
- Handles Yahoo API requests
- Must stay open while you use the app

**Window 2 (Frontend)**: This is your web server
- Serves the HTML/CSS/JavaScript files
- Must stay open while you use the app

**To stop the servers**: Just close both windows (or press Ctrl+C in each)

---

## Daily Usage

After initial setup, to use your dashboard:

1. Double-click **`start-backend.bat`** (keep window open)
2. Double-click **`start-frontend.bat`** (keep window open)
3. Open browser to **http://localhost:8000**
4. Enjoy your fantasy league data!

When done:
- Close both black windows
- That's it!

---

## Need More Help?

- Check **README.md** for detailed documentation
- Check **QUICKSTART.md** for a faster overview
- Make sure Python is installed: `python --version` in Command Prompt
- Make sure pip works: `pip --version` in Command Prompt

---

**You got this!** 🏈
