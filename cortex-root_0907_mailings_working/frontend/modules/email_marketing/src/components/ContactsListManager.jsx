import React, { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import ContactListForm from './ContactListForm';
import ListCard from '@/components/common/ListCard';
import ListHeader from '@/components/common/ListHeader';
import { dynamicApi } from '@/services/dynamicApi';
import toast from 'react-hot-toast';

const MAILING_LISTS_ENDPOINT = '/email_marketing/mailing_lists';

function ContactsListManager() {
  const [contactLists, setContactLists] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selected, setSelected] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingList, setEditingList] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch mailing lists from API
  const fetchMailingLists = async () => {
    setLoading(true);
    try {
      const response = await dynamicApi.getAll(MAILING_LISTS_ENDPOINT);
      setContactLists(response.data || []);
    } catch (error) {
      console.error('Error fetching mailing lists:', error);
      toast.error('Failed to load mailing lists');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMailingLists();
  }, []);

  const filteredLists = contactLists.filter(list =>
    list.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelect = (id) => {
    setSelected(selected.includes(id)
      ? selected.filter(sid => sid !== id)
      : [...selected, id]);
  };

  const handleDelete = async () => {
    if (selected.length === 0) return;
    
    try {
      if (selected.length === 1) {
        // Single delete
        await dynamicApi.delete(MAILING_LISTS_ENDPOINT, selected[0]);
      } else {
        // Bulk delete
        await dynamicApi.bulkDelete(MAILING_LISTS_ENDPOINT, selected);
      }
      
      toast.success(`Successfully deleted ${selected.length} mailing list(s)`);
    setSelected([]);
      fetchMailingLists(); // Refresh the list
    } catch (error) {
      console.error('Error deleting mailing lists:', error);
      toast.error('Failed to delete mailing lists');
    }
  };

  const handleAdd = () => {
    setEditingList(null);
    setShowForm(true);
  };

  const handleEdit = (list) => {
    setEditingList(list);
    setShowForm(true);
  };

  const handleFormSave = async (newList) => {
    try {
    if (editingList) {
        await dynamicApi.update(MAILING_LISTS_ENDPOINT, editingList.id, newList);
        toast.success('Mailing list updated successfully');
        setShowForm(false);
        setEditingList(null);
        fetchMailingLists();
    } else {
        // Return the created list object
        const response = await dynamicApi.create(MAILING_LISTS_ENDPOINT, newList);
        toast.success('Mailing list created successfully');
    setShowForm(false);
    setEditingList(null);
        fetchMailingLists();
        return response.data; // Return the created list for use in the form
      }
    } catch (error) {
      console.error('Error saving mailing list:', error);
      toast.error('Failed to save mailing list');
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5FAF5' }}>
      <ListCard
        title="Contact Lists"
        subtitle="Manage your contact lists for email marketing."
        actions={
          <ListHeader
            title=""
            subtitle=""
            searchValue={searchTerm}
            onSearchChange={e => setSearchTerm(e.target.value)}
            onImport={() => {}}
            onExport={() => {}}
            groupByValue={''}
            onGroupByChange={() => {}}
            groupByOptions={[]}
            onAdd={handleAdd}
            addLabel="Add List"
            onDelete={handleDelete}
            showDelete={selected.length > 0}
          />
        }
      >
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading mailing lists...</div>
        ) : (
        <table className="min-w-full bg-white text-gray-800 text-sm rounded-b-lg">
          <thead>
            <tr className="bg-gray-50 border-b">
                <th className="p-2 text-left w-8">
                  <input 
                    type="checkbox" 
                    checked={selected.length === filteredLists.length && filteredLists.length > 0} 
                    onChange={e => setSelected(e.target.checked ? filteredLists.map(l => l.id) : [])} 
                  />
                </th>
              <th className="p-2 text-left font-semibold">Name</th>
              <th className="p-2 text-left font-semibold">No. of Contacts</th>
                <th className="p-2 text-left font-semibold">Active</th>
                <th className="p-2 text-left font-semibold">Public</th>
            </tr>
          </thead>
          <tbody>
            {filteredLists.map(list => (
                <tr key={list.id} className="border-b hover:bg-green-50 cursor-pointer" onClick={() => handleEdit(list)}>
                  <td className="p-2">
                    <input 
                      type="checkbox" 
                      checked={selected.includes(list.id)} 
                      onChange={e => { e.stopPropagation(); handleSelect(list.id); }} 
                    />
                  </td>
                  <td className="p-2">{list.name}</td>
                  <td className="p-2">{list.contact_count || 0}</td>
                  <td className="p-2">
                    <span className={`px-2 py-1 rounded text-xs ${list.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{list.active ? 'Yes' : 'No'}</span>
                  </td>
                <td className="p-2">
                    <span className={`px-2 py-1 rounded text-xs ${list.is_public ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>{list.is_public ? 'Yes' : 'No'}</span>
                </td>
              </tr>
            ))}
              {filteredLists.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-gray-400 text-center">
                    {searchTerm ? 'No mailing lists found matching your search.' : 'No mailing lists found.'}
                  </td>
                </tr>
              )}
          </tbody>
        </table>
        )}
        {showForm && (
          <ContactListForm
            isOpen={showForm}
            onClose={() => setShowForm(false)}
            onSave={handleFormSave}
            contactList={editingList}
          />
        )}
      </ListCard>
    </div>
  );
}

export default ContactsListManager; 