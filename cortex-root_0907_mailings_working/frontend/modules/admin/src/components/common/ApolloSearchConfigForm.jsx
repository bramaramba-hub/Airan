import React, { useState, useEffect } from 'react';
import { dynamicApi } from '@/services/dynamicApi';
import { Search, Key, Server, CheckCircle, XCircle, Plus, Trash2, Edit2, ExternalLink, Users, Building, RefreshCw } from 'lucide-react';

const defaultConfig = {
  connection_name: '',
  api_key: '',
  base_url: 'https://api.apollo.io/v1',
  rate_limit_per_minute: 60,
  is_active: true
};

function ApolloSearchConfigForm() {
  const [configs, setConfigs] = useState([]);
  const [selectedConfig, setSelectedConfig] = useState(null);
  const [config, setConfig] = useState(defaultConfig);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [rateLimits, setRateLimits] = useState(null);

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dynamicApi.getAll('/admin/apollo-search/config');
      setConfigs(res.data);
    } catch (err) {
      setError('Failed to load Apollo Search configurations');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setConfig((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? parseInt(value) : value,
    }));
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      if (isEditing && selectedConfig) {
        await dynamicApi.update('/admin/apollo-search/config', selectedConfig.id, config);
        setSuccess('Apollo Search configuration updated successfully');
      } else {
        await dynamicApi.create('/admin/apollo-search/config', config);
        setSuccess('Apollo Search configuration created successfully');
      }
      resetForm();
      fetchConfigs();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save Apollo Search config');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (configId) => {
    setTestResult(null);
    setError(null);
    setSuccess(null);
    try {
      const res = await dynamicApi.create(`/admin/apollo-search/test-connection/${configId}`, {});
      setTestResult(res.data?.message || 'Apollo Search connection successful!');
      if (res.data?.rate_limit_remaining) {
        setSuccess(`Rate limit remaining: ${res.data.rate_limit_remaining}`);
      }
    } catch (err) {
      setTestResult(err.response?.data?.detail || 'Apollo Search connection failed');
    }
  };

  const handleDelete = async (configId) => {
    if (!window.confirm('Are you sure you want to delete this configuration?')) {
      return;
    }
    try {
      await dynamicApi.delete('/admin/apollo-search/config', configId);
      setSuccess('Apollo Search configuration deleted successfully');
      fetchConfigs();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete Apollo Search config');
    }
  };

  const handleEdit = (config) => {
    setSelectedConfig(config);
    setConfig({
      connection_name: config.connection_name,
      api_key: config.api_key,
      base_url: config.base_url,
      rate_limit_per_minute: config.rate_limit_per_minute,
      is_active: config.is_active
    });
    setIsEditing(true);
  };

  const resetForm = () => {
    setConfig(defaultConfig);
    setSelectedConfig(null);
    setIsEditing(false);
    setTestResult(null);
    setError(null);
    setSuccess(null);
  };

  const getRateLimits = async () => {
    try {
      const res = await dynamicApi.getAll('/admin/apollo-search/rate-limits');
      setRateLimits(res.data);
    } catch (err) {
      console.error('Failed to get rate limits:', err);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto bg-white p-8 rounded-xl shadow-lg mt-8">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-theme-primary"></div>
          <span className="ml-2">Loading Apollo Search configurations...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto bg-white p-8 rounded-xl shadow-lg mt-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold flex items-center gap-2 text-theme-primary">
          <Search className="inline-block h-7 w-7 text-theme-primary" /> Apollo Search Integration
        </h2>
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
              <div key={config.id} className="border rounded-lg p-4 bg-gray-50">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h4 className="font-semibold text-lg">{config.connection_name}</h4>
                    <p className="text-gray-600 text-sm">Base URL: {config.base_url}</p>
                    <p className="text-gray-600 text-sm">Rate Limit: {config.rate_limit_per_minute}/min</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className={`px-2 py-1 rounded text-xs ${config.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {config.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleTest(config.id)}
                      className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 flex items-center gap-1"
                    >
                      <CheckCircle className="h-3 w-3" />
                      Test
                    </button>
                    <button
                      onClick={() => handleEdit(config)}
                      className="px-3 py-1 bg-yellow-600 text-white rounded text-sm hover:bg-yellow-700 flex items-center gap-1"
                    >
                      <Edit2 className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(config.id)}
                      className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700 flex items-center gap-1"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </button>
                  </div>
                </div>
                {testResult && (
                  <div className={`mt-3 p-2 rounded text-sm ${testResult.includes('successful') ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {testResult}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Configuration Form */}
      {isEditing && (
        <div className="bg-gray-50 rounded-lg p-6">
          <h3 className="text-xl font-semibold mb-4">
            {selectedConfig ? 'Edit Apollo Search Configuration' : 'Add Apollo Search Configuration'}
          </h3>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Connection Name
                </label>
                <input
                  type="text"
                  name="connection_name"
                  value={config.connection_name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-theme-primary"
                  placeholder="e.g., Production Apollo API"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  API Key
                </label>
                <div className="relative">
                  <input
                    type="password"
                    name="api_key"
                    value={config.api_key}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-theme-primary"
                    placeholder="Enter your Apollo API key"
                    required
                  />
                  <Key className="absolute right-3 top-2.5 h-4 w-4 text-gray-400" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Base URL
                </label>
                <div className="relative">
                  <input
                    type="url"
                    name="base_url"
                    value={config.base_url}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-theme-primary"
                    placeholder="https://api.apollo.io/v1"
                    required
                  />
                  <Server className="absolute right-3 top-2.5 h-4 w-4 text-gray-400" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Rate Limit (per minute)
                </label>
                <input
                  type="number"
                  name="rate_limit_per_minute"
                  value={config.rate_limit_per_minute}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-theme-primary"
                  placeholder="60"
                  min="1"
                  max="1000"
                  required
                />
              </div>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                name="is_active"
                checked={config.is_active}
                onChange={handleChange}
                className="h-4 w-4 text-theme-primary focus:ring-theme-primary border-gray-300 rounded"
              />
              <label className="ml-2 block text-sm text-gray-900">
                Active Configuration
              </label>
            </div>

            {/* Error and Success Messages */}
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded flex items-center gap-2">
                <XCircle className="h-4 w-4" />
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                {success}
              </div>
            )}

            {/* Form Actions */}
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-theme-primary text-white rounded-md hover:bg-theme-primary-dark disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4" />
                    {selectedConfig ? 'Update Configuration' : 'Create Configuration'}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rate Limits Section */}
      {configs.length > 0 && (
        <div className="mt-8">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Rate Limits</h3>
            <button
              onClick={getRateLimits}
              className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 flex items-center gap-1"
            >
              <RefreshCw className="h-3 w-3" />
              Refresh
            </button>
          </div>
          {rateLimits && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="font-medium">Remaining:</span> {rateLimits.rate_limit_remaining}
                </div>
                <div>
                  <span className="font-medium">Limit:</span> {rateLimits.rate_limit_limit}
                </div>
                <div>
                  <span className="font-medium">Reset:</span> {rateLimits.rate_limit_reset}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Documentation Link */}
      <div className="mt-8 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-semibold mb-2">Need Help?</h4>
        <p className="text-sm text-gray-600 mb-2">
          Get your Apollo Search API key from the Apollo platform and configure it here to enable people and company search functionality.
        </p>
        <a
          href="https://apollo.io/docs/api"
          target="_blank"
          rel="noopener noreferrer"
          className="text-theme-primary hover:text-theme-primary-dark text-sm flex items-center gap-1"
        >
          <ExternalLink className="h-3 w-3" />
          View Apollo API Documentation
        </a>
      </div>
    </div>
  );
}

export default ApolloSearchConfigForm; 