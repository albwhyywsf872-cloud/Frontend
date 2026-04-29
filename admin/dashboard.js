/**
 * Admin Dashboard Logic
 * Fully integrated with the Blood Donation API
 */

// Global State
const state = {
    currentSection: 'dashboard',
    admin: null,
    bootstrapModal: null,
    bootstrapToast: null,
    currentSearch: '',
    currentRoleFilter: 'all'
};

// Initialize App
document.addEventListener('DOMContentLoaded', async () => {
    BloodLog.log('Dashboard Initializing...');

    // 1. Setup UI elements
    state.bootstrapModal = new bootstrap.Modal(document.getElementById('adminModal'));
    state.bootstrapToast = new bootstrap.Toast(document.getElementById('liveToast'));

    const user = BloodAuth.getUser();
    if (user) {
        state.admin = user;
        const nameEl = document.getElementById('adminName');
        if (nameEl) nameEl.textContent = user.fullName || user.email || 'Admin';
    }

    setupNavigation();
    setupLogout();
    setupMobileSidebar();
    
    // Initial Load
    BloodLog.log('Loading initial section:', state.currentSection);
    handleRouting();
});

function setupMobileSidebar() {
    const toggle = document.getElementById('sidebarToggle');
    const sidebar = document.querySelector('.sidebar');
    
    if (toggle && sidebar) {
        // Add overlay if missing
        let overlay = document.querySelector('.sidebar-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'sidebar-overlay';
            document.body.appendChild(overlay);
        }

        toggle.addEventListener('click', () => {
            sidebar.classList.toggle('show');
            overlay.classList.toggle('show');
        });

        overlay.addEventListener('click', () => {
            sidebar.classList.remove('show');
            overlay.classList.remove('show');
        });

        // Close on link click
        sidebar.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                sidebar.classList.remove('show');
                overlay.classList.remove('show');
            });
        });
    }
}

// Navigation Handling
function setupNavigation() {
    const navLinks = document.querySelectorAll('.sidebar-nav a');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.getAttribute('data-section');
            
            // Update Active State
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            
            // Update URL hash
            window.location.hash = section;
            
            // Update Title
            const title = link.textContent.trim();
            document.getElementById('section-title').textContent = title;
            
            state.currentSection = section;
            handleRouting();
        });
    });

    // Handle initial hash if present
    if (window.location.hash) {
        const hash = window.location.hash.substring(1);
        const link = document.querySelector(`.sidebar-nav a[data-section="${hash}"]`);
        if (link) link.click();
    }
}

function setupLogout() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            BloodAuth.logout();
        });
    }
}

// Router
async function handleRouting() {
    const container = document.getElementById('main-content');
    container.innerHTML = `<div class="text-center py-5"><div class="spinner-border text-theme"></div><p class="mt-3 text-muted">Fetching ${state.currentSection} data...</p></div>`;

    try {
        switch (state.currentSection) {
            case 'dashboard':
                await renderDashboard(container);
                break;
            case 'users':
                await renderUsers(container);
                break;
            case 'donations':
                await renderDonations(container);
                break;
            case 'requests':
                await renderRequests(container);
                break;
            case 'campaigns':
                await renderCampaigns(container);
                break;
            case 'blog':
                await renderBlog(container);
                break;
            case 'notifications':
                await renderNotifications(container);
                break;
            default:
                container.innerHTML = '<h3>Section not implemented yet.</h3>';
        }
    } catch (error) {
        BloodLog.error(`Error loading section "${state.currentSection}":`, error);
        container.innerHTML = `<div class="alert alert-danger mx-auto" style="max-width: 600px;">
            <h4 class="alert-heading"><i class="fa-solid fa-triangle-exclamation me-2"></i>Error Loading Section</h4>
            <p class="mb-1"><strong>Section:</strong> ${state.currentSection}</p>
            <p class="mb-1"><strong>Error:</strong> ${error.message}</p>
            <hr>
            <button class="btn btn-outline-danger" onclick="handleRouting()"><i class="fa-solid fa-rotate me-1"></i> Try Again</button>
        </div>`;
    }
}

// Toast Notification
function showToast(message, type = 'success') {
    const toastEl = document.getElementById('liveToast');
    toastEl.className = `toast border-0 shadow-lg bg-${type === 'success' ? 'success' : 'danger'} text-white`;
    toastEl.querySelector('.toast-body').textContent = message;
    state.bootstrapToast.show();
}

// --- Dashboard Section ---
async function renderDashboard(container) {
    const data = await BloodApi.api.adminDashboard();
    
    container.innerHTML = `
        <div class="row g-4 mb-4">
            <div class="col-md-3">
                <div class="stat-card">
                    <div class="icon bg-primary-soft text-primary"><i class="fa-solid fa-users"></i></div>
                    <div class="info">
                        <span class="label">Total Users</span>
                        <h3 class="value">${data.totalUsers || 0}</h3>
                    </div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="stat-card">
                    <div class="icon bg-success-soft text-success"><i class="fa-solid fa-heart"></i></div>
                    <div class="info">
                        <span class="label">Total Donations</span>
                        <h3 class="value">${data.totalDonations || 0}</h3>
                    </div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="stat-card">
                    <div class="icon bg-warning-soft text-warning"><i class="fa-solid fa-hand-holding-heart"></i></div>
                    <div class="info">
                        <span class="label">Pending Requests</span>
                        <h3 class="value">${data.pendingRequests || 0}</h3>
                    </div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="stat-card">
                    <div class="icon bg-danger-soft text-danger"><i class="fa-solid fa-bullhorn"></i></div>
                    <div class="info">
                        <span class="label">Active Campaigns</span>
                        <h3 class="value">${data.activeCampaigns || 0}</h3>
                    </div>
                </div>
            </div>
        </div>

        <div class="row g-4">
            <div class="col-lg-7">
                <div class="card border-0 shadow-sm h-100">
                    <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
                        <h5 class="mb-0 fw-bold">Recent Donations</h5>
                        <button onclick="handleRouting()" class="btn btn-sm btn-light"><i class="fa-solid fa-rotate"></i></button>
                    </div>
                    <div class="card-body p-0">
                        <div class="table-responsive">
                            <table class="table table-hover align-middle mb-0">
                                <thead class="bg-light">
                                    <tr>
                                        <th class="px-4">Donor</th>
                                        <th>Blood Type</th>
                                        <th>Date</th>
                                        <th class="text-end px-4">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${(data.recentDonations || []).slice(0, 6).map(d => `
                                        <tr>
                                            <td class="px-4 fw-medium text-dark small">${d.donorName || 'Anonymous'}</td>
                                            <td><span class="badge bg-theme-soft text-theme" style="background: rgba(234, 6, 43, 0.1); font-size: 0.7rem;">${BloodApi.bloodTypeLabels[d.bloodType] || '-'}</span></td>
                                            <td class="text-muted extra-small">${new Date(d.donationDate).toLocaleDateString()}</td>
                                            <td class="text-end px-4">
                                                ${d.status === 0 ? `
                                                    <button class="btn btn-sm btn-success p-1 px-2" onclick="approveDonation('${d.id}')" title="Approve"><i class="fa-solid fa-check small"></i></button>
                                                ` : '<i class="fa-solid fa-circle-check text-success opacity-50 small"></i>'}
                                            </td>
                                        </tr>
                                    `).join('') || '<tr><td colspan="4" class="text-center py-4 text-muted">No recent donations</td></tr>'}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-lg-5">
                <div class="card border-0 shadow-sm h-100">
                    <div class="card-header bg-white py-3">
                        <h5 class="mb-0 fw-bold">Blood Type Distribution</h5>
                    </div>
                    <div class="card-body d-flex flex-column justify-content-center py-5">
                        <div class="text-center text-muted">
                            <i class="fa-solid fa-chart-pie fa-2x mb-3 opacity-25"></i>
                            <p class="small mb-0">Detailed distribution data will appear here once more donations are processed.</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// --- Users Section ---
async function renderUsers(container) {
    const users = await BloodApi.api.adminUsers();
    
    container.innerHTML = `
        <div class="card border-0 shadow-sm">
            <div class="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
                <h5 class="mb-0 fw-bold">User Management</h5>
                <div class="d-flex gap-2 align-items-center">
                    <input type="text" class="form-control form-control-sm" placeholder="Search name/email..." onkeyup="searchUsers(this.value)">
                    <select class="form-select form-select-sm w-auto" onchange="filterUsers(this.value)">
                        <option value="all">All Roles</option>
                        <option value="0">Admins</option>
                        <option value="1">Donors</option>
                        <option value="2">Receivers</option>
                    </select>
                    <button onclick="handleRouting()" class="btn btn-sm btn-light"><i class="fa-solid fa-rotate"></i></button>
                </div>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-hover align-middle mb-0" id="usersTable">
                        <thead class="bg-light">
                            <tr>
                                <th class="px-4">User</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th class="text-end px-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${users.map(u => `
                                <tr data-role="${u.role}" data-search="${(u.fullName + ' ' + u.email).toLowerCase()}">
                                    <td class="px-4">
                                        <div class="d-flex align-items-center">
                                            <div class="avatar me-3" style="width: 32px; height: 32px;">
                                                <img src="${u.profilePicture || '../images/user_1.jpg'}" class="rounded-circle">
                                            </div>
                                            <div>
                                                <div class="fw-bold small text-dark">${u.fullName}</div>
                                                <div class="extra-small text-muted">${u.phoneNumber || 'No phone'}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td class="small">${u.email}</td>
                                    <td>
                                        <select class="form-select form-select-sm w-auto" onchange="changeUserRole('${u.id}', this.value)">
                                            <option value="0" ${u.role === 0 ? 'selected' : ''}>Admin</option>
                                            <option value="1" ${u.role === 1 ? 'selected' : ''}>Donor</option>
                                            <option value="2" ${u.role === 2 ? 'selected' : ''}>Receiver</option>
                                        </select>
                                    </td>
                                    <td>
                                        <span class="badge bg-${u.isDisabled ? 'secondary' : 'success'}" style="font-size: 0.7rem;">${u.isDisabled ? 'Disabled' : 'Active'}</span>
                                    </td>
                                    <td class="text-end px-4">
                                        ${u.isDisabled ? 
                                            `<button class="btn btn-sm btn-outline-success me-1 p-1 px-2" onclick="enableUser('${u.id}')" title="Enable"><i class="fa-solid fa-check small"></i></button>` :
                                            `<button class="btn btn-sm btn-outline-warning me-1 p-1 px-2" onclick="disableUser('${u.id}')" title="Disable"><i class="fa-solid fa-ban small"></i></button>`
                                        }
                                        <button class="btn btn-sm btn-outline-danger p-1 px-2" onclick="deleteUser('${u.id}')" title="Delete"><i class="fa-solid fa-trash small"></i></button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

function searchUsers(query) {
    state.currentSearch = query.toLowerCase();
    applyUserFilters();
}

function filterUsers(role) {
    state.currentRoleFilter = role;
    applyUserFilters();
}

function applyUserFilters() {
    const rows = document.querySelectorAll('#usersTable tbody tr');
    const q = state.currentSearch || '';
    const role = state.currentRoleFilter || 'all';
    
    rows.forEach(row => {
        const matchesSearch = row.dataset.search.includes(q);
        const matchesRole = role === 'all' || row.dataset.role === role;
        row.style.display = (matchesSearch && matchesRole) ? '' : 'none';
    });
}

// --- Actions for Users ---
async function changeUserRole(userId, newRole) {
    try {
        await BloodApi.api.adminChangeRole({ userId, role: parseInt(newRole) });
        showToast('User role updated successfully');
    } catch (error) {
        showToast(error.message, 'danger');
    }
}

async function disableUser(id) {
    if (!confirm('Are you sure you want to disable this user?')) return;
    try {
        await BloodApi.api.adminDisableUser(id);
        showToast('User disabled');
        handleRouting();
    } catch (error) {
        showToast(error.message, 'danger');
    }
}

async function enableUser(id) {
    try {
        await BloodApi.api.adminEnableUser(id);
        showToast('User enabled');
        handleRouting();
    } catch (error) {
        showToast(error.message, 'danger');
    }
}

async function deleteUser(id) {
    if (!confirm('CRITICAL: Delete this user permanently?')) return;
    try {
        await BloodApi.api.adminDeleteUser(id);
        showToast('User deleted');
        handleRouting();
    } catch (error) {
        showToast(error.message, 'danger');
    }
}

// --- Donations Section ---
async function renderDonations(container) {
    const donations = await BloodApi.api.adminDonations();
    
    container.innerHTML = `
        <div class="card border-0 shadow-sm">
            <div class="card-header bg-white py-3">
                <h5 class="mb-0 fw-bold">Donation Records</h5>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-hover align-middle mb-0">
                        <thead class="bg-light">
                            <tr>
                                <th class="px-4">Donor</th>
                                <th>Blood Type</th>
                                <th>Date</th>
                                <th>Status</th>
                                <th class="text-end px-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${donations.map(d => `
                                <tr>
                                    <td class="px-4 fw-bold text-dark">${d.donorName || 'Anonymous'}</td>
                                    <td><span class="badge bg-light text-dark">${BloodApi.bloodTypeLabels[d.bloodType] || '-'}</span></td>
                                    <td class="small text-muted">${new Date(d.donationDate).toLocaleString()}</td>
                                    <td>
                                        <span class="badge bg-${d.status === 1 ? 'success' : d.status === 2 ? 'danger' : 'warning'}">
                                            ${['Pending', 'Approved', 'Rejected'][d.status]}
                                        </span>
                                    </td>
                                    <td class="text-end px-4">
                                        ${d.status === 0 ? `
                                            <button class="btn btn-sm btn-success me-1" onclick="approveDonation('${d.id}')">Approve</button>
                                            <button class="btn btn-sm btn-outline-danger" onclick="rejectDonation('${d.id}')">Reject</button>
                                        ` : '<span class="text-muted small">Processed</span>'}
                                    </td>
                                </tr>
                            `).join('') || '<tr><td colspan="5" class="text-center py-4">No donations found</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

async function approveDonation(id) {
    try {
        await BloodApi.api.adminApproveDonation(id);
        showToast('Donation approved');
        handleRouting();
    } catch (error) {
        showToast(error.message, 'danger');
    }
}

async function rejectDonation(id) {
    try {
        await BloodApi.api.adminRejectDonation(id);
        showToast('Donation rejected');
        handleRouting();
    } catch (error) {
        showToast(error.message, 'danger');
    }
}

// --- Blood Requests Section ---
async function renderRequests(container) {
    const requests = await BloodApi.api.adminBloodRequests();
    
    container.innerHTML = `
        <div class="card border-0 shadow-sm">
            <div class="card-header bg-white py-3">
                <h5 class="mb-0 fw-bold">Blood Requests</h5>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-hover align-middle mb-0">
                        <thead class="bg-light">
                            <tr>
                                <th class="px-4">Patient/Hospital</th>
                                <th>Blood Type</th>
                                <th>Quantity</th>
                                <th>Location</th>
                                <th>Urgency</th>
                                <th>Status</th>
                                <th class="text-end px-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${requests.map(r => `
                                <tr>
                                    <td class="px-4">
                                        <div class="fw-bold text-dark small">${r.hospitalName}</div>
                                        <div class="extra-small text-muted">${r.requesterName || 'Unknown'}</div>
                                    </td>
                                    <td><span class="badge bg-theme-soft text-theme">${BloodApi.bloodTypeLabels[r.bloodType] || '-'}</span></td>
                                    <td>${r.quantity} Units</td>
                                    <td class="small">${r.city}</td>
                                    <td><span class="badge ${r.isUrgent ? 'bg-danger' : 'bg-info'}">${r.isUrgent ? 'Urgent' : 'Normal'}</span></td>
                                    <td>
                                        <select class="form-select form-select-sm w-auto" onchange="updateRequestStatus('${r.id}', this.value)">
                                            <option value="0" ${r.status === 0 ? 'selected' : ''}>Pending</option>
                                            <option value="1" ${r.status === 1 ? 'selected' : ''}>Approved</option>
                                            <option value="2" ${r.status === 2 ? 'selected' : ''}>Rejected</option>
                                            <option value="3" ${r.status === 3 ? 'selected' : ''}>Completed</option>
                                        </select>
                                    </td>
                                    <td class="text-end px-4">
                                        <button class="btn btn-sm btn-outline-danger" onclick="deleteRequest('${r.id}')"><i class="fa-solid fa-trash"></i></button>
                                    </td>
                                </tr>
                            `).join('') || '<tr><td colspan="7" class="text-center py-4">No blood requests</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

async function updateRequestStatus(id, status) {
    try {
        await BloodApi.api.adminUpdateBloodRequestStatus(id, parseInt(status));
        showToast('Request status updated');
    } catch (error) {
        showToast(error.message, 'danger');
    }
}

async function deleteRequest(id) {
    if (!confirm('Delete this request?')) return;
    try {
        await BloodApi.api.adminDeleteBloodRequest(id);
        showToast('Request deleted');
        handleRouting();
    } catch (error) {
        showToast(error.message, 'danger');
    }
}

// --- Campaigns Section ---
async function renderCampaigns(container) {
    const campaigns = await BloodApi.api.adminCampaigns().catch(() => BloodApi.api.campaigns()); 
    
    container.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-4">
            <h5 class="mb-0 fw-bold">Active Campaigns</h5>
            <button class="btn btn-theme text-white fw-bold px-4 shadow-sm" onclick="openCampaignModal()">
                <i class="fa-solid fa-plus me-2"></i> Create Campaign
            </button>
        </div>
        <div class="row g-4">
            ${campaigns.map(c => `
                <div class="col-md-6 col-lg-4">
                    <div class="card border-0 shadow-sm h-100">
                        <img src="${c.imageUrl || '../images/event_1.jpg'}" class="card-img-top" alt="${c.title}" style="height: 180px; object-fit: cover;">
                        <div class="card-body">
                            <h6 class="fw-bold text-dark">${c.title}</h6>
                            <p class="small text-muted mb-2 text-truncate-2">${c.description}</p>
                            <div class="d-flex justify-content-between small text-muted mb-3">
                                <span><i class="fa-solid fa-location-dot text-theme me-1"></i> ${c.location}</span>
                            </div>
                            <div class="d-flex gap-2">
                                <button class="btn btn-sm btn-outline-primary flex-grow-1" onclick="openCampaignModal('${c.id}', ${JSON.stringify(c).replace(/"/g, '&quot;')})">Edit</button>
                                <button class="btn btn-sm btn-outline-${c.isActive ? 'warning' : 'success'} flex-grow-1" onclick="toggleCampaign('${c.id}')">${c.isActive ? 'Deactivate' : 'Activate'}</button>
                                <button class="btn btn-sm btn-outline-danger" onclick="deleteCampaign('${c.id}')"><i class="fa-solid fa-trash"></i></button>
                            </div>
                        </div>
                    </div>
                </div>
            `).join('') || '<div class="col-12 text-center py-5">No campaigns found</div>'}
        </div>
    `;
}

async function toggleCampaign(id) {
    try {
        await BloodApi.api.adminToggleCampaign(id);
        showToast('Campaign status toggled');
        handleRouting();
    } catch (error) {
        showToast(error.message, 'danger');
    }
}

async function deleteCampaign(id) {
    if (!confirm('Delete this campaign?')) return;
    try {
        await BloodApi.api.adminDeleteCampaign(id);
        showToast('Campaign deleted');
        handleRouting();
    } catch (error) {
        showToast(error.message, 'danger');
    }
}

function openCampaignModal(id = null, data = null) {
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    const saveBtn = document.getElementById('modalSaveBtn');
    
    modalTitle.textContent = id ? 'Edit Campaign' : 'Create New Campaign';
    modalBody.innerHTML = `
        <form id="campaignForm">
            <div class="mb-3">
                <label class="form-label small fw-bold">Title</label>
                <input type="text" name="title" class="form-control" value="${data?.title || ''}" required>
            </div>
            <div class="mb-3">
                <label class="form-label small fw-bold">Description</label>
                <textarea name="description" class="form-control" rows="3" required>${data?.description || ''}</textarea>
            </div>
            <div class="row">
                <div class="col-md-6 mb-3">
                    <label class="form-label small fw-bold">Location</label>
                    <input type="text" name="location" class="form-control" value="${data?.location || ''}" required>
                </div>
                <div class="col-md-6 mb-3">
                    <label class="form-label small fw-bold">Image URL</label>
                    <input type="url" name="imageUrl" class="form-control" value="${data?.imageUrl || ''}" placeholder="https://...">
                </div>
            </div>
            <div class="row">
                <div class="col-md-6 mb-3">
                    <label class="form-label small fw-bold">Start Date</label>
                    <input type="datetime-local" name="startDate" class="form-control" value="${data?.startDate ? data.startDate.slice(0,16) : ''}" required>
                </div>
                <div class="col-md-6 mb-3">
                    <label class="form-label small fw-bold">End Date</label>
                    <input type="datetime-local" name="endDate" class="form-control" value="${data?.endDate ? data.endDate.slice(0,16) : ''}" required>
                </div>
            </div>
        </form>
    `;
    
    saveBtn.onclick = async () => {
        const form = document.getElementById('campaignForm');
        if (!form.reportValidity()) return;
        
        const payload = {
            title: form.title.value,
            description: form.description.value,
            location: form.location.value,
            imageUrl: form.imageUrl.value,
            startDate: new Date(form.startDate.value).toISOString(),
            endDate: new Date(form.endDate.value).toISOString()
        };
        
        try {
            if (id) await BloodApi.api.adminUpdateCampaign(id, payload);
            else await BloodApi.api.adminCreateCampaign(payload);
            showToast(id ? 'Campaign updated' : 'Campaign created');
            state.bootstrapModal.hide();
            handleRouting();
        } catch (error) {
            showToast(error.message, 'danger');
        }
    };
    
    state.bootstrapModal.show();
}

// --- Blog Section ---
async function renderBlog(container) {
    const posts = await BloodApi.api.adminBlog().catch(() => BloodApi.api.blog());
    
    container.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-4">
            <h5 class="mb-0 fw-bold">Blog Posts</h5>
            <button class="btn btn-theme text-white fw-bold px-4 shadow-sm" onclick="openBlogModal()">
                <i class="fa-solid fa-plus me-2"></i> New Post
            </button>
        </div>
        <div class="card border-0 shadow-sm">
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-hover align-middle mb-0">
                        <thead class="bg-light">
                            <tr>
                                <th class="px-4">Post Title</th>
                                <th>Comments</th>
                                <th>Published Date</th>
                                <th class="text-end px-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${posts.map(p => `
                                <tr>
                                    <td class="px-4">
                                        <div class="d-flex align-items-center">
                                            <img src="${p.imageUrl || '../images/blog_1.jpg'}" class="rounded me-3" width="50" height="40" style="object-fit: cover;">
                                            <span class="fw-bold text-dark small">${p.title}</span>
                                        </div>
                                    </td>
                                    <td><button class="btn btn-sm btn-light" onclick="manageComments('${p.id}')"><i class="fa-solid fa-comments me-1"></i> ${p.comments?.length || 0}</button></td>
                                    <td class="small text-muted">${new Date(p.createdAt).toLocaleDateString()}</td>
                                    <td class="text-end px-4">
                                        <button class="btn btn-sm btn-outline-primary me-1" onclick="openBlogModal('${p.id}', ${JSON.stringify(p).replace(/"/g, '&quot;')})" title="Edit"><i class="fa-solid fa-pen"></i></button>
                                        <button class="btn btn-sm btn-outline-danger" onclick="deleteBlog('${p.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
                                    </td>
                                </tr>
                            `).join('') || '<tr><td colspan="4" class="text-center py-4">No posts found</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

async function manageComments(postId) {
    try {
        const post = await BloodApi.api.blogPost(postId);
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const saveBtn = document.getElementById('modalSaveBtn');
        
        modalTitle.textContent = `Comments for: ${post.title}`;
        saveBtn.style.display = 'none'; // No save button for comments list
        
        modalBody.innerHTML = `
            <div class="list-group list-group-flush">
                ${(post.comments || []).map(c => `
                    <div class="list-group-item d-flex justify-content-between align-items-start py-3">
                        <div class="me-auto">
                            <div class="fw-bold small">${c.userName} <span class="text-muted fw-normal ms-2 extra-small">${new Date(c.createdAt).toLocaleString()}</span></div>
                            <div class="small text-muted">${c.content}</div>
                        </div>
                        <button class="btn btn-sm btn-outline-danger border-0" onclick="deleteComment('${c.id}', '${postId}')" title="Delete Comment">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                `).join('') || '<div class="text-center py-4 text-muted">No comments yet</div>'}
            </div>
        `;
        
        state.bootstrapModal.show();
        
        // Restore save button when modal closes
        document.getElementById('adminModal').addEventListener('hidden.bs.modal', () => {
            saveBtn.style.display = 'inline-block';
        }, { once: true });
        
    } catch (error) {
        showToast(error.message, 'danger');
    }
}

async function deleteComment(commentId, postId) {
    if (!confirm('Delete this comment?')) return;
    try {
        await BloodApi.api.adminDeleteComment(commentId);
        showToast('Comment deleted');
        manageComments(postId); // Refresh comment list
        // We don't call handleRouting here to avoid closing the modal, but the counts won't update in the main table until refresh
    } catch (error) {
        showToast(error.message, 'danger');
    }
}

function openBlogModal(id = null, data = null) {
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    const saveBtn = document.getElementById('modalSaveBtn');
    
    modalTitle.textContent = id ? 'Edit Post' : 'Create Blog Post';
    modalBody.innerHTML = `
        <form id="blogForm">
            <div class="mb-3">
                <label class="form-label small fw-bold">Title</label>
                <input type="text" name="title" class="form-control" value="${data?.title || ''}" required>
            </div>
            <div class="mb-3">
                <label class="form-label small fw-bold">Image URL</label>
                <input type="url" name="imageUrl" class="form-control" value="${data?.imageUrl || ''}" placeholder="https://...">
            </div>
            <div class="mb-3">
                <label class="form-label small fw-bold">Content</label>
                <textarea name="content" class="form-control" rows="8" required>${data?.content || ''}</textarea>
            </div>
        </form>
    `;
    
    saveBtn.onclick = async () => {
        const form = document.getElementById('blogForm');
        if (!form.reportValidity()) return;
        
        const payload = {
            title: form.title.value,
            content: form.content.value,
            imageUrl: form.imageUrl.value
        };
        
        try {
            if (id) await BloodApi.api.adminUpdateBlog(id, payload);
            else await BloodApi.api.adminCreateBlog(payload);
            showToast(id ? 'Post updated' : 'Post created');
            state.bootstrapModal.hide();
            handleRouting();
        } catch (error) {
            showToast(error.message, 'danger');
        }
    };
    
    state.bootstrapModal.show();
}

// --- Notifications Section ---
async function renderNotifications(container) {
    container.innerHTML = `
        <div class="row g-4">
            <div class="col-md-6">
                <div class="card border-0 shadow-sm h-100">
                    <div class="card-header bg-white py-3">
                        <h5 class="mb-0 fw-bold">Global Notification</h5>
                        <p class="text-muted extra-small mb-0">Sends to all registered users</p>
                    </div>
                    <div class="card-body">
                        <form id="globalNotifyForm">
                            <div class="mb-3">
                                <label class="form-label small fw-bold">Title</label>
                                <input type="text" name="title" class="form-control" required>
                            </div>
                            <div class="mb-3">
                                <label class="form-label small fw-bold">Message</label>
                                <textarea name="message" class="form-control" rows="4" required></textarea>
                            </div>
                            <button type="submit" class="btn btn-theme text-white w-100 fw-bold">Send to Everyone</button>
                        </form>
                    </div>
                </div>
            </div>
            <div class="col-md-6">
                <div class="card border-0 shadow-sm h-100">
                    <div class="card-header bg-white py-3">
                        <h5 class="mb-0 fw-bold">Targeted Notifications</h5>
                    </div>
                    <div class="card-body">
                        <ul class="nav nav-pills mb-3" id="notifyTabs" role="tablist">
                            <li class="nav-item" role="presentation">
                                <button class="nav-link active small fw-bold" data-bs-toggle="pill" data-bs-target="#tab-user" type="button">Single User</button>
                            </li>
                            <li class="nav-item" role="presentation">
                                <button class="nav-link small fw-bold" data-bs-toggle="pill" data-bs-target="#tab-blood" type="button">By Blood Type</button>
                            </li>
                        </ul>
                        <div class="tab-content">
                            <div class="tab-pane fade show active" id="tab-user">
                                <form id="userNotifyForm">
                                    <div class="mb-3">
                                        <label class="form-label small fw-bold">User Email</label>
                                        <input type="email" name="email" class="form-control" required>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label small fw-bold">Message</label>
                                        <textarea name="message" class="form-control" rows="3" required></textarea>
                                    </div>
                                    <button type="submit" class="btn btn-outline-theme w-100 fw-bold">Send to User</button>
                                </form>
                            </div>
                            <div class="tab-pane fade" id="tab-blood">
                                <form id="bloodNotifyForm">
                                    <div class="mb-3">
                                        <label class="form-label small fw-bold">Select Blood Type</label>
                                        <select name="bloodType" class="form-select" required>
                                            <option value="">Choose...</option>
                                            ${Object.keys(BloodApi.bloodTypes).map(t => `<option value="${BloodApi.bloodTypes[t]}">${t}</option>`).join('')}
                                        </select>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label small fw-bold">Message</label>
                                        <textarea name="message" class="form-control" rows="3" required></textarea>
                                    </div>
                                    <button type="submit" class="btn btn-outline-theme w-100 fw-bold">Send to Group</button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Form Event Listeners
    setTimeout(() => {
        document.getElementById('globalNotifyForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                await BloodApi.api.adminNotifyGlobal({ title: e.target.title.value, message: e.target.message.value });
                showToast('Global notification sent');
                e.target.reset();
            } catch (error) { showToast(error.message, 'danger'); }
        });

        document.getElementById('userNotifyForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                await BloodApi.api.adminNotifyUser({ userEmail: e.target.email.value, message: e.target.message.value });
                showToast('Notification sent to user');
                e.target.reset();
            } catch (error) { showToast(error.message, 'danger'); }
        });

        document.getElementById('bloodNotifyForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                await BloodApi.api.adminNotifyBloodType({ bloodType: parseInt(e.target.bloodType.value), message: e.target.message.value });
                showToast('Notification sent to blood group');
                e.target.reset();
            } catch (error) { showToast(error.message, 'danger'); }
        });
    }, 100);
}

function openGlobalNotification() {
    document.querySelector('[data-section="notifications"]').click();
}

// --- Missing: deleteBlog ---
async function deleteBlog(id) {
    if (!confirm('Delete this blog post permanently?')) return;
    try {
        console.log('[Dashboard] Deleting blog post:', id);
        await BloodApi.api.adminDeleteBlog(id);
        showToast('Blog post deleted');
        handleRouting();
    } catch (error) {
        console.error('[Dashboard] deleteBlog error:', error);
        showToast(error.message, 'danger');
    }
}

// Global functions for inline onclicks
window.approveDonation = approveDonation;
window.rejectDonation = rejectDonation;
window.changeUserRole = changeUserRole;
window.disableUser = disableUser;
window.enableUser = enableUser;
window.deleteUser = deleteUser;
window.updateRequestStatus = updateRequestStatus;
window.deleteRequest = deleteRequest;
window.openCampaignModal = openCampaignModal;
window.toggleCampaign = toggleCampaign;
window.deleteCampaign = deleteCampaign;
window.openBlogModal = openBlogModal;
window.deleteBlog = deleteBlog;
window.manageComments = manageComments;
window.deleteComment = deleteComment;
window.openGlobalNotification = openGlobalNotification;
window.handleRouting = handleRouting;
window.searchUsers = searchUsers;
window.filterUsers = filterUsers;
window.applyUserFilters = applyUserFilters;
