import React, { useState, useEffect } from 'react';
import FormCard from '@/components/common/FormCard';
import api from '@/services/api';

// Domain Filter Modal Component
function DomainFilterModal({ domainOptions, onSave, onClose }) {
  const [selectedField, setSelectedField] = useState('');
  const [selectedOperator, setSelectedOperator] = useState('=');
  const [selectedValue, setSelectedValue] = useState('');
  const [availableValues, setAvailableValues] = useState([]);

  const operators = [
    { value: '=', label: 'equals' },
    { value: '!=', label: 'not equals' },
    { value: 'in', label: 'in' },
    { value: 'not in', label: 'not in' },
    { value: 'like', label: 'contains' },
    { value: 'not like', label: 'not contains' }
  ];

  useEffect(() => {
    console.log('DEBUG: selectedField changed to:', selectedField);
    console.log('DEBUG: domainOptions:', domainOptions);
    if (selectedField) {
      const field = domainOptions.find(opt => opt.field === selectedField);
      console.log('DEBUG: found field:', field);
      if (field) {
        console.log('DEBUG: setting availableValues to:', field.values);
        setAvailableValues(field.values || []);
      }
    } else {
      setAvailableValues([]);
    }
  }, [selectedField, domainOptions]);

  const handleSave = () => {
    if (!selectedField || !selectedValue) {
      alert('Please select both field and value');
      return;
    }

    const field = domainOptions.find(opt => opt.field === selectedField);
    const filter = {
      field: selectedField,
      field_label: field ? field.label : selectedField,
      operator: selectedOperator,
      value: selectedValue
    };

    onSave(filter);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold text-gray-900">Add Domain Filter</h3>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      
      <div className="space-y-6">
        {/* Field Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Field</label>
          <select
            value={selectedField}
            onChange={(e) => setSelectedField(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select Field</option>
            {domainOptions.map(option => (
              <option key={option.field} value={option.field}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Operator Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Operator</label>
          <select
            value={selectedOperator}
            onChange={(e) => setSelectedOperator(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {operators.map(operator => (
              <option key={operator.value} value={operator.value}>
                {operator.label}
              </option>
            ))}
          </select>
        </div>

        {/* Value Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Value</label>
          {console.log('DEBUG: availableValues in render:', availableValues)}
          {availableValues.length > 0 ? (
            <select
              value={selectedValue}
              onChange={(e) => setSelectedValue(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select Value</option>
              {availableValues.map(value => {
                // Handle both string values and object values with id/name
                if (typeof value === 'object' && value.id !== undefined) {
                  return (
                    <option key={value.id} value={value.id}>
                      {value.name}
                    </option>
                  );
                } else {
                  return (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  );
                }
              })}
            </select>
          ) : (
            <input
              type="text"
              value={selectedValue}
              onChange={(e) => setSelectedValue(e.target.value)}
              placeholder="Enter value"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end space-x-3 mt-8 pt-6 border-t">
        <button
          onClick={onClose}
          className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Add Filter
        </button>
      </div>
    </div>
  );
}

function getInitials(name) {
  if (!name) return '';
  return name.split(' ').map(n => n[0]).join('').toUpperCase();
}

function CrmTeamsForm({ team, onClose, onSave }) {
  const [formData, setFormData] = useState({
    name: { en_US: '' },
    team_lead_id: '',
    // company_id: '', // Not needed - automatically set to tenant_id
    active: true,
    // Module configuration fields
    handle_quotations: true,
    handle_pipeline: true,
    handle_leads: true,
    // Assignment rules fields
    assignment_domain: 'Match all records',
    assigned_leads_count: 0,
    total_leads_count: 0,
    skip_auto_assignment: false
  });

  const [memberFormData, setMemberFormData] = useState({
    user_id: '',
    skip_auto_assignment: false,
    leads_count: 0,
    max_leads: 30,
    domain_rules: '[]'
  });
  
  const [users, setUsers] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [domainOptions, setDomainOptions] = useState([]);
  const [domainFilters, setDomainFilters] = useState([]);
  const [showDomainModal, setShowDomainModal] = useState(false);

  // Debug modal state changes
  useEffect(() => {
    console.log('DEBUG: Add Member Modal state changed to:', showAddMemberModal);
  }, [showAddMemberModal]);

  useEffect(() => {
    console.log('DEBUG: Domain Modal state changed to:', showDomainModal);
  }, [showDomainModal]);
  // const [companies, setCompanies] = useState([]); // Not needed - using tenant_id automatically
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Load initial data if editing
  useEffect(() => {
    if (team) {
      // Handle team.name which could be a string or object
      let teamName = { en_US: '' };
      if (typeof team.name === 'string') {
        teamName = { en_US: team.name };
      } else if (team.name && typeof team.name === 'object') {
        teamName = team.name;
      }
      
      setFormData({
        name: teamName,
        team_lead_id: team.team_lead_id || '',
        // company_id: team.company_id || '', // Not needed - automatically set to tenant_id
        active: team.active !== undefined ? team.active : true,
        // Module configuration fields
        handle_quotations: team.handle_quotations !== undefined ? team.handle_quotations : true,
        handle_pipeline: team.handle_pipeline !== undefined ? team.handle_pipeline : true,
        handle_leads: team.handle_leads !== undefined ? team.handle_leads : true,
        // Assignment rules fields
        assignment_domain: team.assignment_domain || 'Match all records',
        assigned_leads_count: team.assigned_leads_count || 0,
        total_leads_count: team.total_leads_count || 0,
        skip_auto_assignment: team.skip_auto_assignment !== undefined ? team.skip_auto_assignment : false
      });
    }
  }, [team]);

  // Load users and companies for dropdowns
  useEffect(() => {
    const loadDropdownData = async () => {
      setIsLoading(true);
      try {
        // Load users
        try {
          const usersRes = await api.get('/crm/sys/users');
          setUsers(usersRes.data);
        } catch (err) {
          console.error('Failed to load users:', err);
        }

        // Load team members if editing
        if (team) {
          try {
            console.log('DEBUG: Loading team members for team:', team.id, 'type:', typeof team.id);
            const membersRes = await api.get(`/crm/team-members/${team.id}`);
            setTeamMembers(membersRes.data);
          } catch (err) {
            console.error('Failed to load team members:', err);
            setTeamMembers([]);
          }
        }

        // Load domain options
        try {
          console.log('DEBUG: Loading domain options...');
          const domainRes = await api.get('/crm/teams/domain-options');
          console.log('DEBUG: Domain options response:', domainRes.data);
          setDomainOptions(domainRes.data.domain_options);
        } catch (err) {
          console.error('Failed to load domain options:', err);
          setDomainOptions([]);
        }

        // Load companies (partners with is_company=true) - COMMENTED OUT
        // Not needed since company_id is automatically set to tenant_id
        /*
        try {
          const companiesRes = await api.get('/crm/partners');
          const companiesData = companiesRes.data;
          // Filter to only show companies (is_company=true)
          const companiesOnly = companiesData.filter(company => company.is_company === true);
          setCompanies(companiesOnly);
        } catch (err) {
          console.warn('Failed to load companies:', err);
          setCompanies([]);
        }
        
        // Filter to only show companies (is_company=true)
        const companiesOnly = companiesData.filter(company => company.is_company === true);
        setCompanies(companiesOnly);
        */
      } catch (err) {
        console.error('Failed to load dropdown data:', err);
        setError('Failed to load form data');
      } finally {
        setIsLoading(false);
      }
    };

    loadDropdownData();
  }, [team]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleNameChange = (value) => {
    setFormData(prev => ({
      ...prev,
      name: { en_US: value }
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      let savedTeam;
      if (team) {
        const response = await api.put(`/crm/teams/${team.id}`, formData);
        savedTeam = response.data;
      } else {
        const response = await api.post('/crm/teams/', formData);
        savedTeam = response.data;
      }

      console.log('Team saved successfully:', savedTeam);
      
      if (onSave) {
        onSave(savedTeam);
      }
      onClose();
    } catch (err) {
      console.error('Error saving team:', err);
      setError(err.response?.data?.detail || err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!team || !confirm('Are you sure you want to delete this team?')) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await api.delete(`/crm/teams/${team.id}`);

      console.log('Team deleted successfully');
      if (onSave) {
        onSave(null); // Signal deletion
      }
      onClose();
    } catch (err) {
      console.error('Error deleting team:', err);
      setError(err.response?.data?.detail || err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddMember = async () => {
    if (!team || !memberFormData.user_id) return;

    try {
      const response = await api.post('/crm/team-members/', {
        team_id: team.id,
        user_id: memberFormData.user_id,
        skip_auto_assignment: memberFormData.skip_auto_assignment,
        leads_count: memberFormData.leads_count,
        max_leads: memberFormData.max_leads,
        domain_rules: memberFormData.domain_rules
      });
      
      // Add the new member to the list
      setTeamMembers(prev => [...prev, response.data]);
      setShowAddMemberModal(false);
      
      // Reset form data
      setMemberFormData({
        user_id: '',
        skip_auto_assignment: false,
        leads_count: 0,
        max_leads: 30,
        domain_rules: '[]'
      });
    } catch (err) {
      console.error('Error adding team member:', err);
      setError(err.response?.data?.detail || err.message);
    }
  };

  const handleMemberInputChange = (field, value) => {
    setMemberFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleRemoveMember = async (memberId) => {
    if (!confirm('Are you sure you want to remove this member from the team?')) {
      return;
    }

    try {
      await api.delete(`/crm/team-members/${memberId}`);
      
      // Remove the member from the list
      setTeamMembers(prev => prev.filter(member => member.id !== memberId));
    } catch (err) {
      console.error('Error removing team member:', err);
      setError(err.response?.data?.detail || err.message);
    }
  };

  const handleAddDomainFilter = () => {
    console.log('DEBUG: handleAddDomainFilter called');
    console.log('DEBUG: domainOptions:', domainOptions);
    setShowDomainModal(true);
  };

  const handleRemoveDomainFilter = (index) => {
    setDomainFilters(prev => prev.filter((_, i) => i !== index));
  };

  const handleSaveDomainFilter = (filter) => {
    setDomainFilters(prev => [...prev, filter]);
    setShowDomainModal(false);
  };

  if (isLoading) {
    return (
      <div className="p-4">
        <div className="flex items-center justify-center h-32">
          <div className="text-gray-500">Loading...</div>
        </div>
      </div>
    );
  }

  // Add error boundary for component
  if (error) {
    return (
      <div className="p-4">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="text-lg font-medium text-red-800 mb-2">Something went wrong</h3>
          <p className="text-red-700 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
          >
            Refresh Page
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4">
      {/* Top row: Back to Teams (left), Save/Delete buttons (right) */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={onClose}
          className="px-3 py-1.5 text-sm bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors"
        >
          &larr; Back to Teams
        </button>
        <div className="flex gap-2">
          {team && (
            <button
              onClick={handleDelete}
              disabled={isSubmitting}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium disabled:opacity-50"
            >
              {isSubmitting ? 'Deleting...' : 'Delete Team'}
            </button>
          )}
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {/* Main Form Content */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <form onSubmit={(e) => {
          if (showAddMemberModal || showDomainModal) {
            e.preventDefault();
            return;
          }
          handleSubmit(e);
        }}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-6">
            {/* Team Details */}
            <div>
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wide">Team Details</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Team Name *</label>
                    <input
                      type="text"
                      value={formData.name.en_US || ''}
                      onChange={(e) => handleNameChange(e.target.value)}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter team name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Team Leader</label>
                    <select
                      value={formData.team_lead_id}
                      onChange={(e) => handleInputChange('team_lead_id', e.target.value ? parseInt(e.target.value) : null)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select Team Leader</option>
                      {users.map(user => (
                        <option key={user.id} value={user.id}>
                          {user.username} ({user.email})
                        </option>
                      ))}
                    </select>
                  </div>
                  {/* Company dropdown - COMMENTED OUT
                  Not needed since company_id is automatically set to tenant_id
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
                    <select
                      value={formData.company_id}
                      onChange={(e) => handleInputChange('company_id', e.target.value ? parseInt(e.target.value) : null)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select Company</option>
                      {companies.map(company => (
                        <option key={company.id} value={company.id}>
                          {company.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  */}
                  <div>
                    <label className="flex items-center">
                      <input 
                        type="checkbox" 
                        checked={formData.active} 
                        onChange={(e) => handleInputChange('active', e.target.checked)}
                        className="mr-2 h-4 w-4 text-blue-600" 
                      />
                      <span className="text-sm text-gray-700">Active</span>
                    </label>
                  </div>
                  
                  {/* Module Configuration */}
                  <div className="mt-6">
                    <h4 className="text-sm font-medium text-gray-700 mb-3">Module Configuration</h4>
                    <div className="space-y-2">
                      <div className="flex items-center">
                        <input 
                          type="checkbox" 
                          checked={formData.handle_quotations} 
                          onChange={(e) => handleInputChange('handle_quotations', e.target.checked)}
                          className="mr-2 h-4 w-4 text-purple-600" 
                        />
                        <span className="text-sm text-gray-700">Quotations ?</span>
                      </div>
                      <div className="flex items-center">
                        <input 
                          type="checkbox" 
                          checked={formData.handle_pipeline} 
                          onChange={(e) => handleInputChange('handle_pipeline', e.target.checked)}
                          className="mr-2 h-4 w-4 text-purple-600" 
                        />
                        <span className="text-sm text-gray-700">Pipeline ?</span>
                      </div>
                      <div className="flex items-center">
                        <input 
                          type="checkbox" 
                          checked={formData.handle_leads} 
                          onChange={(e) => handleInputChange('handle_leads', e.target.checked)}
                          className="mr-2 h-4 w-4 text-purple-600" 
                        />
                        <span className="text-sm text-gray-700">Leads ?</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Assignment Rules */}
            <div className="p-4 bg-purple-50 rounded-lg">
              <h4 className="text-sm font-medium text-purple-700 mb-3">ASSIGNMENT RULES</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <span className="text-sm text-gray-700">Domain?</span>
                    <span className="ml-1 text-gray-400">?</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-gray-900">
                      {domainFilters.length > 0 ? `${domainFilters.length} filter(s)` : 'Match all records'}
                    </div>
                    <div className="text-xs text-gray-500 flex items-center">
                      <span>{formData.assigned_leads_count || 0} RECORD(S)</span>
                      <button className="ml-1 text-gray-400 hover:text-gray-600">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <button 
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      console.log('DEBUG: ADD FILTER button clicked');
                      handleAddDomainFilter();
                    }}
                    className="ml-2 px-2 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700"
                  >
                    ADD FILTER
                  </button>
                </div>
                
                {/* Domain Filters List */}
                {domainFilters.length > 0 && (
                  <div className="space-y-2">
                    {domainFilters.map((filter, index) => {
                      // Get the display value (name for foreign keys, value for strings)
                      let displayValue = filter.value;
                      if (filter.field === 'state_id' || filter.field === 'country_id') {
                        const field = domainOptions.find(opt => opt.field === filter.field);
                        if (field && field.values) {
                          const valueObj = field.values.find(v => v.id == filter.value);
                          if (valueObj) {
                            displayValue = valueObj.name;
                          }
                        }
                      }
                      
                      return (
                        <div key={index} className="flex items-center justify-between p-2 bg-white rounded border">
                          <div className="text-sm text-gray-700">
                            <span className="font-medium">{filter.field_label}:</span> {filter.operator} {displayValue}
                          </div>
                          <button
                            onClick={() => handleRemoveDomainFilter(index)}
                            className="text-red-600 hover:text-red-800 text-xs"
                          >
                            Remove
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <span className="text-sm text-gray-700">Assigned Leads Count?</span>
                    <span className="ml-1 text-gray-400">?</span>
                  </div>
                  <div className="text-sm font-medium text-gray-900">
                    {formData.assigned_leads_count} / {formData.total_leads_count}
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <span className="text-sm text-gray-700">Skip auto assignment?</span>
                    <span className="ml-1 text-gray-400">?</span>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={formData.skip_auto_assignment} 
                    onChange={(e) => handleInputChange('skip_auto_assignment', e.target.checked)}
                    className="h-4 w-4 text-purple-600" 
                  />
                </div>
              </div>
            </div>
            
          </div>
        </form>
      </div>

      {/* Members Section - Full Width */}
      <div className="mt-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Members</h3>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('DEBUG: Opening modal');
                setShowAddMemberModal(true);
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              ADD
            </button>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            {teamMembers.map((member) => (
              <div key={member.id} className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                      <span className="text-gray-600 font-semibold">
                        {member.user_name ? member.user_name.charAt(0).toUpperCase() : 'U'}
                      </span>
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">{member.user_name || 'Unknown User'}</div>
                      <div className="text-sm text-gray-500">{member.user_email || 'No email'}</div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-sm text-gray-600">
                      <div>Leads (30 days): {member.leads_count || 0} / {member.max_leads || 30}</div>
                      <div>Skip Auto: {member.skip_auto_assignment ? 'Yes' : 'No'}</div>
                    </div>
                    <button
                      onClick={() => handleRemoveMember(member.id)}
                      className="text-red-600 hover:text-red-800 text-sm font-medium mt-1"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
            
            {teamMembers.length === 0 && (
              <div className="col-span-2 text-center py-8 text-gray-500">
                No members added yet. Click "ADD" to add team members.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Domain Filter Modal */}
      {showDomainModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <div 
            className="bg-white rounded-lg p-6 w-[500px] max-h-[80vh] overflow-y-auto"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            {console.log('DEBUG: Rendering domain modal, domainOptions:', domainOptions)}
            <DomainFilterModal 
              domainOptions={domainOptions}
              onSave={handleSaveDomainFilter}
              onClose={() => setShowDomainModal(false)}
            />
          </div>
        </div>
      )}

      {/* Create Sales Team Members Modal */}
      {showAddMemberModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <div 
            className="bg-white rounded-lg p-6 w-[600px] max-h-[80vh] overflow-y-auto"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-gray-900">Create Sales Team Members</h3>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('DEBUG: Closing modal');
                  setShowAddMemberModal(false);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="space-y-6">
              {/* Salesperson Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Salesperson?</label>
                <select
                  value={memberFormData.user_id}
                  onChange={(e) => handleMemberInputChange('user_id', e.target.value ? parseInt(e.target.value) : '')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Salesperson</option>
                  {users
                    .filter(user => !teamMembers.some(member => member.user_id === user.id))
                    .map(user => (
                      <option key={user.id} value={user.id}>
                        {user.username} ({user.email})
                      </option>
                    ))}
                </select>
              </div>

              {/* Skip Auto Assignment and Leads Count */}
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <input 
                    type="checkbox" 
                    checked={memberFormData.skip_auto_assignment} 
                    onChange={(e) => handleMemberInputChange('skip_auto_assignment', e.target.checked)}
                    className="mr-2 h-4 w-4 text-blue-600" 
                  />
                  <span className="text-sm text-gray-700">Skip auto assignment?</span>
                </div>
                <div className="text-sm text-gray-600">
                  <span className="font-medium">Leads (30 days)?</span> {memberFormData.leads_count} / {memberFormData.max_leads} (max)
                </div>
              </div>

              {/* Domain Section */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Domain?</label>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-900">Match all records</span>
                  <button className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 flex items-center">
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    ADD FILTER
                  </button>
                </div>
                
                {/* Code Editor */}
                <div className="bg-gray-800 text-green-400 p-3 rounded-md font-mono text-sm mb-2">
                  <pre>{memberFormData.domain_rules}</pre>
                </div>
                
                {/* Record Count */}
                <div className="flex items-center text-sm text-gray-500">
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                  <span>40 RECORD(S)</span>
                  <button className="ml-2 text-gray-400 hover:text-gray-600">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 mt-8 pt-6 border-t">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('DEBUG: Discarding modal');
                  setShowAddMemberModal(false);
                }}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                DISCARD
              </button>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('DEBUG: Saving member');
                  handleAddMember();
                }}
                disabled={!memberFormData.user_id}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                SAVE & CLOSE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CrmTeamsForm; 