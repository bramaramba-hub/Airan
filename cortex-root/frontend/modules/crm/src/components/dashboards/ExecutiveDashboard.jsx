import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  DollarSign, 
  TrendingUp, 
  Users, 
  Target, 
  Calendar,
  BarChart3,
  PieChart,
  Activity,
  ArrowUpRight,
  ArrowDownRight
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

const ExecutiveDashboard = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const [selectedView, setSelectedView] = useState('overview');
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalSales, setTotalSales] = useState(0);
  const [salesChange, setSalesChange] = useState(0);
  const [pipelineView, setPipelineView] = useState(0);
  const [expectedRevenue, setExpectedRevenue] = useState(0);
  const [monthlyRevenue, setMonthlyRevenue] = useState(0);

  const navigate = useNavigate();

  // Handle Total Sales card click
  const handleTotalSalesClick = () => {
    navigate(`/crm/quotations?period=${selectedPeriod}`);
  };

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

  useEffect(() => {
    const fetchSalesWithChange = async () => {
      try {
        const res = await axios.get(`/api/crm/sale_orders/sales_with_change?period=${selectedPeriod}`);
        setTotalSales(res.data.total_sales);
        setSalesChange(res.data.percentage_change);
      } catch (e) {
        setTotalSales(0);
        setSalesChange(0);
      }
    };
    fetchSalesWithChange();
  }, [selectedPeriod]);

  useEffect(() => {
    const fetchPipelineView = async () => {
      try {
        const res = await axios.get(`/api/crm/sale_orders/pipeline_view?period=${selectedPeriod}`);
        setPipelineView(res.data.total_pipeline_view);
        setExpectedRevenue(res.data.total_expected_revenue);
        setMonthlyRevenue(res.data.total_monthly_revenue);
      } catch (e) {
        setPipelineView(0);
        setExpectedRevenue(0);
        setMonthlyRevenue(0);
      }
    };
    fetchPipelineView();
  }, [selectedPeriod]);

  // Calculate trends (mock data - in real app this would come from API)
  const trends = {
    pipeline: 8.3,
    winRate: -2.1,
    avgDealSize: 5.7
  };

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

  // Top deals table columns
  const topDealsColumns = [
    {
      key: 'title',
      header: 'Deal',
      render: (value, row) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          <div className="text-sm text-gray-500">{row.company}</div>
        </div>
      )
    },
    {
      key: 'value',
      header: 'Value',
      render: (value) => formatCurrency(value)
    },
    {
      key: 'stage',
      header: 'Stage',
      render: (value) => (
        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
          value === 'Won' ? 'bg-green-100 text-green-800' :
          value === 'Negotiation' ? 'bg-purple-100 text-purple-800' :
          value === 'Proposed' ? 'bg-yellow-100 text-yellow-800' :
          'bg-blue-100 text-blue-800'
        }`}>
          {value}
        </span>
      )
    },
    {
      key: 'probability',
      header: 'Probability',
      render: (value) => `${value}%`
    },
    {
      key: 'owner',
      header: 'Owner'
    }
  ];

  // Recent activities table columns
  const activitiesColumns = [
    {
      key: 'title',
      header: 'Activity',
      render: (value, row) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          <div className="text-sm text-gray-500">{row.description}</div>
        </div>
      )
    },
    {
      key: 'user',
      header: 'User'
    },
    {
      key: 'date',
      header: 'Date',
      render: (value) => new Date(value).toLocaleDateString()
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
          value === 'completed' ? 'bg-green-100 text-green-800' :
          value === 'scheduled' ? 'bg-blue-100 text-blue-800' :
          'bg-gray-100 text-gray-800'
        }`}>
          {value}
        </span>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Executive Dashboard</h1>
            <p className="text-gray-600 mt-1">Comprehensive overview of sales performance and business metrics</p>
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
              <option value="year">This Year</option>
            </select>
            <select
              value={selectedView}
              onChange={(e) => setSelectedView(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="overview">Overview</option>
              <option value="revenue">Revenue</option>
              <option value="pipeline">Pipeline</option>
              <option value="team">Team Performance</option>
            </select>
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <KPICard
          title="Total Sales"
          value={totalSales}
          changeType="currency"
          icon={DollarSign}
          color="green"
          onClick={handleTotalSalesClick}
        />
        <KPICard
          title="Expected Revenue"
          value={expectedRevenue}
          changeType="currency"
          icon={BarChart3}
          color="blue"
        />
        <KPICard
          title="Monthly Revenue"
          value={monthlyRevenue}
          changeType="currency"
          icon={TrendingUp}
          color="purple"
        />
        <KPICard
          title="Win Rate"
          value={dashboardData ? dashboardData.win_rate : null}
          change={trends.winRate}
          changeType="percentage"
          icon={Target}
          color="orange"
        />
      </div>

      {/* Secondary Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <MetricCard
          title="New Leads"
          value={dashboardData ? dashboardData.new_leads : null}
          subtitle="This month"
          icon={Users}
          trend={15}
          color="blue"
        />
        <MetricCard
          title="Qualified Leads"
          value={dashboardData ? dashboardData.qualified_leads : null}
          subtitle="This month"
          icon={Target}
          trend={8}
          color="green"
        />
        <MetricCard
          title="Closed Deals"
          value={dashboardData ? dashboardData.closed_deals : null}
          subtitle="This month"
          icon={DollarSign}
          trend={-3}
          color="purple"
        />
        <MetricCard
          title="Active Deals"
          value={dashboardData ? dashboardData.active_deals : null}
          subtitle="In pipeline"
          icon={Activity}
          trend={12}
          color="yellow"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <LineChartComponent
          data={dashboardData ? dashboardData.revenue_trend : []}
          xKey="month"
          yKey="revenue"
          title="Revenue Trend (Last 12 Months)"
          color="#10B981"
          height={350}
        />
        <AreaChartComponent
          data={dashboardData ? dashboardData.monthly_revenue_vs_previous_year : []}
          xKey="month"
          yKey="current"
          title="Monthly Revenue vs Previous Year"
          color="#3B82F6"
          height={350}
        />
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <PieChartComponent
          data={dashboardData ? dashboardData.pipeline_distribution : []}
          dataKey="value"
          nameKey="stage"
          title="Pipeline Distribution by Stage"
          height={350}
        />
        <BarChartComponent
          data={dashboardData ? dashboardData.revenue_by_lead_source : []}
          xKey="source"
          yKey="revenue"
          title="Revenue by Lead Source"
          color="#8B5CF6"
          height={350}
        />
      </div>

      {/* Charts Row 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <BarChartComponent
          data={dashboardData ? dashboardData.revenue_by_industry : []}
          xKey="industry"
          yKey="revenue"
          title="Revenue by Industry"
          color="#F59E0B"
          height={350}
        />
        <LineChartComponent
          data={dashboardData ? dashboardData.average_deal_size_trend : []}
          xKey="month"
          yKey="avgDealSize"
          title="Average Deal Size Trend"
          color="#EC4899"
          height={350}
          formatter={(value) => formatCurrency(value)}
        />
      </div>

      {/* Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <DataTable
          data={dashboardData ? dashboardData.top_deals : []}
          columns={topDealsColumns}
          title="Top Deals"
        />
        <DataTable
          data={dashboardData ? dashboardData.recent_activities : []}
          columns={activitiesColumns}
          title="Recent Activities"
        />
      </div>

      {/* Team Performance Summary */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Team Performance Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(dashboardData && Array.isArray(dashboardData.team_performance_summary) ? dashboardData.team_performance_summary : []).slice(0, 6).map((member) => (
            <div key={member.id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 font-semibold">{member.avatar}</span>
                  </div>
                  <div className="ml-3">
                    <p className="font-medium text-gray-900">{member.name}</p>
                    <p className="text-sm text-gray-500">{member.email}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">
                    {formatCurrency(member.achieved)}
                  </p>
                  <p className="text-xs text-gray-500">
                    of {formatCurrency(member.quota)}
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Deals:</span>
                  <span className="font-medium">{member.deals}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Win Rate:</span>
                  <span className="font-medium">{member.winRate}%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Avg Deal:</span>
                  <span className="font-medium">{formatCurrency(member.avgDealSize)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <BarChart3 className="w-5 h-5 text-blue-600 mr-2" />
            <span className="text-sm font-medium">View Detailed Reports</span>
          </button>
          <button className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Users className="w-5 h-5 text-green-600 mr-2" />
            <span className="text-sm font-medium">Manage Team</span>
          </button>
          <button className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Calendar className="w-5 h-5 text-purple-600 mr-2" />
            <span className="text-sm font-medium">Schedule Review</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExecutiveDashboard; 