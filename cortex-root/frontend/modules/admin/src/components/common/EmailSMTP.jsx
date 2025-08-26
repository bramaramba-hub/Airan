import React, { useEffect, useState } from 'react';
import { dynamicApi } from '@/services/dynamicApi';
import { Mail, Lock, User, Server, AtSign, CheckCircle, XCircle, Plus, Trash2, Edit2 } from 'lucide-react';

const defaultConfig = {
  connection_name: '',
  host: '',
  port: 587,
  username: '',
  password: '',
  use_tls: true,
  use_ssl: false,
  from_email: '',
  is_active: true,
};

function EmailSMTP() {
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
      const res = await dynamicApi.getAll('/admin/smtp');
      setConfigs(res.data);
    } catch (err) {
      setError('Failed to load SMTP configurations');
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
        await dynamicApi.update('/admin/smtp', selectedConfig.id, config);
        setSuccess('SMTP configuration updated successfully');
      } else {
        await dynamicApi.create('/admin/smtp', config);
        setSuccess('SMTP configuration created successfully');
      }
      resetForm();
      fetchConfigs();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save SMTP config');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (configId) => {
    setTestResult(null);
    setError(null);
    setSuccess(null);
    try {
      const configToTest = configs.find(c => c.id === configId);
      const res = await dynamicApi.create('/admin/smtp/test', configToTest);
      setTestResult(res.data?.detail || 'SMTP connection successful!');
    } catch (err) {
      setTestResult(err.response?.data?.detail || 'SMTP connection failed');
    }
  };

  const handleDelete = async (configId) => {
    console.log('Deleting SMTP config with id:', configId);
    if (!window.confirm('Are you sure you want to delete this configuration?')) {
      return;
    }
    try {
      await dynamicApi.delete('/admin/smtp', configId);
      setSuccess('SMTP configuration deleted successfully');
      fetchConfigs();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete SMTP config');
    }
  };

  const handleEdit = (config) => {
    setSelectedConfig(config);
    setConfig({
      connection_name: config.connection_name,
      host: config.host,
      port: config.port,
      username: config.username,
      password: config.password,
      use_tls: config.use_tls,
      use_ssl: config.use_ssl,
      from_email: config.from_email,
      is_active: config.is_active
    });
    setIsEditing(true);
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
          <Mail className="inline-block h-7 w-7 text-theme-primary" /> SMTP Configuration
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
                    <p className="text-sm text-gray-600">Host: {config.host}:{config.port}</p>
                    <p className="text-sm text-gray-600">Username: {config.username}</p>
                    <p className="text-sm text-gray-600">From: {config.from_email}</p>
                    <p className="text-sm text-gray-600">Status: {config.is_active ? 'Active' : 'Inactive'}</p>
                    <p className="text-sm text-gray-600">
                      Security: {config.use_ssl ? 'SSL' : config.use_tls ? 'TLS' : 'None'}
                    </p>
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
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Connection Name */}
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
                placeholder="e.g., Gmail SMTP, Office 365 SMTP"
              />
            </div>
          </div>

          {/* SMTP Server Section */}
          <div>
            <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
              <Server className="h-5 w-5 text-gray-500" /> SMTP Server
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium">Host</label>
                <input
                  type="text"
                  name="host"
                  value={config.host}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                  placeholder="smtp.example.com"
                />
              </div>
              <div>
                <label className="block font-medium">Port</label>
                <input
                  type="number"
                  name="port"
                  value={config.port}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                  placeholder="587"
                />
              </div>
            </div>
          </div>

          {/* Authentication Section */}
          <div>
            <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
              <User className="h-5 w-5 text-gray-500" /> Authentication
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium">Username</label>
                <input
                  type="text"
                  name="username"
                  value={config.username}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                  placeholder="your@email.com"
                />
              </div>
              <div>
                <label className="block font-medium">Password</label>
                <input
                  type="password"
                  name="password"
                  value={config.password}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                  placeholder="App password or SMTP password"
                />
                <span className="text-xs text-gray-400">Use an app password for Gmail/Outlook.</span>
              </div>
            </div>
          </div>

          {/* Security Section */}
          <div>
            <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
              <Lock className="h-5 w-5 text-gray-500" /> Security
            </h3>
            <div className="flex items-center gap-8">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="use_tls"
                  checked={config.use_tls}
                  onChange={handleChange}
                  className="mr-2"
                />
                Use TLS
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="use_ssl"
                  checked={config.use_ssl}
                  onChange={handleChange}
                  className="mr-2"
                />
                Use SSL
              </label>
            </div>
            <span className="text-xs text-gray-400 block mt-1">For Gmail, use TLS (port 587) or SSL (port 465).</span>
          </div>

          {/* Sender Section */}
          <div>
            <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
              <AtSign className="h-5 w-5 text-gray-500" /> Sender
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium">From Email</label>
                <input
                  type="email"
                  name="from_email"
                  value={config.from_email}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                  placeholder="your@email.com"
                />
                <span className="text-xs text-gray-400">This will appear as the sender address.</span>
              </div>
              <div className="flex items-center h-full mt-6">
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
          </div>

          {/* Error/Success/Test Result */}
          {(error || success || testResult) && (
            <div className="flex items-center gap-2">
              {error && <><XCircle className="h-5 w-5 text-red-500" /><span className="text-red-600">{error}</span></>}
              {success && <><CheckCircle className="h-5 w-5 text-green-500" /><span className="text-green-600">{success}</span></>}
              {testResult && (
                <span className={`flex items-center gap-1 ${testResult.includes('success') ? 'text-green-600' : 'text-red-600'}`}>
                  {testResult.includes('success') ? <CheckCircle className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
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

export default EmailSMTP; 