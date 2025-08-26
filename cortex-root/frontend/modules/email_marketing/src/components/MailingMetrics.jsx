import React, { useState, useEffect } from 'react';
import { dynamicApi } from '@/services/dynamicApi';

/**
 * MailingMetrics component displays performance metrics for a mailing
 */
const MailingMetrics = ({ mailingId }) => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (mailingId) {
      fetchMailingMetrics();
    }
  }, [mailingId]);

  const fetchMailingMetrics = async () => {
    try {
      setLoading(true);
      // Fetch mailing-specific metrics
      const response = await dynamicApi.get(`/email_marketing/mailing_mailing/${mailingId}/metrics`);
      
      // Add defensive checks for the response
      if (!response || !response.data) {
        console.warn('Invalid response from mailing metrics endpoint:', response);
        setMetrics({
          total_sent: 0,
          total_opens: 0,
          total_clicks: 0,
          total_bounces: 0
        });
        return;
      }
      
      setMetrics(response.data);
    } catch (error) {
      console.error('Failed to fetch mailing metrics:', error);
      // Set default metrics on error
      setMetrics({
        total_sent: 0,
        total_opens: 0,
        total_clicks: 0,
        total_bounces: 0
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-sm text-gray-500">Loading metrics...</div>;
  }

  if (!metrics) {
    return <div className="text-sm text-gray-500">No metrics available</div>;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
      <div className="text-center">
        <div className="text-lg font-bold text-blue-600">{metrics.total_sent || 0}</div>
        <div className="text-xs text-gray-600">Sent</div>
      </div>
      <div className="text-center">
        <div className="text-lg font-bold text-green-600">{metrics.total_opens || 0}</div>
        <div className="text-xs text-gray-600">Opens</div>
      </div>
      <div className="text-center">
        <div className="text-lg font-bold text-orange-600">{metrics.total_clicks || 0}</div>
        <div className="text-xs text-gray-600">Clicks</div>
      </div>
      <div className="text-center">
        <div className="text-lg font-bold text-red-600">{metrics.total_bounces || 0}</div>
        <div className="text-xs text-gray-600">Bounces</div>
      </div>
    </div>
  );
};

export default MailingMetrics;
