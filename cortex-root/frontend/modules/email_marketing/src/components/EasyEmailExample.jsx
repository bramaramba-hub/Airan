import React, { useState } from 'react';
import { Button, message, Input, Space } from 'antd';
import { Save, Send, Download, Eye } from 'lucide-react';
import { dynamicApi } from '@/services/dynamicApi';

const { TextArea } = Input;

/**
 * Example component demonstrating how to use the EasyEmail API endpoints
 * This is for reference and testing purposes
 */
const EasyEmailExample = () => {
  const [mailingId, setMailingId] = useState('');
  const [htmlContent, setHtmlContent] = useState('<h1>Hello World</h1><p>This is a test email.</p>');
  const [subject, setSubject] = useState('Test Email');
  const [emailFrom, setEmailFrom] = useState('test@example.com');
  const [recipients, setRecipients] = useState('user1@example.com,user2@example.com');
  const [loading, setLoading] = useState(false);

  // Example: Save email HTML content
  const handleSaveEmail = async () => {
    if (!mailingId) {
      message.error('Please enter a mailing ID');
      return;
    }

    setLoading(true);
    try {
      const response = await dynamicApi.post('/email_marketing/save-email-html', {
        mailing_id: parseInt(mailingId),
        html_content: htmlContent,
        subject: subject,
        email_from: emailFrom
      });

      if (response.data.success) {
        message.success('Email saved successfully!');
      } else {
        message.error(response.data.message || 'Failed to save email');
      }
    } catch (error) {
      console.error('Error saving email:', error);
      message.error('Failed to save email');
    } finally {
      setLoading(false);
    }
  };

  // Example: Fetch email HTML content
  const handleFetchEmail = async () => {
    if (!mailingId) {
      message.error('Please enter a mailing ID');
      return;
    }

    setLoading(true);
    try {
      const response = await dynamicApi.get(`/email_marketing/fetch-email-html/${mailingId}`);

      if (response.data.success) {
        setHtmlContent(response.data.html_content || '');
        setSubject(response.data.subject || '');
        setEmailFrom(response.data.email_from || '');
        message.success('Email loaded successfully!');
      } else {
        message.error(response.data.message || 'Failed to load email');
      }
    } catch (error) {
      console.error('Error fetching email:', error);
      message.error('Failed to load email');
    } finally {
      setLoading(false);
    }
  };

  // Example: Send email with HTML content
  const handleSendEmail = async () => {
    if (!mailingId) {
      message.error('Please enter a mailing ID');
      return;
    }

    if (!htmlContent.trim()) {
      message.error('Please add email content');
      return;
    }

    setLoading(true);
    try {
      const recipientList = recipients.split(',').map(email => email.trim()).filter(email => email);
      
      if (recipientList.length === 0) {
        message.error('Please add at least one recipient');
        return;
      }

      const response = await dynamicApi.post('/email_marketing/send-email-with-html', {
        mailing_id: parseInt(mailingId),
        recipients: recipientList,
        subject: subject,
        email_from: emailFrom
      });

      if (response.data.success) {
        message.success(response.data.message);
      } else {
        message.error(response.data.message || 'Failed to send email');
      }
    } catch (error) {
      console.error('Error sending email:', error);
      message.error('Failed to send email');
    } finally {
      setLoading(false);
    }
  };

  // Example: Download HTML content
  const handleDownloadHtml = () => {
    if (!htmlContent) {
      message.warning('No content to download');
      return;
    }

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `email-${mailingId || 'template'}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    message.success('HTML content downloaded successfully!');
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">EasyEmail API Examples</h1>
      
      <div className="space-y-6">
        {/* Mailing ID Input */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Mailing ID</label>
          <Input
            value={mailingId}
            onChange={(e) => setMailingId(e.target.value)}
            placeholder="Enter mailing ID (e.g., 123)"
            className="max-w-xs"
          />
        </div>

        {/* Email Subject */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Email Subject</label>
          <Input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Enter email subject"
            className="max-w-md"
          />
        </div>

        {/* From Email */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">From Email</label>
          <Input
            value={emailFrom}
            onChange={(e) => setEmailFrom(e.target.value)}
            placeholder="Enter sender email"
            className="max-w-md"
          />
        </div>

        {/* Recipients */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Recipients (comma-separated)</label>
          <Input
            value={recipients}
            onChange={(e) => setRecipients(e.target.value)}
            placeholder="user1@example.com, user2@example.com"
            className="max-w-md"
          />
        </div>

        {/* HTML Content */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">HTML Content</label>
          <TextArea
            value={htmlContent}
            onChange={(e) => setHtmlContent(e.target.value)}
            placeholder="Enter HTML content"
            rows={8}
            className="font-mono text-sm"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3">
          <Button
            type="primary"
            onClick={handleSaveEmail}
            loading={loading}
            icon={<Save className="w-4 h-4" />}
          >
            Save Email
          </Button>
          
          <Button
            onClick={handleFetchEmail}
            loading={loading}
            icon={<Eye className="w-4 h-4" />}
          >
            Load Email
          </Button>
          
          <Button
            type="primary"
            onClick={handleSendEmail}
            loading={loading}
            icon={<Send className="w-4 h-4" />}
            className="bg-green-600 hover:bg-green-700"
          >
            Send Email
          </Button>
          
          <Button
            onClick={handleDownloadHtml}
            icon={<Download className="w-4 h-4" />}
          >
            Download HTML
          </Button>
        </div>

        {/* Usage Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-blue-800 mb-2">Usage Instructions</h3>
          <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
            <li>Enter a mailing ID (create a mailing first if you don't have one)</li>
            <li>Fill in the email subject and sender email</li>
            <li>Add recipients (comma-separated email addresses)</li>
            <li>Enter or edit the HTML content</li>
            <li>Use the buttons to save, load, send, or download the email</li>
          </ol>
        </div>

        {/* API Endpoints Reference */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">API Endpoints</h3>
          <div className="text-sm text-gray-700 space-y-2">
            <div>
              <strong>POST /email_marketing/save-email-html</strong> - Save email HTML content
            </div>
            <div>
              <strong>GET /email_marketing/fetch-email-html/{'{mailing_id}'}</strong> - Load email HTML content
            </div>
            <div>
              <strong>POST /email_marketing/send-email-with-html</strong> - Send email using stored HTML
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EasyEmailExample;
