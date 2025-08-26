import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Switch,
  Typography,
  Box,
  Divider,
  Alert,
  CircularProgress
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import BusinessIcon from '@mui/icons-material/Business';
import { dynamicApi } from '@/services/dynamicApi';

const BranchForm = ({ mode = 'create', record = null, onSubmit, onCancel, apiEndpoint }) => {
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    parent_unit: '',
    sol_id: '',
    region: '',
    branch_grade: '',
    active: true,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [parentUnits, setParentUnits] = useState([]);

  // Load operating units for the parent_unit dropdown
  useEffect(() => {
    const loadParentUnits = async () => {
      if (!apiEndpoint) return;
      try {
        const parentUnitsEndpoint = apiEndpoint.replace('/branches', '/operating-units');
        const response = await dynamicApi.getAll(parentUnitsEndpoint, { limit: 1000 });
        setParentUnits(response.data.items);
      } catch (err) {
        console.error('Error loading parent units:', err);
        // Non-critical error, the form can still be used.
      }
    };
    
    loadParentUnits();
  }, [apiEndpoint]);

  // Set form data when in edit/view mode
  useEffect(() => {
    if (record) {
      setFormData({
        name: record.name || '',
        code: record.code || '',
        parent_unit: record.parent_unit || '',
        sol_id: record.sol_id || '',
        region: record.region || '',
        branch_grade: record.branch_grade || '',
        active: record.active !== undefined ? record.active : true,
      });
    } else {
      // Reset for create mode
      setFormData({
        name: '',
        code: '',
        parent_unit: '',
        sol_id: '',
        region: '',
        branch_grade: '',
        active: true,
      });
    }
  }, [record]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (!formData.name || !formData.code) {
        throw new Error('Branch Name and Branch Code are required.');
      }
      
      const submissionData = {
        ...formData,
        work_unit_type: 'Branch' // Hardcode the type
      };
      
      await onSubmit(submissionData);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const branchGrades = ['A', 'B', 'C', 'D', 'E'];
  const regions = ['North', 'South', 'East', 'West', 'Central'];

  return (
    <Dialog 
      open={true} 
      onClose={onCancel}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
        }
      }}
    >
      <DialogTitle sx={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: 1,
        borderBottom: '1px solid #e0e0e0',
        backgroundColor: '#f8f9fa'
      }}>
        <BusinessIcon color="primary" />
        <Typography variant="h6" component="div">
          {mode === 'create' ? 'Create New Branch' : mode === 'edit' ? 'Edit Branch' : 'View Branch'}
        </Typography>
      </DialogTitle>

      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ pt: 3 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Typography variant="h6" sx={{ mb: 2, color: 'primary.main' }}>
                Basic Information
              </Typography>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Branch Name *"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                required
                disabled={mode === 'view'}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Branch Code *"
                value={formData.code}
                onChange={(e) => handleInputChange('code', e.target.value)}
                required
                disabled={mode === 'view'}
              />
            </Grid>
            
            <Grid item xs={12} md={6}>
              <TextField
                select
                fullWidth
                label="Parent Unit"
                value={formData.parent_unit}
                onChange={(e) => handleInputChange('parent_unit', e.target.value)}
                disabled={mode === 'view'}
              >
                <MenuItem value=""><em>None</em></MenuItem>
                {parentUnits.map((unit) => (
                  <MenuItem key={unit.id} value={unit.id}>
                    {unit.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="SOL ID"
                value={formData.sol_id}
                onChange={(e) => handleInputChange('sol_id', e.target.value)}
                disabled={mode === 'view'}
              />
            </Grid>

            <Grid item xs={12}>
              <Divider sx={{ my: 2 }} />
              <Typography variant="h6" sx={{ mb: 2, color: 'primary.main' }}>
                Details
              </Typography>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                select
                fullWidth
                label="Region"
                value={formData.region}
                onChange={(e) => handleInputChange('region', e.target.value)}
                disabled={mode === 'view'}
              >
                <MenuItem value=""><em>None</em></MenuItem>
                {regions.map((region) => (
                  <MenuItem key={region} value={region}>{region}</MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                select
                fullWidth
                label="Branch Grade"
                value={formData.branch_grade}
                onChange={(e) => handleInputChange('branch_grade', e.target.value)}
                disabled={mode === 'view'}
              >
                <MenuItem value=""><em>None</em></MenuItem>
                {branchGrades.map((grade) => (
                  <MenuItem key={grade} value={grade}>{`Grade ${grade}`}</MenuItem>
                ))}
              </TextField>
            </Grid>
            
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.active}
                    onChange={(e) => handleInputChange('active', e.target.checked)}
                    disabled={mode === 'view'}
                  />
                }
                label="Active"
              />
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ p: '16px 24px', borderTop: '1px solid #e0e0e0', backgroundColor: '#f8f9fa' }}>
          <Button onClick={onCancel} startIcon={<CancelIcon />}>
            Cancel
          </Button>
          {mode !== 'view' && (
            <Button 
              type="submit" 
              variant="contained" 
              startIcon={loading ? <CircularProgress size={20} /> : <SaveIcon />}
              disabled={loading}
            >
              {mode === 'create' ? 'Create Branch' : 'Save Changes'}
            </Button>
          )}
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default BranchForm; 