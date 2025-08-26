import React from 'react';
import { useState, useEffect } from 'react';
import { Plus, Trash2, Search, Filter, ArrowUpDown, Upload, Download, ChevronRight, ChevronLeft, Edit, Eye } from 'lucide-react';
import CampaignForm from './CampaignForm';
import ListCard from '@/components/common/ListCard';
import ListHeader from '@/components/common/ListHeader';
import { dynamicApi } from '@/services/dynamicApi';

const STAGE_OPTIONS = [
  { value: 1, label: 'Draft' },
  { value: 2, label: 'Active' },
  { value: 3, label: 'Completed' },
  { value: 4, label: 'Cancelled' }
];

const COLOR_OPTIONS = [
  { value: 1, label: 'Blue', color: '#3B82F6' },
  { value: 2, label: 'Green', color: '#10B981' },
  { value: 3, label: 'Purple', color: '#8B5CF6' },
  { value: 4, label: 'Orange', color: '#F59E0B' },
  { value: 5, label: 'Red', color: '#EF4444' }
];

function CampaignList() {
  const [campaigns, setCampaigns] = useState([]);
  const [filteredCampaigns, setFilteredCampaigns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [campaignToDelete, setCampaignToDelete] = useState(null);
  const [currentCampaign, setCurrentCampaign] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [groupByValue, setGroupByValue] = useState('');
  const [selectedCampaigns, setSelectedCampaigns] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const pageSize = 20;
  const totalRecords = filteredCampaigns.length;
  const totalPages = Math.ceil(totalRecords / pageSize);
  const paginatedCampaigns = filteredCampaigns.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Test API endpoint
  const testApiEndpoint = async () => {
    try {
      console.log('Testing API endpoint...');
      const res = await dynamicApi.get('/email_marketing/marketing_campaigns/test');
      console.log('Test API Response:', res);
      alert(`API Test Result: ${JSON.stringify(res.data, null, 2)}`);
    } catch (err) {
      console.error('Test API Error:', err);
      alert(`API Test Error: ${err.message}`);
    }
  };

  // Fetch campaigns from backend
  const fetchCampaigns = async () => {
    setLoading(true);
    try {
      console.log('Fetching campaigns from API...');
      console.log('API Base URL:', import.meta.env.VITE_API_URL || '/api');
      console.log('Token:', localStorage.getItem('token') ? 'Present' : 'Missing');
      
      const res = await dynamicApi.getAll('/email_marketing/marketing_campaigns');
      console.log('API Response:', res);
      console.log('Response data:', res.data);
      setCampaigns(res.data || []);
      console.log('Campaigns state set to:', res.data || []);
    } catch (err) {
      console.error('Error fetching campaigns:', err);
      console.error('Error details:', {
        message: err.message,
        response: err.response,
        status: err.response?.status,
        data: err.response?.data
      });
      setCampaigns([]);
      setError(`Failed to fetch campaigns: ${err.message}`);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  // Search filter
  useEffect(() => {
    let filtered = campaigns;
    if (searchTerm) {
      filtered = filtered.filter(
        c =>
          (c.name && c.name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    setFilteredCampaigns(filtered);
  }, [searchTerm, campaigns]);

  // Update pagination when search or campaigns change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, campaigns]);

  const handleAddCampaign = () => {
    setCurrentCampaign(null);
    setShowForm(true);
  };

  const handleEditCampaign = (campaign) => {
    setCurrentCampaign(campaign);
    setShowForm(true);
  };

  const handleViewCampaign = (campaign) => {
    setCurrentCampaign(campaign);
    setShowForm(true);
  };

  const handleSaveCampaign = async (campaignData) => {
    setLoading(true);
    setError(null);
    try {
      if (currentCampaign && currentCampaign.id) {
        // Update
        await dynamicApi.update('/email_marketing/marketing_campaigns', currentCampaign.id, campaignData);
      } else {
        // Create
        await dynamicApi.create('/email_marketing/marketing_campaigns', campaignData);
      }
      await fetchCampaigns();
      setShowForm(false);
      setCurrentCampaign(null);
    } catch (err) {
      setError('Failed to save campaign');
    }
    setLoading(false);
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setCurrentCampaign(null);
  };

  const handleDeleteCampaign = async (campaign) => {
    setLoading(true);
    setError(null);
    try {
      await dynamicApi.delete('/email_marketing/marketing_campaigns', campaign.id);
      await fetchCampaigns();
    } catch (err) {
      setError('Failed to delete campaign');
    }
    setLoading(false);
  };

  const confirmDeleteCampaign = async () => {
    if (campaignToDelete) {
      await handleDeleteCampaign(campaignToDelete);
      setIsDeleteModalOpen(false);
      setCampaignToDelete(null);
    }
  };

  const handleDeleteSelected = async () => {
    setLoading(true);
    setError(null);
    try {
      for (const id of selectedCampaigns) {
        await dynamicApi.delete('/email_marketing/marketing_campaigns', id);
      }
      await fetchCampaigns();
      setSelectedCampaigns([]);
    } catch (err) {
      setError('Failed to delete selected campaigns');
    }
    setLoading(false);
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedCampaigns(paginatedCampaigns.map(c => c.id));
    } else {
      setSelectedCampaigns([]);
    }
  };

  const handleSelectCampaign = (campaignId, checked) => {
    if (checked) {
      setSelectedCampaigns(prev => [...prev, campaignId]);
    } else {
      setSelectedCampaigns(prev => prev.filter(id => id !== campaignId));
    }
  };

  const getStageLabel = (stageId) => {
    const stage = STAGE_OPTIONS.find(s => s.value === stageId);
    return stage ? stage.label : 'Unknown';
  };

  const getColorLabel = (colorId) => {
    const color = COLOR_OPTIONS.find(c => c.value === colorId);
    return color ? color.label : 'Default';
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString();
  };

  const renderTable = () => (
    <table className="min-w-full bg-white text-gray-800 text-sm rounded-b-lg">
      <thead>
        <tr className="bg-gray-50 border-b">
          <th className="p-2 text-left w-8">
            <input 
              type="checkbox" 
              checked={selectedCampaigns.length === paginatedCampaigns.length && paginatedCampaigns.length > 0} 
              onChange={(e) => handleSelectAll(e.target.checked)} 
            />
          </th>
          <th className="p-2 text-left font-semibold">Name</th>
          <th className="p-2 text-left font-semibold">Stage</th>
          <th className="p-2 text-left font-semibold">Start Date</th>
          <th className="p-2 text-left font-semibold">End Date</th>
        </tr>
      </thead>
      <tbody>
        {paginatedCampaigns.map((campaign) => (
          <tr 
            key={campaign.id} 
            className={`border-b hover:bg-green-50 cursor-pointer ${selectedCampaigns.includes(campaign.id) ? 'bg-green-100' : ''}`}
            onClick={(e) => {
              // Prevent row click if checkbox is clicked
              if (e.target.type !== 'checkbox') handleEditCampaign(campaign);
            }}
          >
            <td className="p-2">
              <input
                type="checkbox"
                checked={selectedCampaigns.includes(campaign.id)}
                onChange={(e) => {
                  e.stopPropagation();
                  handleSelectCampaign(campaign.id, e.target.checked);
                }}
              />
            </td>
            <td className="p-2 whitespace-nowrap">{campaign.name}</td>
            <td className="p-2 whitespace-nowrap">
              <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                Active
              </span>
            </td>
            <td className="p-2 whitespace-nowrap">{formatDate(campaign.start_date)}</td>
            <td className="p-2 whitespace-nowrap">{formatDate(campaign.end_date)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  const groupByOptions = [
    { value: 'stage', label: 'Stage' }
  ];

  // If form is shown, display the form instead of the list
  if (showForm) {
    return (
      <CampaignForm
        campaign={currentCampaign}
        campaignId={currentCampaign?.id || null}
        onSave={handleSaveCampaign}
        onCancel={handleCancelForm}
        loading={loading}
      />
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5FAF5' }}>
      <div className="shadow-lg rounded-b-lg">
        <div className="w-full" style={{ backgroundColor: '#F5FAF5', borderTopLeftRadius: '0.5rem', borderTopRightRadius: '0.5rem' }}>
          <div className="px-8 py-3">
            <div>
              <h2 className="text-xl font-bold text-green-900">Campaigns</h2>
              <p className="text-xs text-green-900 mt-0.5">Manage your email marketing campaigns.</p>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-3 w-full">
              {/* Search bar */}
              <div className="relative flex-1 max-w-xl">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Search..."
                  className="pl-10 pr-3 py-2 w-full border border-gray-200 rounded-md bg-white text-gray-800 text-sm focus:ring-blue-500 focus:border-blue-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              {/* Delete button - only show if records are selected */}
              {selectedCampaigns.length > 0 && (
                <button
                  onClick={handleDeleteSelected}
                  className="p-2 rounded-md hover:bg-red-100 transition border border-red-700 bg-white"
                  title={`Delete ${selectedCampaigns.length} selected`}
                  style={{ color: '#b91c1c' }}
                >
                  <Trash2 size={20} />
                </button>
              )}
              {/* Import/Export icons */}
              <button
                className="p-2 rounded-md hover:bg-green-100 transition border border-green-900 bg-white"
                title="Import"
                style={{ color: '#00401F' }}
                onClick={() => alert('Import functionality')}
              >
                <Upload size={20} />
              </button>
              <button
                className="p-2 rounded-md hover:bg-green-100 transition border border-green-900 bg-white"
                title="Export"
                style={{ color: '#00401F' }}
                onClick={() => alert('Export functionality')}
              >
                <Download size={20} />
              </button>
              {/* Group By dropdown */}
              <select
                className="ml-2 px-2 py-2 border border-gray-200 rounded-md bg-white text-gray-800 text-sm focus:ring-blue-500 focus:border-blue-500"
                value={groupByValue}
                onChange={(e) => setGroupByValue(e.target.value)}
                style={{ minWidth: '110px' }}
              >
                <option value="">Group By</option>
                {groupByOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              {/* Test API button */}
              <button
                onClick={testApiEndpoint}
                style={{ backgroundColor: '#FF6B35', color: 'white' }}
                className="ml-2 px-4 py-2 font-semibold rounded-md flex items-center transition shadow hover:opacity-90 text-sm"
                title="Test API"
              >
                Test API
              </button>
              {/* Add Campaign button */}
              <button
                onClick={handleAddCampaign}
                style={{ backgroundColor: '#00401F', color: 'white' }}
                className="ml-2 px-4 py-2 font-semibold rounded-md flex items-center transition shadow hover:opacity-90 text-sm"
                title="Add Campaign"
              >
                <Plus size={16} className="mr-2" /> Add Campaign
              </button>
            </div>
          </div>
        </div>
        <div className="w-full bg-white" style={{ borderBottomLeftRadius: '0.5rem', borderBottomRightRadius: '0.5rem' }}>
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-4 text-gray-500">Loading...</div>
            ) : error ? (
              <div className="p-4 text-red-500">{error}</div>
            ) : filteredCampaigns.length === 0 ? (
              <div className="p-4 text-gray-500">
                No campaigns found. 
                <br />
                <small>Debug: campaigns.length = {campaigns.length}, filteredCampaigns.length = {filteredCampaigns.length}</small>
                <br />
                <button 
                  onClick={handleAddCampaign}
                  className="mt-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                >
                  Create Your First Campaign
                </button>
              </div>
            ) : (
              renderTable()
            )}
          </div>
        </div>
      </div>

      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Delete Campaign</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete "{campaignToDelete?.name}"? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteCampaign}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CampaignList; 