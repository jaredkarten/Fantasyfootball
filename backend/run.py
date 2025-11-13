"""
Startup script for the Yahoo Fantasy Football backend server
"""
import os
import sys
from pathlib import Path

def check_env_file():
    """Check if .env file exists"""
    env_path = Path('.env')
    if not env_path.exists():
        print("ERROR: .env file not found!")
        print("\nPlease follow these steps:")
        print("1. Copy .env.example to .env")
        print("   cp .env.example .env")
        print("2. Edit .env and fill in your Yahoo API credentials")
        print("3. Run this script again")
        sys.exit(1)

def check_credentials():
    """Check if credentials are configured"""
    from dotenv import load_dotenv
    load_dotenv()

    required_vars = [
        'YAHOO_CLIENT_ID',
        'YAHOO_CLIENT_SECRET',
        'LEAGUE_ID'
    ]

    missing = []
    for var in required_vars:
        value = os.getenv(var)
        if not value or value.startswith('your_'):
            missing.append(var)

    if missing:
        print("ERROR: Missing or invalid environment variables:")
        for var in missing:
            print(f"   - {var}")
        print("\nPlease edit your .env file and add these values")
        sys.exit(1)

def create_data_directory():
    """Ensure data directory exists"""
    data_dir = Path('../data')
    data_dir.mkdir(exist_ok=True)
    print(f"Data directory ready: {data_dir.absolute()}")

def main():
    print("Yahoo Fantasy Football Dashboard - Starting...")
    print("-" * 50)

    # Check environment setup
    print("\n1. Checking environment configuration...")
    check_env_file()
    check_credentials()
    print("Environment configured correctly")

    # Create data directory
    print("\n2. Setting up data storage...")
    create_data_directory()

    # Start the Flask app
    print("\n3. Starting Flask server with HTTPS...")
    print("-" * 50)
    print("\nServer starting on https://localhost:5000")
    print("Open http://localhost:8000 in your browser after starting the frontend")
    print("\nYou may see a browser warning about the certificate - this is normal for local development")
    print("   Click 'Advanced' and 'Proceed to localhost' to continue")
    print("\nPress CTRL+C to stop the server\n")
    print("-" * 50)

    from app import app
    app.run(debug=True, port=5000, host='0.0.0.0', ssl_context='adhoc')

if __name__ == '__main__':
    main()
