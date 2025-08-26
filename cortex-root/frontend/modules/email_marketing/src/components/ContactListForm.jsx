import React, { useState, useEffect } from 'react';
import ContactSelectorModal from './ContactSelectorModal';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { dynamicApi } from '@/services/dynamicApi';
import toast from 'react-hot-toast';

const MAILING_LISTS_ENDPOINT = '/email_marketing/mailing_lists';
const CONTACTS_ENDPOINT = '/email_marketing/contacts';

function ContactListForm({ isOpen, onClose, onSave, contactList, onNavigate, currentIndex, totalCount }) {
  const [name, setName] = useState('');
  const [active, setActive] = useState(true);
  const [isPublic, setIsPublic] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [showSelector, setShowSelector] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (contactList) {
      setName(contactList.name || '');
      setActive(contactList.active !== false);
      setIsPublic(contactList.is_public === true);
      fetchListContacts(contactList.id);
    } else {
      setName('');
      setActive(true);
      setIsPublic(false);
      setContacts([]);
    }
  }, [contactList, isOpen]);

  const fetchListContacts = async (listId) => {
    if (!listId) return;
    
    setLoading(true);
    try {
      const response = await dynamicApi.getAll(`${MAILING_LISTS_ENDPOINT}/${listId}/contacts`);
      // Get contact details for each relation
      const contactDetails = await Promise.all(
        response.data.map(async (rel) => {
          try {
            const contactResponse = await dynamicApi.getById(CONTACTS_ENDPOINT, rel.contact_id);
            return {
              ...contactResponse.data,
              contact_id: contactResponse.data.id, // store contact's id as contact_id
              relation_id: rel.id, // store relation id
              opt_out: rel.opt_out,
              unsubscription_date: rel.unsubscription_date
            };
          } catch (error) {
            console.error(`Error fetching contact ${rel.contact_id}:`, error);
            return null;
          }
        })
      );
      setContacts(contactDetails.filter(contact => contact !== null));
    } catch (error) {
      console.error('Error fetching list contacts:', error);
      toast.error('Failed to load contacts for this list');
    } finally {
      setLoading(false);
    }
  };

  const handleAddContacts = async (selectedContacts) => {
    if (!contactList?.id) {
      // If creating new list, just add to local state
    setContacts([...contacts, ...selectedContacts.filter(c => !contacts.some(existing => existing.id === c.id))]);
      setShowSelector(false);
      return;
    }

    // Add contacts to existing list via API
    try {
      for (const contact of selectedContacts) {
        if (!contacts.some(existing => existing.id === contact.id)) {
          await dynamicApi.create(`${MAILING_LISTS_ENDPOINT}/${contactList.id}/contacts`, {
            contact_id: contact.id,
            list_id: contactList.id,
            opt_out: false
          });
        }
      }
      toast.success('Contacts added to list successfully');
      fetchListContacts(contactList.id); // Refresh the list
    } catch (error) {
      console.error('Error adding contacts to list:', error);
      toast.error('Failed to add contacts to list');
    }
    setShowSelector(false);
  };

  const handleRemoveContact = async (contactId) => {
    if (!contactList?.id) {
      // If creating new list, just remove from local state
      setContacts(contacts.filter(c => c.contact_id !== contactId));
      return;
    }

    // Remove contact from list via API
    try {
      await dynamicApi.delete(`${MAILING_LISTS_ENDPOINT}/${contactList.id}/contacts/${contactId}`);
      toast.success('Contact removed from list successfully');
      fetchListContacts(contactList.id); // Refresh the list
    } catch (error) {
      console.error('Error removing contact from list:', error);
      toast.error('Failed to remove contact from list');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const mailingListData = {
      name,
      active,
      is_public: isPublic
    };

    if (contactList?.id) {
      // Update existing list
      await onSave(mailingListData);
    } else {
      // Create new list, then add contacts to backend
      const newList = await onSave(mailingListData);
      if (newList && newList.id && contacts.length > 0) {
        for (const contact of contacts) {
          await dynamicApi.create(`${MAILING_LISTS_ENDPOINT}/${newList.id}/contacts`, {
            contact_id: contact.id,
            list_id: newList.id,
            opt_out: false
          });
        }
        toast.success('Contacts added to new list successfully');
      }
    }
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
      <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-4xl text-gray-800 max-h-[90vh] overflow-y-auto">
        {/* Breadcrumbs */}
        <nav className="flex items-center text-xs text-gray-400 mb-2" aria-label="Breadcrumb">
          <span className="flex items-center">
            Email Marketing
            <ChevronRight className="mx-1 w-3 h-3" />
          </span>
          <span className="flex items-center">
            Contacts Lists
            <ChevronRight className="mx-1 w-3 h-3" />
          </span>
          <span className="text-gray-500 font-medium">{contactList ? 'Edit' : 'Add'}</span>
        </nav>
        <div className="mb-4 pb-2 border-b border-gray-100 flex justify-between items-center">
          <div>
          <h2 className="text-2xl font-bold text-gray-900">{contactList ? 'Edit Contact List' : 'Add New Contact List'}</h2>
          <p className="text-sm text-gray-500 mt-1">{contactList ? 'Update the details of this contact list.' : 'Create a new contact list and add contacts.'}</p>
          </div>
          <div className="flex space-x-3">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" form="contact-list-form" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-semibold">
              Save
            </button>
          </div>
        </div>
        <form id="contact-list-form" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label htmlFor="name" className="block text-xs font-medium text-gray-600">Name *</label>
            <input
              type="text"
              id="name"
              name="name"
              value={name}
              onChange={e => setName(e.target.value)}
              className="mt-1 block w-full bg-white border border-gray-300 text-gray-800 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm px-3 py-2"
              required
            />
          </div>
            <div className="flex gap-4">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="active"
                  checked={active}
                  onChange={e => setActive(e.target.checked)}
                  className="mr-2"
                />
                <label htmlFor="active" className="text-xs font-medium text-gray-600">Active</label>
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isPublic"
                  checked={isPublic}
                  onChange={e => setIsPublic(e.target.checked)}
                  className="mr-2"
                />
                <label htmlFor="isPublic" className="text-xs font-medium text-gray-600">Public</label>
              </div>
            </div>
          </div>
          
          <div className="mb-3">
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-medium text-gray-600">Contacts</label>
              <button 
                type="button" 
                className="px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-xs" 
                onClick={() => setShowSelector(true)}
              >
                Add Contacts
              </button>
            </div>
            {loading ? (
              <div className="p-4 text-center text-gray-500">Loading contacts...</div>
            ) : (
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            <table className="min-w-full bg-white text-gray-800 rounded text-xs">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="p-2 text-left">Name</th>
                  <th className="p-2 text-left">Email</th>
                    <th className="p-2 text-left">Company</th>
                    <th className="p-2 text-left">Opt Out</th>
                  <th className="p-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {contacts.map(contact => {
                  console.log('Contact row:', contact);
                  return (
                    <tr key={contact.contact_id} className="border-b hover:bg-gray-50">
                      <td className="p-2 whitespace-nowrap">{contact.name || 'N/A'}</td>
                      <td className="p-2 whitespace-nowrap">{contact.email || 'N/A'}</td>
                      <td className="p-2 whitespace-nowrap">{contact.company_name || 'N/A'}</td>
                      <td className="p-2 whitespace-nowrap">
                          <span className={`px-2 py-1 rounded text-xs ${contact.opt_out ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>{contact.opt_out ? 'Yes' : 'No'}</span>
                      </td>
                        {/* TEMP: Show contact_id for debugging */}
                        <td className="p-2 whitespace-nowrap text-xs text-gray-400">{contact.contact_id ?? 'no contact_id'}</td>
                    <td className="p-2 whitespace-nowrap">
                        <button 
                          type="button" 
                          className="text-red-500 hover:underline text-xs" 
                            onClick={e => { e.stopPropagation(); handleRemoveContact(contact.contact_id); }}
                            disabled={!contact.contact_id}
                        >
                          Remove
                        </button>
                    </td>
                  </tr>
                  );
                })}
                {contacts.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-2 text-gray-400 text-center">
                        No contacts added yet.
                      </td>
                    </tr>
                )}
              </tbody>
            </table>
            </div>
            )}
          </div>
          {/* Navigation Buttons (if needed, can be moved elsewhere) */}
          {canNavigate && (
            <div className="flex items-center space-x-2 mt-6">
              <button
                type="button"
                onClick={handlePrevious}
                disabled={currentIndex === 0}
                className={`p-2 rounded-md border transition ${
                  currentIndex === 0
                    ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'border-gray-300 bg-white text-gray-700 hover:bg-green-100'
                }`}
                title="Previous Contact List"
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
                title="Next Contact List"
              >
                <ChevronRight size={16} />
            </button>
          </div>
          )}
        </form>
        {showSelector && (
          <ContactSelectorModal
            isOpen={showSelector}
            onClose={() => setShowSelector(false)}
            onSelect={handleAddContacts}
          />
        )}
      </div>
    </div>
  );
}

export default ContactListForm; 