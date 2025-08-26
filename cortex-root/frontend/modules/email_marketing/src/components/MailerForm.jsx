import React, { useState, useEffect, useRef } from 'react';
import { Star, FileText, DollarSign, CheckCircle, Mail, Repeat, ArrowLeft, Send, Clock, Eye, ChevronRight } from 'lucide-react';
import { Select, Button, message, Modal, Form, Input, Card, Row, Col, Tag, Space, Divider } from 'antd';
import { 
  SaveOutlined
} from '@ant-design/icons';
import { dynamicApi } from '@/services/dynamicApi';
import { Builder, MergeTagManager, EmailPreview } from '@emailTemplate';
import './MailerForm.css';
// import { Builder, MergeTagManager } from '@shared/emailTemplate';

const { Option } = Select;

const summaryStats = [
  { label: 'Leads', value: 0, icon: <Star size={16} className="text-gray-400" /> },
  { label: 'Quotations', value: 0, icon: <FileText size={16} className="text-gray-400" /> },
  { label: 'Invoiced', value: 0, icon: <DollarSign size={16} className="text-gray-400" /> },
  { label: 'Received', value: 100, percent: 100, icon: <Mail size={16} className="text-gray-400" /> },
  { label: 'Opened', value: 66, percent: 66, icon: <CheckCircle size={16} className="text-gray-400" /> },
  { label: 'Clicked', value: 0, percent: 0, icon: <Repeat size={16} className="text-gray-400" /> },
  { label: 'Replied', value: 33, percent: 33, icon: <Repeat size={16} className="text-gray-400" /> },
];

const stages = [
  { label: 'DRAFT' },
  { label: 'IN QUEUE' },
  { label: 'SENDING' },
  { label: 'SENT' },
];
const currentStage = 0; // Example: 0 = DRAFT, 1 = IN QUEUE, etc.

// const tabs = [
//   { key: 'mail', label: 'Mail Body' },
//   { key: 'ab', label: 'A/B Tests' },
//   { key: 'settings', label: 'Settings' },
// ];

// Real mailing lists will be fetched from API

const MailerForm = ({ mailer, onClose }) => {
  // const [activeTab, setActiveTab] = useState('mail');
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [mailSubject, setMailSubject] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [mergeTagPanelVisible, setMergeTagPanelVisible] = useState(false);
  const [mergeTagDrag, setMergeTagDrag] = useState(null);
  const builderRef = useRef();
  const [mailingLists, setMailingLists] = useState([]);
  const [selectedMailingLists, setSelectedMailingLists] = useState([]);
  const [selectedMailingListIds, setSelectedMailingListIds] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [sending, setSending] = useState(false);
  const [smtpStatus, setSmtpStatus] = useState(null);
  const [mailBody, setMailBody] = useState('');
  const [loadingMailingLists, setLoadingMailingLists] = useState(false);
  const [loadingEmails, setLoadingEmails] = useState(false);
  const [emailBreakdown, setEmailBreakdown] = useState([]);
  const [mailBlocks, setMailBlocks] = useState([]);
  const [isEditingSavedCampaign, setIsEditingSavedCampaign] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [shouldResetBuilder, setShouldResetBuilder] = useState(false);
  
  // Template management state
  const [originalTemplateBlocks, setOriginalTemplateBlocks] = useState(null);
  const [isTemplateModified, setIsTemplateModified] = useState(false);

  useEffect(() => {
    fetchTemplates();
    fetchMailingLists();
    checkSmtpStatus();
    
    // If editing an existing campaign, load its data
    if (mailer && mailer.id) {
      loadSavedCampaign(mailer);
    }
  }, [mailer]);

  // Reset the shouldResetBuilder flag after the Builder has processed it
  useEffect(() => {
    if (shouldResetBuilder) {
      setShouldResetBuilder(false);
    }
  }, [shouldResetBuilder]);

  const loadSavedCampaign = async (savedMailer) => {
    try {
      setIsEditingSavedCampaign(true);
      setMailSubject(savedMailer.subject || '');
      if (mailingLists.length === 0) {
        await fetchMailingLists();
      }
      if (savedMailer.selected_mailing_lists && Array.isArray(savedMailer.selected_mailing_lists)) {
        setSelectedMailingListIds(savedMailer.selected_mailing_lists);
        await handleMailingListSelect(savedMailer.selected_mailing_lists);
      }
      if (savedMailer.body_json) {
        setMailBlocks(savedMailer.body_json);
      }
      
      // Handle template attribution if this campaign was created from a template
      if (savedMailer.template_id && savedMailer.template_name) {
        // Find the template in the templates list
        const template = templates.find(t => t.id === savedMailer.template_id);
        if (template) {
          setSelectedTemplate(template);
          // Store original template blocks for comparison
          if (template.blocks) {
            setOriginalTemplateBlocks(JSON.parse(JSON.stringify(template.blocks)));
          } else if (template.body_json) {
            setOriginalTemplateBlocks(JSON.parse(JSON.stringify(template.body_json)));
          }
          // Check if the content has been modified
          if (savedMailer.body_json && originalTemplateBlocks) {
            const isModified = JSON.stringify(savedMailer.body_json) !== JSON.stringify(originalTemplateBlocks);
            setIsTemplateModified(isModified);
          }
        }
      }
      
      message.info('Loaded saved campaign data');
    } catch (err) {
      console.error('Failed to load saved campaign:', err);
      message.error('Failed to load saved campaign data');
    }
  };

  const fetchTemplates = async () => {
    try {
      // Fetch templates from the EmailTemplate module
      const res = await dynamicApi.getAll('/email-template/templates/');
      setTemplates(res.data || []);
      if (res.data && res.data.length === 0) {
        message.info('No email templates found. Create a template first.');
      }
    } catch (err) {
      console.error('Failed to load templates:', err);
      message.error('Failed to load templates');
    }
  };

  const fetchMailingLists = async () => {
    setLoadingMailingLists(true);
    try {
      const res = await dynamicApi.getAll('/api/email_marketing/mailing_lists/');
      setMailingLists(res.data || []);
      if (res.data && res.data.length === 0) {
        message.info('No mailing lists found. Create a mailing list first.');
      }
    } catch (err) {
      console.error('Failed to load mailing lists:', err);
      message.error('Failed to load mailing lists');
    } finally {
      setLoadingMailingLists(false);
    }
  };

  const handleTemplateSelect = (templateId) => {
    const template = templates.find(t => t.id === templateId) || null;
    setSelectedTemplate(template);

    if (template) {
      setMailSubject(template.subject || '');

      // COPY the template content, don't reference it directly
      if (Array.isArray(template.blocks) && template.blocks.length > 0) {
        // Deep copy the blocks to ensure template integrity
        const copiedBlocks = JSON.parse(JSON.stringify(template.blocks));
        setMailBlocks(copiedBlocks);
        setOriginalTemplateBlocks(JSON.parse(JSON.stringify(template.blocks))); // Store original for reset
        setIsTemplateModified(false);
        setShouldResetBuilder(false);
        message.success(`Template "${template.name}" loaded successfully! You can now edit this copy without affecting the original template.`);
      } else if (Array.isArray(template.body_json) && template.body_json.length > 0) {
        // Fallback for older template format
        const copiedBlocks = JSON.parse(JSON.stringify(template.body_json));
        setMailBlocks(copiedBlocks);
        setOriginalTemplateBlocks(JSON.parse(JSON.stringify(template.body_json))); // Store original for reset
        setIsTemplateModified(false);
        setShouldResetBuilder(false);
        message.success(`Template "${template.name}" loaded successfully! You can now edit this copy without affecting the original template.`);
      } else {
        message.warning(`Template "${template.name}" has no content to load.`);
      }
    } else {
      setMailSubject('');
      setOriginalTemplateBlocks(null);
      setIsTemplateModified(false);
      setShouldResetBuilder(false);
      message.info('Template deselected. You can continue editing your current design.');
    }
  };

  // Reset to original template content
  const resetToTemplate = () => {
    if (selectedTemplate && originalTemplateBlocks) {
      const resetBlocks = JSON.parse(JSON.stringify(originalTemplateBlocks));
      setMailBlocks(resetBlocks);
      setIsTemplateModified(false);
      message.success('Reset to original template content');
    } else {
      message.warning('No original template content to reset to');
    }
  };

  // Save current content as a new template
  const saveAsNewTemplate = async () => {
    if (!mailSubject.trim()) {
      message.warning('Please enter a subject for the new template');
      return;
    }

    let currentBlocks = mailBlocks;
    if (builderRef.current && builderRef.current.getBlocks) {
      currentBlocks = builderRef.current.getBlocks();
    }

    if (!currentBlocks || currentBlocks.length === 0) {
      message.warning('Please design your email before saving as template');
      return;
    }

    try {
      const newTemplateName = selectedTemplate 
        ? `${selectedTemplate.name} - Copy` 
        : `Template ${new Date().toLocaleDateString()}`;

      const templateData = {
        name: newTemplateName,
        subject: mailSubject,
        blocks: currentBlocks,
        template_type: 'marketing',
        description: `Based on ${selectedTemplate ? selectedTemplate.name : 'custom design'}`
      };

      const res = await dynamicApi.create('/email-template/templates/', templateData);
      
      if (res.data) {
        message.success('Saved as new template successfully!');
        // Refresh templates list
        await fetchTemplates();
      } else {
        message.error('Failed to save as new template');
      }
    } catch (err) {
      console.error('Failed to save as new template:', err);
      message.error('Failed to save as new template');
    }
  };

  // Check if template has been modified
  const checkTemplateModification = (newBlocks) => {
    if (selectedTemplate && originalTemplateBlocks) {
      const isModified = JSON.stringify(newBlocks) !== JSON.stringify(originalTemplateBlocks);
      setIsTemplateModified(isModified);
    }
  };

  const handleSave = async (data) => {
    try {
      // Save to mailing_mailing table using only body_json
      const mailingData = {
        subject: mailSubject,
        email_from: 'Your Company Name', // This will be updated with SMTP config
        body_json: data.blocks,
        state: 'draft',
        mailing_domain: selectedMailingLists.map(list => list.id).join(','), // Store selected list IDs
      };
              const res = await dynamicApi.create('/api/email_marketing/mailing_mailing/', mailingData);
      message.success('Email saved successfully');
      setHasUnsavedChanges(false);
      return res;
    } catch (err) {
      console.error('Failed to save email:', err);
      message.error('Failed to save email');
      throw err;
    }
  };

  const handleInsertTag = (tag) => {
    if (builderRef.current && builderRef.current.insertMergeTag) {
      builderRef.current.insertMergeTag(tag);
      setMergeTagPanelVisible(false);
      message.success('Tag inserted!');
    }
  };

  // Update recipients when mailing lists change
  const handleMailingListSelect = async (listIds) => {
    setSelectedMailingListIds(listIds);
    const selectedLists = mailingLists.filter(l => listIds.includes(l.id));
    setSelectedMailingLists(selectedLists);
    
    if (selectedLists.length === 0) {
      setRecipients([]);
      return;
    }
    
    setLoadingEmails(true);
    // Fetch email addresses for all selected lists
    const allEmails = [];
    const emailDetails = []; // For debugging - shows which emails come from which list
    
    for (const list of selectedLists) {
      try {
        const res = await dynamicApi.getAll(`/api/email_marketing/mailing_lists/${list.id}/contacts/emails`);
        if (res.data && res.data.emails) {
          allEmails.push(...res.data.emails);
          emailDetails.push({
            listName: list.name,
            listId: list.id,
            emails: res.data.emails,
            count: res.data.emails.length
          });
        }
      } catch (err) {
        console.error(`Failed to fetch emails for list ${list.name}:`, err);
        message.error(`Failed to fetch emails for list ${list.name}`);
      }
    }
    
    // Remove duplicates and set recipients
    const uniqueEmails = [...new Set(allEmails)];
    setRecipients(uniqueEmails);
    setEmailBreakdown(emailDetails);
    setLoadingEmails(false);
    
    // Debug logging - shows exactly which emails come from which lists
    console.log('📧 Email Distribution by List:', emailDetails);
    console.log('📧 Total Unique Recipients:', uniqueEmails.length);
    console.log('📧 All Recipients:', uniqueEmails);
  };

  // Save draft to mailing_mailing table
  const saveDraft = async () => {
    console.log('Save button clicked!');
    try {
      // Always get the latest blocks from the builder
      let latestBlocks = mailBlocks;
      let htmlContent = '';
      if (builderRef.current && builderRef.current.getBlocks) {
        latestBlocks = builderRef.current.getBlocks();
        setMailBlocks(latestBlocks); // keep state in sync
      }
      if (builderRef.current && builderRef.current.getHtmlContent) {
        htmlContent = builderRef.current.getHtmlContent();
      }
      // Debug: Log the generated HTML content before saving
      console.log('[DEBUG] body_html to be sent:', htmlContent);
      if (!latestBlocks || latestBlocks.length === 0) {
        message.warning('Please design your email before saving');
        return;
      }
      if (!mailSubject.trim()) {
        message.warning('Please enter an email subject before saving');
        return;
      }
      // Only require mailing lists on create
      if (!(mailer && mailer.id) && selectedMailingListIds.length === 0) {
        message.warning('Please select at least one mailing list');
        return;
      }
      const mailingData = {
        subject: mailSubject,
        email_from: 'Your Company Name',
        body_json: latestBlocks,
        body_html: htmlContent,
        state: 'draft',
        mailing_domain: selectedMailingLists.map(list => list.id).join(','),
        selected_mailing_lists: selectedMailingListIds,
        // Enhanced template attribution
        ...(selectedTemplate ? { 
          template_id: selectedTemplate.id, 
          template_name: selectedTemplate.name,
          is_template_copy: true,
          template_modified: isTemplateModified,
          created_from_template: true
        } : {})
      };
      let res;
      if (mailer && mailer.id) {
        // Update existing campaign
        res = await dynamicApi.update('/email_marketing/mailing_mailing', mailer.id, mailingData);
        message.success('Campaign updated successfully!');
        setHasUnsavedChanges(false);
      } else {
        // Create new campaign
        res = await dynamicApi.create('/api/email_marketing/mailing_mailing/', mailingData);
        message.success('Email saved as draft successfully!');
      }
      if (res.data) {
        setHasUnsavedChanges(false);
        return res;
      } else {
        message.error('Failed to save draft');
      }
    } catch (err) {
      console.error('Failed to save draft:', err);
      message.error('Failed to save draft');
      throw err;
    }
  };

  // Check SMTP status on component mount
  const checkSmtpStatus = async () => {
    try {
      const res = await dynamicApi.getAll('/api/email_marketing/emails/smtp-status');
      setSmtpStatus(res.data);
      if (!res.data?.configured) {
        message.warning('SMTP is not configured. Please configure SMTP settings to send emails.');
      }
    } catch (err) {
      console.error('Failed to check SMTP status:', err);
      setSmtpStatus({ configured: false, message: 'Failed to check SMTP status' });
      message.warning('Unable to check SMTP status. Please ensure SMTP is configured.');
    }
  };

  // Send email functionality using mailing_mailing
  const sendEmail = async () => {
    console.log('sendEmail function called');
    console.log('Current state:', {
      mailSubject,
      recipients: recipients.length,
      smtpStatus,
      mailBlocks: mailBlocks.length,
      isEditingSavedCampaign,
      selectedTemplate
    });
    
    // Always get the latest blocks from the builder
    let latestBlocks = mailBlocks;
    let htmlContent = '';
    if (builderRef.current && builderRef.current.getBlocks) {
      latestBlocks = builderRef.current.getBlocks();
      console.log('Latest blocks from builder:', latestBlocks);
    }
    if (builderRef.current && builderRef.current.getHtmlContent) {
      htmlContent = builderRef.current.getHtmlContent();
      console.log('HTML content from builder length:', htmlContent.length);
    }
    
    // Debug: Log the generated HTML content before sending
    console.log('[DEBUG] body_html to be sent:', htmlContent);
    
    // Validation checks with detailed logging
    if (!latestBlocks || latestBlocks.length === 0) {
      console.error('❌ No email content blocks found');
      message.error('Please design your email before sending');
      return;
    }
    
    if (recipients.length === 0) {
      console.error('❌ No recipients found');
      message.error('Please select at least one mailing list');
      return;
    }
    
    if (!mailSubject.trim()) {
      console.error('❌ No subject found');
      message.error('Please enter an email subject');
      return;
    }
    
    if (!smtpStatus?.configured) {
      console.error('❌ SMTP not configured');
      message.error('SMTP is not configured. Please configure SMTP settings first.');
      return;
    }
    
    console.log('✅ All validations passed, proceeding with send...');
    setSending(true);
    
    try {
      const mailingData = {
        subject: mailSubject,
        email_from: 'Your Company Name',
        body_json: latestBlocks,
        body_html: htmlContent,
        state: 'draft',
        mailing_domain: selectedMailingLists.map(list => list.id).join(','),
        // Enhanced template attribution
        ...(selectedTemplate ? { 
          template_id: selectedTemplate.id, 
          template_name: selectedTemplate.name,
          is_template_copy: true,
          template_modified: isTemplateModified,
          created_from_template: true
        } : {})
      };
      
      console.log('📤 Saving mailing data:', mailingData);
      
      let saveRes;
      if (isEditingSavedCampaign && mailer && mailer.id) {
        // Update existing campaign
        console.log('🔄 Updating existing mailing:', mailer.id);
        saveRes = await dynamicApi.update('/email_marketing/mailing_mailing', mailer.id, mailingData);
      } else {
        // Create new campaign
        console.log('🆕 Creating new mailing');
        saveRes = await dynamicApi.create('/api/email_marketing/mailing_mailing/', mailingData);
      }
      
      console.log('💾 Save response:', saveRes);
      
      if (saveRes.data) {
        const sendData = {
          mailing_id: saveRes.data.id,
          recipients: recipients,
          from_name: 'Your Company Name',
          body_html: htmlContent  // Include HTML content in send request
        };
        
        console.log('📧 Sending email with data:', sendData);
        
        const sendRes = await dynamicApi.create(`/api/email_marketing/mailing_mailing/${saveRes.data.id}/send`, sendData);
        console.log('📤 Send response:', sendRes);
        
        if (sendRes.data.success) {
          message.success(`✅ ${sendRes.data.message}`);
        } else {
          message.warning(`⚠️ ${sendRes.data.message}`);
          if (sendRes.data.failed_emails.length > 0) {
            console.log('Failed emails:', sendRes.data.failed_emails);
          }
        }
      } else {
        console.error('❌ No data in save response');
        message.error('Failed to save mailing before sending');
      }
    } catch (err) {
      console.error('❌ Email sending error:', err);
      console.error('Error details:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status,
        config: err.config
      });
      
      // Show more specific error messages
      if (err.response?.status === 400) {
        message.error(`Bad request: ${err.response.data?.detail || err.message}`);
      } else if (err.response?.status === 404) {
        message.error('Mailing not found. Please save the mailing first.');
      } else if (err.response?.status === 500) {
        message.error(`Server error: ${err.response.data?.detail || err.message}`);
      } else {
        message.error(err.response?.data?.detail || 'Failed to send emails');
      }
    } finally {
      setSending(false);
    }
  };

  // Save as template functionality
  const saveAsTemplate = async () => {
    try {
      // Only save body_json
      let builderBlocks = [];
      if (builderRef.current && builderRef.current.getBlocks) {
        builderBlocks = builderRef.current.getBlocks();
      }
      const templateName = prompt('Enter template name:');
      if (!templateName) return;
      const templateData = {
        name: templateName,
        subject: mailSubject,
        body_json: builderBlocks,
      };
      const res = await dynamicApi.create('/api/email_marketing/email_templates/', templateData);
      if (res.data) {
        message.success(`Template '${templateName}' saved successfully!`);
        fetchTemplates(); // Refresh template list
      } else {
        message.error('Failed to save template');
      }
    } catch (err) {
      console.error('Failed to save template:', err);
      message.error('Failed to save template');
    }
  };

  // Add debug tracking function
  const debugTracking = async (campaignId) => {
    try {
      const res = await dynamicApi.create('/api/email_marketing/api', {
        action: 'debug_tracking',
        campaign_id: campaignId
      });
      
      if (res.data.success) {
        console.log('Debug Tracking Info:', res.data.data);
        
        // Show debug info in a modal or alert
        const debugInfo = res.data.data;
        let debugText = `Campaign: ${debugInfo.campaign.name}\n`;
        debugText += `Subject: ${debugInfo.campaign.subject}\n`;
        debugText += `Total Sent: ${debugInfo.campaign.total_sent}\n`;
        debugText += `Total Opens: ${debugInfo.campaign.total_opens}\n`;
        debugText += `Total Clicks: ${debugInfo.campaign.total_clicks}\n\n`;
        debugText += 'Individual Recipients:\n';
        
        debugInfo.sends.forEach(send => {
          debugText += `\n📧 ${send.recipient_email}\n`;
          debugText += `   Tracking ID: ${send.tracking_id}\n`;
          debugText += `   Sent: ${send.sent_at}\n`;
          debugText += `   Opened: ${send.opened ? '✅ ' + send.opened_at : '❌'}\n`;
          debugText += `   Clicked: ${send.clicked ? '✅ ' + send.clicked_at : '❌'}\n`;
          if (send.user_agent) {
            debugText += `   User Agent: ${send.user_agent}\n`;
          }
          if (send.ip_address) {
            debugText += `   IP: ${send.ip_address}\n`;
          }
          if (!send.opened) {
            debugText += `   [Test: Click to simulate open]\n`;
          }
        });
        
        alert(debugText);
      } else {
        message.error('Failed to get debug info: ' + res.data.message);
      }
    } catch (err) {
      console.error('Failed to get debug info:', err);
      message.error('Failed to get debug info');
    }
  };

  // Add manual test tracking function
  const testTracking = async (trackingId) => {
    try {
      // Simulate opening the email by calling the tracking endpoint
      const res = await fetch(`/email_marketing/api`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'track_open',
          tracking_id: trackingId
        })
      });
      
      const result = await res.json();
      if (result.success) {
        message.success('Test tracking successful! Refresh analytics to see the update.');
        // Refresh analytics after a short delay
        setTimeout(() => {
          if (currentCampaign) {
            fetchMailingAnalytics(currentCampaign.id);
          }
        }, 1000);
      } else {
        message.error('Test tracking failed: ' + result.message);
      }
    } catch (err) {
      console.error('Test tracking error:', err);
      message.error('Test tracking failed');
    }
  };

  // Debug function to log when blocks change
  const handleBlocksChange = (blocks) => {
    console.log('📧 Builder blocks updated:', blocks.length, 'blocks');
    setMailBlocks(blocks);
    setHasUnsavedChanges(true);
    
    // Check if template has been modified
    checkTemplateModification(blocks);
  };

  const renderMailBodyContent = () => {
    return (
      <div className="w-full" style={{ paddingLeft: 0, paddingRight: 0, marginLeft: 0, marginRight: 0 }}>
        <div className="flex gap-4 mb-4">
          <div style={{ flex: 1 }}>
            <label className="block text-sm font-medium text-gray-700 mb-2">Mailing Lists:</label>
            <Select
              mode="multiple"
              placeholder={loadingMailingLists ? "Loading mailing lists..." : "Select mailing lists"}
              value={selectedMailingListIds}
              onChange={handleMailingListSelect}
              style={{ width: '100%' }}
              loading={loadingMailingLists}
              disabled={loadingMailingLists}
            >
              {mailingLists.map(list => (
                <Option key={list.id} value={list.id}>
                  {list.name} ({list.contact_count || 0} contacts)
                </Option>
              ))}
            </Select>
            {loadingEmails && (
              <div className="mt-2 text-sm text-blue-600">
                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600 inline-block mr-1"></div>
                Loading email addresses...
              </div>
            )}
            {recipients.length > 0 && !loadingEmails && (
              <div className="mt-2">
                <div className="text-sm text-gray-600 mb-2">
                  Total recipients: {recipients.length} emails
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="text-xs font-semibold text-blue-800 mb-2">📧 Email Breakdown by List:</div>
                  {emailBreakdown.map((list, index) => (
                    <div key={index} className="text-xs text-blue-700 mb-1">
                      <span className="font-medium">{list.listName}:</span> {list.count} emails
                      {list.emails.length <= 3 && (
                        <span className="text-blue-600 ml-1">({list.emails.join(', ')})</span>
                      )}
                      {list.emails.length > 3 && (
                        <span className="text-blue-600 ml-1">({list.emails.slice(0, 3).join(', ')}...)</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {mailingLists.length === 0 && !loadingMailingLists && (
              <div className="mt-2 text-sm text-orange-600">
                No mailing lists found. Please create mailing lists first.
              </div>
            )}
          </div>
          <div style={{ flex: 1 }}>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email Template</label>
            <div className="flex gap-2 items-end">
              <Select
                value={selectedTemplate ? selectedTemplate.id : undefined}
                onChange={handleTemplateSelect}
                placeholder="Select an email template"
                style={{ width: 300 }}
                size="middle"
                showSearch
                optionFilterProp="children"
                allowClear
              >
                {templates.map(template => (
                  <Option key={template.id} value={template.id}>{template.name}</Option>
                ))}
              </Select>
              {selectedTemplate && (
                <Button 
                  size="small" 
                  onClick={() => handleTemplateSelect(null)}
                  style={{ marginBottom: 1 }}
                >
                  Clear Template
                </Button>
              )}
              {!selectedTemplate && mailBlocks.length > 0 && (
                <Button 
                  size="small" 
                  onClick={() => {
                    setMailBlocks([]);
                    setShouldResetBuilder(true);
                    message.info('Builder cleared. You can now start with a blank design.');
                  }}
                  style={{ marginBottom: 1 }}
                >
                  Start Blank
                </Button>
              )}
            </div>
            {!selectedTemplate && mailBlocks.length === 0 && (
              <div className="mt-2 text-sm text-gray-600">
                💡 Select a template to load pre-designed content, or start building from scratch
              </div>
            )}
            {selectedTemplate && (
              <div className="mt-2 text-sm text-green-600">
                ✅ Template "{selectedTemplate.name}" loaded. You can modify it as needed.
              </div>
            )}
            
            {/* Template Attribution and Management */}
            {selectedTemplate && (
              <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-medium text-blue-800">
                    📋 Template: {selectedTemplate.name}
                  </div>
                  {isTemplateModified && (
                    <span className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded">
                      Modified
                    </span>
                  )}
                </div>
                
                <div className="text-xs text-blue-700 mb-3">
                  Based on template "{selectedTemplate.name}". Your changes won't affect the original template.
                </div>
                
                <div className="flex gap-2">
                  {isTemplateModified && (
                    <Button 
                      size="small" 
                      onClick={resetToTemplate}
                      style={{ fontSize: '11px' }}
                    >
                      Reset to Original
                    </Button>
                  )}
                  <Button 
                    size="small" 
                    onClick={saveAsNewTemplate}
                    style={{ fontSize: '11px' }}
                  >
                    Save as New Template
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
        
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Subject:</label>
          <input
            type="text"
            value={mailSubject}
            onChange={(e) => setMailSubject(e.target.value)}
            placeholder="Enter email subject..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <Button onClick={() => setMergeTagPanelVisible(v => !v)} style={{ marginRight: 8 }}>
            {mergeTagPanelVisible ? 'Hide Merge Tags' : 'Show Merge Tags'}
          </Button>
          <Button type="primary" onClick={() => {
            // Fetch latest blocks from builder before showing preview
            let latestBlocks = mailBlocks;
            let htmlContent = '';
            if (builderRef.current && builderRef.current.getBlocks) {
              latestBlocks = builderRef.current.getBlocks();
            }
            if (builderRef.current && builderRef.current.getHtmlContent) {
              htmlContent = builderRef.current.getHtmlContent();
            }
            setMailBlocks(latestBlocks);
            setShowPreview(true);
          }} style={{ marginRight: 8 }}>
            Preview
          </Button>
          <Button onClick={saveAsTemplate} disabled={!selectedTemplate} style={{ marginRight: 8 }}>
            Save as Template
          </Button>
        </div>
        
        {/* Email Sending Requirements Info */}
        {/* <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
          <h4 className="text-sm font-semibold text-blue-800 mb-2">📧 Email Sending Requirements:</h4>
          <ul className="text-xs text-blue-700 space-y-1">
            <li>✅ SMTP Configuration: {smtpStatus?.configured ? 'Configured' : 'Not configured'}</li>
            <li>✅ Email Template: {selectedTemplate ? 'Selected' : 'Not selected'}</li>
            <li>✅ Mailing List: {recipients.length > 0 ? `${recipients.length} recipients` : 'Not selected'}</li>
            <li>✅ Subject Line: {mailSubject.trim() ? 'Entered' : 'Not entered'}</li>
          </ul>
          {!smtpStatus?.configured && (
            <p className="text-xs text-red-600 mt-2">
              ⚠️ Please configure SMTP settings in Admin → Email SMTP before sending emails.
            </p>
          )}
        </div> */}
        {mergeTagPanelVisible && (
          <MergeTagManager
            onInsertTag={handleInsertTag}
            onMergeTagDragStart={setMergeTagDrag}
            onMergeTagDragEnd={() => setMergeTagDrag(null)}
          />
        )}
        <Builder
          ref={builderRef}
          mode="edit"
          template={selectedTemplate || undefined}
          existingBlocks={
            // If editing a saved campaign, use its blocks
            mailer && mailer.id ? mailBlocks :
            // If a template is selected, use its blocks
            selectedTemplate && selectedTemplate.body_json ? selectedTemplate.body_json :
            // If should reset, use empty array
            shouldResetBuilder ? [] :
            // Otherwise, use current mailBlocks (could be empty or user's design)
            mailBlocks
          }
          onSave={({ blocks }) => handleBlocksChange(blocks)}
          onBlocksChange={handleBlocksChange}
          mergeTagDrag={mergeTagDrag}
          className="hide-builder-actions"
        />
      </div>
    );
  };

  // Get summary stats
  const getSummaryStats = () => {
    return summaryStats;
  };

  return (
    <div className="min-h-screen py-8" style={{ background: 'white', padding: 0, margin: 0 }}>
      <div className="w-full" style={{ padding: 0, margin: 0 }}>
        <div className="bg-white w-full" style={{ padding: 0, margin: 0, borderRadius: 0, boxShadow: 'none' }}>
          {/* Back to Mailings Link */}
          <div className="mb-4">
            <button onClick={onClose} className="flex items-center text-gray-700 hover:text-green-900 font-semibold text-sm">
              <ArrowLeft size={18} className="mr-1" /> Back to Mailings
            </button>
          </div>
          
          {/* Header */}
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Email Campaign</h2>
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                smtpStatus?.configured 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-red-100 text-red-800'
              }`}>
                <div className={`w-2 h-2 rounded-full mr-1 ${
                  smtpStatus?.configured ? 'bg-green-400' : 'bg-red-400'
                }`}></div>
                SMTP {smtpStatus?.configured ? 'Ready' : 'Not Configured'}
              </span>
            </div>
          </div>
          
          {/* Status Info */}
          {/* <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="flex items-center">
                <span className={`w-2 h-2 rounded-full mr-2 ${
                  selectedTemplate || isEditingSavedCampaign ? 'bg-green-400' : mailBlocks.length > 0 ? 'bg-blue-400' : 'bg-gray-300'
                }`}></span>
                Template: {selectedTemplate ? `Selected (${selectedTemplate.name})` : isEditingSavedCampaign ? 'Saved Content' : mailBlocks.length > 0 ? 'Custom Design' : 'Not Selected'}
              </div>
              <div className="flex items-center">
                <span className={`w-2 h-2 rounded-full mr-2 ${
                  recipients.length > 0 ? 'bg-green-400' : 'bg-gray-300'
                }`}></span>
                Recipients: {recipients.length} emails
              </div>
              <div className="flex items-center">
                <span className={`w-2 h-2 rounded-full mr-2 ${
                  mailSubject.trim() ? 'bg-green-400' : 'bg-gray-300'
                }`}></span>
                Subject: {mailSubject.trim() ? 'Set' : 'Not Set'}
              </div>
              <div className="flex items-center">
                <span className={`w-2 h-2 rounded-full mr-2 ${
                  smtpStatus?.configured ? 'bg-green-400' : 'bg-red-400'
                }`}></span>
                SMTP: {smtpStatus?.configured ? 'Ready' : 'Not Ready'}
              </div>
              <div className="flex items-center">
                <span className={`w-2 h-2 rounded-full mr-2 ${
                  hasUnsavedChanges ? 'bg-orange-400' : 'bg-gray-300'
                }`}></span>
                Changes: {hasUnsavedChanges ? 'Unsaved' : 'Saved'}
              </div>
            </div>
          </div> */}
          
          {/* Debug Panel - Only show in development */}
          {process.env.NODE_ENV === 'development' && (
            <div className="bg-gray-100 border border-gray-300 rounded-lg p-4 mb-4 text-xs">
              <h4 className="font-semibold mb-2">🔧 Debug Info</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <div>
                  <span className="font-medium">Subject:</span> 
                  <span className={`ml-1 ${mailSubject.trim() ? 'text-green-600' : 'text-red-600'}`}>
                    {mailSubject.trim() ? '✓ Set' : '✗ Missing'}
                  </span>
                </div>
                <div>
                  <span className="font-medium">Content:</span> 
                  <span className={`ml-1 ${mailBlocks.length > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {mailBlocks.length > 0 ? `✓ ${mailBlocks.length} blocks` : '✗ No content'}
                  </span>
                </div>
                <div>
                  <span className="font-medium">Recipients:</span> 
                  <span className={`ml-1 ${recipients.length > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {recipients.length > 0 ? `✓ ${recipients.length} emails` : '✗ No recipients'}
                  </span>
                </div>
                <div>
                  <span className="font-medium">SMTP:</span> 
                  <span className={`ml-1 ${smtpStatus?.configured ? 'text-green-600' : 'text-red-600'}`}>
                    {smtpStatus?.configured ? '✓ Configured' : '✗ Not configured'}
                  </span>
                </div>
                <div>
                  <span className="font-medium">Template:</span> 
                  <span className={`ml-1 ${selectedTemplate ? 'text-green-600' : 'text-gray-600'}`}>
                    {selectedTemplate ? `✓ ${selectedTemplate.name}` : 'None selected'}
                  </span>
                </div>
                <div>
                  <span className="font-medium">Saved Campaign:</span> 
                  <span className={`ml-1 ${isEditingSavedCampaign ? 'text-green-600' : 'text-gray-600'}`}>
                    {isEditingSavedCampaign ? '✓ Editing' : 'New campaign'}
                  </span>
                </div>
                <div>
                  <span className="font-medium">Send Button:</span> 
                  <span className={`ml-1 ${sending || (!selectedTemplate && !isEditingSavedCampaign && mailBlocks.length === 0) || recipients.length === 0 || !smtpStatus?.configured ? 'text-red-600' : 'text-green-600'}`}>
                    {sending ? '⏳ Sending...' : 
                     (!selectedTemplate && !isEditingSavedCampaign && mailBlocks.length === 0) ? '❌ No content' :
                     recipients.length === 0 ? '❌ No recipients' :
                     !smtpStatus?.configured ? '❌ No SMTP' : '✅ Ready'}
                  </span>
                </div>
                <div>
                  <span className="font-medium">Sending State:</span> 
                  <span className={`ml-1 ${sending ? 'text-orange-600' : 'text-gray-600'}`}>
                    {sending ? '⏳ True' : 'False'}
                  </span>
                </div>
              </div>
            </div>
          )}
          
          {/* Action Bar: Buttons left, Stages right */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
            {/* Left: Action Buttons */}
            <div className="flex items-center gap-2 mb-2 md:mb-0">
              <button 
                className={`flex items-center font-bold px-2 py-1 rounded-md shadow transition text-xs ${
                  hasUnsavedChanges 
                    ? 'bg-orange-600 hover:bg-orange-700 text-white' 
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
                onClick={saveDraft}
                disabled={
                  !mailSubject.trim() ||
                  ((!(mailer && mailer.id)) && selectedMailingListIds.length === 0) ||
                  (mailer && mailer.id && !hasUnsavedChanges)
                }
              >
                <SaveOutlined size={14} className="mr-1" /> {mailer && mailer.id ? 'UPDATE' : 'SAVE'}
              </button>
              <button 
                className="flex items-center bg-green-800 hover:bg-green-900 text-white font-bold px-2 py-1 rounded-md shadow transition text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => {
                  console.log('Send button clicked');
                  sendEmail();
                }}
                disabled={sending || (!selectedTemplate && !isEditingSavedCampaign && mailBlocks.length === 0) || recipients.length === 0 || !smtpStatus?.configured}
                title={
                  sending ? 'Sending emails...' :
                  (!selectedTemplate && !isEditingSavedCampaign && mailBlocks.length === 0) ? 'Please design your email first' :
                  recipients.length === 0 ? 'Please select mailing lists' :
                  !smtpStatus?.configured ? 'Please configure SMTP settings' :
                  'Send email campaign'
                }
              >
                {sending ? (
                  <>
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
                    SENDING...
                  </>
                ) : (
                  <>
                    <Send size={14} className="mr-1" /> SEND
                  </>
                )}
              </button>
              <button className="flex items-center bg-white border border-gray-300 text-gray-700 font-bold px-2 py-1 rounded-md shadow-sm hover:bg-gray-100 transition text-xs">
                <Clock size={14} className="mr-1" /> SCHEDULE
              </button>
              <button className="flex items-center bg-white border border-gray-300 text-gray-700 font-bold px-2 py-1 rounded-md shadow-sm hover:bg-gray-100 transition text-xs">
                <Eye size={14} className="mr-1" /> TEST
              </button>
            </div>
            {/* Right: Stages Stepper */}
            <div className="flex items-center gap-0 md:gap-2 w-full md:w-auto justify-start md:justify-end mt-2 md:mt-0">
              {stages.map((stage, idx) => (
                <React.Fragment key={stage.label}>
                  <span
                    className={`font-semibold text-xs select-none transition px-1 md:px-2
                      ${idx === currentStage ? 'text-green-800 font-bold' : 'text-gray-500'}`}
                  >
                    {stage.label}
                  </span>
                  {idx < stages.length - 1 && (
                    <ChevronRight size={16} className="text-gray-300 mx-1" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
          {/* Summary Trackers: Fill horizontally */}
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 mb-6">
            {getSummaryStats().map((stat, idx) => (
              <div
                key={stat.label}
                className="flex flex-col items-center justify-center bg-white rounded-md shadow-sm px-3 py-1 border border-gray-100 w-full"
              >
                <div className="flex items-center gap-1 mb-0.5">
                  {stat.icon}
                  <span className="font-bold text-sm text-gray-800">{stat.value}</span>
                  {typeof stat.percent === 'number' && (
                    <span className="ml-1 text-xs text-gray-500 font-semibold">{stat.percent}%</span>
                  )}
                </div>
                <span className="text-[10px] text-gray-600 font-semibold">{stat.label}</span>
              </div>
            ))}
          </div>
          {/* Update the campaign info section */}
          {/* {currentCampaign && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
              <h4 className="text-sm font-semibold text-green-800 mb-2">📊 Active Campaign: {currentCampaign.name}</h4>
              <p className="text-xs text-green-700">
                Sent: {currentCampaign.sent_at ? new Date(currentCampaign.sent_at).toLocaleString() : 'N/A'} | 
                ID: {currentCampaign.id} | 
                Real-time analytics enabled
              </p>
            </div>
          )} */}
          {/* Add welcome message when no campaigns exist */}
          {/* {allCampaigns.length === 0 && !loading && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-4 text-center">
              <div className="text-blue-600 mb-2">
                <Mail size={48} className="mx-auto" />
              </div>
              <h3 className="text-lg font-semibold text-blue-800 mb-2">Welcome to Email Marketing!</h3>
              <p className="text-blue-700 mb-4">
                You haven't sent any campaigns yet. Create your first email campaign to get started.
              </p>
              <div className="text-sm text-blue-600">
                <p>✅ Save drafts to work on campaigns over time</p>
                <p>📊 Track opens, clicks, and replies</p>
                <p>📈 View detailed analytics for each campaign</p>
              </div>
            </div>
          )} */}
          {/* Tabs */}
          {/* <div className="border-b border-gray-200 px-2 md:px-8 mb-2">
            <div className="flex space-x-2 md:space-x-6">
              {tabs.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-5 py-2 text-sm font-semibold transition relative ${
                    activeTab === tab.key
                      ? 'text-green-800 border-b-2 border-green-800'
                      : 'text-gray-600 hover:text-green-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div> */}
          {/* Show mail body content directly without tabs */}
          <div className="px-2 md:px-8 py-6">
            {renderMailBodyContent()}
          </div>
          
          <Modal
            title="Preview Email"
            open={showPreview}
            onCancel={() => setShowPreview(false)}
            footer={null}
            width={800}
          >
            <EmailPreview blocks={mailBlocks} />
          </Modal>
        </div>
      </div>
    </div>
  );
};

export default MailerForm;