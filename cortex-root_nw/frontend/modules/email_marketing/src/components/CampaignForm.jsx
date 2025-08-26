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
  const [refreshing, setRefreshing] = useState(false);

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
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchMailingMetrics();
  };

  if (loading) {
    return <div className="text-sm text-gray-500">Loading metrics...</div>;
  }

  if (!metrics) {
    return <div className="text-sm text-gray-500">No metrics available</div>;
  }

  return (
    <div>
      <div className="flex justify-end mb-2">
        <button
          className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-xs"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          {refreshing ? 'Refreshing...' : 'Refresh Metrics'}
        </button>
      </div>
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
    mailBody: [],
  });
  const builderRef = useRef();
  const [sending, setSending] = useState(false);
  const [loadingMailing, setLoadingMailing] = useState(false);

  useEffect(() => {
    if (visible) {
      if (mailing && mailing.id) {
        setLoadingMailing(true);
        dynamicApi.getById('/email_marketing/mailing_mailing', mailing.id)
          .then(response => {
            const m = response.data;
            console.log('📧 Loaded mailing data:', m);
            console.log('📧 body_json from backend:', m.body_json);
            setForm({
              id: m.id,
              subject: m.subject || '',
              email_from: m.email_from || '',
              selected_mailing_lists: Array.isArray(m.selected_mailing_lists) ? m.selected_mailing_lists : [],
              stage: m.stage || 'Draft',
              interval: m.interval || 0,
              target: m.target || 'All',
              mailBody: m.body_json || [], // Map body_json to mailBody for the builder
            });
          })
          .catch(() => {
            console.log('📧 Using fallback mailing data:', mailing);
            setForm({
              id: mailing.id,
              subject: mailing.subject || '',
              email_from: mailing.email_from || '',
              selected_mailing_lists: Array.isArray(mailing.selected_mailing_lists) ? mailing.selected_mailing_lists : [],
              stage: mailing.stage || 'Draft',
              interval: mailing.interval || 0,
              target: mailing.target || 'All',
              mailBody: mailing.body_json || [], // Map body_json to mailBody for the builder
            });
          })
          .finally(() => setLoadingMailing(false));
      } else {
        setForm({
          id: '',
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
        if (sendRes.data.failed_count > 0) {
          message.warning(`⚠️ ${sendRes.data.failed_count} emails failed to send`);
        }
        // Close the modal after successful send
        onClose();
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
  if (loadingMailing) return <div className="flex items-center justify-center h-64 text-lg text-gray-500">Loading mailing...</div>;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
      <div className="bg-white rounded shadow-lg w-full max-w-4xl relative" style={{ maxHeight: '90vh', overflow: 'auto' }}>
        <div className="flex items-center justify-between px-6 pt-4 border-b">
          <div className="flex">
            {['SEND', 'SCHEDULE', 'TEST'].map(t => (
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
          <button className="bg-green-800 text-white px-4 py-2 rounded" onClick={async () => {
            let htmlContent = '';
            if (builderRef.current && builderRef.current.getHtmlContent) {
              htmlContent = builderRef.current.getHtmlContent();
            }
            
            // If builder didn't provide HTML content, try to generate it from JSON blocks
            if (!htmlContent && form.mailBody && form.mailBody.length > 0) {
              htmlContent = convertBlocksToHtml(form.mailBody);
              console.log('Generated HTML from JSON blocks for saving:', htmlContent);
            }
            
            // Ensure we have HTML content before saving
            if (!htmlContent && form.mailBody && form.mailBody.length > 0) {
              message.warning('Unable to generate HTML content. Please try saving again.');
              return;
            }
            
            // Prepare the save data with proper body_json mapping
            const saveData = {
              ...form,
              body_html: htmlContent,
              body_json: form.mailBody || [] // Ensure body_json is set from mailBody
            };
            
            await onSave(saveData);
            onClose();
          }}>SAVE & CLOSE</button>
          <button className="bg-gray-200 text-gray-700 px-4 py-2 rounded" onClick={onClose}>DISCARD</button>
        </div>
      </div>
    </div>
  );
}

function useAutoRefreshMailings(campaignId, setMailings) {
  useEffect(() => {
    if (!campaignId) return;
    let isMounted = true;
    const fetchMailings = async () => {
      try {
        const response = await dynamicApi.get(`/email_marketing/marketing_campaigns/${campaignId}/mailings`);
        if (isMounted) setMailings(response.data);
      } catch (e) { /* Optionally handle error */ }
    };
    fetchMailings();
    const interval = setInterval(fetchMailings, 10000); // 10 seconds
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [campaignId, setMailings]);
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
      dynamicApi.getById('/email_marketing/marketing_campaigns', campaignId)
        .then(response => {
          const campaignData = response.data;
          setFormData({
            name: campaignData.name || '',
            start_date: campaignData.start_date || '',
            end_date: campaignData.end_date || ''
          });
          
          // Fetch mailings for this campaign
          return dynamicApi.get(`/email_marketing/marketing_campaigns/${campaignId}/mailings`);
        })
        .then(response => {
          const mailingsData = response.data;
          // Enhance mailings with real metrics
          const enhancedMailings = mailingsData.map(mailing => ({
            ...mailing,
            delivered: mailing.delivered_percent || 0,
            opened: mailing.opened_percent || 0,
            clicked: mailing.clicked_percent || 0,
            replied: mailing.replied || 0,
            status: mailing.status || 'Draft'
          }));
          setMailings(enhancedMailings);
        })
        .catch(error => {
          console.error('Error fetching campaign data:', error);
          message.error('Failed to load campaign data');
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [campaignId]);

  // Fetch mailing lists
  useEffect(() => {
    dynamicApi.get('/email_marketing/mailing_lists')
      .then(response => {
        setMailingLists(response.data);
      })
      .catch(error => {
        console.error('Error fetching mailing lists:', error);
      });
  }, []);

  // Fetch automation flow and statistics
  useEffect(() => {
    if (campaignId) {
      // Fetch automation flow
      import('../services/automationService').then(({ getAutomationFlow, getAutomationStatistics }) => {
        getAutomationFlow(campaignId)
          .then(data => {
            if (data && data.steps) {
              setAutomationFlow(data.steps);
            }
          })
          .catch(error => {
            console.error('Error fetching automation flow:', error);
          });

        // Fetch automation statistics
        getAutomationStatistics(campaignId)
          .then(stats => {
            setAutomationStats(stats);
          })
          .catch(error => {
            console.error('Error fetching automation statistics:', error);
          });
      });
    }
  }, [campaignId]);

  useAutoRefreshMailings(campaignId, setMailings);

  const handleSaveCampaign = async (data) => {
    // Campaign save logic
    setSaving(true);
    try {
      let savedCampaignId = campaignId;
      
      // First save the campaign
      if (campaignId) {
        // Update existing campaign
        await dynamicApi.update('/email_marketing/marketing_campaigns', campaignId, data);
      } else {
        // Create new campaign
        const response = await dynamicApi.create('/email_marketing/marketing_campaigns', data);
        savedCampaignId = response.data.id;
      }
      
      message.success('Campaign saved successfully!');
      
      // Call the parent's onSave with the updated campaign data
      onSave({ ...data, id: savedCampaignId });
    } catch (error) {
      console.error('Error saving campaign:', error);
      message.error('Failed to save campaign');
    } finally {
      setSaving(false);
    }
  };

  const handleAddMailing = async (mailingData) => {
    try {
      console.log('📧 Saving mailing data:', mailingData);
      console.log('📧 mailBody from form:', mailingData.mailBody);
      
      // Ensure body_json is properly mapped from mailBody
      const payload = {
        ...mailingData,
        body_json: mailingData.mailBody || mailingData.body_json || [],
        campaign_id: campaignId
      };
      
      // Remove mailBody from payload to avoid confusion
      delete payload.mailBody;
      
      console.log('📧 Final payload to backend:', payload);
      console.log('📧 body_json in payload:', payload.body_json);
      
      if (mailingData.id) {
        // Update existing mailing
        const response = await dynamicApi.update('/email_marketing/mailing_mailing', mailingData.id, payload);
        console.log('📧 Update response:', response.data);
        setMailings(prev => prev.map(m => m.id === mailingData.id ? { ...m, ...response.data } : m));
        message.success('Mailing updated successfully');
      } else {
        // Create new mailing
        const response = await dynamicApi.create('/email_marketing/mailing_mailing/', payload);
        console.log('📧 Create response:', response.data);
        setMailings(prev => [...prev, response.data]);
        message.success('Mailing created successfully');
      }
    } catch (error) {
      console.error('Error saving mailing:', error);
      message.error('Failed to save mailing');
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Campaign name is required';
    }
    if (formData.end_date && formData.start_date && new Date(formData.end_date) < new Date(formData.start_date)) {
      newErrors.end_date = 'End date cannot be before start date';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      handleSaveCampaign(formData);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const getStageLabel = (stageId) => {
    const stage = STAGE_OPTIONS.find(s => s.value === stageId);
    return stage ? stage.label : 'Unknown';
  };

  const getColorLabel = (colorId) => {
    const color = COLOR_OPTIONS.find(c => c.value === colorId);
    return color ? color.label : 'Default';
  };

  const handleStartCampaign = async () => {
    if (!campaignId) {
      message.error('Please save the campaign first before starting it');
      return;
    }

    setStartingCampaign(true);
    try {
      const response = await dynamicApi.create(`/email_marketing/marketing_campaigns/${campaignId}/start`);
      
      if (response.data.total_steps_triggered > 0) {
        message.success(`Campaign started! ${response.data.total_steps_triggered} mailings sent immediately.`);
      } else {
        message.success('Campaign started successfully!');
      }
      
      setCampaignStatus('active');
      
      // Refresh mailings to show updated status
      const mailingsResponse = await dynamicApi.get(`/email_marketing/marketing_campaigns/${campaignId}/mailings`);
      const mailingsData = mailingsResponse.data;
      const enhancedMailings = mailingsData.map(mailing => ({
        ...mailing,
        delivered: mailing.delivered_percent || 0,
        opened: mailing.opened_percent || 0,
        clicked: mailing.clicked_percent || 0,
        replied: mailing.replied || 0,
        status: mailing.status || 'Draft'
      }));
      setMailings(enhancedMailings);
      
    } catch (error) {
      console.error('Error starting campaign:', error);
      message.error('Failed to start campaign');
    } finally {
      setStartingCampaign(false);
    }
  };

  const handleStopCampaign = async () => {
    if (!campaignId) {
      message.error('Campaign not found');
      return;
    }

    setStoppingCampaign(true);
    try {
      const response = await dynamicApi.create(`/email_marketing/marketing_campaigns/${campaignId}/stop`);
      
      message.success(`Campaign stopped! ${response.data.total_mailings_stopped} mailings cancelled.`);
      setCampaignStatus('stopped');
      
      // Refresh mailings to show updated status
      const mailingsResponse = await dynamicApi.get(`/email_marketing/marketing_campaigns/${campaignId}/mailings`);
      const mailingsData = mailingsResponse.data;
      const enhancedMailings = mailingsData.map(mailing => ({
        ...mailing,
        delivered: mailing.delivered_percent || 0,
        opened: mailing.opened_percent || 0,
        clicked: mailing.clicked_percent || 0,
        replied: mailing.replied || 0,
        status: mailing.status || 'Draft'
      }));
      setMailings(enhancedMailings);
      
    } catch (error) {
      console.error('Error stopping campaign:', error);
      message.error('Failed to stop campaign');
    } finally {
      setStoppingCampaign(false);
    }
  };

  // Show loading spinner/message while loading
  if (loading) return <div className="flex items-center justify-center h-64 text-lg text-gray-500">Loading...</div>;

  // Only render form when data is loaded (for edit mode)
  if (campaignId && !formData.name && !loading) return <div className="flex items-center justify-center h-64 text-lg text-gray-500">Loading campaign...</div>;

  return (
    <div className="min-h-screen bg-[#F8FAFB] pb-8 text-sm">
      {/* Header with breadcrumbs and stages */}
      <div className="flex items-center justify-between px-8 pt-6 pb-2">
        <div className="flex items-center space-x-2 text-sm text-gray-600">
          <button 
            onClick={onCancel}
            className="flex items-center text-green-700 hover:text-green-800"
          >
            <ArrowLeft size={18} className="mr-1" />
            Back to Campaigns
          </button>
          <span className="mx-1">/</span>
          <span className="font-semibold text-green-900">{formData.name || 'New Campaign'}</span>
        </div>
        <div className="flex items-center space-x-2">
          {STAGES_BAR.map(stage => (
            <span
              key={stage}
              className={`px-3 py-1 rounded-full text-xs font-semibold border ${stage === 'NEW' ? 'bg-purple-100 text-purple-800 border-purple-300' : 'bg-gray-100 text-gray-500 border-gray-200'}`}
            >
              {stage}
            </span>
          ))}
        </div>
      </div>
      {/* Stats Bar */}
      <div className="flex justify-end px-8 mt-2 mb-4">
        <div className="flex gap-2">
          {campaignStats.map(stat => (
            <div key={stat.label} className="flex flex-row items-center bg-white rounded-md shadow-sm px-3 py-2 min-w-[110px] border border-gray-200 h-[48px] hover:shadow-md transition-all duration-150">
              <div className="text-green-700 mr-2 flex-shrink-0">{stat.icon}</div>
              <div className="flex flex-col justify-center items-start">
                <div className="font-bold text-base leading-tight">{stat.value.toLocaleString()}</div>
                <div className="text-xs text-gray-500 leading-tight">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* Campaign Details Card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 mx-auto mt-2 max-w-5xl">
        <form className="px-8 py-6" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-4">
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">Campaign Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={e => handleInputChange('name', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                required
              />
              {errors.name && <div className="text-red-600 text-xs mt-1">{errors.name}</div>}
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">Responsible</label>
              <div className="flex items-center gap-2 mt-2">
                <User size={16} className="text-gray-400" />
                <span className="text-gray-700">Mitchell Admin</span>
              </div>
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">Tags</label>
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">Marketing <button className="ml-1">×</button></span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">Start Date</label>
              <input
                type="date"
                value={formData.start_date}
                onChange={e => handleInputChange('start_date', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">End Date</label>
              <input
                type="date"
                value={formData.end_date}
                onChange={e => handleInputChange('end_date', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
              {errors.end_date && <div className="text-red-600 text-xs mt-1">{errors.end_date}</div>}
            </div>
          </div>
          <div className="flex justify-end mt-6">
            <button
              type="submit"
              className="bg-green-800 hover:bg-green-900 text-white font-bold px-6 py-2 rounded-md shadow transition"
              disabled={loading || saving}
            >
              {saving ? 'Saving...' : (
                <>
                  {campaignId ? 'Update Campaign' : 'Create Campaign'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
      {/* Campaign Control Buttons - Only show if campaign exists */}
      {campaignId && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 mx-auto mt-4 max-w-5xl">
          <div className="px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-700">Campaign Status:</span>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  campaignStatus === 'active' ? 'bg-green-100 text-green-800' :
                  campaignStatus === 'stopped' ? 'bg-red-100 text-red-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {campaignStatus === 'active' ? 'Active' : 
                   campaignStatus === 'stopped' ? 'Stopped' : 'Draft'}
                </span>
              </div>
              <div className="flex gap-3">
                {campaignStatus !== 'active' && (
                  <button
                    onClick={handleStartCampaign}
                    disabled={startingCampaign || stoppingCampaign}
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-semibold flex items-center gap-2 transition disabled:opacity-50"
                  >
                    {startingCampaign ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Starting...
                      </>
                    ) : (
                      <>
                        <Play size={16} />
                        Start Campaign
                      </>
                    )}
                  </button>
                )}
                {campaignStatus === 'active' && (
                  <button
                    onClick={handleStopCampaign}
                    disabled={startingCampaign || stoppingCampaign}
                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md font-semibold flex items-center gap-2 transition disabled:opacity-50"
                  >
                    {stoppingCampaign ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Stopping...
                      </>
                    ) : (
                      <>
                        <Pause size={16} />
                        Stop Campaign
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
            {campaignStatus === 'draft' && (
              <div className="mt-2 text-sm text-gray-600">
                💡 Save your campaign first, then click "Start Campaign" to trigger automation steps with "On Campaign Start" trigger.
              </div>
            )}
          </div>
        </div>
      )}
      {/* Tabs for Mailings and Automation */}
      <div className="flex gap-2 max-w-5xl mx-auto mt-8 mb-2">
        <button
          className={`px-4 py-2 rounded-t-md font-semibold border-b-2 transition-all duration-150 ${activeTab === 'mailings' ? 'border-green-700 text-green-800 bg-white' : 'border-transparent text-gray-500 bg-gray-100'}`}
          onClick={() => setActiveTab('mailings')}
        >
          <Mail size={16} className="mr-2" />
          Mailings
        </button>
        <button
          className={`px-4 py-2 rounded-t-md font-semibold border-b-2 transition-all duration-150 ${activeTab === 'automation' ? 'border-green-700 text-green-800 bg-white' : 'border-transparent text-gray-500 bg-gray-100'}`}
          onClick={() => setActiveTab('automation')}
        >
          <Zap size={16} className="mr-2" />
          Automation
        </button>
      </div>
      {/* Mailings Section */}
      {activeTab === 'mailings' && (
        <div>
          {/* Mailings Section */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 mx-auto mt-6 max-w-5xl">
            <div className="px-8 pt-6 pb-2 flex items-center justify-between">
              <div className="font-semibold text-lg">Mailings</div>
              {/* SEND MAILING button is intentionally hidden for now
              <button 
                className="bg-green-700 hover:bg-green-800 text-white px-4 py-1 rounded text-sm font-semibold"
                onClick={() => {
                  if (mailings.length === 0) {
                    message.info('Please create a mailing first before sending.');
                    setShowMailingModal(true);
                  } else {
                    // Open the first mailing for sending
                    setEditingMailing(mailings[0]);
                    setShowMailingModal(true);
                  }
                }}
              >
                SEND MAILING
              </button>
              */}
            </div>
            <div className="px-8 pb-6">
              {/* Modern Table: Responsive, Scrollable, No Overlap */}
              <div className="overflow-x-auto w-full">
                {/* Table Header */}
                <div className="min-w-[600px] w-full bg-gradient-to-r from-gray-50 to-gray-100 rounded-t-lg border border-gray-200">
                  <div className="grid grid-cols-7 gap-1 px-2 py-1 text-[11px] font-semibold text-gray-700 whitespace-nowrap">
                    {/* <div className="col-span-1 min-w-[50px]">Date</div> */}
                    {/* <div className="col-span-1 min-w-[50px]">Stage</div> */}
                    <div className="col-span-3 min-w-[100px]">Subject</div>
                    <div className="col-span-2 min-w-[80px]">Responsible</div>
                    {/* <div className="col-span-1 min-w-[50px]">Interval</div> */}
                    {/* <div className="col-span-1 min-w-[50px]">Target</div> */}
                    <div className="col-span-1 min-w-[60px]">Delivered</div>
                    <div className="col-span-1 min-w-[60px]">Opened</div>
                    <div className="col-span-1 min-w-[60px]">Clicked</div>
                    <div className="col-span-1 min-w-[60px]">Status</div>
                    {/* <div className="col-span-1 min-w-[60px]">Actions</div> */}
                  </div>
                </div>
                {/* Table Body */}
                <div className="min-w-[600px] w-full bg-white border border-gray-200 rounded-b-lg overflow-hidden">
                  {mailings.length === 0 ? (
                    <div className="text-center py-12">
                      <Mail size={48} className="mx-auto text-gray-300 mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No mailings yet</h3>
                      <p className="text-gray-600 mb-4">Create your first mailing to start your campaign</p>
                      <button
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-semibold transition-colors"
                        onClick={() => setShowMailingModal(true)}
                        disabled={!campaignId}
                      >
                        <Plus size={16} className="mr-2 inline" />
                        Create Mailing
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {mailings.map((mailing, index) => (
                        <div
                          key={mailing.id}
                          className={`grid grid-cols-7 gap-1 px-2 py-1 items-center hover:bg-gray-50 transition-colors cursor-pointer min-w-0 w-full ${
                            index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                          }`}
                          onClick={() => {
                            setEditingMailing(mailing);
                            setShowMailingModal(true);
                          }}
                        >
                          {/* <div className="col-span-1 min-w-0 text-[11px] text-gray-600 truncate">{formatDate(mailing.mailing_date)}</div> */}
                          {/* <div className="col-span-1 min-w-0"><span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[11px] font-medium bg-blue-100 text-blue-800">{mailing.stage}</span></div> */}
                          <div className="col-span-3 min-w-0 text-[11px] font-medium text-gray-900 truncate" title={mailing.subject}>{mailing.subject}</div>
                          <div className="col-span-2 min-w-0 flex items-center gap-1">
                            <div className="w-4 h-4 bg-gray-200 rounded-full flex items-center justify-center"><User size={10} className="text-gray-500" /></div>
                            <span className="text-[11px] text-gray-600 truncate">{mailing.responsible_id || 'Admin'}</span>
                          </div>
                          {/* <div className="col-span-1 min-w-0 text-[11px] text-gray-600 truncate">{mailing.interval}</div> */}
                          {/* <div className="col-span-1 min-w-0 text-[11px] text-gray-600 truncate">{mailing.target}</div> */}
                          <div className="col-span-1 min-w-0 text-[11px] font-semibold text-gray-900 text-center">{mailing.delivered_percent || 0}%</div>
                          <div className="col-span-1 min-w-0 text-[11px] font-semibold text-green-600 text-center">{mailing.opened_percent || 0}%</div>
                          <div className="col-span-1 min-w-0 text-[11px] font-semibold text-blue-600 text-center">{mailing.clicked_percent || 0}%</div>
                          <div className="col-span-1 min-w-0"><span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[11px] font-medium ${
                            mailing.status === 'sent' ? 'bg-green-100 text-green-800' :
                            mailing.status === 'draft' ? 'bg-gray-100 text-gray-800' :
                            mailing.status === 'sending' ? 'bg-blue-100 text-blue-800' :
                            mailing.status === 'scheduled' ? 'bg-purple-100 text-purple-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>{mailing.status || 'Draft'}</span></div>
                          {/* Actions column removed */}
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Add New Mailing Button */}
                  <div className="px-4 py-3 bg-gray-50 border-t border-gray-200">
                    <button 
                      className="inline-flex items-center text-xs font-medium text-green-700 hover:text-green-800 hover:bg-green-50 px-3 py-2 rounded-md transition-colors"
                      onClick={() => setShowMailingModal(true)} 
                      disabled={!campaignId}
                    >
                      <Plus size={16} className="mr-2" />
                      Add New Mailing
                    </button>
                  </div>
                </div>
              </div>
            </div>
          {/* Mailing Modal */}
          <MailingModal
            visible={showMailingModal}
            onClose={() => {
              setShowMailingModal(false);
              setEditingMailing(null);
            }}
            onSave={handleAddMailing}
            mailingLists={mailingLists}
            loading={loading}
            mailing={editingMailing}
          />
        </div>
      )}

      {activeTab === 'automation' && (
        <div>
          {/* Enhanced Automation Flow Section */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 mx-auto mt-6 max-w-5xl">
            <div className="px-8 pt-6 pb-4 flex items-center justify-between border-b border-gray-200">
              <div className="flex items-center gap-3">
                <div className="font-semibold text-lg">Email Automation</div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Zap size={16} className="text-yellow-500" />
                  <span>Automated email sequences based on subscriber behavior</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-sm font-medium hover:bg-gray-200"
                  onClick={() => {
                    // Toggle automation status
                    message.info('Automation status toggled');
                  }}
                >
                  <Play size={14} className="mr-1" />
                  {automationFlow.length > 0 ? 'Active' : 'Inactive'}
                </button>
              </div>
            </div>
            
            <div className="px-8 py-6">
              {/* Automation Flow Visualization */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-md font-semibold text-gray-800">Automation Steps</h3>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Info size={14} />
                    <span>Drag to reorder steps</span>
                  </div>
                </div>
                
                {automationFlow.length === 0 ? (
                  <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg">
                    <Zap size={48} className="mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No automation steps yet</h3>
                    <p className="text-gray-600 mb-4">Create your first automation step to start building your email sequence</p>
                    <button
                      className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-sm font-semibold"
                      onClick={() => setAutomationFlow(flow => [...flow, {
                        stepOrder: flow.length + 1,
                        mailingId: null,
                        triggerType: 'on_campaign_start',
                        delay: 0,
                        delayUnit: 'hours',
                      }])}
                    >
                      <Plus size={16} className="mr-2" />
                      Add First Step
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {automationFlow.map((step, idx) => (
                      <AutomationStepCard
                        key={step.stepOrder}
                        step={step}
                        stepOrder={idx + 1}
                        mailings={mailings}
                        onChange={updatedStep => {
                          setAutomationFlow(flow => flow.map((s, i) => i === idx ? { ...updatedStep, stepOrder: idx + 1 } : s));
                        }}
                        onDelete={() => {
                          Modal.confirm({
                            title: 'Delete Automation Step',
                            content: 'Are you sure you want to delete this step?',
                            okText: 'Yes, Delete',
                            okType: 'danger',
                            cancelText: 'Cancel',
                            onOk: async () => {
                              try {
                                // Only call backend if step.id is a valid, positive integer
                                if (Number.isInteger(step.id) && step.id > 0) {
                                  console.log('Deleting automation step:', step.id);
                                  await dynamicApi.delete(`/email_marketing/campaign_automation`, step.id);
                                } else {
                                  console.log('Step has no valid ID, skipping backend call:', step);
                                }
                                setAutomationFlow(flow => flow.filter((_, i) => i !== idx).map((s, i) => ({ ...s, stepOrder: i + 1 })));
                                message.success('Step deleted successfully');
                              } catch (err) {
                                console.error('Error deleting automation step:', err);
                                message.error('Failed to delete step');
                              }
                            }
                          });
                        }}
                        allSteps={automationFlow}
                      />
                    ))}
                  </div>
                )}
                
                {automationFlow.length > 0 && (
                  <div className="mt-6 flex items-center gap-3">
                    <button
                      className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-semibold flex items-center"
                      onClick={() => setAutomationFlow(flow => [...flow, {
                        stepOrder: flow.length + 1,
                        mailingId: null,
                        triggerType: 'on_campaign_start',
                        delay: 0,
                        delayUnit: 'hours',
                      }])}
                    >
                      <Plus size={16} className="mr-2" />
                      Add Step
                    </button>
                    <button
                      className="px-4 py-2 bg-green-700 text-white rounded hover:bg-green-800 text-sm font-semibold flex items-center"
                      onClick={async () => {
                        setAutomationLoading(true);
                        setAutomationError(null);
                        try {
                          await saveAutomationFlow(campaignId, automationFlow);
                          message.success('Automation flow saved successfully!');
                        } catch (err) {
                          setAutomationError('Failed to save automation flow');
                          message.error('Failed to save automation flow');
                        } finally {
                          setAutomationLoading(false);
                        }
                      }}
                      disabled={automationLoading}
                    >
                      {automationLoading ? (
                        <>
                          <Clock size={16} className="mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save size={16} className="mr-2" />
                          Save Automation
                        </>
                      )}
                    </button>
                    {automationError && <div className="text-red-600 text-sm">{automationError}</div>}
                  </div>
                )}
              </div>

              {/* Automation Statistics */}
              <div className="mt-8 pt-6 border-t border-gray-200">
                <h3 className="text-md font-semibold text-gray-800 mb-4">Automation Statistics</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Total Steps</p>
                        <p className="text-2xl font-bold text-gray-900">{automationFlow.length}</p>
                      </div>
                      <GitBranch size={20} className="text-blue-500" />
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Active Subscribers</p>
                        <p className="text-2xl font-bold text-gray-900">{automationStats.active_subscribers || 0}</p>
                      </div>
                      <Users size={20} className="text-green-500" />
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Emails Sent</p>
                        <p className="text-2xl font-bold text-gray-900">{automationStats.emails_sent || 0}</p>
                      </div>
                      <Mail size={20} className="text-purple-500" />
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Conversion Rate</p>
                        <p className="text-2xl font-bold text-gray-900">{automationStats.conversion_rate || 0}%</p>
                      </div>
                      <TrendingUp size={20} className="text-orange-500" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CampaignForm; 