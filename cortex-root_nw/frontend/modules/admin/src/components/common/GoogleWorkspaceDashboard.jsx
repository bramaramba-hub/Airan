import React, { useState, useEffect } from 'react';
import { dynamicApi } from '@/services/dynamicApi';
import { Calendar, Video, Settings, CheckCircle, XCircle, ExternalLink, Users, Clock } from 'lucide-react';
import GoogleWorkspaceConfigForm from './GoogleWorkspaceConfigForm';
import GoogleCalendarManager from './GoogleCalendarManager';
import GoogleMeetManager from './GoogleMeetManager';

function GoogleWorkspaceDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [configs, setConfigs] = useState([]);
  const [stats, setStats] = useState({
    totalConfigs: 0,
    activeConfigs: 0,
    totalEvents: 0,
    totalMeetings: 0,
    upcomingEvents: 0
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dynamicApi.getAll('/admin/google-workspace/config');
      setConfigs(res.data);
      
      // Calculate stats
      const activeConfigs = res.data.filter(config => config.is_active);
      setStats({
        totalConfigs: res.data.length,
        activeConfigs: activeConfigs.length,
        totalEvents: 0, // Will be calculated when needed
        totalMeetings: 0, // Will be calculated when needed
        upcomingEvents: 0 // Will be calculated when needed
      });
    } catch (err) {
      setError('Failed to load Google Workspace data');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (isActive) => {
    return isActive ? 'text-green-600' : 'text-red-600';
  };

  const getStatusIcon = (isActive) => {
    return isActive ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />;
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Configurations</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalConfigs}</p>
            </div>
            <Settings className="h-8 w-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Configurations</p>
              <p className="text-2xl font-bold text-green-600">{stats.activeConfigs}</p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Calendar Events</p>
              <p className="text-2xl font-bold text-blue-600">{stats.totalEvents}</p>
            </div>
            <Calendar className="h-8 w-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Google Meets</p>
              <p className="text-2xl font-bold text-purple-600">{stats.totalMeetings}</p>
            </div>
            <Video className="h-8 w-8 text-purple-600" />
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white p-6 rounded-lg shadow-md border">
        <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => setActiveTab('config')}
            className="flex items-center gap-3 p-4 border rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Settings className="h-6 w-6 text-blue-600" />
            <div className="text-left">
              <p className="font-medium">Manage Configurations</p>
              <p className="text-sm text-gray-600">Set up Google Workspace integration</p>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('calendar')}
            className="flex items-center gap-3 p-4 border rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Calendar className="h-6 w-6 text-green-600" />
            <div className="text-left">
              <p className="font-medium">Calendar Manager</p>
              <p className="text-sm text-gray-600">Create and manage calendar events</p>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('meets')}
            className="flex items-center gap-3 p-4 border rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Video className="h-6 w-6 text-purple-600" />
            <div className="text-left">
              <p className="font-medium">Meet Manager</p>
              <p className="text-sm text-gray-600">Create and manage Google Meet sessions</p>
            </div>
          </button>
        </div>
      </div>

      {/* Configurations List */}
      <div className="bg-white p-6 rounded-lg shadow-md border">
        <h3 className="text-lg font-semibold mb-4">Google Workspace Configurations</h3>
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading configurations...</p>
          </div>
        ) : configs.length === 0 ? (
          <div className="text-center py-8">
            <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No Google Workspace configurations found</p>
            <button
              onClick={() => setActiveTab('config')}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Add First Configuration
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {configs.map((config) => (
              <div key={config.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="font-semibold">{config.connection_name}</h4>
                      <span className={`flex items-center gap-1 text-sm ${getStatusColor(config.is_active)}`}>
                        {getStatusIcon(config.is_active)}
                        {config.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                      <div>
                        <p><strong>Client ID:</strong> {config.client_id}</p>
                        <p><strong>Redirect URI:</strong> {config.redirect_uri}</p>
                      </div>
                      <div>
                        <p><strong>Connected as:</strong> {config.user_name || 'Not connected'} ({config.user_email || 'No email'})</p>
                        <p><strong>Last updated:</strong> {new Date(config.updated_at).toLocaleDateString()}</p>
                      </div>
                    </div>

                    <div className="flex gap-4 mt-3">
                      <span className={`text-sm px-2 py-1 rounded ${config.calendar_enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                        <Calendar className="inline h-3 w-3 mr-1" />
                        Calendar {config.calendar_enabled ? 'Enabled' : 'Disabled'}
                      </span>
                      <span className={`text-sm px-2 py-1 rounded ${config.meets_enabled ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'}`}>
                        <Video className="inline h-3 w-3 mr-1" />
                        Meets {config.meets_enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 ml-4">
                    <button
                      onClick={() => setActiveTab('config')}
                      className="px-3 py-1 text-blue-600 hover:bg-blue-50 rounded text-sm"
                    >
                      Edit
                    </button>
                    {config.is_active && (
                      <>
                        <button
                          onClick={() => setActiveTab('calendar')}
                          className="px-3 py-1 text-green-600 hover:bg-green-50 rounded text-sm"
                        >
                          Calendar
                        </button>
                        <button
                          onClick={() => setActiveTab('meets')}
                          className="px-3 py-1 text-purple-600 hover:bg-purple-50 rounded text-sm"
                        >
                          Meets
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Setup Guide */}
      <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
        <h3 className="text-lg font-semibold mb-4 text-blue-900">Setup Guide</h3>
        <div className="space-y-3 text-blue-800">
          <div className="flex items-start gap-3">
            <div className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mt-0.5">1</div>
            <div>
              <p className="font-medium">Create Google Cloud Project</p>
              <p className="text-sm">Go to Google Cloud Console and create a new project or select an existing one.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mt-0.5">2</div>
            <div>
              <p className="font-medium">Enable Google Calendar API</p>
              <p className="text-sm">Enable the Google Calendar API and Google Meet API in your project.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mt-0.5">3</div>
            <div>
              <p className="font-medium">Create OAuth 2.0 Credentials</p>
              <p className="text-sm">Create OAuth 2.0 client credentials and configure authorized redirect URIs.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mt-0.5">4</div>
            <div>
              <p className="font-medium">Configure Integration</p>
              <p className="text-sm">Add your configuration details in the system and authorize the application.</p>
            </div>
          </div>
        </div>
        <div className="mt-4">
          <a
            href="https://developers.google.com/calendar/api/guides/auth"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium"
          >
            <ExternalLink className="h-4 w-4" />
            View Google Calendar API Documentation
          </a>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'config':
        return <GoogleWorkspaceConfigForm />;
      case 'calendar':
        return <GoogleCalendarManager />;
      case 'meets':
        return <GoogleMeetManager />;
      default:
        return renderOverview();
    }
  };

  return (
    <div className="max-w-7xl mx-auto bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="px-8 py-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">Google Workspace Integration</h1>
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab('overview')}
                className={`px-4 py-2 rounded-md font-medium ${
                  activeTab === 'overview' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setActiveTab('config')}
                className={`px-4 py-2 rounded-md font-medium ${
                  activeTab === 'config' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <Settings className="inline h-4 w-4 mr-2" />
                Configuration
              </button>
              <button
                onClick={() => setActiveTab('calendar')}
                className={`px-4 py-2 rounded-md font-medium ${
                  activeTab === 'calendar' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <Calendar className="inline h-4 w-4 mr-2" />
                Calendar
              </button>
              <button
                onClick={() => setActiveTab('meets')}
                className={`px-4 py-2 rounded-md font-medium ${
                  activeTab === 'meets' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <Video className="inline h-4 w-4 mr-2" />
                Meets
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-8">
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-500" />
              <span className="text-red-700">{error}</span>
            </div>
          </div>
        )}

        {renderContent()}
      </div>
    </div>
  );
}

export default GoogleWorkspaceDashboard; 