import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Settings, Clock, Mail, User, Target, AlertTriangle, CheckCircle, X } from 'lucide-react';

const triggerTypes = [
  { value: 'on_campaign_start', label: 'On Campaign Start', icon: <Target size={14} />, description: 'Send immediately when campaign starts' },
  { value: 'after_previous_sent', label: 'After Previous Sent', icon: <Clock size={14} />, description: 'Send after previous email is sent' },
  { value: 'if_opened', label: 'If Opened', icon: <CheckCircle size={14} />, description: 'Send only if previous email was opened' },
  { value: 'if_not_opened', label: 'If Not Opened', icon: <AlertTriangle size={14} />, description: 'Send only if previous email was not opened' },
  { value: 'if_clicked', label: 'If Clicked', icon: <CheckCircle size={14} />, description: 'Send only if previous email was clicked' },
  { value: 'if_not_clicked', label: 'If Not Clicked', icon: <AlertTriangle size={14} />, description: 'Send only if previous email was not clicked' },
  { value: 'if_replied', label: 'If Replied', icon: <Mail size={14} />, description: 'Send only if subscriber replied' },
  { value: 'if_bounced', label: 'If Bounced', icon: <X size={14} />, description: 'Send only if previous email bounced' },
  { value: 'on_specific_date', label: 'On Specific Date', icon: <Clock size={14} />, description: 'Send on a specific date and time' },
  { value: 'after_days', label: 'After X Days', icon: <Clock size={14} />, description: 'Send after a specific number of days' },
];

const delayUnits = [
  { value: 'minutes', label: 'Minutes' },
  { value: 'hours', label: 'Hours' },
  { value: 'days', label: 'Days' },
  { value: 'weeks', label: 'Weeks' },
];

// Triggers that require a dependency on a previous mailing
const conditionalTriggers = [
  'if_opened', 'if_not_opened', 'if_clicked', 'if_not_clicked', 'if_replied', 'if_bounced'
];

function AutomationStepCard({ step, stepOrder, mailings, onChange, onDelete, allSteps = [] }) {
  const [isExpanded, setIsExpanded] = useState(false);

  const selectedMailing = mailings.find(m => m.id == step.mailingId);
  const selectedTrigger = triggerTypes.find(t => t.value === step.triggerType);

  // Find previous mailings (steps before this one with a mailing selected)
  const previousMailingOptions = (allSteps || [])
    .filter(s => s.stepOrder < stepOrder && s.mailingId)
    .map(s => {
      const m = mailings.find(mailing => mailing.id == s.mailingId);
      return m ? { value: s.mailingId, label: m.subject || m.name || `Mailing ${m.id}` } : null;
    })
    .filter(Boolean);

  const handleMailingChange = (mailingId) => {
    onChange({ ...step, mailingId: mailingId ? parseInt(mailingId) : null });
  };

  const handleTriggerChange = (triggerType) => {
    // If changing to a non-conditional trigger, clear dependsOnMailingId
    if (!conditionalTriggers.includes(triggerType)) {
      onChange({ ...step, triggerType, dependsOnMailingId: undefined });
    } else {
      onChange({ ...step, triggerType });
    }
  };

  const handleDependsOnMailingChange = (mailingId) => {
    onChange({ ...step, dependsOnMailingId: mailingId ? parseInt(mailingId) : undefined });
  };

  const getStepStatus = () => {
    if (!step.mailingId) return { status: 'incomplete', label: 'Missing Mailing', color: 'text-red-600' };
    if (!step.triggerType) return { status: 'incomplete', label: 'Missing Trigger', color: 'text-red-600' };
    if (conditionalTriggers.includes(step.triggerType) && !step.dependsOnMailingId && previousMailingOptions.length > 0) {
      return { status: 'incomplete', label: 'Select dependency', color: 'text-red-600' };
    }
    return { status: 'complete', label: 'Ready', color: 'text-green-600' };
  };

  const stepStatus = getStepStatus();

  // Find the label for the dependency, if set
  const dependsOnMailingLabel = step.dependsOnMailingId
    ? (mailings.find(m => m.id == step.dependsOnMailingId)?.subject || mailings.find(m => m.id == step.dependsOnMailingId)?.name)
    : null;

  return (
    <div className="border border-gray-200 rounded-lg bg-white shadow-sm hover:shadow-md transition-shadow">
      {/* Step Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-8 h-8 bg-green-100 text-green-700 rounded-full font-bold text-sm">
            {stepOrder}
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-900">
              {selectedMailing ? selectedMailing.subject || selectedMailing.name : 'Select Mailing'}
            </span>
            {stepStatus.status === 'complete' && (
              <CheckCircle size={16} className="text-green-500" />
            )}
            {stepStatus.status === 'incomplete' && (
              <AlertTriangle size={16} className="text-red-500" />
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <span className={`text-sm font-medium ${stepStatus.color}`}>
            {stepStatus.label}
          </span>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 hover:bg-gray-100 rounded"
          >
            {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
          <button
            onClick={onDelete}
            className="p-1 hover:bg-red-100 text-red-600 rounded"
            title="Delete Step"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Step Content */}
      {isExpanded && (
        <div className="p-4 space-y-4">
          {/* Mailing Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Mail size={14} className="inline mr-1" />
              Select Mailing
            </label>
            <select
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              value={step.mailingId || ''}
              onChange={e => handleMailingChange(e.target.value)}
            >
              <option value="">Choose a mailing...</option>
              {mailings.map(mailing => (
                <option key={mailing.id} value={mailing.id}>
                  {mailing.subject || mailing.name || `Mailing ${mailing.id}`}
                </option>
              ))}
            </select>
            {selectedMailing && (
              <div className="mt-2 text-xs text-gray-600">
                <span className="font-medium">Subject:</span> {selectedMailing.subject || 'No subject'} | 
                <span className="font-medium ml-2">Status:</span> {selectedMailing.status || 'Draft'}
              </div>
            )}
          </div>

          {/* Trigger Configuration */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Settings size={14} className="inline mr-1" />
              Trigger Type
            </label>
            <select
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              value={step.triggerType}
              onChange={e => handleTriggerChange(e.target.value)}
            >
              {triggerTypes.map(trigger => (
                <option key={trigger.value} value={trigger.value}>
                  {trigger.label}
                </option>
              ))}
            </select>
            {selectedTrigger && (
              <div className="mt-2 text-xs text-gray-600 flex items-center gap-1">
                {selectedTrigger.icon}
                {selectedTrigger.description}
              </div>
            )}
          </div>

          {/* Depends on Mailing Dropdown for Conditional Triggers */}
          {conditionalTriggers.includes(step.triggerType) && previousMailingOptions.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Depends on Mailing
              </label>
              <select
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                value={step.dependsOnMailingId || ''}
                onChange={e => handleDependsOnMailingChange(e.target.value)}
              >
                <option value="">Select previous mailing...</option>
                {previousMailingOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          )}

          {/* Delay Configuration */}
          {(conditionalTriggers.includes(step.triggerType) || step.triggerType === 'after_previous_sent' || step.triggerType === 'after_days') && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Clock size={14} className="inline mr-1" />
                  Delay
                </label>
                <input
                  type="number"
                  min={0}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  value={step.delay || 0}
                  onChange={e => onChange({ ...step, delay: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Unit</label>
                <select
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  value={step.delayUnit || 'hours'}
                  onChange={e => onChange({ ...step, delayUnit: e.target.value })}
                >
                  {delayUnits.map(unit => (
                    <option key={unit.value} value={unit.value}>{unit.label}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Specific Date Configuration */}
          {step.triggerType === 'on_specific_date' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Clock size={14} className="inline mr-1" />
                Send Date & Time
              </label>
              <input
                type="datetime-local"
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                value={step.specificDate || ''}
                onChange={e => onChange({ ...step, specificDate: e.target.value })}
              />
            </div>
          )}

          {/* Step Summary */}
          <div className="bg-gray-50 rounded-md p-3">
            <div className="text-xs text-gray-600">
              <div className="font-medium mb-1">Step Summary:</div>
              <div>• Send: <span className="font-medium">{selectedMailing ? (selectedMailing.subject || selectedMailing.name) : 'No mailing selected'}</span></div>
              <div>• When: <span className="font-medium">{selectedTrigger ? selectedTrigger.label : 'No trigger selected'}</span></div>
              {conditionalTriggers.includes(step.triggerType) && dependsOnMailingLabel && (
                <div>• Depends on: <span className="font-medium">{dependsOnMailingLabel}</span></div>
              )}
              {step.delay > 0 && (
                <div>• Delay: <span className="font-medium">{step.delay} {step.delayUnit}</span></div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AutomationStepCard; 