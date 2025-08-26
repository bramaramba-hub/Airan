import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/services/api';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Button,
  TextField,
  Box,
  Typography,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Snackbar
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
  Business as BusinessIcon,
  Person as PersonIcon
} from '@mui/icons-material';

const PartnerList = () => {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const navigate = useNavigate();

  useEffect(() => {
    fetchPartners();
  }, []);

  const fetchPartners = async () => {
    try {
      setLoading(true);
      console.log('📡 Fetching partners from API...');
      
      // First, try the test endpoint to see all partners
      try {
        const testResponse = await api.get('/crm/partners/test/all');
        console.log('🧪 Test endpoint - All partners:', testResponse.data);
        console.log('🧪 Test endpoint - Number of partners:', testResponse.data.length);
      } catch (testError) {
        console.log('🧪 Test endpoint failed:', testError);
      }
      
      // Then try the main endpoint
      const response = await api.get('/crm/partners');
      console.log('📡 API response status:', response.status);
      
      const data = response.data;
      console.log('📋 Partners data received:', data);
      console.log('📊 Number of partners:', data.length);
      
      // Debug each partner's data structure
      data.forEach((partner, index) => {
        console.log(`🔍 Partner ${index + 1}:`, {
          id: partner.id,
          name: partner.name,
          email: partner.email,
          phone: partner.phone,
          company_name: partner.company_name,
          city: partner.city,
          is_company: partner.is_company,
          active: partner.active,
          display_name: partner.display_name,
          tenant_id: partner.tenant_id,
          type: partner.is_company ? 'Company' : 'Individual'
        });
      });
      
      setPartners(data);
    } catch (error) {
      console.error('💥 Error fetching partners:', error);
      setSnackbar({ open: true, message: 'Error fetching partners', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/crm/partners/${selectedPartner.id}`);
        setSnackbar({ open: true, message: 'Partner deleted successfully', severity: 'success' });
        fetchPartners();
    } catch (error) {
      console.error('Error deleting partner:', error);
      setSnackbar({ open: true, message: 'Error deleting partner', severity: 'error' });
    } finally {
      setDeleteDialogOpen(false);
      setSelectedPartner(null);
    }
  };

  const filteredPartners = partners.filter(partner =>
    (partner.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (partner.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (partner.company_name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleEdit = (partner) => {
    try {
      console.log('🖱️ Edit button clicked for partner:', partner);
      console.log('📍 Navigating to:', `/crm/partners/edit/${partner.id}`);
      
      if (!partner || !partner.id) {
        console.error('❌ Invalid partner data:', partner);
        setSnackbar({ open: true, message: 'Invalid partner data', severity: 'error' });
        return;
      }
      
      const editUrl = `/crm/partners/edit/${partner.id}`;
      console.log('🚀 About to navigate to:', editUrl);
      
      navigate(editUrl);
      
      console.log('✅ Navigation called successfully');
    } catch (error) {
      console.error('💥 Error in handleEdit:', error);
      setSnackbar({ open: true, message: 'Error navigating to edit form', severity: 'error' });
    }
  };

  const handleAdd = () => {
    navigate('/crm/partners/add');
  };

  const handleSnackbarClose = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <Typography>Loading partners...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1">
          Partners
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAdd}
          sx={{ backgroundColor: '#1976d2' }}
        >
          Add Partner
        </Button>
      </Box>

      <Box display="flex" gap={2} mb={3}>
        <TextField
          placeholder="Search partners..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
          }}
          sx={{ minWidth: 300 }}
        />
        <Button
          variant="outlined"
          onClick={async () => {
            console.log('🔍 Debug: Testing all endpoints...');
            try {
              const testResponse = await api.get('/crm/partners/test/all');
              console.log('🧪 All partners (no filtering):', testResponse.data);
            } catch (error) {
              console.log('🧪 Test endpoint error:', error);
            }
            try {
              const manualResponse = await api.get('/crm/partners/manual');
              console.log('🔧 Manual endpoint:', manualResponse.data);
            } catch (error) {
              console.log('🔧 Manual endpoint error:', error);
            }
          }}
        >
          Debug
        </Button>
      </Box>

      <Box sx={{ mb: 2, p: 1, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
        <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <EditIcon sx={{ fontSize: '16px' }} />
          Click on any row to edit the partner
        </Typography>
      </Box>

      <TableContainer component={Paper} elevation={2}>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
              <TableCell>Name</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Phone</TableCell>
              <TableCell>Company</TableCell>
              <TableCell>City</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredPartners.map((partner) => {
              console.log('🎨 Rendering partner row:', partner);
              console.log('📋 Partner display data:', {
                name: partner.name || 'N/A',
                email: partner.email || 'N/A',
                phone: partner.phone || 'N/A',
                company_name: partner.company_name || 'N/A',
                city: partner.city || 'N/A',
                is_company: partner.is_company,
                active: partner.active
              });
              
              return (
                <TableRow 
                  key={partner.id} 
                  hover
                  onClick={() => {
                    console.log('🖱️ Row clicked for partner:', partner);
                    handleEdit(partner);
                  }}
                  sx={{ 
                    cursor: 'pointer',
                    '&:hover': {
                      backgroundColor: '#f0f8ff',
                      transform: 'scale(1.01)',
                      transition: 'all 0.2s ease-in-out'
                    },
                    '&:active': {
                      backgroundColor: '#e3f2fd',
                      transform: 'scale(0.99)'
                    }
                  }}
                >
                  <TableCell>
                    <Box display="flex" alignItems="center" gap={1}>
                      {partner.is_company ? <BusinessIcon color="primary" /> : <PersonIcon color="primary" />}
                      <Typography variant="body2" fontWeight="medium">
                        {partner.name || 'N/A'}
                      </Typography>
                      <EditIcon sx={{ fontSize: '16px', color: 'text.secondary', opacity: 0.6 }} />
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={partner.is_company ? 'Company' : 'Individual'}
                      size="small"
                      color={partner.is_company ? 'primary' : 'secondary'}
                    />
                  </TableCell>
                  <TableCell>{partner.email || 'N/A'}</TableCell>
                  <TableCell>{partner.phone || 'N/A'}</TableCell>
                  <TableCell>{partner.company_name || 'N/A'}</TableCell>
                  <TableCell>{partner.city || 'N/A'}</TableCell>
                  <TableCell>
                    <Chip
                      label={partner.active ? 'Active' : 'Inactive'}
                      size="small"
                      color={partner.active ? 'success' : 'default'}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {filteredPartners.length === 0 && (
        <Box textAlign="center" py={4}>
          <Typography variant="h6" color="text.secondary">
            No partners found
          </Typography>
        </Box>
      )}

      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete "{selectedPartner?.name}"? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={handleSnackbarClose} severity={snackbar.severity}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default PartnerList; 