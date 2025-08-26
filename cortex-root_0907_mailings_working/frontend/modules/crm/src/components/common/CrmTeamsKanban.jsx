import React, { useState } from 'react';
import ListHeader from '@/components/common/ListHeader';
import ListCard from '@/components/common/ListCard';
import CrmTeamsForm from './CrmTeamsForm';

const mockTeams = [
  {
    id: 1,
    name: 'Sales',
    teamLead: 'Ernest Reed',
    email: 'info@gmail.com',
    acceptEmailsFrom: 'Everyone',
    company: 'My Company (San Francisco)',
    invoicingTarget: 250000,
    domain: 'all records',
    assignedLeads: 8,
    assignedLeadsMax: 90,
    skipAutoAssignment: false,
    quotations: true,
    pipeline: true,
    leads: true,
    members: ['Ernest Reed'],
  },
  {
    id: 2,
    name: 'Marketing',
    teamLead: 'Jane Smith',
    email: 'marketing@gmail.com',
    acceptEmailsFrom: 'Everyone',
    company: 'My Company (San Francisco)',
    invoicingTarget: 100000,
    domain: 'all records',
    assignedLeads: 5,
    assignedLeadsMax: 50,
    skipAutoAssignment: false,
    quotations: true,
    pipeline: true,
    leads: true,
    members: ['Jane Smith'],
  },
];

function CrmTeamsKanban() {
  const [search, setSearch] = useState('');
  const [selectedTeam, setSelectedTeam] = useState(null); // id or null
  const filtered = mockTeams.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.teamLead.toLowerCase().includes(search.toLowerCase())
  );

  if (selectedTeam) {
    const team = mockTeams.find(t => t.id === selectedTeam);
    return <CrmTeamsForm team={team} onClose={() => setSelectedTeam(null)} />;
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
        onAdd={null}
        addLabel="New Team"
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        {filtered.map(team => (
          <ListCard key={team.id}>
            <div
              className="p-4 cursor-pointer hover:bg-green-50 rounded transition"
              onClick={() => setSelectedTeam(team.id)}
            >
              <div className="text-lg font-semibold text-green-900 mb-1">{team.name}</div>
              <div className="text-xs text-gray-600">Team Lead: <span className="font-medium text-green-800">{team.teamLead}</span></div>
            </div>
          </ListCard>
        ))}
      </div>
    </div>
  );
}

export default CrmTeamsKanban; 