/* ====================================
   API HELPER - Smart City CMS
   ==================================== */

const API_BASE = './api';

/**
 * Make an API request
 */
async function fetchAPI(endpoint, options = {}) {
    const url = `${API_BASE}/${endpoint}`;

    const defaultOptions = {
        headers: {},
        credentials: 'same-origin'
    };

    // Only set Content-Type for non-FormData requests
    if (!(options.body instanceof FormData)) {
        defaultOptions.headers['Content-Type'] = 'application/json';
    }

    const config = {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    };

    // Convert body to JSON if it's an object and not FormData
    if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
        config.body = JSON.stringify(config.body);
    }

    try {
        const response = await fetch(url, config);

        // Try to parse as JSON
        const text = await response.text();
        let data;
        try {
            data = JSON.parse(text);
        } catch (parseErr) {
            // PHP returned non-JSON (likely an error/warning)
            console.error('API returned non-JSON:', text);
            throw {
                status: response.status,
                message: 'Server returned an invalid response. Check if XAMPP Apache & MySQL are running and the database is set up.',
                data: null
            };
        }

        if (!response.ok) {
            throw {
                status: response.status,
                message: data.message || 'An error occurred',
                code: data.code || null,
                data
            };
        }

        return data;
    } catch (error) {
        if (error.status) throw error;
        console.error('Fetch error:', error);
        throw {
            status: 0,
            message: 'Cannot reach server. Make sure you are accessing this page through http://localhost/smart_city/ (not by opening the file directly) and XAMPP is running.',
            data: null
        };
    }
}

// API methods
const api = {
    // Auth
    login: (email, password) => fetchAPI('login.php', {
        method: 'POST',
        body: { email, password }
    }),

    register: (name, email, password) => fetchAPI('register.php', {
        method: 'POST',
        body: { name, email, password }
    }),

    logout: () => fetchAPI('logout.php', { method: 'POST' }),

    getSession: () => fetchAPI('session.php'),

    // Complaints
    submitComplaint: (formData) => fetchAPI('complaint.php', {
        method: 'POST',
        body: formData,
        headers: {} // Let browser set multipart headers
    }),

    getComplaints: (status = '', page = 1) => {
        let url = `complaints.php?page=${page}`;
        if (status) url += `&status=${status}`;
        return fetchAPI(url);
    },

    updateComplaintStatus: (complaintId, status) => fetchAPI('complaint_status.php', {
        method: 'PUT',
        body: { complaint_id: complaintId, status }
    }),

    getDepartmentComplaints: (deptId, status = '') => {
        let url = `department_complaints.php?department_id=${deptId}`;
        if (status) url += `&status=${status}`;
        return fetchAPI(url);
    },

    // Departments
    getDepartments: () => fetchAPI('departments.php'),

    // Admin
    getUsers: (verified = '', search = '') => {
        let url = 'admin/users.php?';
        if (verified !== '') url += `verified=${verified}&`;
        if (search) url += `search=${encodeURIComponent(search)}&`;
        return fetchAPI(url);
    },

    updateUser: (userId, updates) => fetchAPI('admin/users.php', {
        method: 'PUT',
        body: { user_id: userId, ...updates }
    }),

    getStats: () => fetchAPI('admin/stats.php')
};
