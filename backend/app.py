from flask import Flask, jsonify, request, redirect, session, url_for, send_from_directory
from flask_cors import CORS
from requests_oauthlib import OAuth2Session
from dotenv import load_dotenv
import os
import json
from datetime import datetime, timedelta
import urllib3
import time

# Disable SSL warnings for development (corporate network issue)
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

# Load environment variables
load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv('FLASK_SECRET_KEY', 'your-secret-key-change-this')
app.config['SESSION_COOKIE_SECURE'] = False  # Allow cookies over HTTP for local development
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'  # Allow cookies in cross-origin requests
app.config['SESSION_COOKIE_HTTPONLY'] = True  # Prevent JavaScript access (security)
CORS(app, supports_credentials=True, origins=['http://localhost:8000', 'https://localhost:5000'])

# Yahoo OAuth2 Configuration
CLIENT_ID = os.getenv('YAHOO_CLIENT_ID')
CLIENT_SECRET = os.getenv('YAHOO_CLIENT_SECRET')
LEAGUE_ID = os.getenv('LEAGUE_ID')
GAME_ID = os.getenv('GAME_ID', '449')
REDIRECT_URI = os.getenv('REDIRECT_URI', 'http://localhost:5000/callback')

# NFL Game IDs by year for multi-season data
NFL_GAME_IDS = {
    2025: 449,
    2024: 449,
    2023: 423,
    2022: 406,
    2021: 399,
    2020: 390,
    2019: 380,
    2018: 371,
    2017: 359,
    2016: 348,
    2015: 331,
    2014: 314,
    2013: 273,
    2012: 257,
    2011: 242
}

AUTHORIZATION_BASE_URL = 'https://api.login.yahoo.com/oauth2/request_auth'
TOKEN_URL = 'https://api.login.yahoo.com/oauth2/get_token'
YAHOO_API_BASE = 'https://fantasysports.yahooapis.com/fantasy/v2'

# Data storage
DATA_FILE = '../data/league_data.json'

def get_yahoo_session(token=None):
    """Create OAuth2 session"""
    return OAuth2Session(
        CLIENT_ID,
        redirect_uri=REDIRECT_URI,
        token=token,
        auto_refresh_url=TOKEN_URL,
        auto_refresh_kwargs={
            'client_id': CLIENT_ID,
            'client_secret': CLIENT_SECRET,
        },
        token_updater=save_token
    )

def save_token(token):
    """Save token to session"""
    session['oauth_token'] = token

def load_data():
    """Load stored league data"""
    try:
        if os.path.exists(DATA_FILE):
            with open(DATA_FILE, 'r') as f:
                return json.load(f)
    except Exception as e:
        print(f"Error loading data: {e}")
    return {}

def save_data(data):
    """Save league data"""
    try:
        os.makedirs(os.path.dirname(DATA_FILE), exist_ok=True)
        with open(DATA_FILE, 'w') as f:
            json.dump(data, f, indent=2)
    except Exception as e:
        print(f"Error saving data: {e}")

@app.route('/')
def index():
    """Serve frontend"""
    return send_from_directory('../frontend', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    """Serve static files (CSS, JS)"""
    return send_from_directory('../frontend', path)

@app.route('/api/status')
def status():
    """API status route"""
    return jsonify({
        'status': 'Yahoo Fantasy Football API',
        'authenticated': 'oauth_token' in session
    })

@app.route('/login')
def login():
    """Initiate OAuth login"""
    yahoo = get_yahoo_session()
    authorization_url, state = yahoo.authorization_url(AUTHORIZATION_BASE_URL)
    session['oauth_state'] = state
    return redirect(authorization_url)

@app.route('/callback')
def callback():
    """OAuth callback"""
    yahoo = get_yahoo_session()
    token = yahoo.fetch_token(
        TOKEN_URL,
        client_secret=CLIENT_SECRET,
        authorization_response=request.url,
        verify=False  # Disable SSL verification for corporate networks
    )
    session['oauth_token'] = token
    return redirect('/')  # Redirect to frontend

@app.route('/logout')
def logout():
    """Logout user"""
    session.clear()
    return jsonify({'status': 'logged out'})

@app.route('/api/league/info')
def get_league_info():
    """Get league information"""
    if 'oauth_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    try:
        yahoo = get_yahoo_session(token=session['oauth_token'])
        url = f'{YAHOO_API_BASE}/league/nfl.l.{LEAGUE_ID}?format=json'
        response = yahoo.get(url, verify=False)

        if response.status_code == 200:
            data = response.json()
            return jsonify(data)
        else:
            return jsonify({'error': 'Failed to fetch league info'}), response.status_code
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/league/standings')
def get_standings():
    """Get current league standings"""
    if 'oauth_token' not in session:
        print("ERROR: Not authenticated - no oauth_token in session")
        return jsonify({'error': 'Not authenticated'}), 401

    try:
        yahoo = get_yahoo_session(token=session['oauth_token'])
        url = f'{YAHOO_API_BASE}/league/nfl.l.{LEAGUE_ID}/standings?format=json'
        print(f"Fetching standings from: {url}")
        response = yahoo.get(url, verify=False)
        print(f"Response status: {response.status_code}")

        if response.status_code == 200:
            data = response.json()
            print(f"Successfully fetched standings data")
            # Debug: print first team structure
            try:
                league = data['fantasy_content']['league']
                standings = league[1]['standings'][0]['teams']
                first_team = standings['0']['team']
                print(f"First team structure (team[0]):")
                if isinstance(first_team[0], list):
                    for idx, item in enumerate(first_team[0]):
                        if isinstance(item, dict):
                            print(f"  Item {idx} keys: {list(item.keys())}")
            except Exception as e:
                print(f"Debug error: {e}")
            return jsonify(data)
        else:
            error_text = response.text[:500]  # First 500 chars of error
            print(f"ERROR: Yahoo API returned {response.status_code}: {error_text}")
            return jsonify({'error': f'Yahoo API error: {response.status_code}', 'details': error_text}), response.status_code
    except Exception as e:
        print(f"EXCEPTION in get_standings: {type(e).__name__}: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/league/scoreboard')
def get_scoreboard():
    """Get current week's scoreboard"""
    if 'oauth_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    week = request.args.get('week', None)

    try:
        yahoo = get_yahoo_session(token=session['oauth_token'])
        url = f'{YAHOO_API_BASE}/league/nfl.l.{LEAGUE_ID}/scoreboard'
        if week:
            url += f';week={week}'
        url += '?format=json'

        response = yahoo.get(url, verify=False)

        if response.status_code == 200:
            data = response.json()
            return jsonify(data)
        else:
            return jsonify({'error': 'Failed to fetch scoreboard'}), response.status_code
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/matchup/<team_key1>/<team_key2>')
def get_matchup_details(team_key1, team_key2):
    """Get detailed matchup information with rosters"""
    if 'oauth_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    week = request.args.get('week', None)

    try:
        yahoo = get_yahoo_session(token=session['oauth_token'])

        # Fetch roster for team 1 with stats - need to use /players/stats subresource
        # Add both actual stats and projected stats
        week_param = f';week={week}' if week else ''
        # Request both stats (actual) and projections by using out parameter
        roster_url_1 = f'{YAHOO_API_BASE}/team/{team_key1}/roster{week_param}/players/stats;out=projected_points?format=json'
        roster_url_2 = f'{YAHOO_API_BASE}/team/{team_key2}/roster{week_param}/players/stats;out=projected_points?format=json'

        print(f"Fetching team 1 roster: {roster_url_1}")
        print(f"Fetching team 2 roster: {roster_url_2}")

        # Add small delay between requests
        roster_response_1 = yahoo.get(roster_url_1, verify=False)
        time.sleep(0.3)
        roster_response_2 = yahoo.get(roster_url_2, verify=False)

        if roster_response_1.status_code == 200 and roster_response_2.status_code == 200:
            roster_data_1 = roster_response_1.json()
            roster_data_2 = roster_response_2.json()

            # Debug: Print first player structure
            try:
                team1 = roster_data_1.get('fantasy_content', {}).get('team', [])
                roster1 = team1[1].get('roster', {}).get('0', {}).get('players', {})
                if roster1.get('0'):
                    print("Sample player data structure (Team 1, Player 0):")
                    print(json.dumps(roster1.get('0'), indent=2))
            except Exception as debug_err:
                print(f"Debug error: {debug_err}")

            return jsonify({
                'team1_roster': roster_data_1,
                'team2_roster': roster_data_2
            })
        else:
            print(f"Error: Team 1 status: {roster_response_1.status_code}, Team 2 status: {roster_response_2.status_code}")
            return jsonify({'error': 'Failed to fetch matchup details'}), 500
    except Exception as e:
        print(f"Error fetching matchup details: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/team/<team_key>')
def get_team_roster(team_key):
    """Get detailed roster for a single team"""
    if 'oauth_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    week = request.args.get('week', None)

    try:
        yahoo = get_yahoo_session(token=session['oauth_token'])

        # Fetch team info and roster with stats
        week_param = f';week={week}' if week else ''
        roster_url = f'{YAHOO_API_BASE}/team/{team_key}/roster{week_param}/players/stats?format=json'

        print(f"Fetching team roster: {roster_url}")

        roster_response = yahoo.get(roster_url, verify=False)

        if roster_response.status_code == 200:
            roster_data = roster_response.json()
            return jsonify({
                'team_roster': roster_data
            })
        else:
            print(f"Error: Status: {roster_response.status_code}")
            return jsonify({'error': 'Failed to fetch team roster'}), 500
    except Exception as e:
        print(f"Error fetching team roster: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/player/<player_key>/stats')
def get_player_stats(player_key):
    """Get detailed stat breakdown for a player"""
    if 'oauth_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    week = request.args.get('week', None)

    try:
        yahoo = get_yahoo_session(token=session['oauth_token'])

        # Fetch player stats with detailed breakdown
        # For weekly stats, we need to specify type=week
        if week:
            week_param = f';type=week;week={week}'
        else:
            week_param = ''

        stats_url = f'{YAHOO_API_BASE}/player/{player_key}/stats{week_param}?format=json'

        print(f"Fetching player stats: {stats_url}")
        print(f"Week parameter: {week}")

        stats_response = yahoo.get(stats_url, verify=False)

        if stats_response.status_code == 200:
            stats_data = stats_response.json()

            # Log the response structure for debugging
            print("Player stats response structure:")
            print(json.dumps(stats_data, indent=2))

            return jsonify({
                'player_stats': stats_data
            })
        else:
            print(f"Error: Status: {stats_response.status_code}")
            print(f"Response: {stats_response.text}")
            return jsonify({'error': 'Failed to fetch player stats'}), 500
    except Exception as e:
        print(f"Error fetching player stats: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/team/<team_key>/roster/change', methods=['POST'])
def change_roster(team_key):
    """Change player positions on a team's roster

    Request body should contain:
    {
        "week": "11",
        "changes": [
            {"player_key": "461.p.12345", "position": "QB"},
            {"player_key": "461.p.67890", "position": "BN"}
        ]
    }
    """
    if 'oauth_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    try:
        data = request.get_json()
        week = data.get('week')
        changes = data.get('changes', [])

        if not week or not changes:
            return jsonify({'error': 'Week and changes are required'}), 400

        yahoo = get_yahoo_session(token=session['oauth_token'])

        # Build XML for roster changes
        # Yahoo API requires XML format for PUT requests
        roster_xml = '<?xml version="1.0" encoding="UTF-8"?>'
        roster_xml += '<fantasy_content>'
        roster_xml += f'<roster><coverage_type>week</coverage_type><week>{week}</week>'
        roster_xml += '<players>'

        for change in changes:
            player_key = change.get('player_key')
            position = change.get('position')

            if not player_key or not position:
                continue

            roster_xml += '<player>'
            roster_xml += f'<player_key>{player_key}</player_key>'
            roster_xml += f'<position>{position}</position>'
            roster_xml += '</player>'

        roster_xml += '</players></roster></fantasy_content>'

        # Make PUT request to Yahoo API
        url = f'{YAHOO_API_BASE}/team/{team_key}/roster'
        headers = {'Content-Type': 'application/xml'}

        print(f"Updating roster for {team_key}, week {week}")
        print(f"Request XML: {roster_xml}")

        response = yahoo.put(url, data=roster_xml, headers=headers, verify=False)

        print(f"Response status: {response.status_code}")
        print(f"Response body: {response.text[:500]}")

        if response.status_code == 200:
            return jsonify({
                'status': 'success',
                'message': 'Roster updated successfully'
            })
        else:
            return jsonify({
                'error': f'Failed to update roster: {response.status_code}',
                'details': response.text[:500]
            }), response.status_code

    except Exception as e:
        print(f"Error updating roster: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/trash-talk')
def generate_trash_talk():
    """Generate AI-powered trash talk based on weekly performance"""
    if 'oauth_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    week = request.args.get('week', None)

    try:
        yahoo = get_yahoo_session(token=session['oauth_token'])

        # First, get league info to determine current week
        league_url = f'{YAHOO_API_BASE}/league/nfl.l.{LEAGUE_ID}?format=json'
        league_response = yahoo.get(league_url, verify=False)

        if league_response.status_code == 200:
            league_data = league_response.json()
            current_week = league_data.get('fantasy_content', {}).get('league', [{}])[0].get('current_week', None)

            if current_week:
                current_week = int(current_week)

            # If no week specified or empty string, deny generation (current week not allowed)
            if not week or week == '':
                return jsonify({
                    'error': 'current_week',
                    'message': f'Cannot generate newsletter for the current week (Week {current_week}). Newsletter will be available after the week is complete.',
                    'current_week': current_week
                }), 400

            # Convert week to int
            week = int(week)

            # If requesting current week, deny generation
            if week == current_week:
                return jsonify({
                    'error': 'current_week',
                    'message': f'Cannot generate newsletter for the current week (Week {current_week}). Newsletter will be available after the week is complete.',
                    'current_week': current_week
                }), 400

        # Get scoreboard for the specified week
        scoreboard_url = f'{YAHOO_API_BASE}/league/nfl.l.{LEAGUE_ID}/scoreboard'
        if week:
            scoreboard_url += f';week={week}'
        scoreboard_url += '?format=json'

        response = yahoo.get(scoreboard_url, verify=False)

        if response.status_code != 200:
            return jsonify({'error': 'Failed to fetch weekly data'}), 500

        data = response.json()

        # Check if week is complete before generating newsletter
        scoreboard = data.get('fantasy_content', {}).get('league', [{}])[1].get('scoreboard', {})
        week_start = scoreboard.get('0', {}).get('week_start', None)
        week_end = scoreboard.get('0', {}).get('week_end', None)

        # Get current date
        from datetime import datetime
        current_date = datetime.now()

        # If week_end exists and is in the future, the week is not complete
        if week_end:
            try:
                week_end_date = datetime.strptime(week_end, '%Y-%m-%d')
                # Add a day to week_end to account for Monday Night Football
                from datetime import timedelta
                week_end_date = week_end_date + timedelta(days=1)

                if current_date < week_end_date:
                    return jsonify({
                        'error': 'week_incomplete',
                        'message': f'Week {week} is not yet complete. Newsletter will be available after Monday Night Football.',
                        'week_end': week_end
                    }), 400
            except:
                pass  # If date parsing fails, proceed with generation

        trash_talk = generate_weekly_trash_talk(data, week)
        return jsonify(trash_talk)

    except Exception as e:
        print(f"Error generating trash talk: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

def generate_weekly_trash_talk(data, week):
    """Generate comprehensive weekly newsletter in newspaper format"""
    import random
    from datetime import datetime

    # Get current date for newspaper header
    current_date = datetime.now().strftime("%B %d, %Y")

    newsletter = {
        'week': week,
        'date': current_date,
        'title': 'THE DAN WULF FAN CLUB CHRONICLE',
        'subtitle': f'Week {week} Edition',
        'masthead': 'All the News That\'s Fit to Fantasy',
        'sections': []
    }

    scoreboard = data.get('fantasy_content', {}).get('league', [{}])[1].get('scoreboard', {})
    matchups = scoreboard.get('0', {}).get('matchups', {})
    matchup_count = matchups.get('count', 0)

    # Collect all team data
    teams_data = []
    matchup_details = []

    for i in range(matchup_count):
        matchup = matchups.get(str(i), {}).get('matchup', {})
        teams_obj = matchup.get('0', {}).get('teams', {})

        if teams_obj:
            # Team 1
            team1_data = teams_obj.get('0', {}).get('team', [])
            team1_info = team1_data[0] if team1_data else []
            team1_name = next((item.get('name') for item in team1_info if 'name' in item), 'Unknown')
            team1_points = float(team1_data[1].get('team_points', {}).get('total', 0)) if len(team1_data) > 1 else 0
            team1_proj = float(team1_data[1].get('team_projected_points', {}).get('total', 0)) if len(team1_data) > 1 else 0

            # Team 2
            team2_data = teams_obj.get('1', {}).get('team', [])
            team2_info = team2_data[0] if team2_data else []
            team2_name = next((item.get('name') for item in team2_info if 'name' in item), 'Unknown')
            team2_points = float(team2_data[1].get('team_points', {}).get('total', 0)) if len(team2_data) > 1 else 0
            team2_proj = float(team2_data[1].get('team_projected_points', {}).get('total', 0)) if len(team2_data) > 1 else 0

            teams_data.append({
                'name': team1_name,
                'points': team1_points,
                'projected': team1_proj,
                'opponent': team2_name,
                'opponent_points': team2_points,
                'won': team1_points > team2_points
            })

            teams_data.append({
                'name': team2_name,
                'points': team2_points,
                'projected': team2_proj,
                'opponent': team1_name,
                'opponent_points': team1_points,
                'won': team2_points > team1_points
            })

            matchup_details.append({
                'winner': team1_name if team1_points > team2_points else team2_name,
                'loser': team2_name if team1_points > team2_points else team1_name,
                'winner_score': max(team1_points, team2_points),
                'loser_score': min(team1_points, team2_points),
                'margin': abs(team1_points - team2_points)
            })

    if not teams_data:
        return newsletter

    teams_data.sort(key=lambda x: x['points'], reverse=True)

    # Generate newspaper articles
    articles = []

    # FRONT PAGE - Top Story: Week's Highest Scorer
    if teams_data:
        king = teams_data[0]
        margin = abs(king['points'] - king['opponent_points'])
        articles.append({
            'section': 'FRONT PAGE',
            'headline': f"{king['name']} Crushes {king['opponent']} {king['points']:.2f}-{king['opponent_points']:.2f}",
            'subheadline': f"Week {week}'s highest scorer dominates with {margin:.2f}-point victory margin",
            'byline': 'By Fantasy Sports Correspondent',
            'body': f"In a stunning display of roster management, {king['name']} posted the league's highest score in Week {week}, crushing {king['opponent']} with {king['points']:.2f} points to {king['opponent_points']:.2f}. The commanding {margin:.2f}-point victory showcases championship-caliber play.\n\nFrom start to finish, {king['name']} dominated every aspect of the matchup, leaving no doubt about the outcome. The final tally: {king['name']} {king['points']:.2f}, {king['opponent']} {king['opponent_points']:.2f}, margin of victory {margin:.2f} points."
        })

    # SPORTS SECTION - Overperformers
    over_performers = [t for t in teams_data if t['projected'] > 0 and (t['points'] - t['projected']) > 20]
    if over_performers:
        best_over = max(over_performers, key=lambda x: x['points'] - x['projected'])
        over_diff = best_over['points'] - best_over['projected']
        result = "defeated" if best_over['won'] else "fell to"
        articles.append({
            'section': 'SPORTS',
            'headline': f"{best_over['name']} Shatters Projections in Week {week} Upset",
            'subheadline': f"Team scores {best_over['points']:.2f} points, exceeding {best_over['projected']:.2f} projection by {over_diff:.2f}",
            'byline': 'By League Analyst',
            'body': f"{best_over['name']} absolutely obliterated expectations in Week {week}, posting {best_over['points']:.2f} points against a projection of just {best_over['projected']:.2f}. The team {result} {best_over['opponent']} ({best_over['opponent_points']:.2f}) in their matchup.\n\nThe {over_diff:.2f}-point surplus came from shrewd lineup decisions and players having career games at exactly the right time. Final score: {best_over['name']} {best_over['points']:.2f} (projected {best_over['projected']:.2f}), beating expectations by {over_diff:.2f} points."
        })

    # SPORTS SECTION - Clutch Victory
    close_wins = [t for t in teams_data if t['won'] and abs(t['points'] - t['opponent_points']) < 5]
    if close_wins:
        clutch = min(close_wins, key=lambda x: abs(x['points'] - x['opponent_points']))
        margin = abs(clutch['points'] - clutch['opponent_points'])
        articles.append({
            'section': 'SPORTS',
            'headline': f"Nail-Biter Alert: {clutch['name']} Edges {clutch['opponent']} by Inches",
            'subheadline': f"Victory margin of just {margin:.2f} points keeps playoff hopes alive",
            'byline': 'By Sports Editor',
            'body': f"In what will surely go down as one of the most thrilling matchups of the season, {clutch['name']} emerged victorious by the slimmest of margins—just {margin:.2f} points—over a valiant {clutch['opponent']} squad.\n\nEvery single yard mattered in this instant classic. When Monday Night Football concluded, {clutch['name']} could finally exhale with a {clutch['points']:.2f} to {clutch['opponent_points']:.2f} victory.\n\nThe victory demonstrates playoff-caliber composure under pressure. Final score: {clutch['name']} {clutch['points']:.2f}, {clutch['opponent']} {clutch['opponent_points']:.2f}, margin {margin:.2f} points."
        })

    # BUSINESS SECTION - Underperformers
    under_performers = [t for t in teams_data if t['projected'] > 0 and (t['projected'] - t['points']) > 15]
    if under_performers:
        worst_under = max(under_performers, key=lambda x: x['projected'] - x['points'])
        under_diff = worst_under['projected'] - worst_under['points']
        result = "defeated" if worst_under['won'] else "lost to"
        articles.append({
            'section': 'BUSINESS',
            'headline': f"Market Crash: {worst_under['name']}'s Portfolio Plummets",
            'subheadline': f"Team scores {worst_under['points']:.2f}, falling {under_diff:.2f} short of {worst_under['projected']:.2f} projection",
            'byline': 'By Fantasy Financial Correspondent',
            'body': f"{worst_under['name']} suffered catastrophic underperformance in Week {week}, scoring only {worst_under['points']:.2f} points against a projection of {worst_under['projected']:.2f}. The team {result} {worst_under['opponent']} ({worst_under['opponent_points']:.2f}).\n\nWhen you miss projections by {under_diff:.2f} points, lineup decisions need serious reevaluation. Numbers: projected {worst_under['projected']:.2f}, actual {worst_under['points']:.2f}, shortfall -{under_diff:.2f}."
        })

    # LOCAL NEWS - Heartbreaker
    close_losses = [(t, abs(t['points'] - t['opponent_points'])) for t in teams_data if not t['won'] and abs(t['points'] - t['opponent_points']) < 5]
    if close_losses:
        heartbreak = min(close_losses, key=lambda x: x[1])
        victim = heartbreak[0]
        margin = heartbreak[1]
        articles.append({
            'section': 'LOCAL NEWS',
            'headline': f"Heartbreak Hotel: {victim['name']} Falls Agonizingly Short",
            'subheadline': f"Cruel fate decides matchup by {margin:.2f} points",
            'byline': 'By Local Sports Reporter',
            'body': f"This is the kind of loss that haunts fantasy managers for weeks. {victim['name']} came so painfully close to victory, only to watch it slip through their fingers by a mere {margin:.2f} points against {victim['opponent']}.\n\nOne more reception. One more yard. These are the losses that keep you up at night. Final tally: {victim['name']} {victim['points']:.2f}, {victim['opponent']} {victim['opponent_points']:.2f}, lost by {margin:.2f}."
        })

    # CRIME BEAT - Unlucky High Scorer
    unlucky_losses = [t for t in teams_data if not t['won'] and t['points'] > 100]
    if unlucky_losses:
        unlucky = max(unlucky_losses, key=lambda x: x['points'])
        articles.append({
            'section': 'CRIME BEAT',
            'headline': f"Highway Robbery: {unlucky['name']} Robbed Despite Strong Performance",
            'subheadline': f"{unlucky['points']:.2f} points not enough in wrong-place-wrong-time matchup",
            'byline': 'By Crime Reporter',
            'body': f"The fantasy football authorities should investigate this one, because {unlucky['name']} was absolutely robbed this week. Despite putting up a highly respectable {unlucky['points']:.2f} points, they walked away with a loss after facing {unlucky['opponent']}'s {unlucky['opponent_points']:.2f} point explosion.\n\nIn most weeks, {unlucky['points']:.2f} points is enough to secure a victory. That's the cruel randomness of fantasy football. Final: {unlucky['opponent']} {unlucky['opponent_points']:.2f}, {unlucky['name']} {unlucky['points']:.2f}."
        })

    # DISASTER REPORT - Lowest Scorer
    if teams_data:
        loser = min(teams_data, key=lambda x: x['points'])
        disaster_headlines = [
            f"Natural Disaster Declared: {loser['name']} Scores Season-Low {loser['points']:.2f} Points",
            f"Emergency Alert: {loser['name']} Fantasy Team in Critical Condition",
            f"Breaking News: {loser['name']}'s {loser['points']:.2f} Point Performance Stuns League"
        ]
        disaster_bodies = [
            f"FEMA has been contacted following {loser['name']}'s catastrophic {loser['points']:.2f} point performance this week. League officials are still determining whether this was due to injuries, bye weeks, or simply giving up on the season entirely.\n\n\"We're not sure if they forgot to set their lineup or if this actually IS their lineup,\" said one concerned league member. \"Either way, this is a fantasy emergency.\"\n\nThe waiver wire has reportedly called and wants their players back. Recovery efforts are expected to take weeks, if not the rest of the season.",
            f"In what can only be described as a complete and utter disaster, {loser['name']} limped to a pathetic {loser['points']:.2f} points this week. That's not just bad—that's 'delete the app and pretend this never happened' bad.\n\n\"Even the bye week teams are embarrassed,\" noted one brutal analyst. \"This is the kind of performance that makes you question all your life choices that led you to this moment.\"\n\nThoughts and prayers to their playoff chances, which are now on life support.",
            f"We interrupt your regularly scheduled programming to bring you this breaking news: {loser['name']} has scored an abysmal {loser['points']:.2f} points in Week {week}, setting a new low that nobody wanted to see.\n\n\"Honestly, I've seen better lineups on a bye week,\" commented one league insider. \"This is either monumentally bad luck or monumentally bad management. Possibly both.\"\n\nTheir playoff hopes, much like their weekly score, are barely registering a pulse."
        ]
        idx = random.randint(0, 2)
        articles.append({
            'section': 'DISASTER REPORT',
            'headline': disaster_headlines[idx],
            'subheadline': 'League searches for answers in wake of catastrophic performance',
            'byline': 'By Emergency Services',
            'body': disaster_bodies[idx]
        })

    # WORLD NEWS - Biggest Blowout
    if matchup_details:
        blowout = max(matchup_details, key=lambda x: x['margin'])
        if blowout['margin'] > 30:
            articles.append({
                'section': 'WORLD NEWS',
                'headline': f"International Incident: {blowout['winner']} Annihilates {blowout['loser']}",
                'subheadline': f"United Nations condemns {blowout['margin']:.2f}-point massacre",
                'byline': 'By International Correspondent',
                'body': f"The international community is reeling tonight following reports of a complete and total annihilation in the Dan Wulf Fan Club League. {blowout['winner']} has been accused of crimes against fantasy football after demolishing {blowout['loser']} by an unconscionable {blowout['margin']:.2f} points ({blowout['winner_score']:.2f} to {blowout['loser_score']:.2f}).\n\nThis wasn't a competition. This wasn't even a game. This was a public execution, broadcast live for all to witness.\n\n\"I've covered wars that were less brutal than this,\" said one traumatized reporter. \"{blowout['loser']} never stood a chance. From the opening kickoff, this was a massacre.\"\n\nThe Geneva Convention may need to add a new clause about blowouts of this magnitude. Simply inhumane."
            })

    # LOTTERY & LUCK - Lucky Low-Score Win
    lucky_wins = [t for t in teams_data if t['won'] and t['points'] < 90]
    if lucky_wins:
        lucky = min(lucky_wins, key=lambda x: x['points'])
        articles.append({
            'section': 'LOTTERY & LUCK',
            'headline': f"Against All Odds: {lucky['name']} Wins Despite {lucky['points']:.2f} Points",
            'subheadline': f"Somehow, someway, a victory emerges from the impossible",
            'byline': 'By Probability Expert',
            'body': f"In what statisticians are calling a \"one in a million\" occurrence, {lucky['name']} managed to secure a victory this week despite scoring only {lucky['points']:.2f} points. Let that sink in. {lucky['points']:.2f}. And they WON.\n\n\"This defies all logic and reason,\" explained one bewildered mathematician. \"The only explanation is that their opponent, {lucky['opponent']}, managed to be even worse. This is like winning the lottery by being the only person who bought a ticket.\"\n\nThis wasn't skill. This wasn't strategy. This wasn't clever roster management. This was pure, distilled, concentrated dumb luck.\n\n\"Congratulations, I guess?\" shrugged league analysts. \"Sometimes it's better to be lucky than good. This week, you were neither—just luckier than your opponent.\""
        })

    # LIFESTYLE - Most Average Team
    median_score = sorted([t['points'] for t in teams_data])[len(teams_data)//2]
    most_avg = min(teams_data, key=lambda x: abs(x['points'] - median_score))
    articles.append({
        'section': 'LIFESTYLE',
        'headline': f"The Art of Being Average: A Profile of {most_avg['name']}",
        'subheadline': f"Finding contentment in {most_avg['points']:.2f} points of pure mediocrity",
        'byline': 'By Lifestyle Correspondent',
        'body': f"In a league full of triumphant winners and devastating losers, {most_avg['name']} has carved out a unique niche: absolute, unquestionable mediocrity. With {most_avg['points']:.2f} points, they achieved what few dare to attempt—being perfectly, utterly, completely average.\n\nNot good enough to brag about. Not bad enough to roast. Just... there. Existing. Present.\n\n\"Being average is an art form,\" explained one philosopher. \"{most_avg['name']} has mastered the subtle craft of being entirely forgettable. That takes a special kind of consistency.\"\n\nIn a week where some teams soared and others crashed, {most_avg['name']} maintained a steady altitude, flying below the radar, unnoticed and unremarkable.\n\nAnd really, isn't that its own kind of achievement?"
    })

    newsletter['articles'] = articles
    return newsletter

@app.route('/api/nfl/scores')
def get_nfl_scores():
    """Get NFL scores from ESPN API

    Query params:
        week: Optional week number (1-18) to fetch specific week's games
              If not provided, returns current week's games
    """
    try:
        import requests
        from datetime import datetime

        # Get week parameter from query string
        week = request.args.get('week', None)

        # ESPN's public scoreboard API for NFL
        espn_url = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard'

        # Add week parameter if provided
        # ESPN API uses seasontype and week parameters
        # seasontype: 2 = regular season, 3 = playoffs
        # For regular season weeks 1-18, use seasontype=2
        params = {}
        if week:
            params['week'] = week
            params['seasontype'] = '2'  # Regular season

        response = requests.get(espn_url, params=params, timeout=10, verify=False)

        if response.status_code == 200:
            data = response.json()
            return jsonify(data)
        else:
            print(f"ESPN API error: Status {response.status_code}")
            print(f"URL: {response.url}")
            return jsonify({'error': 'Failed to fetch NFL scores'}), 500
    except Exception as e:
        print(f"Error fetching NFL scores: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/league/teams')
def get_teams():
    """Get all teams in the league"""
    if 'oauth_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    try:
        yahoo = get_yahoo_session(token=session['oauth_token'])
        url = f'{YAHOO_API_BASE}/league/nfl.l.{LEAGUE_ID}/teams?format=json'
        response = yahoo.get(url, verify=False)

        if response.status_code == 200:
            data = response.json()
            return jsonify(data)
        else:
            return jsonify({'error': 'Failed to fetch teams'}), response.status_code
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/weekly-awards')
def get_weekly_awards():
    """Calculate and return creative weekly awards"""
    if 'oauth_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    week = request.args.get('week', None)

    if not week:
        return jsonify({'error': 'Week parameter required'}), 400

    try:
        yahoo = get_yahoo_session(token=session['oauth_token'])

        # Fetch the week's scoreboard
        scoreboard_url = f'{YAHOO_API_BASE}/league/nfl.l.{LEAGUE_ID}/scoreboard;week={week}?format=json'
        response = yahoo.get(scoreboard_url, verify=False)

        if response.status_code != 200:
            return jsonify({'error': 'Failed to fetch weekly data'}), 500

        data = response.json()
        awards = calculate_weekly_awards(data, week)
        return jsonify(awards)

    except Exception as e:
        print(f"Error calculating weekly awards: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/awards')
def get_awards():
    """Legacy endpoint - redirects to weekly awards for current week"""
    if 'oauth_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    try:
        yahoo = get_yahoo_session(token=session['oauth_token'])

        # Get current week
        league_url = f'{YAHOO_API_BASE}/league/nfl.l.{LEAGUE_ID}?format=json'
        response = yahoo.get(league_url, verify=False)

        if response.status_code == 200:
            league_data = response.json()
            current_week = league_data.get('fantasy_content', {}).get('league', [{}])[0].get('current_week', '1')

            # Redirect to weekly awards
            return get_weekly_awards()
        else:
            return jsonify({'error': 'Failed to fetch league data'}), 500
    except Exception as e:
        return jsonify({'error': str(e)}), 500

def calculate_weekly_awards(data, week):
    """Calculate creative weekly awards that make people excited!"""
    awards = {
        'week': week,
        'awards': []
    }

    scoreboard = data.get('fantasy_content', {}).get('league', [{}])[1].get('scoreboard', {})
    matchups = scoreboard.get('0', {}).get('matchups', {})
    matchup_count = matchups.get('count', 0)

    # Collect all team data
    teams_data = []

    for i in range(matchup_count):
        matchup = matchups.get(str(i), {}).get('matchup', {})
        teams_obj = matchup.get('0', {}).get('teams', {})

        if teams_obj:
            # Team 1
            team1_data = teams_obj.get('0', {}).get('team', [])
            team1_info = team1_data[0] if team1_data else []
            team1_name = next((item.get('name') for item in team1_info if 'name' in item), 'Unknown')
            team1_points = float(team1_data[1].get('team_points', {}).get('total', 0)) if len(team1_data) > 1 else 0
            team1_projected = float(team1_data[1].get('team_projected_points', {}).get('total', 0)) if len(team1_data) > 1 else 0

            # Team 2
            team2_data = teams_obj.get('1', {}).get('team', [])
            team2_info = team2_data[0] if team2_data else []
            team2_name = next((item.get('name') for item in team2_info if 'name' in item), 'Unknown')
            team2_points = float(team2_data[1].get('team_points', {}).get('total', 0)) if len(team2_data) > 1 else 0
            team2_projected = float(team2_data[1].get('team_projected_points', {}).get('total', 0)) if len(team2_data) > 1 else 0

            teams_data.append({
                'name': team1_name,
                'points': team1_points,
                'projected': team1_projected,
                'opponent': team2_name,
                'opponent_points': team2_points,
                'won': team1_points > team2_points
            })

            teams_data.append({
                'name': team2_name,
                'points': team2_points,
                'projected': team2_projected,
                'opponent': team1_name,
                'opponent_points': team1_points,
                'won': team2_points > team1_points
            })

    if not teams_data:
        return awards

    # Sort teams by points
    teams_data.sort(key=lambda x: x['points'], reverse=True)

    # 1. 👑 KING/QUEEN OF THE WEEK - Highest scorer
    if teams_data:
        king = teams_data[0]
        awards['awards'].append({
            'emoji': '👑',
            'title': 'King of the Week',
            'winner': king['name'],
            'description': f"Dominated with {king['points']:.2f} points!",
            'stat': f"{king['points']:.2f} pts"
        })

    # 2. 💩 DUD OF THE WEEK - Lowest scorer
    if teams_data:
        dud = min(teams_data, key=lambda x: x['points'])
        awards['awards'].append({
            'emoji': '💩',
            'title': 'Dud of the Week',
            'winner': dud['name'],
            'description': f"Better luck next week... {dud['points']:.2f} points",
            'stat': f"{dud['points']:.2f} pts"
        })

    # 3. 💪 BLOWOUT BOSS - Biggest margin of victory
    winners = [t for t in teams_data if t['won']]
    if winners:
        biggest_win = max(winners, key=lambda x: abs(x['points'] - x['opponent_points']))
        margin = biggest_win['points'] - biggest_win['opponent_points']
        awards['awards'].append({
            'emoji': '💪',
            'title': 'Blowout Boss',
            'winner': biggest_win['name'],
            'description': f"Absolutely demolished {biggest_win['opponent']}!",
            'stat': f"Won by {margin:.2f} pts"
        })

    # 4. 😰 NAIL BITER - Closest matchup
    close_matchups = []
    for i in range(0, len(teams_data), 2):
        if i + 1 < len(teams_data):
            margin = abs(teams_data[i]['points'] - teams_data[i+1]['points'])
            close_matchups.append({
                'margin': margin,
                'team1': teams_data[i]['name'],
                'team2': teams_data[i+1]['name'],
                'winner': teams_data[i]['name'] if teams_data[i]['won'] else teams_data[i+1]['name']
            })

    if close_matchups:
        closest = min(close_matchups, key=lambda x: x['margin'])
        awards['awards'].append({
            'emoji': '😰',
            'title': 'Nail Biter',
            'winner': closest['winner'],
            'description': f"Barely escaped with a win against {closest['team2'] if closest['winner'] == closest['team1'] else closest['team1']}",
            'stat': f"Won by {closest['margin']:.2f} pts"
        })

    # 5. 🔮 FORTUNE TELLER - Closest to projection
    if teams_data:
        accurate = min(teams_data, key=lambda x: abs(x['points'] - x['projected']))
        diff = abs(accurate['points'] - accurate['projected'])
        awards['awards'].append({
            'emoji': '🔮',
            'title': 'Fortune Teller',
            'winner': accurate['name'],
            'description': f"Score was eerily close to projection!",
            'stat': f"Only {diff:.2f} pts off"
        })

    # 6. 🎭 THE UPSET - Biggest underdog win (low projection but won)
    underdog_wins = [t for t in teams_data if t['won'] and t['projected'] < t['opponent_points']]
    if underdog_wins:
        biggest_upset = max(underdog_wins, key=lambda x: x['opponent_points'] - x['projected'])
        awards['awards'].append({
            'emoji': '🎭',
            'title': 'The Upset',
            'winner': biggest_upset['name'],
            'description': f"Came from behind to shock {biggest_upset['opponent']}!",
            'stat': f"{biggest_upset['points']:.2f} pts"
        })

    # 7. 💔 HEARTBREAKER - Highest scoring loser
    losers = [t for t in teams_data if not t['won']]
    if losers:
        sad_loss = max(losers, key=lambda x: x['points'])
        awards['awards'].append({
            'emoji': '💔',
            'title': 'Heartbreaker',
            'winner': sad_loss['name'],
            'description': f"Put up {sad_loss['points']:.2f} points but still lost. That's rough.",
            'stat': f"{sad_loss['points']:.2f} pts (L)"
        })

    # 8. 🤡 OVERCONFIDENT - Highest projection but lost
    overconf = [t for t in teams_data if not t['won']]
    if overconf:
        too_cocky = max(overconf, key=lambda x: x['projected'])
        if too_cocky['projected'] > too_cocky['opponent_points']:
            awards['awards'].append({
                'emoji': '🤡',
                'title': 'Overconfident',
                'winner': too_cocky['name'],
                'description': f"Was projected to win but got humbled",
                'stat': f"Projected {too_cocky['projected']:.2f}, scored {too_cocky['points']:.2f}"
            })

    # 9. 🚀 BOOM OR BUST - Biggest difference from projection (overperformed)
    if teams_data:
        boomer = max(teams_data, key=lambda x: x['points'] - x['projected'])
        boom_diff = boomer['points'] - boomer['projected']
        if boom_diff > 10:  # Only if significant
            awards['awards'].append({
                'emoji': '🚀',
                'title': 'BOOM!',
                'winner': boomer['name'],
                'description': f"Crushed projections!",
                'stat': f"+{boom_diff:.2f} pts over projection"
            })

    # 10. 📉 UNDERACHIEVER - Biggest negative difference from projection
    if teams_data:
        buster = min(teams_data, key=lambda x: x['points'] - x['projected'])
        bust_diff = buster['projected'] - buster['points']
        if bust_diff > 10:  # Only if significant
            awards['awards'].append({
                'emoji': '📉',
                'title': 'Underachiever',
                'winner': buster['name'],
                'description': f"Team failed to show up",
                'stat': f"-{bust_diff:.2f} pts under projection"
            })

    return awards

def calculate_awards(data):
    """Calculate various awards from historical data"""
    awards = {
        'highest_single_week': {'score': 0, 'team': '', 'week': 0},
        'lowest_single_week': {'score': 999, 'team': '', 'week': 0},
        'biggest_blowout': {'margin': 0, 'winner': '', 'loser': '', 'week': 0},
        'closest_matchup': {'margin': 999, 'winner': '', 'loser': '', 'week': 0},
        'most_points_total': {'score': 0, 'team': ''},
        'highest_average': {'avg': 0, 'team': ''},
    }

    weekly_scores = data.get('weekly_scores', {})
    team_totals = {}

    for week, matchups in weekly_scores.items():
        week_num = int(week.replace('week_', ''))

        for matchup in matchups:
            team1 = matchup.get('team1', {})
            team2 = matchup.get('team2', {})

            score1 = float(team1.get('score', 0))
            score2 = float(team2.get('score', 0))

            # Track team totals
            team1_name = team1.get('name', '')
            team2_name = team2.get('name', '')

            team_totals[team1_name] = team_totals.get(team1_name, []) + [score1]
            team_totals[team2_name] = team_totals.get(team2_name, []) + [score2]

            # Highest single week
            if score1 > awards['highest_single_week']['score']:
                awards['highest_single_week'] = {'score': score1, 'team': team1_name, 'week': week_num}
            if score2 > awards['highest_single_week']['score']:
                awards['highest_single_week'] = {'score': score2, 'team': team2_name, 'week': week_num}

            # Lowest single week
            if score1 < awards['lowest_single_week']['score'] and score1 > 0:
                awards['lowest_single_week'] = {'score': score1, 'team': team1_name, 'week': week_num}
            if score2 < awards['lowest_single_week']['score'] and score2 > 0:
                awards['lowest_single_week'] = {'score': score2, 'team': team2_name, 'week': week_num}

            # Biggest blowout and closest matchup
            margin = abs(score1 - score2)
            if margin > awards['biggest_blowout']['margin']:
                awards['biggest_blowout'] = {
                    'margin': margin,
                    'winner': team1_name if score1 > score2 else team2_name,
                    'loser': team2_name if score1 > score2 else team1_name,
                    'week': week_num
                }

            if margin < awards['closest_matchup']['margin'] and margin > 0:
                awards['closest_matchup'] = {
                    'margin': margin,
                    'winner': team1_name if score1 > score2 else team2_name,
                    'loser': team2_name if score1 > score2 else team1_name,
                    'week': week_num
                }

    # Calculate total points and averages
    for team, scores in team_totals.items():
        total = sum(scores)
        avg = total / len(scores) if scores else 0

        if total > awards['most_points_total']['score']:
            awards['most_points_total'] = {'score': total, 'team': team}

        if avg > awards['highest_average']['avg']:
            awards['highest_average'] = {'avg': avg, 'team': team}

    return awards

def calculate_trophy_room(data):
    """Calculate all-time records and achievements for Trophy Room"""
    trophy_room = {
        'all_time_high': {'score': 0, 'team': '', 'week': 0},
        'all_time_low': {'score': 999, 'team': '', 'week': 0},
        'biggest_blowout_ever': {'margin': 0, 'winner': '', 'loser': '', 'week': 0, 'winner_score': 0, 'loser_score': 0},
        'closest_game_ever': {'margin': 999, 'winner': '', 'loser': '', 'week': 0},
        'most_consistent': {'team': '', 'variance': 999},
        'most_volatile': {'team': '', 'variance': 0},
        'longest_win_streak': {'team': '', 'streak': 0, 'weeks': ''},
        'longest_lose_streak': {'team': '', 'streak': 0, 'weeks': ''},
        'total_games_played': 0,
        'team_records': {}
    }

    weekly_scores = data.get('weekly_scores', {})
    team_data = {}  # Track each team's history

    # Initialize team tracking
    for week, matchups in weekly_scores.items():
        for matchup in matchups:
            team1 = matchup.get('team1', {})
            team2 = matchup.get('team2', {})

            team1_name = team1.get('name', '')
            team2_name = team2.get('name', '')

            if team1_name and team1_name not in team_data:
                team_data[team1_name] = {'scores': [], 'results': [], 'weeks': []}
            if team2_name and team2_name not in team_data:
                team_data[team2_name] = {'scores': [], 'results': [], 'weeks': []}

    # Process all weekly data
    for week, matchups in weekly_scores.items():
        week_num = int(week.replace('week_', ''))

        for matchup in matchups:
            trophy_room['total_games_played'] += 1

            team1 = matchup.get('team1', {})
            team2 = matchup.get('team2', {})

            score1 = float(team1.get('score', 0))
            score2 = float(team2.get('score', 0))

            team1_name = team1.get('name', '')
            team2_name = team2.get('name', '')

            # Track scores and results
            if team1_name in team_data:
                team_data[team1_name]['scores'].append(score1)
                team_data[team1_name]['weeks'].append(week_num)
                team_data[team1_name]['results'].append('W' if score1 > score2 else 'L' if score1 < score2 else 'T')

            if team2_name in team_data:
                team_data[team2_name]['scores'].append(score2)
                team_data[team2_name]['weeks'].append(week_num)
                team_data[team2_name]['results'].append('W' if score2 > score1 else 'L' if score2 < score1 else 'T')

            # All-time high score
            if score1 > trophy_room['all_time_high']['score']:
                trophy_room['all_time_high'] = {'score': score1, 'team': team1_name, 'week': week_num}
            if score2 > trophy_room['all_time_high']['score']:
                trophy_room['all_time_high'] = {'score': score2, 'team': team2_name, 'week': week_num}

            # All-time low score (excluding zeros)
            if score1 < trophy_room['all_time_low']['score'] and score1 > 0:
                trophy_room['all_time_low'] = {'score': score1, 'team': team1_name, 'week': week_num}
            if score2 < trophy_room['all_time_low']['score'] and score2 > 0:
                trophy_room['all_time_low'] = {'score': score2, 'team': team2_name, 'week': week_num}

            # Biggest blowout ever
            margin = abs(score1 - score2)
            if margin > trophy_room['biggest_blowout_ever']['margin']:
                if score1 > score2:
                    trophy_room['biggest_blowout_ever'] = {
                        'margin': margin,
                        'winner': team1_name,
                        'loser': team2_name,
                        'week': week_num,
                        'winner_score': score1,
                        'loser_score': score2
                    }
                else:
                    trophy_room['biggest_blowout_ever'] = {
                        'margin': margin,
                        'winner': team2_name,
                        'loser': team1_name,
                        'week': week_num,
                        'winner_score': score2,
                        'loser_score': score1
                    }

            # Closest game ever
            if margin < trophy_room['closest_game_ever']['margin'] and margin > 0:
                trophy_room['closest_game_ever'] = {
                    'margin': margin,
                    'winner': team1_name if score1 > score2 else team2_name,
                    'loser': team2_name if score1 > score2 else team1_name,
                    'week': week_num
                }

    # Calculate streaks and consistency for each team
    for team, history in team_data.items():
        scores = history['scores']
        results = history['results']

        if len(scores) < 2:
            continue

        # Calculate variance (consistency)
        mean_score = sum(scores) / len(scores)
        variance = sum((x - mean_score) ** 2 for x in scores) / len(scores)

        # Most consistent (lowest variance)
        if variance < trophy_room['most_consistent']['variance']:
            trophy_room['most_consistent'] = {'team': team, 'variance': variance, 'avg': mean_score}

        # Most volatile (highest variance)
        if variance > trophy_room['most_volatile']['variance']:
            trophy_room['most_volatile'] = {'team': team, 'variance': variance, 'avg': mean_score}

        # Calculate streaks
        current_streak = 0
        max_win_streak = 0
        max_lose_streak = 0
        win_streak_weeks = []
        lose_streak_weeks = []
        current_streak_weeks = []

        for i, result in enumerate(results):
            if result == 'W':
                if current_streak >= 0:
                    current_streak += 1
                    current_streak_weeks.append(history['weeks'][i])
                else:
                    current_streak = 1
                    current_streak_weeks = [history['weeks'][i]]

                if current_streak > max_win_streak:
                    max_win_streak = current_streak
                    win_streak_weeks = current_streak_weeks.copy()

            elif result == 'L':
                if current_streak <= 0:
                    current_streak -= 1
                    current_streak_weeks.append(history['weeks'][i])
                else:
                    current_streak = -1
                    current_streak_weeks = [history['weeks'][i]]

                if abs(current_streak) > max_lose_streak:
                    max_lose_streak = abs(current_streak)
                    lose_streak_weeks = current_streak_weeks.copy()

        # Track longest win streak
        if max_win_streak > trophy_room['longest_win_streak']['streak']:
            trophy_room['longest_win_streak'] = {
                'team': team,
                'streak': max_win_streak,
                'weeks': f"Week {min(win_streak_weeks)}-{max(win_streak_weeks)}" if win_streak_weeks else ''
            }

        # Track longest losing streak
        if max_lose_streak > trophy_room['longest_lose_streak']['streak']:
            trophy_room['longest_lose_streak'] = {
                'team': team,
                'streak': max_lose_streak,
                'weeks': f"Week {min(lose_streak_weeks)}-{max(lose_streak_weeks)}" if lose_streak_weeks else ''
            }

        # Store individual team records
        trophy_room['team_records'][team] = {
            'avg_score': mean_score,
            'high_score': max(scores) if scores else 0,
            'low_score': min(scores) if scores else 0,
            'games_played': len(scores),
            'wins': results.count('W'),
            'losses': results.count('L'),
            'ties': results.count('T')
        }

    return trophy_room

def fetch_and_store_weekly_data(token, year_filter=None):
    """Fetch and store historical weekly data from all years (2011-2025)

    Args:
        token: OAuth token for Yahoo API
        year_filter: Optional specific year to fetch (e.g., 2023). If None, fetches all years.
    """
    try:
        yahoo = get_yahoo_session(token=token)
        stored_data = load_data()

        if 'seasons' not in stored_data:
            stored_data['seasons'] = {}

        # Sort years in reverse order (most recent first)
        years_to_fetch = sorted(NFL_GAME_IDS.items(), reverse=True)

        # If year_filter specified, only fetch that year
        if year_filter:
            years_to_fetch = [(year, game_id) for year, game_id in years_to_fetch if year == year_filter]
            if not years_to_fetch:
                print(f"Year {year_filter} not found in NFL_GAME_IDS")
                return

        # Fetch data for each year
        for year, game_id in years_to_fetch:
            print(f"\n{'='*50}")
            print(f"Fetching data for {year} season (Game ID: {game_id})")
            print(f"{'='*50}")

            year_key = str(year)

            # Initialize year data if not exists
            if year_key not in stored_data['seasons']:
                stored_data['seasons'][year_key] = {'weekly_scores': {}}

            try:
                # Get league info for this year with retry logic
                league_url = f'{YAHOO_API_BASE}/league/{game_id}.l.{LEAGUE_ID}?format=json'

                # Add delay to avoid rate limiting
                time.sleep(0.5)

                league_response = yahoo.get(league_url, verify=False)

                if league_response.status_code == 401:
                    print(f"Authentication error - token may have expired")
                    return
                elif league_response.status_code == 404:
                    print(f"League not found for {year} (league may not have existed this year)")
                    continue
                elif league_response.status_code != 200:
                    print(f"Failed to fetch league info for {year}: HTTP {league_response.status_code}")
                    continue

                league_data = league_response.json()
                league_info = league_data.get('fantasy_content', {}).get('league', [{}])[0]

                # Get the number of weeks (usually 17-18 for regular season)
                max_week = 18  # Standard NFL season length

                print(f"Fetching up to {max_week} weeks for {year}...")

                weeks_fetched = 0
                consecutive_failures = 0

                # Fetch scoreboard data for each week
                for week in range(1, max_week + 1):
                    week_key = f'week_{week}'

                    # Skip if we already have this week's data
                    if week_key in stored_data['seasons'][year_key]['weekly_scores']:
                        print(f"  Week {week}: Already cached, skipping")
                        weeks_fetched += 1
                        continue

                    try:
                        # Add delay between requests to avoid rate limiting
                        time.sleep(0.5)

                        scoreboard_url = f'{YAHOO_API_BASE}/league/{game_id}.l.{LEAGUE_ID}/scoreboard;week={week}?format=json'
                        response = yahoo.get(scoreboard_url, verify=False)

                        if response.status_code == 401:
                            print(f"  Authentication error - stopping data fetch")
                            return
                        elif response.status_code == 404:
                            print(f"  Week {week}: Not found (end of season)")
                            consecutive_failures += 1
                            if consecutive_failures >= 2:
                                break
                            continue
                        elif response.status_code != 200:
                            print(f"  Week {week}: HTTP {response.status_code}")
                            consecutive_failures += 1
                            if consecutive_failures >= 3:
                                print(f"  Too many failures, moving to next season")
                                break
                            continue

                        data = response.json()
                        scoreboard = data.get('fantasy_content', {}).get('league', [None, {}])[1].get('scoreboard')

                        if not scoreboard:
                            consecutive_failures += 1
                            if consecutive_failures >= 2:
                                break
                            continue

                        matchup_count = scoreboard.get('0', {}).get('matchups', {}).get('count', 0)

                        if matchup_count == 0:
                            consecutive_failures += 1
                            if consecutive_failures >= 2:
                                break
                            continue

                        week_matchups = []

                        for i in range(matchup_count):
                            matchup_wrapper = scoreboard.get('0', {}).get('matchups', {}).get(str(i), {})
                            matchup = matchup_wrapper.get('matchup')

                            if not matchup:
                                continue

                            # Get teams
                            teams_obj = matchup.get('0', {}).get('teams', {})
                            team_count = teams_obj.get('count', 0)

                            if team_count < 2:
                                continue

                            # Extract team 1 data
                            team1_data = teams_obj.get('0', {}).get('team', [])
                            team1_info_list = team1_data[0] if len(team1_data) > 0 else []
                            team1_name = next((item.get('name') for item in team1_info_list if isinstance(item, dict) and 'name' in item), 'Unknown')
                            team1_points = team1_data[1].get('team_points', {}).get('total', '0') if len(team1_data) > 1 else '0'

                            # Extract team 2 data
                            team2_data = teams_obj.get('1', {}).get('team', [])
                            team2_info_list = team2_data[0] if len(team2_data) > 0 else []
                            team2_name = next((item.get('name') for item in team2_info_list if isinstance(item, dict) and 'name' in item), 'Unknown')
                            team2_points = team2_data[1].get('team_points', {}).get('total', '0') if len(team2_data) > 1 else '0'

                            week_matchups.append({
                                'team1': {'name': team1_name, 'score': team1_points},
                                'team2': {'name': team2_name, 'score': team2_points}
                            })

                        stored_data['seasons'][year_key]['weekly_scores'][week_key] = week_matchups
                        print(f"  Week {week}: Stored {len(week_matchups)} matchups")
                        weeks_fetched += 1
                        consecutive_failures = 0  # Reset on success

                    except Exception as week_error:
                        print(f"  Week {week}: Error - {str(week_error)}")
                        consecutive_failures += 1
                        if consecutive_failures >= 3:
                            print(f"  Too many errors, moving to next season")
                            break
                        continue

                # Save after each year to avoid losing data
                stored_data['last_updated'] = datetime.now().isoformat()
                save_data(stored_data)
                print(f"  ✓ Saved {weeks_fetched} weeks for {year}")

            except Exception as year_error:
                print(f"Error processing {year}: {str(year_error)}")
                # Continue to next year instead of stopping entirely
                continue

        print(f"\n{'='*50}")
        print(f"Historical data collection completed at {datetime.now()}")
        print(f"{'='*50}\n")

    except Exception as e:
        print(f"Critical error in fetch_and_store_weekly_data: {e}")
        import traceback
        traceback.print_exc()

@app.route('/api/collect-data')
def collect_historical_data():
    """Manually trigger historical data collection

    Query params:
        year: Optional specific year to fetch (e.g., ?year=2023)
    """
    if 'oauth_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    try:
        year_filter = request.args.get('year', None)
        if year_filter:
            year_filter = int(year_filter)

        fetch_and_store_weekly_data(session['oauth_token'], year_filter=year_filter)

        if year_filter:
            return jsonify({'status': 'success', 'message': f'Data collected for {year_filter}'})
        else:
            return jsonify({'status': 'success', 'message': 'All historical data collected'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/trophy-room')
def get_trophy_room():
    """Get all-time records and achievements for Trophy Room across all seasons"""
    stored_data = load_data()

    # Aggregate all weekly scores from all seasons
    all_weekly_scores = {}

    # Support both old flat structure and new nested structure
    if stored_data.get('weekly_scores'):
        # Old structure - just use directly
        all_weekly_scores = stored_data['weekly_scores']
    elif stored_data.get('seasons'):
        # New structure - aggregate all seasons
        for year, season_data in stored_data['seasons'].items():
            weekly_scores = season_data.get('weekly_scores', {})
            for week_key, matchups in weekly_scores.items():
                # Prefix week with year to make it unique across seasons
                unique_week_key = f'{year}_{week_key}'
                all_weekly_scores[unique_week_key] = matchups

    if not all_weekly_scores:
        return jsonify({'error': 'No historical data available'}), 404

    try:
        trophy_room = calculate_trophy_room({'weekly_scores': all_weekly_scores})
        return jsonify(trophy_room)
    except Exception as e:
        print(f"Error calculating trophy room: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    # Run with HTTPS using adhoc SSL (self-signed certificate for development)
    app.run(debug=True, port=5000, ssl_context='adhoc')
