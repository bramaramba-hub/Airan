from backend.celery_worker import celery_app
from backend.modules.email_marketing.models import EmailSend, EmailOpen, EmailReply, CampaignAutomationStep, MailingMailing, SMTPConfig
from backend.database import get_db
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import uuid

# Utility to get SMTP config

def get_active_smtp_config(db: Session):
    return db.query(SMTPConfig).filter(SMTPConfig.is_active == True).order_by(SMTPConfig.id.desc()).first()

@celery_app.task
def send_delayed_email(send_id: int, mailing_id: int):
    """
    Celery task to send an email for a specific EmailSend and MailingMailing after a delay.
    """
    db = next(get_db())
    email_send = db.query(EmailSend).filter(EmailSend.id == send_id).first()
    mailing = db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
    if not email_send or not mailing:
        return
    smtp_config = get_active_smtp_config(db)
    if not smtp_config:
        return
    try:
        if smtp_config.use_ssl:
            server = smtplib.SMTP_SSL(smtp_config.host, smtp_config.port, timeout=10)
        else:
            server = smtplib.SMTP(smtp_config.host, smtp_config.port, timeout=10)
            if smtp_config.use_tls:
                server.starttls()
        server.login(smtp_config.username, smtp_config.password)
        msg = MIMEMultipart('alternative')
        msg['Subject'] = mailing.subject
        msg['From'] = mailing.email_from
        msg['To'] = email_send.recipient_email
        html_content = mailing.body_html or ''
        html_part = MIMEText(html_content, 'html')
        msg.attach(html_part)
        server.send_message(msg)
        server.quit()
        email_send.sent_at = datetime.utcnow()
        db.commit()
    except Exception as e:
        import logging
        logging.error(f"Celery: Failed to send delayed email to {email_send.recipient_email}: {str(e)}")

@celery_app.task
def process_conditional_trigger(step_id: int, trigger_type: str):
    """
    Celery task to process conditional triggers (not opened, ignored, etc.) after a delay.
    """
    db = next(get_db())
    step = db.query(CampaignAutomationStep).filter(CampaignAutomationStep.id == step_id).first()
    if not step:
        return
    # Example: For 'send_if_not_opened', find all EmailSend for the previous mailing that have NOT been opened
    if trigger_type == 'send_if_not_opened':
        previous_mailing_id = step.depends_on_mailing_id
        mailing = db.query(MailingMailing).filter(MailingMailing.id == previous_mailing_id).first()
        if not mailing:
            return
        # Find all EmailSend for this mailing
        sends = db.query(EmailSend).filter(EmailSend.campaign_id == mailing.campaign_id).all()
        for send in sends:
            opened = db.query(EmailOpen).filter(EmailOpen.send_id == send.id).first()
            if not opened:
                # Schedule/send the next mail to this recipient
                send_delayed_email.delay(send.id, step.mailing_id)
    # Add similar logic for 'send_if_ignored', 'send_if_replied', etc. 