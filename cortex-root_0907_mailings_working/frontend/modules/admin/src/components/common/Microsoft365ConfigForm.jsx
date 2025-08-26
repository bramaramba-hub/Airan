import React, { useState, useEffect } from 'react';
import { dynamicApi } from '@/services/dynamicApi';
import { Mail, Lock, User, Server, AtSign, CheckCircle, XCircle, Plus, Trash2, Edit2, ExternalLink } from 'lucide-react';

const defaultConfig = {
  connection_name: '',
  client_id: '',
  client_secret: '',
  tenant_id: '',
  redirect_uri: '',
  is_active: true
};

function Microsoft365ConfigForm() {
  const [configs, setConfigs] = useState([]);
  const [selectedConfig, setSelectedConfig] = useState(null);
  const [config, setConfig] = useState(defaultConfig);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [authUrl, setAuthUrl] = useState(null);

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dynamicApi.getAll('/admin/microsoft365/config');
      setConfigs(res.data);
    } catch (err) {
      setError('Failed to load Microsoft365 configurations');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setConfig((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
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
        await dynamicApi.update('/admin/microsoft365/config', selectedConfig.id, config);
        setSuccess('Microsoft365 configuration updated successfully');
      } else {
        await dynamicApi.create('/admin/microsoft365/config', config);
        setSuccess('Microsoft365 configuration created successfully');
      }
      resetForm();
      fetchConfigs();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save Microsoft365 config');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (configId) => {
    setTestResult(null);
    setError(null);
    setSuccess(null);
    try {
      const res = await dynamicApi.create(`/admin/microsoft365/oauth/test-connection/${configId}`, {});
      setTestResult(res.data?.message || 'Microsoft365 OAuth connection successful!');
      if (res.data?.user) {
        setSuccess(`Connected as: ${res.data.user.name} (${res.data.user.email})`);
      }
    } catch (err) {
      setTestResult(err.response?.data?.detail || 'Microsoft365 OAuth connection failed');
    }
  };

  const handleDelete = async (configId) => {
    if (!window.confirm('Are you sure you want to delete this configuration?')) {
      return;
    }
    try {
      await dynamicApi.delete('/admin/microsoft365/config', configId);
      setSuccess('Microsoft365 configuration deleted successfully');
      fetchConfigs();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete Microsoft365 config');
    }
  };

  const handleEdit = (config) => {
    setSelectedConfig(config);
    setConfig({
      connection_name: config.connection_name,
      client_id: config.client_id,
      client_secret: config.client_secret,
      tenant_id: config.tenant_id,
      redirect_uri: config.redirect_uri,
      is_active: config.is_active
    });
    setIsEditing(true);
  };

  const handleGetAuthUrl = async (configId) => {
    try {
      const res = await dynamicApi.getById(`/admin/microsoft365/oauth/auth-url`, configId);
      setAuthUrl(res.data.auth_url);
      window.open(res.data.auth_url, '_blank');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to get OAuth authorization URL');
    }
  };

  const resetForm = () => {
    setConfig(defaultConfig);
    setSelectedConfig(null);
    setIsEditing(false);
  };

  return (
    <div className="max-w-6xl mx-auto bg-white p-8 rounded-xl shadow-lg mt-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold flex items-center gap-2 text-theme-primary">
          <Mail className="inline-block h-7 w-7 text-theme-primary" /> Microsoft 365 Integration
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
              <div key={config.id} className="border rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-semibold">{config.connection_name}</h4>
                    <p className="text-sm text-gray-600">Tenant ID: {config.tenant_id}</p>
                    <p className="text-sm text-gray-600">Client ID: {config.client_id}</p>
                    <p className="text-sm text-gray-600">Redirect URI: {config.redirect_uri}</p>
                    <p className="text-sm text-gray-600">Status: {config.is_active ? 'Active' : 'Inactive'}</p>
                    {config.user_email && (
                      <p className="text-sm text-gray-600">Connected as: {config.user_name} ({config.user_email})</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(config)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                      title="Edit"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleTest(config.id)}
                      className="p-2 text-green-600 hover:bg-green-50 rounded"
                      title="Test Connection"
                    >
                      <CheckCircle className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleGetAuthUrl(config.id)}
                      className="p-2 text-purple-600 hover:bg-purple-50 rounded"
                      title="Get Auth URL"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(config.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded"
                      title="Delete"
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
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Connection Details */}
          <div>
            <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
              <Mail className="h-5 w-5 text-gray-500" /> Connection Details
            </h3>
            <div>
              <label className="block font-medium">Connection Name</label>
              <input
                type="text"
                name="connection_name"
                value={config.connection_name}
                onChange={handleChange}
                className="w-full border rounded px-3 py-2"
                required
                placeholder="e.g., Microsoft 365 Business Basic"
              />
            </div>
          </div>

          {/* Azure AD App Registration */}
          <div>
            <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
              <Server className="h-5 w-5 text-gray-500" /> Azure AD App Registration
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium">Client ID</label>
                <input
                  type="text"
                  name="client_id"
                  value={config.client_id}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                  placeholder="Azure AD Application (client) ID"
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
                  placeholder="Azure AD Application client secret"
                />
              </div>
              <div>
                <label className="block font-medium">Tenant ID</label>
                <input
                  type="text"
                  name="tenant_id"
                  value={config.tenant_id}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                  placeholder="Azure AD Directory (tenant) ID"
                />
              </div>
              <div>
                <label className="block font-medium">Redirect URI</label>
                <input
                  type="text"
                  name="redirect_uri"
                  value={config.redirect_uri}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                  placeholder="e.g., https://your-app.com/auth/callback"
                />
                <span className="text-xs text-gray-400">Must match the redirect URI in Azure AD app registration</span>
              </div>
            </div>
          </div>

          {/* Status */}
          <div>
            <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
              <Lock className="h-5 w-5 text-gray-500" /> Status
            </h3>
            <div className="flex items-center gap-8">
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
          </div>

          {/* Error/Success/Test Result */}
          {(error || success || testResult) && (
            <div className="flex items-center gap-2">
              {error && <><XCircle className="h-5 w-5 text-red-500" /><span className="text-red-600">{error}</span></>}
              {success && <><CheckCircle className="h-5 w-5 text-green-500" /><span className="text-green-600">{success}</span></>}
              {testResult && (
                <span className={`flex items-center gap-1 ${/success|Successfully connected|connection successful/i.test(testResult) ? 'text-green-600' : 'text-red-600'}`}>
                  {/success|Successfully connected|connection successful/i.test(testResult) ? <CheckCircle className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                  {testResult}
                </span>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-4 mt-6">
            <button
              type="submit"
              className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 font-semibold shadow"
              disabled={saving}
            >
              {saving ? 'Saving...' : isEditing ? 'Update' : 'Save'}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="bg-gray-600 text-white px-6 py-2 rounded hover:bg-gray-700 font-semibold shadow"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default Microsoft365ConfigForm; 