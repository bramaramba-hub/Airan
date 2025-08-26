import React from 'react';
import CampaignList from './components/CampaignList';

const CampaignDemo = () => {
  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5FAF5' }}>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-green-900 mb-2">Email Marketing Campaigns</h1>
          <p className="text-gray-600">Demo of the Campaign management interface</p>
        </div>
        
        <CampaignList />
      </div>
    </div>
  );
};

export default CampaignDemo; 