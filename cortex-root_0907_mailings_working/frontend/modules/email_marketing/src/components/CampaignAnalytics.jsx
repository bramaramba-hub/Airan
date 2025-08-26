import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, Badge, Progress } from '@/components/ui';
import { 
  Mail, 
  Eye, 
  MousePointer, 
  AlertTriangle, 
  MessageSquare, 
  TrendingUp,
  Users,
  CheckCircle,
  XCircle,
  Clock
} from 'lucide-react';
import { dynamicApi } from '../../../../src/services/dynamicApi';

const CampaignAnalytics = ({ campaignId }) => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRange, setTimeRange] = useState('7d'); // 7d, 30d, 90d, all

  useEffect(() => {
    fetchAnalytics();
  }, [campaignId, timeRange]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const response = await dynamicApi.get(`/email_marketing/tracking/analytics/${campaignId}?time_range=${timeRange}`);
      
      // Add defensive checks for the response
      if (!response || !response.data) {
        console.warn('Invalid response from analytics endpoint:', response);
        setError('Invalid response from server');
        return;
      }
      
      const analytics = response.data;
      
      // Ensure analytics is an object, not an array
      if (Array.isArray(analytics)) {
        console.warn('Analytics endpoint returned an array instead of an object:', analytics);
        setError('Unexpected data format from server');
        return;
      }
      
      setAnalytics(analytics);
      setError(null);
    } catch (err) {
      setError('Failed to load analytics');
      console.error('Analytics fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="text-center p-8">
          <AlertTriangle className="mx-auto h-12 w-12 text-red-600 mb-4" />
          <h3 className="text-lg font-semibold text-red-800 mb-2">Error Loading Analytics</h3>
          <p className="text-red-600">{error}</p>
        </CardContent>
      </Card>
    );
  }

  if (!analytics) {
    return null;
  }

  const {
    total_recipients,
    total_sent,
    total_opens,
    total_clicks,
    total_bounces,
    total_replies,
    open_rate,
    click_rate,
    bounce_rate,
    reply_rate
  } = analytics;

  const delivery_rate = total_sent > 0 ? ((total_sent - total_bounces) / total_sent * 100) : 0;
  const engagement_rate = total_sent > 0 ? ((total_opens + total_clicks) / total_sent * 100) : 0;

  const metrics = [
    {
      title: 'Total Recipients',
      value: total_recipients,
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50'
    },
    {
      title: 'Emails Sent',
      value: total_sent,
      icon: Mail,
      color: 'text-green-600',
      bgColor: 'bg-green-50'
    },
    {
      title: 'Delivered',
      value: total_sent - total_bounces,
      icon: CheckCircle,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50'
    },
    {
      title: 'Opens',
      value: total_opens,
      icon: Eye,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50'
    },
    {
      title: 'Clicks',
      value: total_clicks,
      icon: MousePointer,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50'
    },
    {
      title: 'Replies',
      value: total_replies,
      icon: MessageSquare,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50'
    }
  ];

  const rates = [
    {
      title: 'Delivery Rate',
      value: delivery_rate,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50'
    },
    {
      title: 'Open Rate',
      value: open_rate,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50'
    },
    {
      title: 'Click Rate',
      value: click_rate,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50'
    },
    {
      title: 'Engagement Rate',
      value: engagement_rate,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50'
    },
    {
      title: 'Reply Rate',
      value: reply_rate,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50'
    },
    {
      title: 'Bounce Rate',
      value: bounce_rate,
      color: 'text-red-600',
      bgColor: 'bg-red-50'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Campaign Analytics</h2>
        <div className="flex space-x-2">
          {['7d', '30d', '90d', 'all'].map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3 py-1 text-sm rounded-md ${
                timeRange === range
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {range === 'all' ? 'All Time' : range}
            </button>
          ))}
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {metrics.map((metric, index) => (
          <Card 
            key={metric.title} 
            className="border-0 shadow-sm"
            animate={true}
            hover={true}
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{metric.title}</p>
                  <p className="text-2xl font-bold text-gray-900">{metric.value.toLocaleString()}</p>
                </div>
                <div className={`p-2 rounded-lg ${metric.bgColor}`}>
                  <metric.icon className={`h-5 w-5 ${metric.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Performance Rates */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {rates.map((rate, index) => (
          <Card 
            key={rate.title} 
            className="border-0 shadow-sm"
            animate={true}
            hover={true}
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <CardHeader title={rate.title} className="pb-2" />
            <CardContent>
              <div className="flex items-center justify-between mb-3">
                <span className={`text-2xl font-bold ${rate.color}`}>
                  {rate.value.toFixed(1)}%
                </span>
                <Badge 
                  variant={rate.value > 50 ? 'success' : rate.value > 25 ? 'warning' : 'error'}
                  size="sm"
                >
                  {rate.value > 50 ? 'Excellent' : rate.value > 25 ? 'Good' : 'Needs Improvement'}
                </Badge>
              </div>
              <Progress 
                value={rate.value} 
                variant={rate.value > 50 ? 'success' : rate.value > 25 ? 'warning' : 'error'}
                className="h-2"
              />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Detailed Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Delivery Status */}
        <Card className="border-0 shadow-sm" animate={true} hover={true}>
          <CardHeader 
            title="Delivery Status"
            avatar={<Mail className="h-5 w-5 text-blue-600" />}
          />
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Successfully Delivered</span>
                <span className="font-medium">{total_sent - total_bounces}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Bounced</span>
                <span className="font-medium text-red-600">{total_bounces}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Pending</span>
                <span className="font-medium text-yellow-600">{total_recipients - total_sent}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Engagement Metrics */}
        <Card className="border-0 shadow-sm" animate={true} hover={true}>
          <CardHeader 
            title="Engagement Metrics"
            avatar={<TrendingUp className="h-5 w-5 text-green-600" />}
          />
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Unique Opens</span>
                <span className="font-medium">{total_opens}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Unique Clicks</span>
                <span className="font-medium">{total_clicks}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Replies</span>
                <span className="font-medium">{total_replies}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Click-to-Open Rate</span>
                <span className="font-medium">
                  {total_opens > 0 ? ((total_clicks / total_opens) * 100).toFixed(1) : 0}%
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Summary */}
      <Card className="border-0 shadow-sm" animate={true} hover={true}>
        <CardHeader title="Performance Summary" />
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
              <div className="text-2xl font-bold text-green-600">{delivery_rate.toFixed(1)}%</div>
              <div className="text-sm text-green-700">Delivery Rate</div>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="text-2xl font-bold text-blue-600">{engagement_rate.toFixed(1)}%</div>
              <div className="text-sm text-blue-700">Engagement Rate</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
              <div className="text-2xl font-bold text-purple-600">{open_rate.toFixed(1)}%</div>
              <div className="text-sm text-purple-700">Open Rate</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CampaignAnalytics; 