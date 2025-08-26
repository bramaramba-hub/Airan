import React, { useState, useEffect, useRef } from 'react';
import FormCard from '@/components/common/FormCard';
import { ArrowLeft, Phone, Mail, Building, User, Star, Save, X } from 'lucide-react';
import MeetingSchedulingModal from './MeetingSchedulingModal';
import api from '@/services/api';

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
    state_id: lead?.state_id || '',
    phone: lead?.phone || '',
    country_id: lead?.country_id || '',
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
    state_id: lead?.state_id || '',
    phone: lead?.phone || '',
    country_id: lead?.country_id || '',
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
  const [teamMembers, setTeamMembers] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [mediums, setMediums] = useState([]);
  const [sources, setSources] = useState([]);
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [filteredStates, setFilteredStates] = useState([]);

  // Helper function to safely render options
  const renderOptions = (items, displayField = 'name', valueField = 'id', additionalFields = {}) => {
    if (!Array.isArray(items)) return null;
    
    return items
      .filter(item => 
        item && 
        typeof item === 'object' && 
        item[valueField] !== undefined && 
        item[valueField] !== null &&
        item[displayField] !== undefined && 
        item[displayField] !== null
      )
      .map(item => {
        const displayValue = String(item[displayField] || '');
        const optionValue = item[valueField];
        const additionalText = Object.keys(additionalFields)
          .map(key => item[additionalFields[key]])
          .filter(Boolean)
          .join(' ');
        
        return (
          <option key={optionValue} value={optionValue}>
            {displayValue}{additionalText ? ` (${additionalText})` : ''}
          </option>
        );
      });
  };

  // Debug function to check countries and states data
  const debugCountriesStates = async () => {
    try {
      const response = await api.get('/crm/debug/countries-states');
      const data = response.data;
      console.log('Debug countries and states data:', data);
      alert(`Debug data logged to console. Found ${data.total_countries} countries, ${data.active_countries} active, ${data.countries_with_states} with states.`);
    } catch (error) {
      console.error('Debug error:', error);
      alert('Failed to fetch debug data');
    }
  };

  useEffect(() => {
    // Helper function to validate and sanitize data
    const sanitizeData = (data) => {
      if (!Array.isArray(data)) {
        console.warn('API returned non-array data:', data);
        return [];
      }
      return data.filter(item => 
        item && 
        typeof item === 'object' && 
        item.id !== undefined && 
        item.id !== null &&
        item.name !== undefined && 
        item.name !== null
      ).map(item => ({
        id: item.id,
        name: String(item.name || ''),
        ...item
      }));
    };

    // Remove static users loading - will load team members dynamically based on selected team
    
    api.get('/crm/teams/')
      .then(res => {
        console.log('DEBUG: Teams response:', res.data);
        setTeams(sanitizeData(res.data));
      })
      .catch(err => {
        console.error('Failed to fetch teams', err);
        setTeams([]);
      });
      
    api.get('/crm/campaigns')
      .then(res => setCampaigns(sanitizeData(res.data)))
      .catch(err => {
        console.error('Failed to fetch campaigns', err);
        setCampaigns([]);
      });
      
        api.get('/crm/mediums')
      .then(res => setMediums(sanitizeData(res.data)))
      .catch(err => {
        console.error('Failed to fetch mediums', err);
        setMediums([]);
      });
      
    api.get('/crm/sources')
      .then(res => setSources(sanitizeData(res.data)))
      .catch(err => {
        console.error('Failed to fetch sources', err);
        setSources([]);
      });
      
    api.get('/crm/countries')
      .then(res => {
        console.log('Raw countries data:', res.data); // Debug log
        const sanitizedData = sanitizeData(res.data);
        console.log('Sanitized countries data:', sanitizedData); // Debug log
        setCountries(sanitizedData);
        if (sanitizedData.length === 0) {
          console.warn('No countries found in database. Please add countries first.');
        }
      })
      .catch(err => {
        console.error('Failed to fetch countries:', err);
        console.error('Error details:', err.response?.data || err.message);
        setCountries([]);
        
        // Show user-friendly error message
        if (err.message.includes('404')) {
          console.error('Countries endpoint not found - check backend routing');
        } else if (err.message.includes('422')) {
          console.error('API validation error - check backend route configuration');
        } else if (err.message.includes('500')) {
          console.error('Server error - check backend logs');
        }
      });
  }, []);

  useEffect(() => {
    // Fetch all states by getting states for each country
    const fetchAllStates = async () => {
      try {
        // First get all countries
        const countriesRes = await fetch('/api/crm/countries');
        if (!countriesRes.ok) throw new Error('Failed to fetch countries');
        const countries = await countriesRes.json();
        
        // Then fetch states for each country
        const allStates = [];
        for (const country of countries) {
          try {
            const statesRes = await fetch(`/api/crm/states/${country.id}`);
            if (statesRes.ok) {
              const states = await statesRes.json();
              allStates.push(...states);
            }
          } catch (err) {
            console.warn(`Failed to fetch states for country ${country.id}:`, err);
          }
        }
        
        console.log('Combined all states data:', allStates);
        
        const sanitizedStates = allStates.filter(item => 
          item && 
          typeof item === 'object' && 
          item.id !== undefined && 
          item.id !== null &&
          item.name !== undefined && 
          item.name !== null
        ).map(item => ({
          id: item.id,
          name: String(item.name || ''),
          country_id: item.country_id,
          country_name: item.country_name,
          ...item
        }));
        
        console.log('Sanitized all states data:', sanitizedStates);
        setStates(sanitizedStates);
        setFilteredStates(sanitizedStates);
        
        if (sanitizedStates.length === 0) {
          console.warn('No states found in database. Please add states first.');
        }
      } catch (err) {
        console.error('Failed to fetch all states:', err);
        setStates([]);
        setFilteredStates([]);
      }
    };
    
    fetchAllStates();
    
    // If editing an existing lead with a team_id, load team members
    if (lead?.team_id) {
      loadTeamMembers(lead.team_id);
    }
  }, []); // Only run once on component mount

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // If team_id changed, load team members for that team
    if (name === 'team_id') {
      if (value) {
        loadTeamMembers(value);
      } else {
        // If no team selected, clear team members
        setTeamMembers([]);
        setFormData(prev => ({ ...prev, user_id: '' }));
      }
    }
    
    // Handle state selection - auto-populate country
    if (name === 'state_id') {
      if (value) {
        // State selected - find and set the corresponding country
        const selectedState = states.find(state => state.id == value);
        if (selectedState && selectedState.country_id) {
          setFormData(prev => ({ ...prev, country_id: selectedState.country_id }));
          console.log('Auto-populated country:', selectedState.country_name, 'for state:', selectedState.name);
        } else {
          // Clear country if state doesn't have a valid country_id
          setFormData(prev => ({ ...prev, country_id: '' }));
          console.log('No country found for selected state');
        }
      } else {
        // State cleared - clear country as well
        setFormData(prev => ({ ...prev, country_id: '' }));
        console.log('State cleared, cleared country selection');
      }
    }
    
    // Handle country selection - clear state if country changes manually
    if (name === 'country_id') {
      if (value) {
        // Only clear state if it doesn't match the new country
        const currentState = states.find(state => state.id == formData.state_id);
        if (currentState && currentState.country_id != value) {
          setFormData(prev => ({ ...prev, state_id: '' }));
          console.log('Country changed, cleared state selection');
        }
      }
    }
  };

  const loadTeamMembers = async (teamId) => {
    try {
      console.log('DEBUG: Loading team members for team ID:', teamId);
      const response = await api.get(`/crm/team-members/${teamId}`);
      console.log('DEBUG: Team members response:', response.data);
      
      // Sanitize team members data
      const sanitizedMembers = response.data
        .filter(member => 
          member && 
          typeof member === 'object' && 
          member.user_id !== undefined && 
          member.user_id !== null &&
          member.user_name !== undefined && 
          member.user_name !== null
        )
        .map(member => ({
          id: member.user_id, // Use user_id as the value for the dropdown
          name: member.user_name,
          email: member.user_email,
          ...member
        }));
      
      setTeamMembers(sanitizedMembers);
      
      // Clear the assigned user if they're not in the new team
      setFormData(prev => {
        if (prev.user_id && !sanitizedMembers.find(m => m.id == prev.user_id)) {
          return { ...prev, user_id: '' };
        }
        return prev;
      });
      
    } catch (error) {
      console.error('Failed to fetch team members:', error);
      setTeamMembers([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const method = lead ? 'PUT' : 'POST';
      const url = lead ? `/api/crm/leads/${lead.id}` : '/api/crm/leads/';
      // Clean up formData: convert "" to null for integer fields and ensure priority is string/null
      const intFields = [
        'campaign_id', 'user_id', 'team_id', 'medium_id', 'source_id', 'country_id', 'state_id'
      ];
      const allowedFields = [
        'campaign_id','source_id','medium_id','message_main_attachment_id','message_bounce','user_id','team_id','company_id','tenant_id','stage_id','color','recurring_plan','partner_id','title','lang_id','state_id','country_id','lost_reason_id','create_uid','write_uid','phone_sanitized','email_normalized','email_cc','name','referred','type','priority','contact_name','partner_name','function','email_from','phone','mobile','phone_state','email_state','website','street','street2','zip','city','date_deadline','lead_properties','description','expected_revenue','prorated_revenue','recurring_revenue','recurring_revenue_monthly','recurring_revenue_monthly_prorated','active','date_closed','date_action_last','date_open','date_last_stage_update','date_conversion','create_date','write_date','day_open','day_close','probability','automated_probability','reveal_id','project_count','iap_enrich_done'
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
      if (!lead) {
        cleanedData.type = 'lead';
        cleanedData.active = true;
      }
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

  const handleCreateContact = async () => {
    try {
      // Prepare data for enhanced customer creation
      const customerData = {
        lead_id: formData.id || 0,
        company_name: formData.partner_name || null,
        contact_name: formData.contact_name || null,
      email: formData.email_from,
      phone: formData.phone,
      mobile: formData.mobile,
        website: formData.website,
      street: formData.street,
      street2: formData.street2,
      city: formData.city,
        state_id: formData.state_id && formData.state_id !== '' ? parseInt(formData.state_id) : null,
      zip: formData.zip,
        country_id: formData.country_id && formData.country_id !== '' ? parseInt(formData.country_id) : null,
        function: formData.function,
        title: formData.title
      };

      console.log('Creating customer from lead with data:', customerData);

      const response = await api.post('/crm/partners/create-from-lead', customerData);
      const result = response.data;
      
      if (result.success) {
        // Show appropriate success message based on what was created
        if (result.type === 'company_with_contact') {
          alert(`✅ Company "${result.company_name}" and contact "${result.contact_name}" created successfully!`);
        } else if (result.type === 'company_only') {
          alert(`✅ Company "${result.company_name}" created successfully!`);
        } else if (result.type === 'individual') {
          alert(`✅ Individual customer "${result.customer_name}" created successfully!`);
        } else {
          alert('✅ Customer created successfully!');
        }
        
        console.log('Customer created:', result);
      }
    } catch (error) {
      console.error('Error creating customer:', error);
      alert('❌ Error creating customer: ' + error.message);
    }
  };

  const handleConvertToOpportunity = async () => {
    if (!lead) return;
    setIsSubmitting(true);
    try {
      // 1. Try to find a matching partner by name or email
      let partnerId = null;
      let searchName = formData.contact_name || formData.partner_name || formData.name;
      let searchEmail = formData.email_from;
      // Fetch all partners (could be optimized with a backend search endpoint)
      const partnersRes = await fetch('/api/crm/partners');
      const partners = partnersRes.ok ? await partnersRes.json() : [];
      if (partners.length > 0) {
        // Try to match by name or email
        const match = partners.find(p =>
          (searchEmail && p.email && p.email.toLowerCase() === searchEmail.toLowerCase()) ||
          (searchName && p.name && p.name.toLowerCase() === searchName.toLowerCase())
        );
        if (match) partnerId = match.id;
      }
      // 2. If not found, create the partner
      if (!partnerId) {
        const partnerPayload = {
          name: searchName,
          email: searchEmail,
          phone: formData.phone,
          mobile: formData.mobile,
          company_name: formData.partner_name,
          street: formData.street,
          street2: formData.street2,
          city: formData.city,
          state_id: formData.state_id,
          zip: formData.zip,
          country_id: formData.country_id,
          website: formData.website,
          job_position: formData.job_position,
        };
        const createRes = await fetch('/api/crm/partners', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(partnerPayload)
        });
        if (createRes.ok) {
          const created = await createRes.json();
          partnerId = created.id;
        }
      }
      // 3. Prepare opportunity payload
      const intFields = [
        'campaign_id', 'user_id', 'team_id', 'medium_id', 'source_id', 'country_id', 'state_id'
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
      // Always include partner_id
      if (partnerId) cleanedData.partner_id = partnerId;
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
      alert('Error converting to opportunity: ' + error.message);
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
            className="flex items-center gap-1 text-white hover:underline text-xs mb-2"
            onClick={onClose}
          >
            <ArrowLeft size={14} /> Back to Leads
          </button>
          <div className="flex items-center gap-1 flex-wrap">
            {/* Save/Cancel buttons if dirty */}
            {isDirty && (
              <>
                <button
                  type="submit"
                  form="lead-form"
                  disabled={isSubmitting}
                  className="px-2 py-1 bg-green-700 text-white rounded hover:bg-green-800 disabled:opacity-50 flex items-center gap-1 transition-colors text-xs h-8 min-w-[80px] justify-center"
                >
                  <Save size={13} />
                  {isSubmitting ? 'Saving...' : 'Save Lead'}
                </button>
              </>
            )}
            <button 
              onClick={handleConvertToOpportunity}
              className="bg-green-700 text-white px-2 py-1 rounded text-xs hover:bg-green-800 transition-colors h-8 min-w-[120px] justify-center"
            >
              Convert to Opportunity
            </button>
            <button 
              onClick={handleCreateContact}
              className="bg-green-700 text-white px-2 py-1 rounded flex items-center gap-1 text-xs hover:bg-green-800 transition-colors h-8 min-w-[90px] justify-center"
            >
              <User size={14} /> Create Contact
            </button>
            <button 
              onClick={() => setShowMeetingModal(true)}
              className="bg-green-700 text-white px-2 py-1 rounded flex items-center gap-1 text-xs hover:bg-green-800 transition-colors h-8 min-w-[120px] justify-center"
              title="Schedule Meeting"
            >
              <Mail size={14} /> Schedule Meeting
            </button>
            <button 
              onClick={handleMarkAsLost}
              className="bg-green-700 text-white px-2 py-1 rounded text-xs hover:bg-green-800 transition-colors h-8 min-w-[50px] justify-center"
            >
              Lost
            </button>
            {isDirty && (
              <button
                type="button"
                onClick={() => setFormData(JSON.parse(initialFormRef.current))}
                className="px-2 py-1 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors text-xs h-8 min-w-[60px] justify-center"
              >
                Cancel
              </button>
            )}
            {lead && (
              <button
                onClick={handleDelete}
                className="bg-green-700 text-white px-2 py-1 rounded text-xs hover:bg-green-800 transition-colors h-8 min-w-[60px] justify-center"
                disabled={isSubmitting}
              >
                Delete
              </button>
            )}
            <button
              onClick={debugCountriesStates}
              className="bg-green-700 text-white px-2 py-1 rounded text-xs hover:bg-green-800 transition-colors h-8 min-w-[60px] justify-center"
              title="Debug Countries & States"
            >
              Debug
            </button>
          </div>
        </div>
        <div className="flex items-center gap-0.5 self-center ml-4">
          {statuses.map((status, idx) => (
            <React.Fragment key={status}>
              <button
                type="button"
                onClick={() => handleStatusChange(status)}
                className={`text-xs px-1 transition-colors focus:outline-none ${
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
              {/* Priority and Tags moved here */}
              <div className="flex flex-col md:flex-row gap-3">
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
                <div className="flex-1">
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
                  name="state_id"
                  value={formData.state_id}
                  onChange={handleInputChange}
                  className={`w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500 ${
                    formData.state_id ? 'text-gray-900 bg-white' : 'text-gray-500'
                  }`}
                >
                  <option value="">Select State</option>
                  {/* Show only state names without country names */}
                  {renderOptions(filteredStates)}
                </select>
                {!formData.state_id && filteredStates.length > 0 && (
                  <p className="text-xs text-gray-500 mt-1">
                    Select any state to automatically set the corresponding country
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Country</label>
                <select 
                  name="country_id"
                  value={formData.country_id}
                  onChange={handleInputChange}
                  className={`w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500 ${
                    formData.country_id ? 'text-gray-900 bg-white' : 'text-gray-500'
                  }`}
                  disabled={formData.state_id ? true : false}
                >
                  <option value="">Select Country</option>
                  {formData.state_id ? (
                    // If state is selected, only show the linked country
                    renderOptions(countries.filter(c => c.id == formData.country_id))
                  ) : (
                    // If no state selected, show all countries
                    renderOptions(countries)
                  )}
                </select>
                {formData.state_id && (
                  <p className="text-xs text-gray-500 mt-1">
                    Country automatically set based on selected state
                  </p>
                )}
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
              {/* Swap: Sales Team first, then Assigned To */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Sales Team</label>
                <select 
                  name="team_id"
                  value={formData.team_id}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                >
                  <option value="">Select Sales Team</option>
                  {renderOptions(teams)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Assigned To</label>
                <select 
                  name="user_id"
                  value={formData.user_id}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                  disabled={!formData.team_id}
                >
                  <option value="">
                    {formData.team_id ? 'Select Team Member' : 'Select Sales Team First'}
                  </option>
                  {renderOptions(teamMembers, 'name', 'id', { email: 'email' })}
                </select>
                {!formData.team_id && (
                  <p className="text-xs text-gray-500 mt-1">
                    Please select a Sales Team first to see available team members
                  </p>
                )}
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
                  {renderOptions(campaigns)}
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
                  {renderOptions(sources)}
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
                  {renderOptions(mediums)}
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
              {/*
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
              */}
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