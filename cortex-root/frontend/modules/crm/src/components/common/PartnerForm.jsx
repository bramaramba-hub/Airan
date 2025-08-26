import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  FormControlLabel,
  Switch,
  Alert,
  Snackbar,
  CircularProgress,
  Radio,
  RadioGroup,
  FormControl,
  FormLabel,
  Select,
  MenuItem,
  Checkbox,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Chip
} from '@mui/material';
import {
  Save as SaveIcon,
  Cancel as CancelIcon,
  Business as BusinessIcon,
  Person as PersonIcon,
  ContactMail as ContactIcon,
  Receipt as InvoicingIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  ArrowBack as ArrowBackIcon,
  Edit as EditIcon
} from '@mui/icons-material';

// ContactForm component for adding/editing individual contacts
const ContactForm = ({ contact, onSave, onCancel, partnerId }) => {
  console.log('🔍 ContactForm component rendered');
  console.log('🔍 ContactForm props:', { contact, onSave, onCancel, partnerId });
  
  const [formData, setFormData] = useState({
    contact_type: contact?.contact_type || 'contact',
    contact_name: contact?.contact_name || '',
    title: contact?.title || '',
    job_position: contact?.job_position || '',
    email: contact?.email || '',
    phone: contact?.phone || '',
    mobile: contact?.mobile || '',
    street: contact?.street || '',
    street2: contact?.street2 || '',
    city: contact?.city || '',
    state: contact?.state || '',
    zip: contact?.zip || '',
    country: contact?.country || '',
    active: contact?.active !== false,
    is_primary: contact?.is_primary || false
  });

  const handleChange = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    console.log('🔍 handleSubmit called!');
    e.preventDefault();
    e.stopPropagation();
    console.log('🔍 Contact form submitted with data:', formData);
    console.log('🔍 Contact name value:', formData.contact_name);
    console.log('🔍 Form validation check:', formData.contact_name && formData.contact_name.trim() !== '');
    
    if (!formData.contact_name || formData.contact_name.trim() === '') {
      console.log('🔍 Contact name is empty, form submission blocked');
      return;
    }
    
    console.log('🔍 Calling onSave with data:', formData);
    onSave(formData);
    return false;
  };

  return (
    <Paper elevation={2} sx={{ p: 2, mb: 2 }}>
      <Typography variant="h6" sx={{ mb: 2, fontSize: '0.9rem', fontWeight: 600 }}>
        {contact ? 'Edit Contact' : 'Add New Contact'}
      </Typography>
      
      <form onSubmit={handleSubmit}>
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <FormControl component="fieldset" sx={{ width: '100%' }}>
              <FormLabel component="legend" sx={{ fontSize: '0.7rem', fontWeight: 600, mb: 0.5, color: '#2E7D32' }}>
                Contact Type
              </FormLabel>
              <RadioGroup
                row
                value={formData.contact_type}
                onChange={handleChange('contact_type')}
              >
                <FormControlLabel value="contact" control={<Radio size="small" />} label={<Typography sx={{ fontSize: '0.7rem' }}>Contact</Typography>} />
                <FormControlLabel value="invoice_address" control={<Radio size="small" />} label={<Typography sx={{ fontSize: '0.7rem' }}>Invoice Address</Typography>} />
                <FormControlLabel value="delivery_address" control={<Radio size="small" />} label={<Typography sx={{ fontSize: '0.7rem' }}>Delivery Address</Typography>} />
                <FormControlLabel value="private_address" control={<Radio size="small" />} label={<Typography sx={{ fontSize: '0.7rem' }}>Private Address</Typography>} />
                <FormControlLabel value="other_address" control={<Radio size="small" />} label={<Typography sx={{ fontSize: '0.7rem' }}>Other Address</Typography>} />
              </RadioGroup>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={6}>
            <TextField
              fullWidth size="small"
              label="Contact Name"
              value={formData.contact_name}
              onChange={handleChange('contact_name')}
              required
              sx={{ '& .MuiInputLabel-root': { fontSize: '0.7rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
            />
          </Grid>

          {formData.contact_type === 'contact' && (
            <>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth size="small"
                  label="Title"
                  value={formData.title}
                  onChange={handleChange('title')}
                  placeholder="e.g. Mr."
                  sx={{ '& .MuiInputLabel-root': { fontSize: '0.7rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth size="small"
                  label="Job Position"
                  value={formData.job_position}
                  onChange={handleChange('job_position')}
                  placeholder="e.g. Sales Director"
                  sx={{ '& .MuiInputLabel-root': { fontSize: '0.7rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                />
              </Grid>
            </>
          )}

          <Grid item xs={12} md={6}>
            <TextField
              fullWidth size="small"
              label="Email"
              type="email"
              value={formData.email}
              onChange={handleChange('email')}
              sx={{ '& .MuiInputLabel-root': { fontSize: '0.7rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <TextField
              fullWidth size="small"
              label="Phone"
              value={formData.phone}
              onChange={handleChange('phone')}
              sx={{ '& .MuiInputLabel-root': { fontSize: '0.7rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <TextField
              fullWidth size="small"
              label="Mobile"
              value={formData.mobile}
              onChange={handleChange('mobile')}
              sx={{ '& .MuiInputLabel-root': { fontSize: '0.7rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
            />
          </Grid>

          {(formData.contact_type === 'invoice_address' || 
            formData.contact_type === 'delivery_address' || 
            formData.contact_type === 'private_address' || 
            formData.contact_type === 'other_address') && (
            <>
              <Grid item xs={12}>
                <Typography sx={{ fontSize: '0.7rem', fontWeight: 600, mb: 1, color: '#2E7D32' }}>
                  Address Information
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <TextField 
                  fullWidth size="small" 
                  placeholder="Street..." 
                  value={formData.street} 
                  onChange={handleChange('street')}
                  sx={{ '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField 
                  fullWidth size="small" 
                  placeholder="Street 2..." 
                  value={formData.street2} 
                  onChange={handleChange('street2')}
                  sx={{ '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField 
                  fullWidth size="small" 
                  placeholder="City" 
                  value={formData.city} 
                  onChange={handleChange('city')}
                  sx={{ '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField 
                  fullWidth size="small" 
                  placeholder="State" 
                  value={formData.state} 
                  onChange={handleChange('state')}
                  sx={{ '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField 
                  fullWidth size="small" 
                  placeholder="ZIP" 
                  value={formData.zip} 
                  onChange={handleChange('zip')}
                  sx={{ '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField 
                  fullWidth size="small" 
                  placeholder="Country" 
                  value={formData.country} 
                  onChange={handleChange('country')}
                  sx={{ '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                />
              </Grid>
            </>
          )}

          <Grid item xs={12} md={6}>
            <FormControlLabel
              control={
                <Switch
                  checked={formData.active}
                  onChange={handleChange('active')}
                  size="small"
                />
              }
              label={<Typography sx={{ fontSize: '0.7rem' }}>Active</Typography>}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <FormControlLabel
              control={
                <Switch
                  checked={formData.is_primary}
                  onChange={handleChange('is_primary')}
                  size="small"
                />
              }
              label={<Typography sx={{ fontSize: '0.7rem' }}>Primary Contact</Typography>}
            />
          </Grid>

          <Grid item xs={12}>
            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
              <Button
                variant="outlined"
                onClick={onCancel}
                size="small"
                sx={{ fontSize: '0.75rem' }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="contained"
                size="small"
                onClick={handleSubmit}
                sx={{ fontSize: '0.75rem' }}
              >
                {contact ? 'Update Contact' : 'Add Contact'}
              </Button>
            </Box>
          </Grid>
        </Grid>
      </form>
    </Paper>
  );
};

const PartnerForm = () => {
  console.log('🎬 PartnerForm component rendered');
  console.log('📋 Current URL params:', window.location.pathname);
  
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [activeTab, setActiveTab] = useState(0);
  const [bankAccounts, setBankAccounts] = useState([{ id: 1, bank_id: '', acc_number: '', allow_out_payment: false }]);
  const [contacts, setContacts] = useState([]);
  const [editingContact, setEditingContact] = useState(null);
  const [showContactForm, setShowContactForm] = useState(false);
  
  // Dropdown data state
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [banks, setBanks] = useState([]);
  const [receivableAccounts, setReceivableAccounts] = useState([]);
  const [payableAccounts, setPayableAccounts] = useState([]);
  
  const [formData, setFormData] = useState({
    name: '',
    display_name: '',
    company_name: '',
    street: '',
    street2: '',
    city: '',
    state_id: '',
    zip: '',
    country_id: '',
    trade_license_no: '',
    tax_identification_no: '',
    wht_number: '',
    status: '',
    email: '',
    phone: '',
    mobile: '',
    website: '',
    is_company: true,
    active: true,
    property_account_receivable_id: '',
    property_account_payable_id: '',
    // Additional fields for backward compatibility
    job_position: '',
    title: '',
    // Contact tab fields
    contact_type: 'contact',
    contact_name: '',
    internal_notes: '',
    fax_no: '',
    state: '',
    country: ''
  });

  const [errors, setErrors] = useState({});

  // Fetch dropdown data on component mount
  useEffect(() => {
    fetchDropdownData();
  }, []);

  // Fetch partner data if editing
  useEffect(() => {
    console.log('🔄 PartnerForm useEffect triggered, ID:', id);
    if (id) {
      console.log('📝 Editing mode - fetching partner data');
      fetchPartner();
    } else {
      console.log('➕ Creating new partner');
    }
  }, [id]);

  // Fetch states when country changes
  useEffect(() => {
    if (formData.country_id) {
      fetchStates(formData.country_id);
    } else {
      setStates([]);
    }
  }, [formData.country_id]);

  const fetchDropdownData = async () => {
    try {
      const [countriesRes, banksRes, receivableRes, payableRes] = await Promise.all([
        fetch('/api/crm/countries'),
        fetch('/api/crm/banks'),
        fetch('/api/crm/accounts/receivable'),
        fetch('/api/crm/accounts/payable')
      ]);

      if (countriesRes.ok) {
        const countriesData = await countriesRes.json();
        setCountries(countriesData);
        if (countriesData.length === 0) {
          setSnackbar({ 
            open: true, 
            message: 'No countries found in database. Please add countries first.', 
            severity: 'warning' 
          });
        }
      } else {
        console.error(`Failed to fetch countries: ${countriesRes.status} ${countriesRes.statusText}`);
        setSnackbar({ 
          open: true, 
          message: `Failed to fetch countries: ${countriesRes.statusText}`, 
          severity: 'error' 
        });
      }
      
      if (banksRes.ok) setBanks(await banksRes.json());
      if (receivableRes.ok) setReceivableAccounts(await receivableRes.json());
      if (payableRes.ok) setPayableAccounts(await payableRes.json());
    } catch (error) {
      console.error('Error fetching dropdown data:', error);
      setSnackbar({ 
        open: true, 
        message: `Error fetching dropdown data: ${error.message}`, 
        severity: 'error' 
      });
    }
  };

  const checkDatabaseData = async () => {
    try {
      const response = await fetch('/api/crm/debug/countries-states');
      if (response.ok) {
        const data = await response.json();
        let message = `Database Status:\n`;
        message += `- Total Countries: ${data.total_countries}\n`;
        message += `- Active Countries: ${data.active_countries}\n`;
        message += `- Countries with States: ${data.countries_with_states}\n\n`;
        
        if (data.countries.length === 0) {
          message += `❌ No countries found in database!\n`;
          message += `Please add countries first.`;
        } else {
          message += `Countries:\n`;
          data.countries.forEach(country => {
            const status = country.active ? '✅' : '❌';
            const statesStatus = country.states_count > 0 ? `(${country.states_count} states)` : '(no states)';
            message += `${status} ${country.name} (ID: ${country.id}) ${statesStatus}\n`;
          });
        }
        
        alert(message);
      } else {
        alert(`Failed to check database: ${response.statusText}`);
      }
    } catch (error) {
      alert(`Error checking database: ${error.message}`);
    }
  };

  const fetchStates = async (countryId) => {
    try {
      const response = await fetch(`/api/crm/states/${countryId}`);
      if (response.ok) {
        setStates(await response.json());
      } else if (response.status === 404) {
        console.error(`No states found for country ID: ${countryId}`);
        setSnackbar({ 
          open: true, 
          message: `No states found for country ID: ${countryId}. Please check if this country exists in the database.`, 
          severity: 'warning' 
        });
        setStates([]);
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error fetching states:', error);
      setSnackbar({ 
        open: true, 
        message: `Error fetching states: ${error.message}`, 
        severity: 'error' 
      });
      setStates([]);
    }
  };

  const fetchPartner = async () => {
    try {
      setLoading(true);
      console.log('🔍 Fetching partner with ID:', id);
      
      const [partnerRes, bankAccountsRes, contactsRes] = await Promise.all([
        fetch(`/api/crm/partners/${id}`),
        fetch(`/api/crm/partners/${id}/bank-accounts`),
        fetch(`/api/crm/partners/${id}/contacts`)
      ]);
      
      console.log('📡 Partner response status:', partnerRes.status);
      
      if (partnerRes.ok) {
        const data = await partnerRes.json();
        console.log('📋 Partner data received:', data);
        
        setFormData({
          name: data.name || '',
          display_name: data.display_name || '',
          company_name: data.company_name || '',
          street: data.street || '',
          street2: data.street2 || '',
          city: data.city || '',
          state_id: data.state_id || '',
          zip: data.zip || '',
          country_id: data.country_id || '',
          trade_license_no: data.trade_license_no || '',
          tax_identification_no: data.tax_identification_no || '',
          wht_number: data.wht_number || '',
          status: data.status || '',
          email: data.email || '',
          phone: data.phone || '',
          mobile: data.mobile || '',
          website: data.website || '',
          is_company: data.is_company !== false,
          active: data.active !== false,
          property_account_receivable_id: data.property_account_receivable_id || '',
          property_account_payable_id: data.property_account_payable_id || '',
          // Additional fields for backward compatibility
          job_position: data.job_position || '',
          title: data.title || '',
          contact_type: data.contact_type || 'contact',
          contact_name: data.contact_name || '',
          internal_notes: data.internal_notes || '',
          fax_no: data.fax_no || '',
          state: data.state || '',
          country: data.country || ''
        });
        
        console.log('✅ Form data set successfully');
      } else {
        console.error('❌ Failed to fetch partner:', partnerRes.status, partnerRes.statusText);
        setSnackbar({ open: true, message: `Failed to fetch partner: ${partnerRes.statusText}`, severity: 'error' });
      }
      
      if (bankAccountsRes.ok) {
        const bankData = await bankAccountsRes.json();
        console.log('🏦 Bank accounts data:', bankData);
        if (bankData.length > 0) {
          setBankAccounts(bankData.map(account => ({
            id: account.id,
            bank_id: account.bank_id || '',
            acc_number: account.acc_number || '',
            allow_out_payment: account.allow_out_payment || false
          })));
        }
      }

      if (contactsRes.ok) {
        const contactsData = await contactsRes.json();
        console.log('👥 Contacts data:', contactsData);
        setContacts(contactsData);
      }
    } catch (error) {
      console.error('💥 Error fetching partner:', error);
      setSnackbar({ open: true, message: 'Error fetching partner', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }
    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSaving(true);
      const url = id ? `/api/crm/partners/${id}` : '/api/crm/partners';
      const method = id ? 'PUT' : 'POST';
      
      // Convert empty strings to null for integer fields
      const submitData = {
        ...formData,
        // Convert empty strings to null for integer fields
        state_id: formData.state_id && formData.state_id !== '' ? parseInt(formData.state_id) : null,
        country_id: formData.country_id && formData.country_id !== '' ? parseInt(formData.country_id) : null,
        property_account_receivable_id: formData.property_account_receivable_id && formData.property_account_receivable_id !== '' ? parseInt(formData.property_account_receivable_id) : null,
        property_account_payable_id: formData.property_account_payable_id && formData.property_account_payable_id !== '' ? parseInt(formData.property_account_payable_id) : null,
        bank_accounts: bankAccounts
          .filter(account => account.acc_number.trim() !== '')
          .map(account => ({
            ...account,
            bank_id: account.bank_id && account.bank_id !== '' ? parseInt(account.bank_id) : null
          }))
      };
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submitData),
      });

      if (response.ok) {
        const message = id ? 'Partner updated successfully' : 'Partner created successfully';
        setSnackbar({ open: true, message, severity: 'success' });
        setTimeout(() => navigate('/crm/partners'), 1500);
      } else {
        throw new Error('Failed to save partner');
      }
    } catch (error) {
      console.error('Error saving partner:', error);
      setSnackbar({ open: true, message: 'Error saving partner', severity: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleCancel = () => navigate('/crm/partners');
  const handleSnackbarClose = () => setSnackbar({ ...snackbar, open: false });
  const handleTabChange = (event, newValue) => setActiveTab(newValue);

  const addBankAccount = () => {
    const newId = Math.max(...bankAccounts.map(account => account.id), 0) + 1;
    setBankAccounts([...bankAccounts, { id: newId, bank_id: '', acc_number: '', allow_out_payment: false }]);
  };

  const removeBankAccount = (id) => {
    if (bankAccounts.length > 1) {
      setBankAccounts(bankAccounts.filter(account => account.id !== id));
    }
  };

  const updateBankAccount = (id, field, value) => {
    setBankAccounts(bankAccounts.map(account => 
      account.id === id ? { ...account, [field]: value } : account
    ));
  };

  // Contact management functions
  const fetchPartnerContacts = async (partnerId) => {
    try {
      const response = await fetch(`/api/crm/partners/${partnerId}/contacts`);
      if (response.ok) {
        const contactsData = await response.json();
        setContacts(contactsData);
      }
    } catch (error) {
      console.error('Error fetching partner contacts:', error);
    }
  };

  const addContact = () => {
    console.log('🔍 Add Contact button clicked');
    console.log('🔍 Current contacts:', contacts);
    console.log('🔍 Partner ID:', id);
    console.log('🔍 showContactForm before setting:', showContactForm);
    setEditingContact(null);
    setShowContactForm(true);
    console.log('🔍 Contact form should now be visible');
    console.log('🔍 setShowContactForm(true) called');
    
    // Force a re-render to make sure the form appears
    setTimeout(() => {
      console.log('🔍 showContactForm after timeout:', showContactForm);
    }, 100);
  };

  const editContact = (contact) => {
    setEditingContact(contact);
    setShowContactForm(true);
  };

  const deleteContact = async (contactId) => {
    if (window.confirm('Are you sure you want to delete this contact?')) {
      try {
        const response = await fetch(`/api/crm/partners/${id}/contacts/${contactId}`, {
          method: 'DELETE'
        });
        if (response.ok) {
          setContacts(contacts.filter(contact => contact.id !== contactId));
          setSnackbar({ open: true, message: 'Contact deleted successfully', severity: 'success' });
        }
      } catch (error) {
        console.error('Error deleting contact:', error);
        setSnackbar({ open: true, message: 'Error deleting contact', severity: 'error' });
      }
    }
  };

  const saveContact = async (contactData) => {
    try {
      console.log('🔍 saveContact function called!');
      console.log('🔍 Saving contact with data:', contactData);
      console.log('🔍 Partner ID:', id);
      console.log('🔍 Editing contact:', editingContact);
      
      const url = editingContact 
        ? `/api/crm/partners/${id}/contacts/${editingContact.id}`
        : `/api/crm/partners/${id}/contacts`;
      const method = editingContact ? 'PUT' : 'POST';
      
      console.log('🔍 API URL:', url);
      console.log('🔍 Method:', method);
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactData)
      });

      console.log('🔍 Response status:', response.status);
      console.log('🔍 Response ok:', response.ok);

      if (response.ok) {
        const savedContact = await response.json();
        console.log('🔍 Saved contact data:', savedContact);
        
        if (editingContact) {
          console.log('🔍 Updating existing contact');
          setContacts(contacts.map(contact => 
            contact.id === editingContact.id ? savedContact : contact
          ));
        } else {
          console.log('🔍 Adding new contact to list');
          console.log('🔍 Current contacts:', contacts);
          setContacts([...contacts, savedContact]);
          console.log('🔍 Updated contacts list:', [...contacts, savedContact]);
        }
        
        setShowContactForm(false);
        setEditingContact(null);
        setSnackbar({ 
          open: true, 
          message: `Contact ${editingContact ? 'updated' : 'added'} successfully`, 
          severity: 'success' 
        });
      } else {
        const errorData = await response.text();
        console.error('🔍 Error response:', errorData);
        setSnackbar({ 
          open: true, 
          message: `Error saving contact: ${response.status} ${response.statusText}`, 
          severity: 'error' 
        });
      }
    } catch (error) {
      console.error('🔍 Error saving contact:', error);
      setSnackbar({ open: true, message: 'Error saving contact', severity: 'error' });
    }
  };

  const cancelContactForm = () => {
    setShowContactForm(false);
    setEditingContact(null);
  };

  const getCountryName = (countryId) => {
    const country = countries.find(c => c.id === countryId);
    return country ? country.name : '';
  };

  const getStateName = (stateId) => {
    const state = states.find(s => s.id === stateId);
    return state ? state.name : '';
  };

  const getBankName = (bankId) => {
    const bank = banks.find(b => b.id === bankId);
    return bank ? bank.name : '';
  };

  const getAccountName = (accountId) => {
    const account = [...receivableAccounts, ...payableAccounts].find(a => a.id === accountId);
    return account ? account.name : '';
  };

  const renderContactsTab = () => {
    console.log('🔍 Rendering contacts tab');
    console.log('🔍 formData.is_company:', formData.is_company);
    console.log('🔍 showContactForm:', showContactForm);
    console.log('🔍 contacts:', contacts);
    console.log('🔍 showContactForm type:', typeof showContactForm);
    console.log('🔍 activeTab:', activeTab);
    
    return (
      <Box>
        {formData.is_company ? (
          // Company partners - show multiple contacts
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ fontSize: '0.9rem', fontWeight: 600, color: '#2E7D32' }}>
                Company Contacts
              </Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => {
                  console.log('🔍 Add Contact button clicked from render');
                  addContact();
                }}
                size="small"
                sx={{ fontSize: '0.75rem' }}
              >
                Add Contact
              </Button>
              <Button
                variant="outlined"
                onClick={async () => {
                  console.log('🔍 Test contact creation');
                  try {
                    const testData = {
                      contact_name: 'Test Contact',
                      contact_type: 'contact',
                      email: 'test@example.com',
                      phone: '1234567890'
                    };
                    console.log('🔍 Sending test data:', testData);
                    const response = await fetch(`/api/crm/partners/${id}/contacts`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(testData)
                    });
                    console.log('🔍 Test response status:', response.status);
                    if (response.ok) {
                      const result = await response.json();
                      console.log('🔍 Test contact created:', result);
                      // Refresh contacts list
                      fetchPartnerContacts(id);
                    } else {
                      const error = await response.text();
                      console.error('🔍 Test contact creation failed:', error);
                    }
                  } catch (error) {
                    console.error('🔍 Test contact creation error:', error);
                  }
                }}
                size="small"
                sx={{ fontSize: '0.75rem', ml: 1 }}
              >
                Test Contact
              </Button>
            </Box>

          {showContactForm && (
            <>
              {console.log('🔍 Contact form should be visible now')}
              <ContactForm
                contact={editingContact}
                onSave={saveContact}
                onCancel={cancelContactForm}
                partnerId={id}
              />
            </>
          )}

          {contacts.length > 0 ? (
            <TableContainer component={Paper} sx={{ border: '1px solid #e0e0e0' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                    <TableCell sx={{ fontSize: '0.7rem', fontWeight: 600 }}>Name</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', fontWeight: 600 }}>Type</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', fontWeight: 600 }}>Email</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', fontWeight: 600 }}>Phone</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', fontWeight: 600 }}>Status</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', fontWeight: 600 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {contacts.map((contact) => (
                    <TableRow key={contact.id} hover>
                      <TableCell sx={{ fontSize: '0.75rem' }}>
                        <Box>
                          <Typography sx={{ fontSize: '0.75rem', fontWeight: 500 }}>
                            {contact.contact_name}
                          </Typography>
                          {contact.title && (
                            <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary' }}>
                              {contact.title} {contact.job_position && `• ${contact.job_position}`}
                            </Typography>
                          )}
                          {contact.is_primary && (
                            <Chip 
                              label="Primary" 
                              size="small" 
                              sx={{ fontSize: '0.6rem', height: '16px', mt: 0.5 }}
                              color="primary"
                            />
                          )}
                        </Box>
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.75rem' }}>
                        <Chip 
                          label={contact.contact_type.replace('_', ' ')} 
                          size="small" 
                          sx={{ fontSize: '0.6rem', height: '18px' }}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.75rem' }}>{contact.email || '-'}</TableCell>
                      <TableCell sx={{ fontSize: '0.75rem' }}>{contact.phone || contact.mobile || '-'}</TableCell>
                      <TableCell sx={{ fontSize: '0.75rem' }}>
                        <Chip 
                          label={contact.active ? 'Active' : 'Inactive'} 
                          size="small" 
                          sx={{ fontSize: '0.6rem', height: '18px' }}
                          color={contact.active ? 'success' : 'default'}
                        />
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5 }}>
                          <IconButton
                            size="small"
                            onClick={() => editContact(contact)}
                            sx={{ p: 0.5 }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            onClick={() => deleteContact(contact.id)}
                            sx={{ p: 0.5 }}
                            color="error"
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
              <Typography sx={{ fontSize: '0.8rem' }}>
                No contacts added yet. Click "Add Contact" to add the first contact.
              </Typography>
            </Box>
          )}
        </Box>
      ) : (
        // Individual partners - show single contact form (existing functionality)
        <Box>
          <FormControl component="fieldset" sx={{ width: '100%', mb: 3 }}>
            <FormLabel component="legend" sx={{ fontSize: '0.75rem', fontWeight: 600, mb: 1, color: '#2E7D32' }}>
              Contact Type
            </FormLabel>
            <RadioGroup
              row
              value={formData.contact_type}
              onChange={(e) => setFormData({ ...formData, contact_type: e.target.value })}
            >
              <FormControlLabel value="contact" control={<Radio size="small" />} label={<Typography sx={{ fontSize: '0.75rem' }}>Contact</Typography>} />
              <FormControlLabel value="invoice_address" control={<Radio size="small" />} label={<Typography sx={{ fontSize: '0.75rem' }}>Invoice Address</Typography>} />
              <FormControlLabel value="delivery_address" control={<Radio size="small" />} label={<Typography sx={{ fontSize: '0.75rem' }}>Delivery Address</Typography>} />
              <FormControlLabel value="private_address" control={<Radio size="small" />} label={<Typography sx={{ fontSize: '0.75rem' }}>Private Address</Typography>} />
              <FormControlLabel value="other_address" control={<Radio size="small" />} label={<Typography sx={{ fontSize: '0.75rem' }}>Other Address</Typography>} />
            </RadioGroup>
          </FormControl>

          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <TextField
                  fullWidth size="small"
                  label="Contact Name ?"
                  value={formData.contact_name}
                  onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                  sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                />
                {formData.contact_type === 'contact' && (
                  <>
                    <TextField
                      fullWidth size="small"
                      label="Title ?"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="e.g. Mr."
                      sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                    />
                    <TextField
                      fullWidth size="small"
                      label="Job Position ?"
                      value={formData.job_position}
                      onChange={(e) => setFormData({ ...formData, job_position: e.target.value })}
                      placeholder="e.g. Sales Director"
                      sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                    />
                  </>
                )}
                {(formData.contact_type === 'invoice_address' || 
                  formData.contact_type === 'delivery_address' || 
                  formData.contact_type === 'private_address' || 
                  formData.contact_type === 'other_address') && (
                  <Box>
                    <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, mb: 1, color: '#2E7D32' }}>
                      Address ?
                    </Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <TextField 
                        fullWidth size="small" 
                        placeholder="Street..." 
                        value={formData.street} 
                        onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                        sx={{ '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                      />
                      <TextField 
                        fullWidth size="small" 
                        placeholder="Street 2..." 
                        value={formData.street2} 
                        onChange={(e) => setFormData({ ...formData, street2: e.target.value })}
                        sx={{ '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                      />
                      <Grid container spacing={1}>
                        <Grid item xs={6}>
                          <TextField 
                            fullWidth size="small" 
                            placeholder="City" 
                            value={formData.city} 
                            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                            sx={{ '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                          />
                        </Grid>
                        <Grid item xs={6}>
                          <TextField 
                            fullWidth size="small" 
                            placeholder="State" 
                            value={formData.state} 
                            onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                            sx={{ '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                          />
                        </Grid>
                      </Grid>
                      <Grid container spacing={1}>
                        <Grid item xs={6}>
                          <TextField 
                            fullWidth size="small" 
                            placeholder="ZIP" 
                            value={formData.zip} 
                            onChange={(e) => setFormData({ ...formData, zip: e.target.value })}
                            sx={{ '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                          />
                        </Grid>
                        <Grid item xs={6}>
                          <TextField 
                            fullWidth size="small" 
                            placeholder="Country" 
                            value={formData.country} 
                            onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                            sx={{ '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                          />
                        </Grid>
                      </Grid>
                    </Box>
                  </Box>
                )}
                <TextField
                  fullWidth multiline rows={4} size="small"
                  label="Internal notes..."
                  value={formData.internal_notes}
                  onChange={(e) => setFormData({ ...formData, internal_notes: e.target.value })}
                  sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                />
              </Box>
            </Grid>
            <Grid item xs={12} md={6}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <TextField
                  fullWidth size="small"
                  label="Email ?"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                />
                <TextField
                  fullWidth size="small"
                  label="Phone ?"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                />
                <TextField
                  fullWidth size="small"
                  label="Mobile ?"
                  value={formData.mobile}
                  onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                  sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                />
                <TextField
                  fullWidth size="small"
                  label="Fax No ?"
                  value={formData.fax_no}
                  onChange={(e) => setFormData({ ...formData, fax_no: e.target.value })}
                  sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                />
              </Box>
            </Grid>
          </Grid>
        </Box>
      )}
    </Box>
  );
  };

  const renderInvoicingTab = () => (
    <Box>
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <FormControl fullWidth size="small">
            <FormLabel sx={{ fontSize: '0.75rem', fontWeight: 600, mb: 0.5, color: '#2E7D32' }}>
              Account Receivable ?
            </FormLabel>
            <Select
              value={formData.property_account_receivable_id}
              onChange={(e) => setFormData({ ...formData, property_account_receivable_id: e.target.value })}
              sx={{ fontSize: '0.75rem' }}
            >
              {receivableAccounts.map(account => (
                <MenuItem key={account.id} value={account.id} sx={{ fontSize: '0.75rem' }}>{account.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} md={6}>
          <FormControl fullWidth size="small">
            <FormLabel sx={{ fontSize: '0.75rem', fontWeight: 600, mb: 0.5, color: '#2E7D32' }}>
              Account Payable ?
            </FormLabel>
            <Select
              value={formData.property_account_payable_id}
              onChange={(e) => setFormData({ ...formData, property_account_payable_id: e.target.value })}
              sx={{ fontSize: '0.75rem' }}
            >
              {payableAccounts.map(account => (
                <MenuItem key={account.id} value={account.id} sx={{ fontSize: '0.75rem' }}>{account.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
      </Grid>

      <Typography variant="h6" sx={{ fontSize: '0.875rem', fontWeight: 600, mb: 2, color: '#2E7D32', textTransform: 'uppercase' }}>
        BANK ACCOUNTS
      </Typography>
      
      <TableContainer component={Paper} sx={{ border: '1px solid #e0e0e0', mb: 2 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
              <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }}>Bank</TableCell>
              <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }}>Account Number</TableCell>
              <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }}>Send Money</TableCell>
              <TableCell sx={{ width: '50px' }}></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {bankAccounts.map((account) => (
              <TableRow key={account.id}>
                <TableCell>
                  <FormControl fullWidth size="small">
                    <Select
                      value={account.bank_id}
                      onChange={(e) => updateBankAccount(account.id, 'bank_id', e.target.value)}
                      displayEmpty
                      sx={{ fontSize: '0.75rem' }}
                    >
                      <MenuItem value="" sx={{ fontSize: '0.75rem' }}>Select Bank</MenuItem>
                      {banks.map(bank => (
                        <MenuItem key={bank.id} value={bank.id} sx={{ fontSize: '0.75rem' }}>{bank.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </TableCell>
                <TableCell>
                  <TextField
                    fullWidth size="small"
                    value={account.acc_number}
                    onChange={(e) => updateBankAccount(account.id, 'acc_number', e.target.value)}
                    placeholder="Enter account number"
                    sx={{ '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                  />
                </TableCell>
                <TableCell>
                  <Switch
                    checked={account.allow_out_payment}
                    onChange={(e) => updateBankAccount(account.id, 'allow_out_payment', e.target.checked)}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <IconButton size="small" onClick={() => removeBankAccount(account.id)} sx={{ color: '#d32f2f' }}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
        <Button startIcon={<AddIcon />} onClick={addBankAccount} sx={{ color: '#1976d2', textTransform: 'none', fontSize: '0.75rem' }}>
          Add a line
        </Button>
        <Typography sx={{ fontSize: '0.75rem', color: '#1976d2', cursor: 'pointer', textDecoration: 'underline' }}>
          View accounts detail
        </Typography>
      </Box>
    </Box>
  );

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 2, maxWidth: '1000px', mx: 'auto' }}>
      <Paper elevation={1} sx={{ p: 2, borderRadius: 1 }}>
        {/* Header with Back button */}
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            onClick={handleCancel}
            size="small"
            sx={{ fontSize: '0.8rem' }}
          >
            Back to List
          </Button>
          <Typography variant="h6" component="h1" sx={{ flexGrow: 1 }}>
            {id ? 'Edit Partner' : 'Add New Partner'}
          </Typography>
        </Box>

        <form onSubmit={handleSubmit}>
          <Grid container spacing={1.5}>
            <Grid item xs={12}>
                <FormControl component="fieldset" sx={{ width: '100%' }}>
                  <FormLabel component="legend" sx={{ fontSize: '0.7rem', fontWeight: 600, mb: 0.5, color: '#2E7D32' }}>
                    Entity Type
                  </FormLabel>
                  <RadioGroup
                    row
                    value={formData.is_company ? 'company' : 'individual'}
                    onChange={(e) => setFormData({ ...formData, is_company: e.target.value === 'company' })}
                  >
                    <FormControlLabel value="individual" control={<Radio size="small" />} label="Individual" />
                    <FormControlLabel value="company" control={<Radio size="small" />} label="Company" />
                  </RadioGroup>
                </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <TextField
                fullWidth size="small"
                label="Name"
                value={formData.name}
                onChange={handleChange('name')}
                required
                sx={{ 
                  '& .MuiInputLabel-root': { fontSize: '0.7rem', fontWeight: 600, color: '#2E7D32' }, 
                  '& .MuiInputBase-input': { fontSize: '0.75rem', py: 0.75 },
                  '& .MuiOutlinedInput-root': { py: 0.25 }
                }}
              />
                  {formData.is_company && (
                    <TextField
                      fullWidth size="small"
                      label="Company Name..."
                      value={formData.company_name}
                      onChange={handleChange('company_name')}
                      sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                    />
                  )}
                  <TextField
                    fullWidth size="small"
                    label="Job Position"
                    value={formData.job_position || ''}
                    onChange={handleChange('job_position')}
                    placeholder="e.g. Sales Director"
                    sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                  />
                  <TextField
                    fullWidth size="small"
                    label="Phone"
                    value={formData.phone}
                    onChange={handleChange('phone')}
                    sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                  />
                  <TextField
                    fullWidth size="small"
                    label="Mobile"
                    value={formData.mobile}
                    onChange={handleChange('mobile')}
                    sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                  />
                  <TextField
                    fullWidth size="small"
                label="Email"
                type="email"
                value={formData.email}
                onChange={handleChange('email')}
                    sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                  />

                  <TextField
                    fullWidth size="small"
                    label="Website"
                    value={formData.website}
                    onChange={handleChange('website')}
                    placeholder="e.g. https://www.odoo.com"
                    sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                  />
                      <TextField
                        fullWidth size="small"
                    label="Title"
                    value={formData.title || ''}
                    onChange={handleChange('title')}
                    placeholder="e.g. Mister"
                        sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                      />
                  <FormControl fullWidth size="small">
                    <FormLabel sx={{ fontSize: '0.75rem', fontWeight: 600, mb: 0.5, color: '#2E7D32' }}>
                      Status
                    </FormLabel>
                    <Select
                      value={formData.status}
                      onChange={handleChange('status')}
                      sx={{ fontSize: '0.75rem' }}
                    >
                      <MenuItem value="" sx={{ fontSize: '0.75rem' }}>Select Status</MenuItem>
                      <MenuItem value="active" sx={{ fontSize: '0.75rem' }}>Active</MenuItem>
                      <MenuItem value="inactive" sx={{ fontSize: '0.75rem' }}>Inactive</MenuItem>
                      <MenuItem value="suspended" sx={{ fontSize: '0.75rem' }}>Suspended</MenuItem>
                    </Select>
                  </FormControl>

                </Box>
            </Grid>

            <Grid item xs={12} md={6}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  <TextField
                    fullWidth size="small"
                    label="Street..."
                    value={formData.street}
                    onChange={handleChange('street')}
                    sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                  />
                  <TextField
                    fullWidth size="small"
                    label="Street 2..."
                    value={formData.street2}
                    onChange={handleChange('street2')}
                    sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                  />
                  <Grid container spacing={1}>
                    <Grid item xs={6}>
                  <TextField
                    fullWidth size="small"
                label="City"
                value={formData.city}
                onChange={handleChange('city')}
                    sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                  />
            </Grid>
                    <Grid item xs={6}>
                      <FormControl fullWidth size="small">
                        <FormLabel sx={{ fontSize: '0.75rem', fontWeight: 600, mb: 0.5, color: '#2E7D32' }}>
                          State
                        </FormLabel>
                        <Select
                          value={formData.state_id}
                          onChange={handleChange('state_id')}
                          disabled={!formData.country_id}
                          sx={{ fontSize: '0.75rem' }}
                        >
                          <MenuItem value="" sx={{ fontSize: '0.75rem' }}>Select State</MenuItem>
                          {states.map(state => (
                            <MenuItem key={state.id} value={state.id} sx={{ fontSize: '0.75rem' }}>{state.name}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
            </Grid>
                  <Grid container spacing={1}>
                    <Grid item xs={6}>
                  <TextField
                    fullWidth size="small"
                        label="ZIP"
                value={formData.zip}
                onChange={handleChange('zip')}
                    sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                  />
            </Grid>
                    <Grid item xs={6}>
                      <FormControl fullWidth size="small">
                        <FormLabel sx={{ fontSize: '0.75rem', fontWeight: 600, mb: 0.5, color: '#2E7D32' }}>
                          Country
                        </FormLabel>
                        <Select
                          value={formData.country_id}
                          onChange={handleChange('country_id')}
                          sx={{ fontSize: '0.75rem' }}
                        >
                          <MenuItem value="" sx={{ fontSize: '0.75rem' }}>Select Country</MenuItem>
                          {countries.map(country => (
                            <MenuItem key={country.id} value={country.id} sx={{ fontSize: '0.75rem' }}>{country.name}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
            </Grid>
                  <FormControl fullWidth size="small">
                    <FormLabel sx={{ fontSize: '0.75rem', fontWeight: 600, mb: 0.5, color: '#2E7D32' }}>
                      Trade License No
                    </FormLabel>
                  <TextField
                    fullWidth size="small"
                      value={formData.trade_license_no}
                      onChange={handleChange('trade_license_no')}
                    sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                  />
                  </FormControl>
                  <FormControl fullWidth size="small">
                    <FormLabel sx={{ fontSize: '0.75rem', fontWeight: 600, mb: 0.5, color: '#2E7D32' }}>
                      Tax Identification No
                    </FormLabel>
                  <TextField
                    fullWidth size="small"
                      value={formData.tax_identification_no}
                      onChange={handleChange('tax_identification_no')}
                    sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                  />
                  </FormControl>
                  <FormControl fullWidth size="small">
                    <FormLabel sx={{ fontSize: '0.75rem', fontWeight: 600, mb: 0.5, color: '#2E7D32' }}>
                      WHT Number
                    </FormLabel>
                  <TextField
                    fullWidth size="small"
                      value={formData.wht_number}
                      onChange={handleChange('wht_number')}
                    sx={{ '& .MuiInputLabel-root': { fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32' }, '& .MuiInputBase-input': { fontSize: '0.75rem' } }}
                  />
                  </FormControl>

                  <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#2E7D32', mb: 1 }}>
                    Partner Types
                  </Typography>

                </Box>
            </Grid>
            </Grid>

            <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 1.5, mt: 2 }}>
              <Tabs 
                value={activeTab} 
                onChange={handleTabChange}
                sx={{
                  '& .MuiTab-root': {
                    fontSize: '0.8rem',
                    fontWeight: 500,
                    textTransform: 'none',
                    minHeight: '36px',
                    borderTop: '2px solid transparent',
                    '&.Mui-selected': {
                      borderTop: '2px solid #1976d2',
                      backgroundColor: '#f5f5f5'
                    }
                  }
                }}
              >
                <Tab icon={<ContactIcon fontSize="small" />} iconPosition="start" label="Contacts & Addresses" />
                <Tab icon={<InvoicingIcon fontSize="small" />} iconPosition="start" label="Invoicing" />
              </Tabs>

              <Box sx={{ p: 1.5, backgroundColor: '#f1f8e9', minHeight: '150px' }}>
                {activeTab === 0 && renderContactsTab()}
                {activeTab === 1 && renderInvoicingTab()}
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'flex-end', pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
                <Button
                  variant="outlined"
                  onClick={handleCancel}
                  startIcon={<ArrowBackIcon />}
                  size="small"
                  sx={{ fontSize: '0.8rem' }}
                >
                  Back to List
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={saving ? <CircularProgress size={14} /> : <SaveIcon />}
                  disabled={saving}
                  size="small"
                  sx={{ fontSize: '0.8rem' }}
                >
                  {saving ? 'Saving...' : (id ? 'Update Partner' : 'Create Partner')}
                </Button>
            </Box>
        </form>
      </Paper>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
      >
        <Alert onClose={handleSnackbarClose} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default PartnerForm; 