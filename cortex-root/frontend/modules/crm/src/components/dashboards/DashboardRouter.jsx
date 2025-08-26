import React, { useState } from 'react';
import { 
  BarChart3, 
  Users, 
  Target, 
  TrendingUp,
  Activity,
  Settings
} from 'lucide-react';
import ExecutiveDashboard from './ExecutiveDashboard';
import SalesDashboard from './SalesDashboard';
import MarketingDashboard from './MarketingDashboard';

const DashboardRouter = () => {
  const [activeDashboard, setActiveDashboard] = useState('executive');

  const dashboardOptions = [
    {
      id: 'executive',
      name: 'Executive Dashboard',
      description: 'High-level business overview and KPIs',
      icon: BarChart3,
      color: 'blue'
    },
    {
      id: 'sales',
      name: 'Sales Dashboard',
      description: 'Pipeline management and team performance',
      icon: Target,
      color: 'green'
    },
    {
      id: 'marketing',
      name: 'Marketing Dashboard',
      description: 'Lead generation and campaign analytics',
      icon: TrendingUp,
      color: 'purple'
    }
  ];

  const colorClasses = {
    blue: 'text-blue-600 bg-blue-100 border-blue-200',
    green: 'text-green-600 bg-green-100 border-green-200',
    purple: 'text-purple-600 bg-purple-100 border-purple-200'
  };

  const renderDashboard = () => {
    switch (activeDashboard) {
      case 'executive':
        return <ExecutiveDashboard />;
      case 'sales':
        return <SalesDashboard />;
      case 'marketing':
        return <MarketingDashboard />;
      default:
        return <ExecutiveDashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Dashboard Navigation */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">CRM Analytics</h1>
            <p className="text-gray-600 mt-1">Comprehensive business intelligence and reporting</p>
          </div>
          <div className="flex items-center space-x-2">
            <button className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Dashboard Tabs */}
        <div className="flex space-x-1 mt-6">
          {dashboardOptions.map((option) => {
            const Icon = option.icon;
            return (
              <button
                key={option.id}
                onClick={() => setActiveDashboard(option.id)}
                className={`flex items-center px-4 py-2 rounded-lg border transition-all duration-200 ${
                  activeDashboard === option.id
                    ? `${colorClasses[option.color]} border-current`
                    : 'text-gray-600 bg-white border-gray-200 hover:bg-gray-50'
                }`}
              >
                <Icon className="w-4 h-4 mr-2" />
                <span className="font-medium">{option.name}</span>
              </button>
            );
          })}
        </div>

        {/* Dashboard Description */}
        <div className="mt-4">
          <p className="text-sm text-gray-600">
            {dashboardOptions.find(opt => opt.id === activeDashboard)?.description}
          </p>
        </div>
      </div>

      {/* Dashboard Content */}
      <div className="p-6">
        {renderDashboard()}
      </div>
    </div>
  );
};

export default DashboardRouter; 