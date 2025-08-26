import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  Typography,
  IconButton,
  Tooltip,
  Grid,
  Stack,
  Avatar,
  Button,
  Dialog,
  TextField,
  MenuItem,
  InputAdornment,
  Popover,
  Checkbox,
  FormControlLabel,
  Divider,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import BusinessIcon from '@mui/icons-material/Business';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import GroupIcon from '@mui/icons-material/Group';
import VisibilityIcon from '@mui/icons-material/Visibility';
import OperatingUnitForm from './OperatingUnitForm';

// Updated to start with an empty array
const initialUnits = [];

const workUnitTypes = ['Branch', 'Head Office', 'Regional Office', 'Warehouse'];

const groupByOptions = [
  { value: 'none', label: 'None' },
  { value: 'parent_unit', label: 'Parent' },
  { value: 'district', label: 'District' },
  { value: 'region', label: 'Region' },
];

const OperatingUnitList = () => {
  const [units, setUnits] = useState(initialUnits);
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('create'); // 'create', 'edit', or 'view'
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [selectedUnits, setSelectedUnits] = useState([]);

  // Filter, group, search states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState({}); // { Branch: true, ... }
  const [groupBy, setGroupBy] = useState('none');
  // Popover states
  const [filterAnchorEl, setFilterAnchorEl] = useState(null);
  const [groupAnchorEl, setGroupAnchorEl] = useState(null);

  const handleAdd = () => {
    setFormMode('create');
    setSelectedRecord(null);
    setFormOpen(true);
  };

  const handleEdit = (unit) => {
    setFormMode('edit');
    setSelectedRecord(unit);
    setFormOpen(true);
  };

  const handleView = (unit) => {
    setFormMode('view');
    setSelectedRecord(unit);
    setFormOpen(true);
  };

  const handleDelete = (unit) => {
    if (window.confirm('Are you sure you want to delete this operating unit?')) {
      setUnits(units.filter(u => u.id !== unit.id));
    }
  };

  const handleBulkDelete = () => {
    if (selectedUnits.length === 0) return;
    if (window.confirm(`Are you sure you want to delete ${selectedUnits.length} operating units?`)) {
      setUnits(units.filter(u => !selectedUnits.includes(u.id)));
      setSelectedUnits([]);
    }
  };

  const handleSelectAll = (groupUnits) => {
    const groupUnitIds = groupUnits.map(u => u.id);
    if (groupUnitIds.every(id => selectedUnits.includes(id))) {
      setSelectedUnits(selectedUnits.filter(id => !groupUnitIds.includes(id)));
    } else {
      setSelectedUnits([...new Set([...selectedUnits, ...groupUnitIds])]);
    }
  };

  const handleSelectUnit = (unitId) => {
    if (selectedUnits.includes(unitId)) {
      setSelectedUnits(selectedUnits.filter(id => id !== unitId));
    } else {
      setSelectedUnits([...selectedUnits, unitId]);
    }
  };

  const handleFormSubmit = async (formData) => {
    try {
      if (formMode === 'edit') {
        // Update existing unit
        const response = await fetch(`/api/crm/operating-units/${selectedRecord.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
        if (!response.ok) throw new Error('Failed to update');
        const updatedUnit = await response.json();
        setUnits(units.map(u => u.id === selectedRecord.id ? updatedUnit : u));
      } else {
        // Create new unit
        const response = await fetch('/api/crm/operating-units', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
        if (!response.ok) throw new Error('Failed to create');
        const newUnit = await response.json();
        setUnits([...units, newUnit]);
      }
      setFormOpen(false);
    } catch (error) {
      console.error('Error saving operating unit:', error);
      // Handle error (show error message to user)
    }
  };

  const getColor = (type) => {
    switch (type) {
      case 'Head Office': return '#1976d2';
      case 'Branch': return '#388e3c';
      case 'Regional Office': return '#0288d1';
      case 'Warehouse': return '#f57c00';
      default: return '#bdbdbd';
    }
  };

  // --- Filtering, searching, grouping logic ---
  let filteredUnits = [...units];
  if (searchQuery) {
    filteredUnits = filteredUnits.filter(u =>
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.code.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }
  // Filter by type (multi-select)
  const activeTypes = Object.entries(filterType).filter(([_, v]) => v).map(([k]) => k);
  if (activeTypes.length > 0) {
    filteredUnits = filteredUnits.filter(u => activeTypes.includes(u.work_unit_type));
  }
  let groupedUnits = { all: filteredUnits };
  if (groupBy !== 'none') {
    groupedUnits = {};
    filteredUnits.forEach(u => {
      let key = u[groupBy];
      if (groupBy === 'active') key = u.active ? 'Active' : 'Inactive';
      if (!key) key = 'Other';
      if (!groupedUnits[key]) groupedUnits[key] = [];
      groupedUnits[key].push(u);
    });
  }

  return (
    <Box sx={{ p: 2 }}>
      {/* Controls Row: Search left, icons right */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {/* Search bar left */}
        <TextField
          size="small"
          placeholder="Search..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          sx={{
            width: 140,
            background: '#fff',
            borderRadius: 2,
            '& .MuiOutlinedInput-root': {
              borderRadius: 2,
              height: 32,
              fontSize: '0.92rem',
              p: 0.5,
              border: '1.5px solid #388e3c',
              boxShadow: 'none',
              background: '#fff',
              '&:hover': {
                borderColor: '#1976d2',
              },
              '&.Mui-focused': {
                borderColor: '#1B5E20',
                boxShadow: '0 0 0 2px #c8e6c9',
              },
            },
            '& .MuiOutlinedInput-notchedOutline': {
              border: 'none',
            },
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 18, color: '#1B5E20' }} />
              </InputAdornment>
            )
          }}
        />
        {/* Icon controls right */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Tooltip title="Filter by Type">
            <IconButton size="small" onClick={e => setFilterAnchorEl(e.currentTarget)} sx={{ color: 'primary.main' }}>
              <FilterListIcon sx={{ fontSize: 22 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Group by">
            <IconButton size="small" onClick={e => setGroupAnchorEl(e.currentTarget)} sx={{ color: 'secondary.main' }}>
              <GroupIcon sx={{ fontSize: 22 }} />
            </IconButton>
          </Tooltip>
          {selectedUnits.length > 0 && (
            <Tooltip title={`Delete ${selectedUnits.length} selected`}>
              <IconButton
                onClick={handleBulkDelete}
                size="small"
                sx={{ color: '#d32f2f', bgcolor: '#ffebee', borderRadius: 2, '&:hover': { bgcolor: '#ffcdd2' } }}
              >
                <DeleteIcon sx={{ fontSize: 22 }} />
              </IconButton>
            </Tooltip>
          )}
          <Tooltip title="Add Operating Unit">
            <IconButton
              onClick={handleAdd}
              size="small"
              sx={{ color: 'primary.main', bgcolor: 'primary.lighter', borderRadius: 2, '&:hover': { bgcolor: 'primary.light' } }}
            >
              <AddIcon sx={{ fontSize: 24 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Filter Popover */}
      <Popover
        open={Boolean(filterAnchorEl)}
        anchorEl={filterAnchorEl}
        onClose={() => setFilterAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        PaperProps={{ sx: { p: 2, width: 180 } }}
      >
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Filter by Type</Typography>
        {workUnitTypes.map(type => (
          <FormControlLabel
            key={type}
            control={
              <Checkbox
                size="small"
                checked={!!filterType[type]}
                onChange={e => setFilterType(prev => ({ ...prev, [type]: e.target.checked }))}
              />
            }
            label={type}
          />
        ))}
      </Popover>

      {/* Group Popover */}
      <Popover
        open={Boolean(groupAnchorEl)}
        anchorEl={groupAnchorEl}
        onClose={() => setGroupAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        PaperProps={{ sx: { p: 2, width: 180 } }}
      >
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Group by</Typography>
        {groupByOptions.map(option => (
          <MenuItem
            key={option.value}
            onClick={() => {
              setGroupBy(option.value);
              setGroupAnchorEl(null);
            }}
            selected={groupBy === option.value}
          >
            {option.label}
          </MenuItem>
        ))}
      </Popover>

      {/* List View */}
      <Box sx={{ mt: 2 }}>
        {Object.entries(groupedUnits).map(([group, groupUnits]) => (
          <Box key={group} sx={{ mb: 3 }}>
            {groupBy !== 'none' && (
              <Typography variant="subtitle1" sx={{ mb: 1, color: 'text.secondary' }}>
                {group} ({groupUnits.length})
              </Typography>
            )}
            <Grid container spacing={2}>
              {groupUnits.map(unit => (
                <Grid item xs={12} sm={6} md={4} key={unit.id}>
                  <Card sx={{ p: 2, position: 'relative' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                      <Avatar
                        sx={{
                          bgcolor: getColor(unit.work_unit_type),
                          width: 32,
                          height: 32,
                          mr: 1
                        }}
                      >
                        <BusinessIcon />
                      </Avatar>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle1" noWrap>
                          {unit.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {unit.code}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        <IconButton size="small" onClick={() => handleView(unit)}>
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" onClick={() => handleEdit(unit)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" onClick={() => handleDelete(unit)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    </Box>
                    <Stack spacing={1}>
                      <Typography variant="body2" color="text.secondary">
                        Type: {unit.work_unit_type}
                      </Typography>
                      {unit.district && (
                        <Typography variant="body2" color="text.secondary">
                          District: {unit.district}
                        </Typography>
                      )}
                      {unit.region && (
                        <Typography variant="body2" color="text.secondary">
                          Region: {unit.region}
                        </Typography>
                      )}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" color="text.secondary">
                          Status:
                        </Typography>
                        {unit.active ? (
                          <CheckCircleIcon sx={{ color: 'success.main', fontSize: 16 }} />
                        ) : (
                          <CancelIcon sx={{ color: 'error.main', fontSize: 16 }} />
                        )}
                      </Box>
                    </Stack>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        ))}
      </Box>

      {/* Form Dialog */}
      <Dialog 
        open={formOpen} 
        onClose={() => setFormOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {formMode === 'create' ? 'Create Operating Unit' : 
           formMode === 'edit' ? 'Edit Operating Unit' : 
           'View Operating Unit'}
        </DialogTitle>
        <DialogContent>
          <OperatingUnitForm
            mode={formMode}
            initialData={selectedRecord}
            onSubmit={handleFormSubmit}
            onCancel={() => setFormOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </Box>
  );
};

export default OperatingUnitList; 