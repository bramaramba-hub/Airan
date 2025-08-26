from sqlalchemy import Column, Integer, String, TIMESTAMP, Boolean, Date, JSON, Text, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import ARRAY
from backend.database import Base
from datetime import datetime

class MailingContact(Base):
    __tablename__ = 'mailing_contact'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    message_main_attachment_id = Column(Integer, nullable=True)
    message_bounce = Column(Integer, nullable=True)
    title_id = Column(Integer, nullable=True)
    country_id = Column(Integer, nullable=True)
    create_uid = Column(Integer, nullable=True)
    write_uid = Column(Integer, nullable=True)
    email_normalized = Column(String, nullable=True)
    name = Column(String, nullable=True)
    company_name = Column(String, nullable=True)
    email = Column(String, nullable=True)
    create_date = Column(TIMESTAMP, nullable=True)
    write_date = Column(TIMESTAMP, nullable=True)

    # Relationships
    contact_lists = relationship("MailingContactListRel", back_populates="contact")

class MailingList(Base):
    __tablename__ = 'mailing_list'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    create_uid = Column(Integer, nullable=True)
    write_uid = Column(Integer, nullable=True)
    name = Column(String, nullable=False)
    active = Column(Boolean, nullable=True)
    is_public = Column(Boolean, nullable=True)
    create_date = Column(TIMESTAMP, nullable=True)
    write_date = Column(TIMESTAMP, nullable=True)

    # Relationships
    contact_lists = relationship("MailingContactListRel", back_populates="list", cascade="all, delete-orphan")

class MailingContactListRel(Base):
    __tablename__ = 'mailing_contact_list_rel'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    contact_id = Column(Integer, ForeignKey('mailing_contact.id'), nullable=False)
    list_id = Column(Integer, ForeignKey('mailing_list.id'), nullable=False)
    create_uid = Column(Integer, nullable=True)
    write_uid = Column(Integer, nullable=True)
    opt_out = Column(Boolean, nullable=True)
    unsubscription_date = Column(TIMESTAMP, nullable=True)
    create_date = Column(TIMESTAMP, nullable=True)
    write_date = Column(TIMESTAMP, nullable=True)

    # Relationships
    contact = relationship("MailingContact", back_populates="contact_lists")
    list = relationship("MailingList", back_populates="contact_lists")

# New Marketing Email Template Model for Template Manager
class MarketingEmailTemplate(Base):
    __tablename__ = 'email_templates'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    subject = Column(String(500), nullable=True)
    body_html = Column(Text, nullable=False)
    active = Column(Boolean, default=True)
    create_uid = Column(Integer, nullable=True)
    write_uid = Column(Integer, nullable=True)
    create_date = Column(DateTime, default=datetime.utcnow)
    write_date = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# New Mailing Mailing Model for Email Form
class MailingMailing(Base):
    __tablename__ = 'mailing_mailing'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    source_id = Column(Integer, nullable=True)
    message_main_attachment_id = Column(Integer, nullable=True)
    campaign_id = Column(Integer, nullable=True)  # Links to utm_campaign
    medium_id = Column(Integer, nullable=True)
    color = Column(Integer, nullable=True)
    user_id = Column(Integer, nullable=True)
    mailing_model_id = Column(Integer, nullable=True)
    mail_server_id = Column(Integer, nullable=True)
    mailing_filter_id = Column(Integer, nullable=True)
    ab_testing_pc = Column(Integer, nullable=True)
    create_uid = Column(Integer, nullable=True)
    write_uid = Column(Integer, nullable=True)
    lang = Column(String, nullable=True)
    subject = Column(String, nullable=False)
    preview = Column(String, nullable=True)
    email_from = Column(String, nullable=False)
    schedule_type = Column(String, nullable=False, default='now')
    state = Column(String, nullable=False, default='draft')  # draft, in_queue, sending, done, cancelled
    mailing_type = Column(String, nullable=False, default='mail')
    reply_to_mode = Column(String, nullable=True)
    reply_to = Column(String, nullable=True)
    mailing_domain = Column(String, nullable=True)
    body_arch = Column(Text, nullable=True)
    body_html = Column(Text, nullable=True)  # Local copy of template content
    body_json = Column(JSON, nullable=True)  # JSON structure for builder
    # email_template_id = Column(Integer, ForeignKey('email_templates.id'), nullable=True)
    active = Column(Boolean, default=True)
    favorite = Column(Boolean, default=False)
    keep_archives = Column(Boolean, default=True)
    ab_testing_completed = Column(Boolean, default=False)
    ab_testing_enabled = Column(Boolean, default=False)
    kpi_mail_required = Column(Boolean, default=False)
    favorite_date = Column(TIMESTAMP, nullable=True)
    sent_date = Column(TIMESTAMP, nullable=True)
    schedule_date = Column(TIMESTAMP, nullable=True)
    calendar_date = Column(TIMESTAMP, nullable=True)
    create_date = Column(TIMESTAMP, nullable=True)
    write_date = Column(TIMESTAMP, nullable=True)
    interval = Column(Integer, nullable=True)
    target_mailing_id = Column(Integer, nullable=True)
    campaign_name = Column(String, nullable=True)
    responsible = Column(String, nullable=True)
    campaign_link_base = Column(String, nullable=True)
    campaign_form_link = Column(String, nullable=True)
    stage = Column(String, nullable=True)
    target = Column(String, nullable=True)
    selected_mailing_lists = Column(ARRAY(Integer), nullable=True)
    
    # Relationships
    # email_template = relationship("MarketingEmailTemplate")
    sends = relationship("EmailSend", back_populates="mailing")  # All sends for this mailing

class EmailCampaign(Base):
    __tablename__ = 'email_campaigns'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    subject = Column(String(500), nullable=False)
    html_content = Column(Text, nullable=False)
    from_name = Column(String(255), nullable=True)
    from_email = Column(String(255), nullable=False)
    status = Column(String(50), default='draft')  # draft, sent, scheduled, cancelled
    created_at = Column(DateTime, default=datetime.utcnow)
    sent_at = Column(DateTime, nullable=True)
    total_recipients = Column(Integer, default=0)
    total_sent = Column(Integer, default=0)
    total_opens = Column(Integer, default=0)
    total_clicks = Column(Integer, default=0)
    total_bounces = Column(Integer, default=0)
    total_replies = Column(Integer, default=0)
    
    # Relationships
    sends = relationship("EmailSend", back_populates="campaign")
    opens = relationship("EmailOpen", back_populates="campaign")
    clicks = relationship("EmailClick", back_populates="campaign")

class EmailSend(Base):
    __tablename__ = 'email_sends'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey('email_campaigns.id'), nullable=False)
    mailing_id = Column(Integer, ForeignKey('mailing_mailing.id'), nullable=True)  # NEW: Link to mailing
    recipient_email = Column(String(255), nullable=False)
    recipient_name = Column(String(255), nullable=True)
    sent_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String(50), default='sent')  # sent, delivered, bounced, failed
    smtp_response = Column(Text, nullable=True)
    tracking_id = Column(String(100), unique=True, nullable=False)  # Unique tracking identifier
    
    # Relationships
    campaign = relationship("EmailCampaign", back_populates="sends")
    mailing = relationship("MailingMailing", back_populates="sends")  # NEW: Relationship to mailing
    opens = relationship("EmailOpen", back_populates="send")
    clicks = relationship("EmailClick", back_populates="send")

class EmailOpen(Base):
    __tablename__ = 'email_opens'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey('email_campaigns.id'), nullable=False)
    send_id = Column(Integer, ForeignKey('email_sends.id'), nullable=False)
    opened_at = Column(DateTime, default=datetime.utcnow)
    user_agent = Column(Text, nullable=True)
    ip_address = Column(String(45), nullable=True)
    
    # Relationships
    campaign = relationship("EmailCampaign", back_populates="opens")
    send = relationship("EmailSend", back_populates="opens")

class EmailClick(Base):
    __tablename__ = 'email_clicks'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey('email_campaigns.id'), nullable=False)
    send_id = Column(Integer, ForeignKey('email_sends.id'), nullable=False)
    original_url = Column(Text, nullable=False)
    clicked_at = Column(DateTime, default=datetime.utcnow)
    user_agent = Column(Text, nullable=True)
    ip_address = Column(String(45), nullable=True)
    
    # Relationships
    campaign = relationship("EmailCampaign", back_populates="clicks")
    send = relationship("EmailSend", back_populates="clicks")

class EmailBounce(Base):
    __tablename__ = 'email_bounces'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    send_id = Column(Integer, ForeignKey('email_sends.id'), nullable=False)
    bounce_type = Column(String(50), nullable=False)  # hard, soft
    bounce_reason = Column(Text, nullable=True)
    bounced_at = Column(DateTime, default=datetime.utcnow)
    smtp_response = Column(Text, nullable=True)

class EmailReply(Base):
    __tablename__ = 'email_replies'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey('email_campaigns.id'), nullable=False)
    send_id = Column(Integer, ForeignKey('email_sends.id'), nullable=False)
    reply_from = Column(String(255), nullable=False)
    reply_subject = Column(String(500), nullable=True)
    reply_content = Column(Text, nullable=True)
    replied_at = Column(DateTime, default=datetime.utcnow)

class UtmCampaign(Base):
    __tablename__ = 'utm_campaign'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    stage_id = Column(Integer, nullable=False)
    color = Column(Integer, nullable=True)
    create_uid = Column(Integer, nullable=True)
    write_uid = Column(Integer, nullable=True)
    name = Column(String, nullable=False)
    title = Column(JSON, nullable=False)
    is_auto_campaign = Column(Boolean, nullable=True)
    create_date = Column(TIMESTAMP, nullable=True)
    write_date = Column(TIMESTAMP, nullable=True)
    company_id = Column(Integer, nullable=True)
    ab_testing_total_pc = Column(Integer, nullable=True)
    ab_testing_winner_selection = Column(String, nullable=True)
    ab_testing_completed = Column(Boolean, nullable=True)
    ab_testing_schedule_datetime = Column(TIMESTAMP, nullable=True)
    start_date = Column(Date, nullable=True)
    end_date = Column(Date, nullable=True)

# Marketing Campaign Model (for marketing_campaigns table)
class MarketingCampaign(Base):
    __tablename__ = 'marketing_campaigns'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    responsible_id = Column(Integer, ForeignKey('sys_users.id'), nullable=True)
    start_date = Column(Date, nullable=True)
    end_date = Column(Date, nullable=True)
    create_uid = Column(Integer, nullable=True)
    write_uid = Column(Integer, nullable=True)
    create_date = Column(DateTime, default=datetime.utcnow)
    write_date = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    mailings = relationship("CampaignMailing", back_populates="campaign", cascade="all, delete-orphan")

# Campaign Mailing Model (for campaign_mailings table)
class CampaignMailing(Base):
    __tablename__ = 'campaign_mailings'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey('marketing_campaigns.id'), nullable=False)
    mailing_date = Column(DateTime, nullable=True)
    stage = Column(String(50), nullable=True)
    subject = Column(String(255), nullable=True)
    responsible_id = Column(Integer, ForeignKey('sys_users.id'), nullable=True)
    interval = Column(Integer, nullable=True)
    target = Column(String(100), nullable=True)
    ab_test = Column(Boolean, default=False)
    delivered_percent = Column(Integer, nullable=True)
    opened_percent = Column(Integer, nullable=True)
    clicked_percent = Column(Integer, nullable=True)
    replied = Column(Integer, nullable=True)
    status = Column(String(50), nullable=True)
    create_uid = Column(Integer, nullable=True)
    write_uid = Column(Integer, nullable=True)
    create_date = Column(DateTime, default=datetime.utcnow)
    write_date = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    campaign = relationship("MarketingCampaign", back_populates="mailings")

class CampaignAutomationStep(Base):
    __tablename__ = 'campaign_automation_steps'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey('marketing_campaigns.id'), nullable=False)
    step_order = Column(Integer, nullable=False)
    mailing_id = Column(Integer, ForeignKey('mailing_mailing.id'), nullable=False)
    trigger_type = Column(String(64), nullable=False)
    delay = Column(Integer, nullable=True)
    delay_unit = Column(String(16), nullable=True)  # e.g., 'hours', 'days'
    depends_on_mailing_id = Column(Integer, ForeignKey('mailing_mailing.id'), nullable=True)
    config_json = Column(JSON, nullable=True)  # For any extra config
    create_date = Column(DateTime, default=datetime.utcnow)
    write_date = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class AutomationStepExecution(Base):
    __tablename__ = 'automation_step_executions'
    __table_args__ = {'extend_existing': True}

    id = Column(Integer, primary_key=True, index=True)
    step_id = Column(Integer, ForeignKey('campaign_automation_steps.id'), nullable=False)
    campaign_id = Column(Integer, ForeignKey('marketing_campaigns.id'), nullable=False)
    recipient_email = Column(String(255), nullable=False)
    trigger_type = Column(String(64), nullable=False)
    scheduled_at = Column(DateTime, nullable=False)  # When this step should be executed
    executed_at = Column(DateTime, nullable=True)  # When it was actually executed
    status = Column(String(32), default='pending')  # pending, executed, cancelled, failed
    depends_on_mailing_id = Column(Integer, ForeignKey('mailing_mailing.id'), nullable=True)
    create_date = Column(DateTime, default=datetime.utcnow)
    write_date = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow) 