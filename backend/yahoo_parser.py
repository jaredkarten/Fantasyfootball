"""
Helper functions to parse Yahoo Fantasy API responses
Yahoo's API returns complex nested structures - these functions simplify them
"""

def parse_team(team_data):
    """Parse a single team from Yahoo API response"""
    try:
        # Yahoo API has deeply nested structure
        team_list = team_data if isinstance(team_data, list) else [team_data]
        team_info = {}

        for item in team_list:
            if isinstance(item, list):
                for sub_item in item:
                    if isinstance(sub_item, dict):
                        team_info.update(sub_item)
            elif isinstance(item, dict):
                team_info.update(item)

        return {
            'team_id': team_info.get('team_id', ''),
            'team_key': team_info.get('team_key', ''),
            'name': team_info.get('name', 'Unknown Team'),
            'manager': parse_manager(team_info.get('managers', [])),
            'wins': int(team_info.get('team_standings', {}).get('outcome_totals', {}).get('wins', 0)),
            'losses': int(team_info.get('team_standings', {}).get('outcome_totals', {}).get('losses', 0)),
            'ties': int(team_info.get('team_standings', {}).get('outcome_totals', {}).get('ties', 0)),
            'points_for': float(team_info.get('team_points', {}).get('total', 0)),
            'points_against': float(team_info.get('team_standings', {}).get('points_against', 0))
        }
    except Exception as e:
        print(f"Error parsing team: {e}")
        return {}

def parse_manager(managers_data):
    """Parse manager information"""
    try:
        if not managers_data:
            return 'Unknown'

        if isinstance(managers_data, list) and len(managers_data) > 0:
            manager = managers_data[0]
            if isinstance(manager, dict):
                manager_info = manager.get('manager', {})
                return manager_info.get('nickname', 'Unknown')

        return 'Unknown'
    except:
        return 'Unknown'

def parse_standings(api_response):
    """Parse league standings from Yahoo API"""
    try:
        league = api_response.get('fantasy_content', {}).get('league', [])

        # Find standings in the league array
        standings_data = None
        for item in league:
            if isinstance(item, dict) and 'standings' in item:
                standings_data = item['standings']
                break

        if not standings_data:
            return []

        # Parse teams
        teams = standings_data[0].get('teams', {})
        parsed_teams = []

        # Teams are indexed by count
        team_count = teams.get('count', 0)
        for i in range(team_count):
            team_data = teams.get(str(i), {}).get('team', [])
            parsed_team = parse_team(team_data)
            if parsed_team:
                parsed_team['rank'] = i + 1
                parsed_teams.append(parsed_team)

        return sorted(parsed_teams, key=lambda x: x.get('rank', 999))

    except Exception as e:
        print(f"Error parsing standings: {e}")
        return []

def parse_scoreboard(api_response):
    """Parse weekly scoreboard from Yahoo API"""
    try:
        league = api_response.get('fantasy_content', {}).get('league', [])

        # Find scoreboard in the league array
        scoreboard_data = None
        for item in league:
            if isinstance(item, dict) and 'scoreboard' in item:
                scoreboard_data = item['scoreboard']
                break

        if not scoreboard_data:
            return []

        # Parse matchups
        matchups_dict = scoreboard_data.get('0', {}).get('matchups', {})
        matchup_count = matchups_dict.get('count', 0)
        parsed_matchups = []

        for i in range(matchup_count):
            matchup_data = matchups_dict.get(str(i), {}).get('matchup', {})

            # Get teams in matchup
            teams_data = matchup_data.get('0', {}).get('teams', {})
            team_count = teams_data.get('count', 0)

            if team_count >= 2:
                team1_data = teams_data.get('0', {}).get('team', [])
                team2_data = teams_data.get('1', {}).get('team', [])

                team1 = parse_matchup_team(team1_data)
                team2 = parse_matchup_team(team2_data)

                matchup = {
                    'team1': team1,
                    'team2': team2,
                    'status': matchup_data.get('status', 'unknown'),
                    'week': matchup_data.get('week', 0),
                    'winner': team1['name'] if team1['score'] > team2['score'] else team2['name']
                }

                parsed_matchups.append(matchup)

        return parsed_matchups

    except Exception as e:
        print(f"Error parsing scoreboard: {e}")
        return []

def parse_matchup_team(team_data):
    """Parse team data from a matchup"""
    try:
        team_info = {}

        # Flatten nested structure
        for item in team_data:
            if isinstance(item, list):
                for sub_item in item:
                    if isinstance(sub_item, dict):
                        team_info.update(sub_item)
            elif isinstance(item, dict):
                team_info.update(item)

        return {
            'team_id': team_info.get('team_id', ''),
            'name': team_info.get('name', 'Unknown'),
            'score': float(team_info.get('team_points', {}).get('total', 0)),
            'projected': float(team_info.get('team_projected_points', {}).get('total', 0))
        }
    except Exception as e:
        print(f"Error parsing matchup team: {e}")
        return {'team_id': '', 'name': 'Unknown', 'score': 0, 'projected': 0}

def parse_league_info(api_response):
    """Parse general league information"""
    try:
        league = api_response.get('fantasy_content', {}).get('league', [])

        league_info = {}
        for item in league:
            if isinstance(item, dict):
                league_info.update(item)

        return {
            'league_id': league_info.get('league_id', ''),
            'league_key': league_info.get('league_key', ''),
            'name': league_info.get('name', 'Unknown League'),
            'season': league_info.get('season', ''),
            'current_week': int(league_info.get('current_week', 0)),
            'start_week': int(league_info.get('start_week', 1)),
            'end_week': int(league_info.get('end_week', 18)),
            'num_teams': int(league_info.get('num_teams', 0)),
            'scoring_type': league_info.get('scoring_type', ''),
            'url': league_info.get('url', '')
        }
    except Exception as e:
        print(f"Error parsing league info: {e}")
        return {}
