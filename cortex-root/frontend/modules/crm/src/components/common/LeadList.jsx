import React, { useState, useMemo, useEffect } from 'react';
import ListCard from '@/components/common/ListCard';
import ListHeader from '@/components/common/ListHeader';
import { Plus, Trash2 } from 'lucide-react';
import LeadForm from './LeadForm';

// Mock data for demonstration - will be replaced by API data

const statusColors = {
  New: 'text-blue-600',
  Inprogress: 'text-yellow-600',
  Lost: 'text-red-600',
};

const priorityColors = {
  High: 'text-red-600',
  Medium: 'text-yellow-600',
  Low: 'text-green-600',
};

function LeadList() {
  const [search, setSearch] = useState('');
  const [groupBy, setGroupBy] = useState('');
  const [filter, setFilter] = useState('');
  const [selectedLeads, setSelectedLeads] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [currentLead, setCurrentLead] = useState(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);

  // Filtering
  const filtered = useMemo(() => {
    let data = leads;
    
    // Search filter
    if (search) {
      data = data.filter(l => 
        (l.name || '').toLowerCase().includes(search.toLowerCase()) ||
        (l.contact_name || '').toLowerCase().includes(search.toLowerCase()) ||
        (l.partner_name || '').toLowerCase().includes(search.toLowerCase()) ||
        (l.email_from || '').toLowerCase().includes(search.toLowerCase()) ||
        (l.phone || '').toLowerCase().includes(search.toLowerCase()) ||
        (l.city || '').toLowerCase().includes(search.toLowerCase())
      );
    }
    
    // Filter logic - Note: API doesn't have status field, so we'll use priority or other available fields
    if (filter === 'lost') {
      data = data.filter(l => l.priority === 'Low' || l.probability === 0);
    }
    // If filter is '', show all leads (no status filter)
    
    // Grouping - Updated to use available fields
    if (groupBy === 'priority') {
      data = [...data].sort((a, b) => (a.priority || '').localeCompare(b.priority || ''));
    } else if (groupBy === 'city') {
      data = [...data].sort((a, b) => (a.city || '').localeCompare(b.city || ''));
    }
    
    return data;
  }, [search, filter, groupBy, leads]);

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

  const handleDeleteSelected = () => {
    if (!window.confirm(`Are you sure you want to delete ${selectedLeads.length} selected leads?`)) {
      return;
    }
    
    fetch('/api/crm/leads/bulk_delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: selectedLeads })
    })
    .then(res => res.json())
    .then(data => {
      if (data.ok) {
    setSelectedLeads([]);
        reloadLeads(); // Refresh the list
      } else {
        console.error('Failed to delete leads');
      }
    })
    .catch(err => {
      console.error('Error deleting leads:', err);
    });
  };

  // Group By options - Updated to use available fields
  const groupByOptions = [
    { value: 'priority', label: 'Priority' },
    { value: 'city', label: 'Location' },
  ];

  // Filter options - Updated to use available fields
  const filterOptions = [
    { value: '', label: 'All Leads' },
    { value: 'lost', label: 'Low Priority/Probability' },
  ];

  // Group data function
  const groupedData = useMemo(() => {
    if (!groupBy) return paginatedData;
    
    const groups = {};
    paginatedData.forEach(lead => {
      const groupKey = lead[groupBy];
      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(lead);
    });
    
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [paginatedData, groupBy]);

  const handleClearGrouping = () => {
    setGroupBy('');
  };

  const handleRowClick = (lead) => {
    setCurrentLead(lead);
    setShowForm(true);
  };

  const handleNewLead = () => {
    setCurrentLead(null);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setCurrentLead(null);
  };

  const reloadLeads = () => {
    setLoading(true);
    fetch('/api/crm/leads/?type=lead')
      .then(res => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        }
        return res.json();
      })
      .then(data => {
        // Validate and sanitize the data
        if (!Array.isArray(data)) {
          console.error('API returned non-array data:', data);
          setLeads([]);
          return;
        }
        
        // Sanitize each lead to ensure all fields are valid
        const sanitizedLeads = data.map(lead => ({
          id: lead.id || 0,
          name: lead.name || '',
          contact_name: lead.contact_name || '',
          partner_name: lead.partner_name || '',
          email_from: lead.email_from || '',
          phone: lead.phone || '',
          city: lead.city || '',
          user_id: lead.user_id || null,
          priority: lead.priority || '',
          probability: lead.probability || 0,
          create_date: lead.create_date || null,
          // Add any other fields that might be used in the component
          campaign_id: lead.campaign_id || null,
          source_id: lead.source_id || null,
          medium_id: lead.medium_id || null,
          team_id: lead.team_id || null,
          stage_id: lead.stage_id || null,
          country_id: lead.country_id || null,
          state_id: lead.state_id || null,
          tenant_id: lead.tenant_id || null,
          description: lead.description || '',
          expected_revenue: lead.expected_revenue || 0,
          active: lead.active !== false,
          type: lead.type || 'lead'
        }));
        
        setLeads(sanitizedLeads);
      })
      .catch(err => {
        console.error('Failed to fetch leads', err);
        setLeads([]);
        // Show user-friendly error message
        alert(`Failed to load leads: ${err.message}`);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    reloadLeads();
  }, []);

  useEffect(() => {
    // fetch('/api/admin/users')
    //   .then(res => res.json())
    //   .then(data => setUsers(data))
    //   .catch(err => console.error('Failed to fetch users', err));
    fetch('/api/crm/teams/')
      .then(res => res.json())
      .then(data => setTeams(data))
      .catch(err => console.error('Failed to fetch teams', err));
  }, []);

  const getUserName = (id) => {
    const user = users.find(u => u.id === id);
    return user ? user.name : id;
  };
  const getTeamName = (id) => {
    const team = teams.find(t => t.id === id);
    return team ? team.name : id;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString();
    } catch (e) {
      return 'N/A';
    }
  };

  if (showForm) {
    return <LeadForm lead={currentLead} onClose={handleCloseForm} reloadLeads={reloadLeads} />;
  }

  return (
    <div className="py-2 px-1 md:px-2 w-full">
      <ListCard
        title="Leads"
        subtitle="View and manage all leads and prospects."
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
              onAdd={handleNewLead}
              addLabel="New"
            />
            {selectedLeads.length > 0 && (
              <button
                onClick={handleDeleteSelected}
                className="p-2 rounded-md hover:bg-red-100 transition border border-red-700 bg-white ml-2"
                title={`Delete ${selectedLeads.length} selected`}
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
            
            {/* Clear grouping button */}
            {groupBy && (
              <button
                onClick={handleClearGrouping}
                className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 text-gray-600"
              >
                Clear Grouping
              </button>
            )}
            
            {/* Compact debug info */}
            <span className="text-xs text-gray-500">
              {filtered.length} of {leads.length} leads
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
                    checked={selectedLeads.length === filtered.length && filtered.length > 0}
                    onChange={e => setSelectedLeads(e.target.checked ? filtered.map(l => l.id) : [])}
                  />
                </th>
                <th className="p-2 text-left font-semibold">Subject</th>
                <th className="p-2 text-left font-semibold">Company</th>
                <th className="p-2 text-left font-semibold">Contact</th>
                <th className="p-2 text-left font-semibold">Location</th>
                <th className="p-2 text-left font-semibold">Assigned To</th>
                <th className="p-2 text-left font-semibold">Priority</th>
                <th className="p-2 text-left font-semibold">Probability</th>
                <th className="p-2 text-left font-semibold">Created</th>
              </tr>
            </thead>
            <tbody>
              {groupBy ? (
                // Render grouped data
                groupedData.map(([groupKey, groupLeads]) => (
                  <React.Fragment key={groupKey}>
                    {/* Group header */}
                    <tr className="bg-blue-50 border-b">
                      <td colSpan={9} className="p-3">
                        <div className="font-semibold text-blue-800">
                          {groupByOptions.find(opt => opt.value === groupBy)?.label}: {groupKey}
                          <span className="ml-2 text-sm font-normal text-blue-600">
                            ({groupLeads.length} {groupLeads.length === 1 ? 'lead' : 'leads'})
                          </span>
                        </div>
                      </td>
                    </tr>
                    {/* Group data rows */}
                    {groupLeads.map(lead => (
                      <tr
                        key={lead.id}
                        className={`border-b hover:bg-green-50 cursor-pointer ${selectedLeads.includes(lead.id) ? 'bg-green-100' : ''}`}
                        onClick={e => {
                          if (e.target.type !== 'checkbox') {
                            handleRowClick(lead);
                          }
                        }}
                      >
                        <td className="p-2">
                          <input
                            type="checkbox"
                            checked={selectedLeads.includes(lead.id)}
                            onChange={e => {
                              e.stopPropagation();
                              if (e.target.checked) setSelectedLeads([...selectedLeads, lead.id]);
                              else setSelectedLeads(selectedLeads.filter(id => id !== lead.id));
                            }}
                          />
                        </td>
                        <td className="p-2">
                          <div>{lead.name}</div>
                        </td>
                        <td className="p-2">{lead.partner_name}</td>
                        <td className="p-2">
                          <div>{lead.contact_name}</div>
                          <div className="text-gray-500 text-xs">{lead.email_from}</div>
                        </td>
                        <td className="p-2">{lead.city}</td>
                        <td className="p-2">{getUserName(lead.user_id)}</td>
                        <td className="p-2">
                          <span className={`text-xs font-semibold ${priorityColors[lead.priority] || 'text-gray-600'}`}>
                            {lead.priority || 'N/A'}
                          </span>
                        </td>
                        <td className="p-2">
                          <span className="text-xs font-semibold text-gray-600">
                            {lead.probability ? `${lead.probability}%` : 'N/A'}
                          </span>
                        </td>
                        <td className="p-2 whitespace-nowrap">{formatDate(lead.create_date)}</td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))
              ) : (
                // Render normal data
                paginatedData.map(lead => (
                  <tr
                    key={lead.id}
                    className={`border-b hover:bg-green-50 cursor-pointer ${selectedLeads.includes(lead.id) ? 'bg-green-100' : ''}`}
                    onClick={e => {
                      if (e.target.type !== 'checkbox') {
                        handleRowClick(lead);
                      }
                    }}
                  >
                    <td className="p-2">
                      <input
                        type="checkbox"
                        checked={selectedLeads.includes(lead.id)}
                        onChange={e => {
                          e.stopPropagation();
                          if (e.target.checked) setSelectedLeads([...selectedLeads, lead.id]);
                          else setSelectedLeads(selectedLeads.filter(id => id !== lead.id));
                        }}
                      />
                    </td>
                    <td className="p-2">
                      <div>{lead.name}</div>
                    </td>
                    <td className="p-2">{lead.partner_name}</td>
                    <td className="p-2">
                      <div>{lead.contact_name}</div>
                      <div className="text-gray-500 text-xs">{lead.email_from}</div>
                    </td>
                    <td className="p-2">{lead.city}</td>
                    <td className="p-2">{getUserName(lead.user_id)}</td>
                    <td className="p-2">
                      <span className={`text-xs font-semibold ${priorityColors[lead.priority] || 'text-gray-600'}`}>
                        {lead.priority || 'N/A'}
                      </span>
                    </td>
                    <td className="p-2">
                      <span className="text-xs font-semibold text-gray-600">
                        {lead.probability ? `${lead.probability}%` : 'N/A'}
                      </span>
                    </td>
                    <td className="p-2 whitespace-nowrap">{formatDate(lead.create_date)}</td>
                  </tr>
                ))
              )}
              {filtered.length === 0 && (
                <tr><td colSpan={9} className="p-4 text-gray-400 text-center">No records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </ListCard>
    </div>
  );
}

export default LeadList; 