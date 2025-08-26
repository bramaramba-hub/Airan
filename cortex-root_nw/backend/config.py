from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # ... existing settings ...
    
    # Frontend URL for password reset links
    SERVER_URL: str = "/"
    
    # LinkedIn OAuth redirect URI
    LINKEDIN_REDIRECT_URI: str = "https://erp.airansuite.com/api/admin/linkedin/callback"
    
    class Config:
        env_file = ".env"

settings = Settings() 