from typing import List, Optional, Dict, Any
from pydantic import BaseModel
from datetime import datetime, date

class MailingContactBase(BaseModel):
    message_main_attachment_id: Optional[int] = None
    message_bounce: Optional[int] = None
    title_id: Optional[int] = None
    country_id: Optional[int] = None
    create_uid: Optional[int] = None
    write_uid: Optional[int] = None
    email_normalized: Optional[str] = None
    name: Optional[str] = None
    company_name: Optional[str] = None
    email: Optional[str] = None

class MailingContactCreate(MailingContactBase):
    pass

class MailingContactRead(MailingContactBase):
    id: int
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None

    class Config:
        from_attributes = True

# Mailing List Schemas
class MailingListBase(BaseModel):
    create_uid: Optional[int] = None
    write_uid: Optional[int] = None
    name: str
    active: Optional[bool] = None
    is_public: Optional[bool] = None

class MailingListCreate(MailingListBase):
    pass

class MailingListRead(MailingListBase):
    id: int
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None

    class Config:
        from_attributes = True

# Mailing Contact List Relation Schemas
class MailingContactListRelBase(BaseModel):
    contact_id: int
    list_id: int
    create_uid: Optional[int] = None
    write_uid: Optional[int] = None
    opt_out: Optional[bool] = None
    unsubscription_date: Optional[datetime] = None

class MailingContactListRelCreate(MailingContactListRelBase):
    pass

class MailingContactListRelRead(MailingContactListRelBase):
    id: int
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None

    class Config:
        from_attributes = True

# Marketing Email Template Schemas
class MarketingEmailTemplateBase(BaseModel):
    name: str
    subject: Optional[str] = None
    body_html: str
    active: Optional[bool] = True
    create_uid: Optional[int] = None
    write_uid: Optional[int] = None

class MarketingEmailTemplateCreate(MarketingEmailTemplateBase):
    pass

class MarketingEmailTemplateUpdate(BaseModel):
    name: Optional[str] = None
    subject: Optional[str] = None
    body_html: Optional[str] = None
    active: Optional[bool] = None
    write_uid: Optional[int] = None

class MarketingEmailTemplateRead(MarketingEmailTemplateBase):
    id: int
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None

    class Config:
        from_attributes = True

# Mailing Mailing Schemas
class MailingMailingBase(BaseModel):
    source_id: Optional[int] = None
    message_main_attachment_id: Optional[int] = None
    campaign_id: Optional[int] = None
    medium_id: Optional[int] = None
    color: Optional[int] = None
    user_id: Optional[int] = None
    mailing_model_id: Optional[int] = None
    mail_server_id: Optional[int] = None
    mailing_filter_id: Optional[int] = None
    ab_testing_pc: Optional[int] = None
    create_uid: Optional[int] = None
    write_uid: Optional[int] = None
    lang: Optional[str] = None
    subject: str
    preview: Optional[str] = None
    email_from: str
    schedule_type: str = 'now'
    state: str = 'draft'
    mailing_type: str = 'mail'
    reply_to_mode: Optional[str] = None
    reply_to: Optional[str] = None
    mailing_domain: Optional[str] = None
    body_arch: Optional[str] = None
    body_html: Optional[str] = None
    body_json: Optional[Any] = None
    active: Optional[bool] = True
    favorite: Optional[bool] = False
    keep_archives: Optional[bool] = True
    ab_testing_completed: Optional[bool] = False
    ab_testing_enabled: Optional[bool] = False
    kpi_mail_required: Optional[bool] = False
    favorite_date: Optional[datetime] = None
    sent_date: Optional[datetime] = None
    schedule_date: Optional[datetime] = None
    calendar_date: Optional[datetime] = None
    interval: Optional[int] = None
    target_mailing_id: Optional[int] = None
    campaign_name: Optional[str] = None
    responsible: Optional[str] = None
    campaign_link_base: Optional[str] = None
    campaign_form_link: Optional[str] = None
    stage: Optional[str] = None
    target: Optional[str] = None
    selected_mailing_lists: Optional[List[int]] = None
    # email_template_id: Optional[int] = None

class MailingMailingCreate(MailingMailingBase):
    pass

class MailingMailingUpdate(BaseModel):
    source_id: Optional[int] = None
    message_main_attachment_id: Optional[int] = None
    campaign_id: Optional[int] = None
    medium_id: Optional[int] = None
    color: Optional[int] = None
    user_id: Optional[int] = None
    mailing_model_id: Optional[int] = None
    mail_server_id: Optional[int] = None
    mailing_filter_id: Optional[int] = None
    ab_testing_pc: Optional[int] = None
    write_uid: Optional[int] = None
    lang: Optional[str] = None
    subject: Optional[str] = None
    preview: Optional[str] = None
    email_from: Optional[str] = None
    schedule_type: Optional[str] = None
    state: Optional[str] = None
    mailing_type: Optional[str] = None
    reply_to_mode: Optional[str] = None
    reply_to: Optional[str] = None
    mailing_domain: Optional[str] = None
    body_arch: Optional[str] = None
    body_html: Optional[str] = None
    body_json: Optional[Any] = None
    active: Optional[bool] = None
    favorite: Optional[bool] = None
    keep_archives: Optional[bool] = None
    ab_testing_completed: Optional[bool] = None
    ab_testing_enabled: Optional[bool] = None
    kpi_mail_required: Optional[bool] = None
    favorite_date: Optional[datetime] = None
    sent_date: Optional[datetime] = None
    schedule_date: Optional[datetime] = None
    calendar_date: Optional[datetime] = None
    interval: Optional[int] = None
    target_mailing_id: Optional[int] = None
    campaign_name: Optional[str] = None
    responsible: Optional[str] = None
    campaign_link_base: Optional[str] = None
    campaign_form_link: Optional[str] = None
    stage: Optional[str] = None
    target: Optional[str] = None
    selected_mailing_lists: Optional[List[int]] = None
    # email_template_id: Optional[int] = None

class MailingMailingRead(MailingMailingBase):
    id: int
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None
    email_template: Optional[MarketingEmailTemplateRead] = None

    class Config:
        from_attributes = True

class UtmCampaignBase(BaseModel):
    user_id: int
    stage_id: int
    color: Optional[int] = None
    create_uid: Optional[int] = None
    write_uid: Optional[int] = None
    name: str
    title: Dict[str, Any]
    is_auto_campaign: Optional[bool] = None
    company_id: Optional[int] = None
    ab_testing_total_pc: Optional[int] = None
    ab_testing_winner_selection: Optional[str] = None
    ab_testing_completed: Optional[bool] = None
    ab_testing_schedule_datetime: Optional[datetime] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class UtmCampaignCreate(UtmCampaignBase):
    pass

class UtmCampaignUpdate(BaseModel):
    user_id: Optional[int] = None
    stage_id: Optional[int] = None
    color: Optional[int] = None
    write_uid: Optional[int] = None
    name: Optional[str] = None
    title: Optional[Dict[str, Any]] = None
    is_auto_campaign: Optional[bool] = None
    company_id: Optional[int] = None
    ab_testing_total_pc: Optional[int] = None
    ab_testing_winner_selection: Optional[str] = None
    ab_testing_completed: Optional[bool] = None
    ab_testing_schedule_datetime: Optional[datetime] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class UtmCampaignRead(UtmCampaignBase):
    id: int
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None

    class Config:
        from_attributes = True

# New schemas for email tracking
class EmailCampaignCreate(BaseModel):
    name: str
    subject: str
    html_content: str
    from_name: Optional[str] = None
    from_email: str

class EmailCampaignRead(BaseModel):
    id: int
    name: str
    subject: str
    from_name: Optional[str] = None
    from_email: str
    status: str
    created_at: datetime
    sent_at: Optional[datetime] = None
    total_recipients: int
    total_sent: int
    total_opens: int
    total_clicks: int
    total_bounces: int
    total_replies: int

    class Config:
        from_attributes = True

class EmailSendCreate(BaseModel):
    campaign_id: int
    mailing_id: Optional[int] = None
    recipient_email: str
    recipient_name: Optional[str] = None

class EmailSendRead(BaseModel):
    id: int
    campaign_id: int
    mailing_id: Optional[int] = None
    recipient_email: str
    recipient_name: Optional[str] = None
    sent_at: datetime
    status: str
    tracking_id: str

    class Config:
        from_attributes = True

class EmailOpenRead(BaseModel):
    id: int
    campaign_id: int
    send_id: int
    opened_at: datetime
    user_agent: Optional[str] = None
    ip_address: Optional[str] = None

    class Config:
        from_attributes = True

class EmailClickRead(BaseModel):
    id: int
    campaign_id: int
    send_id: int
    original_url: str
    clicked_at: datetime
    user_agent: Optional[str] = None
    ip_address: Optional[str] = None

    class Config:
        from_attributes = True

class EmailBounceRead(BaseModel):
    id: int
    send_id: int
    bounce_type: str
    bounce_reason: Optional[str] = None
    bounced_at: datetime

    class Config:
        from_attributes = True

class EmailReplyRead(BaseModel):
    id: int
    campaign_id: int
    send_id: int
    reply_from: str
    reply_subject: Optional[str] = None
    replied_at: datetime

    class Config:
        from_attributes = True

class CampaignAnalytics(BaseModel):
    campaign_id: int
    total_recipients: int
    total_sent: int
    total_opens: int
    total_clicks: int
    total_bounces: int
    total_replies: int
    open_rate: float
    click_rate: float
    bounce_rate: float
    reply_rate: float

# Marketing Campaign Schemas
class MarketingCampaignBase(BaseModel):
    name: str
    responsible_id: Optional[int] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    create_uid: Optional[int] = None
    write_uid: Optional[int] = None

class MarketingCampaignCreate(MarketingCampaignBase):
    pass

class MarketingCampaignUpdate(BaseModel):
    name: Optional[str] = None
    responsible_id: Optional[int] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    write_uid: Optional[int] = None

class MarketingCampaignRead(MarketingCampaignBase):
    id: int
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None

    class Config:
        from_attributes = True

# Campaign Mailing Schemas
class CampaignMailingBase(BaseModel):
    campaign_id: int
    mailing_date: Optional[datetime] = None
    stage: Optional[str] = None
    subject: Optional[str] = None
    responsible_id: Optional[int] = None
    interval: Optional[int] = None
    target: Optional[str] = None
    ab_test: Optional[bool] = False
    delivered_percent: Optional[int] = None
    opened_percent: Optional[int] = None
    clicked_percent: Optional[int] = None
    replied: Optional[int] = None
    status: Optional[str] = None
    create_uid: Optional[int] = None
    write_uid: Optional[int] = None

class CampaignMailingCreate(CampaignMailingBase):
    pass

class CampaignMailingUpdate(BaseModel):
    mailing_date: Optional[datetime] = None
    stage: Optional[str] = None
    subject: Optional[str] = None
    responsible_id: Optional[int] = None
    interval: Optional[int] = None
    target: Optional[str] = None
    ab_test: Optional[bool] = None
    delivered_percent: Optional[int] = None
    opened_percent: Optional[int] = None
    clicked_percent: Optional[int] = None
    replied: Optional[int] = None
    status: Optional[str] = None
    write_uid: Optional[int] = None

class CampaignMailingRead(CampaignMailingBase):
    id: int
    create_date: Optional[datetime] = None
    write_date: Optional[datetime] = None
    campaign: Optional[MarketingCampaignRead] = None

    class Config:
        from_attributes = True 