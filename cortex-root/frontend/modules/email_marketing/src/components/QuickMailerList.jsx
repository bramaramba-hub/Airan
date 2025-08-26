import React, { useState, useMemo, useEffect } from 'react';
import ListCard from '@/components/common/ListCard';
import ListHeader from '@/components/common/ListHeader';
import { Plus, Trash2, Eye, Edit, Send } from 'lucide-react';
import QuickMailer from './QuickMailer';
import { dynamicApi } from '@/services/dynamicApi';
import { message, Spin } from 'antd';

const statusColors = {
  Draft: 'bg-blue-200 text-blue-800',
  Sent: 'bg-green-200 text-green-800',
  Sending: 'bg-yellow-200 text-yellow-800',
  Failed: 'bg-red-200 text-red-800',
};

function QuickMailerList() {
  const [search, setSearch] = useState('');
  const [groupBy, setGroupBy] = useState('');
  const [filter, setFilter] = useState('');
  const [selectedMailings, setSelectedMailings] = useState([]);
  const [mailings, setMailings] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [currentMailing, setCurrentMailing] = useState(null);
  const [loading, setLoading] = useState(true);
  // Add a loading state for fetching a single mailing
  const [formLoading, setFormLoading] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Filtering
  const filtered = useMemo(() => {
    let data = mailings;

    // Always sort by create_date descending unless groupBy is set
    if (!groupBy) {
      data = [...data].sort((a, b) => new Date(b.create_date) - new Date(a.create_date));
    }
    
    // Search filter
    if (search) {
      data = data.filter(m => 
        m.subject?.toLowerCase().includes(search.toLowerCase()) ||
        m.sender_email?.toLowerCase().includes(search.toLowerCase())
      );
    }
    
    // Status filters
    if (filter) {
      switch (filter) {
        case 'draft':
          data = data.filter(m => m.state === 'Draft');
          break;
        case 'sent':
          data = data.filter(m => m.state === 'Sent');
          break;
        case 'sending':
          data = data.filter(m => m.state === 'Sending');
          break;
        case 'failed':
          data = data.filter(m => m.state === 'Failed');
          break;
        case 'has_opens':
          data = data.filter(m => (m.total_opens || 0) > 0);
          break;
        case 'has_clicks':
          data = data.filter(m => (m.total_clicks || 0) > 0);
          break;
        default:
          break;
      }
    }
    
    // Grouping
    if (groupBy === 'status') {
      data = [...data].sort((a, b) => (a.state || '').localeCompare(b.state || ''));
    } else if (groupBy === 'date') {
      data = [...data].sort((a, b) => new Date(b.create_date) - new Date(a.create_date));
    }
    
    return data;
  }, [search, filter, groupBy, mailings]);

  // Pagination logic
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedData = filtered.slice(startIndex, endIndex);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, filter, groupBy]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  const handleDeleteSelected = async () => {
    try {
      // Always delete selected mailings one by one
      for (const id of selectedMailings) {
        await dynamicApi.delete(`/email_marketing/quickmail/${id}`);
      }
      // Refresh the list
      fetchMailings();
      setSelectedMailings([]);
    } catch (error) {
      console.error('Error deleting mailings:', error);
    }
  };

  // Group By options
  const groupByOptions = [
    { value: '', label: 'None' },
    { value: 'status', label: 'Status' },
    { value: 'date', label: 'Date' },
  ];

  // Filter options
  const filterOptions = [
    { value: '', label: 'All Mailings' },
    { value: 'draft', label: 'Draft' },
    { value: 'sent', label: 'Sent' },
    { value: 'sending', label: 'Sending' },
    { value: 'failed', label: 'Failed' },
    { value: 'has_opens', label: 'Has Opens' },
    { value: 'has_clicks', label: 'Has Clicks' },
  ];

  // Helper to fetch a single mailing by ID and open the form
  const openMailingForm = async (mailingId) => {
    setFormLoading(true);
    try {
      const response = await dynamicApi.get(`/email_marketing/quickmail/${mailingId}`);
      setCurrentMailing(response.data);
      setShowForm(true);
    } catch (error) {
      message.error('Failed to load mailing details');
    } finally {
      setFormLoading(false);
    }
  };

  const handleRowClick = (mailing) => {
    openMailingForm(mailing.id);
  };

  const handleNewMailing = () => {
    setCurrentMailing(null);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setCurrentMailing(null);
    // Refresh the list when form is closed
    fetchMailings();
  };

  const handleViewMailing = (mailing, e) => {
    e.stopPropagation();
    openMailingForm(mailing.id);
  };

  const handleEditMailing = (mailing, e) => {
    e.stopPropagation();
    openMailingForm(mailing.id);
  };

  const handleResendMailing = async (mailing, e) => {
    e.stopPropagation();
    try {
      await dynamicApi.create(`/email_marketing/mailing_mailing/${mailing.id}/resend`);
      fetchMailings(); // Refresh to update status
    } catch (error) {
      console.error('Error resending mailing:', error);
    }
  };

  const fetchMailings = async () => {
    setLoading(true);
    try {
      const response = await dynamicApi.getAll('/email_marketing/quickmail/');
      const mailingsData = response.data || [];
      setMailings(mailingsData);
    } catch (error) {
      console.error('Error fetching mailings:', error);
      setMailings([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch mailings on mount
  useEffect(() => {
    fetchMailings();
  }, []);

  if (showForm) {
    if (formLoading) {
      return (
        <div className="flex items-center justify-center h-96">
          <Spin size="large" />
        </div>
      );
    }
    return <QuickMailer mailing={currentMailing} onClose={handleCloseForm} />;
  }

  return (
    <div className="py-2 px-1 md:px-2 w-full">
      <ListCard
        title="Quick Mailer"
        subtitle="Create and manage quick email campaigns with real-time metrics."
        actions={
          <>
            <ListHeader
              title=""
              subtitle=""
              searchValue={search}
              onSearchChange={e => setSearch(e.target.value)}
              onImport={() => {}}
              onExport={() => {}}
              groupByValue={groupBy}
              onGroupByChange={e => setGroupBy(e.target.value)}
              groupByOptions={groupByOptions}
              onAdd={handleNewMailing}
              addLabel="New Mailing"
            />
            {selectedMailings.length > 0 && (
              <button
                onClick={handleDeleteSelected}
                className="p-2 rounded-md hover:bg-red-100 transition border border-red-700 bg-white ml-2"
                title={`Delete ${selectedMailings.length} selected`}
                style={{ color: '#b91c1c' }}
              >
                <Trash2 size={20} />
              </button>
            )}
          </>
        }
      >
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-8 pt-2 pb-4 border-b border-gray-200">
          {/* Left side: Filter and info */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Filter:</span>
              <select
                className="p-1 border border-gray-300 rounded text-sm bg-white"
                value={filter}
                onChange={e => setFilter(e.target.value)}
                style={{ minWidth: '120px' }}
              >
                {filterOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            
            {/* Info */}
            <span className="text-xs text-gray-500">
              {filtered.length} of {mailings.length} mailings
              {totalPages > 1 && ` | Page ${currentPage}/${totalPages}`}
            </span>
          </div>
          
          {/* Right side: Pagination controls */}
          {filtered.length > 0 && (
            <div className="flex items-center gap-3">
              {/* Items per page */}
              <div className="flex items-center gap-1">
                <span className="text-xs text-gray-600">Show:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
                  className="p-1 border border-gray-300 rounded text-xs"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
              
              {/* Page info */}
              <span className="text-xs text-gray-600">
                {startIndex + 1}-{Math.min(endIndex, filtered.length)} of {filtered.length}
              </span>
              
              {/* Pagination buttons */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  ‹
                </button>
                
                {/* Page numbers */}
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={`px-2 py-1 text-xs border rounded ${
                        currentPage === pageNum
                          ? 'bg-green-600 text-white border-green-600'
                          : 'border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  ›
                </button>
              </div>
            </div>
          )}
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white text-gray-800 text-sm rounded-b-lg">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="p-2 text-left w-8">
                  <input
                    type="checkbox"
                    checked={selectedMailings.length === filtered.length && filtered.length > 0}
                    onChange={e => setSelectedMailings(e.target.checked ? filtered.map(m => m.id) : [])}
                  />
                </th>
                <th className="p-2 text-left font-semibold">Date</th>
                <th className="p-2 text-left font-semibold">Subject</th>
                <th className="p-2 text-left font-semibold">Sender</th>
                <th className="p-2 text-left font-semibold">Recipients</th>
                <th className="p-2 text-left font-semibold">Opens</th>
                <th className="p-2 text-left font-semibold">Clicks</th>
                <th className="p-2 text-left font-semibold">Bounces</th>
                <th className="p-2 text-left font-semibold">Status</th>
                <th className="p-2 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="p-4 text-gray-400 text-center">
                    Loading mailings...
                  </td>
                </tr>
              ) : paginatedData.map(mailing => (
                <tr
                  key={mailing.id}
                  className={`border-b hover:bg-green-50 cursor-pointer ${selectedMailings.includes(mailing.id) ? 'bg-green-100' : ''}`}
                  onClick={e => {
                    if (e.target.type !== 'checkbox' && !e.target.closest('button')) {
                      handleRowClick(mailing);
                    }
                  }}
                >
                  <td className="p-2">
                    <input
                      type="checkbox"
                      checked={selectedMailings.includes(mailing.id)}
                      onChange={e => {
                        e.stopPropagation();
                        if (e.target.checked) setSelectedMailings([...selectedMailings, mailing.id]);
                        else setSelectedMailings(selectedMailings.filter(id => id !== mailing.id));
                      }}
                    />
                  </td>
                  <td className="p-2 whitespace-nowrap">
                    {mailing.create_date ? new Date(mailing.create_date).toLocaleDateString() : ''}
                  </td>
                  <td className="p-2 whitespace-nowrap font-medium">
                    {mailing.subject || 'No Subject'}
                  </td>
                  <td className="p-2 whitespace-nowrap">
                    {mailing.sender_email || '—'}
                  </td>
                  <td className="p-2">
                    {mailing.total_sent || 0}
                  </td>
                  <td className="p-2">
                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-semibold">
                      {mailing.total_opens || 0}
                    </span>
                  </td>
                  <td className="p-2">
                    <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs font-semibold">
                      {mailing.total_clicks || 0}
                    </span>
                  </td>
                  <td className="p-2">
                    <span className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-semibold">
                      {mailing.total_bounces || 0}
                    </span>
                  </td>
                  <td className="p-2">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${statusColors[mailing.state] || 'bg-gray-200 text-gray-800'}`}>
                      {mailing.state || 'Unknown'}
                    </span>
                  </td>
                  <td className="p-2">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => handleViewMailing(mailing, e)}
                        className="p-1 hover:bg-blue-100 rounded"
                        title="View"
                      >
                        <Eye size={14} className="text-blue-600" />
                      </button>
                      {mailing.state === 'Draft' && (
                        <button
                          onClick={(e) => handleEditMailing(mailing, e)}
                          className="p-1 hover:bg-green-100 rounded"
                          title="Edit"
                        >
                          <Edit size={14} className="text-green-600" />
                        </button>
                      )}
                      {mailing.state === 'Failed' && (
                        <button
                          onClick={(e) => handleResendMailing(mailing, e)}
                          className="p-1 hover:bg-yellow-100 rounded"
                          title="Resend"
                        >
                          <Send size={14} className="text-yellow-600" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={10} className="p-4 text-gray-400 text-center">
                    No mailings found. Create your first quick mailing!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </ListCard>
    </div>
  );
}

export default QuickMailerList; 