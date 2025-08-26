import React, { useState, useEffect } from 'react';
import { apolloSearchApi, apolloSearchUtils } from '@/services/apolloSearchApi';
import { 
  Search, 
  Users, 
  Building, 
  Mail, 
  Phone, 
  MapPin, 
  Briefcase, 
  ExternalLink, 
  Filter, 
  X,
  ChevronLeft,
  ChevronRight,
  User,
  Globe,
  Calendar,
  Users as UsersIcon
} from 'lucide-react';

function ApolloSearch() {
  const [searchType, setSearchType] = useState('people'); // 'people' or 'organizations'
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({
    titles: [],
    departments: [],
    seniority_levels: [],
    locations: [],
    contact_email_status: []
  });
  const [searchParams, setSearchParams] = useState({
    query: '',
    page: 1,
    per_page: 25,
    organization_domains: [],
    titles: [],
    departments: [],
    seniority_levels: [],
    locations: [],
    contact_email_status: []
  });
  const [results, setResults] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [rateLimits, setRateLimits] = useState(null);

  // Predefined filter options
  const filterOptions = {
    titles: ['CEO', 'CTO', 'CFO', 'VP', 'Director', 'Manager', 'Engineer', 'Sales', 'Marketing'],
    departments: ['Engineering', 'Sales', 'Marketing', 'Finance', 'HR', 'Operations', 'Product'],
    seniority_levels: ['C_LEVEL', 'VP', 'DIRECTOR', 'MANAGER', 'SENIOR', 'ENTRY'],
    locations: ['United States', 'United Kingdom', 'Canada', 'Germany', 'France', 'Australia'],
    contact_email_status: ['VERIFIED', 'UNVERIFIED', 'UNKNOWN']
  };

  useEffect(() => {
    getRateLimits();
  }, []);

  const getRateLimits = async () => {
    try {
      const response = await apolloSearchApi.getRateLimits();
      setRateLimits(response.data);
    } catch (err) {
      console.error('Failed to get rate limits:', err);
    }
  };

  const handleSearch = async (page = 1) => {
    if (!query.trim()) {
      setError('Please enter a search query');
      return;
    }

    // Validate search query and provide feedback
    const validation = apolloSearchUtils.validateSearchQuery(query, searchType);
    if (!validation.isValid) {
      setError(validation.message);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const params = {
        ...searchParams,
        page,
        query: query.trim()
      };

      let response;
      if (searchType === 'people') {
        response = await apolloSearchApi.searchPeople(params);
      } else {
        response = await apolloSearchApi.searchOrganizations(query, page, searchParams.per_page);
      }

      if (searchType === 'people') {
        setResults(response.data.people || []);
        setPagination(response.data.pagination || {});
      } else {
        setResults(response.data.organizations || []);
        setPagination(response.data.pagination || {});
      }

      setSearchParams(params);
      
      // Show success message with search context
      console.log(validation.message);
    } catch (err) {
      setError(err.response?.data?.detail || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (filterType, value) => {
    setFilters(prev => ({
      ...prev,
      [filterType]: prev[filterType].includes(value)
        ? prev[filterType].filter(item => item !== value)
        : [...prev[filterType], value]
    }));
  };

  const applyFilters = () => {
    setSearchParams(prev => ({
      ...prev,
      ...filters
    }));
    handleSearch(1);
  };

  const clearFilters = () => {
    setFilters({
      titles: [],
      departments: [],
      seniority_levels: [],
      locations: [],
      contact_email_status: []
    });
    setSearchParams(prev => ({
      ...prev,
      titles: [],
      departments: [],
      seniority_levels: [],
      locations: [],
      contact_email_status: []
    }));
  };

  const handlePageChange = (newPage) => {
    handleSearch(newPage);
  };

  const formatPerson = (person) => {
    return apolloSearchUtils.formatPerson(person);
  };

  const formatOrganization = (organization) => {
    return apolloSearchUtils.formatOrganization(organization);
  };

  const renderPersonCard = (person) => {
    const formatted = formatPerson(person);
    if (!formatted) return null;

    return (
      <div key={person.id} className="bg-white border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-start gap-4">
          {formatted.photoUrl && (
            <img 
              src={formatted.photoUrl} 
              alt={formatted.name}
              className="w-12 h-12 rounded-full object-cover"
            />
          )}
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h3 className="font-semibold text-lg">{formatted.name}</h3>
              {formatted.linkedinUrl && (
                <a 
                  href={formatted.linkedinUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
            
            <div className="space-y-1 text-sm text-gray-600">
              {formatted.title && (
                <div className="flex items-center gap-1">
                  <Briefcase className="h-3 w-3" />
                  <span>{formatted.title}</span>
                </div>
              )}
              {formatted.organization && (
                <div className="flex items-center gap-1">
                  <Building className="h-3 w-3" />
                  <span>{formatted.organization}</span>
                </div>
              )}
              {formatted.email && (
                <div className="flex items-center gap-1">
                  <Mail className="h-3 w-3" />
                  <span>{formatted.email}</span>
                  <span className={`px-1 py-0.5 rounded text-xs ${
                    formatted.emailStatus === 'VERIFIED' ? 'bg-green-100 text-green-800' :
                    formatted.emailStatus === 'UNVERIFIED' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {apolloSearchUtils.getEmailStatusDisplayName(formatted.emailStatus)}
                  </span>
                </div>
              )}
              {formatted.phone && (
                <div className="flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  <span>{formatted.phone}</span>
                </div>
              )}
              {formatted.location && (
                <div className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  <span>{formatted.location}</span>
                </div>
              )}
              {formatted.seniority && (
                <div className="flex items-center gap-1">
                  <User className="h-3 w-3" />
                  <span>{apolloSearchUtils.getSeniorityDisplayName(formatted.seniority)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderOrganizationCard = (organization) => {
    const formatted = formatOrganization(organization);
    if (!formatted) return null;

    return (
      <div key={organization.id} className="bg-white border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-start gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h3 className="font-semibold text-lg">{formatted.name}</h3>
              {formatted.linkedinUrl && (
                <a 
                  href={formatted.linkedinUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
            
            <div className="space-y-1 text-sm text-gray-600">
              {formatted.domain && (
                <div className="flex items-center gap-1">
                  <Globe className="h-3 w-3" />
                  <span>{formatted.domain}</span>
                </div>
              )}
              {formatted.industry && (
                <div className="flex items-center gap-1">
                  <Building className="h-3 w-3" />
                  <span>{formatted.industry}</span>
                </div>
              )}
              {formatted.size && (
                <div className="flex items-center gap-1">
                  <UsersIcon className="h-3 w-3" />
                  <span>{formatted.size}</span>
                </div>
              )}
              {formatted.location && (
                <div className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  <span>{formatted.location}</span>
                </div>
              )}
              {formatted.foundedYear && (
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  <span>Founded {formatted.foundedYear}</span>
                </div>
              )}
              {formatted.website && (
                <div className="flex items-center gap-1">
                  <Globe className="h-3 w-3" />
                  <a 
                    href={formatted.website} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800"
                  >
                    {formatted.website}
                  </a>
                </div>
              )}
            </div>
            
            {formatted.description && (
              <p className="text-sm text-gray-500 mt-2 line-clamp-2">
                {formatted.description}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto bg-white p-8 rounded-xl shadow-lg mt-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold flex items-center gap-2 text-theme-primary">
          <Search className="inline-block h-7 w-7 text-theme-primary" /> Apollo Search
        </h2>
        {rateLimits && (
          <div className="text-sm text-gray-600">
            Rate Limit: {rateLimits.rate_limit_remaining}/{rateLimits.rate_limit_limit}
          </div>
        )}
      </div>

      {/* Search Type Toggle */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setSearchType('people')}
          className={`px-4 py-2 rounded-md flex items-center gap-2 ${
            searchType === 'people' 
              ? 'bg-theme-primary text-white' 
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <Users className="h-4 w-4" />
          Search People
        </button>
        <button
          onClick={() => setSearchType('organizations')}
          className={`px-4 py-2 rounded-md flex items-center gap-2 ${
            searchType === 'organizations' 
              ? 'bg-theme-primary text-white' 
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <Building className="h-4 w-4" />
          Search Organizations
        </button>
      </div>

      {/* Search Form */}
      <div className="mb-6">
        {/* Search Tips */}
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="text-sm font-medium text-blue-800 mb-2">Search Tips:</h4>
          <div className="text-xs text-blue-700 space-y-1">
            {searchType === 'people' ? (
              <>
                <p>• <strong>Names:</strong> "John Smith", "Sarah Johnson"</p>
                <p>• <strong>Company Domains:</strong> "google.com", "microsoft.com"</p>
                <p>• <strong>Single Names:</strong> "John" (searches for people named John)</p>
                <p>• <strong>Use filters</strong> to narrow down results by job title, department, location, etc.</p>
              </>
            ) : (
              <>
                <p>• <strong>Company Names:</strong> "Google", "Microsoft", "Apple"</p>
                <p>• <strong>Domains:</strong> "google.com", "microsoft.com"</p>
                <p>• <strong>Industry Keywords:</strong> "tech", "finance", "healthcare"</p>
              </>
            )}
          </div>
        </div>
        
        <div className="flex gap-4">
          <div className="flex-1">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                searchType === 'people' 
                  ? 'Search by name (e.g., "John Smith") or company domain (e.g., "google.com")' 
                  : 'Search by company name (e.g., "Google") or domain (e.g., "google.com")'
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-theme-primary"
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 flex items-center gap-2"
          >
            <Filter className="h-4 w-4" />
            Filters
          </button>
          <button
            onClick={() => handleSearch()}
            disabled={loading}
            className="px-6 py-2 bg-theme-primary text-white rounded-md hover:bg-theme-primary-dark disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Searching...
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                Search
              </>
            )}
          </button>
        </div>

        {/* Filters Panel */}
        {showFilters && searchType === 'people' && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(filterOptions).map(([filterType, options]) => (
                <div key={filterType}>
                  <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">
                    {filterType.replace('_', ' ')}
                  </label>
                  <div className="space-y-1">
                    {options.map((option) => (
                      <label key={option} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={filters[filterType].includes(option)}
                          onChange={() => handleFilterChange(filterType, option)}
                          className="h-4 w-4 text-theme-primary focus:ring-theme-primary border-gray-300 rounded"
                        />
                        <span className="ml-2 text-sm text-gray-700">
                          {apolloSearchUtils.getSeniorityDisplayName(option) || 
                           apolloSearchUtils.getEmailStatusDisplayName(option) || 
                           option}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-4">
              <button
                onClick={applyFilters}
                className="px-4 py-2 bg-theme-primary text-white rounded-md hover:bg-theme-primary-dark"
              >
                Apply Filters
              </button>
              <button
                onClick={clearFilters}
                className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
              >
                Clear Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded flex items-center gap-2">
          <X className="h-4 w-4" />
          {error}
        </div>
      )}

      {/* Results */}
      {results.length > 0 && (
        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">
              {pagination.total_entries || results.length} results found
            </h3>
          </div>
          
          <div className="grid gap-4">
            {searchType === 'people' 
              ? results.map(renderPersonCard)
              : results.map(renderOrganizationCard)
            }
          </div>

          {/* Pagination */}
          {pagination.total_pages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-6">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="px-3 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 disabled:opacity-50 flex items-center gap-1"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              
              <span className="px-3 py-1 text-sm">
                Page {pagination.page} of {pagination.total_pages}
              </span>
              
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page >= pagination.total_pages}
                className="px-3 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 disabled:opacity-50 flex items-center gap-1"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* No Results */}
      {!loading && results.length === 0 && query && (
        <div className="text-center py-8 text-gray-500">
          <Search className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p>No {searchType} found for "{query}"</p>
          <p className="text-sm">Try adjusting your search terms or filters</p>
        </div>
      )}
    </div>
  );
}

export default ApolloSearch; 