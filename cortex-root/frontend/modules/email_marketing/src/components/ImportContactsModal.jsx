import React, { useState } from 'react';
import { X, Upload, ClipboardList } from 'lucide-react';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import { dynamicApi } from '@/services/dynamicApi';

const exampleText = `Name,Email,Company Name;\nJohn Doe,john@example.com,Acme Inc;\nJane Smith,jane@foo.com,FooBar`;
const REQUIRED_COLS = ['Name', 'Email', 'Company Name'];

const parsePaste = (text) => {
  const rows = text
    .split(';')
    .map(row => row.trim())
    .filter(Boolean);
  if (!rows.length) return { data: [], errors: ['No data found.'] };
  const header = rows[0].split(',').map(h => h.trim());
  const errors = [];
  // Check for header validity
  const missingHeader = REQUIRED_COLS.filter(col => !header.includes(col));
  if (missingHeader.length > 0) {
    errors.push('The first line must be a header with columns: Name, Email, Company Name.');
    return { data: [], errors };
  }
  for (const col of REQUIRED_COLS) {
    if (!header.includes(col)) errors.push(`Missing required column: ${col}`);
  }
  const data = [];
  for (let i = 1; i < rows.length; i++) {
    const vals = rows[i].split(',').map(v => v.trim());
    if (vals.length !== header.length) {
      errors.push(`Row ${i + 1}: Expected ${header.length} columns, found ${vals.length}`);
      continue;
    }
    const rowObj = {};
    header.forEach((h, idx) => (rowObj[h] = vals[idx]));
    for (const col of REQUIRED_COLS) {
      if (!rowObj[col]) errors.push(`Row ${i + 1}: Missing value for ${col}`);
    }
    data.push(rowObj);
  }
  return { data, errors };
};

const parseExcel = async (file) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const workbook = XLSX.read(e.target.result, { type: 'binary' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      const columns = Object.keys(json[0] || {});
      resolve({ data: json, columns });
    };
    reader.readAsBinaryString(file);
  });
};

const ImportContactsModal = ({ isOpen, onClose, onImport }) => {
  const [mode, setMode] = useState('paste');
  const [pasteValue, setPasteValue] = useState('');
  const [excelFile, setExcelFile] = useState(null);
  const [errors, setErrors] = useState([]);
  const [preview, setPreview] = useState([]);
  const [loading, setLoading] = useState(false);
  const [excelColumns, setExcelColumns] = useState([]);
  const [mapping, setMapping] = useState({});

  // Parse and preview for paste
  const handlePastePreview = () => {
    const { data, errors } = parsePaste(pasteValue);
    setPreview(data);
    setErrors(errors);
  };

  // Parse and preview for excel
  const handleExcelPreview = async (file) => {
    if (!file) return;
    setLoading(true);
    const { data, columns } = await parseExcel(file);
    setPreview(data);
    setExcelColumns(columns);
    // Auto-map if possible
    const autoMap = {};
    REQUIRED_COLS.forEach(req => {
      const found = columns.find(col => col.toLowerCase().replace(/\s/g, '') === req.toLowerCase().replace(/\s/g, ''));
      if (found) autoMap[req] = found;
    });
    setMapping(autoMap);
    setLoading(false);
    // Validate
    const errs = [];
    REQUIRED_COLS.forEach(req => {
      if (!autoMap[req]) errs.push(`Map required: ${req}`);
    });
    data.forEach((row, idx) => {
      REQUIRED_COLS.forEach(req => {
        const col = autoMap[req];
        if (!col || !row[col]) errs.push(`Row ${idx + 2}: Missing value for ${req}`);
      });
    });
    setErrors(errs);
  };

  // Watch for changes
  React.useEffect(() => {
    setPreview([]);
    setErrors([]);
    setExcelColumns([]);
    setMapping({});
    if (mode === 'paste' && pasteValue) handlePastePreview();
    if (mode === 'excel' && excelFile) handleExcelPreview(excelFile);
    // eslint-disable-next-line
  }, [pasteValue, excelFile, mode]);

  // Watch for mapping changes
  React.useEffect(() => {
    if (mode !== 'excel' || !preview.length) return;
    const errs = [];
    REQUIRED_COLS.forEach(req => {
      if (!mapping[req]) errs.push(`Map required: ${req}`);
    });
    preview.forEach((row, idx) => {
      REQUIRED_COLS.forEach(req => {
        const col = mapping[req];
        if (!col || !row[col]) errs.push(`Row ${idx + 2}: Missing value for ${req}`);
      });
    });
    setErrors(errs);
  }, [mapping, preview, mode]);

  // Import handler
  const handleImport = async () => {
    console.log('🔍 DEBUG: handleImport function called');
    console.log('🔍 DEBUG: errors:', errors);
    console.log('🔍 DEBUG: preview length:', preview.length);
    
    if (errors.length > 0 || preview.length === 0) {
      console.log('🔍 DEBUG: Validation failed, returning early');
      return;
    }
    
    setLoading(true);
    try {
      let contacts;
      if (mode === 'excel') {
        contacts = preview.map(row => ({
          name: row[mapping['Name']] || '',
          email: row[mapping['Email']] || '',
          company_name: row[mapping['Company Name']] || '',
        }));
      } else {
        contacts = preview.map(row => ({
          name: row['Name'] || '',
          email: row['Email'] || '',
          company_name: row['Company Name'] || '',
        }));
      }
      
      console.log('🔍 DEBUG: Mapped contacts:', contacts);
      
      // Validate contacts data
      const validContacts = contacts.filter(contact => 
        contact.name && contact.name.trim() && 
        contact.email && contact.email.trim()
      );
      
      console.log('🔍 DEBUG: Valid contacts:', validContacts);
      
      if (validContacts.length === 0) {
        toast.error('No valid contacts found. Please ensure all contacts have name and email.');
        setLoading(false);
        return;
      }
      
      if (validContacts.length !== contacts.length) {
        toast.warning(`Filtered out ${contacts.length - validContacts.length} invalid contacts.`);
      }
      
      console.log('🔍 DEBUG: About to call dynamicApi.bulkCreate');
      console.log('🔍 DEBUG: Endpoint:', '/email_marketing/contacts/bulk');
      console.log('🔍 DEBUG: Data to send:', validContacts);
      
      // Use the correct bulk endpoint
      const result = await dynamicApi.bulkCreate('/email_marketing/contacts/bulk', validContacts);
      console.log('🔍 DEBUG: API call result:', result);
      
      toast.success(`Successfully imported ${validContacts.length} contacts!`);
      onImport(validContacts);
      onClose(); // Close modal after successful import
    } catch (err) {
      console.error('🔍 ERROR: Import failed:', err);
      console.error('🔍 ERROR: Error details:', {
        message: err.message,
        response: err.response,
        status: err.response?.status,
        data: err.response?.data
      });
      const errorMessage = err.response?.data?.detail || err.message || 'Failed to import contacts.';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex justify-center items-center">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full mx-4 p-0 relative animate-fadeIn">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-bold text-green-900">Import Contacts</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-green-900 p-1 rounded">
            <X size={22} />
          </button>
        </div>
        {/* Mode Switch */}
        <div className="flex justify-center gap-4 mt-6 mb-2">
          <button
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition font-semibold text-sm ${mode === 'paste' ? 'bg-green-100 border-green-700 text-green-900' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}`}
            onClick={() => { setMode('paste'); setPreview([]); setErrors([]); setExcelColumns([]); setMapping({}); }}
          >
            <ClipboardList size={18} /> Copy & Paste
          </button>
          <button
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition font-semibold text-sm ${mode === 'excel' ? 'bg-green-100 border-green-700 text-green-900' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}`}
            onClick={() => { setMode('excel'); setPreview([]); setErrors([]); setExcelColumns([]); setMapping({}); }}
          >
            <Upload size={18} /> Import from Excel
          </button>
        </div>
        {/* Content */}
        <div className="px-6 py-4">
          {mode === 'paste' && (
            <div>
              <label className="block text-sm font-semibold mb-2 text-green-900">Paste contacts below (first line must be a header: Name, Email, Company Name; columns separated by commas, records by semicolons):</label>
              <textarea
                className="w-full min-h-[120px] border border-gray-300 rounded-md p-3 text-sm focus:ring-green-700 focus:border-green-700"
                placeholder={exampleText}
                value={pasteValue}
                onChange={e => setPasteValue(e.target.value)}
              />
              <div className="text-xs text-gray-500 mt-2">
                Example: <span className="font-mono bg-gray-100 px-1 py-0.5 rounded">Name,Email,Company Name; John Doe,john@example.com,Acme Inc; Jane Smith,jane@foo.com,FooBar</span>
              </div>
            </div>
          )}
          {mode === 'excel' && (
            <div>
              <label className="block text-sm font-semibold mb-2 text-green-900">Upload Excel file (.xlsx):</label>
              <input
                type="file"
                accept=".xlsx, .xls"
                className="block w-full text-sm text-gray-700 border border-gray-300 rounded-md cursor-pointer focus:ring-green-700 focus:border-green-700"
                onChange={e => setExcelFile(e.target.files[0])}
              />
              <div className="text-xs text-gray-500 mt-2">
                Required columns: <span className="font-mono bg-gray-100 px-1 py-0.5 rounded">Name, Email, Company Name</span>
              </div>
              {/* Mapping UI */}
              {excelColumns.length > 0 && (
                <div className="mt-4">
                  <div className="font-semibold text-green-900 mb-2">Map Columns:</div>
                  <div className="grid grid-cols-1 gap-3">
                    {REQUIRED_COLS.map(req => (
                      <div key={req} className="flex items-center gap-2">
                        <span className="w-32 text-sm text-gray-700">{req}:</span>
                        <select
                          className="border border-gray-300 rounded-md px-2 py-1 text-sm focus:ring-green-700 focus:border-green-700"
                          value={mapping[req] || ''}
                          onChange={e => setMapping(m => ({ ...m, [req]: e.target.value }))}
                        >
                          <option value="">-- Select column --</option>
                          {excelColumns.map(col => (
                            <option key={col} value={col}>{col}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          {/* Error/Preview placeholder */}
          {errors.length > 0 && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
              <ul className="list-disc pl-5">
                {errors.map((err, idx) => <li key={idx}>{err}</li>)}
              </ul>
            </div>
          )}
          {preview.length > 0 && errors.length === 0 && (
            <div className="mt-4">
              <div className="font-semibold text-green-900 mb-2">Preview:</div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs border">
                  <thead>
                    <tr>
                      {mode === 'excel'
                        ? REQUIRED_COLS.map((req, idx) => (
                            <th key={idx} className="px-2 py-1 border-b bg-green-50 text-green-900">{req}</th>
                          ))
                        : Object.keys(preview[0]).map((col, idx) => (
                            <th key={idx} className="px-2 py-1 border-b bg-green-50 text-green-900">{col}</th>
                          ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.slice(0, 5).map((row, idx) => (
                      <tr key={idx}>
                        {mode === 'excel'
                          ? REQUIRED_COLS.map((req, cidx) => (
                              <td key={cidx} className="px-2 py-1 border-b">{row[mapping[req]]}</td>
                            ))
                          : Object.values(row).map((val, cidx) => (
                              <td key={cidx} className="px-2 py-1 border-b">{val}</td>
                            ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {preview.length > 5 && (
                  <div className="text-xs text-gray-500 mt-1">Showing first 5 rows of {preview.length}.</div>
                )}
              </div>
            </div>
          )}
        </div>
        {/* Footer */}
        <div className="flex justify-end gap-2 px-6 py-4 border-t bg-gray-50 rounded-b-xl">
          <button
            className="px-4 py-2 rounded-md bg-gray-200 text-gray-700 font-semibold hover:bg-gray-300 text-sm"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            className="px-4 py-2 rounded-md bg-green-900 text-white font-semibold hover:bg-green-800 text-sm"
            onClick={handleImport}
            disabled={loading || errors.length > 0 || preview.length === 0}
          >
            {loading ? 'Importing...' : 'Import'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImportContactsModal; 