import api from './api';

/**
 * Apollo Search API service for frontend components
 */
export const apolloSearchApi = {
  /**
   * Search for people using Apollo Search API
   * @param {Object} searchParams - Search parameters
   * @param {string} searchParams.query - Main search query (name or domain)
   * @param {number} searchParams.page - Page number
   * @param {number} searchParams.per_page - Results per page
   * @param {Array<string>} searchParams.organization_domains - Organization domains to search
   * @param {Array<string>} searchParams.titles - Job titles to filter by
   * @param {Array<string>} searchParams.departments - Departments to filter by
   * @param {Array<string>} searchParams.seniority_levels - Seniority levels to filter by
   * @param {Array<string>} searchParams.locations - Locations to filter by
   * @param {Array<string>} searchParams.contact_email_status - Email status to filter by
   * @returns {Promise<Object>} Search results
   */
  searchPeople: (searchParams) => {
    return api.post('/admin/apollo-search/search', searchParams);
  },

  /**
   * Enrich person data using Apollo Search API
   * @param {Object} enrichParams - Enrichment parameters
   * @param {string} enrichParams.email - Email address to enrich
   * @param {string} enrichParams.domain - Company domain
   * @param {string} enrichParams.first_name - First name
   * @param {string} enrichParams.last_name - Last name
   * @returns {Promise<Object>} Enriched person data
   */
  enrichPerson: (enrichParams) => {
    return api.post('/admin/apollo-search/enrich', enrichParams);
  },

  /**
   * Search for organizations using Apollo Search API
   * @param {string} query - Search query (organization domain)
   * @param {number} page - Page number
   * @param {number} per_page - Results per page
   * @returns {Promise<Object>} Organization search results
   */
  searchOrganizations: (query, page = 1, per_page = 25) => {
    return api.get('/admin/apollo-search/organizations/search', {
      params: { query, page, per_page }
    });
  },

  /**
   * Get current rate limit information
   * @returns {Promise<Object>} Rate limit information
   */
  getRateLimits: () => {
    return api.get('/admin/apollo-search/rate-limits');
  },

  /**
   * Get all Apollo Search configurations
   * @returns {Promise<Object>} List of configurations
   */
  getConfigs: () => {
    return api.get('/admin/apollo-search/config');
  },

  /**
   * Get a specific Apollo Search configuration
   * @param {number} configId - Configuration ID
   * @returns {Promise<Object>} Configuration details
   */
  getConfig: (configId) => {
    return api.get(`/admin/apollo-search/config/${configId}`);
  },

  /**
   * Create a new Apollo Search configuration
   * @param {Object} config - Configuration data
   * @returns {Promise<Object>} Created configuration
   */
  createConfig: (config) => {
    return api.post('/admin/apollo-search/config', config);
  },

  /**
   * Update an existing Apollo Search configuration
   * @param {number} configId - Configuration ID
   * @param {Object} config - Updated configuration data
   * @returns {Promise<Object>} Updated configuration
   */
  updateConfig: (configId, config) => {
    return api.put(`/admin/apollo-search/config/${configId}`, config);
  },

  /**
   * Delete an Apollo Search configuration
   * @param {number} configId - Configuration ID
   * @returns {Promise<Object>} Deletion result
   */
  deleteConfig: (configId) => {
    return api.delete(`/admin/apollo-search/config/${configId}`);
  },

  /**
   * Test Apollo Search connection
   * @param {number} configId - Configuration ID
   * @returns {Promise<Object>} Test results
   */
  testConnection: (configId) => {
    return api.post(`/admin/apollo-search/test-connection/${configId}`, {});
  }
};

/**
 * Utility functions for Apollo Search data processing
 */
export const apolloSearchUtils = {
  /**
   * Format person data for display
   * @param {Object} person - Person data from Apollo API
   * @returns {Object} Formatted person data
   */
  formatPerson: (person) => {
    if (!person) return null;
    
    return {
      id: person.id,
      name: `${person.first_name || ''} ${person.last_name || ''}`.trim(),
      firstName: person.first_name,
      lastName: person.last_name,
      email: person.email,
      title: person.title,
      department: person.department,
      seniority: person.seniority,
      location: person.location,
      organization: person.organization_name,
      linkedinUrl: person.linkedin_url,
      phone: person.phone,
      photoUrl: person.photo_url,
      contactStatus: person.contact_status,
      emailStatus: person.email_status,
      phoneStatus: person.phone_status
    };
  },

  /**
   * Format organization data for display
   * @param {Object} organization - Organization data from Apollo API
   * @returns {Object} Formatted organization data
   */
  formatOrganization: (organization) => {
    if (!organization) return null;
    
    return {
      id: organization.id,
      name: organization.name,
      domain: organization.domain,
      industry: organization.industry,
      size: organization.size,
      location: organization.location,
      linkedinUrl: organization.linkedin_url,
      website: organization.website,
      description: organization.description,
      foundedYear: organization.founded_year,
      employeeCount: organization.employee_count
    };
  },

  /**
   * Get seniority level display name
   * @param {string} seniority - Seniority level code
   * @returns {string} Display name
   */
  getSeniorityDisplayName: (seniority) => {
    const seniorityMap = {
      'VP': 'Vice President',
      'DIRECTOR': 'Director',
      'MANAGER': 'Manager',
      'SENIOR': 'Senior',
      'ENTRY': 'Entry Level',
      'C_LEVEL': 'C-Level',
      'OWNER': 'Owner',
      'PARTNER': 'Partner'
    };
    return seniorityMap[seniority] || seniority;
  },

  /**
   * Get contact status display name
   * @param {string} status - Contact status code
   * @returns {string} Display name
   */
  getContactStatusDisplayName: (status) => {
    const statusMap = {
      'VERIFIED': 'Verified',
      'UNVERIFIED': 'Unverified',
      'UNKNOWN': 'Unknown'
    };
    return statusMap[status] || status;
  },

  /**
   * Get email status display name
   * @param {string} status - Email status code
   * @returns {string} Display name
   */
  getEmailStatusDisplayName: (status) => {
    const statusMap = {
      'VERIFIED': 'Verified',
      'UNVERIFIED': 'Unverified',
      'UNKNOWN': 'Unknown',
      'INVALID': 'Invalid'
    };
    return statusMap[status] || status;
  },

  /**
   * Validate and suggest search query format
   * @param {string} query - Search query
   * @param {string} searchType - 'people' or 'organizations'
   * @returns {Object} Validation result with suggestions
   */
  validateSearchQuery: (query, searchType) => {
    if (!query || !query.trim()) {
      return { isValid: false, message: 'Please enter a search query' };
    }

    const trimmedQuery = query.trim();
    const hasDomainExtension = /\.(com|org|net|edu|gov|io|co|uk|de|fr)$/i.test(trimmedQuery);
    const hasMultipleWords = trimmedQuery.includes(' ');

    if (searchType === 'people') {
      if (hasDomainExtension) {
        return { isValid: true, message: `Searching for people at ${trimmedQuery}` };
      } else if (hasMultipleWords) {
        return { isValid: true, message: `Searching for people named "${trimmedQuery}"` };
      } else {
        return { isValid: true, message: `Searching for people with first name "${trimmedQuery}"` };
      }
    } else {
      if (hasDomainExtension) {
        return { isValid: true, message: `Searching for organization with domain ${trimmedQuery}` };
      } else {
        return { isValid: true, message: `Searching for organization named "${trimmedQuery}"` };
      }
    }
  }
};

export default apolloSearchApi; 