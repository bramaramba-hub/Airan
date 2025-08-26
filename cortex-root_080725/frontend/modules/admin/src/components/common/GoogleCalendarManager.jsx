import React, { useState, useEffect } from 'react';
import { dynamicApi } from '@/services/dynamicApi';
import { Calendar, Clock, MapPin, Users, Plus, Edit2, Trash2, ExternalLink, CheckCircle, XCircle } from 'lucide-react';

const defaultEvent = {
  summary: '',
  description: '',
  start_time: '',
  end_time: '',
  attendees: '',
  location: '',
  meeting_link: false
};

function GoogleCalendarManager() {
  const [configs, setConfigs] = useState([]);
  const [selectedConfig, setSelectedConfig] = useState(null);
  const [event, setEvent] = useState(defaultEvent);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'calendar'

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dynamicApi.getAll('/admin/google-workspace/config');
      const activeConfigs = res.data.filter(config => config.is_active && config.calendar_enabled);
      setConfigs(activeConfigs);
      if (activeConfigs.length > 0) {
        setSelectedConfig(activeConfigs[0]);
        fetchEvents(activeConfigs[0].id);
      }
    } catch (err) {
      setError('Failed to load Google Workspace configurations');
    } finally {
      setLoading(false);
    }
  };

  const fetchEvents = async (configId) => {
    if (!configId) return;
    
    setLoading(true);
    setError(null);
    try {
      const res = await dynamicApi.getAll(`/admin/google-workspace/calendar/events?config_id=${configId}`);
      setEvents(res.data.events || []);
    } catch (err) {
      setError('Failed to load calendar events');
    } finally {
      setLoading(false);
    }
  };

  const handleConfigChange = (e) => {
    const configId = parseInt(e.target.value);
    const config = configs.find(c => c.id === configId);
    setSelectedConfig(config);
    if (config) {
      fetchEvents(config.id);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEvent((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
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
      const attendees = event.attendees 
        ? event.attendees.split(',').map(email => email.trim()).filter(email => email)
        : [];

      const eventData = {
        ...event,
        attendees,
        start_time: new Date(event.start_time).toISOString(),
        end_time: new Date(event.end_time).toISOString()
      };

      const res = await dynamicApi.create(`/admin/google-workspace/calendar/events?config_id=${selectedConfig.id}`, eventData);
      setSuccess('Calendar event created successfully!');
      resetForm();
      fetchEvents(selectedConfig.id);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create calendar event');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event?')) {
      return;
    }
    try {
      await dynamicApi.delete(`/admin/google-workspace/calendar/events/${eventId}?config_id=${selectedConfig.id}`);
      setSuccess('Event deleted successfully');
      fetchEvents(selectedConfig.id);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete event');
    }
  };

  const resetForm = () => {
    setEvent(defaultEvent);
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

  return (
    <div className="max-w-6xl mx-auto bg-white p-8 rounded-xl shadow-lg mt-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold flex items-center gap-2 text-theme-primary">
          <Calendar className="inline-block h-7 w-7 text-theme-primary" /> Google Calendar Manager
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
              Create Event
            </button>
          )}
        </div>
      </div>

      {configs.length === 0 && (
        <div className="text-center py-8">
          <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No active Google Workspace configurations found.</p>
          <p className="text-sm text-gray-500">Please configure Google Workspace integration first.</p>
        </div>
      )}

      {/* Event Creation Form */}
      {isCreating && selectedConfig && (
        <div className="mb-8 border rounded-lg p-6 bg-gray-50">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Plus className="h-5 w-5 text-blue-600" /> Create New Calendar Event
          </h3>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium mb-2">Event Title *</label>
                <input
                  type="text"
                  name="summary"
                  value={event.summary}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                  placeholder="Enter event title"
                />
              </div>
              <div>
                <label className="block font-medium mb-2">Location</label>
                <input
                  type="text"
                  name="location"
                  value={event.location}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  placeholder="Enter location"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium mb-2">Description</label>
              <textarea
                name="description"
                value={event.description}
                onChange={handleChange}
                className="w-full border rounded px-3 py-2"
                rows="3"
                placeholder="Enter event description"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium mb-2">Start Time *</label>
                <input
                  type="datetime-local"
                  name="start_time"
                  value={event.start_time}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                />
              </div>
              <div>
                <label className="block font-medium mb-2">End Time *</label>
                <input
                  type="datetime-local"
                  name="end_time"
                  value={event.end_time}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-medium mb-2">Attendees</label>
              <input
                type="text"
                name="attendees"
                value={event.attendees}
                onChange={handleChange}
                className="w-full border rounded px-3 py-2"
                placeholder="Enter email addresses separated by commas"
              />
              <span className="text-xs text-gray-500">e.g., john@example.com, jane@example.com</span>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                name="meeting_link"
                checked={event.meeting_link}
                onChange={handleChange}
                className="mr-2"
              />
              <label className="font-medium">Include Google Meet link</label>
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
                {saving ? 'Creating...' : 'Create Event'}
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

      {/* Events List */}
      {selectedConfig && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Calendar Events</h3>
            <div className="flex gap-2">
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-1 rounded ${viewMode === 'list' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}
              >
                List View
              </button>
              <button
                onClick={() => setViewMode('calendar')}
                className={`px-3 py-1 rounded ${viewMode === 'calendar' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}
              >
                Calendar View
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Loading events...</p>
            </div>
          ) : events.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No events found</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {events.map((event) => (
                <div key={event.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="font-semibold text-lg">{event.summary}</h4>
                      {event.description && (
                        <p className="text-gray-600 mt-1">{event.description}</p>
                      )}
                      
                      <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-600">
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          <span>{formatDate(event.start.dateTime || event.start.date)}</span>
                          <span>•</span>
                          <span>{formatTime(event.start.dateTime || event.start.date)}</span>
                          {event.end && (
                            <>
                              <span>-</span>
                              <span>{formatTime(event.end.dateTime || event.end.date)}</span>
                            </>
                          )}
                        </div>
                        
                        {event.location && (
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            <span>{event.location}</span>
                          </div>
                        )}
                        
                        {event.attendees && event.attendees.length > 0 && (
                          <div className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            <span>{event.attendees.length} attendee{event.attendees.length !== 1 ? 's' : ''}</span>
                          </div>
                        )}
                      </div>
                      
                      {event.hangoutLink && (
                        <div className="mt-2">
                          <a
                            href={event.hangoutLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800"
                          >
                            <ExternalLink className="h-4 w-4" />
                            Join Google Meet
                          </a>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex gap-2 ml-4">
                      <button
                        onClick={() => handleDelete(event.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                        title="Delete Event"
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

export default GoogleCalendarManager; 