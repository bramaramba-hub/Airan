import { Plus, Upload, Download, Search, Trash2 } from 'lucide-react';

const ListHeader = ({
  title,
  subtitle,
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
}) => (
  <div className="px-8 py-3" style={{ backgroundColor: '#F5FAF5', borderTopLeftRadius: '0.5rem', borderTopRightRadius: '0.5rem' }}>
    <div>
      <h2 className="text-xl font-bold text-green-900">{title}</h2>
      <p className="text-xs text-green-900 mt-0.5">{subtitle}</p>
    </div>
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-3 w-full">
      {/* Search bar */}
      <div className="relative flex-1 max-w-xl">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
        <input
          type="text"
          placeholder="Search..."
          className="pl-10 pr-3 py-2 w-full border border-gray-200 rounded-md bg-white text-gray-800 text-sm focus:ring-blue-500 focus:border-blue-500"
          value={searchValue}
          onChange={onSearchChange}
        />
      </div>
      {/* Delete button (if any selected) */}
      {showDelete && (
        <button
          className="p-2 rounded-md hover:bg-red-100 transition border border-red-700 bg-white ml-2"
          title="Delete Selected"
          style={{ color: '#b91c1c' }}
          onClick={onDelete}
        >
          <Trash2 size={20} />
        </button>
      )}
      {/* Import/Export icons */}
      <button
        className="p-2 rounded-md hover:bg-green-100 transition border border-green-900 bg-white"
        title="Import"
        style={{ color: '#00401F' }}
        onClick={onImport}
      >
        <Upload size={20} />
      </button>
      <button
        className="p-2 rounded-md hover:bg-green-100 transition border border-green-900 bg-white"
        title="Export"
        style={{ color: '#00401F' }}
        onClick={onExport}
      >
        <Download size={20} />
      </button>
      {/* Group By dropdown - Hidden as requested */}
      {/*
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
      */}
      {/* Add button */}
      <button
        onClick={onAdd}
        style={{ backgroundColor: '#00401F', color: 'white' }}
        className="ml-2 px-4 py-2 font-semibold rounded-md flex items-center transition shadow hover:opacity-90 text-sm"
        title={addLabel}
      >
        <Plus size={16} className="mr-2" /> {addLabel}
      </button>
    </div>
  </div>
);

export default ListHeader; 