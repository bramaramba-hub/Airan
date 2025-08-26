from fastapi import APIRouter

# Create the main router for the emailTemplate module
email_template_router = APIRouter(prefix="/api/email-template", tags=["Email Templates"])

# Import and include the email templates router
try:
    from .routers.email_templates import router as email_templates_router
    email_template_router.include_router(email_templates_router, prefix="/templates")
    from .routers.merge_tags import router as merge_tags_router
    email_template_router.include_router(merge_tags_router, prefix="/merge-tags")
except ImportError as e:
    print(f"Warning: Could not import email_templates router: {e}")
    # Create a placeholder router to prevent startup failure
    placeholder_router = APIRouter()
    
    @placeholder_router.get("/")
    async def placeholder():
        return {"message": "Email template module is being loaded..."}
    
    email_template_router.include_router(placeholder_router, prefix="/templates") 