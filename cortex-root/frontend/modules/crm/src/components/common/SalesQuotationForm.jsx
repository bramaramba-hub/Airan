import React, { useState, useEffect } from 'react';
import { User, Calendar, Tag, FileText, DollarSign, Plus, X, ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import EmailQuotationModal from './EmailQuotationModal';
import { config } from '../../../../../src/config';
import api from '../../../../../src/services/api';

const stateMap = {
  draft: 'Quotation',
  sent: 'Quotation Sent',
  sale: 'Sales Order',
};

// Reverse mapping for backend state values
const backendStateMap = {
  'Quotation': 'draft',
  'Quotation Sent': 'sent',
  'Sales Order': 'sale',
};

function getDisplayState(state) {
  return stateMap[state] || state;
}

function getBackendState(displayState) {
  return backendStateMap[displayState] || displayState;
}

// Validate state transitions
function isValidStateTransition(currentState, newState) {
  const stateOrder = ['Quotation', 'Quotation Sent', 'Sales Order'];
  const currentIndex = stateOrder.indexOf(currentState);
  const newIndex = stateOrder.indexOf(newState);
  
  // Allow moving forward in the workflow or staying in the same state
  return newIndex >= currentIndex;
}

function SalesQuotationForm({ id, onClose, onNavigateRecord, currentIndex, totalCount, canNavigate = false, prefillCustomerName, prefillCustomerId, leadId, onQuotationCreated, hideBackLink }) {
  const [tab, setTab] = useState('order');
  const [state, setState] = useState('Quotation');
  const [orderLines, setOrderLines] = useState([
    { product: '', description: '', qty: 1, uom: '', unitPrice: 0, taxes: '', subtotal: 0 }
  ]);
  const [form, setForm] = useState({
    customer: '',
    studyTitle: '',
    expiration: '',
    pricelist: '',
    protocolNumber: '',
    paymentTerms: '',
    quotationDate: new Date().toISOString().slice(0,10),
    drugName: '',
    salesperson: '',
    team: '',  // Add team field
  });
  const [products, setProducts] = useState([]);
  const [uoms, setUoms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  
  // Additional state for Other Info tab dropdowns
  const [salespersons, setSalespersons] = useState([]);
  const [salesTeams, setSalesTeams] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);  // Add team members state
  const [paymentTerms, setPaymentTerms] = useState([]);
  const [pricelists, setPricelists] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [mediums, setMediums] = useState([]);
  const [sources, setSources] = useState([]);
  const [analyticAccounts, setAnalyticAccounts] = useState([]);
  const [shippingPolicies, setShippingPolicies] = useState([]);
  const [taxes, setTaxes] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [quotationNumber, setQuotationNumber] = useState(id && id !== 'new' ? id : null);

  // Retrieve the signed-in user from localStorage or sessionStorage
  const user = JSON.parse(localStorage.getItem('user')) || JSON.parse(sessionStorage.getItem('user'));
  const userId = user?.id;

  // Fetch all lookup data on mount
  useEffect(() => {
    async function fetchLookups() {
      try {
        setLoading(true);
        // First, try to fetch just the essential data
        console.log('Fetching essential lookup data...');
        
            console.log('Making API calls to fetch lookup data...');
        
        const [
      customerRes,
      productsRes,
      uomsRes,
      paymentTermsRes,
      pricelistsRes,
      taxesRes
    ] = await Promise.all([
      api.get('/crm/partners/test/all').catch(err => {
        console.error('Error fetching partners:', err);
        return { data: [] };
      }),
      api.get('/crm/products').catch(err => {
        console.error('Error fetching products:', err);
        return { data: [] };
      }),
      api.get('/crm/uoms').catch(err => {
        console.error('Error fetching uoms:', err);
        return { data: [] };
      }),
      api.get('/crm/payment_terms').catch(err => {
        console.error('Error fetching payment terms:', err);
        return { data: [] };
      }),
      api.get('/crm/pricelists').catch(err => {
        console.error('Error fetching pricelists:', err);
        return { data: [] };
      }),
      api.get('/crm/taxes/').catch(err => {
        console.error('Error fetching taxes:', err);
        return { data: [] };
      })
    ]);
        
        const customers = customerRes.data;
        const products = productsRes.data;
        const uoms = uomsRes.data;
        const paymentTerms = paymentTermsRes.data;
        const pricelists = pricelistsRes.data;
        const taxes = taxesRes.data;
        
        console.log('Essential data loaded successfully');
        console.log('Customers loaded:', customers.length);
        console.log('Customers data:', customers);
        console.log('Taxes loaded:', taxes.length);
        console.log('Taxes data:', taxes);
        console.log('Products loaded:', products.length);
        console.log('UoMs loaded:', uoms.length);
        console.log('Payment Terms loaded:', paymentTerms.length);
        console.log('Pricelists loaded:', pricelists.length);
        
        // Set essential data first
        setCustomers(customers);
        setProducts(products);
        setUoms(uoms);
        setPaymentTerms(paymentTerms);
        setPricelists(pricelists);
        setTaxes(taxes);
        

        
        // Now try to fetch additional data
        try {
          const [
          salespersonRes, 
          salesTeamRes, 
          campaignRes,
          mediumRes,
          sourceRes,
          analyticAccountRes,
            shippingPolicyRes
        ] = await Promise.all([
            api.get('/crm/users'),
            api.get('/crm/sales_teams'),
            api.get('/crm/campaigns'),
            api.get('/crm/mediums'),
            api.get('/crm/sources'),
            api.get('/crm/analytic_accounts'),
            api.get('/crm/shipping_policies')
        ]);
        
          const salespersons = salespersonRes.data;
          const salesTeams = salesTeamRes.data;
          const campaigns = campaignRes.data;
          const mediums = mediumRes.data;
          const sources = sourceRes.data;
          const analyticAccounts = analyticAccountRes.data;
          const shippingPolicies = shippingPolicyRes.data;
        
        setSalespersons(salespersons);
        setSalesTeams(salesTeams);
        setCampaigns(campaigns);
        setMediums(mediums);
        setSources(sources);
        setAnalyticAccounts(analyticAccounts);
        setShippingPolicies(shippingPolicies);
          
          console.log('All data loaded successfully');
        } catch (additionalError) {
          console.warn('Some additional data failed to load:', additionalError);
          // Set empty arrays for failed data
          setSalespersons([]);
          setSalesTeams([]);
          setCampaigns([]);
          setMediums([]);
          setSources([]);
          setAnalyticAccounts([]);
          setShippingPolicies([]);
        }
      } catch (err) {
        console.error('Error fetching lookups:', err);
        console.error('Error details:', err.response?.data || err.message);
        setError(`Failed to load lookup data: ${err.response?.data?.detail || err.message}`);
      } finally {
        setLoading(false);
      }
    }
    fetchLookups();
  }, []);

  // Load quotation details if id is not 'new'
  useEffect(() => {
    async function fetchQuotation() {
    if (id && id !== 'new') {
        setLoading(true);
        try {
          const res = await api.get(`/crm/sale_orders/${id}`);
          const data = res.data;
          setForm({
            customer: data.partner_id ? String(data.partner_id) : '',
            studyTitle: data.study_title || '',
            expiration: data.validity_date || '',
            pricelist: data.pricelist_id || '',
            protocolNumber: data.protocol_id || '',
            paymentTerms: data.payment_term_id || '',
            quotationDate: data.date_order ? data.date_order.slice(0,10) : '',
            drugName: data.drug_name || '',
            salesperson: data.user_id || '',
            team: data.team_id || '',  // Add team_id
          });
          
          // Fetch team members if team is selected
          if (data.team_id) {
            await fetchTeamMembers(data.team_id);
          }
          // Set customer search term if customer is loaded
          if (data.partner_id) {
            const customer = customers.find(c => String(c.id) === String(data.partner_id));
            if (customer) {
              setCustomerSearchTerm(getCustomerDisplayName(customer));
            }
          }
          console.log('🔍 Loading quotation order lines:', data.order_lines);
          
          setOrderLines(
            data.order_lines.map(line => {
              const orderLine = {
                product: line.product_id,
                description: line.name,
                qty: line.product_uom_qty,
                uom: line.product_uom,
                unitPrice: line.price_unit,
                taxes: line.tax_id || 0, // Load actual tax_id from database
                subtotal: line.price_subtotal
              };
              console.log('🔍 Loaded order line with tax:', orderLine);
              return orderLine;
            })
          );
          setState(getDisplayState(data.state) || 'Quotation');
          // Set quotation number for display
          if (data.name) {
            setQuotationNumber(data.name);
          }
        } catch (err) {
          setError('Failed to load quotation');
        } finally {
          setLoading(false);
      }
    } else {
      setForm({
        customer: '',
        studyTitle: '',
        expiration: '',
        pricelist: '',
        protocolNumber: '',
        paymentTerms: '',
        quotationDate: new Date().toISOString().slice(0,10),
        drugName: '',
        salesperson: userId || '', // Default to signed-in user
      });
        setOrderLines([{ product: '', description: '', qty: 1, uom: '', unitPrice: 0, taxes: 0, subtotal: 0 }]);
      setState('Quotation');
      }
    }
    fetchQuotation();
  }, [id]);

  // Prefill customer if provided and id is not set
  useEffect(() => {
    console.log('Prefill effect:', {
      id,
      prefillCustomerId,
      prefillCustomerName,
      customers,
      formCustomer: form.customer
    });
    if (!id && prefillCustomerId && customers.length > 0) {
      if (form.customer !== String(prefillCustomerId)) {
        console.log('Setting customer from prefillCustomerId:', prefillCustomerId);
        setForm(f => ({ ...f, customer: String(prefillCustomerId) }));
      }
    } else if (!id && prefillCustomerName && customers.length > 0) {
      const match = customers.find(c => {
        const displayName = getCustomerDisplayName(c);
        return displayName && prefillCustomerName &&
          displayName.trim().toLowerCase() === prefillCustomerName.trim().toLowerCase();
      });
      if (match && form.customer !== String(match.id)) {
        console.log('Setting customer from prefillCustomerName:', prefillCustomerName, '->', match.id);
        setForm(f => ({ ...f, customer: String(match.id) }));
        setCustomerSearchTerm(getCustomerDisplayName(match));
      } else if (!match) {
        console.warn('No customer match found for prefillCustomerName:', prefillCustomerName);
        // If no match found, set the search term to allow user to search
        setCustomerSearchTerm(prefillCustomerName);
      }
    }
    // eslint-disable-next-line
  }, [id, prefillCustomerId, prefillCustomerName, customers]);

  // Debug log for customers and prefillCustomerId
  useEffect(() => {
    if (customers.length > 0 && prefillCustomerId) {
      const found = customers.find(c => String(c.id) === String(prefillCustomerId));
      console.log('Customer list:', customers);
      console.log('Looking for customer id', prefillCustomerId, 'Found:', found);
    }
  }, [customers, prefillCustomerId]);

  // Update customer search term when customers are loaded and there's a selected customer
  useEffect(() => {
    if (customers.length > 0 && form.customer && !customerSearchTerm) {
      const customer = customers.find(c => String(c.id) === String(form.customer));
      if (customer) {
        setCustomerSearchTerm(getCustomerDisplayName(customer));
      }
    }
  }, [customers, form.customer, customerSearchTerm]);

  // Helper functions for customer search and selection
  const getCustomerDisplayName = (customer) => {
    return customer.company_name || customer.name || customer.display_name || `Partner ${customer.id}`;
  };

  const filteredCustomers = customers.filter(customer => {
    const displayName = getCustomerDisplayName(customer);
    if (!customerSearchTerm) {
      return displayName; // Show all customers when no search term
    }
    return displayName && displayName.toLowerCase().includes(customerSearchTerm.toLowerCase());
  });

  // Debug filtered customers
  console.log('Filtered customers:', filteredCustomers);
  console.log('Customer search term:', customerSearchTerm);
  console.log('Show customer dropdown:', showCustomerDropdown);

  const handleCustomerSelect = (customerId, customerName) => {
    setForm(f => ({ ...f, customer: String(customerId) }));
    setCustomerSearchTerm(customerName);
    setShowCustomerDropdown(false);
  };

  const handleCustomerInputChange = (value) => {
    setCustomerSearchTerm(value);
    setShowCustomerDropdown(true);
    if (!value) {
      setForm(f => ({ ...f, customer: '' }));
    }
  };

  const getCustomerNameById = (customerId) => {
    const customer = customers.find(c => String(c.id) === String(customerId));
    return customer ? getCustomerDisplayName(customer) : '';
  };

  // Function to fetch team members when team is selected
  const fetchTeamMembers = async (teamId) => {
    if (!teamId) {
      setTeamMembers([]);
      return;
    }
    
    try {
      const response = await api.get(`/crm/team_members/${teamId}`);
      setTeamMembers(response.data);
      console.log('Team members loaded:', response.data);
    } catch (error) {
      console.error('Error fetching team members:', error);
      setTeamMembers([]);
    }
  };

  // Close dropdown when clicking outside (disabled for debugging)
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Temporarily disable auto-close for debugging
      // if (!event.target.closest('.customer-dropdown-container')) {
      //   setShowCustomerDropdown(false);
      // }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Auto-fill UoM when product is selected
  const handleOrderLineChange = async (idx, field, value) => {
    setOrderLines(lines => lines.map((line, i) => {
      if (i !== idx) return line;
      let updated = { ...line, [field]: value };
      if (field === 'product' && value) {
        // Find the product object
        const selectedProduct = products.find(p => String(p.id) === String(value));
        // Set description to product name
        updated.description = selectedProduct ? selectedProduct.name : '';
        // Set unit price from product template
        updated.unitPrice = selectedProduct ? (selectedProduct.list_price || 0) : 0;
        // Fetch UoM for selected product
        api.get(`/crm/products/${value}/uom`).then(res => {
          setOrderLines(lines2 => lines2.map((l2, j) => j === idx ? { ...l2, uom: res.data.uom_id } : l2));
        });
      }
      if (field === 'qty' || field === 'unitPrice') {
        const newQty = field === 'qty' ? value : line.qty;
        const newUnitPrice = field === 'unitPrice' ? value : line.unitPrice;
        updated.subtotal = newQty * newUnitPrice;
      }
      // Recalculate subtotal when any field changes
      if (field === 'qty' || field === 'unitPrice' || field === 'taxes') {
        const newQty = field === 'qty' ? value : line.qty;
        const newUnitPrice = field === 'unitPrice' ? value : line.unitPrice;
        updated.subtotal = newQty * newUnitPrice;
      }
      return updated;
    }));
  };

  const handleAddOrderLine = () => {
    setOrderLines([...orderLines, { product: '', description: '', qty: 1, uom: '', unitPrice: 0, taxes: '', subtotal: 0 }]);
  };
  const handleRemoveOrderLine = (idx) => {
    setOrderLines(lines => lines.filter((_, i) => i !== idx));
  };

  // Helper function to get tax percentage by ID
  const getTaxPercentage = (taxId) => {
    const tax = taxes.find(t => t.id === taxId);
    return tax ? tax.amount : 0;
  };

  // Calculate order totals
  const calculateTotals = () => {
    const subtotal = orderLines.reduce((sum, line) => {
      const lineSubtotal = (line.qty || 0) * (line.unitPrice || 0);
      return sum + lineSubtotal;
    }, 0);
    
    const taxes = orderLines.reduce((sum, line) => {
      const lineSubtotal = (line.qty || 0) * (line.unitPrice || 0);
      const taxPercentage = getTaxPercentage(line.taxes);
      const lineTax = lineSubtotal * (taxPercentage / 100);
      return sum + lineTax;
    }, 0);
    
    const total = subtotal + taxes;
    
    return { subtotal, taxes, total };
  };

  // Email handler
  const handleSendEmail = async (emailData) => {
    try {
      // Prepare the email payload
      const emailPayload = {
        subject: emailData.subject,
        html_content: emailData.message.replace(/\n/g, '<br>'),
        recipients: [emailData.to],
        from_name: 'Cortex ERP',
        campaign_name: 'Quotation Email'
      };

      // Add CC and BCC if provided
      if (emailData.cc) {
        emailPayload.recipients.push(emailData.cc);
      }
      if (emailData.bcc) {
        emailPayload.recipients.push(emailData.bcc);
      }

      // If attachment is requested, we'll need to generate PDF and attach
      if (emailData.attachment) {
        // For now, we'll send without attachment
        // TODO: Implement PDF generation and attachment
        console.log('PDF attachment feature to be implemented');
      }

      // Send email using quotation email endpoint
      const response = await fetch('/api/crm/quotation_emails/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipients: emailPayload.recipients,
          subject: emailPayload.subject,
          message: emailData.message,
          quotation_data: {
            ...form, // Use the current form state
            orderLines: orderLines, // Use the current order lines
            message: emailData.message // Use the current message from modal
          },
          include_attachment: emailData.attachment,
          from_name: emailPayload.from_name
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to send email');
      }

      const result = await response.json();
      console.log('Email sent successfully:', result);
      
      // Only change state to "Quotation Sent" after email is successfully sent
      const newState = 'Quotation Sent';
      if (isValidStateTransition(state, newState)) {
        setState(newState);
        // Save the quotation with the new state
        await handleSave(newState);
      }
      
      // Show success message (you can integrate with your notification system)
      alert('Email sent successfully!');
      
    } catch (error) {
      console.error('Error sending email:', error);
      // Don't change state if email fails - keep it as "Quotation"
      throw error;
    }
  };

  // Save handler
  const handleSave = async (newState = null) => {
    // Safety check: ensure newState is not an event object
    if (newState && typeof newState === 'object' && newState.target) {
      console.warn('Event object passed to handleSave, ignoring');
      newState = null;
    }
    const currentState = newState || state;
    console.log('handleSave called with state:', currentState);
    setLoading(true);
    setError(null);
    try {
      // Get current time in HH:mm:ss
      const now = new Date();
      const currentTime = now.toTimeString().slice(0, 8);
      // Build full datetime string
      const datePart = form.quotationDate; // e.g., "2025-07-10"
      const dateTime = datePart ? `${datePart}T${currentTime}` : null;
      const totals = calculateTotals();
      const payload = {
        // For new quotations, name will be generated automatically by backend
        // For updates, we need to include the existing quotation number
        ...(id && id !== 'new' && quotationNumber && { name: quotationNumber }),
        date_order: dateTime, // Use full datetime
        partner_id: form.customer,
        user_id: form.salesperson || userId, // Use selected salesperson or fallback to current user
        team_id: form.team || null, // Add team_id field
        opportunity_id: leadId, // Link to the opportunity
        company_id: 1, // Always set company_id to 1
        state: getBackendState(currentState), // Include the current status
        amount_total: totals.total, // Include total amount
        study_title: form.studyTitle || 'Quotation', // Store study title separately
        order_lines: orderLines.map(line => {
          const taxPercentage = getTaxPercentage(line.taxes);
          const lineTaxAmount = (line.subtotal || 0) * (taxPercentage / 100);
          
          console.log('🔍 Tax Debug - Line:', {
            lineTaxes: line.taxes,
            taxPercentage,
            lineTaxAmount,
            subtotal: line.subtotal
          });
          
          const orderLine = {
            product_id: line.product ? Number(line.product) : null,
            name: line.description || '',
            product_uom_qty: line.qty || 1,
            product_uom: line.uom ? Number(line.uom) : null,
            price_unit: line.unitPrice || 0,
            price_subtotal: line.subtotal || 0,
            price_total: (line.subtotal || 0) + lineTaxAmount,
            // Tax information
            tax_id: line.taxes ? Number(line.taxes) : null,
            tax_amount: lineTaxAmount,
            tax_percentage: taxPercentage
          };
          
          console.log('🔍 Order Line with Tax:', orderLine);
          return orderLine;
        })
      };
      
      console.log('DEBUG: Saving quotation with payload:', JSON.stringify(payload, null, 2));
      console.log('DEBUG: Current state:', currentState);
      console.log('DEBUG: Backend state being sent:', getBackendState(currentState));
      console.log('DEBUG: User ID:', userId);
      console.log('DEBUG: JWT Token:', localStorage.getItem('token') ? 'Token exists' : 'No token');
      console.log('DEBUG: Quotation ID:', id);
      console.log('DEBUG: Quotation Number:', quotationNumber);
      const res = id && id !== 'new' 
        ? await api.put(`/crm/sale_orders/${id}`, payload)
        : await api.post('/crm/sale_orders', payload);
      
      if (res.status !== 200 && res.status !== 201) throw new Error('Failed to save quotation');
      
      // Get the saved quotation data
      const savedQuotation = res.data;
      console.log('DEBUG: Saved quotation response:', JSON.stringify(savedQuotation, null, 2));
      console.log('DEBUG: Saved quotation state:', savedQuotation?.state);
      
      // Update the quotation number if it's a new quotation
      if (id === 'new' && savedQuotation.name) {
        setQuotationNumber(savedQuotation.name);
      }
      
      // Notify parent component to refresh quotation list
      if (onQuotationCreated) {
        console.log('Calling onQuotationCreated callback');
        // Only pass primitive values to avoid circular references
        if (id === 'new' && savedQuotation.name) {
          // For new quotations, pass only the id and name as primitives
          onQuotationCreated(Number(savedQuotation.id), String(savedQuotation.name));
        } else {
          // For updates, just refresh the list
          onQuotationCreated();
        }
      }
      
      // Show success message instead of closing
      setError(null);
      setSuccessMessage(id === 'new' ? 'Quotation created successfully!' : 'Quotation updated successfully!');
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccessMessage(null);
      }, 3000);
      
      // Don't close the form - let user continue editing
    } catch (err) {
      console.error('🔍 Save error details:', err);
      console.error('🔍 Error response:', err.response);
      console.error('🔍 Error message:', err.message);
      setError(`Failed to save quotation: ${err.response?.data?.detail || err.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-6 px-2 w-full bg-transparent">
      {/* Back to Quotations link and Navigation */}
      <div className="mb-4 flex justify-between items-center">
        {!hideBackLink && (
          <button 
            onClick={onClose}
            className="flex items-center text-green-700 hover:text-green-800 font-medium text-xs transition-colors"
          >
            <ArrowLeft size={14} className="mr-1" />
            Back to Quotations
          </button>
        )}
        
        {/* Navigation Buttons */}
        {canNavigate && (
          <div className="flex items-center space-x-2">
            <button
              onClick={() => onNavigateRecord && onNavigateRecord(currentIndex - 1)}
              disabled={currentIndex === 0}
              className={`p-2 rounded-md border transition ${
                currentIndex === 0
                  ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'border-gray-300 bg-white text-gray-700 hover:bg-green-100'
              }`}
              title="Previous Quotation"
              style={{ color: currentIndex === 0 ? '#9CA3AF' : config.SYSTEM_LIGHT_COLOR }}
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-xs text-green-900 px-2">
              {currentIndex + 1} of {totalCount}
            </span>
            <button
              onClick={() => onNavigateRecord && onNavigateRecord(currentIndex + 1)}
              disabled={currentIndex === totalCount - 1}
              className={`p-2 rounded-md border transition ${
                currentIndex === totalCount - 1
                  ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'border-gray-300 bg-white text-gray-700 hover:bg-green-100'
              }`}
              title="Next Quotation"
              style={{ color: currentIndex === totalCount - 1 ? '#9CA3AF' : config.SYSTEM_LIGHT_COLOR }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Main form card */}
      <div className="bg-white rounded-xl shadow p-4 md:p-6 mb-6 w-full">
        {/* Status indicator */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex gap-2">
            <button 
              className="bg-blue-600 text-white px-3 py-1.5 rounded text-xs font-semibold hover:bg-blue-700 transition-colors" 
              onClick={() => handleSave()} 
              disabled={loading}
            >
              SAVE
            </button>
            <button 
              className="bg-blue-500 text-white px-3 py-1.5 rounded text-xs font-semibold hover:bg-blue-600 transition-colors"
              onClick={async (e) => {
                e.preventDefault();
                e.stopPropagation();
                // First save the quotation with current state to ensure it's saved
                await handleSave(state);
                // Then show email modal - state will be changed only after email is sent
                setShowEmailModal(true);
              }}
              disabled={loading || !isValidStateTransition(state, 'Quotation Sent')}
            >
              SEND BY EMAIL
            </button>
            <button className="bg-blue-500 text-white px-3 py-1.5 rounded text-xs font-semibold hover:bg-blue-600 transition-colors">UPDATE LEAD STATUS</button>
            <button 
              className="bg-green-600 text-white px-3 py-1.5 rounded text-xs font-semibold hover:bg-green-700 transition-colors"
              onClick={async (e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('CONFIRM button clicked, current state:', state);
                const newState = 'Sales Order';
                if (!isValidStateTransition(state, newState)) {
                  setError('Invalid state transition');
                  return;
                }
                console.log('Setting state to:', newState);
                setState(newState);
                
                console.log('Calling handleSave with new state...');
                await handleSave(newState);
                console.log('handleSave completed');
              }}
              disabled={loading || !isValidStateTransition(state, 'Sales Order')}
            >
              CONFIRM
            </button>
          </div>
          <div className="flex items-center space-x-2">
            <span className={`text-sm ${getDisplayState(state) === 'Quotation' ? 'font-bold text-gray-800' : 'text-gray-500'}`}>Quotation</span>
            <span className="mx-1 text-gray-400">/</span>
            <span className={`text-sm ${getDisplayState(state) === 'Quotation Sent' ? 'font-bold text-blue-700' : 'text-gray-500'}`}>Quotation Sent</span>
            <span className="mx-1 text-gray-400">/</span>
            <span className={`text-sm ${getDisplayState(state) === 'Sales Order' ? 'font-bold text-green-700' : 'text-gray-500'}`}>Sales Order</span>
          </div>
        </div>

        {error && <div className="text-red-600 text-xs mb-2">{error}</div>}
        {loading && <div className="text-gray-500 text-xs mb-2">Loading...</div>}
        {successMessage && <div className="text-green-600 text-xs mb-2 bg-green-50 p-2 rounded">{successMessage}</div>}
        
        {/* Quotation Number Display */}
        {quotationNumber && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <span className="text-green-800 font-semibold text-sm mr-2">Quotation Number:</span>
                <span className="text-green-900 font-bold text-lg">{quotationNumber}</span>
              </div>
              <div className="text-green-600 text-xs">
                {id === 'new' ? 'New Quotation Created' : 'Quotation Updated'}
              </div>
            </div>
          </div>
        )}

        {/* Form fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          {/* Left Column */}
          <div>
            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <User size={14} className="mr-1" /> Customer
            </label>
            {/* Always show the searchable customer dropdown for now */}
            <div className="relative customer-dropdown-container">
              <div className="relative">
                <input
                  type="text"
                    className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500 pr-8"
                  value={customerSearchTerm}
                  onChange={e => handleCustomerInputChange(e.target.value)}
                  onFocus={() => setShowCustomerDropdown(true)}
                  placeholder="Search customer..."
                />
                  <div 
                    className="absolute inset-y-0 right-0 flex items-center pr-2 cursor-pointer"
                    onClick={() => setShowCustomerDropdown(!showCustomerDropdown)}
                  >
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
                {showCustomerDropdown && (
                  <div className="absolute z-10 w-full bg-white border border-gray-300 rounded-b shadow-lg max-h-40 overflow-y-auto">
                    {filteredCustomers.length > 0 ? (
                      filteredCustomers.map(customer => (
                        <div
                          key={customer.id}
                          className="px-3 py-2 text-xs hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                          onClick={() => handleCustomerSelect(customer.id, getCustomerDisplayName(customer))}
                        >
                          {getCustomerDisplayName(customer)}
                        </div>
                      ))
                    ) : (
                      <div className="px-3 py-2 text-xs text-gray-500">
                        {customerSearchTerm ? 'No customers found' : 'Type to search customers...'}
                      </div>
                    )}
                  </div>
                )}
              </div>

            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <Calendar size={14} className="mr-1" /> Quotation Date
            </label>
            <input 
              type="date" 
              className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500" 
              value={form.quotationDate} 
              onChange={e => setForm(f => ({ ...f, quotationDate: e.target.value }))} 
            />

            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <Calendar size={14} className="mr-1" /> Expiration
            </label>
            <input 
              type="date" 
              className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500" 
              value={form.expiration} 
              onChange={e => setForm(f => ({ ...f, expiration: e.target.value }))} 
              placeholder="dd-mm-yyyy" 
            />

            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <DollarSign size={14} className="mr-1" /> Payment Terms
            </label>
            <select 
              className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500" 
              value={form.paymentTerms} 
              onChange={e => setForm(f => ({ ...f, paymentTerms: e.target.value }))}
            >
              <option value="">Select Payment Terms</option>
              {paymentTerms.map(term => <option key={term.id} value={term.id}>{term.name}</option>)}
            </select>

            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <DollarSign size={14} className="mr-1" /> Pricelist
            </label>
            <select 
              className="w-full border border-gray-300 rounded px-2 py-1 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500" 
              value={form.pricelist} 
              onChange={e => setForm(f => ({ ...f, pricelist: e.target.value }))}
            >
              <option value="">Select Pricelist</option>
              {pricelists.map(list => <option key={list.id} value={list.id}>{list.name}</option>)}
            </select>
          </div>

          {/* Right Column */}
          <div>
            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <FileText size={14} className="mr-1" /> Study Title
            </label>
            <input 
              type="text" 
              className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500" 
              value={form.studyTitle} 
              onChange={e => setForm(f => ({ ...f, studyTitle: e.target.value }))} 
              placeholder="Enter study title" 
            />

            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <Tag size={14} className="mr-1" /> Protocol Number
            </label>
            <input 
              type="text" 
              className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500" 
              value={form.protocolNumber} 
              onChange={e => setForm(f => ({ ...f, protocolNumber: e.target.value }))} 
              placeholder="Enter protocol number" 
            />

            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <FileText size={14} className="mr-1" /> Drug/Molecule Name
            </label>
            <input 
              type="text" 
              className="w-full border border-gray-300 rounded px-2 py-1 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500" 
              value={form.drugName} 
              onChange={e => setForm(f => ({ ...f, drugName: e.target.value }))} 
              placeholder="Enter drug/molecule name" 
            />
          </div>
        </div>

        {/* Tabs for Order Lines / Other Info */}
        <div className="flex gap-2 border-b border-gray-200 mb-2">
          <button 
            className={`flex items-center gap-2 px-3 py-1.5 rounded-t font-semibold border-b-2 transition-colors text-xs ${
              tab === 'order' 
                ? 'text-green-700 border-green-600 bg-white' 
                : 'text-gray-500 border-transparent hover:text-green-700 hover:border-green-600 bg-gray-50'
            }`} 
            onClick={() => setTab('order')}
          >
            <FileText size={14} /> Order Lines
          </button>
          <button 
            className={`flex items-center gap-2 px-3 py-1.5 rounded-t font-semibold border-b-2 transition-colors text-xs ${
              tab === 'other' 
                ? 'text-green-700 border-green-600 bg-white' 
                : 'text-gray-500 border-transparent hover:text-green-700 hover:border-green-600 bg-gray-50'
            }`} 
            onClick={() => setTab('other')}
          >
            <InfoIcon /> Other Info
          </button>
        </div>

        {tab === 'order' && (
          <div className="overflow-x-auto bg-white rounded-xl shadow p-3">
            <table className="min-w-full text-xs mb-2">
              <thead>
                <tr className="" style={{ backgroundColor: '#F5FAF5' }}>
                  <th className="p-2 text-left font-semibold">Product</th>
                  <th className="p-2 text-left font-semibold">Description</th>
                  <th className="p-2 text-right font-semibold">Quantity</th>
                  <th className="p-2 text-left font-semibold">UoM</th>
                  <th className="p-2 text-right font-semibold">Unit Price</th>
                  <th className="p-2 text-right font-semibold">Tax %</th>
                  <th className="p-2 text-right font-semibold">Subtotal</th>
                  <th className="p-2 text-center font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {orderLines.map((line, idx) => (
                  <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="p-2">
                      <select 
                        className="border border-gray-300 rounded px-2 py-1 text-xs w-full focus:ring-2 focus:ring-green-500 focus:border-green-500" 
                        value={line.product} 
                        onChange={e => handleOrderLineChange(idx, 'product', e.target.value)}
                      >
                        <option value="">Select Product</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </td>
                    <td className="p-2">
                      <input 
                        className="border border-gray-300 rounded px-2 py-1 text-xs w-full focus:ring-2 focus:ring-green-500 focus:border-green-500" 
                        placeholder="Description" 
                        value={line.description} 
                        onChange={e => handleOrderLineChange(idx, 'description', e.target.value)} 
                      />
                    </td>
                    <td className="p-2 text-right">
                      <input 
                        className="border border-gray-300 rounded px-2 py-1 text-xs w-12 text-right focus:ring-2 focus:ring-green-500 focus:border-green-500" 
                        type="number" 
                        value={line.qty} 
                        onChange={e => handleOrderLineChange(idx, 'qty', Number(e.target.value))} 
                      />
                    </td>
                    <td className="p-2">
                      <select 
                        className="border border-gray-300 rounded px-2 py-1 text-xs w-full focus:ring-2 focus:ring-green-500 focus:border-green-500" 
                        value={line.uom} 
                        onChange={e => handleOrderLineChange(idx, 'uom', e.target.value)}
                      >
                        <option value="">Select UoM</option>
                        {uoms.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                      </select>
                    </td>
                    <td className="p-2 text-right">
                      <input 
                        className="border border-gray-300 rounded px-2 py-1 text-xs w-16 text-right focus:ring-2 focus:ring-green-500 focus:border-green-500" 
                        type="number" 
                        value={line.unitPrice} 
                        onChange={e => handleOrderLineChange(idx, 'unitPrice', Number(e.target.value))} 
                      />
                    </td>
                    <td className="p-2 text-right">
                      <select 
                        className="border border-gray-300 rounded px-2 py-1 text-xs w-16 text-right focus:ring-2 focus:ring-green-500 focus:border-green-500" 
                        value={line.taxes || ''} 
                        onChange={e => handleOrderLineChange(idx, 'taxes', e.target.value ? Number(e.target.value) : '')} 
                      >
                        <option value="">Select Tax</option>
                        {taxes && taxes.length > 0 ? (
                          taxes.map(tax => (
                            <option key={tax.id} value={tax.id}>
                              {tax.name} ({tax.amount}%)
                            </option>
                          ))
                        ) : (
                          <option value="" disabled>No taxes available</option>
                        )}
                      </select>
                    </td>
                    <td className="p-2 text-right">
                      <input 
                        className="border border-gray-300 rounded px-2 py-1 text-xs w-16 text-right bg-gray-50" 
                        type="number" 
                        value={line.subtotal || 0} 
                        readOnly 
                      />
                    </td>
                    <td className="p-2 text-center">
                      <button 
                        onClick={() => handleRemoveOrderLine(idx)} 
                        className="text-red-500 hover:text-red-700 transition-colors" 
                        title="Remove row"
                      >
                        <X size={14}/>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {/* Order Summary Section */}
            <div className="flex justify-between items-start mt-4">
            <button 
              className="px-3 py-1.5 bg-green-700 text-white rounded hover:bg-green-800 text-xs font-semibold flex items-center gap-2 transition-colors" 
              onClick={handleAddOrderLine}
            >
              <Plus size={12}/> Add Row
            </button>
              
              {/* Summary Totals */}
              <div className="bg-gray-50 rounded-lg p-4 min-w-48">
                <div className="space-y-2 text-right">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 text-xs font-medium">Subtotal:</span>
                    <span className="text-gray-900 text-xs font-semibold">
                      ${calculateTotals().subtotal.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 text-xs font-medium">Taxes:</span>
                    <span className="text-gray-900 text-xs font-semibold">
                      ${calculateTotals().taxes.toFixed(2)}
                    </span>
                  </div>
                  <div className="border-t border-gray-300 pt-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-900 text-xs font-bold">Total:</span>
                      <span className="text-green-700 text-sm font-bold">
                        ${calculateTotals().total.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'other' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* SALES */}
            <div className="bg-white rounded-xl shadow p-4 mb-2">
              <div className="font-semibold text-green-900 text-xs mb-2 border-b border-gray-100 pb-1">SALES</div>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><User size={14} className="mr-1" /> Salesperson</label>
              <select 
                className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs"
                value={form.salesperson}
                onChange={e => setForm(f => ({ ...f, salesperson: e.target.value }))}
                disabled={!form.team} // Disable if no team is selected
              >
                <option value="">
                  {form.team ? 'Select Salesperson' : 'Select Team First'}
                </option>
                {(form.team ? teamMembers : salespersons).map(person => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><User size={14} className="mr-1" /> Sales Team</label>
              <select 
                className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs"
                value={form.team}
                onChange={async (e) => {
                  const teamId = e.target.value;
                  setForm(f => ({ ...f, team: teamId }));
                  // Fetch team members when team is selected
                  await fetchTeamMembers(teamId);
                  // Clear salesperson when team changes
                  setForm(f => ({ ...f, salesperson: '' }));
                }}
              >
                <option value="">Select Sales Team</option>
                {salesTeams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select>
              <div className="flex items-center gap-4 mb-2">
                <span className="text-green-900 font-semibold text-xs flex items-center"><FileText size={14} className="mr-1" />Online confirmation</span>
                <label className="flex items-center text-xs font-normal"><input type="checkbox" className="mr-1"/>Signature</label>
                <label className="flex items-center text-xs font-normal"><input type="checkbox" className="mr-1"/>Payment</label>
              </div>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"># Customer Reference</label>
              <input type="text" className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs" placeholder="Enter customer reference" />
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><Tag size={14} className="mr-1" /> Tags</label>
              <input type="text" className="w-full border border-gray-300 rounded px-2 py-1 text-xs" placeholder="Enter tags" />
            </div>
            {/* DELIVERY */}
            <div className="bg-white rounded-xl shadow p-4 mb-2">
              <div className="font-semibold text-green-900 text-xs mb-2 border-b border-gray-100 pb-1">DELIVERY</div>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><FileText size={14} className="mr-1" /> Shipping Policy</label>
              <select className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs" defaultValue="">
                <option value="">Select Shipping Policy</option>
                {shippingPolicies.map(policy => <option key={policy.id} value={policy.id}>{policy.name}</option>)}
              </select>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><Calendar size={14} className="mr-1" /> Delivery Date</label>
              <input type="date" className="w-full border border-gray-300 rounded px-2 py-1 text-xs" placeholder="dd-mm-yyyy" />
            </div>
            {/* INVOICING AND PAYMENTS */}
            <div className="bg-white rounded-xl shadow p-4 mb-2">
              <div className="font-semibold text-green-900 text-xs mb-2 border-b border-gray-100 pb-1">INVOICING AND PAYMENTS</div>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><DollarSign size={14} className="mr-1" /> Analytic Account</label>
              <select className="w-full border border-gray-300 rounded px-2 py-1 text-xs" defaultValue="">
                <option value="">Select Analytic Account</option>
                {analyticAccounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}
              </select>
            </div>
            {/* TRACKING */}
            <div className="bg-white rounded-xl shadow p-4 mb-2">
              <div className="font-semibold text-green-900 text-xs mb-2 border-b border-gray-100 pb-1">TRACKING</div>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><FileText size={14} className="mr-1" /> Source Document</label>
              <input type="text" className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs" placeholder="Enter source document" />
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><FileText size={14} className="mr-1" /> Opportunity</label>
              <input type="text" className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs" placeholder="Enter opportunity" />
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><Tag size={14} className="mr-1" /> Campaign</label>
              <select className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs" defaultValue="">
                <option value="">Select Campaign</option>
                {campaigns.map(campaign => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}
              </select>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><Tag size={14} className="mr-1" /> Medium</label>
              <select className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs" defaultValue="">
                <option value="">Select Medium</option>
                {mediums.map(medium => <option key={medium.id} value={medium.id}>{medium.name}</option>)}
              </select>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><Tag size={14} className="mr-1" /> Source</label>
              <select className="w-full border border-gray-300 rounded px-2 py-1 text-xs" defaultValue="">
                <option value="">Select Source</option>
                {sources.map(source => <option key={source.id} value={source.id}>{source.name}</option>)}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Email Modal */}
      {showEmailModal && (
        <EmailQuotationModal
          quotationData={form}
          customerData={customers.find(c => String(c.id) === String(form.customer))}
          onClose={() => setShowEmailModal(false)}
          onSend={handleSendEmail}
        />
      )}
    </div>
  );
}

// Placeholder for Info icon
function InfoIcon() {
  return (
    <svg className="inline-block" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="16" x2="12" y2="12"/>
      <line x1="12" y1="8" x2="12" y2="8"/>
    </svg>
  );
}

export default SalesQuotationForm; 