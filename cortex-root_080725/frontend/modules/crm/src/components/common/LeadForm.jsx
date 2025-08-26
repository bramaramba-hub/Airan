import React, { useState, useEffect, useRef } from 'react';
import FormCard from '@/components/common/FormCard';
import { ArrowLeft, Phone, Mail, Building, User, Star, Save, X } from 'lucide-react';
import MeetingSchedulingModal from './MeetingSchedulingModal';

// Mock data for demonstration
const mockCampaigns = [
  { id: 1, name: 'Campaign 1' },
  { id: 2, name: 'Campaign 2' },
];
const mockMediums = [
  { id: 1, name: 'Email' },
  { id: 2, name: 'Phone' },
  { id: 3, name: 'Website' },
  { id: 4, name: 'Social Media' },
];
const mockSources = [
  { id: 1, name: 'Website' },
  { id: 2, name: 'Referral' },
  { id: 3, name: 'Cold Call' },
  { id: 4, name: 'Trade Show' },
];
const mockSalesTeams = [
  { id: 1, name: 'Team A' },
  { id: 2, name: 'Team B' },
  { id: 3, name: 'Team C' },
];
const mockSalespersons = [
  { id: 1, name: 'Alice Johnson' },
  { id: 2, name: 'Bob Smith' },
  { id: 3, name: 'Charlie Brown' },
];
const mockPartners = [
  { id: 1, name: 'Partner 1' },
  { id: 2, name: 'Partner 2' },
];
const mockStates = [
  { id: 1, name: 'California' },
  { id: 2, name: 'New York' },
  { id: 3, name: 'Texas' },
  { id: 4, name: 'Florida' },
];
const mockStatuses = [
  { id: 1, name: 'New' },
  { id: 2, name: 'Inprogress' },
  { id: 3, name: 'Lost' },
];

const TABS = ['Internal Notes', 'Extra Info', 'Assigned Partner'];

const LeadForm = ({ lead, onClose, reloadLeads }) => {
  const [tab, setTab] = useState(0);
  const [priority, setPriority] = useState(lead?.priority || 0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const initialFormRef = useRef(JSON.stringify({
    name: lead?.name || '',
    partner_name: lead?.partner_name || '',
    contact_name: lead?.contact_name || '',
    email_from: lead?.email_from || '',
    city: lead?.city || '',
    job_position: lead?.job_position || '',
    state: lead?.state || '',
    phone: lead?.phone || '',
    country: lead?.country || '',
    street: lead?.street || '',
    street2: lead?.street2 || '',
    zip: lead?.zip || '',
    website: lead?.website || '',
    mobile: lead?.mobile || '',
    status: lead?.status || '',
    tags: lead?.tags || '',
    user_id: lead?.user_id || '',
    team_id: lead?.team_id || '',
    campaign_id: lead?.campaign_id || '',
    medium_id: lead?.medium_id || '',
    source_id: lead?.source_id || '',
    referred: lead?.referred || '',
    geolocation_lat: lead?.geolocation_lat || '',
    geolocation_lng: lead?.geolocation_lng || '',
    description: lead?.description || '',
    auto_assign: lead?.auto_assign || false,
    internal_notes: lead?.internal_notes || '',
  }));

  const [formData, setFormData] = useState({
    name: lead?.name || '',
    partner_name: lead?.partner_name || '',
    contact_name: lead?.contact_name || '',
    email_from: lead?.email_from || '',
    city: lead?.city || '',
    job_position: lead?.job_position || '',
    state: lead?.state || '',
    phone: lead?.phone || '',
    country: lead?.country || '',
    street: lead?.street || '',
    street2: lead?.street2 || '',
    zip: lead?.zip || '',
    website: lead?.website || '',
    mobile: lead?.mobile || '',
    status: lead?.status || '',
    tags: lead?.tags || '',
    user_id: lead?.user_id || '',
    team_id: lead?.team_id || '',
    campaign_id: lead?.campaign_id || '',
    medium_id: lead?.medium_id || '',
    source_id: lead?.source_id || '',
    referred: lead?.referred || '',
    geolocation_lat: lead?.geolocation_lat || '',
    geolocation_lng: lead?.geolocation_lng || '',
    description: lead?.description || '',
    auto_assign: lead?.auto_assign || false,
    internal_notes: lead?.internal_notes || '',
    type: lead?.type || 'lead',
    priority: lead?.priority || '',
  });

  const isDirty = JSON.stringify(formData) !== initialFormRef.current;

  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [mediums, setMediums] = useState([]);
  const [sources, setSources] = useState([]);

  useEffect(() => {
    // fetch('/api/admin/users')
    //   .then(res => res.json())
    //   .then(data => setUsers(data))
    //   .catch(err => console.error('Failed to fetch users', err));
    fetch('/api/crm/sales_teams')
      .then(res => res.json())
      .then(data => setTeams(data))
      .catch(err => console.error('Failed to fetch teams', err));
    fetch('/api/crm/campaigns')
      .then(res => res.json())
      .then(data => setCampaigns(data))
      .catch(err => console.error('Failed to fetch campaigns', err));
    fetch('/api/crm/mediums')
      .then(res => res.json())
      .then(data => setMediums(data))
      .catch(err => console.error('Failed to fetch mediums', err));
    fetch('/api/crm/sources')
      .then(res => res.json())
      .then(data => setSources(data))
      .catch(err => console.error('Failed to fetch sources', err));
  }, []);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const method = lead ? 'PUT' : 'POST';
      const url = lead ? `/api/crm/leads/${lead.id}` : '/api/crm/leads/';
      // Clean up formData: convert "" to null for integer fields and ensure priority is string/null
      const intFields = [
        'campaign_id', 'user_id', 'team_id', 'medium_id', 'source_id'
      ];
      const allowedFields = [
        'campaign_id','source_id','medium_id','message_main_attachment_id','message_bounce','user_id','team_id','company_id','stage_id','color','recurring_plan','partner_id','title','lang_id','state_id','country_id','lost_reason_id','create_uid','write_uid','phone_sanitized','email_normalized','email_cc','name','referred','type','priority','contact_name','partner_name','function','email_from','phone','mobile','phone_state','email_state','website','street','street2','zip','city','date_deadline','lead_properties','description','expected_revenue','prorated_revenue','recurring_revenue','recurring_revenue_monthly','recurring_revenue_monthly_prorated','active','date_closed','date_action_last','date_open','date_last_stage_update','date_conversion','create_date','write_date','day_open','day_close','probability','automated_probability','reveal_id','project_count','iap_enrich_done'
      ];
      let cleanedData = { ...formData };
      intFields.forEach(field => {
        if (cleanedData[field] === "") cleanedData[field] = null;
        else if (typeof cleanedData[field] === "string" && !isNaN(cleanedData[field]) && cleanedData[field] !== "") {
          cleanedData[field] = parseInt(cleanedData[field], 10);
        }
      });
      // Ensure priority is string or null
      if (cleanedData.priority === 0 || cleanedData.priority === '') cleanedData.priority = null;
      else cleanedData.priority = String(cleanedData.priority);
      // Always set type to 'lead' for new leads
      if (!lead) cleanedData.type = 'lead';
      // Filter only allowed fields
      cleanedData = Object.fromEntries(Object.entries(cleanedData).filter(([k]) => allowedFields.includes(k)));
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanedData)
      });
      if (!res.ok) throw new Error('Failed to save lead');
      if (reloadLeads) reloadLeads();
      if (onClose) onClose();
    } catch (error) {
      console.error('Error saving lead:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!lead) return;
    if (!window.confirm('Are you sure you want to delete this lead?')) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/crm/leads/${lead.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete lead');
      if (reloadLeads) reloadLeads();
      if (onClose) onClose();
    } catch (error) {
      console.error('Error deleting lead:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateContact = () => {
    // TODO: Implement create contact functionality
    console.log('Creating contact from lead');
  };

  const handleConvertToOpportunity = async () => {
    if (!lead) return;
    setIsSubmitting(true);
    try {
      const intFields = [
        'campaign_id', 'user_id', 'team_id', 'medium_id', 'source_id'
      ];
      const allowedFields = [
        'campaign_id','source_id','medium_id','message_main_attachment_id','message_bounce','user_id','team_id','company_id','stage_id','color','recurring_plan','partner_id','title','lang_id','state_id','country_id','lost_reason_id','create_uid','write_uid','phone_sanitized','email_normalized','email_cc','name','referred','type','priority','contact_name','partner_name','function','email_from','phone','mobile','phone_state','email_state','website','street','street2','zip','city','date_deadline','lead_properties','description','expected_revenue','prorated_revenue','recurring_revenue','recurring_revenue_monthly','recurring_revenue_monthly_prorated','active','date_closed','date_action_last','date_open','date_last_stage_update','date_conversion','create_date','write_date','day_open','day_close','probability','automated_probability','reveal_id','project_count','iap_enrich_done'
      ];
      let cleanedData = { ...formData, type: 'opportunity' };
      intFields.forEach(field => {
        if (cleanedData[field] === "") cleanedData[field] = null;
        else if (typeof cleanedData[field] === "string" && !isNaN(cleanedData[field]) && cleanedData[field] !== "") {
          cleanedData[field] = parseInt(cleanedData[field], 10);
        }
      });
      // Ensure priority is string or null
      if (cleanedData.priority === 0 || cleanedData.priority === '') cleanedData.priority = null;
      else cleanedData.priority = String(cleanedData.priority);
      // Filter only allowed fields
      cleanedData = Object.fromEntries(Object.entries(cleanedData).filter(([k]) => allowedFields.includes(k)));
      const res = await fetch(`/api/crm/leads/${lead.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanedData)
      });
      if (!res.ok) throw new Error('Failed to convert to opportunity');
      if (reloadLeads) reloadLeads();
      if (onClose) onClose();
    } catch (error) {
      console.error('Error converting to opportunity:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMarkAsLost = () => {
    // TODO: Implement mark as lost functionality
    console.log('Marking lead as lost');
  };

  // Status selector logic
  const statuses = ['New', 'Inprogress', 'Lost'];

  const handleStatusChange = (status) => {
    setFormData((prev) => ({ ...prev, status }));
  };

  return (
    <div className="w-full">
      {/* Top bar: left = back+buttons, right = status selector */}
      <div className="flex items-start justify-between mb-1">
        <div className="flex flex-col">
          <button 
            className="flex items-center gap-2 text-green-700 hover:underline text-sm mb-2"
            onClick={onClose}
          >
            <ArrowLeft size={16} /> Back to Leads
          </button>
          <div className="flex items-center gap-2">
            <button 
              onClick={handleCreateContact}
              className="bg-green-600 text-white px-3 py-1.5 rounded flex items-center gap-2 text-sm hover:bg-green-700 transition-colors"
            >
              <User size={16} /> Create Contact
            </button>
            <button 
              onClick={handleConvertToOpportunity}
              className="bg-green-500 text-white px-3 py-1.5 rounded text-sm hover:bg-green-600 transition-colors"
            >
              Convert to Opportunity
            </button>
            <button 
              onClick={() => setShowMeetingModal(true)}
              className="bg-blue-600 text-white px-3 py-1.5 rounded flex items-center gap-2 text-sm hover:bg-blue-700 transition-colors"
              title="Schedule Meeting"
            >
              <Mail size={16} /> Schedule Meeting
            </button>
            <button 
              onClick={handleMarkAsLost}
              className="bg-red-600 text-white px-3 py-1.5 rounded text-sm hover:bg-red-700 transition-colors"
            >
              Lost
            </button>
            {/* Save/Cancel buttons if dirty */}
            {isDirty && (
              <>
                <button
                  type="button"
                  onClick={() => setFormData(JSON.parse(initialFormRef.current))}
                  className="px-4 py-1.5 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="lead-form"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 flex items-center gap-1 transition-colors text-sm"
                >
                  <Save size={14} />
                  {isSubmitting ? 'Saving...' : 'Save Lead'}
                </button>
              </>
            )}
            {lead && (
              <button
                onClick={handleDelete}
                className="bg-red-600 text-white px-3 py-1.5 rounded text-sm hover:bg-red-700 transition-colors"
                disabled={isSubmitting}
              >
                Delete
              </button>
            )}
          </div>
        </div>
        <div className="flex items-center gap-0.5 self-center">
          {statuses.map((status, idx) => (
            <React.Fragment key={status}>
              <button
                type="button"
                onClick={() => handleStatusChange(status)}
                className={`text-sm px-1 transition-colors focus:outline-none ${
                  formData.status === status
                    ? 'font-bold underline underline-offset-4 text-green-700'
                    : 'text-gray-500 hover:text-green-700'
                }`}
                style={{ background: 'none', border: 'none' }}
              >
                {status === 'Inprogress' ? 'In Progress' : status}
              </button>
              {idx < statuses.length - 1 && (
                <span className="text-gray-400 px-1 select-none">/</span>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="bg-white shadow rounded-lg p-4 mt-0">
        <form id="lead-form" onSubmit={handleSubmit}>
          {/* Basic Information Section */}
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-2 flex items-center gap-1">
              <User size={16} className="text-green-600" />
              Basic Information
            </h3>
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Subject *</label>
                <input 
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                  placeholder="e.g. Product Pricing Inquiry"
                />
              </div>
            </div>
          </div>

          {/* Company & Contact Section */}
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-2 flex items-center gap-1">
              <Building size={16} className="text-green-600" />
              Company & Contact
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Company</label>
                <input 
                  name="partner_name"
                  value={formData.partner_name}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                  placeholder="Company name"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Contact</label>
                <input 
                  name="contact_name"
                  value={formData.contact_name}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                  placeholder="Contact name"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
                <input 
                  name="email_from"
                  type="email"
                  value={formData.email_from}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                  placeholder="email@company.com"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Phone</label>
                <input 
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                  placeholder="Phone number"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Position</label>
                <input 
                  name="job_position"
                  value={formData.job_position}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                  placeholder="Job position"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Website</label>
                <input 
                  name="website"
                  value={formData.website}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                  placeholder="www.company.com"
                />
              </div>
            </div>
          </div>

          {/* Location Section */}
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-2 flex items-center gap-1">
              <Star size={16} className="text-green-600" />
              Location
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">City</label>
                <input 
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                  placeholder="City"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">State</label>
                <select 
                  name="state"
                  value={formData.state}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                >
                  <option value="">Select State</option>
                  {mockStates.map((s) => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Country</label>
                <input 
                  name="country"
                  value={formData.country}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                  placeholder="Country"
                />
              </div>
            </div>
          </div>

          {/* Sales & Assignment Section */}
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-2 flex items-center gap-1">
              <User size={16} className="text-green-600" />
              Sales & Assignment
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Assigned To</label>
                <select 
                  name="user_id"
                  value={formData.user_id}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                >
                  <option value="">Select Salesperson</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>{user.username} ({user.email})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Sales Team</label>
                <select 
                  name="team_id"
                  value={formData.team_id}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                >
                  <option value="">Select Sales Team</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Priority</label>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`${star <= priority ? 'text-yellow-400' : 'text-gray-300'} hover:text-yellow-300 transition-colors`}
                      onClick={() => setPriority(star)}
                      style={{ cursor: 'pointer' }}
                      fill={star <= priority ? '#facc15' : 'none'}
                      size={16}
                    />
                  ))}
                  <span className="ml-1 text-xs text-gray-600">({priority}/5)</span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Tags</label>
                <input 
                  name="tags"
                  value={formData.tags}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                  placeholder="hot, enterprise, follow-up"
                />
              </div>
            </div>
          </div>

          {/* Campaign & Source Section */}
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-2 flex items-center gap-1">
              <Star size={16} className="text-green-600" />
              Campaign & Source
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Campaign</label>
                <select 
                  name="campaign_id"
                  value={formData.campaign_id}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                >
                  <option value="">Select Campaign</option>
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Source</label>
                <select 
                  name="source_id"
                  value={formData.source_id}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                >
                  <option value="">Select Source</option>
                  {sources.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Medium</label>
                <select 
                  name="medium_id"
                  value={formData.medium_id}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                >
                  <option value="">Select Medium</option>
                  {mediums.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Referred By</label>
                <input 
                  name="referred"
                  value={formData.referred}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                  placeholder="Referral source"
                />
              </div>
            </div>
          </div>

          {/* Notes Section */}
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-2 flex items-center gap-1">
              <Star size={16} className="text-green-600" />
              Notes & Additional Info
            </h3>
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Internal Notes</label>
                <textarea 
                  name="internal_notes"
                  value={formData.internal_notes}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                  rows={2} 
                  placeholder="Enter internal notes..."
                />
              </div>
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  id="auto-assign"
                  name="auto_assign"
                  checked={formData.auto_assign}
                  onChange={handleInputChange}
                  className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                />
                <label htmlFor="auto-assign" className="text-xs font-medium text-gray-700">Automatic Assignment</label>
              </div>
            </div>
          </div>
        </form>
      </div>
      
      {/* Meeting Scheduling Modal */}
      <MeetingSchedulingModal
        isOpen={showMeetingModal}
        onClose={() => setShowMeetingModal(false)}
        leadData={formData}
      />
    </div>
  );
};

export default LeadForm; 