#!/usr/bin/env python3
"""
OAuth Token Diagnostic and Fix Script
This script helps diagnose and fix OAuth token issues in Microsoft365 configurations.
"""

import sys
import os
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import create_engine
import json

# Add the backend directory to the Python path
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from modules.admin.models import Microsoft365Config
from database import get_db, engine

def check_token_status():
    """Check the current status of all Microsoft365 OAuth tokens"""
    print("🔍 Checking Microsoft365 OAuth Token Status...")
    print("=" * 60)
    
    db = next(get_db())
    configs = db.query(Microsoft365Config).all()
    
    if not configs:
        print("❌ No Microsoft365 configurations found in the database.")
        return []
    
    current_time = datetime.now()
    problematic_configs = []
    
    for config in configs:
        print(f"\n📋 Configuration ID: {config.id}")
        print(f"   Name: {config.connection_name}")
        print(f"   Active: {config.is_active}")
        print(f"   User Email: {config.user_email or 'Not set'}")
        print(f"   User Name: {config.user_name or 'Not set'}")
        
        # Token status
        has_access_token = bool(config.access_token)
        has_refresh_token = bool(config.refresh_token)
        token_expires_at = config.token_expires_at
        
        print(f"   Access Token: {'✅ Present' if has_access_token else '❌ Missing'}")
        print(f"   Refresh Token: {'✅ Present' if has_refresh_token else '❌ Missing'}")
        print(f"   Token Expires At: {token_expires_at or '❌ Not set'}")
        
        if token_expires_at:
            time_until_expiry = token_expires_at - current_time
            minutes_until_expiry = time_until_expiry.total_seconds() / 60
            print(f"   Minutes Until Expiry: {minutes_until_expiry:.1f}")
            
            if time_until_expiry.total_seconds() <= 0:
                print("   ⚠️  Token is EXPIRED")
                problematic_configs.append(config)
            elif time_until_expiry.total_seconds() <= 600:  # 10 minutes
                print("   ⚠️  Token expires soon (< 10 minutes)")
                problematic_configs.append(config)
        else:
            print("   ⚠️  No expiration time set")
            problematic_configs.append(config)
        
        # Check if re-authorization is needed
        needs_reauthorization = (
            not has_access_token or 
            not has_refresh_token or 
            (token_expires_at and token_expires_at <= current_time)
        )
        
        if needs_reauthorization:
            print("   🔄 NEEDS RE-AUTHORIZATION")
            problematic_configs.append(config)
        else:
            print("   ✅ Token is valid")
    
    return problematic_configs

def clear_tokens(config_id: int):
    """Clear OAuth tokens for a specific configuration"""
    print(f"\n🧹 Clearing tokens for configuration ID: {config_id}")
    
    db = next(get_db())
    config = db.query(Microsoft365Config).filter(Microsoft365Config.id == config_id).first()
    
    if not config:
        print(f"❌ Configuration with ID {config_id} not found")
        return False
    
    # Clear tokens
    config.access_token = None
    config.refresh_token = None
    config.token_expires_at = None
    config.user_email = None
    config.user_name = None
    
    db.commit()
    print(f"✅ Tokens cleared for configuration: {config.connection_name}")
    return True

def fix_all_problematic_configs():
    """Fix all configurations that have OAuth issues"""
    print("\n🔧 Fixing all problematic OAuth configurations...")
    print("=" * 60)
    
    problematic_configs = check_token_status()
    
    if not problematic_configs:
        print("✅ No problematic configurations found!")
        return
    
    print(f"\nFound {len(problematic_configs)} problematic configuration(s)")
    
    for config in problematic_configs:
        print(f"\n🔄 Fixing configuration: {config.connection_name} (ID: {config.id})")
        success = clear_tokens(config.id)
        if success:
            print(f"✅ Configuration {config.id} fixed - ready for re-authorization")
        else:
            print(f"❌ Failed to fix configuration {config.id}")
    
    print("\n🎯 Next Steps:")
    print("1. Use the OAuth authorization URL endpoint to get a new auth URL")
    print("2. Complete the OAuth flow in your browser")
    print("3. Test the connection using the test endpoint")

def main():
    """Main function to run the OAuth diagnostic and fix"""
    print("🚀 Microsoft365 OAuth Token Diagnostic and Fix Tool")
    print("=" * 60)
    
    if len(sys.argv) > 1:
        command = sys.argv[1]
        
        if command == "check":
            check_token_status()
        elif command == "fix":
            fix_all_problematic_configs()
        elif command == "clear" and len(sys.argv) > 2:
            config_id = int(sys.argv[2])
            clear_tokens(config_id)
        else:
            print("Usage:")
            print("  python fix_oauth_tokens.py check    - Check token status")
            print("  python fix_oauth_tokens.py fix      - Fix all problematic configs")
            print("  python fix_oauth_tokens.py clear <id> - Clear tokens for specific config")
    else:
        # Default: check status first, then offer to fix
        problematic_configs = check_token_status()
        
        if problematic_configs:
            print(f"\n🔧 Found {len(problematic_configs)} problematic configuration(s)")
            response = input("Would you like to fix them? (y/N): ").strip().lower()
            
            if response in ['y', 'yes']:
                fix_all_problematic_configs()
            else:
                print("No changes made. Run with 'fix' command to fix all issues.")
        else:
            print("\n✅ All OAuth configurations are healthy!")

if __name__ == "__main__":
    main() 