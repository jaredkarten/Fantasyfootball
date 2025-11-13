// API Configuration
const API_BASE_URL = '';  // Empty string for same-origin (Flask serves frontend)
let isAuthenticated = false;

// Theme Management
function initializeTheme() {
    const savedTheme = localStorage.getItem('theme');
    const themeToggle = document.getElementById('theme-toggle-checkbox');

    // If user previously selected dark mode, apply it
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggle.checked = true;
    }
}

function toggleTheme() {
    const body = document.body;
    const themeToggle = document.getElementById('theme-toggle-checkbox');

    if (themeToggle.checked) {
        body.classList.add('dark-mode');
        localStorage.setItem('theme', 'dark');
    } else {
        body.classList.remove('dark-mode');
        localStorage.setItem('theme', 'light');
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    initializeTheme();
    initializeApp();
    setupEventListeners();
});

function initializeApp() {
    checkAuthentication();
}

function setupEventListeners() {
    // Theme toggle
    document.getElementById('theme-toggle-checkbox').addEventListener('change', toggleTheme);

    // Login/Logout buttons
    document.getElementById('login-btn').addEventListener('click', login);
    document.getElementById('login-btn-large').addEventListener('click', login);
    document.getElementById('logout-btn').addEventListener('click', logout);

    // Tab navigation
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tabName = e.target.dataset.tab;
            switchTab(tabName);
        });
    });

    // Refresh buttons
    document.getElementById('refresh-standings').addEventListener('click', () => loadStandings());
    document.getElementById('refresh-scoreboard').addEventListener('click', () => loadScoreboard());
    document.getElementById('refresh-nfl-scores').addEventListener('click', () => loadNFLScores());
    document.getElementById('refresh-trash-talk').addEventListener('click', () => loadTrashTalk());

    // Week selector
    document.getElementById('week-selector').addEventListener('change', (e) => {
        loadScoreboard(e.target.value);
    });

    // Populate week selector (weeks 1-18)
    const weekSelector = document.getElementById('week-selector');
    weekSelector.innerHTML = '<option value="">Current Week</option>';
    for (let i = 1; i <= 18; i++) {
        weekSelector.innerHTML += `<option value="${i}">Week ${i}</option>`;
    }
    console.log('Week selector populated with', weekSelector.options.length, 'options');

    // NFL Week selector
    document.getElementById('nfl-week-selector').addEventListener('change', (e) => {
        loadNFLScores(e.target.value);
    });

    // Populate NFL week selector (weeks 1-18)
    const nflWeekSelector = document.getElementById('nfl-week-selector');
    nflWeekSelector.innerHTML = '<option value="">Current Week</option>';
    for (let i = 1; i <= 18; i++) {
        nflWeekSelector.innerHTML += `<option value="${i}">Week ${i}</option>`;
    }
    console.log('NFL week selector populated with', nflWeekSelector.options.length, 'options');

    // Trash Talk Week selector
    document.getElementById('trash-talk-week-selector').addEventListener('change', (e) => {
        loadTrashTalk(e.target.value);
    });

    // Populate Trash Talk week selector (weeks 1-18)
    const trashWeekSelector = document.getElementById('trash-talk-week-selector');
    trashWeekSelector.innerHTML = '<option value="">Current Week</option>';
    for (let i = 1; i <= 18; i++) {
        trashWeekSelector.innerHTML += `<option value="${i}">Week ${i}</option>`;
    }
    console.log('Trash talk week selector populated with', trashWeekSelector.options.length, 'options');
}

function login() {
    window.location.href = `${API_BASE_URL}/login`;
}

function logout() {
    fetch(`${API_BASE_URL}/logout`, {
        credentials: 'include'
    })
        .then(() => {
            isAuthenticated = false;
            showLoginPrompt();
        })
        .catch(err => console.error('Logout error:', err));
}

function checkAuthentication() {
    fetch(`${API_BASE_URL}/api/status`, {
        credentials: 'include'  // Send cookies with request
    })
        .then(res => res.json())
        .then(data => {
            isAuthenticated = data.authenticated;
            if (isAuthenticated) {
                showContent();
                loadStandings();
            } else {
                showLoginPrompt();
            }
        })
        .catch(err => {
            console.error('Auth check error:', err);
            showLoginPrompt();
        });
}

function showContent() {
    document.getElementById('content').style.display = 'block';
    document.getElementById('login-prompt').style.display = 'none';
    document.getElementById('login-btn').style.display = 'none';
    document.getElementById('logout-btn').style.display = 'inline-block';
}

function showLoginPrompt() {
    document.getElementById('content').style.display = 'none';
    document.getElementById('login-prompt').style.display = 'flex';
    document.getElementById('login-btn').style.display = 'inline-block';
    document.getElementById('logout-btn').style.display = 'none';
}

function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.tab === tabName) {
            btn.classList.add('active');
        }
    });

    // Update tab content
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');

    // Load data for the tab
    switch(tabName) {
        case 'standings':
            loadStandings();
            break;
        case 'scoreboard':
            loadScoreboard();
            break;
        case 'nfl-scores':
            loadNFLScores();
            break;
        case 'player-search':
            initializePlayerSearch();
            break;
        case 'awards':
            loadAwards();
            break;
        case 'trash-talk':
            loadTrashTalk();
            break;
    }
}

function loadStandings() {
    const container = document.getElementById('standings-container');
    container.innerHTML = '<div class="loading"><div class="spinner"></div><p>Loading standings...</p></div>';

    fetch(`${API_BASE_URL}/api/league/standings`, {
        credentials: 'include'
    })
        .then(res => res.json())
        .then(data => {
            renderStandings(data);
            updateLastUpdated();
        })
        .catch(err => {
            console.error('Error loading standings:', err);
            container.innerHTML = '<div class="error-message">Failed to load standings. Please try again.</div>';
        });
}

function renderStandings(data) {
    const container = document.getElementById('standings-container');

    // Parse Yahoo API response
    // Yahoo returns league as a list: [0] = league info, [1] = standings
    try {
        console.log('Rendering standings with data:', data);
        const league = data.fantasy_content?.league;

        // league[1] contains standings
        const standingsData = league?.[1]?.standings?.[0]?.teams;

        if (!standingsData) {
            console.error('No standings data found in response');
            container.innerHTML = '<div class="empty-state"><h3>No standings data available</h3><p>Check back later!</p></div>';
            return;
        }

        // Teams are stored as numbered keys (0, 1, 2, etc.)
        const teamCount = standingsData.count || 0;
        console.log(`Found ${teamCount} teams`);

        if (teamCount === 0) {
            container.innerHTML = '<div class="empty-state"><h3>No teams found</h3><p>Check your league ID!</p></div>';
            return;
        }

        let html = '<div class="standings-table"><table id="standings-table-elem">';
        html += '<thead><tr><th>Rank</th><th>Team</th><th class="sortable-header" data-sort-key="wins">W-L-T ↕</th><th class="sortable-header" data-sort-key="pointsFor">Points For ↕</th><th class="sortable-header" data-sort-key="pointsAgainst">Points Against ↕</th></tr></thead>';
        html += '<tbody id="standings-tbody">';

        for (let i = 0; i < teamCount; i++) {
            const teamData = standingsData[i]?.team;
            if (!teamData || !teamData[0]) continue;

            // Parse team data - team[0] contains basic info, team[1] contains standings
            const teamInfo = teamData[0].find(item => item.name) || {};
            const name = teamInfo.name || 'Unknown Team';

            // Get team key
            const teamKeyObj = teamData[0].find(item => item.team_key) || {};
            const teamKey = teamKeyObj.team_key || '';

            // Get team logo
            const teamLogosObj = teamData[0].find(item => item.team_logos) || {};
            const teamLogo = teamLogosObj.team_logos?.[0]?.team_logo?.url || '';

            // Standings data is typically in team[1], not team[0]
            const standingsInfo = teamData[1]?.team_standings || teamData[2]?.team_standings;
            const record = standingsInfo?.outcome_totals || {};
            const pointsFor = standingsInfo?.points_for || '0';
            const pointsAgainst = standingsInfo?.points_against || '0';

            // Debug log for first team to see structure
            if (i === 0) {
                console.log('First team full data:', teamData);
                console.log('Team info array:', teamData[0]);
                console.log('Standings info (team[1]):', teamData[1]);
                console.log('Team key:', teamKey);
                console.log('Team logo:', teamLogo);
            }

            html += `
                <tr data-wins="${record.wins || 0}" data-points-for="${pointsFor}" data-points-against="${pointsAgainst}">
                    <td class="rank">${i + 1}</td>
                    <td class="team-cell">
                        ${teamLogo ? `<img src="${teamLogo}" alt="${name}" class="team-logo" onerror="this.style.display='none'">` : ''}
                        <strong><span class="clickable-team" data-team-key="${teamKey}" data-team-name="${name}">${name}</span></strong>
                    </td>
                    <td class="sortable" data-value="${record.wins || 0}">${record.wins || 0}-${record.losses || 0}-${record.ties || 0}</td>
                    <td class="sortable" data-value="${pointsFor}">${parseFloat(pointsFor).toFixed(2)}</td>
                    <td class="sortable" data-value="${pointsAgainst}">${parseFloat(pointsAgainst).toFixed(2)}</td>
                </tr>
            `;
        }

        html += '</tbody></table></div>';
        container.innerHTML = html;

        // Add event listeners for clickable teams
        addClickableTeamListeners();

        // Add event listeners for sortable headers
        addSortableHeaderListeners();
    } catch (err) {
        console.error('Error parsing standings:', err);
        container.innerHTML = '<div class="error-message">Error displaying standings data</div>';
    }
}

function loadScoreboard(week = null) {
    const container = document.getElementById('scoreboard-container');
    container.innerHTML = '<div class="loading"><div class="spinner"></div><p>Loading matchups...</p></div>';

    const url = week ? `${API_BASE_URL}/api/league/scoreboard?week=${week}` : `${API_BASE_URL}/api/league/scoreboard`;

    fetch(url, {
        credentials: 'include'
    })
        .then(res => res.json())
        .then(data => {
            renderScoreboard(data);
            updateLastUpdated();
        })
        .catch(err => {
            console.error('Error loading scoreboard:', err);
            container.innerHTML = '<div class="error-message">Failed to load scoreboard. Please try again.</div>';
        });
}

function renderScoreboard(data) {
    const container = document.getElementById('scoreboard-container');

    try {
        const scoreboard = data.fantasy_content?.league?.[1]?.scoreboard;

        if (!scoreboard) {
            container.innerHTML = '<div class="empty-state"><h3>No matchups available</h3><p>Check back during the season!</p></div>';
            return;
        }

        // Get matchup count
        const matchupCount = scoreboard['0']?.matchups?.count || 0;

        if (matchupCount === 0) {
            container.innerHTML = '<div class="empty-state"><h3>No matchups this week</h3><p>Check back later!</p></div>';
            return;
        }

        let html = '<div class="timeline-grid">';

        // Iterate through matchups (numbered 0, 1, 2, etc.)
        for (let i = 0; i < matchupCount; i++) {
            const matchupWrapper = scoreboard['0']?.matchups?.[i];
            const matchup = matchupWrapper?.matchup;

            if (!matchup) continue;

            // Get teams - matchup[0] contains teams object
            const teamsObj = matchup['0']?.teams;
            const teamCount = teamsObj?.count || 0;

            if (teamCount < 2) continue;

            // Extract team 1 data
            const team1Data = teamsObj['0']?.team;
            const team1Info = team1Data?.[0]?.find(item => item.name) || {};
            const team1Name = team1Info.name || 'Team 1';
            const team1Key = team1Data?.[0]?.find(item => item.team_key)?.team_key || '';
            const team1LogosObj = team1Data?.[0]?.find(item => item.team_logos) || {};
            const team1Logo = team1LogosObj.team_logos?.[0]?.team_logo?.url || '';
            const team1PointsObj = team1Data?.[1]?.team_points || {};
            const team1Score = parseFloat(team1PointsObj.total || 0);
            const team1Projected = parseFloat(team1Data?.[1]?.team_projected_points?.total || 0);

            // Extract team 2 data
            const team2Data = teamsObj['1']?.team;
            const team2Info = team2Data?.[0]?.find(item => item.name) || {};
            const team2Name = team2Info.name || 'Team 2';
            const team2Key = team2Data?.[0]?.find(item => item.team_key)?.team_key || '';
            const team2LogosObj = team2Data?.[0]?.find(item => item.team_logos) || {};
            const team2Logo = team2LogosObj.team_logos?.[0]?.team_logo?.url || '';
            const team2PointsObj = team2Data?.[1]?.team_points || {};
            const team2Score = parseFloat(team2PointsObj.total || 0);
            const team2Projected = parseFloat(team2Data?.[1]?.team_projected_points?.total || 0);

            // Determine if matchup is complete
            const isComplete = matchup.status === 'postevent';
            const status = isComplete ? 'Final' : 'In Progress';

            // Calculate win probability percentages
            let team1WinPercent, team2WinPercent;

            if (isComplete) {
                // For completed matchups: winner = 100%, loser = 0%
                if (team1Score > team2Score) {
                    team1WinPercent = 100;
                    team2WinPercent = 0;
                } else if (team2Score > team1Score) {
                    team1WinPercent = 0;
                    team2WinPercent = 100;
                } else {
                    // Tie
                    team1WinPercent = 50;
                    team2WinPercent = 50;
                }
            } else {
                // For live/future matchups: use projected scores
                const totalProjected = team1Projected + team2Projected;
                if (totalProjected > 0) {
                    team1WinPercent = (team1Projected / totalProjected) * 100;
                    team2WinPercent = (team2Projected / totalProjected) * 100;
                } else {
                    team1WinPercent = 50;
                    team2WinPercent = 50;
                }
            }

            // Determine leader for styling
            const team1Leading = team1WinPercent > team2WinPercent;
            const team2Leading = team2WinPercent > team1WinPercent;

            // Debug first matchup
            if (i === 0) {
                console.log('First matchup data:', matchup);
                console.log('Status:', status, 'isComplete:', isComplete);
                console.log('Team 1:', team1Name, 'Score:', team1Score, 'Projected:', team1Projected, 'Win%:', team1WinPercent);
                console.log('Team 2:', team2Name, 'Score:', team2Score, 'Projected:', team2Projected, 'Win%:', team2WinPercent);
            }

            const currentWeek = matchup.week || '';

            html += `
                <div class="timeline-matchup clickable" data-matchup-index="${i}">
                    <div class="matchup-status-badge ${!isComplete ? 'live-indicator' : ''}">${status}</div>
                    <div class="timeline-teams">
                        <div class="timeline-team ${team1Leading ? 'leading' : ''}">
                            <div class="team-name-with-logo">
                                ${team1Logo ? `<img src="${team1Logo}" alt="${team1Name}" class="team-logo-matchup" onerror="this.style.display='none'">` : ''}
                                <div class="team-name clickable-team" data-team-key="${team1Key}" data-team-name="${team1Name}" data-week="${currentWeek}">
                                    ${team1Name}
                                </div>
                            </div>
                            <div class="team-score" data-score="${team1Score}">${team1Score.toFixed(2)}</div>
                            <div class="team-projected">Proj: ${team1Projected.toFixed(1)}</div>
                            ${!isComplete && team1Projected > 0 ? `<div class="proj-vs-actual-bar">
                                <div class="proj-bar" style="width: ${Math.min((team1Score / team1Projected) * 100, 100)}%"></div>
                            </div>` : ''}
                        </div>
                        <div class="vs-divider">VS</div>
                        <div class="timeline-team ${team2Leading ? 'leading' : ''}">
                            <div class="team-name-with-logo">
                                ${team2Logo ? `<img src="${team2Logo}" alt="${team2Name}" class="team-logo-matchup" onerror="this.style.display='none'">` : ''}
                                <div class="team-name clickable-team" data-team-key="${team2Key}" data-team-name="${team2Name}" data-week="${currentWeek}">
                                    ${team2Name}
                                </div>
                            </div>
                            <div class="team-score" data-score="${team2Score}">${team2Score.toFixed(2)}</div>
                            <div class="team-projected">Proj: ${team2Projected.toFixed(1)}</div>
                            ${!isComplete && team2Projected > 0 ? `<div class="proj-vs-actual-bar">
                                <div class="proj-bar" style="width: ${Math.min((team2Score / team2Projected) * 100, 100)}%"></div>
                            </div>` : ''}
                        </div>
                    </div>
                    <div class="score-bar">
                        <div class="score-bar-team1" style="width: ${team1WinPercent}%">
                            <span>${team1WinPercent.toFixed(0)}%</span>
                        </div>
                        <div class="score-bar-team2" style="width: ${team2WinPercent}%">
                            <span>${team2WinPercent.toFixed(0)}%</span>
                        </div>
                    </div>
                    <div class="score-difference">
                        ${isComplete ?
                            (team1Leading ? `${team1Name} won by ${(team1Score - team2Score).toFixed(2)}` :
                             team2Leading ? `${team2Name} won by ${(team2Score - team1Score).toFixed(2)}` :
                             'Tie') :
                            (team1Leading ? `${team1Name} ${team1WinPercent.toFixed(0)}% chance to win` :
                             team2Leading ? `${team2Name} ${team2WinPercent.toFixed(0)}% chance to win` :
                             'Even matchup (50/50)')}
                    </div>
                    <div class="matchup-hint">Click team name to view roster, or card for matchup details</div>
                </div>
            `;

            // Store matchup data for later access
            if (!window.matchupData) window.matchupData = {};
            window.matchupData[i] = {
                team1Key,
                team2Key,
                team1Name,
                team2Name,
                team1Score,
                team2Score,
                team1Projected,
                team2Projected,
                week: currentWeek
            };
        }

        html += '</div>';
        container.innerHTML = html;

        // Add click listeners to matchup cards
        document.querySelectorAll('.timeline-matchup.clickable').forEach(card => {
            card.addEventListener('click', function(e) {
                // Don't open modal if clicking on team name
                if (e.target.classList.contains('clickable-team')) {
                    return;
                }

                const index = this.getAttribute('data-matchup-index');
                const matchup = window.matchupData[index];
                if (matchup) {
                    openMatchupModal(
                        matchup.team1Key,
                        matchup.team2Key,
                        matchup.team1Name,
                        matchup.team2Name,
                        matchup.team1Score,
                        matchup.team2Score,
                        matchup.team1Projected,
                        matchup.team2Projected,
                        matchup.week
                    );
                }
            });
        });

        // Add click listeners for team names (with stop propagation)
        addClickableTeamListeners();
    } catch (err) {
        console.error('Error parsing scoreboard:', err);
        container.innerHTML = '<div class="error-message">Error displaying scoreboard data</div>';
    }
}

// Player Search Functions
let allTeamRosters = null;

function initializePlayerSearch() {
    const searchInput = document.getElementById('league-player-search');
    if (!searchInput) return;

    // Remove existing listeners
    const newInput = searchInput.cloneNode(true);
    searchInput.parentNode.replaceChild(newInput, searchInput);

    // Add new listener
    newInput.addEventListener('input', function() {
        const query = this.value.trim();
        if (query.length >= 2) {
            searchLeaguePlayers(query);
        } else if (query.length === 0) {
            // Show all players when search is cleared
            displayAllPlayers();
        }
    });

    // Load all rosters if not already loaded
    if (!allTeamRosters) {
        loadAllTeamRosters().then(() => {
            // Display all players once loaded
            displayAllPlayers();
        });
    } else {
        // Display all players if already loaded
        displayAllPlayers();
    }
}

function loadAllTeamRosters() {
    return fetch(`${API_BASE_URL}/api/league/standings`, {
        credentials: 'include'
    })
        .then(res => res.json())
        .then(data => {
            const standings = data.fantasy_content?.league?.[1]?.standings?.['0']?.teams;
            if (!standings) return;

            const teamCount = standings.count || 0;
            const promises = [];

            // Fetch roster for each team
            for (let i = 0; i < teamCount; i++) {
                const teamData = standings[i]?.team;
                if (!teamData) continue;

                const teamKeyObj = teamData[0]?.find(item => item.team_key) || {};
                const teamKey = teamKeyObj.team_key;
                const teamInfo = teamData[0]?.find(item => item.name) || {};
                const teamName = teamInfo.name;

                if (teamKey) {
                    promises.push(
                        fetch(`${API_BASE_URL}/api/team/${teamKey}`, { credentials: 'include' })
                            .then(res => res.json())
                            .then(rosterData => ({ teamName, teamKey, rosterData }))
                    );
                }
            }

            return Promise.all(promises);
        })
        .then(rosters => {
            allTeamRosters = rosters;
            console.log('Loaded all team rosters:', allTeamRosters);
            return rosters;
        })
        .catch(err => {
            console.error('Error loading team rosters:', err);
            throw err;
        });
}

function searchLeaguePlayers(query) {
    if (!allTeamRosters) {
        displayPlayerSearchResults([]);
        return;
    }

    const queryLower = query.toLowerCase();
    const results = [];

    allTeamRosters.forEach(({ teamName, teamKey, rosterData }) => {
        const teamData = rosterData.team_roster?.fantasy_content?.team || [];
        const roster = teamData[1]?.roster?.['0']?.players || {};
        const players = parseRoster(roster);

        players.forEach(player => {
            if (player.name.toLowerCase().includes(queryLower)) {
                results.push({
                    playerName: player.name,
                    position: player.position,
                    teamName: teamName,
                    teamKey: teamKey,
                    points: player.points,
                    projected: player.projected,
                    opponent: player.opponent,
                    headshotUrl: player.headshotUrl,
                    injuryStatus: player.injuryStatus,
                    playerKey: player.playerKey,
                    eligiblePositions: player.eligiblePositions,
                    nflTeam: player.nflTeam,
                    uniformNumber: player.uniformNumber,
                    college: player.college,
                    birthdate: player.birthdate,
                    height: player.height,
                    weight: player.weight
                });
            }
        });
    });

    displayPlayerSearchResults(results);
}

function displayPlayerSearchResults(results) {
    const container = document.getElementById('player-search-results');

    if (results.length === 0) {
        container.innerHTML = `
            <div class="search-empty-state">
                <div class="search-icon">🔍</div>
                <h3>No Players Found</h3>
                <p>Try a different search term</p>
            </div>
        `;
        return;
    }

    let html = `
        <div class="player-search-header-info">
            <p class="player-count">Showing ${results.length} player${results.length !== 1 ? 's' : ''}</p>
        </div>
        <div class="player-list">
    `;

    results.forEach(player => {
        const eligiblePos = player.eligiblePositions && player.eligiblePositions.length > 0
            ? player.eligiblePositions.join(', ')
            : player.position;

        // Format biographical data
        const bioInfo = [];
        if (player.height) bioInfo.push(`Height: ${player.height}`);
        if (player.weight) bioInfo.push(`Weight: ${player.weight} lbs`);
        if (player.college) bioInfo.push(`College: ${player.college}`);
        if (player.birthdate) bioInfo.push(`Born: ${player.birthdate}`);

        const bioText = bioInfo.length > 0 ? bioInfo.join(' • ') : 'Biographical information not available';

        html += `
            <div class="player-list-item clickable-player-card"
                 data-player-key="${player.playerKey || ''}"
                 data-player-name="${player.playerName}"
                 data-player-position="${player.position}"
                 data-player-team="${player.teamName}"
                 data-player-opponent="${player.opponent || 'N/A'}"
                 data-player-points="${player.points || 0}"
                 data-player-projected="${player.projected || 0}"
                 data-player-headshot="${player.headshotUrl || ''}"
                 data-player-injury="${player.injuryStatus || ''}"
                 data-player-eligible="${eligiblePos}">

                <div class="player-list-left">
                    ${player.headshotUrl ? `<img src="${player.headshotUrl}" alt="${player.playerName}" class="player-list-headshot" onerror="this.style.display='none'">` : '<div class="player-list-headshot-placeholder">👤</div>'}
                </div>

                <div class="player-list-main">
                    <div class="player-list-header">
                        <div class="player-list-name-section">
                            <h3 class="player-list-name">
                                ${player.playerName}
                                ${player.injuryStatus ? `<span class="injury-badge injury-${player.injuryStatus.toLowerCase()}">${player.injuryStatus}</span>` : ''}
                            </h3>
                            <div class="player-list-position-info">
                                <span class="position-badge">${player.position}</span>
                                ${player.nflTeam ? `<span class="nfl-team">${player.nflTeam}</span>` : `<span class="nfl-team">${player.opponent || 'N/A'}</span>`}
                                ${player.uniformNumber ? `<span class="uniform-number">#${player.uniformNumber}</span>` : ''}
                            </div>
                        </div>
                    </div>

                    <div class="player-list-bio">
                        <p class="bio-text">${bioText}</p>
                    </div>

                    <div class="player-list-stats-grid">
                        <div class="stat-box">
                            <div class="stat-box-label">Fantasy Team</div>
                            <div class="stat-box-value clickable-team" data-team-key="${player.teamKey}" data-team-name="${player.teamName}">
                                ${player.teamName}
                            </div>
                        </div>
                        <div class="stat-box">
                            <div class="stat-box-label">Recent Points</div>
                            <div class="stat-box-value highlight">${player.points ? player.points.toFixed(1) : '0.0'}</div>
                        </div>
                        <div class="stat-box">
                            <div class="stat-box-label">Projected Points</div>
                            <div class="stat-box-value">${player.projected ? player.projected.toFixed(1) : 'N/A'}</div>
                        </div>
                        <div class="stat-box">
                            <div class="stat-box-label">Opponent</div>
                            <div class="stat-box-value">${player.opponent || 'N/A'}</div>
                        </div>
                        <div class="stat-box">
                            <div class="stat-box-label">Eligible Positions</div>
                            <div class="stat-box-value">${eligiblePos}</div>
                        </div>
                    </div>
                </div>

                <div class="player-list-action">
                    <button class="view-details-btn">View Details</button>
                </div>
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;

    // Add clickable team listeners
    addClickableTeamListeners();

    // Add clickable player card listeners
    addClickablePlayerCardListeners();
}

function displayPlayerSearchEmpty() {
    const container = document.getElementById('player-search-results');
    container.innerHTML = `
        <div class="search-empty-state">
            <div class="search-icon">🔍</div>
            <h3>Find Any Player</h3>
            <p>Search for a player to see which team they're on and their recent stats</p>
        </div>
    `;
}

function displayAllPlayers() {
    if (!allTeamRosters) {
        const container = document.getElementById('player-search-results');
        container.innerHTML = `
            <div class="loading">
                <div class="spinner"></div>
                <p>Loading all players...</p>
            </div>
        `;
        return;
    }

    // Collect all players from all teams
    const allPlayers = [];

    allTeamRosters.forEach(({ teamName, teamKey, rosterData }) => {
        const teamData = rosterData.team_roster?.fantasy_content?.team || [];
        const roster = teamData[1]?.roster?.['0']?.players || {};
        const players = parseRoster(roster);

        players.forEach(player => {
            allPlayers.push({
                playerName: player.name,
                position: player.position,
                teamName: teamName,
                teamKey: teamKey,
                points: player.points,
                projected: player.projected,
                opponent: player.opponent,
                headshotUrl: player.headshotUrl,
                injuryStatus: player.injuryStatus,
                playerKey: player.playerKey,
                eligiblePositions: player.eligiblePositions,
                nflTeam: player.nflTeam,
                uniformNumber: player.uniformNumber,
                college: player.college,
                birthdate: player.birthdate,
                height: player.height,
                weight: player.weight
            });
        });
    });

    // Sort players by points descending
    allPlayers.sort((a, b) => b.points - a.points);

    displayPlayerSearchResults(allPlayers);
}

function loadAwards(week = null) {
    const container = document.getElementById('awards-container');
    container.innerHTML = '<div class="loading"><div class="spinner"></div><p>Loading awards...</p></div>';

    // If no week specified, get current week first
    if (!week) {
        fetch(`${API_BASE_URL}/api/league/info`, {
            credentials: 'include'
        })
            .then(res => res.json())
            .then(leagueData => {
                const currentWeek = leagueData.fantasy_content?.league?.[0]?.current_week || '1';
                return loadAwards(currentWeek);
            })
            .catch(err => {
                console.error('Error getting current week:', err);
                container.innerHTML = '<div class="error-message">Failed to load week information</div>';
            });
        return;
    }

    // Populate week selector
    const weekSelector = document.getElementById('awards-week-selector');
    if (weekSelector && weekSelector.options.length === 0) {
        for (let i = 1; i <= 18; i++) {
            const option = document.createElement('option');
            option.value = i;
            option.textContent = `Week ${i}`;
            if (i == week) option.selected = true;
            weekSelector.appendChild(option);
        }

        // Add change listener
        weekSelector.addEventListener('change', function() {
            loadAwards(this.value);
        });
    } else if (weekSelector) {
        weekSelector.value = week;
    }

    fetch(`${API_BASE_URL}/api/weekly-awards?week=${week}`, {
        credentials: 'include'
    })
        .then(res => res.json())
        .then(data => {
            if (data.error) {
                container.innerHTML = '<div class="error-message">No awards data available for this week yet. Check back after games have been played!</div>';
            } else {
                renderWeeklyAwards(data);
                updateLastUpdated();
            }
        })
        .catch(err => {
            console.error('Error loading awards:', err);
            container.innerHTML = '<div class="error-message">Failed to load awards data</div>';
        });
}

function loadNFLScores(week = null) {
    const container = document.getElementById('nfl-scores-container');
    container.innerHTML = '<div class="loading"><div class="spinner"></div><p>Loading NFL scores...</p></div>';

    const url = week ? `${API_BASE_URL}/api/nfl/scores?week=${week}` : `${API_BASE_URL}/api/nfl/scores`;

    fetch(url, {
        credentials: 'include'
    })
        .then(res => res.json())
        .then(data => {
            if (data.error) {
                container.innerHTML = '<div class="error-message">Failed to load NFL scores</div>';
            } else {
                renderNFLScores(data, week);
                updateLastUpdated();
            }
        })
        .catch(err => {
            console.error('Error loading NFL scores:', err);
            container.innerHTML = '<div class="error-message">Failed to load NFL scores</div>';
        });
}

function renderWeeklyAwards(data) {
    const container = document.getElementById('awards-container');

    // Check if we have valid award data
    if (!data || !data.awards || data.awards.length === 0) {
        container.innerHTML = '<div class="empty-state"><h3>No award data yet</h3><p>Awards will be calculated once games have been played!</p></div>';
        return;
    }

    let html = `<div class="weekly-awards-header"><h3>Week ${data.week} Awards</h3></div><div class="awards-grid">`;

    data.awards.forEach(award => {
        html += `
            <div class="award-card weekly-award">
                <div class="award-emoji">${award.emoji}</div>
                <div class="award-title">${award.title}</div>
                <div class="award-winner">${award.winner}</div>
                <div class="award-description">${award.description}</div>
                <div class="award-stat">${award.stat}</div>
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;
}

function renderNFLScores(data, week = null) {
    const container = document.getElementById('nfl-scores-container');

    const events = data.events || [];
    const weekInfo = data.week || {};

    if (events.length === 0) {
        const weekText = week ? `week ${week}` : 'this period';
        container.innerHTML = `<div class="empty-state"><h3>No NFL games for ${weekText}</h3><p>Check back during game day!</p></div>`;
        return;
    }

    let html = '';

    // Add week header if available
    if (weekInfo.number) {
        html += `<div class="nfl-week-header"><h3>Week ${weekInfo.number}</h3></div>`;
    }

    html += '<div class="nfl-scores-grid">';

    events.forEach(event => {
        const competition = event.competitions?.[0] || {};
        const competitors = competition.competitors || [];

        if (competitors.length < 2) return;

        const homeTeam = competitors.find(c => c.homeAway === 'home') || competitors[0];
        const awayTeam = competitors.find(c => c.homeAway === 'away') || competitors[1];

        const homeScore = homeTeam.score || '0';
        const awayScore = awayTeam.score || '0';
        const homeTeamName = homeTeam.team?.displayName || 'Home';
        const awayTeamName = awayTeam.team?.displayName || 'Away';
        const homeTeamLogo = homeTeam.team?.logo || '';
        const awayTeamLogo = awayTeam.team?.logo || '';

        const status = event.status?.type?.detail || 'Scheduled';
        const isLive = event.status?.type?.state === 'in';
        const isFinal = event.status?.type?.completed;

        html += `
            <div class="nfl-game-card ${isLive ? 'live' : ''} ${isFinal ? 'final' : ''}">
                <div class="nfl-game-status">${status}</div>
                <div class="nfl-game-teams">
                    <div class="nfl-team ${parseInt(awayScore) > parseInt(homeScore) && isFinal ? 'winner' : ''}">
                        <img src="${awayTeamLogo}" alt="${awayTeamName}" class="nfl-team-logo" onerror="this.style.display='none'">
                        <span class="nfl-team-name">${awayTeamName}</span>
                        <span class="nfl-team-score">${awayScore}</span>
                    </div>
                    <div class="nfl-team ${parseInt(homeScore) > parseInt(awayScore) && isFinal ? 'winner' : ''}">
                        <img src="${homeTeamLogo}" alt="${homeTeamName}" class="nfl-team-logo" onerror="this.style.display='none'">
                        <span class="nfl-team-name">${homeTeamName}</span>
                        <span class="nfl-team-score">${homeScore}</span>
                    </div>
                </div>
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;
}

function updateLastUpdated() {
    const now = new Date();
    document.getElementById('last-updated').textContent = now.toLocaleString();
}

// Matchup Modal Functions
function openMatchupModal(team1Key, team2Key, team1Name, team2Name, team1Score, team2Score, team1Projected, team2Projected, week) {
    const modal = document.getElementById('matchup-modal');
    const modalBody = document.getElementById('matchup-modal-body');

    // Show modal
    modal.style.display = 'block';

    // Show loading state
    modalBody.innerHTML = '<div class="loading"><div class="spinner"></div><p>Loading matchup details...</p></div>';

    // Fetch matchup details
    let url = `${API_BASE_URL}/api/matchup/${team1Key}/${team2Key}`;
    if (week) {
        url += `?week=${week}`;
    }

    fetch(url, {
        credentials: 'include'
    })
        .then(res => res.json())
        .then(data => {
            if (data.error) {
                modalBody.innerHTML = `<div class="error-message">Failed to load matchup details: ${data.error}</div>`;
            } else {
                renderMatchupDetails(data, team1Name, team2Name, team1Score, team2Score, team1Projected, team2Projected, week);
            }
        })
        .catch(err => {
            console.error('Error loading matchup details:', err);
            modalBody.innerHTML = '<div class="error-message">Failed to load matchup details. Please try again.</div>';
        });
}

function renderMatchupDetails(data, team1Name, team2Name, team1Score, team2Score, team1Projected, team2Projected, week) {
    const modalBody = document.getElementById('matchup-modal-body');

    try {
        // Log the full response structure
        console.log('Full matchup data:', data);
        console.log('Team 1 roster data:', data.team1_roster);
        console.log('Team 2 roster data:', data.team2_roster);

        // Parse team 1 roster
        const team1Roster = data.team1_roster?.fantasy_content?.team?.[1]?.roster?.['0']?.players || {};
        console.log('Parsed team 1 roster:', team1Roster);
        const team1Players = parseRoster(team1Roster);

        // Parse team 2 roster
        const team2Roster = data.team2_roster?.fantasy_content?.team?.[1]?.roster?.['0']?.players || {};
        console.log('Parsed team 2 roster:', team2Roster);
        const team2Players = parseRoster(team2Roster);

        const html = `
            <div class="matchup-detail">
                <h2 class="matchup-detail-title">Matchup Details</h2>

                <div class="matchup-detail-header">
                    <div class="team-header">
                        <h3>${team1Name}</h3>
                        <div class="team-totals">
                            <div>Total Score: <strong>${team1Score.toFixed(2)}</strong></div>
                        </div>
                    </div>
                    <div class="vs-divider">VS</div>
                    <div class="team-header">
                        <h3>${team2Name}</h3>
                        <div class="team-totals">
                            <div>Total Score: <strong>${team2Score.toFixed(2)}</strong></div>
                        </div>
                    </div>
                </div>

                <div class="rosters-container">
                    <div class="roster-column">
                        <div class="player-search-container">
                            <input type="text" class="player-search-input matchup-search" data-roster="team1" placeholder="Search ${team1Name} players..." />
                        </div>
                        <h4>${team1Name} Roster</h4>
                        ${renderRosterTable(team1Players, week)}
                    </div>
                    <div class="roster-column">
                        <div class="player-search-container">
                            <input type="text" class="player-search-input matchup-search" data-roster="team2" placeholder="Search ${team2Name} players..." />
                        </div>
                        <h4>${team2Name} Roster</h4>
                        ${renderRosterTable(team2Players, week)}
                    </div>
                </div>
            </div>
        `;

        modalBody.innerHTML = html;

        // Add event listeners for clickable points after rendering
        addClickablePointsListeners();
        addPlayerSearchListener();
    } catch (err) {
        console.error('Error rendering matchup details:', err);
        modalBody.innerHTML = '<div class="error-message">Error displaying matchup details</div>';
    }
}

function parseRoster(playersObj) {
    const playerCount = playersObj.count || 0;
    const players = [];

    for (let i = 0; i < playerCount; i++) {
        const playerData = playersObj[i]?.player;
        if (!playerData) {
            console.log(`No player data for index ${i}`);
            continue;
        }

        // Log the first player's full structure
        if (i === 0) {
            console.log('First player full structure:', JSON.stringify(playerData, null, 2));
        }

        // playerData is an array where [0] is player info, [1] is selected_position
        // [2] can be either stats (current/future weeks) or is_editable (past weeks)
        // If [2] is is_editable, then [3] contains the stats
        const playerInfoArray = playerData[0] || [];
        const selectedPositionObj = playerData[1] || {};

        // Determine which index has the stats based on structure
        let playerStatsObj = playerData[2] || {};

        // If [2] is just is_editable (past weeks), stats are at [3]
        if (playerStatsObj.is_editable !== undefined && !playerStatsObj.player_points) {
            playerStatsObj = playerData[3] || {};
        }

        // Extract basic info
        let name = 'Unknown';
        let position = 'N/A';
        let selectedPosition = 'BN';
        let opponent = 'N/A';
        let points = 0;
        let projected = 0;

        // Parse player info array
        let eligiblePositions = [];
        let headshotUrl = '';
        let injuryStatus = '';
        let nflTeam = '';
        let uniformNumber = '';
        let college = '';
        let birthdate = '';
        let height = '';
        let weight = '';

        for (let item of playerInfoArray) {
            if (item.name && item.name.full) {
                name = item.name.full;
            }
            if (item.display_position) {
                position = item.display_position;
            }
            if (item.editorial_team_abbr) {
                opponent = item.editorial_team_abbr;
            }
            if (item.editorial_team_full_name) {
                nflTeam = item.editorial_team_full_name;
            }
            if (item.uniform_number) {
                uniformNumber = item.uniform_number;
            }
            if (item.eligible_positions && Array.isArray(item.eligible_positions)) {
                eligiblePositions = item.eligible_positions.map(p => p.position);
            }
            // Get player headshot URL
            if (item.headshot && item.headshot.url) {
                headshotUrl = item.headshot.url;
            } else if (item.image_url) {
                headshotUrl = item.image_url;
            }
            // Get injury status (Q, D, O, IR, etc.)
            if (item.status) {
                injuryStatus = item.status;
            }
            // Additional player info
            if (item.editorial_player_key) {
                // Could use this for more detailed lookups
            }
            if (item.bye_weeks && item.bye_weeks.week) {
                // Bye week info available
            }
            // Yahoo API provides limited biographical data in roster calls
            // College, height, weight, birthdate may be in item directly
            if (item.college) {
                college = item.college;
            }
            if (item.birthdate) {
                birthdate = item.birthdate;
            }
            if (item.height) {
                height = item.height;
            }
            if (item.weight) {
                weight = item.weight;
            }
        }

        // Get selected position (lineup slot) - this is the POS column
        // selected_position is an ARRAY where [1] contains {position: "QB"}
        if (selectedPositionObj.selected_position && Array.isArray(selectedPositionObj.selected_position)) {
            const posObj = selectedPositionObj.selected_position.find(item => item.position);
            if (posObj && posObj.position) {
                selectedPosition = posObj.position;
            }
        }

        // Get points from player_points.total
        if (playerStatsObj && playerStatsObj.player_points && playerStatsObj.player_points.total) {
            points = parseFloat(playerStatsObj.player_points.total);
        }

        // Get projected points from player_projected_points.total
        if (playerStatsObj && playerStatsObj.player_projected_points && playerStatsObj.player_projected_points.total) {
            projected = parseFloat(playerStatsObj.player_projected_points.total);
        }

        // Get player key
        let playerKey = '';
        for (let item of playerInfoArray) {
            if (item.player_key) {
                playerKey = item.player_key;
                break;
            }
        }

        if (i === 0) {
            console.log(`First player parsed: ${name}, Pos: ${selectedPosition}, Points: ${points}, Proj: ${projected}, Team: ${opponent}, Key: ${playerKey}, Eligible: ${eligiblePositions.join(',')}`);
        }

        players.push({
            name,
            position,
            selectedPosition,
            points,
            projected,
            opponent,
            playerKey,
            eligiblePositions,
            headshotUrl,
            injuryStatus,
            nflTeam,
            uniformNumber,
            college,
            birthdate,
            height,
            weight
        });
    }

    return players;
}

function renderRosterTable(players, week) {
    if (players.length === 0) {
        return '<p>No roster data available</p>';
    }

    let html = `
        <table class="roster-table">
            <thead>
                <tr>
                    <th>Pos</th>
                    <th>Player</th>
                    <th>Team</th>
                    <th>Points</th>
                </tr>
            </thead>
            <tbody>
    `;

    players.forEach(player => {
        const isBench = player.selectedPosition === 'BN';
        const playerKey = player.playerKey || '';

        html += `
            <tr class="${isBench ? 'bench-player' : ''}">
                <td><span class="position-badge">${player.selectedPosition}</span></td>
                <td class="player-name-cell">
                    ${player.headshotUrl ? `<img src="${player.headshotUrl}" alt="${player.name}" class="player-headshot" onerror="this.style.display='none'">` : ''}
                    <div class="player-info">
                        <div class="player-name">
                            ${player.name}
                            ${player.injuryStatus ? `<span class="injury-badge injury-${player.injuryStatus.toLowerCase()}">${player.injuryStatus}</span>` : ''}
                        </div>
                        <div class="player-position">${player.position}</div>
                    </div>
                </td>
                <td>${player.opponent}</td>
                <td>
                    ${playerKey ? `<span class="clickable-points" data-player-key="${playerKey}" data-player-name="${player.name}" data-week="${week || ''}">` : ''}
                    <strong>${player.points.toFixed(1)}</strong>
                    ${playerKey ? '</span>' : ''}
                </td>
            </tr>
        `;
    });

    html += `
            </tbody>
        </table>
    `;

    return html;
}

function closeMatchupModal() {
    const modal = document.getElementById('matchup-modal');
    modal.style.display = 'none';
}

// Team Detail Modal Functions
function openTeamModal(teamKey, teamName, week) {
    const modal = document.getElementById('team-modal');
    const modalBody = document.getElementById('team-modal-body');

    // Show modal
    modal.style.display = 'block';

    // Show loading state
    modalBody.innerHTML = '<div class="loading"><div class="spinner"></div><p>Loading team roster...</p></div>';

    // Fetch team roster details
    let url = `${API_BASE_URL}/api/team/${teamKey}`;
    if (week) {
        url += `?week=${week}`;
    }

    fetch(url, {
        credentials: 'include'
    })
        .then(res => res.json())
        .then(data => {
            if (data.error) {
                modalBody.innerHTML = `<div class="error-message">Failed to load team roster: ${data.error}</div>`;
            } else {
                renderTeamDetails(data, teamName, teamKey, week);
            }
        })
        .catch(err => {
            console.error('Error loading team roster:', err);
            modalBody.innerHTML = '<div class="error-message">Failed to load team roster. Please try again.</div>';
        });
}

function calculateBestBallScore(players) {
    // Group players by position
    const byPosition = {
        QB: [], RB: [], WR: [], TE: [], K: [], DEF: []
    };

    players.forEach(player => {
        const pos = player.position;
        if (byPosition[pos]) {
            byPosition[pos].push(player);
        }
    });

    // Sort each position by points (highest first)
    Object.keys(byPosition).forEach(pos => {
        byPosition[pos].sort((a, b) => b.points - a.points);
    });

    let bestLineup = [];
    let remainingPlayers = [...players];

    // Fill required positions (typical fantasy lineup)
    // 1 QB
    if (byPosition.QB.length > 0) {
        bestLineup.push(byPosition.QB[0]);
        remainingPlayers = remainingPlayers.filter(p => p !== byPosition.QB[0]);
    }

    // 2 RB
    for (let i = 0; i < Math.min(2, byPosition.RB.length); i++) {
        bestLineup.push(byPosition.RB[i]);
        remainingPlayers = remainingPlayers.filter(p => p !== byPosition.RB[i]);
    }

    // 2 WR
    for (let i = 0; i < Math.min(2, byPosition.WR.length); i++) {
        bestLineup.push(byPosition.WR[i]);
        remainingPlayers = remainingPlayers.filter(p => p !== byPosition.WR[i]);
    }

    // 1 TE
    if (byPosition.TE.length > 0) {
        bestLineup.push(byPosition.TE[0]);
        remainingPlayers = remainingPlayers.filter(p => p !== byPosition.TE[0]);
    }

    // 1 FLEX (best remaining RB/WR/TE)
    const flexCandidates = remainingPlayers
        .filter(p => ['RB', 'WR', 'TE'].includes(p.position))
        .sort((a, b) => b.points - a.points);
    if (flexCandidates.length > 0) {
        bestLineup.push(flexCandidates[0]);
        remainingPlayers = remainingPlayers.filter(p => p !== flexCandidates[0]);
    }

    // 1 K
    if (byPosition.K.length > 0) {
        bestLineup.push(byPosition.K[0]);
        remainingPlayers = remainingPlayers.filter(p => p !== byPosition.K[0]);
    }

    // 1 DEF
    if (byPosition.DEF.length > 0) {
        bestLineup.push(byPosition.DEF[0]);
        remainingPlayers = remainingPlayers.filter(p => p !== byPosition.DEF[0]);
    }

    // Calculate total best ball score
    const bestScore = bestLineup.reduce((sum, player) => sum + player.points, 0);
    return bestScore;
}

function renderTeamDetails(data, teamName, teamKey, week) {
    const modalBody = document.getElementById('team-modal-body');

    try {
        console.log('Full team roster data:', data);

        // Parse team roster
        const teamData = data.team_roster?.fantasy_content?.team || [];
        const rosterData = teamData[1]?.roster?.['0']?.players || {};
        const players = parseRoster(rosterData);

        // Calculate total points
        const totalPoints = players.reduce((sum, player) => sum + player.points, 0);
        const activePoints = players.filter(p => p.selectedPosition !== 'BN').reduce((sum, player) => sum + player.points, 0);
        const bestBallScore = calculateBestBallScore(players);
        const pointsLeftOnBench = bestBallScore - activePoints;

        const html = `
            <div class="team-detail-header">
                <h2>${teamName}</h2>
                <div class="team-detail-stats">
                    <div class="team-stat">
                        <div class="team-stat-label">Active Points</div>
                        <div class="team-stat-value">${activePoints.toFixed(2)}</div>
                    </div>
                    <div class="team-stat">
                        <div class="team-stat-label">Bench Points</div>
                        <div class="team-stat-value">${(totalPoints - activePoints).toFixed(2)}</div>
                    </div>
                    <div class="team-stat">
                        <div class="team-stat-label">Best Ball Score</div>
                        <div class="team-stat-value" style="color: ${pointsLeftOnBench > 0 ? '#ff9800' : 'var(--primary-color)'};">${bestBallScore.toFixed(2)}</div>
                        ${pointsLeftOnBench > 0 ? `<div style="font-size: 12px; color: #ff9800; margin-top: 5px;">+${pointsLeftOnBench.toFixed(2)} pts left on bench</div>` : ''}
                    </div>
                </div>
                <div class="edit-notice" style="font-size: 0.9em; color: var(--text-secondary); margin-top: 10px;">
                    📝 To edit roster: <a href="https://football.fantasysports.yahoo.com/" target="_blank" style="color: var(--primary-color);">Go to Yahoo Fantasy</a>
                </div>
            </div>

            <div class="roster-column">
                <div class="player-search-container">
                    <input type="text" id="player-search-input" class="player-search-input" placeholder="Search players..." />
                </div>
                <h4>Full Roster</h4>
                ${renderRosterTableWithStats(players, week, teamKey, false)}
            </div>
        `;

        modalBody.innerHTML = html;

        // Add event listeners
        addClickablePointsListeners();
        addPlayerSearchListener();
    } catch (err) {
        console.error('Error rendering team details:', err);
        modalBody.innerHTML = '<div class="error-message">Error displaying team details</div>';
    }
}

function checkIfEditable(teamData) {
    // Check if any player has is_editable flag
    // Typically, only future weeks are editable
    try {
        const rosterData = teamData[1]?.roster?.['0']?.players || {};
        const playerCount = rosterData.count || 0;

        for (let i = 0; i < playerCount; i++) {
            const playerData = rosterData[i]?.player;
            if (playerData && playerData[2]?.is_editable === 1) {
                return true;
            }
        }
    } catch (err) {
        console.error('Error checking editability:', err);
    }
    return false;
}

function setupEditModeListeners() {
    const toggleBtn = document.getElementById('toggle-edit-mode');
    const saveBtn = document.getElementById('save-roster-changes');
    const cancelBtn = document.getElementById('cancel-edit-mode');

    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            const table = document.querySelector('.roster-table');
            table.classList.add('edit-mode');
            toggleBtn.style.display = 'none';
            saveBtn.style.display = 'inline-block';
            cancelBtn.style.display = 'inline-block';

            // Enable position selects
            document.querySelectorAll('.position-select').forEach(select => {
                select.disabled = false;
            });
        });
    }

    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            const table = document.querySelector('.roster-table');
            table.classList.remove('edit-mode');
            toggleBtn.style.display = 'inline-block';
            saveBtn.style.display = 'none';
            cancelBtn.style.display = 'none';

            // Reset positions and disable selects
            const originalPositions = window.currentRosterData.originalPositions;
            document.querySelectorAll('.position-select').forEach(select => {
                const playerKey = select.dataset.playerKey;
                const original = originalPositions.find(p => p.playerKey === playerKey);
                if (original) {
                    select.value = original.position;
                }
                select.disabled = true;
            });
        });
    }

    if (saveBtn) {
        saveBtn.addEventListener('click', saveRosterChanges);
    }
}

async function saveRosterChanges() {
    const selects = document.querySelectorAll('.position-select');
    const changes = [];
    let { teamKey, week, originalPositions } = window.currentRosterData;

    // If no week provided, get current week from league info
    if (!week || week === '' || week === null) {
        try {
            const leagueResponse = await fetch(`${API_BASE_URL}/api/league/info`, {
                credentials: 'include'
            });
            const leagueData = await leagueResponse.json();
            week = leagueData.fantasy_content?.league?.[0]?.current_week || '11';
            console.log('No week provided, using current week:', week);
        } catch (err) {
            console.error('Error getting current week:', err);
            alert('Unable to determine current week. Please try from the scoreboard tab with a specific week selected.');
            return;
        }
    }

    // Collect all changed positions
    selects.forEach(select => {
        const playerKey = select.dataset.playerKey;
        const newPosition = select.value;
        const original = originalPositions.find(p => p.playerKey === playerKey);

        if (original && original.position !== newPosition) {
            changes.push({
                player_key: playerKey,
                position: newPosition
            });
        }
    });

    if (changes.length === 0) {
        alert('No changes to save');
        return;
    }

    // Note: We don't validate duplicate positions here because Yahoo rosters
    // can have multiple slots for the same position (2 WRs, 2 RBs, etc.)
    // Yahoo's API will return an error if the lineup is invalid

    try {
        // Show loading
        const saveBtn = document.getElementById('save-roster-changes');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        console.log('Sending roster change request:', {
            teamKey,
            week,
            changes
        });

        const response = await fetch(`${API_BASE_URL}/api/team/${teamKey}/roster/change`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({
                week: week,
                changes: changes
            })
        });

        const result = await response.json();

        if (response.ok) {
            alert('Roster updated successfully! Changes synced to Yahoo Fantasy.');
            closeTeamModal();

            // Reload the page data to reflect changes
            const activeTab = document.querySelector('.tab-btn.active').dataset.tab;
            if (activeTab === 'scoreboard') {
                loadScoreboard();
            }
        } else {
            alert(`Failed to update roster: ${result.error || 'Unknown error'}`);
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save Changes';
        }
    } catch (err) {
        console.error('Error saving roster changes:', err);
        alert('Error saving roster changes. Please try again.');
        const saveBtn = document.getElementById('save-roster-changes');
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Changes';
    }
}

function closeTeamModal() {
    const modal = document.getElementById('team-modal');
    modal.style.display = 'none';
}

// Player Stats Breakdown Modal Functions
function openStatsModal(playerKey, playerName, week) {
    const modal = document.getElementById('stats-modal');
    const modalBody = document.getElementById('stats-modal-body');

    // Show modal
    modal.style.display = 'block';

    // Show loading state
    modalBody.innerHTML = '<div class="loading"><div class="spinner"></div><p>Loading player stats...</p></div>';

    // Fetch player stats details
    let url = `${API_BASE_URL}/api/player/${playerKey}/stats`;
    if (week) {
        url += `?week=${week}`;
    }

    fetch(url, {
        credentials: 'include'
    })
        .then(res => res.json())
        .then(data => {
            if (data.error) {
                modalBody.innerHTML = `<div class="error-message">Failed to load player stats: ${data.error}</div>`;
            } else {
                renderStatsBreakdown(data, playerName);
            }
        })
        .catch(err => {
            console.error('Error loading player stats:', err);
            modalBody.innerHTML = '<div class="error-message">Failed to load player stats. Please try again.</div>';
        });
}

function renderStatsBreakdown(data, playerName) {
    const modalBody = document.getElementById('stats-modal-body');

    try {
        console.log('Full player stats data:', JSON.stringify(data, null, 2));

        // Parse player stats from Yahoo API response
        const playerData = data.player_stats?.fantasy_content?.player || [];

        console.log('Player data structure:', playerData);

        const playerStatsArray = playerData[1]?.player_stats?.stats || [];

        console.log('Player stats array:', playerStatsArray);

        // Extract stats into a readable format
        const statsMap = {};
        let totalPoints = 0;

        // Yahoo returns stats as an array where each stat is an object with stat_id and value
        if (Array.isArray(playerStatsArray)) {
            for (let i = 0; i < playerStatsArray.length; i++) {
                const statObj = playerStatsArray[i];
                if (statObj && statObj.stat) {
                    const statId = statObj.stat.stat_id;
                    const value = statObj.stat.value;
                    statsMap[statId] = value;
                }
            }
        }

        console.log('Stats map:', statsMap);

        // Calculate fantasy points based on standard scoring
        // Yahoo typically uses these scoring rules (may vary by league)
        const calculatePoints = (statId, value) => {
            const numValue = parseFloat(value) || 0;

            switch(statId) {
                case '4': // Passing Yards (0.04 per yard = 1 point per 25 yards)
                    return numValue * 0.04;
                case '5': // Passing TDs
                    return numValue * 4;
                case '6': // Interceptions
                    return numValue * -1;
                case '9': // Rushing Yards (0.1 per yard)
                    return numValue * 0.1;
                case '10': // Rushing TDs
                    return numValue * 6;
                case '11': // Receptions (1 point PPR)
                    return numValue * 1;
                case '12': // Receiving Yards (0.1 per yard)
                    return numValue * 0.1;
                case '13': // Receiving TDs
                    return numValue * 6;
                case '15': // 2-Point Conversions
                    return numValue * 2;
                case '16': // Fumbles Lost
                    return numValue * -2;
                case '18': // Fumbles
                    return numValue * 0; // Only lost fumbles count
                case '19': // Field Goals 0-19 Yards
                    return numValue * 3;
                case '20': // Field Goals 20-29 Yards
                    return numValue * 3;
                case '21': // Field Goals 30-39 Yards
                    return numValue * 3;
                case '22': // Field Goals 40-49 Yards
                    return numValue * 4;
                case '23': // Field Goals 50+ Yards
                    return numValue * 5;
                case '24': // PAT Made
                    return numValue * 1;
                case '30': // Sacks (DEF)
                    return numValue * 1;
                case '32': // Interceptions (DEF)
                    return numValue * 2;
                case '33': // Fumbles Recovered
                    return numValue * 2;
                case '34': // Touchdowns (DEF)
                    return numValue * 6;
                case '35': // Safeties
                    return numValue * 2;
                case '36': // Blocked Kicks
                    return numValue * 2;
                default:
                    return 0;
            }
        };

        // Calculate total points
        for (const [statId, value] of Object.entries(statsMap)) {
            totalPoints += calculatePoints(statId, value);
        }

        // Map stat IDs to readable names (common Yahoo fantasy football stats)
        const statNames = {
            '4': 'Passing Yards',
            '5': 'Passing TDs',
            '6': 'Interceptions',
            '8': 'Rushing Attempts',
            '9': 'Rushing Yards',
            '10': 'Rushing TDs',
            '11': 'Receptions',
            '12': 'Receiving Yards',
            '13': 'Receiving TDs',
            '15': '2-Point Conversions',
            '16': 'Fumbles Lost',
            '18': 'Fumbles',
            '19': 'Field Goals 0-19 Yards',
            '20': 'Field Goals 20-29 Yards',
            '21': 'Field Goals 30-39 Yards',
            '22': 'Field Goals 40-49 Yards',
            '23': 'Field Goals 50+ Yards',
            '24': 'PAT Made',
            '29': 'Points Allowed',
            '30': 'Sacks',
            '32': 'Interceptions (DEF)',
            '33': 'Fumbles Recovered',
            '34': 'Touchdowns (DEF)',
            '35': 'Safeties',
            '36': 'Blocked Kicks'
        };

        let statsHtml = '<table class="stats-breakdown-table">';
        let hasStats = false;

        // Stats that don't generate fantasy points but should still be shown
        const informationalStats = ['8']; // Rushing attempts, etc.

        for (const [statId, value] of Object.entries(statsMap)) {
            if (value && value !== '0' && value !== 0 && statNames[statId]) {
                const points = calculatePoints(statId, value);

                // Show stats that score points OR are informational
                if (points !== 0 || informationalStats.includes(statId)) {
                    const pointsDisplay = points !== 0 ? `${points > 0 ? '+' : ''}${points.toFixed(2)} pts` : '--';
                    statsHtml += `
                        <tr>
                            <td>${value} ${statNames[statId]}</td>
                            <td>${pointsDisplay}</td>
                        </tr>
                    `;
                    hasStats = true;
                }
            }
        }

        statsHtml += '</table>';

        if (!hasStats) {
            statsHtml = '<p style="text-align: center; color: var(--text-secondary);">No stat breakdown available for this week.</p>';
        }

        const html = `
            <div class="stats-breakdown">
                <h3>${playerName}</h3>
                ${statsHtml}
                <div class="stats-total">
                    Total Fantasy Points: <strong>${totalPoints.toFixed(2)}</strong>
                </div>
            </div>
        `;

        modalBody.innerHTML = html;
    } catch (err) {
        console.error('Error rendering stats breakdown:', err);
        modalBody.innerHTML = '<div class="error-message">Error displaying player stats</div>';
    }
}

function closeStatsModal() {
    const modal = document.getElementById('stats-modal');
    modal.style.display = 'none';
}

function closePlayerDetailModal() {
    const modal = document.getElementById('player-detail-modal');
    modal.style.display = 'none';
}

function addClickablePlayerCardListeners() {
    const playerCards = document.querySelectorAll('.clickable-player-card');
    playerCards.forEach(card => {
        card.addEventListener('click', function(e) {
            // Don't open detail if clicking on team name
            if (e.target.classList.contains('clickable-team')) {
                return;
            }

            const playerData = {
                playerKey: this.dataset.playerKey,
                name: this.dataset.playerName,
                position: this.dataset.playerPosition,
                team: this.dataset.playerTeam,
                opponent: this.dataset.playerOpponent,
                points: parseFloat(this.dataset.playerPoints) || 0,
                projected: parseFloat(this.dataset.playerProjected) || 0,
                headshotUrl: this.dataset.playerHeadshot,
                injuryStatus: this.dataset.playerInjury,
                eligiblePositions: this.dataset.playerEligible
            };

            showPlayerDetailModal(playerData);
        });
    });
}

function showPlayerDetailModal(playerData) {
    const modal = document.getElementById('player-detail-modal');
    const modalBody = document.getElementById('player-detail-body');

    // Show modal
    modal.style.display = 'block';

    // Build player detail view
    const headshotHtml = playerData.headshotUrl
        ? `<img src="${playerData.headshotUrl}" alt="${playerData.name}" class="player-detail-headshot" onerror="this.style.display='none'">`
        : '<div class="player-detail-headshot-placeholder">👤</div>';

    const injuryBadge = playerData.injuryStatus
        ? `<span class="injury-badge-large injury-${playerData.injuryStatus.toLowerCase()}">${playerData.injuryStatus}</span>`
        : '';

    const html = `
        <div class="player-detail-container">
            <div class="player-detail-header">
                ${headshotHtml}
                <div class="player-detail-title">
                    <h2>${playerData.name} ${injuryBadge}</h2>
                    <p class="player-detail-subtitle">${playerData.position} - ${playerData.opponent}</p>
                </div>
            </div>

            <div class="player-detail-info">
                <div class="detail-section">
                    <h3>Fantasy Information</h3>
                    <div class="detail-grid">
                        <div class="detail-item">
                            <span class="detail-label">Fantasy Team</span>
                            <span class="detail-value">${playerData.team}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Position</span>
                            <span class="detail-value">${playerData.position}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Opponent</span>
                            <span class="detail-value">${playerData.opponent}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Eligible Positions</span>
                            <span class="detail-value">${playerData.eligiblePositions}</span>
                        </div>
                    </div>
                </div>

                <div class="detail-section">
                    <h3>Performance</h3>
                    <div class="detail-grid">
                        <div class="detail-item">
                            <span class="detail-label">Recent Points</span>
                            <span class="detail-value highlight">${playerData.points.toFixed(1)}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Projected Points</span>
                            <span class="detail-value">${playerData.projected ? playerData.projected.toFixed(1) : 'N/A'}</span>
                        </div>
                        ${playerData.points > 0 && playerData.projected > 0 ? `
                        <div class="detail-item">
                            <span class="detail-label">vs. Projection</span>
                            <span class="detail-value ${playerData.points > playerData.projected ? 'positive' : 'negative'}">
                                ${playerData.points > playerData.projected ? '+' : ''}${(playerData.points - playerData.projected).toFixed(1)}
                            </span>
                        </div>
                        ` : ''}
                    </div>
                </div>

                <div class="detail-section">
                    <h3>About</h3>
                    <p class="player-bio">
                        ${playerData.name} is currently rostered by ${playerData.team} in the Dan Wulf Fan Club League.
                        ${playerData.injuryStatus ? ` Currently listed with injury status: ${playerData.injuryStatus}.` : ''}
                        ${playerData.points > 0 ? ` In the most recent scoring period, ${playerData.name} scored ${playerData.points.toFixed(1)} fantasy points.` : ''}
                        ${playerData.projected > 0 && playerData.points > playerData.projected ? ` This exceeded projections by ${(playerData.points - playerData.projected).toFixed(1)} points, demonstrating strong performance.` : ''}
                        ${playerData.projected > 0 && playerData.points < playerData.projected ? ` This fell short of projections by ${(playerData.projected - playerData.points).toFixed(1)} points.` : ''}
                    </p>
                </div>
            </div>
        </div>
    `;

    modalBody.innerHTML = html;
}

// Helper function to render roster table with clickable points
function renderRosterTableWithStats(players, week, teamKey, isEditable = false) {
    if (players.length === 0) {
        return '<p>No roster data available</p>';
    }

    // Get all possible positions for each player
    const getEligiblePositions = (player) => {
        // Default positions based on player type
        const positions = [];

        // Add player's eligible positions from their data
        if (player.eligiblePositions && player.eligiblePositions.length > 0) {
            positions.push(...player.eligiblePositions);
        } else {
            // Fallback to primary position
            positions.push(player.position);
        }

        // Always allow bench
        if (!positions.includes('BN')) {
            positions.push('BN');
        }

        // Add flex positions if applicable
        if (['RB', 'WR', 'TE'].includes(player.position) && !positions.includes('W/R/T')) {
            positions.push('W/R/T');
        }

        return positions;
    };

    let html = `
        <table class="roster-table">
            <thead>
                <tr>
                    <th>Pos</th>
                    <th>Player</th>
                    <th>Team</th>
                    <th>Points</th>
                </tr>
            </thead>
            <tbody>
    `;

    players.forEach(player => {
        const isBench = player.selectedPosition === 'BN';
        const playerKey = player.playerKey || '';
        const eligiblePositions = getEligiblePositions(player);

        // Create position select if editable
        let positionCell = '';
        if (isEditable && playerKey) {
            positionCell = `<select class="position-select" data-player-key="${playerKey}" disabled>`;
            eligiblePositions.forEach(pos => {
                const selected = pos === player.selectedPosition ? 'selected' : '';
                positionCell += `<option value="${pos}" ${selected}>${pos}</option>`;
            });
            positionCell += '</select>';
        } else {
            positionCell = `<span class="position-badge">${player.selectedPosition}</span>`;
        }

        html += `
            <tr class="${isBench ? 'bench-player' : ''}">
                <td>${positionCell}</td>
                <td class="player-name-cell">
                    ${player.headshotUrl ? `<img src="${player.headshotUrl}" alt="${player.name}" class="player-headshot" onerror="this.style.display='none'">` : ''}
                    <div class="player-info">
                        <div class="player-name">
                            ${player.name}
                            ${player.injuryStatus ? `<span class="injury-badge injury-${player.injuryStatus.toLowerCase()}">${player.injuryStatus}</span>` : ''}
                        </div>
                        <div class="player-position">${player.position}</div>
                    </div>
                </td>
                <td>${player.opponent}</td>
                <td>
                    ${playerKey ? `<span class="clickable-points" data-player-key="${playerKey}" data-player-name="${player.name}" data-week="${week || ''}">` : ''}
                    <strong>${player.points.toFixed(1)}</strong>
                    ${playerKey ? '</span>' : ''}
                </td>
            </tr>
        `;
    });

    html += `
            </tbody>
        </table>
    `;

    return html;
}

// Event listener for dynamically generated clickable points
function addClickablePointsListeners() {
    document.querySelectorAll('.clickable-points').forEach(element => {
        element.addEventListener('click', function() {
            const playerKey = this.getAttribute('data-player-key');
            const playerName = this.getAttribute('data-player-name');
            const week = this.getAttribute('data-week');
            if (playerKey && playerName) {
                openStatsModal(playerKey, playerName, week);
            }
        });
    });
}

// Event listener for dynamically generated clickable teams
function addClickableTeamListeners() {
    document.querySelectorAll('.clickable-team').forEach(element => {
        element.addEventListener('click', function(event) {
            // Stop propagation to prevent triggering parent click events (like matchup card)
            event.stopPropagation();

            const teamKey = this.getAttribute('data-team-key');
            const teamName = this.getAttribute('data-team-name');
            const week = this.getAttribute('data-week') || null;
            if (teamKey && teamName) {
                openTeamModal(teamKey, teamName, week);
            }
        });
    });
}

function addSortableHeaderListeners() {
    const headers = document.querySelectorAll('.sortable-header');
    let currentSortKey = null;
    let currentSortDirection = 'desc'; // Default to descending (highest first)

    // Store original header text without arrows
    const headerTexts = new Map();
    headers.forEach(header => {
        const originalText = header.textContent.replace(' ↕', '').replace(' ↑', '').replace(' ↓', '').trim();
        headerTexts.set(header, originalText);
    });

    headers.forEach(header => {
        header.addEventListener('click', function() {
            const sortKey = this.getAttribute('data-sort-key');
            const tbody = document.getElementById('standings-tbody');
            const rows = Array.from(tbody.querySelectorAll('tr'));

            // Toggle sort direction if clicking same column
            if (sortKey === currentSortKey) {
                currentSortDirection = currentSortDirection === 'desc' ? 'asc' : 'desc';
            } else {
                currentSortDirection = 'desc'; // Default to descending for new column
            }
            currentSortKey = sortKey;

            // Sort rows based on data attribute
            rows.sort((a, b) => {
                let aVal, bVal;

                if (sortKey === 'wins') {
                    aVal = parseFloat(a.getAttribute('data-wins'));
                    bVal = parseFloat(b.getAttribute('data-wins'));
                } else if (sortKey === 'pointsFor') {
                    aVal = parseFloat(a.getAttribute('data-points-for'));
                    bVal = parseFloat(b.getAttribute('data-points-for'));
                } else if (sortKey === 'pointsAgainst') {
                    aVal = parseFloat(a.getAttribute('data-points-against'));
                    bVal = parseFloat(b.getAttribute('data-points-against'));
                }

                if (currentSortDirection === 'desc') {
                    return bVal - aVal;
                } else {
                    return aVal - bVal;
                }
            });

            // Update rank numbers and reinsert rows
            rows.forEach((row, index) => {
                row.querySelector('.rank').textContent = index + 1;
                tbody.appendChild(row);
            });

            // Update header indicators - reset all to neutral, then update clicked one
            headers.forEach(h => {
                h.textContent = headerTexts.get(h) + ' ↕';
            });
            this.textContent = headerTexts.get(this) + (currentSortDirection === 'desc' ? ' ↓' : ' ↑');
        });

        // Add cursor pointer style
        header.style.cursor = 'pointer';
    });
}

function addPlayerSearchListener() {
    const searchInputs = document.querySelectorAll('.player-search-input');

    searchInputs.forEach(input => {
        input.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase();

            // For matchup modal with multiple rosters
            if (this.classList.contains('matchup-search')) {
                const rosterColumn = this.closest('.roster-column');
                const table = rosterColumn.querySelector('.roster-table');
                if (table) {
                    const rows = table.querySelectorAll('tbody tr');
                    rows.forEach(row => {
                        const playerName = row.querySelector('.player-name')?.textContent.toLowerCase() || '';
                        const playerPosition = row.querySelector('.player-position')?.textContent.toLowerCase() || '';
                        if (playerName.includes(searchTerm) || playerPosition.includes(searchTerm)) {
                            row.style.display = '';
                        } else {
                            row.style.display = 'none';
                        }
                    });
                }
            } else {
                // For team modal with single roster
                const table = document.querySelector('.roster-table');
                if (table) {
                    const rows = table.querySelectorAll('tbody tr');
                    rows.forEach(row => {
                        const playerName = row.querySelector('.player-name')?.textContent.toLowerCase() || '';
                        const playerPosition = row.querySelector('.player-position')?.textContent.toLowerCase() || '';
                        if (playerName.includes(searchTerm) || playerPosition.includes(searchTerm)) {
                            row.style.display = '';
                        } else {
                            row.style.display = 'none';
                        }
                    });
                }
            }
        });
    });
}

// Close modal when clicking X or outside
document.addEventListener('DOMContentLoaded', () => {
    // Matchup modal
    const matchupModal = document.getElementById('matchup-modal');
    const matchupCloseBtn = matchupModal.querySelector('.modal-close');
    matchupCloseBtn.onclick = closeMatchupModal;

    // Team modal
    const teamModal = document.getElementById('team-modal');
    const teamCloseBtn = teamModal.querySelector('.team-modal-close');
    teamCloseBtn.onclick = closeTeamModal;

    // Stats modal
    const statsModal = document.getElementById('stats-modal');
    const statsCloseBtn = statsModal.querySelector('.stats-modal-close');
    statsCloseBtn.onclick = closeStatsModal;

    // Player Detail modal
    const playerDetailModal = document.getElementById('player-detail-modal');
    const playerDetailCloseBtn = playerDetailModal.querySelector('.player-detail-close');
    playerDetailCloseBtn.onclick = closePlayerDetailModal;

    // Close modals when clicking outside
    window.onclick = function(event) {
        if (event.target === matchupModal) {
            closeMatchupModal();
        } else if (event.target === teamModal) {
            closeTeamModal();
        } else if (event.target === statsModal) {
            closeStatsModal();
        } else if (event.target === playerDetailModal) {
            closePlayerDetailModal();
        }
    };
});

// Trash Talk Functions
function loadTrashTalk(week = null) {
    const container = document.getElementById('trash-talk-container');
    container.innerHTML = '<div class="loading"><div class="spinner"></div><p>Generating spicy roasts...</p></div>';

    const url = week ? `${API_BASE_URL}/api/trash-talk?week=${week}` : `${API_BASE_URL}/api/trash-talk`;

    fetch(url, {
        credentials: 'include'
    })
        .then(res => res.json())
        .then(data => {
            renderTrashTalk(data);
            updateLastUpdated();
        })
        .catch(err => {
            console.error('Error loading trash talk:', err);
            container.innerHTML = '<div class="error-message">Failed to generate trash talk. Please try again.</div>';
        });
}

function renderTrashTalk(data) {
    const container = document.getElementById('trash-talk-container');

    // Handle current week error
    if (data && data.error === 'current_week') {
        container.innerHTML = `
            <div class="empty-state">
                <h3>📅 Current Week</h3>
                <p>${data.message}</p>
                <p class="hint">Select a previous week from the dropdown above to view the newsletter.</p>
            </div>
        `;
        return;
    }

    // Handle incomplete week error
    if (data && data.error === 'week_incomplete') {
        container.innerHTML = `
            <div class="empty-state">
                <h3>📅 Week Not Complete</h3>
                <p>${data.message}</p>
                <p class="week-info">This week will be complete after: <strong>${data.week_end}</strong></p>
                <p class="hint">Check back after Monday Night Football!</p>
            </div>
        `;
        return;
    }

    if (!data || !data.articles || data.articles.length === 0) {
        container.innerHTML = '<div class="empty-state"><h3>No newsletter available</h3><p>No data for this week yet!</p></div>';
        return;
    }

    // Create newspaper layout
    let html = `
        <div class="newspaper">
            <div class="newspaper-header">
                <div class="newspaper-masthead">
                    <h1 class="newspaper-title">${data.title || 'THE DAN WULF FAN CLUB CHRONICLE'}</h1>
                    <p class="newspaper-subtitle">${data.subtitle || ''}</p>
                    <p class="newspaper-tagline">${data.masthead || 'All the News That\'s Fit to Fantasy'}</p>
                    <p class="newspaper-date">${data.date || ''}</p>
                </div>
            </div>

            <div class="newspaper-nav">
                <span class="newspaper-nav-item">Latest</span>
                <span class="newspaper-nav-item">Matchups</span>
                <span class="newspaper-nav-item">Performance</span>
                <span class="newspaper-nav-item">League</span>
                <span class="newspaper-nav-item">Analysis</span>
            </div>

            <div class="newspaper-content">
    `;

    // Group articles by section
    const sections = {};
    data.articles.forEach(article => {
        const section = article.section || 'NEWS';
        if (!sections[section]) {
            sections[section] = [];
        }
        sections[section].push(article);
    });

    // Render all sections in single column
    const sectionKeys = Object.keys(sections);

    sectionKeys.forEach((sectionName, idx) => {
        html += `<div class="newspaper-section">
                    <div class="section-banner">${sectionName}</div>`;

        sections[sectionName].forEach((article, articleIdx) => {
            const isFirst = idx === 0 && articleIdx === 0;
            html += `
                <article class="newspaper-article">
                    ${article.label ? `<div class="article-label">${article.label}</div>` : ''}
                    <h2 class="article-headline ${isFirst ? 'article-headline-large' : ''}">${article.headline}</h2>
                    ${article.subheadline ? `<h3 class="article-subheadline">${article.subheadline}</h3>` : ''}
                    ${article.byline ? `<p class="article-byline">${article.byline}</p>` : ''}

                    <div class="article-content">
                        ${article.body.split('\n\n').map(para => `<p class="article-paragraph">${para}</p>`).join('')}
                    </div>
                </article>
            `;
        });

        html += '</div>';
    });

    html += `
            </div>
        </div>
    `;

    container.innerHTML = html;
}

// Score Timeline Functions
function loadScoreTimeline(week = null) {
    const container = document.getElementById('timeline-container');
    container.innerHTML = '<div class="loading"><div class="spinner"></div><p>Loading score timeline...</p></div>';

    const url = week ? `${API_BASE_URL}/api/league/scoreboard?week=${week}` : `${API_BASE_URL}/api/league/scoreboard`;

    fetch(url, {
        credentials: 'include'
    })
        .then(res => res.json())
        .then(data => {
            renderScoreTimeline(data);
            updateLastUpdated();
        })
        .catch(err => {
            console.error('Error loading timeline:', err);
            container.innerHTML = '<div class="error-message">Failed to load timeline. Please try again.</div>';
        });
}

function renderScoreTimeline(data) {
    const container = document.getElementById('timeline-container');

    try {
        const scoreboard = data.fantasy_content?.league?.[1]?.scoreboard;

        if (!scoreboard) {
            container.innerHTML = '<div class="empty-state"><h3>No timeline data</h3><p>Check back during the season!</p></div>';
            return;
        }

        const matchupCount = scoreboard['0']?.matchups?.count || 0;

        if (matchupCount === 0) {
            container.innerHTML = '<div class="empty-state"><h3>No matchups this week</h3></div>';
            return;
        }

        let html = '<div class="timeline-grid">';

        // Iterate through matchups
        for (let i = 0; i < matchupCount; i++) {
            const matchupWrapper = scoreboard['0']?.matchups?.[i];
            const matchup = matchupWrapper?.matchup;

            if (!matchup) continue;

            // Get teams
            const teamsObj = matchup['0']?.teams;
            const teamCount = teamsObj?.count || 0;

            if (teamCount < 2) continue;

            // Extract team data
            const team1Data = teamsObj['0']?.team;
            const team1Info = team1Data?.[0]?.find(item => item.name) || {};
            const team1Name = team1Info.name || 'Team 1';
            const team1Score = parseFloat(team1Data?.[1]?.team_points?.total || 0);
            const team1Projected = parseFloat(team1Data?.[1]?.team_projected_points?.total || 0);

            const team2Data = teamsObj['1']?.team;
            const team2Info = team2Data?.[0]?.find(item => item.name) || {};
            const team2Name = team2Info.name || 'Team 2';
            const team2Score = parseFloat(team2Data?.[1]?.team_points?.total || 0);
            const team2Projected = parseFloat(team2Data?.[1]?.team_projected_points?.total || 0);

            // Calculate percentages for visual bars
            const totalPoints = team1Score + team2Score;
            const team1Percent = totalPoints > 0 ? (team1Score / totalPoints * 100) : 50;
            const team2Percent = totalPoints > 0 ? (team2Score / totalPoints * 100) : 50;

            // Determine leader
            const team1Leading = team1Score > team2Score;
            const team2Leading = team2Score > team1Score;

            html += `
                <div class="timeline-matchup">
                    <div class="timeline-teams">
                        <div class="timeline-team ${team1Leading ? 'leading' : ''}">
                            <div class="team-name">${team1Name}</div>
                            <div class="team-score">${team1Score.toFixed(2)}</div>
                            <div class="team-projected">Proj: ${team1Projected.toFixed(1)}</div>
                        </div>
                        <div class="vs-divider">VS</div>
                        <div class="timeline-team ${team2Leading ? 'leading' : ''}">
                            <div class="team-name">${team2Name}</div>
                            <div class="team-score">${team2Score.toFixed(2)}</div>
                            <div class="team-projected">Proj: ${team2Projected.toFixed(1)}</div>
                        </div>
                    </div>
                    <div class="score-bar">
                        <div class="score-bar-team1" style="width: ${team1Percent}%">
                            <span>${team1Percent.toFixed(0)}%</span>
                        </div>
                        <div class="score-bar-team2" style="width: ${team2Percent}%">
                            <span>${team2Percent.toFixed(0)}%</span>
                        </div>
                    </div>
                    <div class="score-difference">
                        ${team1Leading ? `${team1Name} leading by ${(team1Score - team2Score).toFixed(2)}` :
                          team2Leading ? `${team2Name} leading by ${(team2Score - team1Score).toFixed(2)}` :
                          'Tied'}
                    </div>
                </div>
            `;
        }

        html += '</div>';
        container.innerHTML = html;

    } catch (err) {
        console.error('Error rendering timeline:', err);
        container.innerHTML = '<div class="error-message">Error displaying timeline</div>';
    }
}

// Auto-refresh data every 30 minutes
setInterval(() => {
    if (isAuthenticated) {
        const activeTab = document.querySelector('.tab-btn.active').dataset.tab;
        switch(activeTab) {
            case 'standings':
                loadStandings();
                break;
            case 'scoreboard':
                loadScoreboard();
                break;
            case 'nfl-scores':
                loadNFLScores();
                break;
            case 'awards':
                loadAwards();
                break;
        }
    }
}, 30 * 60 * 1000); // 30 minutes
