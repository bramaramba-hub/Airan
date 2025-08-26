from fastapi import APIRouter

print("Loading email_marketing/__init__.py...")

try:
    from .routers.contacts import router as contacts_router
    print("Successfully imported contacts_router")
except Exception as e:
    print("Error importing contacts_router:", e)

try:
    from .routers.emails import router as emails_router
    print("Successfully imported emails_router")
except Exception as e:
    print("Error importing emails_router:", e)

try:
    from .routers.tracking import router as tracking_router
    print("Successfully imported tracking_router")
except Exception as e:
    print("Error importing tracking_router:", e)

try:
    from .routers.unified import router as unified_router
    print("Successfully imported unified_router")
except Exception as e:
    print("Error importing unified_router:", e)

try:
    from .routers.mailing_lists import router as mailing_lists_router
    print("Successfully imported mailing_lists_router")
except Exception as e:
    print("Error importing mailing_lists_router:", e)

try:
    from .routers.email_templates import router as email_templates_router
    print("Successfully imported email_templates_router")
except Exception as e:
    print("Error importing email_templates_router:", e)

try:
    from .routers.quickmail import router as quickmail_router
    print("Successfully imported quickmail_router")
except Exception as e:
    print("Error importing quickmail_router:", e)

try:
    from .routers.marketing_campaigns import router as marketing_campaigns_router
    print("Successfully imported marketing_campaigns_router")
except Exception as e:
    print("Error importing marketing_campaigns_router:", e)

try:
    from .routers.send_email import router as send_email_router
    print("Successfully imported send_email_router")
except Exception as e:
    print("Error importing send_email_router:", e)

try:
    from .routers.bounce_webhook import router as bounce_webhook_router
    print("Successfully imported bounce_webhook_router")
except Exception as e:
    print("Error importing bounce_webhook_router:", e)

try:
    from .routers.campaign_automation import router as campaign_automation_router
    print("Successfully imported campaign_automation_router")
except Exception as e:
    print("Error importing campaign_automation_router:", e)

try:
    from .routers.automation_processor import router as automation_processor_router
    print("Successfully imported automation_processor_router")
except Exception as e:
    print("Error importing automation_processor_router:", e)

try:
    from .routers.mailing_mailing import router as mailing_mailing_router
    print("Successfully imported mailing_mailing_router")
except Exception as e:
    print("Error importing mailing_mailing_router:", e)

email_marketing_router = APIRouter(prefix="/api/email_marketing", tags=["Email Marketing"])

if 'contacts_router' in locals():
    email_marketing_router.include_router(contacts_router, prefix="/contacts", tags=["Contacts"])
    print("Included contacts_router")
if 'emails_router' in locals():
    email_marketing_router.include_router(emails_router, prefix="/emails", tags=["Emails"])
    print("Included emails_router")
if 'tracking_router' in locals():
    email_marketing_router.include_router(tracking_router, prefix="/tracking", tags=["Tracking"])
    print("Included tracking_router")
if 'unified_router' in locals():
    email_marketing_router.include_router(unified_router, tags=["Unified API"])
    print("Included unified_router")
if 'mailing_lists_router' in locals():
    email_marketing_router.include_router(mailing_lists_router, prefix="/mailing_lists", tags=["Mailing Lists"])
    print("Included mailing_lists_router")
if 'email_templates_router' in locals():
    email_marketing_router.include_router(email_templates_router, prefix="/email_templates", tags=["Email Templates"])
    print("Included email_templates_router")
if 'quickmail_router' in locals():
    email_marketing_router.include_router(quickmail_router, prefix="/quickmail", tags=["Quick Mail"])
    print("Included quickmail_router")
if 'marketing_campaigns_router' in locals():
    email_marketing_router.include_router(marketing_campaigns_router, prefix="/marketing_campaigns", tags=["Marketing Campaigns"])
    print("Included marketing_campaigns_router")
if 'send_email_router' in locals():
    email_marketing_router.include_router(send_email_router, prefix="/send_email", tags=["Send Email"])
    print("Included send_email_router")
if 'bounce_webhook_router' in locals():
    email_marketing_router.include_router(bounce_webhook_router, tags=["Bounce Webhook"])
    print("Included bounce_webhook_router")
if 'campaign_automation_router' in locals():
    email_marketing_router.include_router(campaign_automation_router, tags=["Automation Steps"])
    print("Included campaign_automation_router")

if 'automation_processor_router' in locals():
    email_marketing_router.include_router(automation_processor_router, tags=["Automation Processor"])
    print("Included automation_processor_router")

if 'mailing_mailing_router' in locals():
    email_marketing_router.include_router(mailing_mailing_router, prefix="/mailing_mailing", tags=["Mailing Mailing"])
    print("Included mailing_mailing_router")

print("Email marketing router setup complete") 