import React, { useState, useEffect } from 'react';
import { dynamicApi } from '@/services/dynamicApi';
import { Video, Clock, Users, Plus, Trash2, ExternalLink, CheckCircle, XCircle, Calendar } from 'lucide-react';

const defaultMeet = {
  title: '',
  description: '',
  start_time: '',
  duration_minutes: 60,
  attendees: ''
};

function GoogleMeetManager() {
  const [configs, setConfigs] = useState([]);
  const [selectedConfig, setSelectedConfig] = useState(null);
  const [meet, setMeet] = useState(defaultMeet);
  const [meets, setMeets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dynamicApi.getAll('/admin/google-workspace/config');
      const activeConfigs = res.data.filter(config => config.is_active && config.meets_enabled);
      setConfigs(activeConfigs);
      if (activeConfigs.length > 0) {
        setSelectedConfig(activeConfigs[0]);
        fetchMeets(activeConfigs[0].id);
      }
    } catch (err) {
      setError('Failed to load Google Workspace configurations');
    } finally {
      setLoading(false);
    }
  };

  const fetchMeets = async (configId) => {
    if (!configId) return;
    
    setLoading(true);
    setError(null);
    try {
      // For now, we'll fetch from calendar events that have meet links
      const res = await dynamicApi.getAll(`/admin/google-workspace/calendar/events?config_id=${configId}`);
      const meetEvents = (res.data.events || []).filter(event => event.hangoutLink);
      setMeets(meetEvents);
    } catch (err) {
      setError('Failed to load Google Meet meetings');
    } finally {
      setLoading(false);
    }
  };

  const handleConfigChange = (e) => {
    const configId = parseInt(e.target.value);
    const config = configs.find(c => c.id === configId);
    setSelectedConfig(config);
    if (config) {
      fetchMeets(config.id);
    }
  };

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setMeet((prev) => ({
      ...prev,
      [name]: type === 'number' ? parseInt(value) : value,
    }));
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedConfig) {
      setError('Please select a Google Workspace configuration');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);
    
    try {
      // Parse attendees from comma-separated string
      const attendees = meet.attendees 
        ? meet.attendees.split(',').map(email => email.trim()).filter(email => email)
        : [];

      const meetData = {
        ...meet,
        attendees,
        start_time: new Date(meet.start_time).toISOString()
      };

      const res = await dynamicApi.create(`/admin/google-workspace/meets?config_id=${selectedConfig.id}`, meetData);
      setSuccess('Google Meet created successfully!');
      resetForm();
      fetchMeets(selectedConfig.id);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create Google Meet');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this meeting?')) {
      return;
    }
    try {
      await dynamicApi.delete(`/admin/google-workspace/calendar/events/${eventId}?config_id=${selectedConfig.id}`);
      setSuccess('Meeting deleted successfully');
      fetchMeets(selectedConfig.id);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete meeting');
    }
  };

  const resetForm = () => {
    setMeet(defaultMeet);
    setIsCreating(false);
  };

  const formatDateTime = (dateTimeStr) => {
    return new Date(dateTimeStr).toLocaleString();
  };

  const formatDate = (dateTimeStr) => {
    return new Date(dateTimeStr).toLocaleDateString();
  };

  const formatTime = (dateTimeStr) => {
    return new Date(dateTimeStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getDurationText = (startTime, endTime) => {
    if (!startTime || !endTime) return '';
    const start = new Date(startTime);
    const end = new Date(endTime);
    const diffMs = end - start;
    const diffMins = Math.round(diffMs / 60000);
    return `${diffMins} minutes`;
  };

  return (
    <div className="max-w-6xl mx-auto bg-white p-8 rounded-xl shadow-lg mt-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold flex items-center gap-2 text-theme-primary">
          <Video className="inline-block h-7 w-7 text-theme-primary" /> Google Meet Manager
        </h2>
        <div className="flex gap-4">
          <select
            value={selectedConfig?.id || ''}
            onChange={handleConfigChange}
            className="border rounded px-3 py-2"
            disabled={configs.length === 0}
          >
            <option value="">Select Configuration</option>
            {configs.map(config => (
              <option key={config.id} value={config.id}>
                {config.connection_name} ({config.user_email})
              </option>
            ))}
          </select>
          {selectedConfig && (
            <button
              onClick={() => setIsCreating(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Create Meeting
            </button>
          )}
        </div>
      </div>

      {configs.length === 0 && (
        <div className="text-center py-8">
          <Video className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No active Google Workspace configurations found.</p>
          <p className="text-sm text-gray-500">Please configure Google Workspace integration with Meet enabled first.</p>
        </div>
      )}

      {/* Meeting Creation Form */}
      {isCreating && selectedConfig && (
        <div className="mb-8 border rounded-lg p-6 bg-gray-50">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Plus className="h-5 w-5 text-blue-600" /> Create New Google Meet
          </h3>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium mb-2">Meeting Title *</label>
                <input
                  type="text"
                  name="title"
                  value={meet.title}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                  placeholder="Enter meeting title"
                />
              </div>
              <div>
                <label className="block font-medium mb-2">Duration (minutes) *</label>
                <input
                  type="number"
                  name="duration_minutes"
                  value={meet.duration_minutes}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                  min="15"
                  max="480"
                  step="15"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium mb-2">Description</label>
              <textarea
                name="description"
                value={meet.description}
                onChange={handleChange}
                className="w-full border rounded px-3 py-2"
                rows="3"
                placeholder="Enter meeting description"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium mb-2">Start Time *</label>
                <input
                  type="datetime-local"
                  name="start_time"
                  value={meet.start_time}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                />
              </div>
              <div>
                <label className="block font-medium mb-2">Attendees</label>
                <input
                  type="text"
                  name="attendees"
                  value={meet.attendees}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  placeholder="Enter email addresses separated by commas"
                />
                <span className="text-xs text-gray-500">e.g., john@example.com, jane@example.com</span>
              </div>
            </div>

            {/* Error/Success Messages */}
            {(error || success) && (
              <div className="flex items-center gap-2">
                {error && <><XCircle className="h-5 w-5 text-red-500" /><span className="text-red-600">{error}</span></>}
                {success && <><CheckCircle className="h-5 w-5 text-green-500" /><span className="text-green-600">{success}</span></>}
              </div>
            )}

            <div className="flex justify-end gap-4">
              <button
                type="submit"
                className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 font-semibold shadow"
                disabled={saving}
              >
                {saving ? 'Creating...' : 'Create Meeting'}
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
        </div>
      )}

      {/* Meetings List */}
      {selectedConfig && (
        <div>
          <h3 className="text-lg font-semibold mb-4">Google Meet Meetings</h3>

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Loading meetings...</p>
            </div>
          ) : meets.length === 0 ? (
            <div className="text-center py-8">
              <Video className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No meetings found</p>
              <p className="text-sm text-gray-500">Create your first Google Meet meeting above.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {meets.map((meeting) => (
                <div key={meeting.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="font-semibold text-lg">{meeting.summary}</h4>
                      {meeting.description && (
                        <p className="text-gray-600 mt-1">{meeting.description}</p>
                      )}
                      
                      <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-600">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          <span>{formatDate(meeting.start.dateTime || meeting.start.date)}</span>
                        </div>
                        
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          <span>{formatTime(meeting.start.dateTime || meeting.start.date)}</span>
                          {meeting.end && (
                            <>
                              <span>-</span>
                              <span>{formatTime(meeting.end.dateTime || meeting.end.date)}</span>
                              <span>({getDurationText(meeting.start.dateTime, meeting.end.dateTime)})</span>
                            </>
                          )}
                        </div>
                        
                        {meeting.attendees && meeting.attendees.length > 0 && (
                          <div className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            <span>{meeting.attendees.length} attendee{meeting.attendees.length !== 1 ? 's' : ''}</span>
                          </div>
                        )}
                      </div>
                      
                      {meeting.hangoutLink && (
                        <div className="mt-3">
                          <a
                            href={meeting.hangoutLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                          >
                            <Video className="h-4 w-4" />
                            Join Google Meet
                          </a>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex gap-2 ml-4">
                      <button
                        onClick={() => handleDelete(meeting.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                        title="Delete Meeting"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default GoogleMeetManager; 