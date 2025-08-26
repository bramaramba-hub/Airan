from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from backend.database import get_db
from backend.auth import get_current_active_user
from backend.modules.admin.models import User, SMTPConfig
from backend.modules.email_marketing.models import (
    CampaignAutomationStep, MailingMailing, MailingContact, 
    MailingContactListRel, EmailSend, EmailOpen, EmailClick, EmailCampaign, AutomationStepExecution
)
from sqlalchemy import asc, and_
import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import uuid
from datetime import datetime, timedelta

router = APIRouter(tags=["automation_processor"])
logger = logging.getLogger(__name__)

class AutomationProcessor:
    """Handles automation step processing based on triggers"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def process_automation_triggers(self, campaign_id: int, trigger_type: str, mailing_id: int = None, recipient_email: str = None):
        """
        Process automation steps based on triggers
        
        Args:
            campaign_id: The campaign ID
            trigger_type: Type of trigger ('on_campaign_start', 'if_opened', 'if_clicked', 'if_not_opened', etc.)
            mailing_id: The mailing ID that triggered this (for conditional triggers)
            recipient_email: The recipient email (for conditional triggers)
        """
        try:
            logger.info(f"🔧 Processing automation triggers for campaign {campaign_id}, trigger: {trigger_type}")
            
            # Get all automation steps for this campaign
            steps = self.db.query(CampaignAutomationStep).filter(
                CampaignAutomationStep.campaign_id == campaign_id
            ).order_by(asc(CampaignAutomationStep.step_order)).all()
            
            # Find steps that match the trigger type
            matching_steps = []
            
            for step in steps:
                logger.info(f"🔍 Checking step {step.step_order}: trigger_type={step.trigger_type}, depends_on_mailing_id={step.depends_on_mailing_id}, mailing_id={mailing_id}")
                
                if step.trigger_type == trigger_type:
                    # For conditional triggers, check if this step depends on the specific mailing
                    if trigger_type in ['if_opened', 'if_clicked', 'if_not_opened', 'if_not_clicked']:
                        if step.depends_on_mailing_id == mailing_id:
                            logger.info(f"✅ Step {step.step_order} matches conditional trigger")
                            matching_steps.append(step)
                        else:
                            logger.info(f"❌ Step {step.step_order} doesn't match mailing dependency")
                    else:
                        logger.info(f"✅ Step {step.step_order} matches non-conditional trigger")
                        matching_steps.append(step)
            
            logger.info(f"📧 Found {len(matching_steps)} matching steps for trigger {trigger_type}")
            
            # Process each matching step
            for step in matching_steps:
                self._process_automation_step_with_delay(step, recipient_email, mailing_id)
                
        except Exception as e:
            logger.error(f"❌ Error processing automation triggers: {str(e)}")
            raise
    
    def _process_automation_step_with_delay(self, step: CampaignAutomationStep, recipient_email: str = None, depends_on_mailing_id: int = None):
        """Process automation step with delay consideration"""
        try:
            # Check if this step has a delay
            if step.delay and step.delay_unit:
                # Schedule the step for later execution
                self._schedule_automation_step(step, recipient_email, depends_on_mailing_id)
                logger.info(f"⏰ Scheduled automation step {step.step_order} for execution in {step.delay} {step.delay_unit}")
            else:
                # Execute immediately
                self._process_automation_step(step, recipient_email)
                
        except Exception as e:
            logger.error(f"❌ Error processing automation step with delay: {str(e)}")
    
    def _schedule_automation_step(self, step: CampaignAutomationStep, recipient_email: str = None, depends_on_mailing_id: int = None):
        """Schedule an automation step for delayed execution"""
        try:
            # Calculate the scheduled time based on delay
            scheduled_at = self._calculate_scheduled_time(step.delay, step.delay_unit)
            now = datetime.utcnow()
            
            # Create execution record
            execution = AutomationStepExecution(
                step_id=step.id,
                campaign_id=step.campaign_id,
                recipient_email=recipient_email or "all_recipients",
                trigger_type=step.trigger_type,
                scheduled_at=scheduled_at,
                depends_on_mailing_id=depends_on_mailing_id,
                status='pending'
            )
            
            self.db.add(execution)
            self.db.commit()
            
            # Calculate time difference for better logging
            time_diff = scheduled_at - now
            minutes_diff = int(time_diff.total_seconds() / 60)
            
            logger.info(f"📅 Scheduled automation step {step.step_order} for {scheduled_at} (in {minutes_diff} minutes)")
            logger.info(f"⏰ Current time: {now}, Scheduled time: {scheduled_at}")
            
        except Exception as e:
            logger.error(f"❌ Error scheduling automation step: {str(e)}")
            raise
    
    def _calculate_scheduled_time(self, delay: int, delay_unit: str) -> datetime:
        """Calculate when an automation step should be executed"""
        now = datetime.utcnow()
        
        if delay_unit == 'minutes':
            return now + timedelta(minutes=delay)
        elif delay_unit == 'hours':
            return now + timedelta(hours=delay)
        elif delay_unit == 'days':
            return now + timedelta(days=delay)
        elif delay_unit == 'weeks':
            return now + timedelta(weeks=delay)
        else:
            # Default to hours if unit is not recognized
            return now + timedelta(hours=delay)
    
    def process_delayed_automation_checks(self, campaign_id: int = None):
        """
        Process delayed automation checks for 'if_not_opened' and 'if_not_clicked' triggers
        This should be called periodically (e.g., via cron job) to check for unopened emails
        """
        try:
            logger.info(f"🔍 Processing delayed automation checks for campaign {campaign_id or 'all'}")
            
            # Get automation steps that need delayed checking
            query = self.db.query(CampaignAutomationStep).filter(
                CampaignAutomationStep.trigger_type.in_(['if_not_opened', 'if_not_clicked'])
            )
            
            if campaign_id:
                query = query.filter(CampaignAutomationStep.campaign_id == campaign_id)
            
            steps = query.all()
            
            for step in steps:
                self._check_and_process_delayed_step(step)
                
        except Exception as e:
            logger.error(f"❌ Error processing delayed automation checks: {str(e)}")
            raise
    
    def process_scheduled_automation_steps(self, campaign_id: int = None):
        """
        Process scheduled automation steps that are due for execution
        This should be called periodically (e.g., via cron job) to execute delayed steps
        """
        try:
            logger.info(f"⏰ Processing scheduled automation steps for campaign {campaign_id or 'all'}")
            
            # Get scheduled executions that are due
            query = self.db.query(AutomationStepExecution).filter(
                AutomationStepExecution.status == 'pending',
                AutomationStepExecution.scheduled_at <= datetime.utcnow()
            )
            
            if campaign_id:
                query = query.filter(AutomationStepExecution.campaign_id == campaign_id)
            
            executions = query.all()
            
            logger.info(f"📧 Found {len(executions)} scheduled automation steps due for execution")
            
            for execution in executions:
                self._execute_scheduled_step(execution)
                
        except Exception as e:
            logger.error(f"❌ Error processing scheduled automation steps: {str(e)}")
            raise
    
    def _execute_scheduled_step(self, execution: AutomationStepExecution):
        """Execute a scheduled automation step"""
        try:
            logger.info(f"🚀 Executing scheduled automation step {execution.step_id}")
            
            # Get the automation step
            step = self.db.query(CampaignAutomationStep).filter(
                CampaignAutomationStep.id == execution.step_id
            ).first()
            
            if not step:
                logger.error(f"❌ Automation step {execution.step_id} not found")
                execution.status = 'failed'
                self.db.commit()
                return
            
            # Check if the step should still be executed (e.g., if it's a conditional trigger)
            if step.trigger_type in ['if_opened', 'if_clicked']:
                # For conditional triggers, check if the condition is still met
                if execution.recipient_email != "all_recipients":
                    if step.trigger_type == 'if_opened':
                        has_opened = self._check_if_recipient_opened_by_mailing_id(execution.depends_on_mailing_id, execution.recipient_email)
                        if not has_opened:
                            logger.info(f"📧 Recipient {execution.recipient_email} hasn't opened the email yet, skipping scheduled step")
                            execution.status = 'cancelled'
                            self.db.commit()
                            return
                    elif step.trigger_type == 'if_clicked':
                        has_clicked = self._check_if_recipient_clicked_by_mailing_id(execution.depends_on_mailing_id, execution.recipient_email)
                        if not has_clicked:
                            logger.info(f"📧 Recipient {execution.recipient_email} hasn't clicked the email yet, skipping scheduled step")
                            execution.status = 'cancelled'
                            self.db.commit()
                            return
            
            # Execute the step
            if execution.recipient_email == "all_recipients":
                self._process_automation_step(step)
            else:
                self._process_automation_step(step, execution.recipient_email)
            
            # Mark as executed
            execution.status = 'executed'
            execution.executed_at = datetime.utcnow()
            self.db.commit()
            
            logger.info(f"✅ Successfully executed scheduled automation step {execution.step_id}")
            
        except Exception as e:
            logger.error(f"❌ Error executing scheduled step {execution.step_id}: {str(e)}")
            execution.status = 'failed'
            self.db.commit()
    
    def _check_if_recipient_opened_by_mailing_id(self, mailing_id: int, recipient_email: str) -> bool:
        """Check if a recipient opened a specific mailing by mailing ID"""
        # Get the mailing
        mailing = self.db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
        if not mailing:
            return False
        
        return self._check_if_recipient_opened(mailing, recipient_email)
    
    def _check_if_recipient_clicked_by_mailing_id(self, mailing_id: int, recipient_email: str) -> bool:
        """Check if a recipient clicked a link in a specific mailing by mailing ID"""
        # Get the mailing
        mailing = self.db.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
        if not mailing:
            return False
        
        return self._check_if_recipient_clicked(mailing, recipient_email)
    
    def _check_and_process_delayed_step(self, step: CampaignAutomationStep):
        """Check if a delayed automation step should be triggered"""
        try:
            # Get the mailing this step depends on
            depends_on_mailing = self.db.query(MailingMailing).filter(
                MailingMailing.id == step.depends_on_mailing_id
            ).first()
            
            if not depends_on_mailing:
                logger.warning(f"⚠️ Depends on mailing {step.depends_on_mailing_id} not found for step {step.step_order}")
                return
            
            # Get all recipients who received the depends_on_mailing
            recipients = self._get_recipients_for_mailing(depends_on_mailing)
            
            if not recipients:
                logger.warning(f"⚠️ No recipients found for mailing {depends_on_mailing.id}")
                return
            
            # Check which recipients haven't opened/clicked the email
            unopened_recipients = []
            
            for recipient in recipients:
                if step.trigger_type == 'if_not_opened':
                    has_opened = self._check_if_recipient_opened(depends_on_mailing, recipient)
                    if not has_opened:
                        unopened_recipients.append(recipient)
                elif step.trigger_type == 'if_not_clicked':
                    has_clicked = self._check_if_recipient_clicked(depends_on_mailing, recipient)
                    if not has_clicked:
                        unopened_recipients.append(recipient)
            
            if unopened_recipients:
                logger.info(f"📧 Found {len(unopened_recipients)} recipients who haven't {step.trigger_type.replace('if_not_', '')} mailing {depends_on_mailing.id}")
                
                # Send the automation email to unopened recipients
                self._send_automation_email_to_recipients(step, unopened_recipients)
            else:
                logger.info(f"📧 All recipients have {step.trigger_type.replace('if_not_', '')} mailing {depends_on_mailing.id}")
                
        except Exception as e:
            logger.error(f"❌ Error checking delayed step {step.step_order}: {str(e)}")
    
    def _get_recipients_for_mailing(self, mailing: MailingMailing) -> List[str]:
        """Get all recipients for a mailing"""
        recipients = set()
        
        if mailing.selected_mailing_lists:
            for list_id in mailing.selected_mailing_lists:
                contacts = self.db.query(MailingContact).join(
                    MailingContactListRel, 
                    MailingContact.id == MailingContactListRel.contact_id
                ).filter(
                    MailingContactListRel.list_id == list_id,
                    MailingContact.email.isnot(None),
                    MailingContact.email != ''
                ).all()
                
                for contact in contacts:
                    recipients.add(contact.email)
        
        return list(recipients)
    
    def _check_if_recipient_opened(self, mailing: MailingMailing, recipient_email: str) -> bool:
        """Check if a recipient opened a specific mailing"""
        # Find the EmailSend record for this recipient and mailing
        email_send = self.db.query(EmailSend).join(
            EmailCampaign, EmailSend.campaign_id == EmailCampaign.id
        ).filter(
            EmailCampaign.name == mailing.subject,
            EmailSend.recipient_email == recipient_email
        ).first()
        
        if not email_send:
            return False
        
        # Check if there's an EmailOpen record
        email_open = self.db.query(EmailOpen).filter(
            EmailOpen.send_id == email_send.id
        ).first()
        
        return email_open is not None
    
    def _check_if_recipient_clicked(self, mailing: MailingMailing, recipient_email: str) -> bool:
        """Check if a recipient clicked a link in a specific mailing"""
        # Find the EmailSend record for this recipient and mailing
        email_send = self.db.query(EmailSend).join(
            EmailCampaign, EmailSend.campaign_id == EmailCampaign.id
        ).filter(
            EmailCampaign.name == mailing.subject,
            EmailSend.recipient_email == recipient_email
        ).first()
        
        if not email_send:
            return False
        
        # Check if there's an EmailClick record
        email_click = self.db.query(EmailClick).filter(
            EmailClick.send_id == email_send.id
        ).first()
        
        return email_click is not None
    
    def _send_automation_email_to_recipients(self, step: CampaignAutomationStep, recipients: List[str]):
        """Send automation email to specific recipients"""
        try:
            # Get the mailing to send
            mailing = self.db.query(MailingMailing).filter(
                MailingMailing.id == step.mailing_id
            ).first()
            
            if not mailing:
                logger.error(f"❌ Mailing {step.mailing_id} not found for automation step {step.step_order}")
                return
            
            # Check for duplicates before sending
            filtered_recipients = []
            for recipient in recipients:
                # Check if we've already sent this automation step to this recipient
                existing_send = self.db.query(EmailSend).join(
                    EmailCampaign, EmailSend.campaign_id == EmailCampaign.id
                ).filter(
                    EmailCampaign.name == mailing.subject,
                    EmailSend.recipient_email == recipient
                ).first()
                
                if not existing_send:
                    filtered_recipients.append(recipient)
                else:
                    logger.info(f"📧 Automation step {step.step_order} already sent to {recipient}, skipping")
            
            if filtered_recipients:
                self._send_automation_email(mailing, filtered_recipients, step)
            else:
                logger.info(f"📧 No new recipients to send automation step {step.step_order} to")
                
        except Exception as e:
            logger.error(f"❌ Error sending automation email to recipients: {str(e)}")
    
    def _process_automation_step(self, step: CampaignAutomationStep, recipient_email: str = None):
        """Process a single automation step"""
        try:
            logger.info(f"📧 Processing automation step {step.step_order} (mailing_id: {step.mailing_id})")
            
            # Get the mailing
            mailing = self.db.query(MailingMailing).filter(MailingMailing.id == step.mailing_id).first()
            if not mailing:
                logger.error(f"❌ Mailing {step.mailing_id} not found for automation step {step.step_order}")
                return
            
            # Check if this automation step has already been sent to this recipient
            if recipient_email and step.trigger_type in ['if_opened', 'if_clicked', 'if_not_opened', 'if_not_clicked']:
                # Check if we've already sent this specific mailing to this recipient
                # We'll use a combination of campaign_id, recipient_email, and mailing subject to track
                existing_send = self.db.query(EmailSend).join(
                    EmailCampaign, EmailSend.campaign_id == EmailCampaign.id
                ).filter(
                    EmailCampaign.name == mailing.subject,
                    EmailSend.recipient_email == recipient_email
                ).first()
                
                if existing_send:
                    logger.info(f"📧 Automation step {step.step_order} (mailing: {mailing.subject}) already sent to {recipient_email}, skipping")
                    return
            
            # Get recipients
            recipients = self._get_recipients_for_step(step, recipient_email)
            if not recipients:
                logger.warning(f"⚠️ No recipients found for automation step {step.step_order}")
                return
            
            # Send the email
            self._send_automation_email(mailing, recipients, step)
            
            logger.info(f"✅ Successfully processed automation step {step.step_order}")
            
        except Exception as e:
            logger.error(f"❌ Error processing automation step {step.step_order}: {str(e)}")
    
    def _get_recipients_for_step(self, step: CampaignAutomationStep, recipient_email: str = None) -> List[str]:
        """Get recipients for an automation step"""
        recipients = set()
        
        # Get the mailing for this step
        mailing = self.db.query(MailingMailing).filter(MailingMailing.id == step.mailing_id).first()
        if not mailing:
            return []
        
        # If this is a conditional trigger and we have a specific recipient
        if recipient_email and step.trigger_type in ['if_opened', 'if_clicked', 'if_not_opened', 'if_not_clicked']:
            # For conditional triggers, only send to the specific recipient
            recipients.add(recipient_email)
        else:
            # For other triggers, get all recipients from mailing lists
            if mailing.selected_mailing_lists:
                for list_id in mailing.selected_mailing_lists:
                    contacts = self.db.query(MailingContact).join(
                        MailingContactListRel, 
                        MailingContact.id == MailingContactListRel.contact_id
                    ).filter(
                        MailingContactListRel.list_id == list_id,
                        MailingContact.email.isnot(None),
                        MailingContact.email != ''
                    ).all()
                    
                    for contact in contacts:
                        recipients.add(contact.email)
        
        return list(recipients)
    
    def _send_automation_email(self, mailing: MailingMailing, recipients: List[str], step: CampaignAutomationStep):
        """Send email for automation step"""
        try:
            # Get SMTP config
            smtp_config = self.db.query(SMTPConfig).filter(
                SMTPConfig.is_active == True
            ).order_by(SMTPConfig.id.desc()).first()
            
            if not smtp_config:
                logger.error("❌ No active SMTP configuration found")
                return
            
            # Setup SMTP connection
            if smtp_config.use_ssl:
                server = smtplib.SMTP_SSL(smtp_config.host, smtp_config.port, timeout=10)
            else:
                server = smtplib.SMTP(smtp_config.host, smtp_config.port, timeout=10)
                if smtp_config.use_tls:
                    server.starttls()
            
            server.login(smtp_config.username, smtp_config.password)
            
            sent_count = 0
            failed_count = 0
            
            for recipient in recipients:
                try:
                    # Create tracking ID
                    tracking_id = str(uuid.uuid4())
                    
                    # Create or get EmailCampaign for tracking
                    email_campaign = self.db.query(EmailCampaign).filter(
                        EmailCampaign.name == mailing.subject,
                        EmailCampaign.subject == mailing.subject
                    ).first()
                    
                    if not email_campaign:
                        email_campaign = EmailCampaign(
                            name=mailing.subject,
                            subject=mailing.subject,
                            html_content=mailing.body_html or '',
                            from_email=mailing.email_from,
                            status='sent',
                            sent_at=datetime.utcnow(),
                            total_recipients=1
                        )
                        self.db.add(email_campaign)
                        self.db.flush()  # Get the campaign ID
                    
                    # Create send record
                    email_send = EmailSend(
                        campaign_id=email_campaign.id,
                        recipient_email=recipient,
                        tracking_id=tracking_id
                    )
                    self.db.add(email_send)
                    
                    # Create message
                    msg = MIMEMultipart('alternative')
                    msg['Subject'] = mailing.subject
                    msg['From'] = mailing.email_from
                    msg['To'] = recipient
                    
                    # Add HTML content with tracking
                    html_content = mailing.body_html or ''
                    html_content = self._add_tracking_to_html(html_content, tracking_id, mailing.campaign_id)
                    html_part = MIMEText(html_content, 'html')
                    msg.attach(html_part)
                    
                    # Send email
                    server.send_message(msg)
                    sent_count += 1
                    
                    logger.info(f"📧 Automation email sent to {recipient} (step {step.step_order})")
                    
                except Exception as e:
                    failed_count += 1
                    logger.error(f"❌ Failed to send automation email to {recipient}: {str(e)}")
            
            server.quit()
            
            # Update mailing status
            mailing.state = 'done'
            mailing.sent_date = datetime.utcnow()
            self.db.commit()
            
            logger.info(f"✅ Automation step {step.step_order} completed: {sent_count} sent, {failed_count} failed")
            
        except Exception as e:
            logger.error(f"❌ Error sending automation email: {str(e)}")
            raise
    
    def _add_tracking_to_html(self, html_content: str, tracking_id: str, campaign_id: int = None) -> str:
        """Add tracking pixel to HTML content"""
        # Add tracking pixel for email opens
        tracking_pixel = f'<img src="https://erp.airansuite.com/api/email_marketing/tracking/open/{tracking_id}" width="1" height="1" style="display:none;" />'
        
        # Add contact form link with campaign and mail references
        contact_form_link = ""
        if campaign_id:
            contact_form_link = f'''
            <div style="margin: 20px 0; padding: 15px; background-color: #f8f9fa; border-radius: 5px; text-align: center;">
                <p style="margin: 0 0 10px 0; color: #333; font-size: 16px;">Have questions? We'd love to hear from you!</p>
                <a href="https://erp.airansuite.com/contact?campaign_id={campaign_id}&source_id={tracking_id}" 
                   style="display: inline-block; background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">
                    Contact Us
                </a>
            </div>
            '''
        
        # Insert tracking pixel before closing body tag
        if '</body>' in html_content:
            html_content = html_content.replace('</body>', f'{tracking_pixel}</body>')
        else:
            html_content += tracking_pixel
        
        # Insert contact form link before closing body tag (after tracking pixel)
        if '</body>' in html_content:
            html_content = html_content.replace('</body>', f'{contact_form_link}</body>')
        else:
            html_content += contact_form_link
        
        return html_content

# API Endpoints

@router.post("/process-trigger")
async def process_automation_trigger(
    background_tasks: BackgroundTasks,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Process automation triggers (called by tracking system)"""
    try:
        campaign_id = data.get("campaign_id")
        trigger_type = data.get("trigger_type")
        mailing_id = data.get("mailing_id")
        recipient_email = data.get("recipient_email")
        
        if not campaign_id or not trigger_type:
            raise HTTPException(status_code=400, detail="campaign_id and trigger_type are required")
        
        # Process automation in background
        background_tasks.add_task(
            _process_automation_background,
            campaign_id, trigger_type, mailing_id, recipient_email
        )
        
        return {"message": "Automation trigger queued for processing"}
        
    except Exception as e:
        logger.error(f"Error processing automation trigger: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to process automation trigger: {str(e)}")

@router.post("/process-all-pending")
async def process_all_pending_automation(
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Process all pending automation steps (for manual trigger or cron job)"""
    try:
        background_tasks.add_task(_process_all_pending_background)
        return {"message": "All pending automation steps queued for processing"}
        
    except Exception as e:
        logger.error(f"Error processing all pending automation: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to process automation: {str(e)}")

# Background task functions

async def _process_automation_background(campaign_id: int, trigger_type: str, mailing_id: int = None, recipient_email: str = None):
    """Background task to process automation triggers"""
    from backend.database import SessionLocal
    
    db = SessionLocal()
    try:
        processor = AutomationProcessor(db)
        processor.process_automation_triggers(campaign_id, trigger_type, mailing_id, recipient_email)
    except Exception as e:
        logger.error(f"Background automation processing error: {str(e)}")
    finally:
        db.close()

async def _process_all_pending_background():
    """Background task to process all pending automation steps"""
    from backend.database import SessionLocal
    
    db = SessionLocal()
    try:
        # This could be expanded to process delayed automation steps, etc.
        logger.info("Processing all pending automation steps")
        # Implementation for processing delayed steps would go here
    except Exception as e:
        logger.error(f"Background automation processing error: {str(e)}")
    finally:
        db.close()

@router.post("/test-trigger/{campaign_id}")
async def test_automation_trigger(
    campaign_id: int,
    trigger_type: str = "if_opened",
    mailing_id: int = None,
    recipient_email: str = "test@example.com",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Test automation trigger manually (for debugging)"""
    try:
        logger.info(f"🧪 Testing automation trigger - Campaign: {campaign_id}, Trigger: {trigger_type}, Mailing: {mailing_id}, Recipient: {recipient_email}")
        
        processor = AutomationProcessor(db)
        processor.process_automation_triggers(
            campaign_id=campaign_id,
            trigger_type=trigger_type,
            mailing_id=mailing_id,
            recipient_email=recipient_email
        )
        
        return {"message": f"Test trigger completed for {trigger_type}"}
    except Exception as e:
        logger.error(f"Error in test trigger: {str(e)}")
        import traceback
        logger.error(f"Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Test trigger failed: {str(e)}")

@router.post("/check-delayed-automation")
async def check_delayed_automation(
    campaign_id: int = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Manually trigger delayed automation checks for 'if_not_opened' and 'if_not_clicked' triggers"""
    try:
        logger.info(f"🔍 Manually checking delayed automation for campaign {campaign_id or 'all'}")
        
        processor = AutomationProcessor(db)
        processor.process_delayed_automation_checks(campaign_id)
        
        return {"message": "Delayed automation check completed"}
    except Exception as e:
        logger.error(f"Error in delayed automation check: {str(e)}")
        import traceback
        logger.error(f"Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Delayed automation check failed: {str(e)}")

@router.post("/process-scheduled-automation")
async def process_scheduled_automation(
    campaign_id: int = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Manually trigger processing of scheduled automation steps"""
    try:
        logger.info(f"⏰ Manually processing scheduled automation for campaign {campaign_id or 'all'}")
        
        processor = AutomationProcessor(db)
        processor.process_scheduled_automation_steps(campaign_id)
        
        return {"message": "Scheduled automation processing completed"}
    except Exception as e:
        logger.error(f"Error in scheduled automation processing: {str(e)}")
        import traceback
        logger.error(f"Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Scheduled automation processing failed: {str(e)}")

@router.post("/test-delay/{campaign_id}")
async def test_delay_automation(
    campaign_id: int,
    delay_minutes: int = 1,
    trigger_type: str = "if_opened",
    mailing_id: int = None,
    recipient_email: str = "test@example.com",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Test delay automation with custom delay (for testing purposes)"""
    try:
        logger.info(f"🧪 Testing delay automation - Campaign: {campaign_id}, Delay: {delay_minutes} minutes, Trigger: {trigger_type}")
        
        # Create a temporary automation step for testing
        test_step = CampaignAutomationStep(
            campaign_id=campaign_id,
            step_order=999,
            mailing_id=mailing_id or 1,
            trigger_type=trigger_type,
            delay=delay_minutes,
            delay_unit='minutes',
            depends_on_mailing_id=mailing_id
        )
        
        processor = AutomationProcessor(db)
        
        # Schedule the step
        processor._schedule_automation_step(test_step, recipient_email, mailing_id)
        
        # Process scheduled steps immediately (for testing)
        processor.process_scheduled_automation_steps(campaign_id)
        
        return {
            "message": f"Delay test completed for {delay_minutes} minutes",
            "scheduled_time": (datetime.utcnow() + timedelta(minutes=delay_minutes)).isoformat()
        }
    except Exception as e:
        logger.error(f"Error in delay test: {str(e)}")
        import traceback
        logger.error(f"Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Delay test failed: {str(e)}")

@router.get("/scheduled-steps")
async def get_scheduled_steps(
    campaign_id: int = None,
    status: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get scheduled automation steps"""
    try:
        query = db.query(AutomationStepExecution)
        
        if campaign_id:
            query = query.filter(AutomationStepExecution.campaign_id == campaign_id)
        
        if status:
            query = query.filter(AutomationStepExecution.status == status)
        
        executions = query.order_by(AutomationStepExecution.scheduled_at.desc()).all()
        
        result = []
        for execution in executions:
            result.append({
                "id": execution.id,
                "step_id": execution.step_id,
                "campaign_id": execution.campaign_id,
                "recipient_email": execution.recipient_email,
                "trigger_type": execution.trigger_type,
                "scheduled_at": execution.scheduled_at,
                "executed_at": execution.executed_at,
                "status": execution.status,
                "depends_on_mailing_id": execution.depends_on_mailing_id
            })
        
        return {"scheduled_steps": result}
    except Exception as e:
        logger.error(f"Error getting scheduled steps: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get scheduled steps: {str(e)}") 