import React, { useState, useEffect } from 'react';
import FormCard from '@/components/common/FormCard';
import ListCard from '@/components/common/ListCard';
import ListHeader from '@/components/common/ListHeader';
import { dynamicApi } from '@/services/dynamicApi';

function CountriesList() {
  const [countries, setCountries] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCountry, setNewCountry] = useState({ code: '', name: '', active: true });
  const [filter, setFilter] = useState('active'); // 'active' or 'inactive'
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch countries from API
  const fetchCountries = async () => {
    try {
      setLoading(true);
      // Fetch all countries (both active and inactive)
      const response = await dynamicApi.getAll('/masters/countries?active_only=false');
      // Handle JSONB name field for display
      const data = (response.data || []).map(c => ({
        ...c,
        name: typeof c.name === 'object' ? (c.name.en || Object.values(c.name)[0] || c.code) : c.name,
        active: c.active !== undefined ? c.active : true // fallback if no active field
      }));
      setCountries(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching countries:', err);
      setError('Failed to load countries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCountries();
  }, []);

  // Filter countries by search and active/inactive
  const filtered = countries.filter(
    c =>
      (filter === 'active' ? c.active === true : c.active === false) &&
      (c.code.toLowerCase().includes(search.toLowerCase()) ||
        (c.name && c.name.toLowerCase().includes(search.toLowerCase())))
  );

  const handleSelect = (code) => {
    setSelected((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSelectAll = () => {
    if (selected.length === filtered.length) setSelected([]);
    else setSelected(filtered.map((c) => c.code));
  };

  // UI
  if (loading && countries.length === 0) {
    return (
      <div className="p-4 w-full">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-700"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 w-full">
      {error && (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}
      <div className="mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Countries</h2>
            <div className="text-sm text-gray-500 mt-1">Manage country master data.</div>
          </div>
          <div className="flex items-center gap-2">
            {/* Filter Icon & Dropdown */}
            <div className="relative">
              <button
                className="p-2 rounded hover:bg-gray-100 text-gray-600"
                title="Filter"
                onClick={() => setShowFilterDropdown(v => !v)}
              >
                <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M3 4a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2a1 1 0 0 1-.293.707l-6.414 6.414A1 1 0 0 0 14 14.414V19a1 1 0 0 1-1.447.894l-4-2A1 1 0 0 1 8 17v-2.586a1 1 0 0 0-.293-.707L1.293 6.707A1 1 0 0 1 1 6V4z" /></svg>
              </button>
              {showFilterDropdown && (
                <div className="absolute right-0 mt-2 w-32 bg-white border border-gray-200 rounded shadow z-10">
                  <button
                    className={`block w-full text-left px-4 py-2 text-sm ${filter === 'active' ? 'bg-green-50 text-green-700' : 'text-gray-700 hover:bg-gray-100'}`}
                    onClick={() => { setFilter('active'); setShowFilterDropdown(false); }}
                  >Active</button>
                  <button
                    className={`block w-full text-left px-4 py-2 text-sm ${filter === 'inactive' ? 'bg-green-50 text-green-700' : 'text-gray-700 hover:bg-gray-100'}`}
                    onClick={() => { setFilter('inactive'); setShowFilterDropdown(false); }}
                  >Inactive</button>
                </div>
              )}
            </div>
            {/* Import/Export placeholders */}
            <button className="p-2 rounded hover:bg-gray-100 text-gray-600" title="Import" disabled>
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 3v12m0 0l-4-4m4 4l4-4m-4 4V3" /></svg>
            </button>
            <button className="p-2 rounded hover:bg-gray-100 text-gray-600" title="Export" disabled>
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 21V9m0 0l-4 4m4-4l4 4m-4-4V21" /></svg>
            </button>
            <button
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-semibold ml-2"
              onClick={() => setShowAddModal(true)}
            >
              New Country
            </button>
          </div>
        </div>
        {/* Search bar */}
        <div className="mt-4 max-w-xs">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search countries..."
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>
      <div className="mt-2">
        <ListCard>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white text-gray-800 text-sm rounded-b-lg">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="p-2 text-left w-8">
                    <input
                      type="checkbox"
                      checked={selected.length === filtered.length && filtered.length > 0}
                      onChange={handleSelectAll}
                    />
                  </th>
                  <th className="p-2 text-left font-semibold">Country Code</th>
                  <th className="p-2 text-left font-semibold">Country Name</th>
                  <th className="p-2 text-left font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((country) => (
                  <tr
                    key={country.code}
                    className={`border-b hover:bg-green-50 cursor-pointer ${selected.includes(country.code) ? 'bg-green-100' : ''}`}
                  >
                    <td className="p-2">
                      <input
                        type="checkbox"
                        checked={selected.includes(country.code)}
                        onChange={() => handleSelect(country.code)}
                      />
                    </td>
                    <td className="p-2 font-medium">{country.code}</td>
                    <td className="p-2">{country.name}</td>
                    <td className="p-2">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold transition-colors focus:outline-none ${country.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        <span className={`mr-2 w-2 h-2 rounded-full ${country.active ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                        {country.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-4 text-gray-400 text-center">No records found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </ListCard>
      </div>
      {/* Add Country Modal (remains as placeholder, not connected to backend) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 relative">
            <button
              className="absolute top-2 right-2 text-gray-400 hover:text-gray-700 text-xl"
              onClick={() => setShowAddModal(false)}
            >
              &times;
            </button>
            <h2 className="text-lg font-semibold mb-4">Add New Country</h2>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Country Code</label>
              <input
                type="text"
                value={newCountry.code}
                onChange={e => setNewCountry(nc => ({ ...nc, code: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded"
                maxLength={2}
                placeholder="e.g. US"
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Country Name</label>
              <input
                type="text"
                value={newCountry.name}
                onChange={e => setNewCountry(nc => ({ ...nc, name: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded"
                placeholder="e.g. United States"
              />
            </div>
            <div className="mb-4 flex items-center">
              <input
                type="checkbox"
                checked={newCountry.active}
                onChange={e => setNewCountry(nc => ({ ...nc, active: e.target.checked }))}
                className="mr-2"
                id="active-toggle"
              />
              <label htmlFor="active-toggle" className="text-sm font-medium text-gray-700">Active</label>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                className="px-4 py-2 bg-green-700 text-white rounded hover:bg-green-800 text-sm font-semibold"
                onClick={() => setShowAddModal(false)}
              >
                Save
              </button>
              <button
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-sm font-semibold"
                onClick={() => setShowAddModal(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CountriesList; 