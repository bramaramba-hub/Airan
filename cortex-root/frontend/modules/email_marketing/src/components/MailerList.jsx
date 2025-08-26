import React, { useState, useMemo, useEffect } from 'react';
import ListCard from '@/components/common/ListCard';
import ListHeader from '@/components/common/ListHeader';
import { Plus, Trash2 } from 'lucide-react';
import MailerForm from './MailerForm';
import { dynamicApi } from '@/services/dynamicApi';

const statusColors = {
  Draft: 'bg-blue-200 text-blue-800',
  Sent: 'bg-green-200 text-green-800',
};

function MailerList() {
  const [search, setSearch] = useState('');
  const [groupBy, setGroupBy] = useState('');
  const [filter, setFilter] = useState('');
  const [selectedMailers, setSelectedMailers] = useState([]);
  const [mailers, setMailers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [currentMailer, setCurrentMailer] = useState(null);
  const [campaigns, setCampaigns] = useState({}); // Map of campaign_id to campaign name
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Filtering
  const filtered = useMemo(() => {
    let data = mailers;
    
    // Search filter
    if (search) {
      data = data.filter(m => m.subject.toLowerCase().includes(search.toLowerCase()));
    }
    
    // Metric filters
    if (filter) {
      console.log('Applying filter:', filter);
      switch (filter) {
        case 'delivered':
          data = data.filter(m => m.delivered > 0);
          break;
        case 'opened':
          data = data.filter(m => m.opened > 0);
          break;
        case 'clicked':
          data = data.filter(m => m.clicked > 0);
          break;
        case 'replied':
          data = data.filter(m => m.replied > 0);
          break;
        default:
          break;
      }
      console.log('Filtered results:', data.length, 'of', mailers.length);
    }
    
    // Grouping
    if (groupBy === 'responsible') {
      data = [...data].sort((a, b) => a.responsible.localeCompare(b.responsible));
    } else if (groupBy === 'status') {
      data = [...data].sort((a, b) => a.state.localeCompare(b.state));
    }
    
    return data;
  }, [search, filter, groupBy, mailers]);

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
    setCurrentPage(1); // Reset to first page when changing items per page
  };

  const handleDeleteSelected = () => {
    setMailers(prev => prev.filter(m => !selectedMailers.includes(m.id)));
    setSelectedMailers([]);
  };

  // Group By options
  const groupByOptions = [
    { value: '', label: 'None' },
    { value: 'responsible', label: 'Owner' },
    { value: 'status', label: 'Status' },
  ];

  // Filter options (custom, not in ListHeader by default)
  const filterOptions = [
    { value: '', label: 'All Mailers' },
    { value: 'delivered', label: 'Has Delivered' },
    { value: 'opened', label: 'Has Opened' },
    { value: 'clicked', label: 'Has Clicked' },
    { value: 'replied', label: 'Has Replied' },
  ];

  const handleRowClick = (mailer) => {
    setCurrentMailer(mailer);
    setShowForm(true);
  };

  const handleNewMailer = () => {
    setCurrentMailer(null);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setCurrentMailer(null);
  };

  // Fetch mailers and campaigns from backend
  useEffect(() => {
    const fetchMailersAndCampaigns = async () => {
      try {
        const response = await dynamicApi.getAll('/api/email_marketing/mailing_mailing');
        const mailersData = response.data || [];
        setMailers(mailersData);
        // Collect unique campaign_ids
        const uniqueCampaignIds = Array.from(new Set(mailersData.map(m => m.campaign_id).filter(Boolean)));
        if (uniqueCampaignIds.length > 0) {
          // Fetch campaigns in bulk (assume endpoint exists)
          const campaignsRes = await dynamicApi.getAll('/api/email_marketing/marketing_campaigns');
          const campaignMap = {};
          (campaignsRes.data || []).forEach(c => {
            campaignMap[c.id] = c.name;
          });
          setCampaigns(campaignMap);
        }
      } catch (error) {
        console.error('Error fetching mailers or campaigns:', error);
      }
    };
    fetchMailersAndCampaigns();
  }, []);

  if (showForm) {
    return <MailerForm mailer={currentMailer} onClose={handleCloseForm} />;
  }

  return (
    <div className="py-2 px-1 md:px-2 w-full">
      <ListCard
        title="Mailers"
        subtitle="View and manage all sent and scheduled mailers."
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
              onAdd={handleNewMailer}
              addLabel="New"
            />
            {selectedMailers.length > 0 && (
              <button
                onClick={handleDeleteSelected}
                className="p-2 rounded-md hover:bg-red-100 transition border border-red-700 bg-white ml-2"
                title={`Delete ${selectedMailers.length} selected`}
                style={{ color: '#b91c1c' }}
              >
                <Trash2 size={20} />
              </button>
            )}
          </>
        }
      >
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-8 pt-2 pb-4 border-b border-gray-200">
          {/* Left side: Filter and debug info */}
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
            
            {/* Compact debug info */}
            <span className="text-xs text-gray-500">
              {filtered.length} of {mailers.length} mailers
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
                    checked={selectedMailers.length === filtered.length && filtered.length > 0}
                    onChange={e => setSelectedMailers(e.target.checked ? filtered.map(m => m.id) : [])}
                  />
                </th>
                <th className="p-2 text-left font-semibold">Date</th>
                <th className="p-2 text-left font-semibold">Subject</th>
                <th className="p-2 text-left font-semibold">Campaign</th>
                <th className="p-2 text-left font-semibold">Owner</th>
                <th className="p-2 text-left font-semibold">A/B T</th>
                <th className="p-2 text-left font-semibold">Sent</th>
                <th className="p-2 text-left font-semibold">Delivered (%)</th>
                <th className="p-2 text-left font-semibold">Opened (%)</th>
                <th className="p-2 text-left font-semibold">Clicked (%)</th>
                <th className="p-2 text-left font-semibold">Replied</th>
                <th className="p-2 text-left font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {paginatedData.map(mailer => (
                <tr
                  key={mailer.id}
                  className={`border-b hover:bg-green-50 cursor-pointer ${selectedMailers.includes(mailer.id) ? 'bg-green-100' : ''}`}
                  onClick={e => {
                    if (e.target.type !== 'checkbox') {
                      handleRowClick(mailer);
                    }
                  }}
                >
                  <td className="p-2">
                    <input
                      type="checkbox"
                      checked={selectedMailers.includes(mailer.id)}
                      onChange={e => {
                        e.stopPropagation();
                        if (e.target.checked) setSelectedMailers([...selectedMailers, mailer.id]);
                        else setSelectedMailers(selectedMailers.filter(id => id !== mailer.id));
                      }}
                    />
                  </td>
                  <td className="p-2 whitespace-nowrap">{mailer.sent_date}</td>
                  <td className="p-2 whitespace-nowrap">{mailer.subject}</td>
                  <td className="p-2 whitespace-nowrap">{mailer.campaign_id ? (campaigns[mailer.campaign_id] || mailer.campaign_id) : '—'}</td>
                  <td className="p-2 whitespace-nowrap">{mailer.responsible}</td>
                  <td className="p-2 text-center">
                    <input type="checkbox" checked={mailer.ab_testing_enabled} readOnly />
                  </td>
                  <td className="p-2">{mailer.sent}</td>
                  <td className="p-2">
                    <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-semibold">
                      {mailer.delivered}%
                    </span>
                  </td>
                  <td className="p-2">
                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-semibold">
                      {mailer.opened}%
                    </span>
                  </td>
                  <td className="p-2">
                    <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs font-semibold">
                      {mailer.clicked}%
                    </span>
                  </td>
                  <td className="p-2">{mailer.replied}</td>
                  <td className="p-2">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${statusColors[mailer.state] || 'bg-gray-200 text-gray-800'}`}>{mailer.state}</span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={12} className="p-4 text-gray-400 text-center">No records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </ListCard>
    </div>
  );
}

export default MailerList; 