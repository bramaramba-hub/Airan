import React, { useState } from 'react';
import FormCard from '@/components/common/FormCard';

function getInitials(name) {
  if (!name) return '';
  return name.split(' ').map(n => n[0]).join('').toUpperCase();
}

const mockSalespersons = [
  { name: 'Mitchell Admin', email: 'admin@yourcompany.com', leads: 7, avatar: 'https://randomuser.me/api/portraits/men/1.jpg' },
  { name: 'Paul Williams', email: 'paul@demo.com', leads: 0, avatar: null },
  { name: 'Walter Horton', email: 'walter@demo.com', leads: 1, avatar: null },
];

function CrmTeamsForm({ team, onClose }) {
  if (!team) return null;
  
  const [formData, setFormData] = useState({
    name: team.name,
    teamLead: team.teamLead,
    email: team.email,
    acceptEmailsFrom: team.acceptEmailsFrom,
    company: team.company,
    invoicingTarget: team.invoicingTarget,
    domain: team.domain,
    assignedLeadsMax: team.assignedLeadsMax,
    skipAutoAssignment: team.skipAutoAssignment,
    quotations: team.quotations,
    pipeline: team.pipeline,
    leads: team.leads,
    members: team.members || mockSalespersons
  });
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMember, setNewMember] = useState({
    salesperson: '',
    skipAutoAssignment: false,
    leads: 0,
    domain: 'all records',
  });

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = () => {
    // Here you would typically save the data to backend
    console.log('Saving team data:', formData);
    onClose();
  };

  const handleAddMember = () => {
    setFormData(prev => ({
      ...prev,
      members: [
        ...prev.members,
        {
          name: newMember.salesperson,
          email: mockSalespersons.find(s => s.name === newMember.salesperson)?.email || '',
          leads: newMember.leads,
          avatar: null,
        }
      ]
    }));
    setShowAddModal(false);
    setNewMember({ salesperson: '', skipAutoAssignment: false, leads: 0, domain: 'all records' });
  };

  return (
    <div className="p-4">
      {/* Top row: Back to Teams (left), Save button (right) */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={onClose}
          className="px-3 py-1.5 text-sm bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors"
        >
          &larr; Back to Teams
        </button>
        <button
          onClick={handleSave}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          Save Changes
        </button>
      </div>

      {/* Main Form Content */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-6">
          {/* Team Details */}
          <div>
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wide">Team Details</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Team Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Team Leader</label>
                  <input
                    type="text"
                    value={formData.teamLead}
                    onChange={(e) => handleInputChange('teamLead', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email Alias</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Accept Emails From</label>
                  <select
                    value={formData.acceptEmailsFrom}
                    onChange={(e) => handleInputChange('acceptEmailsFrom', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="Everyone">Everyone</option>
                    <option value="Team Members Only">Team Members Only</option>
                    <option value="Specific Domains">Specific Domains</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
                  <input
                    type="text"
                    value={formData.company}
                    onChange={(e) => handleInputChange('company', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Invoicing Target ($/Month)</label>
                  <input
                    type="number"
                    value={formData.invoicingTarget}
                    onChange={(e) => handleInputChange('invoicingTarget', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
            
            <div className="mt-6">
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Permissions</h4>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input 
                    type="checkbox" 
                    checked={formData.quotations} 
                    onChange={(e) => handleInputChange('quotations', e.target.checked)}
                    className="mr-2 h-4 w-4 text-blue-600" 
                  />
                  <span className="text-sm text-gray-700">Quotations</span>
                </label>
                <label className="flex items-center">
                  <input 
                    type="checkbox" 
                    checked={formData.pipeline} 
                    onChange={(e) => handleInputChange('pipeline', e.target.checked)}
                    className="mr-2 h-4 w-4 text-blue-600" 
                  />
                  <span className="text-sm text-gray-700">Pipeline</span>
                </label>
                <label className="flex items-center">
                  <input 
                    type="checkbox" 
                    checked={formData.leads} 
                    onChange={(e) => handleInputChange('leads', e.target.checked)}
                    className="mr-2 h-4 w-4 text-blue-600" 
                  />
                  <span className="text-sm text-gray-700">Leads</span>
                </label>
              </div>
            </div>
          </div>

          {/* Assignment Rules */}
          <div>
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wide">Assignment Rules</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Domain</label>
                  <select
                    value={formData.domain}
                    onChange={(e) => handleInputChange('domain', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all records">All Records</option>
                    <option value="specific domains">Specific Domains</option>
                    <option value="company based">Company Based</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Max Assigned Leads</label>
                  <input
                    type="number"
                    value={formData.assignedLeadsMax}
                    onChange={(e) => handleInputChange('assignedLeadsMax', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div className="pt-2">
                  <label className="flex items-center">
                    <input 
                      type="checkbox" 
                      checked={formData.skipAutoAssignment} 
                      onChange={(e) => handleInputChange('skipAutoAssignment', e.target.checked)}
                      className="mr-2 h-4 w-4 text-blue-600" 
                    />
                    <span className="text-sm text-gray-700">Skip auto assignment</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Members Section */}
        <div className="border-t border-gray-200 pt-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">Team Members</h3>
            <button
              className="text-xs font-semibold text-indigo-700 hover:underline"
              onClick={() => setShowAddModal(true)}
            >
              ADD
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {formData.members && formData.members.length > 0 ? (
              formData.members.map((member, i) => (
                <div key={i} className="flex border rounded p-3 items-center gap-4 bg-white">
                  {member.avatar ? (
                    <img src={member.avatar} alt={member.name} className="w-12 h-12 rounded-full object-cover" />
                  ) : (
                    <div className="w-12 h-12 rounded bg-blue-700 flex items-center justify-center text-white text-xl font-bold">
                      {getInitials(member.name)}
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="font-semibold text-gray-900">{member.name}</div>
                    <div className="flex items-center text-sm text-gray-600">
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 12a4 4 0 01-8 0m8 0V8a4 4 0 00-8 0v4m8 0a4 4 0 01-8 0m8 0V8a4 4 0 00-8 0v4" /></svg>
                      {member.email}
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-xs text-gray-500 mb-1">Leads (30 days)</span>
                    <div className="flex items-center gap-1">
                      <svg width="40" height="24" viewBox="0 0 40 24">
                        <path d="M4 20a16 16 0 0 1 32 0" fill="none" stroke="#ddd" strokeWidth="4" />
                        <path d="M4 20a16 16 0 0 1 32 0" fill="none" stroke="#1976d2" strokeWidth="4" strokeDasharray={Math.max(0, Math.min(1, member.leads / 10)) * 50 + ' 100'} />
                      </svg>
                      <span className="text-lg font-semibold text-gray-700">{member.leads}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-sm text-gray-500 italic">No members assigned to this team.</div>
            )}
          </div>
        </div>
      </div>

      {/* Add Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6 relative">
            <button
              className="absolute top-2 right-2 text-gray-400 hover:text-gray-700 text-xl"
              onClick={() => setShowAddModal(false)}
            >
              &times;
            </button>
            <h2 className="text-lg font-semibold mb-4">Create Sales Team Members</h2>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Salesperson</label>
              <select
                value={newMember.salesperson}
                onChange={e => setNewMember(nm => ({ ...nm, salesperson: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="">Select Salesperson</option>
                {mockSalespersons.map((s, i) => (
                  <option key={i} value={s.name}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="mb-4 flex items-center">
              <input
                type="checkbox"
                checked={newMember.skipAutoAssignment}
                onChange={e => setNewMember(nm => ({ ...nm, skipAutoAssignment: e.target.checked }))}
                className="mr-2"
              />
              <label className="text-sm font-medium text-gray-700">Skip auto assignment?</label>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Leads (30 days)</label>
              <input
                type="number"
                value={newMember.leads}
                onChange={e => setNewMember(nm => ({ ...nm, leads: Number(e.target.value) }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                min={0}
                max={30}
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Domain</label>
              <select
                value={newMember.domain}
                onChange={e => setNewMember(nm => ({ ...nm, domain: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="all records">All Records</option>
                <option value="specific domains">Specific Domains</option>
                <option value="company based">Company Based</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                className="px-4 py-2 bg-green-700 text-white rounded hover:bg-green-800 text-sm font-semibold"
                onClick={handleAddMember}
                disabled={!newMember.salesperson}
              >
                Save & Close
              </button>
              <button
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-sm font-semibold"
                onClick={() => setShowAddModal(false)}
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CrmTeamsForm; 