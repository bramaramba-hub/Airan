import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Typography,
  OutlinedInput,
  FormControl,
  FormControlLabel,
  Checkbox,
  Button,
  InputAdornment,
  Card,
  Divider,
  MenuItem,
  Select,
  FormHelperText
} from '@mui/material';
import BusinessIcon from '@mui/icons-material/Business';
import TagIcon from '@mui/icons-material/Tag';
import NumbersIcon from '@mui/icons-material/Numbers';
import HistoryEduIcon from '@mui/icons-material/HistoryEdu';
import CheckBoxIcon from '@mui/icons-material/CheckBox';
import GroupIcon from '@mui/icons-material/Group';
import ApartmentIcon from '@mui/icons-material/Apartment';
import LocationCityIcon from '@mui/icons-material/LocationCity';
import PublicIcon from '@mui/icons-material/Public';
import StarIcon from '@mui/icons-material/Star';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';

const workUnitTypes = [
  'Head Office',
  'Branch',
  'Regional Office',
  'Warehouse',
];

const branchGrades = [
  'A', 'B', 'C', 'D'
];

const darkGreen = '#1B5E20';

const customStyles = {
  formGroup: {
    backgroundColor: '#FFFFFF',
    padding: '16px 20px',
    marginBottom: '16px',
    borderRadius: '4px',
    border: '1px solid #dee2e6',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
  },
  groupTitle: {
    color: darkGreen,
    fontWeight: 500,
    fontSize: '0.9rem',
    marginBottom: '12px',
    paddingBottom: '8px',
    borderBottom: '1px solid #dee2e6',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  textField: {
    marginBottom: '8px',
    '& .MuiOutlinedInput-root': {
      height: '32px',
      fontSize: '0.85rem',
      padding: '0 8px',
    },
    '& .MuiInputBase-input': {
      color: '#000',
      fontWeight: 500,
    },
    '& .MuiSelect-select': {
      height: '32px !important',
      paddingTop: '2px',
      paddingBottom: '2px',
      minHeight: 'unset !important',
      paddingLeft: '8px',
      paddingRight: '24px !important',
      color: '#000',
      fontWeight: 500,
    },
    '& .MuiOutlinedInput-input': {
      padding: '0',
      height: '32px',
      fontSize: '0.85rem',
      color: '#000',
      fontWeight: 500,
    },
    '& .Mui-disabled': {
      color: '#000 !important',
      WebkitTextFillColor: '#000 !important',
      opacity: 1,
    },
  },
  fieldLabel: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '2px',
    color: darkGreen,
    fontSize: '0.85rem',
    fontWeight: 500,
    '& .MuiSvgIcon-root': {
      fontSize: '1rem',
      marginRight: '4px',
      color: darkGreen,
    },
  },
  button: {
    primary: {
      bgcolor: darkGreen,
      color: '#fff',
      textTransform: 'none',
      '&:hover': {
        bgcolor: '#00401F',
      },
    },
    cancel: {
      color: '#9c27b0',
      borderColor: '#9c27b0',
      textTransform: 'none',
      '&:hover': {
        bgcolor: '#f3e5f5',
        borderColor: '#7b1fa2',
      },
    },
  },
};

const OperatingUnitForm = ({ mode = 'create', initialData, onSubmit, onCancel }) => {
  const [form, setForm] = useState(() => {
    const defaultForm = {
      sol_id: '',
      name: '',
      code: '',
      work_unit_type: '',
      parent_unit: '',
      hardship_allowance: '',
      active: true,
      partner_id: '',
      tenant_id: '',
      branch_grade: '',
      district: '',
      region: '',
      report_header: {},
      report_footer: {},
      operating_unit_details: {}
    };
    
    return initialData ? { ...defaultForm, ...initialData } : defaultForm;
  });

  const [errors, setErrors] = useState({});
  const [tenants, setTenants] = useState([]);
  const [partners, setPartners] = useState([]);
  const [parentUnits, setParentUnits] = useState([]);

  useEffect(() => {
    // Fetch tenants
    const fetchTenants = async () => {
      try {
        const response = await fetch('/api/tenants');
        if (response.ok) {
          const data = await response.json();
          setTenants(data);
        }
      } catch (error) {
        console.error('Error fetching tenants:', error);
      }
    };

    // Fetch partners
    const fetchPartners = async () => {
      try {
        const response = await fetch('/api/partners');
        if (response.ok) {
          const data = await response.json();
          setPartners(data);
        }
      } catch (error) {
        console.error('Error fetching partners:', error);
      }
    };

    // Fetch parent units
    const fetchParentUnits = async () => {
      try {
        const response = await fetch('/api/crm/operating-units');
        if (response.ok) {
          const data = await response.json();
          setParentUnits(data);
        }
      } catch (error) {
        console.error('Error fetching parent units:', error);
      }
    };

    fetchTenants();
    fetchPartners();
    fetchParentUnits();
  }, []);

  const validateForm = () => {
    const newErrors = {};
    
    // Required fields
    if (!form.name) newErrors.name = 'Name is required';
    if (!form.code) newErrors.code = 'Code is required';
    if (!form.tenant_id) newErrors.tenant_id = 'Tenant is required';
    if (!form.work_unit_type) newErrors.work_unit_type = 'Work unit type is required';

    // Field validations
    if (form.sol_id && !/^[A-Za-z0-9-]+$/.test(form.sol_id)) {
      newErrors.sol_id = 'Sol ID should only contain letters, numbers, and hyphens';
    }

    if (form.hardship_allowance && isNaN(form.hardship_allowance)) {
      newErrors.hardship_allowance = 'Hardship allowance must be a number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    // Clear error when field is modified
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      onSubmit(form);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ p: 2 }}>
      {/* Main Fields Group */}
      <Box sx={customStyles.formGroup}>
        <Grid container spacing={2}>
          {/* Tenant Field */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth sx={customStyles.textField} error={!!errors.tenant_id}>
              <Typography component="div" sx={customStyles.fieldLabel}>
                <AccountBalanceIcon /> Tenant
              </Typography>
              <Select
                name="tenant_id"
                value={form.tenant_id}
                onChange={handleChange}
                disabled={mode === 'view'}
                displayEmpty
              >
                <MenuItem value="">
                  <em>Select Tenant</em>
                </MenuItem>
                {tenants.map(tenant => (
                  <MenuItem key={tenant.id} value={tenant.id}>
                    {tenant.name}
                  </MenuItem>
                ))}
              </Select>
              {errors.tenant_id && (
                <FormHelperText>{errors.tenant_id}</FormHelperText>
              )}
            </FormControl>
          </Grid>

          {/* Name Field */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth sx={customStyles.textField} error={!!errors.name}>
              <Typography component="div" sx={customStyles.fieldLabel}>
                <BusinessIcon /> Name
              </Typography>
              <OutlinedInput
                name="name"
                value={form.name}
                onChange={handleChange}
                disabled={mode === 'view'}
                placeholder="Enter name"
              />
              {errors.name && (
                <FormHelperText>{errors.name}</FormHelperText>
              )}
            </FormControl>
          </Grid>

          {/* Code Field */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth sx={customStyles.textField} error={!!errors.code}>
              <Typography component="div" sx={customStyles.fieldLabel}>
                <TagIcon /> Code
              </Typography>
              <OutlinedInput
                name="code"
                value={form.code}
                onChange={handleChange}
                disabled={mode === 'view'}
                placeholder="Enter code"
              />
              {errors.code && (
                <FormHelperText>{errors.code}</FormHelperText>
              )}
            </FormControl>
          </Grid>

          {/* Sol ID Field */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth sx={customStyles.textField} error={!!errors.sol_id}>
              <Typography component="div" sx={customStyles.fieldLabel}>
                <NumbersIcon /> Sol ID
              </Typography>
              <OutlinedInput
                name="sol_id"
                value={form.sol_id}
                onChange={handleChange}
                disabled={mode === 'view'}
                placeholder="Enter Sol ID"
              />
              {errors.sol_id && (
                <FormHelperText>{errors.sol_id}</FormHelperText>
              )}
            </FormControl>
          </Grid>

          {/* Work Unit Type Field */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth sx={customStyles.textField} error={!!errors.work_unit_type}>
              <Typography component="div" sx={customStyles.fieldLabel}>
                <ApartmentIcon /> Work Unit Type
              </Typography>
              <Select
                name="work_unit_type"
                value={form.work_unit_type}
                onChange={handleChange}
                disabled={mode === 'view'}
                displayEmpty
              >
                <MenuItem value="">
                  <em>Select work unit type</em>
                </MenuItem>
                {workUnitTypes.map(type => (
                  <MenuItem key={type} value={type}>
                    {type}
                  </MenuItem>
                ))}
              </Select>
              {errors.work_unit_type && (
                <FormHelperText>{errors.work_unit_type}</FormHelperText>
              )}
            </FormControl>
          </Grid>

          {/* Parent Unit Field */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth sx={customStyles.textField}>
              <Typography component="div" sx={customStyles.fieldLabel}>
                <GroupIcon /> Parent Unit
              </Typography>
              <Select
                name="parent_unit"
                value={form.parent_unit}
                onChange={handleChange}
                disabled={mode === 'view'}
                displayEmpty
              >
                <MenuItem value="">
                  <em>Select parent unit</em>
                </MenuItem>
                {parentUnits.map(unit => (
                  <MenuItem key={unit.id} value={unit.id}>
                    {unit.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Partner Field */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth sx={customStyles.textField}>
              <Typography component="div" sx={customStyles.fieldLabel}>
                <BusinessIcon /> Partner
              </Typography>
              <Select
                name="partner_id"
                value={form.partner_id}
                onChange={handleChange}
                disabled={mode === 'view'}
                displayEmpty
              >
                <MenuItem value="">
                  <em>Select partner</em>
                </MenuItem>
                {partners.map(partner => (
                  <MenuItem key={partner.id} value={partner.id}>
                    {partner.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Branch Grade Field */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth sx={customStyles.textField}>
              <Typography component="div" sx={customStyles.fieldLabel}>
                <StarIcon /> Branch Grade
              </Typography>
              <Select
                name="branch_grade"
                value={form.branch_grade}
                onChange={handleChange}
                disabled={mode === 'view'}
                displayEmpty
              >
                <MenuItem value="">
                  <em>Select grade</em>
                </MenuItem>
                {branchGrades.map(grade => (
                  <MenuItem key={grade} value={grade}>
                    {grade}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Hardship Allowance Field */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth sx={customStyles.textField} error={!!errors.hardship_allowance}>
              <Typography component="div" sx={customStyles.fieldLabel}>
                <HistoryEduIcon /> Hardship Allowance
              </Typography>
              <OutlinedInput
                name="hardship_allowance"
                value={form.hardship_allowance}
                onChange={handleChange}
                disabled={mode === 'view'}
                placeholder="Enter hardship allowance"
                type="number"
                inputProps={{ step: "0.01" }}
              />
              {errors.hardship_allowance && (
                <FormHelperText>{errors.hardship_allowance}</FormHelperText>
              )}
            </FormControl>
          </Grid>

          {/* District Field */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth sx={customStyles.textField}>
              <Typography component="div" sx={customStyles.fieldLabel}>
                <LocationCityIcon /> District
              </Typography>
              <OutlinedInput
                name="district"
                value={form.district}
                onChange={handleChange}
                disabled={mode === 'view'}
                placeholder="Enter district"
              />
            </FormControl>
          </Grid>

          {/* Region Field */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth sx={customStyles.textField}>
              <Typography component="div" sx={customStyles.fieldLabel}>
                <PublicIcon /> Region
              </Typography>
              <OutlinedInput
                name="region"
                value={form.region}
                onChange={handleChange}
                disabled={mode === 'view'}
                placeholder="Enter region"
              />
            </FormControl>
          </Grid>

          {/* Active Status Field */}
          <Grid item xs={12}>
            <FormControlLabel
              control={
                <Checkbox
                  name="active"
                  checked={form.active}
                  onChange={handleChange}
                  disabled={mode === 'view'}
                />
              }
              label="Active"
            />
          </Grid>
        </Grid>
      </Box>

      {/* Form Actions */}
      {mode !== 'view' && (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 2 }}>
          <Button
            variant="outlined"
            onClick={onCancel}
            sx={customStyles.button.cancel}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            sx={customStyles.button.primary}
          >
            {mode === 'create' ? 'Create' : 'Update'}
          </Button>
        </Box>
      )}
    </Box>
  );
};

export default OperatingUnitForm; 