# Email Editor Integration for Cortex ERP

This document describes the integration of a custom HTML email editor into the Cortex ERP email marketing system.

## Overview

The Email Editor integration provides a powerful HTML-based email editor that allows users to create professional email campaigns. The editor is integrated into the Mailer tab of the CampaignForm component and includes quick-insert tools for common HTML elements.

## Features

### Frontend (React + Vite)
- **HTML Email Editor**: Full HTML editing interface with syntax highlighting
- **Three Tab Interface**:
  - **Design**: HTML editor with quick-insert tools
  - **Code**: Direct HTML editing
  - **Preview**: Live preview of the email
- **Quick Insert Tools**: Buttons to quickly add common HTML elements
- **Save & Load**: Automatic saving and loading of email designs
- **Download**: Export HTML content for external use
- **Statistics**: Character, word, and line count

### Backend (Python + FastAPI)
- **Save Email HTML**: `/email_marketing/save-email-html` endpoint
- **Fetch Email HTML**: `/email_marketing/fetch-email-html/{mailing_id}` endpoint
- **Send Email**: `/email_marketing/send-email-with-html` endpoint
- **Database Integration**: Uses existing `mailing_mailing.body_html` column

## Installation

### 1. Frontend Dependencies
No additional packages required. The editor uses existing Ant Design and Lucide React components.

### 2. Backend Dependencies
The backend uses existing dependencies. No additional packages required.

## API Endpoints

### Save Email HTML
```http
POST /email_marketing/save-email-html
Content-Type: application/json

{
  "mailing_id": 123,
  "html_content": "<html>...</html>",
  "subject": "Email Subject",
  "email_from": "sender@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Email HTML content saved successfully",
  "mailing_id": 123
}
```

### Fetch Email HTML
```http
GET /email_marketing/fetch-email-html/{mailing_id}
```

**Response:**
```json
{
  "success": true,
  "message": "Email HTML content fetched successfully",
  "html_content": "<html>...</html>",
  "subject": "Email Subject",
  "email_from": "sender@example.com"
}
```

### Send Email with HTML
```http
POST /email_marketing/send-email-with-html
Content-Type: application/json

{
  "mailing_id": 123,
  "recipients": ["user1@example.com", "user2@example.com"],
  "subject": "Email Subject",
  "email_from": "sender@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Email sent successfully to 2 recipients",
  "data": {
    "sent_count": 2,
    "failed_count": 0,
    "total_recipients": 2
  }
}
```

## Usage

### 1. Accessing the Editor
1. Navigate to Email Marketing → Campaigns
2. Create or edit a campaign
3. Create or edit a mailing
4. Click on the "Mailer" tab
5. Use the HTML email editor

### 2. Designing Emails
1. **Design Tab**: Use quick-insert tools and HTML editor to create emails
2. **Code Tab**: Edit HTML directly if needed
3. **Preview Tab**: See how the email will look

### 3. Quick Insert Tools
- **Headings**: H1, H2, H3 with placeholder text
- **Paragraphs**: Pre-formatted paragraph tags
- **Buttons**: Styled button elements
- **Images**: Placeholder images with responsive styling
- **Links**: Styled link elements

### 4. Saving and Sending
1. **Save Design**: Click "Save Design" to store the email
2. **Send Email**: Click "Send Email" to send the campaign
3. **Download**: Use "Download HTML" to export the email

## Database Schema

The integration uses the existing `mailing_mailing` table:

```sql
CREATE TABLE mailing_mailing (
  id SERIAL PRIMARY KEY,
  subject VARCHAR NOT NULL,
  email_from VARCHAR NOT NULL,
  body_html TEXT,  -- Stores email HTML content
  body_json JSON,  -- Stores builder JSON (if needed)
  -- ... other fields
);
```

## File Structure

```
cortex-root/
├── backend/
│   └── modules/email_marketing/
│       └── routers/
│           └── main.py          # API endpoints
├── frontend/
│   └── modules/email_marketing/
│       └── src/components/
│           ├── CampaignForm.jsx     # Main campaign form
│           └── EasyEmailEditor.jsx  # Email editor component
└── EASYEMAIL_INTEGRATION.md     # This documentation
```

## Components

### EasyEmailEditor.jsx
- Main email editor component
- Handles save/load operations
- Provides three-tab interface
- Includes quick-insert tools for HTML elements
- Manages HTML content state

### CampaignForm.jsx
- Integrates EmailEditor into Mailer tab
- Handles form state and API calls
- Manages mailing creation and editing

## Error Handling

- **Network Errors**: Graceful fallback with user-friendly messages
- **Validation Errors**: Form validation with clear error messages
- **SMTP Errors**: Detailed error reporting for email sending issues
- **Loading States**: Proper loading indicators for all operations

## Security Considerations

- **Input Validation**: All HTML content is validated before saving
- **SQL Injection**: Uses parameterized queries via SQLAlchemy
- **XSS Protection**: HTML content is properly escaped in preview mode
- **Authentication**: All endpoints require proper authentication

## Performance

- **Efficient Queries**: Database queries are optimized
- **Lazy Loading**: Components load only when needed
- **Caching**: Consider implementing Redis caching for frequently accessed emails

## Troubleshooting

### Common Issues

1. **Save Fails**
   - Ensure mailing ID exists
   - Check database connection
   - Verify user permissions

2. **Send Fails**
   - Check SMTP configuration
   - Verify recipient email addresses
   - Check email content validity

3. **HTML Preview Issues**
   - Ensure HTML is valid
   - Check for malformed tags
   - Verify CSS styling

### Debug Mode

Enable debug logging in the backend:
```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

## Future Enhancements

1. **Drag & Drop Editor**: Integration with external drag-and-drop email builders
2. **Template Library**: Pre-built email templates
3. **A/B Testing**: Built-in A/B testing for email campaigns
4. **Analytics**: Email performance tracking
5. **Responsive Design**: Mobile-optimized email templates
6. **Merge Tags**: Dynamic content insertion
7. **Scheduling**: Advanced email scheduling options

## Support

For issues related to:
- **Integration Issues**: Check this documentation and backend logs
- **Database Issues**: Verify database schema and connections
- **Frontend Issues**: Check browser console and React DevTools

## License

This integration uses custom-built components and existing open-source libraries. All components are built with standard web technologies.
