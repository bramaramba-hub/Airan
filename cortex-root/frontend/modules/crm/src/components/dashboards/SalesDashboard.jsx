import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  DollarSign, 
  Users, 
  Target, 
  Calendar,
  BarChart3,
  Phone,
  Mail,
  Video,
  TrendingUp,
  TrendingDown,
  Activity,
  Award,
  Clock
} from 'lucide-react';
import {
  KPICard,
  LineChartComponent,
  BarChartComponent,
  PieChartComponent,
  ComposedChartComponent,
  DataTable,
  MetricCard,
  ProgressBar
} from './ChartComponents';
import axios from 'axios';

const SalesDashboard = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const [selectedTeamMember, setSelectedTeamMember] = useState('all');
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

  // Calculate sales-specific metrics
  const salesMetrics = {
    quotaAttainment: 87,
    avgSalesCycle: 42,
    conversionRate: 38,
    activityRate: 92,
    pipelineVelocity: 15.2,
    forecastAccuracy: 94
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

  // Pipeline funnel data
  const pipelineFunnelData = [
    { stage: 'New', count: 45, value: 890000, conversion: 60 },
    { stage: 'Qualified', count: 27, value: 1200000, conversion: 45 },
    { stage: 'Proposed', count: 18, value: 680000, conversion: 67 },
    { stage: 'Negotiation', count: 12, value: 450000, conversion: 75 },
    { stage: 'Won', count: 9, value: 320000, conversion: 100 }
  ];

  // Sales activities table columns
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
      header: 'Sales Rep'
    },
    {
      key: 'type',
      header: 'Type',
      render: (value) => {
        const icons = {
          call: <Phone className="w-4 h-4 text-blue-600" />,
          email: <Mail className="w-4 h-4 text-green-600" />,
          meeting: <Video className="w-4 h-4 text-purple-600" />,
          deal: <DollarSign className="w-4 h-4 text-yellow-600" />
        };
        return (
          <div className="flex items-center">
            {icons[value] || <Activity className="w-4 h-4 text-gray-600" />}
            <span className="ml-2 capitalize">{value}</span>
          </div>
        );
      }
    },
    {
      key: 'date',
      header: 'Date',
      render: (value) => new Date(value).toLocaleDateString()
    }
  ];

  // Team performance table columns
  const teamColumns = [
    {
      key: 'name',
      header: 'Sales Rep',
      render: (value, row) => (
        <div className="flex items-center">
          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
            <span className="text-blue-600 font-semibold text-sm">{row.avatar}</span>
          </div>
          <div>
            <div className="font-medium text-gray-900">{value}</div>
            <div className="text-sm text-gray-500">{row.email}</div>
          </div>
        </div>
      )
    },
    {
      key: 'achieved',
      header: 'Revenue',
      render: (value, row) => (
        <div>
          <div className="font-medium text-gray-900">{formatCurrency(value)}</div>
          <div className="text-sm text-gray-500">
            {Math.round((value / row.quota) * 100)}% of quota
          </div>
        </div>
      )
    },
    {
      key: 'deals',
      header: 'Deals',
      render: (value) => <span className="font-medium">{value}</span>
    },
    {
      key: 'winRate',
      header: 'Win Rate',
      render: (value) => (
        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
          value >= 80 ? 'bg-green-100 text-green-800' :
          value >= 60 ? 'bg-yellow-100 text-yellow-800' :
          'bg-red-100 text-red-800'
        }`}>
          {value}%
        </span>
      )
    },
    {
      key: 'avgDealSize',
      header: 'Avg Deal',
      render: (value) => formatCurrency(value)
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Sales Dashboard</h1>
            <p className="text-gray-600 mt-1">Pipeline management and team performance overview</p>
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
              value={selectedTeamMember}
              onChange={(e) => setSelectedTeamMember(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Team Members</option>
              {dashboardData?.sales_team_data?.map(member => (
                <option key={member.id} value={member.id}>{member.name}</option>
              ))}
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
          onClick={() => navigate(`/crm/quotations?period=${selectedPeriod}`)}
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
          title="Quota Attainment"
          value={salesMetrics.quotaAttainment}
          change={5.2}
          changeType="percentage"
          icon={Target}
          color="yellow"
        />
      </div>

      {/* Secondary Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <MetricCard
          title="Active Deals"
          value={dashboardData?.kpi_data?.active_deals || null}
          subtitle="In pipeline"
          icon={Activity}
          trend={12}
          color="blue"
        />
        <MetricCard
          title="Pipeline Velocity"
          value={`${salesMetrics.pipelineVelocity} days`}
          subtitle="Avg time in stage"
          icon={TrendingUp}
          trend={-5}
          color="green"
        />
        <MetricCard
          title="Forecast Accuracy"
          value={`${salesMetrics.forecastAccuracy}%`}
          subtitle="Last quarter"
          icon={Award}
          trend={3}
          color="purple"
        />
        <MetricCard
          title="Activity Rate"
          value={`${salesMetrics.activityRate}%`}
          subtitle="This week"
          icon={Users}
          trend={8}
          color="yellow"
        />
      </div>

      {/* Pipeline Overview */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Pipeline Overview</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Pipeline Funnel */}
          <div>
            <h4 className="text-md font-medium text-gray-700 mb-4">Pipeline Funnel</h4>
            <div className="space-y-4">
              {pipelineFunnelData.map((stage, index) => (
                <div key={stage.stage} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                      <span className="text-blue-600 font-semibold text-sm">{index + 1}</span>
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">{stage.stage}</div>
                      <div className="text-sm text-gray-500">
                        {stage.count} deals • {formatCurrency(stage.value)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-gray-900">{stage.conversion}%</div>
                    <div className="text-sm text-gray-500">conversion</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pipeline Progress */}
          <div>
            <h4 className="text-md font-medium text-gray-700 mb-4">Pipeline Progress</h4>
            <div className="space-y-4">
              <ProgressBar
                value={dashboardData?.kpi_data?.total_pipeline || 0}
                max={5000000}
                label="Total Pipeline"
                color="blue"
              />
              <ProgressBar
                value={totalSales}
                max={dashboardData?.kpi_data?.total_pipeline || 0}
                label="Closed Revenue"
                color="green"
              />
              <ProgressBar
                value={(dashboardData?.kpi_data?.active_deals || 0) * (dashboardData?.kpi_data?.avg_deal_size || 0)}
                max={dashboardData?.kpi_data?.total_pipeline || 0}
                label="Active Deals Value"
                color="purple"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <ComposedChartComponent
          data={dashboardData?.sales_activity_data || []}
          xKey="day"
          yKeys={['calls', 'emails', 'meetings']}
          title="Sales Activities by Day"
          height={350}
          formatter={(value) => value}
        />
        <LineChartComponent
          data={dashboardData?.time_series_data || []}
          xKey="month"
          yKey="salesCycle"
          title="Sales Cycle Trend"
          color="#8B5CF6"
          height={350}
          formatter={(value) => `${value} days`}
        />
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <PieChartComponent
          data={dashboardData?.pipeline_data || []}
          dataKey="value"
          nameKey="stage"
          title="Pipeline Distribution"
          height={350}
        />
        <BarChartComponent
          data={dashboardData?.lead_source_data || []}
          xKey="source"
          yKey="conversionRate"
          title="Conversion Rate by Source"
          color="#10B981"
          height={350}
          formatter={(value) => `${value}%`}
        />
      </div>

      {/* Team Performance */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Team Performance</h3>
        <DataTable
          data={dashboardData?.sales_team_data || []}
          columns={teamColumns}
          title=""
        />
      </div>

      {/* Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <DataTable
          data={dashboardData?.top_deals || []}
          columns={[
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
              key: 'owner',
              header: 'Owner'
            }
          ]}
          title="Top Deals"
        />
        <DataTable
          data={dashboardData?.recent_activities || []}
          columns={activitiesColumns}
          title="Recent Activities"
        />
      </div>

      {/* Activity Summary */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Activity Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Phone className="w-8 h-8 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">234</div>
            <div className="text-sm text-gray-500">Calls This Week</div>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Mail className="w-8 h-8 text-green-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">456</div>
            <div className="text-sm text-gray-500">Emails Sent</div>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Video className="w-8 h-8 text-purple-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">89</div>
            <div className="text-sm text-gray-500">Meetings Scheduled</div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <button className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Phone className="w-5 h-5 text-blue-600 mr-2" />
            <span className="text-sm font-medium">Log Call</span>
          </button>
          <button className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Mail className="w-5 h-5 text-green-600 mr-2" />
            <span className="text-sm font-medium">Send Email</span>
          </button>
          <button className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Video className="w-5 h-5 text-purple-600 mr-2" />
            <span className="text-sm font-medium">Schedule Meeting</span>
          </button>
          <button className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <DollarSign className="w-5 h-5 text-yellow-600 mr-2" />
            <span className="text-sm font-medium">Create Deal</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SalesDashboard; 