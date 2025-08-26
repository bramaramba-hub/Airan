import React, { useState, useEffect } from 'react';
import { X, Send, Paperclip, User, Mail } from 'lucide-react';
import QuotationPDFDocument from './QuotationPDFDocument';

function EmailQuotationModal({ quotationData, customerData, onClose, onSend }) {
  const [form, setForm] = useState({
    to: '',
    cc: '',
    bcc: '',
    subject: `Quotation - ${quotationData?.studyTitle || 'Study'}`,
    message: '',
    attachment: true
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Auto-populate recipient from customer data and update if customer changes
  useEffect(() => {
    if (customerData?.email) {
      setForm(prev => ({ ...prev, to: customerData.email }));
    }
  }, [customerData]);

  // Generate default email message
  useEffect(() => {
    if (quotationData?.studyTitle) {
      const defaultMessage = `Dear ${customerData?.name || 'Valued Customer'},

Please find attached our quotation for the study: "${quotationData.studyTitle}".

Quotation Details:
- Study Title: ${quotationData.studyTitle}
- Quotation Date: ${quotationData.quotationDate}
- Expiration Date: ${quotationData.expiration}
- Protocol Number: ${quotationData.protocolNumber}
- Drug/Molecule: ${quotationData.drugName}

Please review the attached quotation and let us know if you have any questions.

Best regards,
Your Company Team`;

      setForm(prev => ({ ...prev, message: defaultMessage }));
    }
  }, [quotationData, customerData]);

  const handleSend = async () => {
    if (!form.to.trim()) {
      setError('Please enter a recipient email address');
      return;
    }

    if (!form.subject.trim()) {
      setError('Please enter an email subject');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await onSend({
        ...form,
        quotationData,
        customerData
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to send email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Mail size={20} className="text-green-700" />
            <h2 className="text-xl font-semibold text-gray-900">Send Quotation by Email</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-4 overflow-y-auto max-h-[calc(90vh-140px)]">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Recipients */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="flex items-center text-green-900 font-semibold text-sm mb-1">
                <User size={14} className="mr-1" /> To *
              </label>
              <input
                type="email"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500"
                value={form.to}
                onChange={e => setForm(prev => ({ ...prev, to: e.target.value }))}
                placeholder="recipient@example.com"
              />
            </div>
            <div>
              <label className="flex items-center text-green-900 font-semibold text-sm mb-1">
                <Mail size={14} className="mr-1" /> CC
              </label>
              <input
                type="email"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500"
                value={form.cc}
                onChange={e => setForm(prev => ({ ...prev, cc: e.target.value }))}
                placeholder="cc@example.com"
              />
            </div>
            <div>
              <label className="flex items-center text-green-900 font-semibold text-sm mb-1">
                <Mail size={14} className="mr-1" /> BCC
              </label>
              <input
                type="email"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500"
                value={form.bcc}
                onChange={e => setForm(prev => ({ ...prev, bcc: e.target.value }))}
                placeholder="bcc@example.com"
              />
            </div>
          </div>

          {/* Subject */}
          <div className="mb-4">
            <label className="flex items-center text-green-900 font-semibold text-sm mb-1">
              <Mail size={14} className="mr-1" /> Subject *
            </label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500"
              value={form.subject}
              onChange={e => setForm(prev => ({ ...prev, subject: e.target.value }))}
              placeholder="Email subject"
            />
          </div>

          {/* Message */}
          <div className="mb-4">
            <label className="flex items-center text-green-900 font-semibold text-sm mb-1">
              <Mail size={14} className="mr-1" /> Message
            </label>
            <textarea
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500"
              rows={8}
              value={form.message}
              onChange={e => setForm(prev => ({ ...prev, message: e.target.value }))}
              placeholder="Enter your message here..."
            />
          </div>

          {/* Attachment */}
          <div className="mb-4">
            <label className="flex items-center text-green-900 font-semibold text-sm mb-1">
              <Paperclip size={14} className="mr-1" /> Attachments
            </label>
            <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded">
              <input
                type="checkbox"
                checked={form.attachment}
                onChange={e => setForm(prev => ({ ...prev, attachment: e.target.checked }))}
                className="text-green-600 focus:ring-green-500"
              />
              <span className="text-sm text-green-800">
                Include quotation as PDF attachment
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={handleSend}
            disabled={loading}
            className="px-4 py-2 bg-green-600 text-white rounded text-sm font-medium hover:bg-green-700 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Sending...
              </>
            ) : (
              <>
                <Send size={14} />
                Send Email
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default EmailQuotationModal; 