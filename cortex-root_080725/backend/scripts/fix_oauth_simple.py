#!/usr/bin/env python3
"""
Simple OAuth Token Fix Script
This script directly updates the database to clear invalid OAuth tokens.
"""

import os
import sys
from datetime import datetime

# Add the backend directory to the Python path
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

def fix_oauth_tokens():
    """Fix OAuth tokens by clearing invalid ones from the database"""
    
    try:
        # Import database components
        from database import engine
        from modules.admin.models import Microsoft365Config
        
        print("🔧 Fixing Microsoft365 OAuth Tokens...")
        print("=" * 50)
        
        # Create a database session
        from sqlalchemy.orm import sessionmaker
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        db = SessionLocal()
        
        try:
            # Get all Microsoft365 configurations
            configs = db.query(Microsoft365Config).all()
            
            if not configs:
                print("❌ No Microsoft365 configurations found in the database.")
                return
            
            print(f"📋 Found {len(configs)} Microsoft365 configuration(s)")
            
            for config in configs:
                print(f"\n🔍 Configuration ID: {config.id}")
                print(f"   Name: {config.connection_name}")
                print(f"   Active: {config.is_active}")
                
                # Check current token status
                has_access_token = bool(config.access_token)
                has_refresh_token = bool(config.refresh_token)
                token_expires_at = config.token_expires_at
                
                print(f"   Current Access Token: {'✅ Present' if has_access_token else '❌ Missing'}")
                print(f"   Current Refresh Token: {'✅ Present' if has_refresh_token else '❌ Missing'}")
                print(f"   Token Expires At: {token_expires_at or '❌ Not set'}")
                
                # Check if tokens need to be cleared
                needs_clear = (
                    not has_access_token or 
                    not has_refresh_token or 
                    token_expires_at is None or
                    (token_expires_at and token_expires_at <= datetime.now())
                )
                
                if needs_clear:
                    print("   🔄 Clearing invalid tokens...")
                    
                    # Clear tokens
                    config.access_token = None
                    config.refresh_token = None
                    config.token_expires_at = None
                    config.user_email = None
                    config.user_name = None
                    
                    db.commit()
                    print("   ✅ Tokens cleared successfully")
                    print("   📝 Next steps:")
                    print("      1. Use the OAuth authorization URL endpoint")
                    print("      2. Complete the OAuth flow in your browser")
                    print("      3. Test the connection")
                else:
                    print("   ✅ Tokens appear to be valid")
            
            print(f"\n🎯 Summary:")
            print(f"   - Checked {len(configs)} configuration(s)")
            print(f"   - Tokens cleared where needed")
            print(f"\n📋 Next Steps:")
            print(f"   1. Use your API client to call: GET /api/admin/microsoft365/config")
            print(f"   2. For each config that needs fixing, call: POST /api/admin/microsoft365/oauth/clear-tokens/{{config_id}}")
            print(f"   3. Get auth URL: GET /api/admin/microsoft365/oauth/auth-url/{{config_id}}")
            print(f"   4. Complete OAuth flow in browser")
            print(f"   5. Test connection: POST /api/admin/microsoft365/oauth/test-connection/{{config_id}}")
            
        finally:
            db.close()
            
    except ImportError as e:
        print(f"❌ Import error: {e}")
        print("💡 Make sure you're running this from the backend directory")
        print("💡 The database connection may not be properly configured")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        print("💡 Check your database connection and configuration")

if __name__ == "__main__":
    fix_oauth_tokens() 