import React, { useState, useEffect } from 'react';
import { Plus, Trash2, ChevronLeft, ChevronRight, ArrowUpDown } from 'lucide-react';
import ContactListForm from './ContactListForm';
import ListCard from '@/components/common/ListCard';
import ListHeader from '@/components/common/ListHeader';
import { dynamicApi } from '@/services/dynamicApi';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import ImportContactsModal from './ImportContactsModal'; // Reuse or create ImportContactListsModal if needed

const MAILING_LISTS_ENDPOINT = '/email_marketing/mailing_lists';

function ContactsListManager() {
  const [contactLists, setContactLists] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selected, setSelected] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingList, setEditingList] = useState(null);
  const [editingListIndex, setEditingListIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [sortField, setSortField] = useState('id'); // default sort by id
  const [sortDirection, setSortDirection] = useState('desc'); // default latest first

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

  // Sorting logic
  const sortedLists = [...contactLists].sort((a, b) => {
    let aValue = a[sortField];
    let bValue = b[sortField];
    // For boolean fields, convert to 0/1
    if (sortField === 'active' || sortField === 'is_public') {
      aValue = aValue ? 1 : 0;
      bValue = bValue ? 1 : 0;
    }
    // For name, case-insensitive
    if (sortField === 'name') {
      aValue = aValue ? aValue.toLowerCase() : '';
      bValue = bValue ? bValue.toLowerCase() : '';
    }
    // For contact_count, ensure number
    if (sortField === 'contact_count') {
      aValue = Number(aValue) || 0;
      bValue = Number(bValue) || 0;
    }
    if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
    if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const filteredLists = sortedLists.filter(list =>
    list.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pagination logic
  const totalRecords = filteredLists.length;
  const totalPages = Math.ceil(totalRecords / pageSize);
  const paginatedLists = filteredLists.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Reset to first page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // Sorting handler
  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc'); // default to desc when changing field
    }
  };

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
    setEditingListIndex(-1);
    setShowForm(true);
  };

  const handleEdit = (list) => {
    setEditingList(list);
    // Find the index of the list in the current filtered/paginated list
    const index = paginatedLists.findIndex(l => l.id === list.id);
    setEditingListIndex(index);
    setShowForm(true);
  };

  const handleNavigateList = (newIndex) => {
    if (newIndex >= 0 && newIndex < filteredLists.length) {
      const newList = filteredLists[newIndex];
      setEditingList(newList);
      setEditingListIndex(newIndex);
    }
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

  // Export handler (similar to Contacts)
  const handleExport = () => {
    let exportLists = [];
    if (selected.length > 0) {
      exportLists = contactLists.filter(l => selected.includes(l.id));
      if (exportLists.length === 0) {
        toast.error('No contact lists selected for export.');
        return;
      }
    } else {
      if (!window.confirm('Do you want to export all contact lists?')) {
        return;
      }
      exportLists = contactLists;
      if (exportLists.length === 0) {
        toast.error('No contact lists available to export.');
        return;
      }
    }
    // Prepare data for Excel
    const data = exportLists.map(l => ({
      Name: l.name,
      'No. of Contacts': l.contact_count || 0,
      Active: l.active ? 'Yes' : 'No',
      Public: l.is_public ? 'Yes' : 'No',
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Contact Lists');
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/octet-stream' });
    saveAs(blob, 'contact_lists_export.xlsx');
    toast.success('Contact lists exported successfully!');
  };

  // Import handler (open modal)
  const handleImport = () => {
    setIsImportModalOpen(true);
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
            onImport={handleImport}
            onExport={handleExport}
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
          <>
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
                  <th className="p-2 text-left font-semibold cursor-pointer hover:bg-gray-100" onClick={() => handleSort('name')}> <span className="inline-flex items-center">Name {sortField === 'name' ? (sortDirection === 'desc' ? <span className="ml-1 text-blue-600 align-middle">↓</span> : <span className="ml-1 text-blue-600 align-middle">↑</span>) : <ArrowUpDown size={14} className="ml-1 align-middle" />}</span></th>
                  <th className="p-2 text-left font-semibold cursor-pointer hover:bg-gray-100" onClick={() => handleSort('contact_count')}> <span className="inline-flex items-center">No. of Contacts {sortField === 'contact_count' ? (sortDirection === 'desc' ? <span className="ml-1 text-blue-600 align-middle">↓</span> : <span className="ml-1 text-blue-600 align-middle">↑</span>) : <ArrowUpDown size={14} className="ml-1 align-middle" />}</span></th>
                  <th className="p-2 text-left font-semibold cursor-pointer hover:bg-gray-100" onClick={() => handleSort('active')}> <span className="inline-flex items-center">Active {sortField === 'active' ? (sortDirection === 'desc' ? <span className="ml-1 text-blue-600 align-middle">↓</span> : <span className="ml-1 text-blue-600 align-middle">↑</span>) : <ArrowUpDown size={14} className="ml-1 align-middle" />}</span></th>
                  <th className="p-2 text-left font-semibold cursor-pointer hover:bg-gray-100" onClick={() => handleSort('is_public')}> <span className="inline-flex items-center">Public {sortField === 'is_public' ? (sortDirection === 'desc' ? <span className="ml-1 text-blue-600 align-middle">↓</span> : <span className="ml-1 text-blue-600 align-middle">↑</span>) : <ArrowUpDown size={14} className="ml-1 align-middle" />}</span></th>
            </tr>
          </thead>
          <tbody>
                {paginatedLists.map(list => (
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
                {paginatedLists.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-gray-400 text-center">
                    {searchTerm ? 'No mailing lists found matching your search.' : 'No mailing lists found.'}
                  </td>
                </tr>
              )}
          </tbody>
        </table>
            
            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-t">
                <div className="text-sm text-gray-700">
                  Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, totalRecords)} of {totalRecords} results
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className={`p-2 rounded-md border transition ${
                      currentPage === 1
                        ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                        : 'border-gray-300 bg-white text-gray-700 hover:bg-green-100'
                    }`}
                    title="Previous Page"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-sm text-gray-700 px-3">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className={`p-2 rounded-md border transition ${
                      currentPage === totalPages
                        ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                        : 'border-gray-300 bg-white text-gray-700 hover:bg-green-100'
                    }`}
                    title="Next Page"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
        {showForm && (
          <ContactListForm
            isOpen={showForm}
            onClose={() => setShowForm(false)}
            onSave={handleFormSave}
            contactList={editingList}
            onNavigate={handleNavigateList}
            currentIndex={editingListIndex}
            totalCount={filteredLists.length}
          />
        )}
      </ListCard>
      {/* Import Contact Lists Modal */}
      <ImportContactsModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={async (importedLists) => {
          // After successful import, refresh contact lists
          await fetchMailingLists();
          setIsImportModalOpen(false);
        }}
      />
    </div>
  );
}

export default ContactsListManager; 