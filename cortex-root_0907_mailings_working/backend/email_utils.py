import smtplib
from email.message import EmailMessage
from sqlalchemy.orm import Session
from .modules.admin.models import SMTPConfig

async def send_password_reset_email(email: str, reset_link: str, db: Session) -> None:
    """
    Send a password reset email using the active SMTP configuration.
    
    Args:
        email: The recipient's email address
        reset_link: The password reset link
        db: Database session
    """
    # Get active SMTP config
    smtp = db.query(SMTPConfig).filter(SMTPConfig.is_active == True).order_by(SMTPConfig.id.desc()).first()
    if not smtp:
        raise Exception("SMTP is not configured. Please contact the administrator.")

    # Compose email
    msg = EmailMessage()
    msg["Subject"] = "Password Reset Request"
    msg["From"] = smtp.from_email
    msg["To"] = email
    msg.set_content(f"""Hello,

To reset your password, click the link below or paste it into your browser:
{reset_link}

This link will expire in 1 hour. If you did not request this, you can ignore this email.

Best regards,
Your System Administrator""")

    try:
        if smtp.use_ssl:
            server = smtplib.SMTP_SSL(smtp.host, smtp.port, timeout=10)
        else:
            server = smtplib.SMTP(smtp.host, smtp.port, timeout=10)
            if smtp.use_tls:
                server.starttls()
        
        server.login(smtp.username, smtp.password)
        server.send_message(msg)
        server.quit()
    except Exception as e:
        raise Exception(f"Failed to send reset email: {str(e)}") 