import React, { useState, useEffect } from 'react';
import FormCard from '@/components/common/FormCard';
import ListCard from '@/components/common/ListCard';
import ListHeader from '@/components/common/ListHeader';
import { dynamicApi } from '@/services/dynamicApi';

function StatesList() {
  const [states, setStates] = useState([]);
  const [countries, setCountries] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newState, setNewState] = useState({ 
    name: '', 
    country_id: '', 
    active: true 
  });
  const [filter, setFilter] = useState('active'); // 'active' or 'inactive'
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch states from API
  const fetchStates = async () => {
    try {
      setLoading(true);
      const response = await dynamicApi.getAll('/masters/states', {
        params: {
          active_only: filter === 'active',
          search: search || undefined
        }
      });
      setStates(response.data || []);
      setError(null);
    } catch (err) {
      console.error('Error fetching states:', err);
      setError('Failed to load states');
    } finally {
      setLoading(false);
    }
  };

  // Fetch countries from API
  const fetchCountries = async () => {
    try {
      const response = await dynamicApi.getAll('/masters/countries');
      setCountries(response.data || []);
    } catch (err) {
      console.error('Error fetching countries:', err);
    }
  };

  // Load data on component mount
  useEffect(() => {
    fetchCountries();
  }, []);

  useEffect(() => {
    fetchStates();
  }, [filter, search]);

  // Filter states by search and active/inactive
  const filtered = states.filter(
    s =>
      (filter === 'active' ? s.active : !s.active) &&
      (s.name.toLowerCase().includes(search.toLowerCase()) ||
        (s.country_name && s.country_name.toLowerCase().includes(search.toLowerCase())) ||
        (s.country_code && s.country_code.toLowerCase().includes(search.toLowerCase())))
  );

  const handleSelect = (id) => {
    if (typeof id !== 'number') return;
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    const ids = filtered.map((s) => s.id).filter((id) => typeof id === 'number');
    if (selected.length === ids.length) setSelected([]);
    else setSelected(ids);
  };

  const handleToggleStatus = async (id) => {
    try {
      await dynamicApi.patch(`/masters/states/${id}/toggle`);
      // Refresh the states list
      fetchStates();
    } catch (err) {
      console.error('Error toggling state status:', err);
      setError('Failed to update state status');
    }
  };

  const handleAddState = async () => {
    // Enhanced validation
    if (!newState.name.trim()) {
      setError('State name is required');
      return;
    }
    
    if (!newState.country_id) {
      setError('Country is required');
      return;
    }
    
    const stateData = {
      name: newState.name.trim(),
      country_id: parseInt(newState.country_id),
      active: newState.active
    };
    
    console.log('Attempting to create state with data:', stateData);
    
    try {
      const response = await dynamicApi.create('/masters/states', stateData);
      console.log('State creation response:', response);
      
      setShowAddModal(false);
      setNewState({ name: '', country_id: '', active: true });
      fetchStates(); // Refresh the list
      setError(null); // Clear any previous errors
    } catch (err) {
      console.error('Error creating state:', err);
      console.error('Error details:', err.response?.data);
      setError(`Failed to create state: ${err.response?.data?.detail || err.message}`);
    }
  };

  const handleCountryChange = (countryId) => {
    setNewState(prev => ({ ...prev, country_id: Number(countryId) }));
  };

  // Update handleDeleteState to handle multiple deletions
  const handleDeleteState = async () => {
    if (selected.length === 0) return;
    if (!window.confirm(`Are you sure you want to delete ${selected.length} selected state(s)?`)) return;
    try {
      // Debug log to inspect selected
      console.log('Selected for delete:', selected);
      // Flatten, extract IDs if objects, and filter valid numbers
      const validIds = selected
        .flat()
        .map(id => (typeof id === 'object' && id !== null && 'id' in id ? id.id : id))
        .filter(id => typeof id === 'number' && !isNaN(id));
      for (const id of validIds) {
        await dynamicApi.delete(`/masters/states/${id}`);
      }
      setSelected([]);
      fetchStates(); // Refresh the list
    } catch (err) {
      console.error('Error deleting state(s):', err);
      setError('Failed to delete state(s)');
    }
  };

  // Updated getCountryDisplayName to always return a string
  const getCountryDisplayName = (country) => {
    if (!country) return '';
    if (typeof country.name === 'object' && country.name.en) {
      return String(country.name.en);
    }
    return String(country.name || country.code || 'Unknown');
  };

  // Updated getSelectedCountryCode to always return a string
  const getSelectedCountryCode = () => {
    if (!newState.country_id) return '';
    const selectedCountry = countries.find(c => c.id === Number(newState.country_id));
    return selectedCountry ? String(selectedCountry.code || '') : '';
  };

  // Add debug logs at the top of the component
  console.log('showAddModal:', showAddModal);
  console.log('countries:', countries);
  console.log('newState:', newState);
  console.log('getSelectedCountryCode:', getSelectedCountryCode());

  // Debug log for modal state
  console.log('Current showAddModal state:', showAddModal);

  // Add a debug log to inspect the structure of the first country
  if (countries && countries.length > 0) {
    console.log('Sample country object:', countries[0]);
  }

  // Test API connection
  const testApiConnection = async () => {
    try {
      console.log('Testing masters API connection...');
      const response = await dynamicApi.get('/masters/test');
      console.log('Masters API test response:', response);
      alert('Masters API is working! Check console for details.');
    } catch (error) {
      console.error('Masters API test failed:', error);
      alert(`Masters API test failed: ${error.message}`);
    }
  };

  // UI
  if (showAddModal) {
    return (
      <div 
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black bg-opacity-50"
        style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setShowAddModal(false);
          }
        }}
      >
        <div 
          className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 relative"
          style={{ zIndex: 10000 }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            className="absolute top-2 right-2 text-gray-400 hover:text-gray-700 text-xl"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowAddModal(false);
            }}
          >
            &times;
          </button>
          <h2 className="text-lg font-semibold mb-4">Add New State</h2>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">State Name</label>
            <input
              type="text"
              value={newState.name}
              onChange={e => setNewState(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded"
              placeholder="e.g. California"
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
            <select
              value={newState.country_id}
              onChange={e => setNewState(prev => ({ ...prev, country_id: Number(e.target.value) }))}
              className="w-full px-3 py-2 border border-gray-300 rounded"
            >
              <option value="">Select a country</option>
              {countries && countries.length > 0 && countries.map(country => (
                <option key={country.id} value={country.id}>
                  {country.name && country.name.en_US
                    ? country.name.en_US
                    : country.code
                      ? String(country.code)
                      : 'Unknown'}
                </option>
              ))}
            </select>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Country Code</label>
            <input
              type="text"
              value={(() => {
                if (!newState.country_id) return '';
                const selectedCountry = countries.find(c => c.id === Number(newState.country_id));
                return selectedCountry ? String(selectedCountry.code || '') : '';
              })()}
              className="w-full px-3 py-2 border border-gray-300 rounded bg-gray-50"
              readOnly
              placeholder="Will be populated automatically"
            />
          </div>
          <div className="mb-4 flex items-center">
            <input
              type="checkbox"
              checked={newState.active}
              onChange={e => setNewState(prev => ({ ...prev, active: e.target.checked }))}
              className="mr-2"
              id="active-toggle"
            />
            <label htmlFor="active-toggle" className="text-sm font-medium text-gray-700">Active</label>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <button
              className="px-4 py-2 bg-green-700 text-white rounded hover:bg-green-800 text-sm font-semibold"
              onClick={handleAddState}
              disabled={
                !newState.name.trim() ||
                !newState.country_id
              }
            >
              Save
            </button>
            <button
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-sm font-semibold"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setShowAddModal(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 w-full">
      {/* Debug indicator - remove this after testing */}
      {showAddModal && (
        <div className="mb-4 p-2 bg-yellow-100 border border-yellow-400 text-yellow-700 rounded text-sm">
          Modal should be visible! showAddModal: {String(showAddModal)}
        </div>
      )}
      
      {error && (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}
      
      <div className="mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">States</h2>
            <div className="text-sm text-gray-500 mt-1">Manage state master data.</div>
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
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 border">
                  <div className="py-1">
                    <button
                      className={`block w-full text-left px-4 py-2 text-sm ${filter === 'active' ? 'bg-green-100 text-green-700' : 'text-gray-700 hover:bg-gray-100'}`}
                      onClick={() => {
                        setFilter('active');
                        setShowFilterDropdown(false);
                      }}
                    >
                      Active States
                    </button>
                    <button
                      className={`block w-full text-left px-4 py-2 text-sm ${filter === 'inactive' ? 'bg-green-100 text-green-700' : 'text-gray-700 hover:bg-gray-100'}`}
                      onClick={() => {
                        setFilter('inactive');
                        setShowFilterDropdown(false);
                      }}
                    >
                      Inactive States
                    </button>
                  </div>
                </div>
              )}
            </div>
            {/* Delete Icon Button - only show if something is selected */}
            {selected.length > 0 && (
              <button
                className="p-2 rounded hover:bg-red-100 text-red-600"
                title="Delete Selected"
                onClick={handleDeleteState}
              >
                <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M6 7h12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3m2 0v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7h12z" /></svg>
              </button>
            )}
            <button
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-semibold"
              onClick={testApiConnection}
            >
              Test API
            </button>
            <button
              className="px-4 py-2 bg-green-700 text-white rounded hover:bg-green-800 text-sm font-semibold"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('Add State button clicked, current showAddModal:', showAddModal);
                setShowAddModal(true);
                console.log('Set showAddModal to true');
              }}
            >
              Add State
            </button>
          </div>
        </div>
        <div className="mt-4 max-w-xs">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search states..."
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
                  <th className="p-2 text-left font-semibold">State Name</th>
                  <th className="p-2 text-left font-semibold">Country</th>
                  <th className="p-2 text-left font-semibold">Country Code</th>
                  <th className="p-2 text-left font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((state, idx) => {
                  console.log('DEBUG: state row', state);
                  console.log('DEBUG: name', state.name, typeof state.name);
                  console.log('DEBUG: country_name', state.country_name, typeof state.country_name);
                  console.log('DEBUG: country_code', state.country_code, typeof state.country_code);
                  return (
                    <tr
                      key={state.id || idx}
                      className={`border-b hover:bg-green-50 cursor-pointer ${selected.includes(state.id) ? 'bg-green-100' : ''}`}
                    >
                      <td className="p-2">
                        <input
                          type="checkbox"
                          checked={selected.includes(state.id)}
                          onChange={() => handleSelect(state.id)}
                        />
                      </td>
                      <td className="p-2">{String(state.name || '')}</td>
                      <td className="p-2">{state.country_name && typeof state.country_name === 'object' && state.country_name.en_US ? state.country_name.en_US : String(state.country_name || 'N/A')}</td>
                      <td className="p-2 font-medium">{typeof state.country_code === 'object' ? JSON.stringify(state.country_code) : String(state.country_code || 'N/A')}</td>
                      <td className="p-2">
                        <button
                          onClick={() => handleToggleStatus(state.id)}
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold transition-colors focus:outline-none ${state.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}
                        >
                          <span className={`mr-2 w-2 h-2 rounded-full ${state.active ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                          {state.active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-4 text-gray-400 text-center">
                      {loading ? 'Loading...' : 'No records found.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </ListCard>
      </div>
    </div>
  );
}

export default StatesList; 