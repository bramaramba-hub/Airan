import React, { useState, useEffect } from 'react';
import axios from 'axios';

const ContactForm = () => {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    location: '',
    email: '',
    phone: '',
    message: '',
    campaign_id: '',
    source_id: '',
    company: '',
    industry: '',
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState(null);

  // Parse URL params for campaign_id and source_id
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const campaign_id = params.get('campaign_id') || '';
    const source_id = params.get('source_id') || '';
    setForm(f => ({ ...f, campaign_id, source_id }));
  }, []);

  const handleChange = e => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    setSuccess(null);
    setError(null);
    // Validation for required fields
    if (!form.firstName || !form.lastName || !form.location || !form.email || !form.phone) {
      setError('Please fill in all required fields.');
      setLoading(false);
      return;
    }
    try {
      const res = await axios.post('/api/contact/submit', form);
      if (res.data && res.data.success) {
        setSuccess('Thank you! Your inquiry has been submitted.');
        setForm(f => ({ ...f, firstName: '', lastName: '', location: '', email: '', phone: '', message: '', company: '', industry: '' }));
      } else {
        setError('Something went wrong. Please try again.');
      }
    } catch (err) {
      setError('Submission failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <img
        src="/contact-banner.jpg"
        alt="Contact Banner"
        style={{
          width: '100vw',
          height: '140px',
          objectFit: 'cover',
          display: 'block',
          margin: '0 auto 1rem auto',
          background: '#e6f0fa'
        }}
      />
      <div className="max-w-lg mx-auto mt-10 p-8 bg-white rounded-xl shadow-lg">
        <h2 className="text-2xl font-bold mb-6 text-center text-green-800">Contact Us</h2>
        {success && <div className="mb-4 p-3 bg-green-100 text-green-800 rounded">{success}</div>}
        {error && <div className="mb-4 p-3 bg-red-100 text-red-800 rounded">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex gap-4">
            <div className="w-1/2">
              <label className="block text-sm font-medium text-gray-700">First Name<span className="text-red-500">*</span></label>
              <input
                type="text"
                name="firstName"
                value={form.firstName}
                onChange={handleChange}
                required
                className="mt-1 w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none"
                placeholder="First"
              />
            </div>
            <div className="w-1/2">
              <label className="block text-sm font-medium text-gray-700">Last Name<span className="text-red-500">*</span></label>
              <input
                type="text"
                name="lastName"
                value={form.lastName}
                onChange={handleChange}
                required
                className="mt-1 w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none"
                placeholder="Last"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Company Name</label>
            <input
              type="text"
              name="company"
              value={form.company || ''}
              onChange={handleChange}
              className="mt-1 w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none"
              placeholder="Company Name (optional)"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Industry</label>
            <input
              type="text"
              name="industry"
              value={form.industry || ''}
              onChange={handleChange}
              className="mt-1 w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none"
              placeholder="Industry (optional)"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Location<span className="text-red-500">*</span></label>
            <input
              type="text"
              name="location"
              value={form.location}
              onChange={handleChange}
              required
              className="mt-1 w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none"
              placeholder="Location"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Business Email<span className="text-red-500">*</span></label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              className="mt-1 w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none"
              placeholder="you@email.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Phone<span className="text-red-500">*</span></label>
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              required
              className="mt-1 w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none"
              placeholder="Phone Number"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Message</label>
            <textarea
              name="message"
              value={form.message}
              onChange={handleChange}
              rows={4}
              className="mt-1 w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none"
              placeholder="How can we help you?"
            />
          </div>
          {/* Hidden fields for campaign attribution */}
          <input type="hidden" name="campaign_id" value={form.campaign_id} />
          <input type="hidden" name="source_id" value={form.source_id} />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-green-700 hover:bg-green-800 text-white font-semibold rounded-lg transition flex items-center justify-center"
          >
            {loading ? (
              <span className="animate-spin mr-2 h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
            ) : null}
            {loading ? 'Submitting...' : 'Submit'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ContactForm; 