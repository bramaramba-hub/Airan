import React, { useState, useEffect, useMemo } from 'react';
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
  DialogActions,
  Chip,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper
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
import BranchForm from './BranchForm';
import { dynamicGet, dynamicCreate, dynamicUpdate, dynamicDelete, dynamicApi } from '@/services/dynamicApi';

const BranchList = ({ menuItem, onEdit, onView }) => {
  const [branchesData, setBranchesData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('create');
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [selectedBranches, setSelectedBranches] = useState([]);
  const [error, setError] = useState('');

  // Filter and search states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterActive, setFilterActive] = useState('all');
  const [filterRegion, setFilterRegion] = useState('all');
  const [filterGrade, setFilterGrade] = useState('all');

  // Pagination states
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [total, setTotal] = useState(0);

  const apiEndpoint = menuItem?.api_endpoint;

  const columns = useMemo(() => [
    {
      header: 'Branch Name',
      accessorKey: 'name',
    },
    {
      header: 'Region',
      accessorKey: 'region',
    },
    {
      header: 'Grade',
      accessorKey: 'branch_grade',
    },
    {
      header: 'Status',
      accessorKey: 'active',
      cell: ({ value }) => (value ? 'Active' : 'Inactive'),
    },
  ], []);

  // Load branches from API
  const loadBranches = async () => {
    if (!apiEndpoint) return;
    setLoading(true);
    try {
      const params = {
        skip: page * rowsPerPage,
        limit: rowsPerPage,
        ...(searchQuery && { search: searchQuery }),
        ...(filterActive !== 'all' && { active: filterActive === 'active' }),
        ...(filterRegion !== 'all' && { region: filterRegion }),
        ...(filterGrade !== 'all' && { branch_grade: filterGrade })
      };

      const response = await dynamicGet(params);
      setBranchesData(response.data.items);
      setTotal(response.data.total);
    } catch (error) {
      setError('Failed to load branches: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBranches();
  }, [page, rowsPerPage, searchQuery, filterActive, filterRegion, filterGrade, apiEndpoint]);

  const handleAdd = () => {
    setFormMode('create');
    setSelectedRecord(null);
    setFormOpen(true);
  };

  const handleEdit = (branch) => {
    setFormMode('edit');
    setSelectedRecord(branch);
    setFormOpen(true);
  };

  const handleView = (branch) => {
    setFormMode('view');
    setSelectedRecord(branch);
    setFormOpen(true);
  };

  const handleDelete = async (branch) => {
    if (window.confirm('Are you sure you want to delete this branch?')) {
      try {
        await dynamicDelete(branch.id);
        loadBranches();
      } catch (error) {
        setError('Failed to delete branch: ' + error.message);
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedBranches.length === 0) return;
    
    if (window.confirm(`Are you sure you want to delete ${selectedBranches.length} branches?`)) {
      try {
        await dynamicApi.bulkDelete(apiEndpoint, selectedBranches);
        setSelectedBranches([]);
        loadBranches();
      } catch (error) {
        setError('Failed to delete branches: ' + error.message);
      }
    }
  };

  const handleSelectAll = (event) => {
    if (event.target.checked) {
      setSelectedBranches(branchesData.map(branch => branch.id));
    } else {
      setSelectedBranches([]);
    }
  };

  const handleSelectBranch = (branchId) => {
    if (selectedBranches.includes(branchId)) {
      setSelectedBranches(selectedBranches.filter(id => id !== branchId));
    } else {
      setSelectedBranches([...selectedBranches, branchId]);
    }
  };

  const handleFormSubmit = async (formData) => {
    try {
      if (formMode === 'edit') {
        await dynamicUpdate(selectedRecord.id, formData);
      } else {
        await dynamicCreate(formData);
      }
      
      setFormOpen(false);
      loadBranches();
    } catch (error) {
      setError('Failed to save branch: ' + error.message);
    }
  };

  const getStatusColor = (active) => {
    return active ? 'success' : 'error';
  };

  const getGradeColor = (grade) => {
    const colors = {
      'A': 'success',
      'B': 'primary',
      'C': 'warning',
      'D': 'error',
      'E': 'default'
    };
    return colors[grade] || 'default';
  };

  const regions = ['North', 'South', 'East', 'West', 'Central'];
  const grades = ['A', 'B', 'C', 'D', 'E'];

  return (
    <Box sx={{ p: 2 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <BusinessIcon color="primary" />
          {menuItem?.menu_name || 'Branch Management'}
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAdd}
          sx={{ borderRadius: 2 }}
        >
          Add New Branch
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Controls */}
      <Card sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search branches..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon sx={{ color: 'text.secondary', mr: 1 }} />
              }}
            />
          </Grid>
          
          <Grid item xs={12} md={2}>
            <TextField
              select
              fullWidth
              size="small"
              label="Status"
              value={filterActive}
              onChange={(e) => setFilterActive(e.target.value)}
            >
              <MenuItem value="all">All Status</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </TextField>
          </Grid>

          <Grid item xs={12} md={2}>
            <TextField
              select
              fullWidth
              size="small"
              label="Region"
              value={filterRegion}
              onChange={(e) => setFilterRegion(e.target.value)}
            >
              <MenuItem value="all">All Regions</MenuItem>
              {regions.map(region => (
                <MenuItem key={region} value={region}>{region}</MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid item xs={12} md={2}>
            <TextField
              select
              fullWidth
              size="small"
              label="Grade"
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value)}
            >
              <MenuItem value="all">All Grades</MenuItem>
              {grades.map(grade => (
                <MenuItem key={grade} value={grade}>{`Grade ${grade}`}</MenuItem>
              ))}
            </TextField>
          </Grid>
          
          <Grid item xs={12} md={2} sx={{ textAlign: 'right' }}>
            <Button 
              variant="outlined" 
              onClick={handleBulkDelete}
              disabled={selectedBranches.length === 0}
              color="error"
            >
              Delete Selected
            </Button>
          </Grid>
        </Grid>
      </Card>

      {/* Table */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: 'grey.100' }}>
              <TableRow>
                <TableCell padding="checkbox">
                  <Checkbox
                    indeterminate={selectedBranches.length > 0 && selectedBranches.length < branchesData.length}
                    checked={branchesData.length > 0 && selectedBranches.length === branchesData.length}
                    onChange={handleSelectAll}
                  />
                </TableCell>
                <TableCell>Branch Name</TableCell>
                <TableCell>Region</TableCell>
                <TableCell>Grade</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : (
                branchesData.map((branch) => (
                  <TableRow 
                    key={branch.id} 
                    hover 
                    role="checkbox"
                    aria-checked={selectedBranches.includes(branch.id)}
                    selected={selectedBranches.includes(branch.id)}
                  >
                    <TableCell padding="checkbox">
                      <Checkbox
                        checked={selectedBranches.includes(branch.id)}
                        onChange={() => handleSelectBranch(branch.id)}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight="bold">{branch.name}</Typography>
                    </TableCell>
                    <TableCell>{branch.region}</TableCell>
                    <TableCell>
                      <Chip label={`Grade ${branch.branch_grade}`} size="small" color={getGradeColor(branch.branch_grade)} />
                    </TableCell>
                    <TableCell>
                      <Chip 
                        icon={branch.active ? <CheckCircleIcon /> : <CancelIcon />}
                        label={branch.active ? 'Active' : 'Inactive'} 
                        size="small" 
                        color={getStatusColor(branch.active)} 
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Tooltip title="View">
                        <IconButton size="small" onClick={() => handleView(branch)}>
                          <VisibilityIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => handleEdit(branch)}>
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" onClick={() => handleDelete(branch)}>
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Form Dialog */}
        <Dialog 
          open={formOpen} 
          onClose={() => setFormOpen(false)} 
          fullWidth
          maxWidth="md"
        >
          <BranchForm
            mode={formMode}
            record={selectedRecord}
            onSubmit={handleFormSubmit}
            onCancel={() => setFormOpen(false)}
            apiEndpoint={apiEndpoint}
          />
        </Dialog>
      </Card>
    </Box>
  );
};

export default BranchList; 