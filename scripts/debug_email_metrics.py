"""
Script: debug_email_metrics.py

Usage:
    python debug_email_metrics.py --campaign_id <CAMPAIGN_ID>
    python debug_email_metrics.py --mailing_id <MAILING_ID>

This script prints the number of opens and clicks for a given campaign or mailing, and lists the records.
"""
import argparse
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from backend.modules.email_marketing.models import EmailOpen, EmailClick, EmailSend, EmailCampaign
from backend.modules.email_marketing.models import MailingMailing
from backend.database import Base

# Update this with your actual database URL
DATABASE_URL = "postgresql://user:password@localhost:5432/yourdb"

engine = create_engine(DATABASE_URL)
Session = sessionmaker(bind=engine)
session = Session()

def print_metrics_for_campaign(campaign_id):
    opens = session.query(EmailOpen).filter(EmailOpen.campaign_id == campaign_id).all()
    clicks = session.query(EmailClick).filter(EmailClick.campaign_id == campaign_id).all()
    print(f"Campaign ID: {campaign_id}")
    print(f"Total Opens: {len(opens)}")
    print(f"Total Clicks: {len(clicks)}")
    print("Open Records:")
    for o in opens:
        print(f"  Opened at: {o.opened_at}, Send ID: {o.send_id}, IP: {o.ip_address}")
    print("Click Records:")
    for c in clicks:
        print(f"  Clicked at: {getattr(c, 'created_at', None)}, Send ID: {c.send_id}, URL: {getattr(c, 'original_url', None)}, IP: {c.ip_address}")

def print_metrics_for_mailing(mailing_id):
    mailing = session.query(MailingMailing).filter(MailingMailing.id == mailing_id).first()
    if not mailing:
        print(f"Mailing ID {mailing_id} not found.")
        return
    if not mailing.campaign_id:
        print(f"Mailing ID {mailing_id} has no campaign_id.")
        return
    print_metrics_for_campaign(mailing.campaign_id)

def main():
    parser = argparse.ArgumentParser(description="Debug email open/click metrics.")
    parser.add_argument('--campaign_id', type=int, help='Campaign ID to check')
    parser.add_argument('--mailing_id', type=int, help='Mailing ID to check')
    args = parser.parse_args()
    if args.campaign_id:
        print_metrics_for_campaign(args.campaign_id)
    elif args.mailing_id:
        print_metrics_for_mailing(args.mailing_id)
    else:
        print("Please provide either --campaign_id or --mailing_id.")

if __name__ == "__main__":
    main() 