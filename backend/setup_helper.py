"""
Setup helper script for Yahoo Fantasy Football Dashboard
Run this to verify your setup and generate required values
"""

import secrets
import os
from pathlib import Path

def generate_secret_key():
    """Generate a secure random secret key"""
    return secrets.token_hex(32)

def check_env_file():
    """Check if .env file exists"""
    env_path = Path('.env')
    return env_path.exists()

def create_env_from_template():
    """Create .env from .env.example"""
    example_path = Path('.env.example')
    env_path = Path('.env')

    if not example_path.exists():
        print("❌ Error: .env.example file not found!")
        return False

    if env_path.exists():
        response = input("⚠️  .env file already exists. Overwrite? (y/N): ")
        if response.lower() != 'y':
            print("Keeping existing .env file")
            return False

    # Copy example file
    with open(example_path, 'r') as f:
        content = f.read()

    with open(env_path, 'w') as f:
        f.write(content)

    print("✅ Created .env file from template")
    return True

def main():
    print("=" * 60)
    print("Yahoo Fantasy Football Dashboard - Setup Helper")
    print("=" * 60)
    print()

    # Step 1: Check for .env file
    print("Step 1: Checking for .env file...")
    env_exists = check_env_file()

    if not env_exists:
        print("❌ .env file not found")
        print("\nI'll create it for you now...")
        create_env_from_template()
        env_exists = True
        print()
    else:
        print("✅ .env file already exists")
        print()

    # Step 2: Generate secret key
    print("Step 2: Generate Flask Secret Key")
    print("-" * 60)
    secret_key = generate_secret_key()
    print()
    print("YOUR SECRET KEY (save this!):")
    print("=" * 60)
    print(secret_key)
    print("=" * 60)
    print()

    # Save secret key to a file for easy reference
    try:
        with open('SECRET_KEY.txt', 'w') as f:
            f.write(f"Your Flask Secret Key:\n\n{secret_key}\n\n")
            f.write("Copy this value into your .env file as:\n")
            f.write(f"FLASK_SECRET_KEY={secret_key}\n")
        print("✅ Secret key saved to: backend/SECRET_KEY.txt")
        print("   You can open this file to copy the key later!")
    except Exception as e:
        print(f"⚠️  Couldn't save to file: {e}")

    print()

    # Step 3: Provide setup checklist
    print("Step 3: Setup Checklist")
    print("-" * 60)
    print("Make sure you have completed the following:")
    print()
    print("☐ Created a Yahoo Developer App at https://developer.yahoo.com/apps/")
    print("☐ Set Redirect URI to: http://localhost:5000/callback")
    print("☐ Enabled 'Fantasy Sports' (Read) API permissions")
    print("☐ Set OAuth Client Type to 'Confidential Client'")
    print()
    print("☐ Copied your Client ID to .env file")
    print("☐ Copied your Client Secret to .env file")
    print("☐ Copied your App ID to .env file")
    print("☐ Set your League ID (currently: 44817)")
    print("☐ Set the Game ID (449 for 2024 NFL)")
    print("☐ Pasted the secret key generated above")
    print()

    # Step 4: Next steps
    print("Step 4: Ready to Start!")
    print("-" * 60)
    print("Once you've completed the checklist above, run:")
    print()
    print("  python run.py")
    print()
    print("Then in a separate terminal, start the frontend:")
    print()
    print("  cd ../frontend")
    print("  python -m http.server 8000")
    print()
    print("Finally, open http://localhost:8000 in your browser!")
    print()
    print("=" * 60)

if __name__ == '__main__':
    main()
