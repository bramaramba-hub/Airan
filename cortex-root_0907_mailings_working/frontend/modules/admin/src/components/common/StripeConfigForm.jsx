import React, { useState, useEffect } from 'react';
import { dynamicApi } from '@/services/dynamicApi';
import { CreditCard, Key, CheckCircle, XCircle, Plus, Trash2, Edit2 } from 'lucide-react';

const defaultConfig = {
  connection_name: '',
  publishable_key: '',
  secret_key: '',
  webhook_secret: '',
  is_active: true
};

function StripeConfigForm() {
  const [configs, setConfigs] = useState([]);
  const [selectedConfig, setSelectedConfig] = useState(null);
  const [config, setConfig] = useState(defaultConfig);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dynamicApi.getAll('/admin/stripe/config');
      setConfigs(res.data);
    } catch (err) {
      setError('Failed to load Stripe configurations');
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
        await dynamicApi.update('/admin/stripe/config', selectedConfig.id, config);
        setSuccess('Stripe configuration updated successfully');
      } else {
        await dynamicApi.create('/admin/stripe/config', config);
        setSuccess('Stripe configuration created successfully');
      }
      resetForm();
      fetchConfigs();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save Stripe config');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (configId) => {
    setTestResult(null);
    setError(null);
    setSuccess(null);
    try {
      const res = await dynamicApi.create(`/admin/stripe/test-connection/${configId}`, {});
      setTestResult(res.data?.message || 'Stripe connection successful!');
    } catch (err) {
      setTestResult(err.response?.data?.detail || 'Stripe connection failed');
    }
  };

  const handleDelete = async (configId) => {
    if (!window.confirm('Are you sure you want to delete this configuration?')) {
      return;
    }
    try {
      await dynamicApi.delete('/admin/stripe/config', configId);
      setSuccess('Stripe configuration deleted successfully');
      fetchConfigs();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete Stripe config');
    }
  };

  const handleEdit = (config) => {
    setSelectedConfig(config);
    setConfig({
      connection_name: config.connection_name,
      publishable_key: config.publishable_key,
      secret_key: config.secret_key,
      webhook_secret: config.webhook_secret,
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

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto bg-white p-8 rounded-xl shadow-lg mt-8">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-theme-primary"></div>
          <span className="ml-2">Loading Stripe configurations...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto bg-white p-8 rounded-xl shadow-lg mt-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold flex items-center gap-2 text-theme-primary">
          <CreditCard className="inline-block h-7 w-7 text-theme-primary" /> Stripe Integration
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
                    <p className="text-gray-600 text-sm">Publishable Key: {config.publishable_key}</p>
                    <p className="text-gray-600 text-sm">Webhook Secret: {config.webhook_secret}</p>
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
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block font-semibold mb-1">Connection Name</label>
              <input
                type="text"
                name="connection_name"
                value={config.connection_name}
                onChange={handleChange}
                className="w-full border rounded px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Publishable Key</label>
              <input
                type="text"
                name="publishable_key"
                value={config.publishable_key}
                onChange={handleChange}
                className="w-full border rounded px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Secret Key</label>
              <input
                type="password"
                name="secret_key"
                value={config.secret_key}
                onChange={handleChange}
                className="w-full border rounded px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Webhook Secret</label>
              <input
                type="text"
                name="webhook_secret"
                value={config.webhook_secret}
                onChange={handleChange}
                className="w-full border rounded px-3 py-2"
                required
              />
            </div>
            <div className="flex items-center gap-2 mt-2">
              <input
                type="checkbox"
                name="is_active"
                checked={config.is_active}
                onChange={handleChange}
                className="h-4 w-4"
              />
              <label className="font-semibold">Active</label>
            </div>
          </div>
          {error && <div className="text-red-600 font-semibold">{error}</div>}
          {success && <div className="text-green-600 font-semibold">{success}</div>}
          <div className="flex gap-4 mt-4">
            <button
              type="submit"
              className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700"
              disabled={saving}
            >
              {isEditing ? 'Update' : 'Save'}
            </button>
            <button
              type="button"
              className="px-6 py-2 bg-gray-300 text-gray-800 rounded hover:bg-gray-400"
              onClick={resetForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default StripeConfigForm; 