import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, Users, MapPin, Video, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import { dynamicApi } from '@/services/dynamicApi';

const MeetingSchedulingModal = ({ isOpen, onClose, leadData }) => {
  // Comment out Microsoft 365 related state
  // const [meetingType, setMeetingType] = useState('teams'); // 'teams' or 'calendar'
  // const [configs, setConfigs] = useState([]);
  // const [selectedConfig, setSelectedConfig] = useState(null);
  
  // Add Google Calendar related state
  const [meetingType, setMeetingType] = useState('google_calendar'); // 'google_calendar' or 'google_meet'
  const [googleConfigs, setGoogleConfigs] = useState([]);
  const [selectedGoogleConfig, setSelectedGoogleConfig] = useState(null);
  const [defaultGoogleConfig, setDefaultGoogleConfig] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [formData, setFormData] = useState({
    subject: '',
    body: '',
    start_time: '',
    duration_minutes: 60,
    attendees: '',
    location: '',
    // Comment out Teams-specific settings
    // allow_meeting_chat: 'enabled',
    // allow_attendees_to_start: true,
    // lobby_bypass_settings: 'everyone'
    
    // Add Google Meet specific settings
    include_meet_link: false
  });

  useEffect(() => {
    if (isOpen) {
      fetchGoogleConfigs();
      // Pre-fill form with lead data
      if (leadData) {
        setFormData(prev => ({
          ...prev,
          subject: leadData.name || '',
          body: leadData.description || '',
          attendees: leadData.email_from || ''
        }));
      }
    }
  }, [isOpen, leadData]);

  // Comment out Microsoft 365 config fetching
  // const fetchConfigs = async () => {
  //   setLoading(true);
  //   setError(null);
  //   try {
  //     const res = await dynamicApi.getAll('/admin/microsoft365/config');
  //     const activeConfigs = res.data.filter(config => config.is_active);
  //     setConfigs(activeConfigs);
  //     if (activeConfigs.length > 0) {
  //       setSelectedConfig(activeConfigs[0]);
  //     }
  //   } catch (err) {
  //     setError('Failed to load Microsoft 365 configurations');
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  // Add Google Workspace config fetching
  const fetchGoogleConfigs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dynamicApi.getAll('/admin/google-workspace/config');
      const activeConfigs = res.data.filter(config => config.is_active && config.calendar_enabled);
      setGoogleConfigs(activeConfigs);
      if (activeConfigs.length > 0) {
        // Set the first config as default
        setDefaultGoogleConfig(activeConfigs[0]);
        setSelectedGoogleConfig(activeConfigs[0]);
      }
    } catch (err) {
      setError('Failed to load Google Workspace configurations');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedGoogleConfig) {
      setError('Please select a Google Workspace configuration');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      // Parse attendees from comma-separated string and add lead's email
      let attendees = formData.attendees 
        ? formData.attendees.split(',').map(email => email.trim()).filter(email => email)
        : [];
      
      // Automatically add lead's email as attendee if not already included
      if (leadData?.email_from && !attendees.includes(leadData.email_from)) {
        attendees.push(leadData.email_from);
      }

      if (meetingType === 'google_meet') {
        // Create Google Meet
        const meetData = {
          title: formData.subject,
          description: formData.body,
          start_time: new Date(formData.start_time).toISOString(),
          attendees,
          duration_minutes: parseInt(formData.duration_minutes)
        };
        const res = await dynamicApi.create(`/admin/google-workspace/meets?config_id=${selectedGoogleConfig.id}`, meetData);
        setSuccess('Google Meet created successfully!');
      } else {
        // Create Google Calendar event
        // Calculate end time for calendar event
        const startTime = new Date(formData.start_time);
        const endTime = new Date(startTime.getTime() + (parseInt(formData.duration_minutes) * 60000));
        
        const eventData = {
          summary: formData.subject,
          description: formData.body,
          start_time: new Date(formData.start_time).toISOString(),
          end_time: endTime.toISOString(),
          attendees,
          location: formData.location,
          meeting_link: formData.include_meet_link
        };

        const res = await dynamicApi.create(`/admin/google-workspace/calendar/events?config_id=${selectedGoogleConfig.id}`, eventData);
        setSuccess('Google Calendar event created successfully!');
      }

      // Reset form after successful creation
      setTimeout(() => {
        onClose();
        setFormData({
          subject: '',
          body: '',
          start_time: '',
          duration_minutes: 60,
          attendees: '',
          location: '',
          include_meet_link: false
        });
      }, 2000);

    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create meeting');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Calendar className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Schedule Meeting</h2>
              <p className="text-sm text-gray-600">Create a meeting with {leadData?.contact_name || 'the contact'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-600 mt-2">Loading configurations...</p>
            </div>
          ) : googleConfigs.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <p className="text-gray-600">No Google Workspace configurations found.</p>
              <p className="text-sm text-gray-500">Please configure Google Workspace integration first.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Configuration Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Google Workspace Configuration</label>
                <select
                  value={selectedGoogleConfig?.id || ''}
                  onChange={(e) => setSelectedGoogleConfig(googleConfigs.find(c => c.id === parseInt(e.target.value)))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {googleConfigs.map(config => (
                    <option key={config.id} value={config.id}>
                      {config.connection_name} ({config.user_email})
                    </option>
                  ))}
                </select>
              </div>

              {/* Meeting Type Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">Meeting Type</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="meetingType"
                      value="google_calendar"
                      checked={meetingType === 'google_calendar'}
                      onChange={(e) => setMeetingType(e.target.value)}
                      className="text-blue-600"
                    />
                    <Calendar className="h-5 w-5 text-green-600" />
                    <span>Google Calendar Event</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="meetingType"
                      value="google_meet"
                      checked={meetingType === 'google_meet'}
                      onChange={(e) => setMeetingType(e.target.value)}
                      className="text-blue-600"
                    />
                    <Video className="h-5 w-5 text-blue-600" />
                    <span>Google Meet</span>
                  </label>
                </div>
              </div>

              {/* Basic Meeting Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Subject *</label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Meeting subject"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
                  <select
                    name="duration_minutes"
                    value={formData.duration_minutes}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value={15}>15 minutes</option>
                    <option value={30}>30 minutes</option>
                    <option value={60}>1 hour</option>
                    <option value={90}>1.5 hours</option>
                    <option value={120}>2 hours</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Time *</label>
                  <input
                    type="datetime-local"
                    name="start_time"
                    value={formData.start_time}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Meeting location"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Additional Attendees</label>
                <input
                  type="text"
                  name="attendees"
                  value={formData.attendees}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter email addresses separated by commas"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Lead's email ({leadData?.email_from || 'N/A'}) will be automatically added as attendee
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  name="body"
                  value={formData.body}
                  onChange={handleChange}
                  rows={3}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Meeting description or agenda"
                />
              </div>

              {/* Google Calendar specific settings */}
              {meetingType === 'google_calendar' && (
                <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Google Calendar Settings
                  </h4>
                  <div className="space-y-3">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name="include_meet_link"
                        checked={formData.include_meet_link}
                        onChange={handleChange}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">Include Google Meet link in calendar event</span>
                    </label>
                    <p className="text-xs text-gray-500">
                      Email notifications will be sent automatically by Google Calendar
                    </p>
                  </div>
                </div>
              )}

              {/* Comment out Teams-specific settings */}
              {/* {meetingType === 'teams' && (
                <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                    <Video className="h-4 w-4" />
                    Teams Meeting Settings
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Meeting Chat</label>
                      <select
                        name="allow_meeting_chat"
                        value={formData.allow_meeting_chat}
                        onChange={handleChange}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="enabled">Enabled</option>
                        <option value="disabled">Disabled</option>
                        <option value="enabledExceptPresenters">Enabled (except presenters)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Lobby Settings</label>
                      <select
                        name="lobby_bypass_settings"
                        value={formData.lobby_bypass_settings}
                        onChange={handleChange}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="everyone">Everyone</option>
                        <option value="organization">Organization only</option>
                        <option value="organizationAndFederated">Organization and federated</option>
                        <option value="invited">Invited only</option>
                      </select>
                    </div>
                  </div>
                  <div className="mt-3">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name="allow_attendees_to_start"
                        checked={formData.allow_attendees_to_start}
                        onChange={handleChange}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">Allow attendees to start the meeting</span>
                    </label>
                  </div>
                </div>
              )} */}

              {/* Error/Success Messages */}
              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-red-500" />
                  <span className="text-red-700">{error}</span>
                </div>
              )}
              {success && (
                <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <span className="text-green-700">{success}</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-2"
                >
                  {saving ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Creating...
                    </>
                  ) : (
                    <>
                      <Calendar className="h-4 w-4" />
                      Create Meeting
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default MeetingSchedulingModal; 