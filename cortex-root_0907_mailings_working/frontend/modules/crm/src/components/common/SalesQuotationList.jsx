import React, { useState, useEffect } from 'react';
import ListHeader from '@/components/common/ListHeader';
import ListCard from '@/components/common/ListCard';
import SalesQuotationForm from './SalesQuotationForm';

const statusColors = {
  'Quotation': 'bg-blue-100 text-blue-800',
  'Quotation Sent': 'bg-yellow-100 text-yellow-800',
  'Sales Order': 'bg-green-100 text-green-800',
  'Draft': 'bg-gray-100 text-gray-700',
};

function SalesQuotationList() {
  const [search, setSearch] = useState('');
  const [selectedQuotation, setSelectedQuotation] = useState(null); // null | 'new' | quotation number
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch quotations from backend
  useEffect(() => {
    async function fetchQuotations() {
      try {
        setLoading(true);
        const res = await fetch('/api/crm/sale_orders');
        if (!res.ok) throw new Error('Failed to fetch quotations');
        const data = await res.json();
        setQuotations(data);
      } catch (err) {
        setError('Failed to load quotations');
        console.error('Error fetching quotations:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchQuotations();
  }, []);

  const filtered = quotations.filter(q =>
    (q.partner_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (q.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (q.study_title || '').toLowerCase().includes(search.toLowerCase())
  );

  // Placeholder handlers for import/export/groupBy
  const handleImport = () => {};
  const handleExport = () => {};
  const handleGroupByChange = () => {};
  const handleAdd = () => setSelectedQuotation('new');
  const handleRowClick = (id) => setSelectedQuotation(id);

  if (selectedQuotation) {
    return (
      <SalesQuotationForm
        id={selectedQuotation}
        onClose={() => setSelectedQuotation(null)}
      />
    );
  }

  return (
    <div className="py-8 px-2 max-w-7xl mx-auto">
      <ListHeader
        title="Quotations"
        subtitle="Manage all your sales quotations."
        searchValue={search}
        onSearchChange={e => setSearch(e.target.value)}
        onImport={handleImport}
        onExport={handleExport}
        groupByValue={''}
        onGroupByChange={handleGroupByChange}
        groupByOptions={[]}
        onAdd={handleAdd}
        addLabel="New Quotation"
      />
      <ListCard>
        {error && <div className="text-red-600 text-sm p-4">{error}</div>}
        {loading && <div className="text-gray-500 text-sm p-4">Loading quotations...</div>}
        {!loading && !error && (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr style={{ backgroundColor: '#F5FAF5' }} className="text-green-900">
                <th className="p-2 text-left font-semibold">Number</th>
                <th className="p-2 text-left font-semibold">Creation Date</th>
                <th className="p-2 text-left font-semibold">Customer</th>
                <th className="p-2 text-left font-semibold">Salesperson</th>
                <th className="p-2 text-left font-semibold">Study Title</th>
                <th className="p-2 text-right font-semibold">Total</th>
                <th className="p-2 text-center font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-4 text-center text-gray-500">
                      {quotations.length === 0 ? 'No quotations found' : 'No quotations match your search'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((q, idx) => (
                <tr
                      key={q.id || idx}
                  className="border-b last:border-b-0 hover:bg-green-50 cursor-pointer"
                      onClick={() => handleRowClick(q.id)}
                >
                      <td className="p-2">{q.name || q.id}</td>
                      <td className="p-2">{q.date_order ? new Date(q.date_order).toLocaleDateString() : '-'}</td>
                      <td className="p-2">{q.partner_name || '-'}</td>
                      <td className="p-2">{q.user_name || '-'}</td>
                      <td className="p-2">{q.study_title || '-'}</td>
                      <td className="p-2 text-right">${(q.amount_total || 0).toLocaleString()}</td>
                  <td className="p-2 text-center">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${statusColors[q.state] || 'bg-gray-100 text-gray-700'}`}>
                          {q.state || 'Draft'}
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