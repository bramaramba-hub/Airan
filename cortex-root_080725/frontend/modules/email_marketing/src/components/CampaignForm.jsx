import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Save, Calendar, Settings, TestTube, CheckCircle, User, Tag, Mail, Star, DollarSign, FileText, Trash2, Copy, Eye, MousePointer, MessageSquare, AlertTriangle, TrendingUp, Users, Plus, Clock, GitBranch, Play, Pause, Zap, Info } from 'lucide-react';
import { Builder } from '../../../../shared/emailTemplate';
import { dynamicApi } from '../../../../src/services/dynamicApi';
import { Select } from 'antd';
import { message } from 'antd';
import ReactFlow, { MiniMap, Controls, Background, applyNodeChanges, applyEdgeChanges } from 'reactflow';
import 'reactflow/dist/style.css';
import { Collapse, Button, Input, Modal, Tooltip } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import axios from 'axios';
import AutomationStepCard from './AutomationStepCard';
import { saveAutomationFlow } from '../services/automationService';

const STAGE_OPTIONS = [
  { value: 1, label: 'Draft' },
  { value: 2, label: 'Active' },
  { value: 3, label: 'Completed' },
  { value: 4, label: 'Cancelled' }
];

const COLOR_OPTIONS = [
  { value: 1, label: 'Blue', color: '#3B82F6' },
  { value: 2, label: 'Green', color: '#10B981' },
  { value: 3, label: 'Purple', color: '#8B5CF6' },
  { value: 4, label: 'Orange', color: '#F59E0B' },
  { value: 5, label: 'Red', color: '#EF4444' }
];

const AB_TESTING_WINNER_OPTIONS = [
  { value: 'manual', label: 'Manual Selection' },
  { value: 'automatic', label: 'Automatic Selection' },
  { value: 'opens', label: 'Most Opens' },
  { value: 'clicks', label: 'Most Clicks' },
  { value: 'conversions', label: 'Most Conversions' }
];

const STAGES_BAR = ['NEW', 'SCHEDULE', 'DESIGN', 'SENT'];

const CONDITIONAL_ACTIONS = [
  'send_if_opened',
  'send_if_clicked',
  'send_if_not_opened',
  'send_if_not_clicked',
  'send_if_replied',
  'send_if_bounced',
];

const BRANCH_CONDITIONS = [
  { value: 'opened', label: 'If Opened' },
  { value: 'not_opened', label: 'If Not Opened' },
  { value: 'clicked', label: 'If Clicked' },
  { value: 'not_clicked', label: 'If Not Clicked' },
  { value: 'replied', label: 'If Replied' },
  { value: 'bounced', label: 'If Bounced' },
];

// Utility: formatDate for all subcomponents
function formatDate(dateString) {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString();
}

// Utility function to convert JSON blocks to HTML
const convertBlocksToHtml = (blocks) => {
  if (!blocks || !Array.isArray(blocks) || blocks.length === 0) {
    return '';
  }
  
  return blocks.map(block => {
    switch (block.type) {
      case 'text':
        return `<div style="font-size:${block.fontSize || 16}px;color:${block.color || '#222'};text-align:${block.align || 'left'};font-family:${block.fontFamily || 'Arial, sans-serif'};font-weight:${block.bold ? 'bold' : 'normal'};font-style:${block.italic ? 'italic' : 'normal'};text-decoration:${block.underline ? 'underline' : 'none'};margin:12px 0;">${block.content || ''}</div>`;
      case 'image':
        return block.src ? `<img src="${block.src}" alt="${block.alt || ''}" style="max-width:100%;width:${block.width || 300}px;margin:12px 0;" />` : '';
      case 'button':
        return `<div style="margin:16px 0;"><a href="${block.url || '#'}" style="background:${block.color || '#1677ff'};color:${block.textColor || '#fff'};padding:8px 20px;border-radius:${block.borderRadius || 4}px;text-decoration:none;font-weight:${block.bold ? 'bold' : 500};font-family:${block.fontFamily || 'Arial, sans-serif'};font-size:${block.fontSize || 16}px;font-style:${block.italic ? 'italic' : 'normal'};text-decoration-line:${block.underline ? 'underline' : 'none'};display:inline-block;">${block.label || 'Button'}</a></div>`;
      case 'divider':
        return `<hr style="margin:18px 0;border:0;border-top:${block.lineWidth || 1}px solid ${block.lineColor || '#eee'};" />`;
      case 'table':
        if (!block.cells) return '';
        return `<table style="width:100%;border-collapse:collapse;margin:12px 0;">${
          block.cells.map(row => `<tr>${
            row.map(cell => cell.hidden ? '' : `<td style="font-family:${cell.fontFamily || 'Arial, sans-serif'};font-size:${cell.fontSize || 14}px;color:${cell.color || '#000'};text-align:${cell.align || 'left'};font-weight:${cell.bold ? 'bold' : 'normal'};font-style:${cell.italic ? 'italic' : 'normal'};text-decoration:${cell.underline ? 'underline' : 'none'};background:${cell.background || '#fff'};padding:8px;border:1px solid #ddd;">${cell.content || ''}${cell.image ? `<img src="${cell.image}" style="max-width:100%;max-height:60px;display:block;margin:4px 0;" />` : ''}${cell.link ? `<a href="${cell.link}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;">🔗</a>` : ''}</td>`).join('')
          }</tr>`).join('')
        }</table>`;
      default:
        return '';
    }
  }).join('');
};

// Enhanced stats with real data fetching
const useCampaignStats = (campaignId) => {
  const [stats, setStats] = useState([
    { label: 'Revenues', value: 0, icon: <DollarSign size={16} /> },
    { label: 'Quotations', value: 0, icon: <FileText size={16} /> },
    { label: 'Leads', value: 0, icon: <Star size={16} /> },
    { label: 'Mailings', value: 0, icon: <Mail size={16} /> },
    { label: 'Clicks', value: 0, icon: <CheckCircle size={16} /> },
  ]);

  useEffect(() => {
    if (campaignId) {
      fetchCampaignStats();
    }
  }, [campaignId]);

  const fetchCampaignStats = async () => {
    try {
      const response = await dynamicApi.get(`/email_marketing/tracking/analytics/${campaignId}`);
      
      // Add defensive checks for the response
      if (!response || !response.data) {
        console.warn('Invalid response from analytics endpoint:', response);
        return;
      }
      
      const analytics = response.data;
      
      // Ensure analytics is an object, not an array
      if (Array.isArray(analytics)) {
        console.warn('Analytics endpoint returned an array instead of an object:', analytics);
        return;
      }
      
      setStats([
        { label: 'Total Sent', value: analytics.total_sent || 0, icon: <Mail size={16} /> },
        { label: 'Delivered', value: (analytics.total_sent - analytics.total_bounces) || 0, icon: <CheckCircle size={16} /> },
        { label: 'Opens', value: analytics.total_opens || 0, icon: <Eye size={16} /> },
        { label: 'Clicks', value: analytics.total_clicks || 0, icon: <MousePointer size={16} /> },
        { label: 'Replies', value: analytics.total_replies || 0, icon: <MessageSquare size={16} /> },
      ]);
    } catch (error) {
      console.error('Failed to fetch campaign stats:', error);
      // Set default stats on error
      setStats([
        { label: 'Total Sent', value: 0, icon: <Mail size={16} /> },
        { label: 'Delivered', value: 0, icon: <CheckCircle size={16} /> },
        { label: 'Opens', value: 0, icon: <Eye size={16} /> },
        { label: 'Clicks', value: 0, icon: <MousePointer size={16} /> },
        { label: 'Replies', value: 0, icon: <MessageSquare size={16} /> },
      ]);
    }
  };

  return stats;
};

// Mailing Metrics Component
const MailingMetrics = ({ mailingId }) => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (mailingId) {
      fetchMailingMetrics();
    }
  }, [mailingId]);

  const fetchMailingMetrics = async () => {
    try {
      setLoading(true);
      // Fetch mailing-specific metrics
      const response = await dynamicApi.get(`/email_marketing/mailing_mailing/${mailingId}/metrics`);
      
      // Add defensive checks for the response
      if (!response || !response.data) {
        console.warn('Invalid response from mailing metrics endpoint:', response);
        setMetrics({
          total_sent: 0,
          total_opens: 0,
          total_clicks: 0,
          total_bounces: 0
        });
        return;
      }
      
      setMetrics(response.data);
    } catch (error) {
      console.error('Failed to fetch mailing metrics:', error);
      // Set default metrics on error
      setMetrics({
        total_sent: 0,
        total_opens: 0,
        total_clicks: 0,
        total_bounces: 0
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-sm text-gray-500">Loading metrics...</div>;
  }

  if (!metrics) {
    return <div className="text-sm text-gray-500">No metrics available</div>;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
      <div className="text-center">
        <div className="text-lg font-bold text-blue-600">{metrics.total_sent || 0}</div>
        <div className="text-xs text-gray-600">Sent</div>
      </div>
      <div className="text-center">
        <div className="text-lg font-bold text-green-600">{metrics.total_opens || 0}</div>
        <div className="text-xs text-gray-600">Opens</div>
      </div>
      <div className="text-center">
        <div className="text-lg font-bold text-orange-600">{metrics.total_clicks || 0}</div>
        <div className="text-xs text-gray-600">Clicks</div>
      </div>
      <div className="text-center">
        <div className="text-lg font-bold text-red-600">{metrics.total_bounces || 0}</div>
        <div className="text-xs text-gray-600">Bounces</div>
      </div>
    </div>
  );
};

// MailingModal component
function MailingModal({ visible, onClose, onSave, mailingLists, loading, mailing }) {
  const [tab, setTab] = useState('SEND');
  const [section, setSection] = useState('mailbody');
  const [form, setForm] = useState({
    id: '',
    subject: '',
    recipients: '',
    email_from: '',
    selected_mailing_lists: [],
    stage: 'Draft',
    interval: 0,
    target: 'All',
    mailBody: [], // for builder blocks
  });
  const builderRef = useRef();
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (visible) {
      if (mailing) {
        console.log('Editing mailing loaded:', mailing);
        setForm({
          id: mailing.id,
          subject: mailing.subject || '',
          email_from: mailing.email_from || '',
          selected_mailing_lists: Array.isArray(mailing.selected_mailing_lists) ? mailing.selected_mailing_lists : [],
          stage: mailing.stage || 'Draft',
          interval: mailing.interval || 0,
          target: mailing.target || 'All',
          mailBody: mailing.body_json || [],
        });
      } else {
        setForm({
          subject: '',
          email_from: '',
          selected_mailing_lists: [],
          stage: 'Draft',
          interval: 0,
          target: 'All',
          mailBody: [],
        });
      }
      setTab('SEND');
      setSection('mailbody');
    }
  }, [visible, mailing]);

  const handleBuilderChange = (blocks) => {
    setForm(f => ({ ...f, mailBody: blocks }));
  };

  // Mailing lists select handler
  const handleMailingListsChange = (e) => {
    const options = e.target.options;
    const values = [];
    for (let i = 0, l = options.length; i < l; i++) {
      if (options[i].selected) {
        values.push(Number(options[i].value));
      }
    }
    setForm(f => ({ ...f, selected_mailing_lists: values }));
  };

  // Send mailing logic
  const handleSendMailing = async () => {
    setSending(true);
    try {
      // Validate that we have a mailing ID
      if (!form.id) {
        message.error('Please save the mailing first before sending.');
        setSending(false);
        return;
      }

      // Collect all email addresses from selected mailing lists
      const allEmails = new Set();
      if (form.selected_mailing_lists && form.selected_mailing_lists.length > 0) {
        for (const listId of form.selected_mailing_lists) {
          try {
            const { data } = await dynamicApi.get(`/email_marketing/mailing_lists/${listId}/contacts/emails`);
            if (data.emails && data.emails.length > 0) {
              data.emails.forEach(email => allEmails.add(email));
              console.log(`📧 Added ${data.emails.length} emails from list ${listId}`);
            }
          } catch (err) {
            console.error(`Failed to fetch emails for list ${listId}:`, err);
            message.error(`Failed to fetch emails for mailing list ${listId}`);
          }
        }
      }

      // Debug log for recipients
      console.log('📧 Total recipients to send:', Array.from(allEmails));

      if (allEmails.size === 0) {
        message.error('No recipients found in the selected mailing lists. Please select mailing lists with contacts.');
        setSending(false);
        return;
      }
      
      // Get the latest HTML content from the builder
      let htmlContent = '';
      if (builderRef.current && builderRef.current.getHtmlContent) {
        htmlContent = builderRef.current.getHtmlContent();
        console.log('📝 Got HTML content from builder, length:', htmlContent.length);
      }
      
      // If builder didn't provide content, try to get from stored mailing
      if (!htmlContent && form.mailBody && form.mailBody.length > 0) {
        htmlContent = convertBlocksToHtml(form.mailBody);
        console.log('📝 Generated HTML from JSON blocks, length:', htmlContent.length);
      }
      
      // If still no content, try to get from database
      if (!htmlContent && form.id) {
        try {
          const mailingRes = await dynamicApi.getById('/email_marketing/marketing_campaigns/mailings', form.id);
          htmlContent = mailingRes.data.body_html || '';
          console.log('📝 Got HTML content from database, length:', htmlContent.length);
        } catch (err) {
          console.error('Failed to fetch mailing HTML content:', err);
        }
      }
      
      if (!htmlContent) {
        message.error('No email content found. Please add content to the email before sending.');
        setSending(false);
        return;
      }

      // Update the mailing with the latest content before sending
      try {
        await dynamicApi.update('/email_marketing/mailing_mailing', form.id, {
          body_html: htmlContent,
          body_json: form.mailBody || [],
          subject: form.subject,
          email_from: form.email_from
        });
        console.log('💾 Updated mailing with latest content');
      } catch (err) {
        console.error('Failed to update mailing before sending:', err);
        message.warning('Warning: Could not save latest changes before sending');
      }
      
      // Send the email using the mailing_mailing send endpoint
      console.log('🚀 Sending email to', allEmails.size, 'recipients');
      const sendRes = await dynamicApi.create(`/email_marketing/mailing_mailing/${form.id}/send`, {
        mailing_id: form.id,
        recipients: Array.from(allEmails),
        from_name: form.email_from || undefined,
        body_html: htmlContent
      });

      if (sendRes.data.success) {
        message.success(sendRes.data.message || `✅ Email sent successfully to ${sendRes.data.sent_count} recipients!`);
        setForm(f => ({ ...f, status: 'sent' }));
        if (sendRes.data.failed_count > 0) {
          message.warning(`⚠️ ${sendRes.data.failed_count} emails failed to send`);
        }
        // Close the modal after successful send
        setTimeout(onClose, 1000);
        await refreshMailings();
        return;
      } else {
        message.error(sendRes.data.message || 'Failed to send mailing.');
      }
    } catch (err) {
      console.error('Error sending mailing:', err);
      if (err.response?.data?.detail) {
        message.error(`Failed to send email: ${err.response.data.detail}`);
      } else {
        message.error('Error sending mailing. Please check your SMTP configuration.');
      }
    } finally {
      setSending(false);
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
      <div className="bg-white rounded shadow-lg w-full max-w-4xl relative" style={{ maxHeight: '90vh', overflow: 'auto' }}>
        <div className="flex items-center justify-between px-6 pt-4 border-b">
          <div className="flex">
            {['SEND', 'TEST'].map(t => (
              (!form.status || (form.status || '').toLowerCase() === 'draft') && (
                <button
                  key={t}
                  className={`px-4 py-2 font-bold focus:outline-none ${tab === t ? 'text-green-800 border-b-2 border-green-800' : 'text-gray-500'}`}
                  onClick={async () => {
                    if (t === 'SEND') {
                      if (tab === 'SEND') {
                        await handleSendMailing();
                      } else {
                        setTab('SEND');
                      }
                    } else {
                      setTab(t);
                    }
                  }}
                  disabled={sending && t === 'SEND'}
                >
                  {t === 'SEND' && sending ? 'SENDING...' : t}
                </button>
              )
            ))}
          </div>
          <div className="flex items-center gap-2">
            {['DRAFT', 'IN QUEUE', 'SENDING', 'SENT'].map((s, i) => (
              <span key={s} className={`px-3 py-1 rounded-full text-xs font-semibold border ${i === 0 ? 'bg-purple-100 text-purple-800 border-purple-300' : 'bg-gray-100 text-gray-500 border-gray-200'}`}>{s}</span>
            ))}
          </div>
          <button className="absolute right-4 top-4 text-gray-400 hover:text-red-600" onClick={onClose}>✕</button>
        </div>
        {/* Always show metrics below the button bar if a mailing is selected */}
        {form.id && (
          <div className="px-6 pt-2">
            <h3 className="text-lg font-semibold mb-2">Mailing Performance Metrics</h3>
            <MailingMetrics mailingId={form.id} />
          </div>
        )}
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {tab === 'SEND' && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
              <div className="text-sm text-blue-800">
                <strong>Ready to Send:</strong> 
                {form.selected_mailing_lists && form.selected_mailing_lists.length > 0 
                  ? ` Selected ${form.selected_mailing_lists.length} mailing list(s)` 
                  : ' Please select mailing lists below'}
                {form.subject ? ` • Subject: "${form.subject}"` : ' • Please add a subject'}
                {form.mailBody && form.mailBody.length > 0 ? ' • Email content ready' : ' • Please add email content'}
              </div>
            </div>
          )}
          {/* Top fields: subject, recipients, mailing lists, stage/interval/target */}
          <div>
            <label className="block text-sm font-medium">Subject</label>
            <input className="w-full border rounded px-2 py-1" placeholder="e.g. New Sale on all T-shirts"
              value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">Sender Email</label>
              <input className="w-full border rounded px-2 py-1" placeholder="Sender Email"
                value={form.email_from} onChange={e => setForm(f => ({ ...f, email_from: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium">Select mailing lists</label>
              <Select
                mode="multiple"
                style={{ width: '100%' }}
                placeholder="Select mailing lists"
                value={form.selected_mailing_lists}
                onChange={values => setForm(f => ({ ...f, selected_mailing_lists: values }))}
                disabled={!mailingLists || loading}
                optionFilterProp="children"
              >
                {mailingLists.map(list => (
                  <Select.Option key={list.id} value={list.id}>
                    {list.name} ({list.contact_count || 0} contacts)
                  </Select.Option>
                ))}
              </Select>
            </div>
          </div>
          {/*
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            <div>
              <label className="block text-sm font-medium">Stage</label>
              <input className="w-full border rounded px-2 py-1" placeholder="Stage"
                value={form.stage} onChange={e => setForm(f => ({ ...f, stage: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium">Interval</label>
              <input className="w-full border rounded px-2 py-1" placeholder="Interval"
                value={form.interval} onChange={e => setForm(f => ({ ...f, interval: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium">Target</label>
              <input className="w-full border rounded px-2 py-1" placeholder="Target"
                value={form.target} onChange={e => setForm(f => ({ ...f, target: e.target.value }))} />
            </div>
          </div>
          */}
          {/* Section Tabs and Content below stage/interval/target */}
          <div className="mt-6">
            {/* Section Tabs moved here as per user request */}
            <div className="flex border-b bg-gray-50">
              {['mailbody', 'ab', 'settings'].map(key => (
                <button
                  key={key}
                  className={`py-2 px-4 font-semibold text-sm focus:outline-none ${section === key ? 'border-b-2 border-green-700 text-green-800 bg-white' : 'text-gray-500'}`}
                  onClick={() => setSection(key)}
                >
                  {key === 'mailbody' ? 'Mail Body' : key === 'ab' ? 'A/B Tests' : 'Settings'}
                </button>
              ))}
            </div>
            <div className="pt-4">
              {section === 'mailbody' && (
                <div>
                  <label className="block text-sm font-medium mb-2">Mail Body</label>
                  <div className="border rounded">
                    <Builder
                      key={form.id || 'new'}
                      ref={builderRef}
                      mode="edit"
                      existingBlocks={form.mailBody}
                      onBlocksChange={handleBuilderChange}
                    />
                  </div>
                </div>
              )}
              {section === 'ab' && (
                <div>
                  <h3 className="text-lg font-semibold mb-2">A/B Tests</h3>
                  <div className="text-gray-500">A/B test configuration goes here.</div>
                </div>
              )}
              {section === 'settings' && (
                <div>
                  <h3 className="text-lg font-semibold mb-2">Settings</h3>
                  <div className="text-gray-500">Mailing settings go here.</div>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 p-4 border-t">
          {(!form.status || (form.status || '').toLowerCase() === 'draft') && (
            <>
              <button className="bg-green-800 text-white px-4 py-2 rounded" onClick={async () => {
                let htmlContent = '';
                if (builderRef.current && builderRef.current.getHtmlContent) {
                  htmlContent = builderRef.current.getHtmlContent();
                }
                if (!htmlContent && form.mailBody && form.mailBody.length > 0) {
                  htmlContent = convertBlocksToHtml(form.mailBody);
                }
                if (!htmlContent && form.mailBody && form.mailBody.length > 0) {
                  message.warning('Unable to generate HTML content. Please try saving again.');
                  return;
                }
                await onSave({ ...form, body_html: htmlContent });
                await refreshMailings();
                onClose();
              }}>SAVE & CLOSE</button>
              <button className="bg-gray-200 text-gray-700 px-4 py-2 rounded" onClick={onClose}>DISCARD</button>
            </>
          )}
          {/* No buttons if status is 'sent' */}
        </div>
      </div>
    </div>
  );
}

const CampaignForm = ({ campaign, campaignId, onSave, onCancel, loading: loadingProp = false }) => {
  const [formData, setFormData] = useState({
    name: '',
    start_date: '',
    end_date: ''
  });
  const [errors, setErrors] = useState({});
  const [activeTab, setActiveTab] = useState('mailings');
  const [showMailingModal, setShowMailingModal] = useState(false);
  const [mailings, setMailings] = useState([]);
  const [mailingLists, setMailingLists] = useState([]);
  const [loading, setLoading] = useState(loadingProp);
  const [saving, setSaving] = useState(false);
  const [editingMailing, setEditingMailing] = useState(null);
  const [automationFlow, setAutomationFlow] = useState([
    {
      stepOrder: 1,
      mailingId: null,
      triggerType: 'on_campaign_start',
      delay: 0,
      delayUnit: 'hours',
    },
  ]);
  const [automationLoading, setAutomationLoading] = useState(false);
  const [automationError, setAutomationError] = useState(null);
  const [automationStats, setAutomationStats] = useState({
    total_steps: 0,
    active_subscribers: 0,
    emails_sent: 0,
    conversion_rate: 0
  });
  const [campaignStatus, setCampaignStatus] = useState('draft'); // 'draft', 'active', 'stopped'
  const [startingCampaign, setStartingCampaign] = useState(false);
  const [stoppingCampaign, setStoppingCampaign] = useState(false);

  // Use real campaign stats
  const campaignStats = useCampaignStats(campaignId);

  // Fetch campaign details and mailings if editing
  useEffect(() => {
    if (campaignId) {
      setLoading(true);

      // Fetch campaign details
      dynamicApi.getById('/email_marketing/marketing_campaigns', campaignId)
        .then(response => {
          const campaignData = response.data;
          setFormData({
            name: campaignData.name || '',
            start_date: campaignData.start_date || '',
            end_date: campaignData.end_date || ''
          });
          console.log('Set formData:', campaignData);
        })
        .catch(error => {
          console.error('Failed to fetch campaign details:', error);
        });

      // Fetch mailings
      dynamicApi.get(`/email_marketing/marketing_campaigns/${campaignId}/mailings`)
        .then(mailingsResponse => {
          if (mailingsResponse.data) {
            setMailings(mailingsResponse.data);
          }
        })
        .catch(error => {
          console.error('Failed to fetch mailings:', error);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [campaignId]);

  // Fetch mailing lists
  useEffect(() => {
    dynamicApi.get('/email_marketing/mailing_lists')
      .then(listsResponse => {
        if (listsResponse.data) {
          setMailingLists(listsResponse.data);
        }
      })
      .catch(error => {
        console.error('Failed to fetch mailing lists:', error);
      });
  }, []);

  // Utility function to refresh mailings list
  const refreshMailings = async () => {
    try {
      const mailingsResponse = await dynamicApi.get(`/email_marketing/marketing_campaigns/${campaignId}/mailings`);
      if (mailingsResponse.data) {
        setMailings(mailingsResponse.data);
      }
    } catch (error) {
      console.error('Failed to refresh mailings:', error);
    }
  };

  // At the top of the component function
  console.log('CampaignForm mounted');

  // After setting campaignId, mailings, formData, loading, errors
  useEffect(() => {
    if (campaignId) {
      console.log('campaignId:', campaignId);
    }
  }, [campaignId]);
  useEffect(() => {
    console.log('mailings:', mailings);
  }, [mailings]);
  useEffect(() => {
    console.log('formData:', formData);
  }, [formData]);
  useEffect(() => {
    console.log('loading:', loading);
  }, [loading]);
  useEffect(() => {
    console.log('errors:', errors);
  }, [errors]);

  // Before any early return
  if (!campaignId) {
    console.log('No campaignId, returning null');
    return null;
  }

  return (
    <div>
      {/* Rest of the component JSX code... */}
    </div>
  );
};

export default CampaignForm;