import React, { useState, useEffect } from 'react';
import ListHeader from '@/components/common/ListHeader';
import ListCard from '@/components/common/ListCard';
import CrmTeamsForm from './CrmTeamsForm';
import api from '@/services/api';

function CrmTeamsKanban() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedTeam, setSelectedTeam] = useState(null);

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await api.get('/crm/teams/');
      setTeams(response.data);
    } catch (err) {
      console.error('Error loading teams:', err);
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  };

  const getTeamName = (team) => {
    if (typeof team.name === 'string') {
      return team.name;
    }
    if (team.name && typeof team.name === 'object') {
      return team.name.en_US || team.name.en || Object.values(team.name)[0] || 'Unnamed Team';
    }
    return 'Unnamed Team';
  };

  const filtered = teams.filter(team => {
    const teamName = getTeamName(team).toLowerCase();
    const teamLead = (team.team_lead_name || '').toLowerCase();
    const searchLower = search.toLowerCase();
    
    return teamName.includes(searchLower) || teamLead.includes(searchLower);
  });

  const handleTeamSaved = (savedTeam) => {
    if (savedTeam) {
      // Update or add team to list
      setTeams(prev => {
        const existingIndex = prev.findIndex(t => t.id === savedTeam.id);
        if (existingIndex >= 0) {
          // Update existing team
          const updated = [...prev];
          updated[existingIndex] = savedTeam;
          return updated;
        } else {
          // Add new team
          return [...prev, savedTeam];
        }
      });
    } else {
      // Team was deleted, reload the list
      loadTeams();
    }
    setSelectedTeam(null);
  };

  if (selectedTeam) {
    const team = selectedTeam === 'new' ? null : teams.find(t => t.id === selectedTeam);
    return (
      <CrmTeamsForm 
        team={team} 
        onClose={() => setSelectedTeam(null)} 
        onSave={handleTeamSaved}
      />
    );
  }

  if (loading) {
    return (
      <div className="py-8 px-2 max-w-5xl mx-auto">
        <div className="flex items-center justify-center h-32">
          <div className="text-gray-500">Loading teams...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-8 px-2 max-w-5xl mx-auto">
        <div className="p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          Error loading teams: {error}
        </div>
      </div>
    );
  }

  return (
    <div className="py-8 px-2 max-w-5xl mx-auto">
      <ListHeader
        title="Sales Teams"
        subtitle="Manage your CRM sales teams."
        searchValue={search}
        onSearchChange={e => setSearch(e.target.value)}
        onImport={null}
        onExport={null}
        groupByValue={''}
        onGroupByChange={null}
        groupByOptions={[]}
        onAdd={() => setSelectedTeam('new')}
        addLabel="New Team"
      />
      
      {teams.length === 0 ? (
        <div className="mt-8 text-center">
          <div className="text-gray-400 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No teams found</h3>
          <p className="text-gray-500 mb-4">Get started by creating your first sales team.</p>
          <button
            onClick={() => setSelectedTeam('new')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            Create Team
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          {filtered.map(team => (
            <ListCard key={team.id}>
              <div
                className="p-4 cursor-pointer hover:bg-green-50 rounded transition"
                onClick={() => setSelectedTeam(team.id)}
              >
                <div className="text-lg font-semibold text-green-900 mb-1">
                  {getTeamName(team)}
                </div>
                <div className="text-xs text-gray-600">
                  Team Lead: <span className="font-medium text-green-800">
                    {team.team_lead_name || 'Not assigned'}
                  </span>
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  Company: {team.company_name || 'Not assigned'}
                </div>
                <div className="mt-2">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    team.active 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {team.active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            </ListCard>
          ))}
        </div>
      )}
    </div>
  );
}

export default CrmTeamsKanban; 