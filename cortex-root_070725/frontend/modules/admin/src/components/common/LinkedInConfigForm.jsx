import React, { useState, useEffect } from 'react';
import { AtSign, CheckCircle, XCircle, RefreshCw, Plus, Trash2, Edit2, ExternalLink, Info } from 'lucide-react';
import { dynamicApi } from '@/services/dynamicApi';

function LinkedInConfigForm() {
  const [configs, setConfigs] = useState([]);
  const [selectedConfig, setSelectedConfig] = useState(null);
  const [config, setConfig] = useState({
    account_name: '',
    client_id: '',
    client_secret: '',
    post_visibility: 'public',
    is_active: true
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [testResult, setTestResult] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [oauthSuccess, setOauthSuccess] = useState(false);

  // LinkedIn redirect URI - this should match your LinkedIn app settings
  const LINKEDIN_REDIRECT_URI = 'https://erp.airansuite.com/api/linkedin/callback';

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    console.log('[LinkedInConfigForm] Fetching LinkedIn configs...');
    try {
      const response = await dynamicApi.getAll('/admin/linkedin/config');
      console.log('[LinkedInConfigForm] Fetched configs response:', response);
      setConfigs(response.data);
    } catch (err) {
      console.error('[LinkedInConfigForm] Error fetching LinkedIn configs:', err, err?.response);
      setError(err.response?.data?.detail || 'Failed to fetch LinkedIn configurations');
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setConfig(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    console.log('[LinkedInConfigForm] Submitting config:', config);
    try {
      if (isEditing && selectedConfig) {
        const resp = await dynamicApi.update('/admin/linkedin/config', selectedConfig.id, config);
        console.log('[LinkedInConfigForm] Update response:', resp);
        setSuccess('LinkedIn configuration updated successfully');
      } else {
        const resp = await dynamicApi.create('/admin/linkedin/config', config);
        console.log('[LinkedInConfigForm] Create response:', resp);
        setSuccess('LinkedIn configuration created successfully');
      }
      resetForm();
      fetchConfigs();
    } catch (err) {
      console.error('[LinkedInConfigForm] Error saving LinkedIn config:', err, err?.response);
      setError(err.response?.data?.detail || 'Failed to save LinkedIn config');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (configId) => {
    setTestResult(null);
    setError(null);
    setSuccess(null);
    console.log('[LinkedInConfigForm] Testing LinkedIn connection...');
    try {
      const res = await dynamicApi.create(`/admin/linkedin/test-connection/${configId}`, {});
      console.log('[LinkedInConfigForm] Test connection response:', res);
      setTestResult(res.data?.message || 'LinkedIn connection successful!');
    } catch (err) {
      console.error('[LinkedInConfigForm] Error testing LinkedIn connection:', err, err?.response);
      setTestResult(err.response?.data?.detail || 'LinkedIn connection failed');
    }
  };

  const handleDelete = async (configId) => {
    if (!window.confirm('Are you sure you want to delete this configuration?')) {
      return;
    }
    try {
      await dynamicApi.delete('/admin/linkedin/config', configId);
      setSuccess('LinkedIn configuration deleted successfully');
      fetchConfigs();
    } catch (err) {
      console.error('[LinkedInConfigForm] Error deleting LinkedIn config:', err, err?.response);
      setError(err.response?.data?.detail || 'Failed to delete LinkedIn config');
    }
  };

  const handleEdit = (config) => {
    setSelectedConfig(config);
    setConfig({
      account_name: config.account_name,
      client_id: config.client_id,
      client_secret: config.client_secret,
      post_visibility: config.post_visibility,
      is_active: config.is_active
    });
    setIsEditing(true);
  };

  const resetForm = () => {
    setConfig({
      account_name: '',
      client_id: '',
      client_secret: '',
      post_visibility: 'public',
      is_active: true
    });
    setSelectedConfig(null);
    setIsEditing(false);
  };

  const handleGetLinkedInAuthUrl = async (configId) => {
    try {
      const res = await dynamicApi.getById(`/admin/linkedin/auth-url`, configId);
      const authWindow = window.open(res.data.auth_url, '_blank');
      // Poll for config update after OAuth window is closed
      const pollInterval = setInterval(async () => {
        if (authWindow.closed) {
          clearInterval(pollInterval);
          // Refetch config to check for access_token
          const updated = await dynamicApi.getById('/admin/linkedin/config', configId);
          if (updated.data && updated.data.access_token) {
            setOauthSuccess(true);
            setSuccess('Successfully connected to LinkedIn!');
          }
          fetchConfigs();
        }
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to get LinkedIn authorization URL');
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold">LinkedIn Integration</h2>
          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Configuration
            </button>
          )}
        </div>

        {/* Configurations List */}
        {!isEditing && configs.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold mb-4">Existing Configurations</h3>
            <div className="grid gap-4">
              {configs.map((config) => (
                <div key={config.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold">{config.account_name}</h4>
                      <p className="text-sm text-gray-600">Client ID: {config.client_id}</p>
                      <p className="text-sm text-gray-600">Visibility: {config.post_visibility}</p>
                      <p className="text-sm text-gray-600">Status: {config.is_active ? 'Active' : 'Inactive'}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(config)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleTest(config.id)}
                        className="p-2 text-green-600 hover:bg-green-50 rounded"
                      >
                        <CheckCircle className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(config.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Configuration Form */}
        {isEditing && (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Account Details */}
            <div>
              <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                <AtSign className="h-5 w-5 text-gray-500" /> Account Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium">Account Name</label>
                  <input
                    type="text"
                    name="account_name"
                    value={config.account_name}
                    onChange={handleChange}
                    className="w-full border rounded px-3 py-2"
                    required
                    placeholder="My LinkedIn Account"
                  />
                </div>
                <div>
                  <label className="block font-medium">Client ID</label>
                  <input
                    type="text"
                    name="client_id"
                    value={config.client_id}
                    onChange={handleChange}
                    className="w-full border rounded px-3 py-2"
                    required
                    placeholder="LinkedIn Client ID"
                  />
                </div>
                <div>
                  <label className="block font-medium">Client Secret</label>
                  <input
                    type="password"
                    name="client_secret"
                    value={config.client_secret}
                    onChange={handleChange}
                    className="w-full border rounded px-3 py-2"
                    required
                    placeholder="LinkedIn Client Secret"
                  />
                </div>
                <div>
                  <label className="block font-medium">Post Visibility</label>
                  <select
                    name="post_visibility"
                    value={config.post_visibility}
                    onChange={handleChange}
                    className="w-full border rounded px-3 py-2"
                  >
                    <option value="public">Public</option>
                    <option value="connections">Connections Only</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Redirect URI Information */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-2">
                <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-blue-900 mb-2">LinkedIn App Configuration Required</h4>
                  <p className="text-sm text-blue-800 mb-2">
                    You must configure your LinkedIn app with the following redirect URI:
                  </p>
                  <div className="bg-white border border-blue-300 rounded px-3 py-2 font-mono text-sm text-blue-900">
                    {LINKEDIN_REDIRECT_URI}
                  </div>
                  <p className="text-xs text-blue-700 mt-2">
                    Copy this URL and add it to your LinkedIn app's OAuth 2.0 redirect URIs in the LinkedIn Developer Console.
                  </p>
                </div>
              </div>
            </div>

            {/* Status and Actions */}
            <div className="flex items-center gap-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={config.is_active}
                  onChange={handleChange}
                  className="mr-2"
                />
                Active
              </label>
            </div>

            {/* Error/Success/Test Result */}
            {(error || success || testResult) && (
              <div className="flex items-center gap-2">
                {error && <><XCircle className="h-5 w-5 text-red-500" /><span className="text-red-600">{error}</span></>}
                {success && <><CheckCircle className="h-5 w-5 text-green-500" /><span className="text-green-600">{success}</span></>}
                {testResult && (
                  <span className={`flex items-center gap-1 ${testResult.includes('successful') ? 'text-green-600' : 'text-red-600'}`}>
                    {testResult.includes('successful') ? <CheckCircle className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                    {testResult}
                  </span>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : isEditing ? 'Update' : 'Save'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
              >
                Cancel
              </button>
            </div>

            {/* Connect with LinkedIn Button */}
            {selectedConfig && selectedConfig.id && config.client_id && config.client_secret && (
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => handleGetLinkedInAuthUrl(selectedConfig.id)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2"
                >
                  <ExternalLink className="h-4 w-4" />
                  Connect with LinkedIn
                </button>
                <div className="text-xs text-gray-500 mt-2">
                  You must connect with LinkedIn to complete the integration. This will open a new window for authorization.
                </div>
              </div>
            )}

            {/* Success message after OAuth connection */}
            {selectedConfig && selectedConfig.access_token && (
              <div className="flex items-center gap-2 text-green-600 mt-2">
                <CheckCircle className="h-5 w-5" />
                Successfully connected to LinkedIn!
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

export default LinkedInConfigForm; 