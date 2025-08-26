import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Target, 
  TrendingUp,
  BarChart3,
  Mail,
  Globe,
  Share2,
  DollarSign,
  Activity,
  Eye,
  MousePointer,
  Calendar
} from 'lucide-react';
import {
  KPICard,
  LineChartComponent,
  BarChartComponent,
  PieChartComponent,
  AreaChartComponent,
  DataTable,
  MetricCard
} from './ChartComponents';
import axios from 'axios';

const MarketingDashboard = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const [selectedCampaign, setSelectedCampaign] = useState('all');
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const response = await axios.get('/api/crm/analytics-dashboard/');
        setDashboardData(response.data);
        setError(null);
      } catch (err) {
        setError('Failed to load dashboard data');
        setDashboardData(null);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  // Marketing-specific metrics
  const marketingMetrics = {
    totalLeads: dashboardData ? dashboardData.total_leads : null,
    qualifiedLeads: dashboardData ? dashboardData.qualified_leads : null,
    leadConversionRate: dashboardData ? dashboardData.lead_conversion_rate : null,
    costPerLead: dashboardData ? dashboardData.cost_per_lead : null,
    marketingROI: dashboardData ? dashboardData.marketing_roi : null,
    emailOpenRate: dashboardData ? dashboardData.email_open_rate : null,
    clickThroughRate: dashboardData ? dashboardData.click_through_rate : null,
    websiteTraffic: dashboardData ? dashboardData.website_traffic : null
  };

  // Campaign performance data
  const campaignData = dashboardData ? dashboardData.campaign_performance : null;

  // Lead generation trend data
  const leadGenerationData = dashboardData ? dashboardData.lead_generation_trend : null;

  // Website analytics data
  const websiteAnalytics = dashboardData ? dashboardData.website_analytics : null;

  // Format currency helper
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Format percentage helper
  const formatPercentage = (value) => `${value}%`;

  // Campaign table columns
  const campaignColumns = [
    {
      key: 'name',
      header: 'Campaign',
      render: (value, row) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          <div className="text-sm text-gray-500">
            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
              row.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
            }`}>
              {row.status}
            </span>
          </div>
        </div>
      )
    },
    {
      key: 'leads',
      header: 'Leads',
      render: (value) => <span className="font-medium">{value}</span>
    },
    {
      key: 'qualified',
      header: 'Qualified',
      render: (value) => <span className="font-medium">{value}</span>
    },
    {
      key: 'revenue',
      header: 'Revenue',
      render: (value) => formatCurrency(value)
    },
    {
      key: 'cost',
      header: 'Cost',
      render: (value) => formatCurrency(value)
    },
    {
      key: 'roi',
      header: 'ROI',
      render: (value) => `${value}%`
    }
  ];

  // Website analytics table columns
  const websiteColumns = [
    {
      key: 'source',
      header: 'Traffic Source'
    },
    {
      key: 'visitors',
      header: 'Visitors',
      render: (value) => value != null ? value.toLocaleString() : '-'
    },
    {
      key: 'leads',
      header: 'Leads',
      render: (value) => <span className="font-medium">{value}</span>
    },
    {
      key: 'conversion',
      header: 'Conversion Rate',
      render: (value) => `${value}%`
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Marketing Dashboard</h1>
            <p className="text-gray-600 mt-1">Lead generation and campaign performance analytics</p>
          </div>
          <div className="flex items-center space-x-4">
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="quarter">This Quarter</option>
            </select>
            <select
              value={selectedCampaign}
              onChange={(e) => setSelectedCampaign(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Campaigns</option>
              <option value="summer">Summer Campaign</option>
              <option value="email">Email Newsletter</option>
              <option value="social">Social Media</option>
            </select>
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <KPICard
          title="Total Leads"
          value={marketingMetrics.totalLeads}
          change={15.2}
          changeType="number"
          icon={Users}
          color="blue"
        />
        <KPICard
          title="Qualified Leads"
          value={marketingMetrics.qualifiedLeads}
          change={8.7}
          changeType="number"
          icon={Target}
          color="green"
        />
        <KPICard
          title="Lead Conversion"
          value={marketingMetrics.leadConversionRate}
          change={3.1}
          changeType="percentage"
          icon={TrendingUp}
          color="purple"
        />
        <KPICard
          title="Marketing ROI"
          value={marketingMetrics.marketingROI}
          change={12.5}
          changeType="percentage"
          icon={DollarSign}
          color="yellow"
        />
      </div>

      {/* Secondary Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <MetricCard
          title="Cost per Lead"
          value={`$${marketingMetrics.costPerLead}`}
          subtitle="Average"
          icon={DollarSign}
          trend={-5}
          color="blue"
        />
        <MetricCard
          title="Email Open Rate"
          value={`${marketingMetrics.emailOpenRate}%`}
          subtitle="This month"
          icon={Mail}
          trend={2.1}
          color="green"
        />
        <MetricCard
          title="Click Through Rate"
          value={`${marketingMetrics.clickThroughRate}%`}
          subtitle="This month"
          icon={MousePointer}
          trend={0.8}
          color="purple"
        />
        <MetricCard
          title="Website Traffic"
          value={marketingMetrics.websiteTraffic != null ? marketingMetrics.websiteTraffic.toLocaleString() : '-'}
          subtitle="This month"
          icon={Globe}
          trend={18}
          color="yellow"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <LineChartComponent
          data={leadGenerationData || []}
          xKey="month"
          yKey="leads"
          title="Lead Generation Trend"
          color="#3B82F6"
          height={350}
          formatter={(value) => value}
        />
        <AreaChartComponent
          data={leadGenerationData || []}
          xKey="month"
          yKey="cost"
          title="Marketing Spend Trend"
          color="#10B981"
          height={350}
        />
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <PieChartComponent
          data={dashboardData && Array.isArray(dashboardData.leads_by_source) ? dashboardData.leads_by_source : []}
          dataKey="leads"
          nameKey="source"
          title="Leads by Source"
          height={350}
        />
        <BarChartComponent
          data={dashboardData && Array.isArray(dashboardData.leads_by_industry) ? dashboardData.leads_by_industry : []}
          xKey="industry"
          yKey="deals"
          title="Leads by Industry"
          color="#8B5CF6"
          height={350}
          formatter={(value) => value}
        />
      </div>

      {/* Campaign Performance */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Campaign Performance</h3>
        <DataTable
          data={campaignData || []}
          columns={campaignColumns}
          title=""
        />
      </div>

      {/* Website Analytics */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Website Analytics</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <DataTable
            data={websiteAnalytics || []}
            columns={websiteColumns}
            title=""
          />
          <div>
            <h4 className="text-md font-medium text-gray-700 mb-4">Traffic Overview</h4>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <Eye className="w-5 h-5 text-blue-600 mr-3" />
                  <div>
                    <div className="font-medium text-gray-900">Total Visitors</div>
                    <div className="text-sm text-gray-500">This month</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-gray-900">12,500</div>
                  <div className="text-sm text-green-600">+18% from last month</div>
                </div>
              </div>
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <MousePointer className="w-5 h-5 text-green-600 mr-3" />
                  <div>
                    <div className="font-medium text-gray-900">Conversion Rate</div>
                    <div className="text-sm text-gray-500">Overall</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-gray-900">1.2%</div>
                  <div className="text-sm text-green-600">+0.3% from last month</div>
                </div>
              </div>
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <Activity className="w-5 h-5 text-purple-600 mr-3" />
                  <div>
                    <div className="font-medium text-gray-900">Avg Session Duration</div>
                    <div className="text-sm text-gray-500">This month</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-gray-900">3m 45s</div>
                  <div className="text-sm text-green-600">+12s from last month</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Lead Quality Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Lead Quality Metrics</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Marketing Qualified Leads</span>
              <span className="text-sm font-medium text-gray-900">67%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-blue-500 h-2 rounded-full" style={{ width: '67%' }}></div>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Sales Qualified Leads</span>
              <span className="text-sm font-medium text-gray-900">38%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-green-500 h-2 rounded-full" style={{ width: '38%' }}></div>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Lead to Customer Rate</span>
              <span className="text-sm font-medium text-gray-900">12%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-purple-500 h-2 rounded-full" style={{ width: '12%' }}></div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Campaign ROI Summary</h3>
          <div className="space-y-4">
            {(campaignData || []).slice(0, 4).map((campaign, index) => (
              <div key={index} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                <div>
                  <div className="font-medium text-gray-900">{campaign.name}</div>
                  <div className="text-sm text-gray-500">
                    {campaign.leads} leads • {formatCurrency(campaign.cost)} spent
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-medium text-gray-900">{campaign.roi}% ROI</div>
                  <div className="text-sm text-gray-500">
                    {formatCurrency(campaign.revenue)} revenue
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <button className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Mail className="w-5 h-5 text-blue-600 mr-2" />
            <span className="text-sm font-medium">Create Campaign</span>
          </button>
          <button className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Globe className="w-5 h-5 text-green-600 mr-2" />
            <span className="text-sm font-medium">View Analytics</span>
          </button>
          <button className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Share2 className="w-5 h-5 text-purple-600 mr-2" />
            <span className="text-sm font-medium">Social Media</span>
          </button>
          <button className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Calendar className="w-5 h-5 text-yellow-600 mr-2" />
            <span className="text-sm font-medium">Schedule Content</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default MarketingDashboard; 