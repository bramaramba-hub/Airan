import React from 'react';
import { useState, useEffect } from 'react';
import { Plus, Trash2, Search, Filter, ArrowUpDown, Upload, Download, ChevronRight, ChevronLeft, Edit, Eye, MoreVertical, RefreshCw } from 'lucide-react';
import ContactForm from './ContactForm';
import { dynamicApi } from '@/services/dynamicApi';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import ImportContactsModal from './ImportContactsModal';

const CONTACTS_ENDPOINT = '/email_marketing/contacts';

// Reusable ListHeaderBar component
const ListHeaderBar = ({
  searchValue,
  onSearchChange,
  onImport,
  onExport,
  groupByValue,
  onGroupByChange,
  groupByOptions = [{ value: 'company', label: 'Company' }],
  onAdd,
  addLabel = 'Add',
  onDelete,
  showDelete,
  onPrevPage,
  onNextPage,
  pageInfo,
  onRefresh,
  loading,
  onNavigateRecord,
  currentRecordIndex,
  totalRecords,
  showRecordNavigation = false,
}) => (
  <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-3 w-full">
    {/* Search bar (takes up half width on desktop) */}
    <div className="relative flex-1 max-w-xl">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
      <input
        type="text"
        placeholder="Search by name, email, company..."
        className="pl-10 pr-3 py-2 w-full border border-gray-200 rounded-md bg-white text-gray-800 text-sm focus:ring-blue-500 focus:border-blue-500"
        value={searchValue}
        onChange={onSearchChange}
      />
    </div>
    
    {/* Refresh button */}
    <button
      className={`p-2 rounded-md transition border border-gray-300 bg-white hover:bg-green-100 ${loading ? 'animate-spin' : ''}`}
      title="Refresh"
      style={{ color: '#00401F' }}
      onClick={onRefresh}
      disabled={loading}
    >
      <RefreshCw size={20} />
    </button>
    
    {/* Trash icon (delete) - only show if records are selected */}
    {showDelete && (
      <button
        className="p-2 rounded-md hover:bg-red-100 transition border border-red-700 bg-white ml-2"
        title={`Delete ${pageInfo.selectedCount} Selected`}
        style={{ color: '#b91c1c' }}
        onClick={onDelete}
      >
        <Trash2 size={20} />
      </button>
    )}
    
    {/* Import/Export icons */}
    <button
      className="p-2 rounded-md hover:bg-green-100 transition border border-green-900 bg-white"
      title="Import Contacts"
      style={{ color: '#00401F' }}
      onClick={onImport}
    >
      <Upload size={20} />
    </button>
    <button
      className="p-2 rounded-md hover:bg-green-100 transition border border-green-900 bg-white"
      title="Export Contacts"
      style={{ color: '#00401F' }}
      onClick={onExport}
    >
      <Download size={20} />
    </button>
    
    {/* Group By dropdown - Restored as requested */}
    <select
      className="ml-2 px-2 py-2 border border-gray-200 rounded-md bg-white text-gray-800 text-sm focus:ring-blue-500 focus:border-blue-500"
      value={groupByValue}
      onChange={onGroupByChange}
      style={{ minWidth: '110px' }}
    >
      <option value="">Group By</option>
      {groupByOptions.map(opt => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
    
    {/* Pagination controls */}
    <div className="flex items-center space-x-2 ml-2">
      <button
        className="p-2 rounded-md border border-gray-300 bg-white hover:bg-green-100 transition"
        onClick={onPrevPage}
        disabled={pageInfo.currentPage === 1}
        title="Previous Page"
        style={{ color: '#00401F' }}
      >
        <ChevronLeft size={18} />
      </button>
      <span className="text-xs text-green-900">
        {pageInfo.totalRecords === 0
          ? '0'
          : `${(pageInfo.currentPage - 1) * pageInfo.pageSize + 1} - ${Math.min(pageInfo.currentPage * pageInfo.pageSize, pageInfo.totalRecords)}`}
        {' '}of {pageInfo.totalRecords}
      </span>
      <button
        className="p-2 rounded-md border border-gray-300 bg-white hover:bg-green-100 transition"
        onClick={onNextPage}
        disabled={pageInfo.currentPage === pageInfo.totalPages || pageInfo.totalRecords === 0}
        title="Next Page"
        style={{ color: '#00401F' }}
      >
        <ChevronRight size={18} />
      </button>
    </div>
    
    {/* Add Contact button */}
    <button
      onClick={onAdd}
      style={{ backgroundColor: '#00401F', color: 'white' }}
      className="ml-2 px-4 py-2 font-semibold rounded-md flex items-center transition shadow hover:opacity-90 text-sm"
      title={addLabel}
    >
      <Plus size={16} className="mr-2" /> {addLabel}
    </button>
    
    {/* Record Navigation Buttons */}
    {showRecordNavigation && (
      <div className="flex items-center space-x-2 ml-2">
        <button
          onClick={() => onNavigateRecord && onNavigateRecord(currentRecordIndex - 1)}
          disabled={currentRecordIndex === 0}
          className={`p-2 rounded-md border transition ${
            currentRecordIndex === 0
              ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'border-gray-300 bg-white text-gray-700 hover:bg-green-100'
          }`}
          title="Previous Record"
        >
          <ChevronLeft size={18} />
        </button>
        <span className="text-xs text-green-900 px-2">
          {currentRecordIndex + 1} of {totalRecords}
        </span>
        <button
          onClick={() => onNavigateRecord && onNavigateRecord(currentRecordIndex + 1)}
          disabled={currentRecordIndex === totalRecords - 1}
          className={`p-2 rounded-md border transition ${
            currentRecordIndex === totalRecords - 1
              ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'border-gray-300 bg-white text-gray-700 hover:bg-green-100'
          }`}
          title="Next Record"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    )}
  </div>
);

// Contact Actions Menu Component
const ContactActions = ({ contact, onEdit, onView, onDelete }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-1 rounded hover:bg-gray-100"
        title="Actions"
      >
        <MoreVertical size={16} />
      </button>
      
      {isOpen && (
        <div className="absolute right-0 mt-1 w-32 bg-white border border-gray-200 rounded-md shadow-lg z-10">
          <button
            onClick={() => {
              onView(contact);
              setIsOpen(false);
            }}
            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 flex items-center"
          >
            <Eye size={14} className="mr-2" />
            View
          </button>
          <button
            onClick={() => {
              onEdit(contact);
              setIsOpen(false);
            }}
            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 flex items-center"
          >
            <Edit size={14} className="mr-2" />
            Edit
          </button>
          <button
            onClick={() => {
              onDelete(contact);
              setIsOpen(false);
            }}
            className="w-full px-3 py-2 text-left text-sm hover:bg-red-50 text-red-600 flex items-center"
          >
            <Trash2 size={14} className="mr-2" />
            Delete
          </button>
        </div>
      )}
    </div>
  );
};

function ContactsList() {
  console.log('🔍 DEBUG: ContactsList.jsx from cortex-root is being loaded!');
  console.log('🔍 DEBUG: This should be the updated version with /bulk endpoint');
  // alert('🚨 ContactsList.jsx from cortex-root is loaded! Check console for debug info.');
  
  const [contacts, setContacts] = useState([]);
  const [filteredContacts, setFilteredContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [contactToDelete, setContactToDelete] = useState(null);
  const [currentContact, setCurrentContact] = useState(null);
  const [currentContactIndex, setCurrentContactIndex] = useState(-1);
  const [currentRecordIndex, setCurrentRecordIndex] = useState(-1);
  const [searchTerm, setSearchTerm] = useState('');
  const [groupByCompany, setGroupByCompany] = useState(false);
  const [selectedContacts, setSelectedContacts] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState('id');
  const [sortDirection, setSortDirection] = useState('desc');
  const pageSize = 20;
  const totalRecords = filteredContacts.length;
  const totalPages = Math.ceil(totalRecords / pageSize);
  const paginatedContacts = filteredContacts.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Fetch contacts from API
  const fetchContacts = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await dynamicApi.getAll(CONTACTS_ENDPOINT);
      setContacts(response.data || []);
      setFilteredContacts(response.data || []);
      // toast.success('Contacts loaded successfully');
    } catch (err) {
      console.error('Error fetching contacts:', err);
      setError('Failed to load contacts');
      setContacts([]);
      setFilteredContacts([]);
      // toast.error('Failed to load contacts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchContacts(); }, []);

  // Search and sort filter
  useEffect(() => {
    let filtered = contacts;
    if (searchTerm) {
      filtered = filtered.filter(
        c =>
          (c.name && c.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
          (c.email && c.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
          (c.company_name && c.company_name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    // Sort contacts - default to latest first (by ID descending)
    if (sortField === 'name' || sortField === 'email' || sortField === 'company_name') {
    filtered.sort((a, b) => {
      const aValue = a[sortField] || '';
      const bValue = b[sortField] || '';
      const comparison = aValue.toString().localeCompare(bValue.toString());
      return sortDirection === 'asc' ? comparison : -comparison;
    });
    } else {
      // Default sorting: latest first (by ID descending)
      filtered.sort((a, b) => (b.id || 0) - (a.id || 0));
    }
    
    setFilteredContacts(filtered);
  }, [searchTerm, contacts, sortField, sortDirection]);

  // Grouped contacts by company
  const groupedContacts = groupByCompany
    ? filteredContacts.reduce((acc, contact) => {
        const company = contact.company_name || 'No Company';
        if (!acc[company]) acc[company] = [];
        acc[company].push(contact);
        return acc;
      }, {})
    : null;

  // Update pagination when search or contacts change
  useEffect(() => {
    setCurrentPage(1);
    setCurrentRecordIndex(-1); // Reset record navigation when search/filter changes
  }, [searchTerm, contacts]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (currentRecordIndex >= 0 && filteredContacts.length > 0) {
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          if (currentRecordIndex > 0) {
            handleNavigateRecord(currentRecordIndex - 1);
          }
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          if (currentRecordIndex < filteredContacts.length - 1) {
            handleNavigateRecord(currentRecordIndex + 1);
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [currentRecordIndex, filteredContacts.length]);

  const handleAddContact = () => {
    setCurrentContact(null);
    setCurrentContactIndex(-1);
    setIsModalOpen(true);
  };

  const handleEditContact = (contact) => {
    setCurrentContact(contact);
    // Find the index of the contact in the current filtered/paginated list
    const index = paginatedContacts.findIndex(c => c.id === contact.id);
    setCurrentContactIndex(index);
    setIsModalOpen(true);
  };

  const handleViewContact = (contact) => {
    setCurrentContact(contact);
    // Find the index of the contact in the current filtered/paginated list
    const index = paginatedContacts.findIndex(c => c.id === contact.id);
    setCurrentContactIndex(index);
    setIsModalOpen(true);
  };

  const handleNavigateContact = (newIndex) => {
    if (newIndex >= 0 && newIndex < paginatedContacts.length) {
      const newContact = paginatedContacts[newIndex];
      setCurrentContact(newContact);
      setCurrentContactIndex(newIndex);
    }
  };

  const handleNavigateRecord = (newIndex) => {
    if (newIndex >= 0 && newIndex < filteredContacts.length) {
      setCurrentRecordIndex(newIndex);
      
      // Calculate which page this record is on
      const targetPage = Math.floor(newIndex / pageSize) + 1;
      if (targetPage !== currentPage) {
        setCurrentPage(targetPage);
      }
      
      // Scroll to the record in the table after a brief delay to allow page change
      setTimeout(() => {
        const recordElement = document.querySelector(`[data-record-id="${filteredContacts[newIndex].id}"]`);
        if (recordElement) {
          recordElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          // Highlight the record briefly
          recordElement.classList.add('bg-yellow-100');
          setTimeout(() => {
            recordElement.classList.remove('bg-yellow-100');
          }, 2000);
        }
      }, 100);
    }
  };

  const handleRecordClick = (contact, index) => {
    const globalIndex = (currentPage - 1) * pageSize + index;
    setCurrentRecordIndex(globalIndex);
  };

  const handleSaveContact = async (contactData) => {
    setLoading(true);
    setError(null);
    try {
      if (currentContact && currentContact.id) {
        // Update existing contact
        await dynamicApi.update(CONTACTS_ENDPOINT, currentContact.id, contactData);
        // toast.success('Contact updated successfully');
      } else {
        // Create new contact
        await dynamicApi.create(CONTACTS_ENDPOINT, contactData);
        // toast.success('Contact created successfully');
      }
      // Refresh contacts list
      await fetchContacts();
      setIsModalOpen(false);
    } catch (err) {
      console.error('Error saving contact:', err);
      setError('Failed to save contact');
      // toast.error('Failed to save contact');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteContact = async (contact) => {
    setContactToDelete(contact);
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteContact = async () => {
    if (!contactToDelete) return;
    
    setLoading(true);
    setError(null);
    try {
      await dynamicApi.delete(CONTACTS_ENDPOINT, contactToDelete.id);
      // toast.success('Contact deleted successfully');
      // Refresh contacts list
      await fetchContacts();
    } catch (err) {
      console.error('Error deleting contact:', err);
      setError('Failed to delete contact');
      // toast.error('Failed to delete contact');
    } finally {
      setLoading(false);
      setIsDeleteModalOpen(false);
      setContactToDelete(null);
    }
  };

  // Delete selected contacts
  const handleDeleteSelected = async () => {
    if (selectedContacts.length === 0) return;
    
    const confirmed = window.confirm(`Are you sure you want to delete ${selectedContacts.length} selected contact(s)?`);
    if (!confirmed) return;
    
    setLoading(true);
    setError(null);
    try {
      if (selectedContacts.length === 1) {
        // Single delete: use the single delete endpoint
        await dynamicApi.delete(CONTACTS_ENDPOINT, selectedContacts[0]);
      } else if (selectedContacts.length > 1) {
        // Bulk delete: use the bulk delete endpoint (if implemented)
        await dynamicApi.bulkDelete(CONTACTS_ENDPOINT, selectedContacts);
      }
      setSelectedContacts([]);
      // toast.success(`${selectedContacts.length} contact(s) deleted successfully`);
      // Refresh contacts list
      await fetchContacts();
    } catch (err) {
      console.error('Error deleting selected contacts:', err);
      setError('Failed to delete selected contacts');
      // toast.error('Failed to delete selected contacts');
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc'); // Default to descending for all fields
    }
  };

  const handleImport = () => {
    setIsImportModalOpen(true);
  };

  const handleExport = () => {
    let exportContacts = [];
    if (selectedContacts.length > 0) {
      exportContacts = contacts.filter(c => selectedContacts.includes(c.id));
      if (exportContacts.length === 0) {
        toast.error('No contacts selected for export.');
        return;
      }
    } else {
      if (!window.confirm('Do you want to export all contacts?')) {
        return;
      }
      exportContacts = contacts;
      if (exportContacts.length === 0) {
        toast.error('No contacts available to export.');
        return;
      }
    }
    // Prepare data for Excel
    const data = exportContacts.map(c => ({
      Name: c.name,
      Email: c.email,
      'Company Name': c.company_name,
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Contacts');
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/octet-stream' });
    saveAs(blob, 'contacts_export.xlsx');
    toast.success('Contacts exported successfully!');
  };

  // Table rendering
  const renderTable = () => {
    if (groupByCompany && groupedContacts) {
      return (
        <table className="min-w-full bg-white text-gray-800 text-sm rounded-b-lg">
          <thead>
            <tr className="bg-gray-50 border-b">
              <th className="p-2 text-left w-8">
                <input 
                  type="checkbox" 
                  checked={selectedContacts.length === filteredContacts.length && filteredContacts.length > 0} 
                  onChange={e => setSelectedContacts(e.target.checked ? filteredContacts.map(c => c.id) : [])} 
                />
              </th>
              <th className="p-2 text-left font-semibold">Name</th>
              <th className="p-2 text-left font-semibold">Email</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(groupedContacts).map(([company, contacts]) => (
              <React.Fragment key={company}>
                <tr className="bg-green-50">
                  <td colSpan={4} className="p-2 font-semibold text-green-900">{company}</td>
                </tr>
                {contacts.map((contact, index) => {
                  const globalIndex = Object.keys(groupedContacts).indexOf(company) * contacts.length + index;
                  return (
                  <tr
                    key={contact.id}
                      data-record-id={contact.id}
                      className={`border-b hover:bg-green-50 ${selectedContacts.includes(contact.id) ? 'bg-green-100' : ''} ${
                        currentRecordIndex === globalIndex ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                      }`}
                      onClick={() => setCurrentRecordIndex(globalIndex)}
                  >
                    <td className="p-2">
                      <input
                        type="checkbox"
                        checked={selectedContacts.includes(contact.id)}
                        onChange={e => {
                          if (e.target.checked) setSelectedContacts([...selectedContacts, contact.id]);
                          else setSelectedContacts(selectedContacts.filter(id => id !== contact.id));
                        }}
                      />
                    </td>
                    <td className="p-2 whitespace-nowrap cursor-pointer" onClick={() => handleEditContact(contact)}>
                      {contact.name}
                    </td>
                    <td className="p-2 whitespace-nowrap cursor-pointer" onClick={() => handleEditContact(contact)}>
                      {contact.email}
                    </td>
                  </tr>
                  );
                })}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      );
    }
    
    // Not grouped
    return (
      <table className="min-w-full bg-white text-gray-800 text-sm rounded-b-lg">
        <thead>
          <tr className="bg-gray-50 border-b">
            <th className="p-2 text-left w-8">
              <input 
                type="checkbox" 
                checked={selectedContacts.length === filteredContacts.length && filteredContacts.length > 0} 
                onChange={e => setSelectedContacts(e.target.checked ? filteredContacts.map(c => c.id) : [])} 
              />
            </th>
            <th 
              className="p-2 text-left font-semibold cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('name')}
            >
              <div className="flex items-center">
                Name
                {sortField === 'name' ? (
                  sortDirection === 'desc' ? (
                    <span className="ml-1 text-blue-600">↓</span>
                  ) : (
                    <span className="ml-1 text-blue-600">↑</span>
                  )
                ) : (
                <ArrowUpDown size={14} className="ml-1" />
                )}
              </div>
            </th>
            <th 
              className="p-2 text-left font-semibold cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('email')}
            >
              <div className="flex items-center">
                Email
                {sortField === 'email' ? (
                  sortDirection === 'desc' ? (
                    <span className="ml-1 text-blue-600">↓</span>
                  ) : (
                    <span className="ml-1 text-blue-600">↑</span>
                  )
                ) : (
                <ArrowUpDown size={14} className="ml-1" />
                )}
              </div>
            </th>
            <th 
              className="p-2 text-left font-semibold cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('company_name')}
            >
              <div className="flex items-center">
                Company Name
                {sortField === 'company_name' ? (
                  sortDirection === 'desc' ? (
                    <span className="ml-1 text-blue-600">↓</span>
                  ) : (
                    <span className="ml-1 text-blue-600">↑</span>
                  )
                ) : (
                <ArrowUpDown size={14} className="ml-1" />
                )}
              </div>
            </th>
            <th className="p-2 text-left font-semibold">Mailing Lists</th>
          </tr>
        </thead>
        <tbody>
          {paginatedContacts.map((contact, index) => (
            <tr
              key={contact.id}
              data-record-id={contact.id}
              className={`border-b hover:bg-green-50 ${selectedContacts.includes(contact.id) ? 'bg-green-100' : ''} ${
                currentRecordIndex === (currentPage - 1) * pageSize + index ? 'bg-blue-50 border-l-4 border-blue-500' : ''
              }`}
              onClick={() => handleRecordClick(contact, index)}
            >
              <td className="p-2">
                <input
                  type="checkbox"
                  checked={selectedContacts.includes(contact.id)}
                  onChange={e => {
                    e.stopPropagation(); // Prevent row click when clicking checkbox
                    if (e.target.checked) setSelectedContacts([...selectedContacts, contact.id]);
                    else setSelectedContacts(selectedContacts.filter(id => id !== contact.id));
                  }}
                  onClick={e => e.stopPropagation()} // Additional protection
                />
              </td>
              <td className="p-2 whitespace-nowrap cursor-pointer" onClick={() => handleEditContact(contact)}>
                {contact.name}
              </td>
              <td className="p-2 whitespace-nowrap cursor-pointer" onClick={() => handleEditContact(contact)}>
                {contact.email}
              </td>
              <td className="p-2 whitespace-nowrap cursor-pointer" onClick={() => handleEditContact(contact)}>
                {contact.company_name}
              </td>
              <td className="p-2 whitespace-nowrap">
                {Array.isArray(contact.mailing_lists) && contact.mailing_lists.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {contact.mailing_lists.map((list, idx) => (
                      <span key={idx} className="bg-green-100 text-green-800 px-2 py-0.5 rounded-full text-xs font-semibold">{list}</span>
                    ))}
                  </div>
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5FAF5' }}>
      <div className="shadow-lg rounded-b-lg">
        <div className="w-full" style={{ backgroundColor: '#F5FAF5', borderTopLeftRadius: '0.5rem', borderTopRightRadius: '0.5rem' }}>
          <div className="px-8 py-3">
            <div>
              <h2 className="text-xl font-bold text-green-900">Contacts</h2>
              <p className="text-xs text-green-900 mt-0.5">Manage your email marketing contacts here.</p>
            </div>
            <ListHeaderBar
              searchValue={searchTerm}
              onSearchChange={e => setSearchTerm(e.target.value)}
              onImport={handleImport}
              onExport={handleExport}
              groupByValue={groupByCompany ? 'company' : ''}
              onGroupByChange={e => setGroupByCompany(e.target.value === 'company')}
              onAdd={handleAddContact}
              addLabel="Add Contact"
              onDelete={handleDeleteSelected}
              showDelete={selectedContacts.length > 0}
              onPrevPage={() => setCurrentPage(p => Math.max(1, p - 1))}
              onNextPage={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              pageInfo={{ 
                currentPage, 
                totalPages, 
                totalRecords, 
                pageSize,
                selectedCount: selectedContacts.length 
              }}
              onRefresh={fetchContacts}
              loading={loading}
              onNavigateRecord={handleNavigateRecord}
              currentRecordIndex={currentRecordIndex}
              totalRecords={filteredContacts.length}
              showRecordNavigation={currentRecordIndex >= 0 && filteredContacts.length > 0}
            />
          </div>
        </div>
        <div className="w-full bg-white" style={{ borderBottomLeftRadius: '0.5rem', borderBottomRightRadius: '0.5rem' }}>
          {/* Filters are now integrated above */}
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-8 text-center text-gray-500">
                <RefreshCw className="animate-spin mx-auto mb-2" size={24} />
                Loading contacts...
              </div>
            ) : filteredContacts.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                {searchTerm ? 'No contacts found matching your search.' : 'No contacts found. Add your first contact to get started.'}
              </div>
            ) : (
              renderTable()
            )}
            {error && (
              <div className="p-4 text-red-500 bg-red-50 border border-red-200 rounded-md m-4">
                {error}
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Contact Form Modal */}
      {isModalOpen && (
        <ContactForm
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveContact}
          contact={currentContact}
          onNavigate={handleNavigateContact}
          currentIndex={currentContactIndex}
          totalCount={paginatedContacts.length}
        />
      )}
      
      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && contactToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Confirm Delete</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete the contact "{contactToDelete.name}"? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setContactToDelete(null);
                }}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteContact}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Import Contacts Modal */}
      <ImportContactsModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={async (importedContacts) => {
          // After successful import, refresh contacts
          await fetchContacts();
          setIsImportModalOpen(false);
        }}
      />
    </div>
  );
}

export default ContactsList; 