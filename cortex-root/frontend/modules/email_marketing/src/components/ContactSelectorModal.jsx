import React, { useState, useEffect } from 'react';
import ContactForm from './ContactForm';
import { dynamicApi } from '@/services/dynamicApi';

function ContactSelectorModal({ isOpen, onClose, onSelect }) {
  const [mode, setMode] = useState('contacts');
  const [selected, setSelected] = useState([]);
  const [showNewContact, setShowNewContact] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && mode === 'contacts') {
      fetchContacts();
    }
  }, [isOpen, mode]);

  const fetchContacts = async () => {
    setLoading(true);
    try {
      const response = await dynamicApi.getAll('/email_marketing/contacts');
      setContacts(response.data || []);
    } catch (err) {
      setContacts([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredContacts = contacts.filter(c =>
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = (id) => {
    setSelected(selected.includes(id)
      ? selected.filter(sid => sid !== id)
      : [...selected, id]);
  };

  const handleAddNewContact = async (contact) => {
    try {
      // Save the new contact to the backend first
      const response = await dynamicApi.create('/email_marketing/contacts', contact);
      const savedContact = response.data;
      if (savedContact && savedContact.id) {
        onSelect([savedContact]);
      } else {
        onSelect([]);
      }
    } catch (err) {
      // Optionally show an error toast here
      onSelect([]);
    }
    setShowNewContact(false);
    onClose();
  };

  const handleAddSelected = () => {
    const selectedContacts = filteredContacts.filter(c => selected.includes(c.id));
    onSelect(selectedContacts);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
      <div className="bg-gray-800 p-6 rounded-lg shadow-xl w-full max-w-xl">
        <h2 className="text-xl font-semibold text-white mb-4">Add Contacts</h2>
        <div className="mb-4 flex space-x-4">
          <label className="flex items-center text-white">
            <input type="radio" name="mode" value="contacts" checked={mode === 'contacts'} onChange={() => setMode('contacts')} />
            <span className="ml-2">From Contacts</span>
          </label>
          <label className="flex items-center text-white">
            <input type="radio" name="mode" value="new" checked={mode === 'new'} onChange={() => setMode('new')} />
            <span className="ml-2">New Contact</span>
          </label>
        </div>
        {mode === 'new' ? (
          <ContactForm isOpen={true} onClose={() => setShowNewContact(false) || onClose()} onSave={handleAddNewContact} />
        ) : (
          <>
            <input
              type="text"
              placeholder="Search contacts..."
              className="mb-2 px-3 py-2 w-full rounded bg-gray-700 text-white border border-gray-600"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            <table className="min-w-full bg-gray-700 text-white rounded mb-4">
              <thead>
                <tr>
                  <th className="p-2 text-left"><input type="checkbox" checked={selected.length === filteredContacts.length && filteredContacts.length > 0} onChange={e => setSelected(e.target.checked ? filteredContacts.map(c => c.id) : [])} /></th>
                  <th className="p-2 text-left">Name</th>
                  <th className="p-2 text-left">Email</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={3} className="p-2 text-gray-400">Loading...</td></tr>
                ) : filteredContacts.length === 0 ? (
                  <tr><td colSpan={3} className="p-2 text-gray-400">No records found.</td></tr>
                ) : filteredContacts.map(contact => (
                  <tr key={contact.id} className="border-b border-gray-600">
                    <td className="p-2"><input type="checkbox" checked={selected.includes(contact.id)} onChange={() => handleSelect(contact.id)} /></td>
                    <td className="p-2">{contact.name}</td>
                    <td className="p-2">{contact.email}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            <div className="flex justify-end space-x-4">
              <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700">
                Cancel
              </button>
              <button type="button" onClick={handleAddSelected} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                Add Selected
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default ContactSelectorModal; 