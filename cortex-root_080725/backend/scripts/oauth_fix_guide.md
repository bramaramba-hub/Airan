# Microsoft365 OAuth Token Fix Guide

## Problem
Your OAuth tokens have expired and the refresh token is missing. The error shows:
- Token expires at: None
- Has refresh token: False
- Access token expired and refresh failed

## Solution Steps

### Step 1: Check Current Configurations
First, check what Microsoft365 configurations exist:

```bash
# Get all configurations
GET /api/admin/microsoft365/config
```

### Step 2: Clear Invalid Tokens
Clear the invalid tokens for your configuration:

```bash
# Clear tokens (replace {config_id} with your actual config ID)
POST /api/admin/microsoft365/oauth/clear-tokens/{config_id}
```

This will:
- Clear access_token
- Clear refresh_token  
- Clear token_expires_at
- Clear user_email and user_name

### Step 3: Get New Authorization URL
Get a new OAuth authorization URL:

```bash
# Get authorization URL (replace {config_id} with your actual config ID)
GET /api/admin/microsoft365/oauth/auth-url/{config_id}
```

This will return:
```json
{
  "auth_url": "https://login.microsoftonline.com/...",
  "scopes": ["https://graph.microsoft.com/Calendars.ReadWrite", ...],
  "config_id": 1
}
```

### Step 4: Complete OAuth Flow
1. Open the `auth_url` in your browser
2. Sign in with your Microsoft account
3. Grant the requested permissions
4. You'll be redirected to your callback URL with an authorization code

### Step 5: Test the Connection
Test that the OAuth connection is working:

```bash
# Test connection (replace {config_id} with your actual config ID)
POST /api/admin/microsoft365/oauth/test-connection/{config_id}
```

### Step 6: Check Token Status (Optional)
You can check the token status anytime:

```bash
# Check token status (replace {config_id} with your actual config ID)
GET /api/admin/microsoft365/oauth/token-status/{config_id}
```

## Expected Results

After completing the OAuth flow, you should see:
- ✅ Access token present
- ✅ Refresh token present  
- ✅ Token expiration time set
- ✅ User email and name populated
- ✅ Connection test successful

## Troubleshooting

If you encounter issues:

1. **Check your Microsoft365 app registration** - ensure the redirect URI matches
2. **Verify scopes** - make sure your app has the required permissions
3. **Check tenant ID** - ensure it matches your Microsoft365 tenant
4. **Clear tokens again** if needed and retry the flow

## API Endpoints Summary

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/admin/microsoft365/config` | List all configurations |
| GET | `/api/admin/microsoft365/config/{config_id}` | Get specific configuration |
| POST | `/api/admin/microsoft365/oauth/clear-tokens/{config_id}` | Clear invalid tokens |
| GET | `/api/admin/microsoft365/oauth/auth-url/{config_id}` | Get OAuth authorization URL |
| GET | `/api/admin/microsoft365/oauth/callback` | OAuth callback (handled automatically) |
| POST | `/api/admin/microsoft365/oauth/test-connection/{config_id}` | Test OAuth connection |
| GET | `/api/admin/microsoft365/oauth/token-status/{config_id}` | Check token status | 