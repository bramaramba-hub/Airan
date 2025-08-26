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
      <div className="flex flex-col items-center w-full">
        <div className="w-full max-w-4xl flex flex-col md:flex-row gap-8 justify-between items-stretch mx-auto mt-10">
          {/* Left: Contact Form */}
          <div className="flex-1 min-w-[300px]">
            <div className="p-8 bg-white rounded-xl shadow-lg h-full">
              <h2 className="text-2xl font-bold mb-6 text-left text-green-800">Contact Us</h2>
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
                <div className="flex gap-4">
                  <div className="w-1/2">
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
                  <div className="w-1/2">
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
                </div>
                <div className="flex gap-4">
                  <div className="w-1/2">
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
                  <div className="w-1/2">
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
          {/* Right: Company Info */}
          <div className="flex-1 min-w-[250px] max-w-xs flex flex-col items-center justify-start p-0">
            <div className="w-full bg-green-50 rounded-lg px-4 py-3 flex items-center mb-2">
              {/* Address Icon */}
              <svg className="w-5 h-5 text-green-700 mr-2 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              <span className="text-sm text-green-900 font-medium">123 Tech Park, Mumbai, India</span>
            </div>
            <div className="w-full flex flex-col items-start px-4 mt-2 space-y-2">
              <div className="flex items-center">
                {/* Phone Icon */}
                <svg className="w-5 h-5 text-green-700 mr-2 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                <span className="text-sm">+91 98765 43210</span>
              </div>
              <div className="flex items-center">
                {/* Email Icon */}
                <svg className="w-5 h-5 text-green-700 mr-2 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                <span className="text-sm">info@airan.com</span>
              </div>
            </div>
          </div>
        </div>
        {/* Footer */}
        <div className="w-full text-center mt-10 mb-4 text-green-900 font-medium opacity-80">
          Developed by AIRAN
        </div>
      </div>
    </div>
  );
};

export default ContactForm; 