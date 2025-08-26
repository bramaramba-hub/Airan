import React, { useState, useEffect } from 'react';
import { dynamicApi } from '@/services/dynamicApi';
import { Phone, Key, CheckCircle, XCircle, Plus, Trash2, Edit2 } from 'lucide-react';

const defaultConfig = {
  connection_name: '',
  account_sid: '',
  auth_token: '',
  from_number: '',
  is_active: true
};

function TwilioConfigForm() {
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
      const res = await dynamicApi.getAll('/admin/twilio/config');
      setConfigs(res.data);
    } catch (err) {
      setError('Failed to load Twilio configurations');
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
        await dynamicApi.update('/admin/twilio/config', selectedConfig.id, config);
        setSuccess('Twilio configuration updated successfully');
      } else {
        await dynamicApi.create('/admin/twilio/config', config);
        setSuccess('Twilio configuration created successfully');
      }
      resetForm();
      fetchConfigs();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save Twilio config');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (configId) => {
    setTestResult(null);
    setError(null);
    setSuccess(null);
    try {
      const res = await dynamicApi.create(`/admin/twilio/test-connection/${configId}`, {});
      setTestResult(res.data?.message || 'Twilio connection successful!');
    } catch (err) {
      setTestResult(err.response?.data?.detail || 'Twilio connection failed');
    }
  };

  const handleDelete = async (configId) => {
    if (!window.confirm('Are you sure you want to delete this configuration?')) {
      return;
    }
    try {
      await dynamicApi.delete('/admin/twilio/config', configId);
      setSuccess('Twilio configuration deleted successfully');
      fetchConfigs();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete Twilio config');
    }
  };

  const handleEdit = (config) => {
    setSelectedConfig(config);
    setConfig({
      connection_name: config.connection_name,
      account_sid: config.account_sid,
      auth_token: config.auth_token,
      from_number: config.from_number,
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
          <span className="ml-2">Loading Twilio configurations...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto bg-white p-8 rounded-xl shadow-lg mt-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold flex items-center gap-2 text-theme-primary">
          <Phone className="inline-block h-7 w-7 text-theme-primary" /> Twilio Integration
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
                    <p className="text-gray-600 text-sm">Account SID: {config.account_sid}</p>
                    <p className="text-gray-600 text-sm">From Number: {config.from_number}</p>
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
            {selectedConfig ? 'Edit Twilio Configuration' : 'Add Twilio Configuration'}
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
                  placeholder="e.g., Production Twilio"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Account SID
                </label>
                <input
                  type="text"
                  name="account_sid"
                  value={config.account_sid}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-theme-primary"
                  placeholder="Twilio Account SID"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Auth Token
                </label>
                <input
                  type="password"
                  name="auth_token"
                  value={config.auth_token}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-theme-primary"
                  placeholder="Twilio Auth Token"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  From Number
                </label>
                <input
                  type="text"
                  name="from_number"
                  value={config.from_number}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-theme-primary"
                  placeholder="+1234567890"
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
    </div>
  );
}

export default TwilioConfigForm; 