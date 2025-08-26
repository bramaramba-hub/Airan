import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import ListHeader from '@/components/common/ListHeader';
import ListCard from '@/components/common/ListCard';
import SalesQuotationForm from './SalesQuotationForm';
import { config } from '../../../../../src/config';
import api from '../../../../../src/services/api';

const stateMap = {
  draft: 'Quotation',
  sent: 'Quotation Sent',
  sale: 'Sales Order',
  // Add fallback for any other states
  'Quotation': 'Quotation',
  'Quotation Sent': 'Quotation Sent',
  'Sales Order': 'Sales Order',
};
function getDisplayState(state) {
  return stateMap[state] || state;
}
const stateColors = {
  'Quotation': 'bg-gray-100 text-gray-700',
  'Quotation Sent': 'bg-blue-100 text-blue-800',
  'Sales Order': 'bg-green-100 text-green-800',
};

function SalesQuotationList() {
  const [search, setSearch] = useState('');
  const [selectedQuotation, setSelectedQuotation] = useState(null); // null | 'new' | quotation number
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(-1); // Track current quotation index
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(15); // 15 records per page

  // Add to state:
  const [selectedIds, setSelectedIds] = useState([]);
  
  // Period filter state
  const [periodFilter, setPeriodFilter] = useState(null);

  // Parse URL parameters for period filter
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const period = urlParams.get('period');
    if (period && ['week', 'month', 'quarter'].includes(period)) {
      setPeriodFilter(period);
    }
  }, []);

  // Helper function to get date range for period filter
  const getDateRangeForPeriod = (period) => {
    const now = new Date();
    const startDate = new Date();
    
    switch (period) {
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'quarter':
        startDate.setMonth(now.getMonth() - 3);
        break;
      default:
        return null;
    }
    
    return { startDate, endDate: now };
  };

  // Fetch quotations from backend
  const fetchQuotations = async () => {
    try {
      setLoading(true);
      const res = await api.get('/crm/sale_orders');
      console.log('Fetched quotations:', res.data);
      // Log state values for debugging
      res.data.forEach(q => {
        console.log(`Quotation ${q.id}: state = "${q.state}", display = "${getDisplayState(q.state)}"`);
      });
      setQuotations(res.data);
    } catch (err) {
      setError('Failed to load quotations');
      console.error('Error fetching quotations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuotations();
  }, []);

  const filtered = quotations
    .filter(q => {
      // Text search filter
      const matchesSearch = (q.partner_name || '').toLowerCase().includes(search.toLowerCase()) ||
        (q.name || '').toLowerCase().includes(search.toLowerCase()) ||
        (q.study_title || '').toLowerCase().includes(search.toLowerCase());
      
      // Period filter
      let matchesPeriod = true;
      if (periodFilter) {
        const dateRange = getDateRangeForPeriod(periodFilter);
        if (dateRange && q.date_order) {
          const quotationDate = new Date(q.date_order);
          matchesPeriod = quotationDate >= dateRange.startDate && quotationDate <= dateRange.endDate;
        } else {
          matchesPeriod = false;
        }
      }
      
      return matchesSearch && matchesPeriod;
    })
    .sort((a, b) => {
      // Sort by creation date (newest first)
      const dateA = a.date_order ? new Date(a.date_order) : new Date(0);
      const dateB = b.date_order ? new Date(b.date_order) : new Date(0);
      return dateB - dateA;
    });

  // Pagination calculations
  const totalPages = Math.ceil(filtered.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedQuotations = filtered.slice(startIndex, endIndex);

  // Reset to first page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  // Reset to first page when period filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [periodFilter]);

  // Placeholder handlers for import/export/groupBy
  const handleImport = () => {};
  const handleExport = () => {};
  const handleGroupByChange = () => {};
  const handleAdd = () => setSelectedQuotation('new');
  
  const handleRowClick = (id) => {
    const index = filtered.findIndex(q => q.id === id);
    setCurrentIndex(index);
    setSelectedQuotation(id);
  };

  const handleNavigateRecord = (newIndex) => {
    if (newIndex >= 0 && newIndex < filtered.length) {
      const quotation = filtered[newIndex];
      setCurrentIndex(newIndex);
      setSelectedQuotation(quotation.id);
    }
  };

  const handleCloseForm = () => {
    setSelectedQuotation(null);
    setCurrentIndex(-1);
    // Force refresh the list when closing the form
    fetchQuotations();
  };

  const handleQuotationCreated = (quotationId, quotationNumber) => {
    console.log('handleQuotationCreated called with:', { quotationId, quotationNumber, selectedQuotation });
    
    // Refresh the quotations list
    fetchQuotations();
    
    // If this is a new quotation, update the selected quotation to the actual ID
    if (selectedQuotation === 'new' && quotationId) {
      setSelectedQuotation(quotationId);
    }
    
    // If this is an existing quotation update, refresh the list to show the new state
    if (selectedQuotation && selectedQuotation !== 'new') {
      // The list will be refreshed by fetchQuotations() above
      console.log('Quotation updated, refreshing list...');
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  // Handler for selecting/deselecting a single row
  const handleSelectRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((sid) => sid !== id) : [...prev, id]
    );
  };

  // Handler for select all
  const handleSelectAll = () => {
    if (selectedIds.length === paginatedQuotations.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedQuotations.map((q) => q.id));
    }
  };

  // Handler for bulk delete
  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected quotations? This cannot be undone.`)) return;
    for (const id of selectedIds) {
      await api.delete(`/crm/sale_orders/${id}`);
    }
    setSelectedIds([]);
    // Refresh quotations
    try {
      const res = await api.get('/crm/sale_orders');
      setQuotations(res.data);
    } catch (err) {
      console.error('Error refreshing quotations:', err);
    }
  };

  // Clear period filter
  const clearPeriodFilter = () => {
    setPeriodFilter(null);
    // Remove period parameter from URL
    const url = new URL(window.location);
    url.searchParams.delete('period');
    window.history.replaceState({}, '', url);
  };

  if (selectedQuotation) {
    return (
      <SalesQuotationForm
        id={selectedQuotation}
        onClose={handleCloseForm}
        onNavigateRecord={handleNavigateRecord}
        currentIndex={currentIndex}
        totalCount={filtered.length}
        canNavigate={selectedQuotation !== 'new' && filtered.length > 1}
        onQuotationCreated={handleQuotationCreated}
      />
    );
  }

  return (
    <div className="py-8 px-2 max-w-7xl mx-auto">
      <div className="px-8 py-3" style={{ backgroundColor: '#F5FAF5', borderTopLeftRadius: '0.5rem', borderTopRightRadius: '0.5rem' }}>
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-xl font-bold text-green-900">Quotations</h2>
            <p className="text-xs text-green-900 mt-0.5">Manage all your sales quotations.</p>
            {/* Period Filter Indicator */}
            {periodFilter && (
              <div className="flex items-center mt-2">
                <span className="text-xs text-green-700 bg-green-100 px-2 py-1 rounded-md flex items-center">
                  Filtered by: {periodFilter === 'week' ? 'This Week' : periodFilter === 'month' ? 'This Month' : 'This Quarter'}
                  <button
                    onClick={clearPeriodFilter}
                    className="ml-2 hover:bg-green-200 rounded-full p-0.5"
                    title="Clear filter"
                  >
                    <X size={12} />
                  </button>
                </span>
              </div>
            )}
          </div>
          
          {/* Pagination Controls */}
          {!loading && !error && filtered.length > 0 && (
            <div className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className={`p-2 rounded-md border transition ${
                  currentPage === 1
                    ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'border-gray-300 bg-white text-gray-700 hover:bg-green-100'
                }`}
                title="Previous Page"
                style={{ color: currentPage === 1 ? '#9CA3AF' : config.SYSTEM_LIGHT_COLOR }}
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs text-green-900 px-2">
                {filtered.length === 0
                  ? '0'
                  : `${startIndex + 1} - ${Math.min(endIndex, filtered.length)}`}
                {' '}of {filtered.length}
              </span>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages || filtered.length === 0}
                className={`p-2 rounded-md border transition ${
                  currentPage === totalPages || filtered.length === 0
                    ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'border-gray-300 bg-white text-gray-700 hover:bg-green-100'
                }`}
                title="Next Page"
                style={{ color: currentPage === totalPages || filtered.length === 0 ? '#9CA3AF' : config.SYSTEM_LIGHT_COLOR }}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
        
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-3 w-full">
          {/* Search bar */}
          <div className="relative flex-1 max-w-xl">
            <input
              type="text"
              placeholder="Search..."
              className="pl-10 pr-3 py-2 w-full border border-gray-200 rounded-md bg-white text-gray-800 text-sm focus:ring-blue-500 focus:border-blue-500"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <path d="m21 21-4.35-4.35"></path>
            </svg>
          </div>
          
          {/* Import/Export icons */}
          <button
            className="p-2 rounded-md hover:bg-green-100 transition border border-green-900 bg-white"
            title="Import"
            style={{ color: '#00401F' }}
            onClick={handleImport}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7,10 12,15 17,10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
          </button>
          <button
            className="p-2 rounded-md hover:bg-green-100 transition border border-green-900 bg-white"
            title="Export"
            style={{ color: '#00401F' }}
            onClick={handleExport}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="17,8 12,3 7,8"></polyline>
              <line x1="12" y1="3" x2="12" y2="15"></line>
            </svg>
          </button>
          
          {/* Refresh button */}
          <button
            onClick={fetchQuotations}
            className="ml-2 px-4 py-2 font-semibold rounded-md flex items-center transition shadow hover:opacity-90 text-sm border border-green-900 bg-white"
            title="Refresh List"
            style={{ color: '#00401F' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
              <path d="M1 4v6h6"></path>
              <path d="M23 20v-6h-6"></path>
              <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"></path>
            </svg>
            Refresh
          </button>
          
          {/* Add button */}
          <button
            onClick={handleAdd}
            style={{ backgroundColor: '#00401F', color: 'white' }}
            className="ml-2 px-4 py-2 font-semibold rounded-md flex items-center transition shadow hover:opacity-90 text-sm"
            title="New Quotation"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
              <path d="M5 12h14"></path>
              <path d="M12 5v14"></path>
            </svg>
            New Quotation
          </button>
        </div>
      </div>
      
      <ListCard>
        {error && <div className="text-red-600 text-sm p-4">{error}</div>}
        {loading && <div className="text-gray-500 text-sm p-4">Loading quotations...</div>}
        {!loading && !error && (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr style={{ backgroundColor: '#F5FAF5' }} className="text-green-900">
                <th className="p-2 text-center font-semibold">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === paginatedQuotations.length && paginatedQuotations.length > 0}
                    onChange={handleSelectAll}
                  />
                </th>
                <th className="p-2 text-left font-semibold">Number</th>
                <th className="p-2 text-left font-semibold">Creation Date</th>
                <th className="p-2 text-left font-semibold">Customer</th>
                <th className="p-2 text-left font-semibold">Salesperson</th>
                <th className="p-2 text-left font-semibold">Study Title</th>
                <th className="p-2 text-right font-semibold">Total</th>
                <th className="p-2 text-center font-semibold">State</th>
              </tr>
            </thead>
            <tbody>
                {selectedIds.length > 0 && (
                  <button
                    className="bg-red-600 text-white px-3 py-1.5 rounded text-xs font-semibold hover:bg-red-700 transition-colors mb-2"
                    onClick={handleDeleteSelected}
                  >
                    Delete Selected ({selectedIds.length})
                  </button>
                )}
                {paginatedQuotations.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-4 text-center text-gray-500">
                      {quotations.length === 0 ? 'No quotations found' : 'No quotations match your search'}
                    </td>
                  </tr>
                ) : (
                  paginatedQuotations.map((q, idx) => (
                <tr
                      key={q.id || idx}
                  className="border-b last:border-b-0 hover:bg-green-50 cursor-pointer"
                      onClick={() => handleRowClick(q.id)}
                >
                      <td className="p-2 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(q.id)}
                          onChange={() => handleSelectRow(q.id)}
                          onClick={e => e.stopPropagation()}
                        />
                      </td>
                      <td className="p-2">{q.name || q.id}</td>
                      <td className="p-2">{q.date_order ? new Date(q.date_order).toLocaleDateString() : '-'}</td>
                      <td className="p-2">{q.partner_name || '-'}</td>
                      <td className="p-2">{q.user_name || '-'}</td>
                      <td className="p-2">{q.study_title || '-'}</td>
                      <td className="p-2 text-right">${(q.amount_total || 0).toLocaleString()}</td>
                  <td className="p-2 text-center">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${stateColors[getDisplayState(q.state)] || 'bg-gray-100 text-gray-700'}`}>
                          {getDisplayState(q.state) || 'Quotation'}
                        </span>
                  </td>
                </tr>
                  ))
                )}
            </tbody>
          </table>
        </div>
        )}
      </ListCard>
    </div>
  );
}

export default SalesQuotationList; 