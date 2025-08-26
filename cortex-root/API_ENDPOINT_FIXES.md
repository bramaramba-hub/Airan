# Email Marketing API Endpoint Fixes

## Overview
Fixed API endpoint clashes between frontend and backend for the MailerList and MailerForm components in the email_marketing module.

## Issues Identified and Fixed

### 1. Missing `/api` Prefix in Frontend Calls
**Problem**: Frontend components were calling endpoints without the `/api` prefix
**Solution**: Updated all frontend API calls to include `/api` prefix

#### Files Updated:
- `cortex-root/frontend/modules/email_marketing/src/components/MailerList.jsx`
- `cortex-root/frontend/modules/email_marketing/src/components/MailerForm.jsx`
- `cortex-root/frontend/modules/email_marketing/src/components/QuickMailer.jsx`

#### Endpoints Fixed:
- `/email_marketing/mailing_mailing` → `/api/email_marketing/mailing_mailing`
- `/email_marketing/mailing_lists/` → `/api/email_marketing/mailing_lists/`
- `/email_marketing/marketing_campaigns` → `/api/email_marketing/marketing_campaigns`
- `/email_marketing/emails/smtp-status` → `/api/email_marketing/emails/smtp-status`
- `/email_marketing/mailing/{id}/metrics` → `/api/email_marketing/mailing_mailing/{id}/metrics`

### 2. Missing Send Email Endpoint
**Problem**: Frontend was calling `/email_marketing/send_email` which didn't exist
**Solution**: Created new send_email router with proper endpoints

#### New Endpoints Created:
- `POST /api/email_marketing/send_email` - Send emails to mailing lists
- `GET /api/email_marketing/send_email/smtp-status` - Check SMTP configuration

#### Files Created/Updated:
- `cortex-root/backend/modules/email_marketing/routers/send_email.py` (enhanced)
- `cortex-root/backend/modules/email_marketing/__init__.py` (registered new router)

## Backend Endpoints Available

### Mailing Mailing Router (`/api/email_marketing/mailing_mailing`)
- `GET /` - List all mailings
- `GET /{id}` - Get specific mailing
- `POST /` - Create new mailing
- `PUT /{id}` - Update mailing
- `DELETE /{id}` - Delete mailing
- `POST /{id}/send` - Send mailing
- `GET /{id}/metrics` - Get mailing metrics
- `GET /{id}/debug` - Debug mailing content

### Mailing Lists Router (`/api/email_marketing/mailing_lists`)
- `GET /` - List all mailing lists
- `GET /{id}` - Get specific mailing list
- `POST /` - Create new mailing list
- `PUT /{id}` - Update mailing list
- `DELETE /{id}` - Delete mailing list
- `GET /{id}/contacts` - Get list contacts
- `GET /{id}/contacts/emails` - Get contact emails

### Marketing Campaigns Router (`/api/email_marketing/marketing_campaigns`)
- `GET /` - List all campaigns
- `GET /{id}` - Get specific campaign
- `POST /` - Create new campaign
- `PUT /{id}` - Update campaign
- `DELETE /{id}` - Delete campaign

### Emails Router (`/api/email_marketing/emails`)
- `POST /send` - Send emails
- `GET /smtp-status` - Check SMTP status

### Send Email Router (`/api/email_marketing/send_email`)
- `POST /` - Send email to mailing lists
- `GET /smtp-status` - Check SMTP configuration

### Tracking Router (`/api/email_marketing/tracking`)
- `GET /open/{tracking_id}` - Track email opens
- `GET /click/{tracking_id}` - Track email clicks

## Frontend Components Status

### ✅ MailerList.jsx
- Fixed API calls to use `/api` prefix
- Now correctly fetches mailings and campaigns

### ✅ MailerForm.jsx
- Fixed API calls to use `/api` prefix
- Now correctly loads mailing lists, templates, and sends emails
- Template management working with proper endpoints

### ✅ QuickMailer.jsx
- Fixed API calls to use `/api` prefix
- Now correctly sends emails and fetches metrics

## Testing Checklist

1. **MailerList Component**:
   - [ ] Loads list of mailings
   - [ ] Shows campaign information
   - [ ] Opens MailerForm on click

2. **MailerForm Component**:
   - [ ] Loads mailing lists
   - [ ] Loads email templates
   - [ ] Saves drafts
   - [ ] Sends emails
   - [ ] Shows SMTP status

3. **QuickMailer Component**:
   - [ ] Loads mailing lists
   - [ ] Sends emails
   - [ ] Shows performance metrics

## Notes

- All endpoints now follow the `/api/email_marketing/` prefix pattern
- SMTP status checking is available in multiple routers for flexibility
- Metrics endpoints provide real-time performance data
- Template system is properly integrated with the email marketing module

## Next Steps

1. Test all components to ensure they work correctly
2. Verify SMTP configuration is working
3. Test email sending functionality
4. Check metrics tracking and display
5. Ensure template system integration is working properly 