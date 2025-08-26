from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from backend.database import get_db
from backend.modules.admin.models import SMTPConfig
from backend.modules.email_marketing.models import EmailCampaign, EmailSend
from backend.modules.crm.models import SaleOrder
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email import encoders
import logging
import uuid
from datetime import datetime
import json
from fpdf import FPDF

router = APIRouter(tags=["quotation_emails"])

logger = logging.getLogger(__name__)

class QuotationEmailRequest(BaseModel):
    recipients: List[str]
    subject: str
    message: str
    quotation_id: Optional[int] = None
    quotation_data: Optional[dict] = None
    include_attachment: bool = True
    from_name: Optional[str] = None

class QuotationEmailResponse(BaseModel):
    success: bool
    message: str
    sent_count: int
    failed_count: int
    failed_emails: List[str] = []
    campaign_id: Optional[int] = None

def generate_quotation_html(quotation_data: dict) -> str:
    """
    Generate HTML content for the quotation email
    """
    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Quotation</title>
        <style>
            body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ background-color: #f5f5f5; color: #222; padding: 12px; text-align: center; border-radius: 6px; margin-bottom: 18px; }}
            .content {{ padding: 20px; background-color: #f9f9f9; border-radius: 6px; }}
            .quotation-details {{ background-color: white; padding: 20px; margin: 20px 0; border-radius: 5px; }}
            .detail-row {{ display: flex; justify-content: space-between; margin: 10px 0; }}
            .footer {{ background-color: #f5f5f5; color: #222; padding: 12px; text-align: center; border-radius: 6px; margin-top: 18px; }}
            .product-table {{ width: 100%; border-collapse: collapse; margin: 20px 0; }}
            .product-table th, .product-table td {{ border: 1px solid #ddd; padding: 8px; text-align: left; }}
            .product-table th {{ background-color: #f2f2f2; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="content">
                <div class="quotation-details">
                    <p><strong>Message:</strong></p>
                    <p>{quotation_data.get('message', '').replace(chr(10), '<br>')}</p>
                </div>
                <div class="header">
                    <h2>Quotation</h2>
                    <p>Study: {quotation_data.get('studyTitle', 'N/A')}</p>
                </div>
                <div class="quotation-details">
                    <h2>Quotation Details</h2>
                    <div class="detail-row">
                        <strong>Study Title:</strong>
                        <span>{quotation_data.get('studyTitle', 'N/A')}</span>
                    </div>
                    <div class="detail-row">
                        <strong>Quotation Date:</strong>
                        <span>{quotation_data.get('quotationDate', 'N/A')}</span>
                    </div>
                    <div class="detail-row">
                        <strong>Expiration Date:</strong>
                        <span>{quotation_data.get('expiration', 'N/A')}</span>
                    </div>
                    <div class="detail-row">
                        <strong>Protocol Number:</strong>
                        <span>{quotation_data.get('protocolNumber', 'N/A')}</span>
                    </div>
                    <div class="detail-row">
                        <strong>Drug/Molecule:</strong>
                        <span>{quotation_data.get('drugName', 'N/A')}</span>
                    </div>
                </div>
                {quotation_data.get('orderLines') and len(quotation_data['orderLines']) > 0 and quotation_data['orderLines'][0].get('product') and '''
                <div class="quotation-details">
                    <h2>Products & Services</h2>
                    <table class="product-table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Description</th>
                                <th>Quantity</th>
                                <th>Unit Price</th>
                                <th>Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
                ''' + ''.join([f'''
                            <tr>
                                <td>{line.get('product', 'N/A')}</td>
                                <td>{line.get('description', 'N/A')}</td>
                                <td>{line.get('qty', 0)}</td>
                                <td>${float(line.get('unitPrice', 0)):.2f}</td>
                                <td>${float(line.get('subtotal', 0)):.2f}</td>
                            </tr>
                ''' for line in quotation_data['orderLines'] if line.get('product')]) + '''
                        </tbody>
                    </table>
                </div>
                '''}
            </div>
            <div class="footer">
                <p>Thank you for your business!</p>
                <p>Cortex ERP System</p>
            </div>
        </div>
    </body>
    </html>
    """
    return html_content

def generate_quotation_pdf(quotation_data: dict) -> bytes:
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Arial", size=12)
    pdf.cell(0, 10, "Quotation", ln=True, align="C")
    pdf.ln(5)
    pdf.set_font("Arial", size=10)
    pdf.cell(0, 8, f"Study Title: {quotation_data.get('studyTitle', 'N/A')}", ln=True)
    pdf.cell(0, 8, f"Quotation Date: {quotation_data.get('quotationDate', 'N/A')}", ln=True)
    pdf.cell(0, 8, f"Expiration Date: {quotation_data.get('expiration', 'N/A')}", ln=True)
    pdf.cell(0, 8, f"Protocol Number: {quotation_data.get('protocolNumber', 'N/A')}", ln=True)
    pdf.cell(0, 8, f"Drug/Molecule: {quotation_data.get('drugName', 'N/A')}", ln=True)
    pdf.ln(5)
    pdf.set_font("Arial", style="B", size=10)
    pdf.cell(0, 8, "Products & Services:", ln=True)
    pdf.set_font("Arial", size=10)
    if quotation_data.get('orderLines'):
        pdf.cell(50, 8, "Product", border=1)
        pdf.cell(50, 8, "Description", border=1)
        pdf.cell(20, 8, "Qty", border=1)
        pdf.cell(30, 8, "Unit Price", border=1)
        pdf.cell(30, 8, "Subtotal", border=1, ln=True)
        for line in quotation_data['orderLines']:
            if line.get('product'):
                pdf.cell(50, 8, str(line.get('product', '')), border=1)
                pdf.cell(50, 8, str(line.get('description', '')), border=1)
                pdf.cell(20, 8, str(line.get('qty', 0)), border=1)
                pdf.cell(30, 8, f"${float(line.get('unitPrice', 0)):.2f}", border=1)
                pdf.cell(30, 8, f"${float(line.get('subtotal', 0)):.2f}", border=1, ln=True)
    pdf.ln(5)
    pdf.set_font("Arial", size=10)
    pdf.cell(0, 8, "Thank you for your business!", ln=True)
    pdf.cell(0, 8, "Cortex ERP System", ln=True)
    return bytes(pdf.output(dest='S'))

def add_tracking_to_html(html_content: str, tracking_id: str, campaign_id: Optional[int] = None) -> str:
    """
    Add tracking pixel to HTML content
    """
    tracking_pixel = f'<img src="https://erp.airansuite.com/api/email_marketing/tracking/open/{tracking_id}" width="1" height="1" style="display:none;" />'
    
    if '</body>' in html_content:
        html_content = html_content.replace('</body>', f'{tracking_pixel}</body>')
    else:
        html_content += tracking_pixel
    
    return html_content

@router.post("/send", response_model=QuotationEmailResponse)
async def send_quotation_email(request: QuotationEmailRequest, db: Session = Depends(get_db)):
    """
    Send quotation email with optional PDF attachment
    """
    try:
        # Get active SMTP config
        smtp_config = db.query(SMTPConfig).filter(SMTPConfig.is_active == True).order_by(SMTPConfig.id.desc()).first()
        if not smtp_config:
            raise HTTPException(status_code=400, detail="No active SMTP configuration found")
        
        # Validate recipients
        if not request.recipients:
            raise HTTPException(status_code=400, detail="No recipients specified")
        
        # Generate HTML content
        if request.quotation_data:
            html_content = generate_quotation_html(request.quotation_data)
        else:
            html_content = request.message.replace('\n', '<br>')
        
        # Create campaign record
        campaign = EmailCampaign(
            name="Quotation Email",
            subject=request.subject,
            html_content=html_content,
            from_name=request.from_name or "Cortex ERP",
            from_email=smtp_config.from_email,
            status='sent',
            sent_at=datetime.utcnow(),
            total_recipients=len(request.recipients)
        )
        db.add(campaign)
        db.flush()  # Get the campaign ID
        
        # Setup SMTP connection
        if smtp_config.use_ssl:
            server = smtplib.SMTP_SSL(smtp_config.host, smtp_config.port, timeout=10)
        else:
            server = smtplib.SMTP(smtp_config.host, smtp_config.port, timeout=10)
            if smtp_config.use_tls:
                server.starttls()
        
        # Login to SMTP server
        server.login(smtp_config.username, smtp_config.password)
        
        sent_count = 0
        failed_count = 0
        failed_emails = []
        
        # Send emails to each recipient
        for recipient in request.recipients:
            try:
                # Create tracking ID for this recipient
                tracking_id = str(uuid.uuid4())
                
                # Create send record
                email_send = EmailSend(
                    campaign_id=campaign.id,
                    recipient_email=recipient,
                    tracking_id=tracking_id
                )
                db.add(email_send)
                
                # Add tracking pixel
                tracking_html = add_tracking_to_html(html_content, tracking_id, campaign.id)
                
                # Create message
                msg = MIMEMultipart('alternative')
                msg['Subject'] = request.subject
                msg['From'] = f"{request.from_name or 'Cortex ERP'} <{smtp_config.from_email}>"
                msg['To'] = recipient
                
                # Add HTML content
                html_part = MIMEText(tracking_html, 'html')
                msg.attach(html_part)
                
                # Add PDF attachment if requested
                if request.include_attachment and request.quotation_data:
                    pdf_bytes = generate_quotation_pdf(request.quotation_data)
                    attachment = MIMEBase('application', 'pdf')
                    attachment.set_payload(pdf_bytes)
                    encoders.encode_base64(attachment)
                    attachment.add_header(
                        'Content-Disposition',
                        f'attachment; filename=quotation_{request.quotation_data.get("studyTitle", "study").replace(" ", "_")}.pdf'
                    )
                    msg.attach(attachment)
                
                # Send email
                server.send_message(msg)
                sent_count += 1
                campaign.total_sent += 1
                logger.info(f"Quotation email sent successfully to {recipient}")
                
            except Exception as e:
                failed_count += 1
                failed_emails.append(recipient)
                logger.error(f"Failed to send quotation email to {recipient}: {str(e)}")
        
        # Close SMTP connection
        server.quit()
        
        # Commit all database changes
        db.commit()
        
        # Prepare response
        if failed_count == 0:
            message = f"Successfully sent {sent_count} quotation emails"
        else:
            message = f"Sent {sent_count} quotation emails, {failed_count} failed"
        
        return QuotationEmailResponse(
            success=failed_count == 0,
            message=message,
            sent_count=sent_count,
            failed_count=failed_count,
            failed_emails=failed_emails,
            campaign_id=campaign.id
        )
        
    except Exception as e:
        logger.error(f"Quotation email sending error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to send quotation emails: {str(e)}") 