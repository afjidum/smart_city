/* ====================================
   DASHBOARD PAGE LOGIC - Smart City CMS
   ==================================== */

let currentUser = null;
let departments = [];
let currentSection = 'report';
let currentComplaintFilter = '';

document.addEventListener('DOMContentLoaded', () => {
    initDashboard();
});

/**
 * Initialize Dashboard
 */
async function initDashboard() {
    showLoader(true);

    try {
        // Check session
        const sessionData = await api.getSession();
        if (!sessionData.logged_in) {
            window.location.href = 'index.html';
            return;
        }
        currentUser = sessionData.user;

        // Load departments
        const deptData = await api.getDepartments();
        departments = deptData.departments;

        // Setup UI
        setupUserInfo();
        setupNavigation();
        setupSidebar();

        // Load default section
        showSection('report');

    } catch (error) {
        window.location.href = 'index.html';
    } finally {
        showLoader(false);
    }
}

/**
 * Setup user info in sidebar
 */
function setupUserInfo() {
    const avatarEl = document.getElementById('user-avatar');
    const nameEl = document.getElementById('user-display-name');
    const roleEl = document.getElementById('user-display-role');

    if (avatarEl) avatarEl.textContent = getInitials(currentUser.name);
    if (nameEl) nameEl.textContent = currentUser.name;
    if (roleEl) roleEl.textContent = getUserRole(currentUser);

    // Page title
    const headerTitle = document.getElementById('page-title');
    if (headerTitle) headerTitle.textContent = 'Dashboard';
}

/**
 * Setup Navigation
 */
function setupNavigation() {
    // Show/hide nav items based on role
    const deptNav = document.getElementById('nav-department');
    const adminNav = document.getElementById('nav-admin');
    const adminSection = document.getElementById('nav-section-admin');

    // Show department nav if user has department assignment
    if (currentUser.department > 0 || currentUser.admin >= 1) {
        if (deptNav) deptNav.classList.remove('hidden');
    }

    // Show admin nav if user is admin
    if (currentUser.admin >= 1) {
        if (adminNav) adminNav.classList.remove('hidden');
        if (adminSection) adminSection.classList.remove('hidden');
        const adminOverviewNav = document.getElementById('nav-admin-overview');
        if (adminOverviewNav) adminOverviewNav.classList.remove('hidden');
    }

    // Nav click handlers
    document.querySelectorAll('.nav-item[data-section]').forEach(item => {
        item.addEventListener('click', () => {
            const section = item.dataset.section;
            showSection(section);
        });
    });

    // Logout
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
}

/**
 * Sidebar mobile toggle
 */
function setupSidebar() {
    const menuBtn = document.getElementById('mobile-menu-btn');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');

    if (menuBtn) {
        menuBtn.addEventListener('click', () => {
            sidebar.classList.toggle('open');
            overlay.classList.toggle('active');
        });
    }

    if (overlay) {
        overlay.addEventListener('click', () => {
            sidebar.classList.remove('open');
            overlay.classList.remove('active');
        });
    }
}

/**
 * Show Section
 */
function showSection(section) {
    currentSection = section;

    // Update nav
    document.querySelectorAll('.nav-item[data-section]').forEach(item => {
        item.classList.toggle('active', item.dataset.section === section);
    });

    // Hide all sections
    document.querySelectorAll('.dashboard-section').forEach(sec => {
        sec.classList.remove('active');
    });

    // Show selected
    const targetSection = document.getElementById(`section-${section}`);
    if (targetSection) {
        targetSection.classList.add('active');
    }

    // Update header title
    const titles = {
        'report': '📝 Report an Issue',
        'my-complaints': '📋 My Complaints',
        'department': '🏢 Department Panel',
        'admin-users': '👥 User Management',
        'admin-overview': '📊 System Overview'
    };
    const headerTitle = document.getElementById('page-title');
    if (headerTitle) headerTitle.textContent = titles[section] || 'Dashboard';

    // Load section data
    switch (section) {
        case 'report':
            initReportForm();
            break;
        case 'my-complaints':
            loadMyComplaints();
            break;
        case 'department':
            loadDepartmentComplaints();
            break;
        case 'admin-users':
            loadAdminUsers();
            break;
        case 'admin-overview':
            loadAdminOverview();
            break;
    }

    // Close mobile sidebar
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar) sidebar.classList.remove('open');
    if (overlay) overlay.classList.remove('active');
}

/* ====================================
   SECTION 1: REPORT ISSUE
   ==================================== */

let selectedCategory = '';
let selectedPhoto = null;

function initReportForm() {
    renderCategoryGrid();
    setupPhotoUpload();
    setupGPSButton();
    setupComplaintForm();
}

function renderCategoryGrid() {
    const grid = document.getElementById('category-grid');
    if (!grid || grid.dataset.loaded === 'true') return;

    grid.innerHTML = departments.map(dept => `
        <div class="category-option" data-category="${dept.name}" onclick="selectCategory(this, '${dept.name}')">
            <span class="cat-icon">${categoryIcons[dept.name] || '📋'}</span>
            <span class="cat-name">${dept.name}</span>
        </div>
    `).join('');

    grid.dataset.loaded = 'true';
}

function selectCategory(el, category) {
    document.querySelectorAll('.category-option').forEach(opt => opt.classList.remove('selected'));
    el.classList.add('selected');
    selectedCategory = category;
}

function setupPhotoUpload() {
    const fileInput = document.getElementById('complaint-photo');
    const uploadArea = document.getElementById('photo-upload-area');

    if (!fileInput || fileInput.dataset.bound) return;
    fileInput.dataset.bound = 'true';

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            selectedPhoto = file;
            const preview = document.getElementById('photo-preview');
            const reader = new FileReader();
            reader.onload = (ev) => {
                if (preview) {
                    preview.src = ev.target.result;
                    preview.classList.remove('hidden');
                }
                uploadArea.classList.add('has-file');
                document.getElementById('upload-text').textContent = file.name;
            };
            reader.readAsDataURL(file);
        }
    });
}

function setupGPSButton() {
    const btn = document.getElementById('gps-btn');
    if (!btn || btn.dataset.bound) return;
    btn.dataset.bound = 'true';

    btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Locating...';

        try {
            const location = await getGPSLocation();
            document.getElementById('complaint-lat').value = location.latitude.toFixed(6);
            document.getElementById('complaint-lng').value = location.longitude.toFixed(6);

            // Try reverse geocoding
            try {
                const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${location.latitude}&lon=${location.longitude}&format=json`);
                const geo = await resp.json();
                if (geo.display_name) {
                    document.getElementById('complaint-address').value = geo.display_name;
                }
            } catch (e) { /* ignore geo errors */ }

            showToast('📍 Location captured successfully!', 'success');
        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            btn.disabled = false;
            btn.innerHTML = '📍 Get GPS';
        }
    });
}

function setupComplaintForm() {
    const form = document.getElementById('complaint-form');
    if (!form || form.dataset.bound) return;
    form.dataset.bound = 'true';

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!selectedCategory) {
            showToast('Please select an issue category.', 'warning');
            return;
        }

        const description = document.getElementById('complaint-desc').value.trim();
        if (!description) {
            showToast('Please describe the issue.', 'warning');
            return;
        }

        const formData = new FormData();
        formData.append('category', selectedCategory);
        formData.append('description', description);
        formData.append('latitude', document.getElementById('complaint-lat').value || '');
        formData.append('longitude', document.getElementById('complaint-lng').value || '');
        formData.append('address', document.getElementById('complaint-address').value || '');

        if (selectedPhoto) {
            formData.append('photo', selectedPhoto);
        }

        const btn = form.querySelector('.btn-primary');
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Submitting...';

        try {
            const data = await api.submitComplaint(formData);
            showToast(data.message, 'success', 5000);

            // Reset form
            form.reset();
            selectedCategory = '';
            selectedPhoto = null;
            document.querySelectorAll('.category-option').forEach(opt => opt.classList.remove('selected'));

            const preview = document.getElementById('photo-preview');
            if (preview) { preview.classList.add('hidden'); preview.src = ''; }
            const uploadArea = document.getElementById('photo-upload-area');
            if (uploadArea) uploadArea.classList.remove('has-file');
            document.getElementById('upload-text').textContent = 'Click or drag photo here';

        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            btn.disabled = false;
            btn.innerHTML = '🚀 Submit Complaint';
        }
    });
}

/* ====================================
   SECTION 2: MY COMPLAINTS
   ==================================== */

async function loadMyComplaints(status = '') {
    const container = document.getElementById('my-complaints-list');
    if (!container) return;

    container.innerHTML = '<div class="empty-state"><div class="loader-spinner" style="margin:0 auto"></div><p style="margin-top:1rem;color:var(--text-muted)">Loading complaints...</p></div>';

    try {
        const data = await api.getComplaints(status);
        renderComplaintsList(container, data.complaints, false);
        updateMyComplaintsStats(data.complaints);
    } catch (error) {
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><p>${error.message}</p></div>`;
    }
}

function updateMyComplaintsStats(complaints) {
    const statsEl = document.getElementById('my-complaints-stats');
    if (!statsEl) return;

    const total = complaints.length;
    const pending = complaints.filter(c => c.status === 'Pending').length;
    const resolved = complaints.filter(c => c.status === 'Resolved').length;
    const inProgress = complaints.filter(c => c.status === 'In Progress').length;

    statsEl.innerHTML = `
        <div class="dept-stat-pill"><span class="dept-stat-dot" style="background:var(--primary-400)"></span> Total: ${total}</div>
        <div class="dept-stat-pill"><span class="dept-stat-dot" style="background:var(--amber-400)"></span> Pending: ${pending}</div>
        <div class="dept-stat-pill"><span class="dept-stat-dot" style="background:var(--cyan-400)"></span> In Progress: ${inProgress}</div>
        <div class="dept-stat-pill"><span class="dept-stat-dot" style="background:var(--accent-400)"></span> Resolved: ${resolved}</div>
    `;
}

function renderComplaintsList(container, complaints, showActions = false) {
    if (complaints.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📭</div>
                <div class="empty-state-title">No complaints found</div>
                <p>There are no complaints matching your criteria.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = complaints.map(c => `
        <div class="complaint-card" id="complaint-${c.id}">
            <div class="complaint-card-header">
                <div>
                    <div class="complaint-id">#${c.id} — ${escapeHTML(c.category)}</div>
                    <div class="complaint-category">${c.department_name || 'Unassigned'}</div>
                </div>
                ${getStatusBadge(c.status)}
            </div>
            <div class="complaint-description">${escapeHTML(c.description)}</div>
            <div class="complaint-meta">
                <span class="complaint-meta-item">👤 ${escapeHTML(c.user_name || 'Unknown')}</span>
                <span class="complaint-meta-item">📅 ${formatDate(c.created_at)}</span>
                ${c.address ? `<span class="complaint-meta-item">📍 ${escapeHTML(c.address).substring(0, 50)}...</span>` : ''}
            </div>
            ${c.photo ? `<div style="margin-top:var(--space-3)"><img src="${c.photo}" class="complaint-photo-thumb" alt="Photo evidence" onclick="window.open('${c.photo}','_blank')"></div>` : ''}
            ${showActions ? renderComplaintActions(c) : ''}
        </div>
    `).join('');
}

function renderComplaintActions(complaint) {
    if (complaint.status === 'Pending') {
        return `
            <div class="complaint-actions">
                <button class="btn btn-success btn-sm" onclick="updateStatus(${complaint.id}, 'Verified')">✅ Verify</button>
                <button class="btn btn-danger btn-sm" onclick="updateStatus(${complaint.id}, 'Rejected')">❌ Reject</button>
            </div>
        `;
    }
    if (complaint.status === 'Verified') {
        return `
            <div class="complaint-actions">
                <button class="btn btn-primary btn-sm" onclick="updateStatus(${complaint.id}, 'In Progress')">🔄 Mark In Progress</button>
                <button class="btn btn-danger btn-sm" onclick="updateStatus(${complaint.id}, 'Rejected')">❌ Reject</button>
            </div>
        `;
    }
    if (complaint.status === 'In Progress') {
        return `
            <div class="complaint-actions">
                <button class="btn btn-success btn-sm" onclick="updateStatus(${complaint.id}, 'Resolved')">✅ Mark Resolved</button>
            </div>
        `;
    }
    return '';
}

async function updateStatus(complaintId, status) {
    try {
        await api.updateComplaintStatus(complaintId, status);
        showToast(`Complaint #${complaintId} updated to "${status}"`, 'success');

        // Refresh current section
        if (currentSection === 'department') {
            loadDepartmentComplaints();
        } else if (currentSection === 'admin-overview') {
            loadAdminOverview();
        } else {
            loadMyComplaints();
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
}

/* ====================================
   SECTION 3: DEPARTMENT PANEL
   ==================================== */

async function loadDepartmentComplaints(status = '') {
    const container = document.getElementById('dept-complaints-list');
    if (!container) return;

    container.innerHTML = '<div class="empty-state"><div class="loader-spinner" style="margin:0 auto"></div><p style="margin-top:1rem;color:var(--text-muted)">Loading department complaints...</p></div>';

    try {
        let data;
        if (currentUser.admin >= 1) {
            // Admin sees all complaints
            data = await api.getComplaints(status);
        } else {
            data = await api.getDepartmentComplaints(currentUser.department, status);
        }

        const complaints = data.complaints || [];

        // Render stats
        updateDeptStats(complaints);

        // Render complaints with actions
        renderComplaintsList(container, complaints, true);
    } catch (error) {
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><p>${error.message}</p></div>`;
    }
}

function updateDeptStats(complaints) {
    const statsEl = document.getElementById('dept-stats');
    if (!statsEl) return;

    const pending = complaints.filter(c => c.status === 'Pending').length;
    const verified = complaints.filter(c => c.status === 'Verified').length;
    const inProgress = complaints.filter(c => c.status === 'In Progress').length;
    const resolved = complaints.filter(c => c.status === 'Resolved').length;

    statsEl.innerHTML = `
        <div class="dept-stat-pill"><span class="dept-stat-dot" style="background:var(--amber-400)"></span> Pending: ${pending}</div>
        <div class="dept-stat-pill"><span class="dept-stat-dot" style="background:var(--accent-400)"></span> Verified: ${verified}</div>
        <div class="dept-stat-pill"><span class="dept-stat-dot" style="background:var(--cyan-400)"></span> In Progress: ${inProgress}</div>
        <div class="dept-stat-pill"><span class="dept-stat-dot" style="background:var(--accent-500)"></span> Resolved: ${resolved}</div>
    `;
}

/* ====================================
   SECTION 4: ADMIN - USER MANAGEMENT
   ==================================== */

async function loadAdminUsers(filter = '') {
    const container = document.getElementById('admin-users-list');
    if (!container) return;

    container.innerHTML = '<div class="empty-state"><div class="loader-spinner" style="margin:0 auto"></div><p style="margin-top:1rem;color:var(--text-muted)">Loading users...</p></div>';

    try {
        const data = await api.getUsers(filter);
        renderUsersList(container, data.users);
    } catch (error) {
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><p>${error.message}</p></div>`;
    }
}

function renderUsersList(container, users) {
    if (users.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">👥</div><div class="empty-state-title">No users found</div></div>';
        return;
    }

    container.innerHTML = users.map(user => {
        const verifiedStatus = user.verified === 1 ? 'badge-verified' : user.verified === -1 ? 'badge-rejected' : 'badge-pending';
        const verifiedText = user.verified === 1 ? 'Verified' : user.verified === -1 ? 'Rejected' : 'Pending';

        return `
        <div class="user-card" id="user-${user.id}">
            <div class="user-card-avatar">${getInitials(user.name)}</div>
            <div class="user-card-info">
                <div class="user-card-name">${escapeHTML(user.name)}</div>
                <div class="user-card-email">${escapeHTML(user.email)}</div>
                <div style="margin-top:4px">
                    <span class="badge ${verifiedStatus}" style="font-size:10px">${verifiedText}</span>
                    ${user.admin > 0 ? '<span class="badge badge-progress" style="font-size:10px">Admin</span>' : ''}
                    ${user.department_name ? `<span class="badge badge-verified" style="font-size:10px">${user.department_name}</span>` : ''}
                </div>
            </div>
            <div class="user-card-actions">
                ${user.verified !== 1 ? `<button class="btn btn-success btn-sm" onclick="verifyUser(${user.id}, 1)">✅ Verify</button>` : ''}
                ${user.verified !== -1 ? `<button class="btn btn-danger btn-sm" onclick="verifyUser(${user.id}, -1)">❌ Reject</button>` : ''}
                <select class="form-select" onchange="assignDepartment(${user.id}, this.value)" title="Assign Department">
                    <option value="-1" ${user.department === -1 ? 'selected' : ''}>No Dept</option>
                    ${departments.map(d => `<option value="${d.id}" ${user.department === d.id ? 'selected' : ''}>${d.name}</option>`).join('')}
                </select>
            </div>
        </div>
        `;
    }).join('');
}

async function verifyUser(userId, verified) {
    try {
        await api.updateUser(userId, { verified });
        showToast(`User ${verified === 1 ? 'verified' : 'rejected'} successfully!`, 'success');
        loadAdminUsers();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function assignDepartment(userId, deptId) {
    try {
        await api.updateUser(userId, { department: parseInt(deptId) });
        showToast('Department assigned successfully!', 'success');
        loadAdminUsers();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

/* ====================================
   SECTION 5: ADMIN - OVERVIEW
   ==================================== */

async function loadAdminOverview() {
    try {
        const data = await api.getStats();
        renderAdminStats(data.stats);
        renderDeptBreakdown(data.stats.by_department);
        renderRecentComplaints(data.stats.recent);
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function renderAdminStats(stats) {
    const grid = document.getElementById('admin-stats-grid');
    if (!grid) return;

    grid.innerHTML = `
        <div class="stat-card">
            <div class="stat-header">
                <div class="stat-icon">📊</div>
            </div>
            <div class="stat-value">${stats.total_complaints}</div>
            <div class="stat-label">Total Complaints</div>
        </div>
        <div class="stat-card">
            <div class="stat-header">
                <div class="stat-icon">⏳</div>
            </div>
            <div class="stat-value">${stats.by_status['Pending'] || 0}</div>
            <div class="stat-label">Pending Review</div>
        </div>
        <div class="stat-card">
            <div class="stat-header">
                <div class="stat-icon">✅</div>
            </div>
            <div class="stat-value">${stats.resolution_rate}%</div>
            <div class="stat-label">Resolution Rate</div>
        </div>
        <div class="stat-card">
            <div class="stat-header">
                <div class="stat-icon">👥</div>
            </div>
            <div class="stat-value">${stats.total_users}</div>
            <div class="stat-label">Total Users</div>
        </div>
    `;
}

function renderDeptBreakdown(byDept) {
    const container = document.getElementById('dept-breakdown');
    if (!container || !byDept) return;

    const maxCount = Math.max(...byDept.map(d => d.count), 1);

    container.innerHTML = byDept.map(dept => `
        <div style="margin-bottom:var(--space-4)">
            <div style="display:flex;justify-content:space-between;margin-bottom:var(--space-1)">
                <span style="font-size:var(--text-sm);font-weight:500">${escapeHTML(dept.name)}</span>
                <span style="font-size:var(--text-sm);color:var(--text-muted)">${dept.count}</span>
            </div>
            <div style="height:6px;background:var(--bg-glass);border-radius:var(--radius-full);overflow:hidden">
                <div style="height:100%;width:${(dept.count / maxCount) * 100}%;background:linear-gradient(90deg,var(--primary-500),var(--accent-500));border-radius:var(--radius-full);transition:width 0.6s ease"></div>
            </div>
        </div>
    `).join('');
}

function renderRecentComplaints(recent) {
    const container = document.getElementById('recent-complaints');
    if (!container || !recent) return;

    if (recent.length === 0) {
        container.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:var(--space-4)">No recent complaints</p>';
        return;
    }

    container.innerHTML = `
        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Category</th>
                        <th>Status</th>
                        <th>By</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
                    ${recent.map(c => `
                        <tr>
                            <td><strong>#${c.ComplaintID}</strong></td>
                            <td>${escapeHTML(c.Category)}</td>
                            <td>${getStatusBadge(c.Status)}</td>
                            <td>${escapeHTML(c.UserName || 'Unknown')}</td>
                            <td>${formatDate(c.CreatedAt)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

/* ====================================
   FILTER HANDLERS
   ==================================== */

function filterMyComplaints(status, btn) {
    // Update button state
    document.querySelectorAll('#my-complaints-filters .filter-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    loadMyComplaints(status);
}

function filterDeptComplaints(status, btn) {
    document.querySelectorAll('#dept-filters .filter-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    loadDepartmentComplaints(status);
}

function filterAdminUsers(verified, btn) {
    document.querySelectorAll('#admin-user-filters .filter-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    loadAdminUsers(verified);
}

/* ====================================
   LOGOUT
   ==================================== */

async function handleLogout() {
    try {
        await api.logout();
        window.location.href = 'index.html';
    } catch (error) {
        // Force redirect anyway
        window.location.href = 'index.html';
    }
}
