/**
 * CRM Pipeline Component
 * 
 * This component implements a kanban-style sales pipeline for managing sales opportunities
 * through different stages of the sales process. It provides drag-and-drop functionality
 * to move opportunities between stages and detailed forms for opportunity management.
 * 
 * PIPELINE OVERVIEW:
 * The pipeline represents the sales funnel with 5 distinct stages:
 * 1. New - Initial leads/opportunities that need qualification
 * 2. Qualified - Leads that have been vetted and show potential
 * 3. Proposed - Opportunities where proposals/quotes have been sent
 * 4. Win - Successfully closed deals
 * 5. Lost - Opportunities that didn't convert
 * 
 * KANBAN CARD INFORMATION:
 * Each card in the kanban board displays:
 * - Title: The opportunity name/project title
 * - Company: The customer/company name
 * - Expected Revenue: One-time revenue amount (editable inline)
 * - Recurring Revenue: Ongoing revenue amount (editable inline)
 * - Frequency: For recurring revenue (Monthly/Quarterly/Annually)
 * - Owner: Salesperson assigned to the opportunity
 * - Stage: Current position in the sales pipeline
 * 
 * CARD FEATURES:
 * - Drag & Drop: Cards can be moved between stages by dragging
 * - Inline Editing: Revenue fields can be edited directly on cards
 * - Click to Edit: Clicking a card opens detailed form view
 * - Visual Indicators: Color-coded stages with revenue totals
 * 
 * DETAILED VIEW FEATURES:
 * - Complete opportunity information editing
 * - Quotation management with order lines
 * - Contact and company information
 * - Sales tracking and probability settings
 * - Internal notes and extra information tabs
 * 
 * REVENUE TRACKING:
 * - Expected Revenue: One-time payment for the opportunity
 * - Recurring Revenue: Ongoing payments (subscription/renewal)
 * - Stage Totals: Sum of all opportunities in each stage
 * - Probability: Success likelihood percentage for forecasting
 */

import React, { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import { User, Calendar, FileText, Phone, Mail, X } from 'lucide-react';
import { Dialog } from '@headlessui/react';
import { Trash } from 'react-feather';
import SalesQuotationForm from './SalesQuotationForm';
import LeadForm from './LeadForm';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import api from '@/services/api';

const FREQUENCY_OPTIONS = ['Monthly', 'Quarterly', 'Annually'];

const STAGES = [
  { key: 'New', color: 'bg-blue-500' },
  { key: 'Qualified', color: 'bg-green-500' },
  { key: 'Proposed', color: 'bg-yellow-500' },
  { key: 'Win', color: 'bg-purple-500' },
  { key: 'Lost', color: 'bg-red-500' },
];

const STAGE_MAP = {
  1: 'New',
  2: 'Qualified',
  3: 'Proposed',
  4: 'Win',
  5: 'Lost'
};

const STAGE_NAME_TO_ID = { New: 1, Qualified: 2, Proposed: 3, Win: 4, Lost: 5 };

function Pipeline() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const [records, setRecords] = useState([]);
  const [selected, setSelected] = useState(null); // for form view
  const [activeTab, setActiveTab] = useState('notes');
  const [showQuotationModal, setShowQuotationModal] = useState(false);
  const [quotationMode, setQuotationMode] = useState('list'); // 'list' | 'form' | 'detail'
  const [selectedQuotation, setSelectedQuotation] = useState(null);
  const [quotations, setQuotations] = useState([
    // Example mock data
    // { id: 1, number: 'SO001', date: '2024-06-10', status: 'Sent', customer: 'Glen Pharma', total: 1200, lines: [ ... ] }
  ]);
  const [quotationTab, setQuotationTab] = useState('order'); // 'order' | 'other'
  const [orderLines, setOrderLines] = useState([
    { product: '', description: '', qty: 1, uom: '', unitPrice: 0, taxes: 0, subtotal: 0 }
  ]);
  const [users, setUsers] = useState([]);
  const [partners, setPartners] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [mediums, setMediums] = useState([]);
  const [sources, setSources] = useState([]);
  const [salesTeams, setSalesTeams] = useState([]);
  
  // New state for quotation counter and list
  const [quotationCount, setQuotationCount] = useState(0);
  const [quotationsList, setQuotationsList] = useState([]);
  const [showQuotationsList, setShowQuotationsList] = useState(false);

  // Check for record in location state (from URL navigation)
  useEffect(() => {
    if (location.state?.record) {
      console.log('🔍 Found record in location state:', location.state.record);
      setSelected(location.state.record);
    }
  }, [location.state]);

  // Check for record ID in URL parameters
  useEffect(() => {
    if (params.id) {
      console.log('🔍 Found record ID in URL params:', params.id);
      // Find the record by ID from the records array
      const record = records.find(r => r.id.toString() === params.id);
      if (record) {
        console.log('🔍 Found record from URL params:', record);
        setSelected(record);
      }
    }
  }, [params.id, records]);

  // Monitor selected state changes
  useEffect(() => {
    console.log('🔍 Selected state changed to:', selected);
    if (selected) {
      console.log('🔍 Form view should now be displayed');
    } else {
      console.log('🔍 Kanban view should now be displayed');
    }
  }, [selected]);

  // Function to fetch quotation count and list for selected opportunity
  const fetchQuotationsForOpportunity = async (leadId) => {
    if (!leadId) return; // Prevent fetch if no id
    try {
      const response = await fetch(`/api/crm/sale_orders?opportunity_id=${leadId}`);
      if (!response.ok) {
        console.error('Failed to fetch quotations:', response.status, response.statusText);
        setQuotationsList([]);
        setQuotationCount(0);
        return;
      }
      const quotations = await response.json();
      // Ensure quotations is an array before setting it
      if (Array.isArray(quotations)) {
        setQuotationsList(quotations);
        setQuotationCount(quotations.length);
      } else {
        console.error('Invalid quotations data received:', quotations);
        setQuotationsList([]);
        setQuotationCount(0);
      }
    } catch (error) {
      console.error('Failed to fetch quotations:', error);
      setQuotationsList([]);
      setQuotationCount(0);
    }
  };

  // Update when opportunity is selected
  useEffect(() => {
    if (selected && selected.id) {
      fetchQuotationsForOpportunity(selected.id);
    } else {
      setQuotationsList([]);
      setQuotationCount(0);
    }
  }, [selected]);



  // Fetch opportunities from backend
  useEffect(() => {
    fetch('/api/crm/leads/?type=opportunity')
      .then(res => res.json())
      .then(data => {
        const mapped = data.map(item => ({
          id: item.id,
          title: item.name,
          company: item.partner_name,
          partner_id: item.partner_id,
          expectedRevenue: item.expected_revenue,
          recurringRevenue: item.recurring_revenue,
          frequency: item.recurring_revenue_monthly ? 'Monthly' : '',
          owner: item.user_id,
          stage: STAGE_MAP[item.stage_id] || 'New',
          campaign_id: item.campaign_id,
          medium_id: item.medium_id,
          source_id: item.source_id,
          team_id: item.team_id,
          // Contact and company fields
          email: item.email_from,
          phone: item.phone,
          mobile: item.mobile,
          contactName: item.contact_name,
          website: item.website,
          dateDeadline: item.date_deadline,
          description: item.description,
          // Address and extra fields
          industry: item.industry || '',
          revenue: item.expected_revenue,
          street: item.street,
          street2: item.street2,
          city: item.city,
          state: item.state,
          zip: item.zip,
          country: item.country,
          referredBy: item.referred,
          function: item.function,
          create_date: item.create_date, // Add create_date to the mapped object
        }));
        setRecords(mapped);
      })
      .catch(err => console.error('Failed to fetch opportunities', err));
  }, []); // No dependencies needed since we use static constants

  useEffect(() => {
    fetch('/api/sys/users').then(res => res.json()).then(setUsers);
  }, []);

  // Fetch dropdown data
  useEffect(() => {
    fetch('/api/sys/campaigns')
      .then(res => res.json())
      .then(data => {
        console.log('🔍 Campaigns data:', data);
        setCampaigns(Array.isArray(data) ? data : []);
      })
      .catch(err => {
        console.error('Failed to fetch campaigns:', err);
        setCampaigns([]);
      });
    
    fetch('/api/sys/mediums')
      .then(res => res.json())
      .then(data => {
        console.log('🔍 Mediums data:', data);
        setMediums(Array.isArray(data) ? data : []);
      })
      .catch(err => {
        console.error('Failed to fetch mediums:', err);
        setMediums([]);
      });
    
    fetch('/api/sys/sources')
      .then(res => res.json())
      .then(data => {
        console.log('🔍 Sources data:', data);
        setSources(Array.isArray(data) ? data : []);
      })
      .catch(err => {
        console.error('Failed to fetch sources:', err);
        setSources([]);
      });
    
    fetch('/api/sys/teams')
      .then(res => res.json())
      .then(data => {
        console.log('🔍 Sales teams data:', data);
        setSalesTeams(Array.isArray(data) ? data : []);
      })
      .catch(err => {
        console.error('Failed to fetch sales teams:', err);
        setSalesTeams([]);
      });
    
    fetch('/api/crm/leads/api/partners')
      .then(res => res.json())
      .then(data => {
        console.log('🔍 Partners data:', data);
        setPartners(Array.isArray(data) ? data : []);
      })
      .catch(err => {
        console.error('Failed to fetch partners:', err);
        setPartners([]);
      });
  }, []);

  // Group records by stage for easier rendering, latest first in each stage
  const recordsByStage = STAGES.reduce((acc, stage) => {
    acc[stage.key] = records
      .filter(r => r.stage === stage.key)
      .sort((a, b) => {
        const dateA = a.create_date ? new Date(a.create_date) : null;
        const dateB = b.create_date ? new Date(b.create_date) : null;
        if (dateA && dateB) return dateB - dateA;
        if (dateA) return -1;
        if (dateB) return 1;
        return (b.id || 0) - (a.id || 0);
      });
    return acc;
  }, {});
  
  console.log('Records by stage:', recordsByStage);

  // Calculate totals for each stage
  const getStageTotals = (stageKey) => {
    const stageRecords = recordsByStage[stageKey] || [];
    const expected = stageRecords.reduce((sum, r) => sum + (Number(r.expectedRevenue) || 0), 0);
    const recurring = stageRecords.reduce((sum, r) => sum + (Number(r.recurringRevenue) || 0), 0);
    return { expected, recurring };
  };

  // Handle drag end
  const onDragEnd = async (result) => {
    console.log('onDragEnd called with result:', result);
    const { source, destination, draggableId } = result;
    
    if (!destination) {
      console.log('No destination, returning');
      return;
    }
    
    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      console.log('Same position, returning');
      return;
    }
    
    // Find the record
    const recordId = parseInt(draggableId.replace('record-', ''));
    console.log('Looking for record with ID:', recordId);
    const record = records.find(r => r.id === recordId);
    
    if (!record) {
      console.log('Record not found');
      return;
    }
    
    console.log('Found record:', record);
    console.log('Moving from', source.droppableId, 'to', destination.droppableId);
    console.log('Stage mappings:', { STAGE_MAP, STAGE_NAME_TO_ID });
    console.log('Target stage ID:', STAGE_NAME_TO_ID[destination.droppableId]);
    
    // Update the stage locally first
    const updated = records.map(r =>
      r.id === recordId ? { ...r, stage: destination.droppableId } : r
    );
    setRecords(updated);
    
    // Save the stage change to backend
    try {
      const payload = {
        name: record.title,
        type: 'opportunity',
        stage_id: STAGE_NAME_TO_ID[destination.droppableId]
      };
      
      console.log('Sending payload to backend:', payload);
      console.log('API endpoint:', `/crm/leads/${recordId}`);
      
      const res = await fetch(`/api/crm/leads/${recordId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      console.log('Backend response:', res);
      
      if (res.status !== 200) {
        console.error('Failed to update stage, status:', res.status);
        // Revert the local change if backend update failed
        setRecords(records);
      } else {
        console.log('Stage updated successfully');
      }
    } catch (error) {
      console.error('Error updating stage:', error);
      // Revert the local change if backend update failed
      setRecords(records);
    }
  };

  // Handle inline card field change
  const handleCardChange = async (id, field, value) => {
    const record = records.find(r => r.id === id);
    if (!record) return;
    
    // Update locally first
    setRecords(records => records.map(r =>
      r.id === id ? { ...r, [field]: value } : r
    ));
    
    // Save to backend
    try {
      const payload = {
        name: record.title,
        type: 'opportunity'
      };
      
      // Map frontend field names to backend field names
      if (field === 'expectedRevenue') payload.expected_revenue = value;
      else if (field === 'recurringRevenue') payload.recurring_revenue = value;
      else if (field === 'frequency') {
        payload.recurring_revenue_monthly = value === 'Monthly';
      }
      
      const res = await fetch(`/api/crm/leads/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (res.status !== 200) {
        console.error('Failed to update field');
        // Revert the local change if backend update failed
        setRecords(records);
      }
    } catch (error) {
      console.error('Error updating field:', error);
      // Revert the local change if backend update failed
      setRecords(records);
    }
  };

  // Handler for quotations icon click
  const handleQuotationsClick = () => {
    if (quotations.length === 0) {
      setQuotationMode('form');
    } else {
      setQuotationMode('list');
    }
    setShowQuotationModal(true);
  };

  // Handler for creating new quotation
  const handleNewQuotation = () => {
    setSelectedQuotation(null);
    setQuotationMode('form');
  };

  // Handler for viewing quotation details
  const handleViewQuotation = (quotation) => {
    setSelectedQuotation(quotation);
    setQuotationMode('detail');
  };

  // Handler for closing modal
  const handleCloseQuotationModal = () => {
    setShowQuotationModal(false);
    setQuotationMode('list');
    setSelectedQuotation(null);
  };

  // Handler to add a new row
  const handleAddOrderLine = () => {
    setOrderLines([...orderLines, { product: '', description: '', qty: 1, uom: '', unitPrice: 0, taxes: 0, subtotal: 0 }]);
  };

  // Handler to update a field in an order line
  const handleOrderLineChange = (idx, field, value) => {
    setOrderLines(lines => lines.map((line, i) =>
      i === idx ? { ...line, [field]: value, subtotal: field === 'qty' || field === 'unitPrice' ? (field === 'qty' ? value : line.qty) * (field === 'unitPrice' ? value : line.unitPrice) : line.subtotal } : line
    ));
  };

  // Handler to remove an order line
  const handleRemoveOrderLine = (idx) => {
    setOrderLines(lines => lines.filter((_, i) => i !== idx));
  };

  // CRUD operations
  const handleSave = async (opportunity) => {
    // Check if this is a new opportunity by seeing if it exists in our records
    const existingRecord = records.find(r => r.id === opportunity.id);
    const isNewOpportunity = !existingRecord;
    const method = isNewOpportunity ? 'POST' : 'PUT';
    const url = isNewOpportunity ? '/api/crm/leads/' : `/api/crm/leads/${opportunity.id}`;
    const payload = {
      name: opportunity.title,
      type: 'opportunity',
    };
    if (opportunity.partner_id) payload.partner_id = opportunity.partner_id;
    if (opportunity.company) payload.partner_name = opportunity.company;
    if (opportunity.expectedRevenue !== undefined) payload.expected_revenue = opportunity.expectedRevenue;
    if (opportunity.recurringRevenue !== undefined) payload.recurring_revenue = opportunity.recurringRevenue;
    if (opportunity.owner) payload.user_id = opportunity.owner;
    if (opportunity.stage && STAGE_NAME_TO_ID[opportunity.stage]) payload.stage_id = STAGE_NAME_TO_ID[opportunity.stage];
    if (opportunity.campaign_id) payload.campaign_id = opportunity.campaign_id;
    if (opportunity.medium_id) payload.medium_id = opportunity.medium_id;
    if (opportunity.source_id) payload.source_id = opportunity.source_id;
    if (opportunity.team_id) payload.team_id = opportunity.team_id;
    // Contact and company fields
    if (opportunity.email) payload.email_from = opportunity.email;
    if (opportunity.phone) payload.phone = opportunity.phone;
    if (opportunity.mobile) payload.mobile = opportunity.mobile;
    if (opportunity.contactName) payload.contact_name = opportunity.contactName;
    if (opportunity.website) payload.website = opportunity.website;
    if (opportunity.dateDeadline) {
      payload.date_deadline = opportunity.dateDeadline.length === 10
        ? `${opportunity.dateDeadline}T00:00:00`
        : opportunity.dateDeadline;
    }
    if (opportunity.description) payload.description = opportunity.description;
    // Address and extra fields
    if (opportunity.revenue) payload.expected_revenue = opportunity.revenue;
    if (opportunity.street) payload.street = opportunity.street;
    if (opportunity.street2) payload.street2 = opportunity.street2;
    if (opportunity.city) payload.city = opportunity.city;
    if (opportunity.state) payload.state = opportunity.state;
    if (opportunity.zip) payload.zip = opportunity.zip;
    if (opportunity.country) payload.country = opportunity.country;
    if (opportunity.referredBy) payload.referred = opportunity.referredBy;
    if (opportunity.function) payload.function = opportunity.function;
    if (opportunity.industry) payload.industry = opportunity.industry;
    // ...add other fields as needed
    const res = isNewOpportunity 
      ? await fetch('/api/crm/leads/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
      : await fetch(`/api/crm/leads/${opportunity.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
    
    if (res.status !== 200 && res.status !== 201) throw new Error('Failed to save opportunity');
    // Reload records
    const updatedResponse = await fetch('/api/crm/leads/?type=opportunity');
    const updated = await updatedResponse.json();
    const mapped = updated.map(item => ({
      id: item.id,
      title: item.name,
      company: item.partner_name,
      partner_id: item.partner_id,
      expectedRevenue: item.expected_revenue,
      recurringRevenue: item.recurring_revenue,
      frequency: item.recurring_revenue_monthly ? 'Monthly' : '',
      owner: item.user_id,
      stage: STAGE_MAP[item.stage_id] || 'New',
      campaign_id: item.campaign_id,
      medium_id: item.medium_id,
      source_id: item.source_id,
      team_id: item.team_id,
      // Contact and company fields
      email: item.email_from,
      phone: item.phone,
      mobile: item.mobile,
      contactName: item.contact_name,
      website: item.website,
      dateDeadline: item.date_deadline,
      description: item.description,
      // Address and extra fields
      industry: item.industry || '',
      revenue: item.expected_revenue,
      street: item.street,
      street2: item.street2,
      city: item.city,
      state: item.state,
      zip: item.zip,
      country: item.country,
      referredBy: item.referred,
      function: item.function,
      create_date: item.create_date, // Add create_date to the mapped object
    }));
    setRecords(mapped);
    setSelected(null);
  };

  const handleDelete = async (id) => {
    await fetch(`/api/crm/leads/${id}`, { method: 'DELETE' });
    // Reload records
    const updatedResponse = await fetch('/api/crm/leads/?type=opportunity');
    const updated = await updatedResponse.json();
    const mapped = updated.map(item => ({
      id: item.id,
      title: item.name,
      company: item.partner_name,
      partner_id: item.partner_id,
      expectedRevenue: item.expected_revenue,
      recurringRevenue: item.recurring_revenue,
      frequency: item.recurring_revenue_monthly ? 'Monthly' : '',
      owner: item.user_id,
      stage: STAGE_MAP[item.stage_id] || 'New',
      campaign_id: item.campaign_id,
      medium_id: item.medium_id,
      source_id: item.source_id,
      team_id: item.team_id,
      // Contact and company fields
      email: item.email_from,
      phone: item.phone,
      mobile: item.mobile,
      contactName: item.contact_name,
      website: item.website,
      dateDeadline: item.date_deadline,
      description: item.description,
      // Address and extra fields
      industry: item.industry || '',
      revenue: item.expected_revenue,
      street: item.street,
      street2: item.street2,
      city: item.city,
      state: item.state,
      zip: item.zip,
      country: item.country,
      referredBy: item.referred,
      function: item.function,
      create_date: item.create_date, // Add create_date to the mapped object
    }));
    setRecords(mapped);
    setSelected(null);
  };

  const getUserName = (id) => {
    const user = users.find(u => u.id === id);
    return user ? `${user.username} (${user.email})` : id;
  };

  const getCampaignName = (id) => {
    const campaign = campaigns.find(c => c.id === id);
    return campaign ? campaign.name : id;
  };

  const getMediumName = (id) => {
    const medium = mediums.find(m => m.id === id);
    return medium ? medium.name : id;
  };

  const getSourceName = (id) => {
    const source = sources.find(s => s.id === id);
    return source ? source.name : id;
  };

  const getSalesTeamName = (id) => {
    const team = salesTeams.find(t => t.id === id);
    return team ? team.name : id;
  };

  // Kanban view
  console.log('🔍 Current selected state:', selected);
  console.log('🔍 Current URL:', window.location.pathname);
  console.log('🔍 Records by stage:', recordsByStage);
  if (!selected) {
    return (
      <div className="p-2 min-h-screen" style={{ backgroundColor: '#F5FAF5' }}>
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
          <h2 className="text-xl font-bold tracking-tight text-gray-800">Pipeline</h2>
            <div className="text-sm text-gray-600 mt-1 space-y-1">
              <p>Drag opportunities between stages to track your sales process.</p>
              <p>Click any card to edit details, or use inline editing for quick revenue updates.</p>
              <p>Each stage shows total expected and recurring revenue.</p>
            </div>
          </div>
          <button
            onClick={() => {
              const newOpportunity = {
                title: 'New Opportunity',
                company: 'New Company',
                partner_id: null,
                expectedRevenue: 0,
                recurringRevenue: 0,
                frequency: '',
                owner: 'Current User',
                stage: 'New',
                email: '',
                phone: '',
                mobile: '',
                contactName: '',
                website: '',
                dateDeadline: '',
                description: '',
                industry: '',
                revenue: '',
                street: '',
                street2: '',
                city: '',
                state: '',
                zip: '',
                country: '',
                referredBy: '',
                function: '',
              };
              setSelected(newOpportunity);
            }}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium ml-4 flex-shrink-0"
          >
            New
          </button>
          <button
            onClick={() => {
              console.log('🔍 Test button clicked - setting selected to test record');
              const testRecord = {
                id: 999,
                title: 'Test Opportunity',
                company: 'Test Company',
                partner_id: 1,
                expectedRevenue: 10000,
                recurringRevenue: 1000,
                frequency: 'Monthly',
                owner: 1,
                stage: 'New',
                email: 'test@example.com',
                phone: '123-456-7890',
                mobile: '098-765-4321',
                contactName: 'Test Contact',
                website: 'test.com',
                dateDeadline: '2024-12-31',
                description: 'Test description',
                industry: 'Technology',
                revenue: '10000',
                street: '123 Test St',
                street2: 'Suite 100',
                city: 'Test City',
                state: 'Test State',
                zip: '12345',
                country: 'Test Country',
                referredBy: 'Test Referral',
                function: 'Test Function',
              };
              console.log('🔍 About to set selected to:', testRecord);
              setSelected(testRecord);
              console.log('🔍 setSelected called - checking if form view appears');
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium ml-2 flex-shrink-0"
          >
            Test Form
          </button>
        </div>
        <DragDropContext 
          onDragEnd={onDragEnd}
          onDragStart={(result) => console.log('Drag started:', result)}
          onDragUpdate={(result) => console.log('Drag update:', result)}
        >
          <div className="flex gap-1 overflow-x-auto pb-2">
            {STAGES.map((stage, idx) => {
              const totals = getStageTotals(stage.key);
              return (
                <React.Fragment key={stage.key}>
                  <Droppable droppableId={stage.key}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`min-w-[200px] w-52 flex-shrink-0 transition-all relative ${snapshot.isDraggingOver ? 'ring-2 ring-green-300' : ''}`}
                        style={{ backgroundColor: '#F5FAF5' }}
                      >
                        {/* Stage header with colored line accent and totals */}
                        <div className="px-3 pt-3 pb-2 flex flex-col items-start" style={{ backgroundColor: '#F5FAF5' }}>
                          <span className="font-semibold text-sm text-gray-700 mb-1">{stage.key}</span>
                          <div className={`w-full h-0.5 rounded-full ${stage.color} mb-1`} />
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-gray-400">{recordsByStage[stage.key].length}</span>
                            <span className="text-xs text-gray-700 font-semibold ml-2">${totals.expected.toLocaleString()}</span>
                            <span className="text-xs text-gray-500 ml-1">+${totals.recurring.toLocaleString()}</span>
                          </div>
                        </div>
                        <div className="p-2 space-y-2 min-h-[60px]">
                          {recordsByStage[stage.key].map((record, idx) => (
                            <Draggable draggableId={`record-${record.id}`} index={idx} key={record.id}>
                              {(provided, snapshot) => (
                                <div
                                  ref={provided.innerRef}
                                  // Temporarily disable drag-and-drop props to test clicks
                                  // {...provided.draggableProps}
                                  // {...provided.dragHandleProps}
                                  className={`relative bg-white border border-gray-200 shadow-lg shadow-green-200 rounded-lg p-4 mb-4 transition-transform hover:scale-105 hover:shadow-green-400 cursor-pointer ${snapshot.isDragging ? 'shadow-xl rotate-2' : ''}`}
                                  style={{ 
                                    borderLeft: `2px solid ${stage.color.replace('bg-', '').replace('-500', '')}`,
                                    // ...provided.draggableProps.style
                                  }}
                                  onClick={(e) => {
                                    console.log('🔍 DIRECT CLICK on card! Record ID:', record.id);
                                    e.preventDefault();
                                    e.stopPropagation();
                                    // Try URL-based navigation first
                                    const newUrl = `/crm/pipeline/edit/${record.id}`;
                                    console.log('🔍 Navigating to:', newUrl);
                                    navigate(newUrl, { state: { record } });
                                    // Also set the selected state as backup
                                    setSelected(record);
                                  }}
                                  onMouseDown={(e) => {
                                    console.log('Mouse down on card:', record.id);
                                    // Prevent drag from interfering with click
                                    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') {
                                      e.stopPropagation();
                                    }
                                  }}
                                  onPointerDown={(e) => {
                                    // Alternative click handler for better compatibility
                                    if (e.pointerType === 'mouse' && e.button === 0) {
                                      console.log('🔍 Pointer down on card:', record.id);
                                    }
                                  }}
                                >
                                  {/* Remove the overlay for now and test direct clicks */}
                                  <div className="relative z-20">
                                    <div className="font-semibold text-green-800 text-base truncate mb-1">{record.title}</div>
                                    <div className="text-xs text-black truncate mb-1">{record.company}</div>
                                    <div className="flex items-center justify-between mb-1 gap-2">
                                      <div className="flex-1 flex flex-col">
                                        <span className="text-[10px] text-gray-400 mb-0.5">Expected</span>
                                        <input
                                          type="number"
                                          className="w-20 px-1 py-0.5 border border-gray-200 rounded text-xs text-right"
                                          value={record.expectedRevenue}
                                          onChange={e => handleCardChange(record.id, 'expectedRevenue', Number(e.target.value))}
                                          onClick={e => e.stopPropagation()}
                                          placeholder="Expected"
                                        />
                                      </div>
                                      <div className="flex-1 flex flex-col">
                                        <span className="text-[10px] text-gray-400 mb-0.5">Recurring</span>
                                        <input
                                          type="number"
                                          className="w-20 px-1 py-0.5 border border-gray-200 rounded text-xs text-right"
                                          value={record.recurringRevenue}
                                          onChange={e => handleCardChange(record.id, 'recurringRevenue', Number(e.target.value))}
                                          onClick={e => e.stopPropagation()}
                                          placeholder="Recurring"
                                        />
                                      </div>
                                    </div>
                                    {record.recurringRevenue > 0 && (
                                      <div className="mb-1">
                                        <select
                                          className="w-full px-1 py-0.5 border border-gray-200 rounded text-xs"
                                          value={record.frequency || ''}
                                          onChange={e => handleCardChange(record.id, 'frequency', e.target.value)}
                                          onClick={e => e.stopPropagation()}
                                        >
                                          <option value="">Frequency</option>
                                          {FREQUENCY_OPTIONS.map(opt => (
                                            <option key={opt} value={opt}>{opt}</option>
                                          ))}
                                        </select>
                                      </div>
                                    )}
                                    <div className="flex items-center justify-between mt-1">
                                      <span className="flex items-center gap-1 text-xs text-black">
                                        <User size={14} className="inline-block text-gray-400" />
                                        {getUserName(record.owner)}
                                      </span>
                                      <button
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          console.log('🔍 Edit button clicked for record:', record.id);
                                          setSelected(record);
                                        }}
                                        className="text-xs text-blue-600 hover:text-blue-800 underline"
                                      >
                                        Edit
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </Draggable>
                          ))}
                          {provided.placeholder}
                        </div>
                      </div>
                    )}
                  </Droppable>
                </React.Fragment>
              );
            })}
          </div>
        </DragDropContext>
      </div>
    );
  }

  // Form view
  return (
    <div className="p-4">
      {/* Top row: Back to Pipeline (left), Stages (right) */}
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={() => setSelected(null)}
          className="px-3 py-1.5 text-sm bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors"
        >
          &larr; Back to Pipeline
        </button>
        <button
          onClick={() => handleSave(selected)}
          className="ml-2 px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-semibold"
          disabled={!selected.title}
        >
          Save
        </button>
        <div className="flex items-center gap-1 text-sm font-medium text-gray-500 select-none">
          {STAGES.map((stage, idx) => (
            <React.Fragment key={stage.key}>
              <span
                className={`cursor-pointer transition-colors ${selected.stage === stage.key ? 'text-green-700 font-bold underline' : 'hover:text-green-700'}`}
                onClick={() => setSelected({ ...selected, stage: stage.key })}
              >
                {stage.key.toUpperCase()}
              </span>
              {idx < STAGES.length - 1 && <span className="mx-1 text-gray-300">/</span>}
            </React.Fragment>
          ))}
        </div>
      </div>
      {/* Second row: Action buttons and icons */}
      <div className="flex items-center justify-between mb-2">
        {/* Action Buttons */}
        <div className="flex gap-2">
          {/* Show NEW QUOTATION for both new and existing opportunities */}
          <button
            className="px-3 py-1.5 bg-green-700 text-white rounded hover:bg-green-800 text-sm font-semibold"
            onClick={() => setShowQuotationModal(true)}
          >
            NEW QUOTATION
          </button>
          <button className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-sm font-semibold">WON</button>
          <button className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-sm font-semibold">LOST</button>
          <button className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-sm font-semibold">CREATE PROJECT</button>
        </div>
        {/* Right-side: Meetings, Quotations, Dialer, Mail */}
        <div className="flex items-center gap-4">
          <button className="flex items-center gap-1 text-sm text-gray-700 hover:text-green-700 transition-colors" onClick={() => alert('Show meetings modal')} title="Meetings">
            <Calendar size={18} className="inline-block" />
            <span className="font-semibold">0</span>
            <span className="hidden sm:inline">Meeting</span>
          </button>
          {/* Show quotations counter for both new and existing opportunities */}
          <button
            className="flex items-center gap-1 text-sm text-gray-700 hover:text-green-700 transition-colors"
            onClick={async () => {
              if (selected.id) {
                await fetchQuotationsForOpportunity(selected.id);
                setShowQuotationsList(true);
              } else {
                // For new opportunities, show empty quotations list
                setQuotationsList([]);
                setQuotationCount(0);
                setShowQuotationsList(true);
              }
            }}
            title="Quotations"
          >
            <FileText size={18} className="inline-block" />
            <span className="font-semibold">{quotationCount}</span>
            <span className="hidden sm:inline">Quotations</span>
          </button>
          <button className="flex items-center text-gray-700 hover:text-green-700 transition-colors" onClick={() => alert('Show dialer')} title="Dialer">
            <Phone size={18} />
          </button>
          <button className="flex items-center text-gray-700 hover:text-green-700 transition-colors" onClick={() => alert('Show mail composer')} title="Mail">
            <Mail size={18} />
          </button>
        </div>
      </div>
      {/* Title Row */}
      <div className="flex items-center gap-2 mb-4 mt-2">
        <h2 className="text-lg font-bold text-gray-800">Pipeline /</h2>
        <input
          type="text"
          value={selected.title}
          onChange={e => setSelected({ ...selected, title: e.target.value })}
          className="text-xl font-semibold text-gray-700 border-0 border-b border-gray-300 focus:ring-0 focus:border-green-500 bg-transparent w-80 outline-none py-1"
          placeholder="e.g. Product Pricing"
        />
      </div>
      {/* Revenue & Probability Section */}
      <div className="flex items-center gap-6 border-b border-gray-200 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="flex flex-col items-center">
            <span className="text-xs text-gray-400">Expected Revenue</span>
            <input
              type="number"
              value={selected.expectedRevenue}
              onChange={e => setSelected({ ...selected, expectedRevenue: Number(e.target.value) })}
              className="text-lg font-semibold text-gray-700 border-0 border-b border-gray-300 focus:ring-0 focus:border-green-500 bg-transparent w-20 text-center outline-none py-1"
              placeholder="$0.00"
            />
          </div>
          <span className="text-xl font-bold text-gray-400">+</span>
          <div className="flex flex-col items-center">
            <span className="text-xs text-gray-400">Recurring Revenue</span>
            <input
              type="number"
              value={selected.recurringRevenue}
              onChange={e => setSelected({ ...selected, recurringRevenue: Number(e.target.value) })}
              className="text-lg font-semibold text-gray-700 border-0 border-b border-gray-300 focus:ring-0 focus:border-green-500 bg-transparent w-20 text-center outline-none py-1"
              placeholder="$0.00"
            />
          </div>
          {selected.recurringRevenue > 0 && (
            <>
              <span className="text-gray-500 ml-2 text-sm">E.g.</span>
              <select
                value={selected.frequency || ''}
                onChange={e => setSelected({ ...selected, frequency: e.target.value })}
                className="ml-1 px-2 py-1 border border-gray-300 rounded text-sm bg-white"
              >
                <option value="">Frequency</option>
                {FREQUENCY_OPTIONS.map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 ml-6">
          <span className="text-xs text-gray-400">Probability</span>
          <input
            type="number"
            value={selected.probability || 0}
            onChange={e => setSelected({ ...selected, probability: Number(e.target.value) })}
            className="text-lg font-semibold text-gray-700 border-0 border-b border-gray-300 focus:ring-0 focus:border-green-500 bg-transparent w-16 text-center outline-none py-1"
            placeholder="%"
          />
          <span className="text-lg font-semibold text-gray-700">%</span>
        </div>
      </div>
      {/* Main Form Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Customer Info */}
        <div>
          <div className="mb-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Customer</label>
            <select
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
              value={selected.partner_id || ''}
              onChange={e => {
                const partnerId = e.target.value ? Number(e.target.value) : null;
                const selectedPartner = partners.find(p => p.id === partnerId);
                console.log('🔍 Customer dropdown change:', { partnerId, selectedPartner, partners });
                setSelected({ 
                  ...selected, 
                  partner_id: partnerId,
                  company: selectedPartner ? selectedPartner.name : '',
                  email: selectedPartner ? selectedPartner.email : selected.email,
                  phone: selectedPartner ? selectedPartner.phone : selected.phone
                });
              }}
            >
              <option value="">Select Customer</option>
              {(partners || []).map(partner => {
                console.log('🔍 Rendering partner option:', partner);
                return (
                  <option key={partner.id} value={partner.id}>
                    {partner.name}
                  </option>
                );
              })}
            </select>
            <div className="text-xs text-gray-500 mt-1">
              Partners loaded: {partners ? partners.length : 0}
            </div>
          </div>
          <div className="mb-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input 
              type="email" 
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" 
              placeholder="Email"
              value={selected.email || ''}
              onChange={e => setSelected({ ...selected, email: e.target.value })}
            />
          </div>
          <div className="mb-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input 
              type="tel" 
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" 
              placeholder="Phone"
              value={selected.phone || ''}
              onChange={e => setSelected({ ...selected, phone: e.target.value })}
            />
          </div>
          <div className="mb-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Industry</label>
            <input 
              type="text" 
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" 
              placeholder="Industry"
              value={selected.industry || ''}
              onChange={e => setSelected({ ...selected, industry: e.target.value })}
            />
          </div>
          <div className="mb-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Revenue</label>
            <input 
              type="number" 
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" 
              placeholder="Revenue"
              value={selected.revenue || ''}
              onChange={e => setSelected({ ...selected, revenue: e.target.value })}
            />
          </div>
        </div>
        {/* Sales Info */}
        <div>
          <div className="mb-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Salesperson</label>
            <select
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
              value={selected.owner || ''}
              onChange={e => setSelected({ ...selected, owner: Number(e.target.value) })}
            >
              <option value="">Select Salesperson</option>
              {(users || []).map(u => (
                <option key={u.id} value={u.id}>{u.username} ({u.email})</option>
              ))}
            </select>
          </div>
          <div className="mb-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Expected Closing</label>
            <input 
              type="date" 
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" 
              placeholder="Expected Closing"
              value={selected.dateDeadline || ''}
              onChange={e => setSelected({ ...selected, dateDeadline: e.target.value })}
            />
          </div>
          <div className="mb-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Tags</label>
            <input type="text" className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="Tags" />
          </div>
          <div className="mb-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Size</label>
            <input type="text" className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="Size" />
          </div>
        </div>
      </div>
      {/* Tabs */}
      <div className="border-b border-gray-200 mb-4">
        <nav className="-mb-px flex gap-4" aria-label="Tabs">
          <button
            className={`text-sm font-medium pb-2 border-b-2 ${activeTab === 'notes' ? 'text-green-700 border-green-600' : 'text-gray-400 border-transparent hover:text-gray-700'}`}
            onClick={() => setActiveTab('notes')}
          >
            Internal Notes
          </button>
          <button
            className={`text-sm font-medium pb-2 border-b-2 ${activeTab === 'extra' ? 'text-green-700 border-green-600' : 'text-gray-400 border-transparent hover:text-gray-700'}`}
            onClick={() => setActiveTab('extra')}
          >
            Extra Information
          </button>
        </nav>
      </div>
      <div className="mb-6 bg-white rounded shadow-sm p-4">
        {activeTab === 'notes' && (
          <textarea
            className="w-full min-h-[100px] border border-gray-300 rounded-lg p-2 text-sm text-gray-700"
            placeholder="Add a description..."
            value={selected.description || ''}
            onChange={e => setSelected({ ...selected, description: e.target.value })}
          />
        )}
        {activeTab === 'extra' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Left column: Contact Information & Marketing */}
            <div>
              <div className="mb-8">
                <div className="uppercase text-base text-green-700 font-bold mb-4 tracking-wide">Contact Information</div>
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
                  <input 
                    type="text" 
                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm" 
                    placeholder="Company Name"
                    value={selected.company || ''}
                    onChange={e => setSelected({ ...selected, company: e.target.value })}
                  />
                </div>
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                  <input 
                    type="text" 
                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm mb-2" 
                    placeholder="Street..."
                    value={selected.street || ''}
                    onChange={e => setSelected({ ...selected, street: e.target.value })}
                  />
                  <input 
                    type="text" 
                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm mb-2" 
                    placeholder="Street 2..."
                    value={selected.street2 || ''}
                    onChange={e => setSelected({ ...selected, street2: e.target.value })}
                  />
                  <div className="flex flex-wrap gap-2 mb-2">
                    <input 
                      type="text" 
                      className="flex-1 min-w-[100px] px-3 py-1.5 border border-gray-200 rounded text-sm" 
                      placeholder="City"
                      value={selected.city || ''}
                      onChange={e => setSelected({ ...selected, city: e.target.value })}
                    />
                    <input 
                      type="text" 
                      className="flex-1 min-w-[100px] px-3 py-1.5 border border-gray-200 rounded text-sm" 
                      placeholder="State"
                      value={selected.state || ''}
                      onChange={e => setSelected({ ...selected, state: e.target.value })}
                    />
                    <input 
                      type="text" 
                      className="flex-1 min-w-[100px] px-3 py-1.5 border border-gray-200 rounded text-sm" 
                      placeholder="ZIP"
                      value={selected.zip || ''}
                      onChange={e => setSelected({ ...selected, zip: e.target.value })}
                    />
                  </div>
                  <input 
                    type="text" 
                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm" 
                    placeholder="Country"
                    value={selected.country || ''}
                    onChange={e => setSelected({ ...selected, country: e.target.value })}
                  />
                </div>
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
                  <input 
                    type="text" 
                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm" 
                    placeholder="e.g. https://www.odoo.com"
                    value={selected.website || ''}
                    onChange={e => setSelected({ ...selected, website: e.target.value })}
                  />
                </div>
              </div>
              <div className="mb-8">
                <div className="uppercase text-base text-green-700 font-bold mb-4 tracking-wide">Marketing</div>
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Campaign</label>
                  <select
                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm"
                    value={selected.campaign_id || ''}
                    onChange={e => setSelected({ ...selected, campaign_id: Number(e.target.value) || null })}
                  >
                    <option value="">Select Campaign</option>
                    {(campaigns || []).map(campaign => (
                      <option key={campaign.id} value={campaign.id}>{campaign.name}</option>
                    ))}
                  </select>
                </div>
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Medium</label>
                  <select
                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm"
                    value={selected.medium_id || ''}
                    onChange={e => setSelected({ ...selected, medium_id: Number(e.target.value) || null })}
                  >
                    <option value="">Select Medium</option>
                    {(mediums || []).map(medium => (
                      <option key={medium.id} value={medium.id}>{medium.name}</option>
                    ))}
                  </select>
                </div>
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Source</label>
                  <select
                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm"
                    value={selected.source_id || ''}
                    onChange={e => setSelected({ ...selected, source_id: Number(e.target.value) || null })}
                  >
                    <option value="">Select Source</option>
                    {(sources || []).map(source => (
                      <option key={source.id} value={source.id}>{source.name}</option>
                    ))}
                  </select>
                </div>
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Referred By</label>
                  <input 
                    type="text" 
                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm" 
                    placeholder="Referred By"
                    value={selected.referredBy || ''}
                    onChange={e => setSelected({ ...selected, referredBy: e.target.value })}
                  />
                </div>
              </div>
            </div>
            {/* Right column: Contact Name, Job, Mobile, Tracking */}
            <div>
              <div className="mb-8">
                <div className="uppercase text-base text-green-700 font-bold mb-4 tracking-wide">Contact Name</div>
                <div className="flex flex-wrap gap-2 mb-4">
                  <input 
                    type="text" 
                    className="flex-1 min-w-[120px] px-3 py-1.5 border border-gray-200 rounded text-sm" 
                    placeholder="Contact Name"
                    value={selected.contactName || ''}
                    onChange={e => setSelected({ ...selected, contactName: e.target.value })}
                  />
                  <input type="text" className="flex-1 min-w-[120px] px-3 py-1.5 border border-gray-200 rounded text-sm" placeholder="Title" />
                </div>
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Job Position</label>
                  <input 
                    type="text" 
                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm" 
                    placeholder="Job Position"
                    value={selected.function || ''}
                    onChange={e => setSelected({ ...selected, function: e.target.value })}
                  />
                </div>
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Mobile</label>
                  <input 
                    type="text" 
                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm" 
                    placeholder="Mobile"
                    value={selected.mobile || ''}
                    onChange={e => setSelected({ ...selected, mobile: e.target.value })}
                  />
                </div>
              </div>
              <div className="mb-8">
                <div className="uppercase text-base text-green-700 font-bold mb-4 tracking-wide">Tracking</div>
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
                  <input type="text" className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm" placeholder="Company" />
                </div>
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sales Team</label>
                  <select
                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm"
                    value={selected.team_id || ''}
                    onChange={e => setSelected({ ...selected, team_id: Number(e.target.value) || null })}
                  >
                    <option value="">Select Sales Team</option>
                    {(salesTeams || []).map(team => (
                      <option key={team.id} value={team.id}>{team.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap gap-2 mb-5">
                  <div className="flex-1 min-w-[120px]">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Days to Assign</label>
                    <input type="number" className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm" placeholder="0.00" />
                  </div>
                  <div className="flex-1 min-w-[120px]">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Days to Close</label>
                    <input type="number" className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm" placeholder="0.00" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      {/* Show quotation modals for both new and existing opportunities */}
      <>
        <Dialog open={showQuotationModal} onClose={handleCloseQuotationModal} className="fixed z-50 inset-0 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4">
              <Dialog.Overlay className="fixed inset-0 bg-black opacity-30" />
              <div className="relative bg-white rounded-lg shadow-xl w-full max-w-5xl mx-auto p-0 z-10" style={{ width: '75vw', maxWidth: '1200px' }}>
                {/* Close button */}
                <button
                  onClick={handleCloseQuotationModal}
                  className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-20"
                  title="Close"
                >
                  <X size={24} />
                </button>
                {console.log('Opening Quotation Modal with:', {
                  partner_id: selected.partner_id,
                  partner_name: selected.company,
                  selected
                })}
                <SalesQuotationForm
                  id={quotationMode === 'detail' ? selectedQuotation?.id : null}
                  onClose={handleCloseQuotationModal}
                  prefillCustomerName={selected.company}
                  prefillCustomerId={selected.partner_id}
                  leadId={selected.id}
                  onQuotationCreated={() => {
                    // Reload quotations for the opportunity after a new one is created
                    if (selected.id) {
                      setTimeout(() => {
                        fetchQuotationsForOpportunity(selected.id);
                        console.log('🔄 Refetched quotations after save for opportunity:', selected.id);
                      }, 300); // 300ms delay to allow backend commit
                    }
                  }}
                  hideBackLink={true}
                />
              </div>
            </div>
          </Dialog>
          
          {/* Quotations List Modal */}
          <Dialog open={showQuotationsList} onClose={() => setShowQuotationsList(false)} className="fixed z-50 inset-0 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4">
              <Dialog.Overlay className="fixed inset-0 bg-black opacity-30" />
              <div className="relative bg-white rounded-lg shadow-xl w-full max-w-4xl mx-auto p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-semibold text-gray-800">Quotations for {selected?.company}</h2>
                  <button 
                    onClick={() => setShowQuotationsList(false)}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                
                {quotationsList.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <FileText size={48} className="mx-auto mb-4 text-gray-300" />
                    <p className="text-lg font-medium">No quotations yet</p>
                    <p className="text-sm">Create your first quotation for this opportunity</p>
                    <button
                      onClick={() => {
                        setShowQuotationsList(false);
                        setShowQuotationModal(true);
                      }}
                      className="mt-4 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors text-sm font-medium"
                    >
                      Create Quotation
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(quotationsList || []).map(quotation => (
                      <div key={quotation.id} className="flex justify-between items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">{quotation.name || `Quotation ${quotation.id}`}</div>
                          <div className="text-sm text-gray-600 mt-1">
                            {quotation.date_order ? new Date(quotation.date_order).toLocaleDateString() : 'No date'} • {quotation.state || 'Draft'}
                          </div>
                          {quotation.partner_name && (
                            <div className="text-xs text-gray-500 mt-1">Customer: {quotation.partner_name}</div>
                          )}
                        </div>
                        <div className="text-right ml-4">
                          <div className="font-medium text-gray-900">
                            ${quotation.amount_total ? Number(quotation.amount_total).toLocaleString() : '0.00'}
                          </div>
                          <button 
                            onClick={() => {
                              setSelectedQuotation(quotation);
                              setQuotationMode('detail');
                              setShowQuotationsList(false);
                              setShowQuotationModal(true);
                            }}
                            className="text-blue-600 hover:text-blue-800 text-sm font-medium mt-1"
                          >
                            View Details
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                
                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => {
                      setShowQuotationsList(false);
                      setShowQuotationModal(true);
                    }}
                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors text-sm font-medium"
                  >
                    Create New Quotation
                  </button>
                </div>
              </div>
            </div>
          </Dialog>
        </>
      
    </div>
  );
}

export default Pipeline; 