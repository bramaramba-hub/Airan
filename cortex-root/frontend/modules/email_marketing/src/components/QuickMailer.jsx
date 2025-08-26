import React, { useState, useEffect, useRef } from 'react';
import { Select, Input, Button, message, Card, Spin, Space } from 'antd';
import { ArrowLeft } from 'lucide-react';
import { dynamicApi } from '@/services/dynamicApi';
// Import your existing builder component
import Builder from '../../../../shared/emailTemplate/src/components/builder/Builder';

const { Option } = Select;

const QuickMailer = ({ mailing = null, onClose }) => {
  const [mailingLists, setMailingLists] = useState([]);
  const [selectedLists, setSelectedLists] = useState([]);
  const [subject, setSubject] = useState('');
  const [mailBlocks, setMailBlocks] = useState([]);
  const [sending, setSending] = useState(false);
  const [mailingId, setMailingId] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [showMetrics, setShowMetrics] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('Draft');
  const builderRef = useRef();

  // Initialize form with existing mailing data
  useEffect(() => {
    if (mailing) {
      setSubject(mailing.subject || '');
      setMailingId(mailing.id);
      setSelectedLists(
        mailing.selected_mailing_lists ||
        mailing.mailing_list_ids ||
        []
      );
      setMailBlocks(mailing.body_json || []);
      // Set status from existing mailing
      setStatus(mailing.state || 'Draft');
      // Show metrics for existing mailings
      setShowMetrics(true);
    }
  }, [mailing]);

  // Fetch mailing lists on mount
  useEffect(() => {
    dynamicApi.getAll('/email_marketing/mailing_lists')
      .then(res => setMailingLists(res.data || []))
      .catch(() => message.error('Failed to load mailing lists'));
  }, []);

  // Auto-refresh metrics for existing mailings
  useEffect(() => {
    if (!mailingId) return;
    setShowMetrics(true);
    let interval = setInterval(fetchMetrics, 10000);
    fetchMetrics();
    return () => clearInterval(interval);
  }, [mailingId]);

  const fetchMetrics = async () => {
    if (!mailingId) return;
    setMetricsLoading(true);
    try {
      const res = await dynamicApi.get(`/email_marketing/quickmail/${mailingId}/metrics`);
      setMetrics(res.data);
    } catch {
      setMetrics(null);
    } finally {
      setMetricsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!subject.trim()) {
      message.warning('Please enter a subject');
      return;
    }
    if (selectedLists.length === 0) {
      message.warning('Please select at least one mailing list');
      return;
    }
    const blocks = builderRef.current?.getBlocks ? builderRef.current.getBlocks() : mailBlocks;
    if (!blocks || blocks.length === 0) {
      message.warning('Please design your email');
      return;
    }

    setSending(true);
    try {
      const htmlContent = builderRef.current?.getHtmlContent ? builderRef.current.getHtmlContent() : '';
      const payload = {
        subject,
        body_html: htmlContent,
        body_json: blocks,
        mailing_list_ids: selectedLists,
        email_from: 'careairan@gmail.com'
      };

      // Debug logging
      console.log('Debug - selectedLists state:', selectedLists);
      console.log('Debug - mailing object:', mailing);
      console.log('Debug - payload being sent:', payload);

      let res;
      // Use mailingId from state or fallback to mailing.id
      let id = mailingId || (mailing && mailing.id);
      if (id) {
        // Update existing quickmail draft - preserve existing create_date or set current date
        const updatePayload = { 
          ...payload, 
          create_date: mailing?.create_date || new Date().toISOString() 
        };
        console.log('Debug - updatePayload:', updatePayload);
        res = await dynamicApi.update('/email_marketing/quickmail', id, updatePayload);
        message.success('Mailing draft updated successfully!');
        setMailingId(id);
      } else {
        // Create new quickmail draft
        const createPayload = { ...payload, create_date: new Date().toISOString() };
        console.log('Debug - createPayload:', createPayload);
        res = await dynamicApi.create('/email_marketing/quickmail/', createPayload);
        message.success('Mailing draft saved successfully!');
        setMailingId(res.data.id);
      }
      setStatus('Draft');
    } catch (error) {
      message.error('Failed to save draft');
    } finally {
      setSending(false);
    }
  };

  const handleSend = async () => {
    // Save draft first if not saved
    let id = mailingId;
    if (!id) {
      await handleSave();
      id = mailingId;
    }
    if (!id) {
      message.error('Failed to save draft before sending.');
      return;
    }
    setSending(true);
    try {
      // Use the send endpoint (adjust if needed)
      const sendPayload = {
        subject,
        body_html: builderRef.current?.getHtmlContent ? builderRef.current.getHtmlContent() : '',
        body_json: builderRef.current?.getBlocks ? builderRef.current.getBlocks() : mailBlocks,
        mailing_list_ids: selectedLists,
        id: id,
        email_from: 'careairan@gmail.com'
      };
      await dynamicApi.create('/email_marketing/send_email', sendPayload);
      message.success('Mailing sent successfully!');
      setStatus('Sent');
    } catch (err) {
      message.error('Failed to send mailing');
    } finally {
      setSending(false);
    }
  };

  const handleClose = () => {
    if (onClose) {
      onClose();
    }
  };

  // Determine current stage based on form completion
  const getCurrentStage = () => {
    if (status === 'Sent') return 3;
    if (selectedLists.length > 0 && subject.trim() && mailBlocks.length > 0) return 2;
    if (selectedLists.length > 0 || subject.trim() || mailBlocks.length > 0) return 1;
    return 0;
  };

  const currentStage = getCurrentStage();

  // Status list component for top right
  const StatusList = ({ status }) => {
    const statuses = ['Draft', 'Scheduled', 'Sent'];
    return (
      <div className="flex items-center gap-2">
        {statuses.map((s, idx) => (
          <span
            key={s}
            className={`text-sm font-medium ${
              status === s
                ? 'text-blue-600 underline underline-offset-4'
                : 'text-gray-400'
            }`}
            style={{ cursor: 'default' }}
          >
            {s}
          </span>
        ))
        .reduce((prev, curr, idx) => prev === null ? [curr] : [...prev, <span key={idx+"-slash"} className="text-gray-300"> / </span>, curr], null)}
      </div>
    );
  };

  return (
    <Card 
      title={
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={handleClose}
              className="p-1 hover:bg-gray-100 rounded"
              title="Back to list"
            >
              <ArrowLeft size={16} />
            </button>
            <span>{mailing ? 'Edit Quick Mailing' : 'New Quick Mailing'}</span>
          </div>
          <StatusList status={status} />
        </div>
      }
      style={{ maxWidth: 1000, margin: '0 auto' }}
    >
      {/* Action Buttons at Top, left-aligned */}
      <div className="flex items-center gap-2 mb-4">
        {mailing ? (
          <>
            {mailing.state === 'Draft' && (
              <>
                <Button onClick={handleSave} loading={sending}>
                  Save Draft
                </Button>
                <Button type="primary" onClick={handleSend} loading={sending}>
                  Send Now
                </Button>
              </>
            )}
            {mailing.state === 'Sent' && (
              <Button disabled>
                Already Sent
              </Button>
            )}
            {mailing.state === 'Failed' && (
              <Button type="primary" onClick={handleSend} loading={sending}>
                Retry Send
              </Button>
            )}
          </>
        ) : (
          <>
            <Button onClick={handleSave} loading={sending}>
              Save Draft
            </Button>
            <Button type="primary" onClick={handleSend} loading={sending}>
              Send Email
            </Button>
          </>
        )}
      </div>

      {/* Performance Metrics moved up here */}
      {showMetrics && (
        <Card title="Performance Metrics" style={{ marginBottom: 24 }}>
          {metricsLoading ? <Spin /> : metrics ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{metrics.total_sent || 0}</div>
                <div className="text-sm text-gray-600">Total Sent</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{metrics.total_opens || 0}</div>
                <div className="text-sm text-gray-600">Opens ({metrics.open_rate || 0}%)</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{metrics.total_clicks || 0}</div>
                <div className="text-sm text-gray-600">Clicks ({metrics.click_rate || 0}%)</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{metrics.total_bounces || 0}</div>
                <div className="text-sm text-gray-600">Bounces ({metrics.bounce_rate || 0}%)</div>
              </div>
            </div>
          ) : <div>No metrics available.</div>}
        </Card>
      )}

      {/* Form fields below */}
      <div style={{ marginBottom: 16 }}>
        <label>Mailing Lists:</label>
        <Select
          mode="multiple"
          style={{ width: '100%' }}
          placeholder="Select mailing lists"
          value={selectedLists}
          onChange={setSelectedLists}
          disabled={mailing && mailing.state !== 'Draft'}
          showSearch
          filterOption={(input, option) =>
            option?.name && option.name.toLowerCase().includes(input.toLowerCase())
          }
        >
          {mailingLists.map(list => (
            <Option key={list.id} value={list.id} name={list.name}>
              {list.name} ({list.contact_count || 0} contacts)
            </Option>
          ))}
        </Select>
      </div>
      
      <div style={{ marginBottom: 16 }}>
        <label>Subject:</label>
        <Input 
          value={subject} 
          onChange={e => setSubject(e.target.value)} 
          placeholder="Email subject"
          disabled={mailing && mailing.state !== 'Draft'}
        />
      </div>
      
      <div style={{ marginBottom: 16 }}>
        <label>Email Content:</label>
        <Builder 
          ref={builderRef} 
          value={mailBlocks} 
          onChange={setMailBlocks}
          readOnly={mailing && mailing.state !== 'Draft'}
        />
      </div>
    </Card>
  );
};

export default QuickMailer; 