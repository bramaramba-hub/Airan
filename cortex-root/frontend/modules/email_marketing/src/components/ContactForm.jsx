import { useState, useEffect } from 'react';
import FormCard from '@/components/common/FormCard';
import { ChevronLeft, ChevronRight } from 'lucide-react';

function ContactForm({ isOpen, onClose, onSave, contact, onNavigate, currentIndex, totalCount }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company_name: '',
  });

  useEffect(() => {
    if (contact) {
      setFormData({
        name: contact.name || '',
        email: contact.email || '',
        company_name: contact.company_name || '',
      });
    } else {
      // Reset for new contact
      setFormData({
        name: '',
        email: '',
        company_name: '',
      });
    }
  }, [contact, isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  const handlePrevious = () => {
    if (currentIndex > 0 && onNavigate) {
      onNavigate(currentIndex - 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < totalCount - 1 && onNavigate) {
      onNavigate(currentIndex + 1);
    }
  };

  const canNavigate = typeof currentIndex === 'number' && typeof totalCount === 'number' && onNavigate;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
      <FormCard
        title={contact ? 'Edit Contact' : 'Add New Contact'}
        subtitle={`Fill in the details below to ${contact ? 'update this contact.' : 'add a new contact.'}`}
        onClose={onClose}
        showClose
      >
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="name" className="block text-xs font-medium text-gray-600">Name</label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="mt-1 block w-full bg-white border border-gray-300 text-gray-800 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm px-3 py-2"
              required
            />
          </div>
          <div className="mb-4">
            <label htmlFor="email" className="block text-xs font-medium text-gray-600">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="mt-1 block w-full bg-white border border-gray-300 text-gray-800 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm px-3 py-2"
              required
            />
          </div>
          <div className="mb-4">
            <label htmlFor="company_name" className="block text-xs font-medium text-gray-600">Company Name</label>
            <input
              type="text"
              id="company_name"
              name="company_name"
              value={formData.company_name}
              onChange={handleChange}
              className="mt-1 block w-full bg-white border border-gray-300 text-gray-800 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm px-3 py-2"
            />
          </div>
          
          {/* Navigation and Action Buttons */}
          <div className="flex justify-between items-center mt-6">
            {/* Navigation Buttons */}
            {canNavigate && (
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handlePrevious}
                  disabled={currentIndex === 0}
                  className={`p-2 rounded-md border transition ${
                    currentIndex === 0
                      ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'border-gray-300 bg-white text-gray-700 hover:bg-green-100'
                  }`}
                  title="Previous Contact"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-xs text-gray-600 px-2">
                  {currentIndex + 1} of {totalCount}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={currentIndex === totalCount - 1}
                  className={`p-2 rounded-md border transition ${
                    currentIndex === totalCount - 1
                      ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'border-gray-300 bg-white text-gray-700 hover:bg-green-100'
                  }`}
                  title="Next Contact"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
            
            {/* Action Buttons */}
            <div className="flex space-x-3">
              <button 
                type="button" 
                onClick={onClose} 
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 text-sm font-semibold"
              >
              Cancel
            </button>
              <button 
                type="submit" 
                className="px-4 py-2 bg-green-900 text-white rounded-md hover:bg-green-800 text-sm font-semibold" 
                style={{ backgroundColor: '#00401F' }}
              >
              Save
            </button>
            </div>
          </div>
        </form>
      </FormCard>
    </div>
  );
}

export default ContactForm; 