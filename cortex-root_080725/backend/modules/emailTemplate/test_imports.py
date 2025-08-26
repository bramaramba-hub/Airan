#!/usr/bin/env python3
"""
Test script to verify emailTemplate module imports work correctly
Run this script to check if all imports are working before starting the server
"""

def test_imports():
    """Test all imports for the emailTemplate module"""
    try:
        print("Testing emailTemplate module imports...")
        
        # Test main module import
        from .main import email_template_router
        print("✓ email_template_router imported successfully")
        
        # Test routers import
        from .routers import email_templates
        print("✓ email_templates router imported successfully")
        
        # Test schemas import
        from .schemas.schemas import (
            EmailTemplateCreate, 
            EmailTemplateUpdate, 
            EmailTemplateResponse, 
            EmailTemplateListResponse,
            EmailTemplateCopy,
            EmailTemplatePreview,
            MergeTagInfo
        )
        print("✓ All schemas imported successfully")
        
        # Test models import
        from .models.models import EmailTemplate
        print("✓ EmailTemplate model imported successfully")
        
        # Test shared models import
        from backend.shared_models import EmailTemplate as SharedEmailTemplate
        print("✓ Shared EmailTemplate model imported successfully")
        
        print("\n🎉 All imports successful! The emailTemplate module is ready to use.")
        return True
        
    except ImportError as e:
        print(f"❌ Import error: {e}")
        return False
    except Exception as e:
        print(f"❌ Unexpected error: {e}")
        return False

if __name__ == "__main__":
    test_imports() 