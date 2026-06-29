/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Profile Page
   Complete rewrite — robust and defensive
═══════════════════════════════════════════════════════════ */

let profileUser = null;
let myListings  = [];

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.includes('profile.html')) return;
  API.requireAuth();
  loadProfile();
});

/* ── Helper: safe escape ─────────────────────────────────── */
const safeEsc = (s) => {
  if (s === null || s === undefined) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
};

const safeFmt = (dateStr) => {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'long', year: 'numeric',
    });
  } catch { return '—'; }
};

/* ── Load data ───────────────────────────────────────────── */
const loadProfile = async () => {
  const layout = document.getElementById('profileLayout');
  if (!layout) {
    console.error('[Profile] #profileLayout element not found in HTML');
    return;
  }

  // Show loading
  layout.innerHTML = `
    <div style="grid-column:1/-1;text-align:center;padding:4rem 1rem;">
      <div class="spinner-border" style="color:var(--accent-500);"></div>
      <p style="margin-top:1rem;color:var(--gray-400);font-size:var(--text-sm);">
        Loading your profile…
      </p>
    </div>
  `;

  try {
    // Step 1: Load profile
    const profileRes = await API.get('/users/profile');
    profileUser = profileRes && profileRes.data && profileRes.data.user
      ? profileRes.data.user
      : null;

    if (!profileUser) {
      showProfileError('Could not load profile data. Please refresh.');
      return;
    }

    // Step 2: Load listings (don't let this block profile)
    try {
      const listingsRes = await API.get('/products/my');
      myListings = (listingsRes && listingsRes.data && listingsRes.data.products)
        ? listingsRes.data.products
        : [];
    } catch (e) {
      console.warn('[Profile] Could not load listings:', e.message);
      myListings = [];
    }

    // Step 3: Render
    buildProfileHTML(layout);

  } catch (err) {
    console.error('[Profile] Load error:', err);
    showProfileError(err.message || 'Failed to load profile. Please refresh the page.');
  }
};

const showProfileError = (msg) => {
  const layout = document.getElementById('profileLayout');
  if (!layout) return;
  layout.innerHTML = `
    <div style="grid-column:1/-1;">
      <div class="empty-state">
        <i class="bi bi-exclamation-circle empty-state-icon"></i>
        <h5>Could not load profile</h5>
        <p>${msg}</p>
        <button class="btn btn-primary btn-sm" onclick="window.location.reload()">
          <i class="bi bi-arrow-clockwise me-1"></i>Refresh Page
        </button>
      </div>
    </div>
  `;
};

/* ── Build full profile HTML ─────────────────────────────── */
const buildProfileHTML = (layout) => {
  try {
    const u       = profileUser;
    const initial = u.name ? u.name.charAt(0).toUpperCase() : 'U';

    const avatarHTML = u.avatar_url
      ? `<img src="${safeEsc(u.avatar_url)}" alt="${safeEsc(u.name)}"
               class="profile-avatar"
               onerror="this.style.display='none';this.nextElementSibling.style.display='flex';"/>`
      : '';
    const avatarFallback = `
      <div class="profile-avatar-initials" style="${u.avatar_url ? 'display:none;' : ''}">
        ${initial}
      </div>`;

    const ratingLine = u.avg_rating
      ? `<div style="font-size:var(--text-xs);color:var(--gray-500);margin-bottom:.5rem;">
           ⭐ ${Number(u.avg_rating).toFixed(1)} · ${u.review_count || 0} review(s)
         </div>`
      : '';

    const listingsHTML = buildListingsHTML();

    layout.innerHTML = `
      <!-- ── SIDEBAR ── -->
      <div class="profile-sidebar">
        <div class="profile-cover"></div>
        <div class="profile-avatar-wrap">
          ${avatarHTML}${avatarFallback}
        </div>
        <div class="profile-sidebar-body">
          <div class="profile-name">${safeEsc(u.name)}</div>
          <div class="profile-college">${safeEsc(u.college || '')}</div>
          ${ratingLine}
          <div class="profile-stats">
            <div class="profile-stat">
              <div class="profile-stat-num">${myListings.length}</div>
              <div class="profile-stat-label">Listings</div>
            </div>
            <div class="profile-stat">
              <div class="profile-stat-num">${u.completed_trades || 0}</div>
              <div class="profile-stat-label">Trades</div>
            </div>
            <div class="profile-stat">
              <div class="profile-stat-num">${u.wishlist_count || 0}</div>
              <div class="profile-stat-label">Saved</div>
            </div>
            <div class="profile-stat">
              <div class="profile-stat-num">${u.review_count || 0}</div>
              <div class="profile-stat-label">Reviews</div>
            </div>
          </div>
          <div class="profile-nav">
            <div class="profile-nav-link active" onclick="pTab('overview')">
              <i class="bi bi-person"></i> Overview
            </div>
            <div class="profile-nav-link" onclick="pTab('listings')">
              <i class="bi bi-tags"></i> My Listings
            </div>
            <div class="profile-nav-link" onclick="pTab('edit')">
              <i class="bi bi-pencil"></i> Edit Profile
            </div>
            <div class="profile-nav-link" onclick="pTab('security')">
              <i class="bi bi-shield-lock"></i> Security
            </div>
            <div class="profile-nav-link" onclick="pTab('danger')">
              <i class="bi bi-exclamation-triangle"></i> Danger Zone
            </div>
          </div>
        </div>
      </div>

      <!-- ── MAIN CARD ── -->
      <div class="profile-main-card">

        <!-- OVERVIEW -->
        <div id="ptab-overview" class="profile-tab-panel active">
          <div class="profile-section-header">
            <h5><i class="bi bi-person me-2"></i>Profile Overview</h5>
            <button class="btn btn-accent btn-sm" onclick="pTab('edit')">
              <i class="bi bi-pencil me-1"></i>Edit
            </button>
          </div>
          <div class="profile-section-body">
            <div class="row g-3">
              ${infoBox('Full Name',    safeEsc(u.name    || '—'))}
              ${infoBox('Email',        safeEsc(u.email   || '—'))}
              ${infoBox('College',      safeEsc(u.college || 'Not set'))}
              ${infoBox('Student ID',   safeEsc(u.student_id || 'Not set'))}
              ${infoBox('Phone',        safeEsc(u.phone   || 'Not set'))}
              ${infoBox('Member Since', safeFmt(u.created_at))}
              ${u.bio ? `
                <div class="col-12">
                  <div style="background:var(--gray-50);padding:1rem;border-radius:var(--radius-md);
                              border:1px solid var(--gray-200);">
                    <div style="font-size:var(--text-xs);color:var(--gray-400);margin-bottom:.3rem;
                                text-transform:uppercase;letter-spacing:.5px;">Bio</div>
                    <div style="font-size:var(--text-sm);color:var(--gray-700);line-height:1.7;">
                      ${safeEsc(u.bio)}
                    </div>
                  </div>
                </div>` : ''}
            </div>
          </div>
        </div>

        <!-- LISTINGS -->
        <div id="ptab-listings" class="profile-tab-panel">
          <div class="profile-section-header">
            <h5><i class="bi bi-tags me-2"></i>My Listings (${myListings.length})</h5>
            <a href="/pages/sell.html" class="btn btn-accent btn-sm">
              <i class="bi bi-plus-lg me-1"></i>New Listing
            </a>
          </div>
          <div>${listingsHTML}</div>
        </div>

        <!-- EDIT PROFILE -->
        <div id="ptab-edit" class="profile-tab-panel">
          <div class="profile-section-header">
            <h5><i class="bi bi-pencil me-2"></i>Edit Profile</h5>
          </div>
          <div class="profile-section-body">
            <div class="avatar-upload-area">
              ${u.avatar_url
                ? `<img src="${safeEsc(u.avatar_url)}" alt="Avatar" class="avatar-upload-preview"/>`
                : `<div class="avatar-upload-preview"
                        style="display:flex;align-items:center;justify-content:center;
                               background:linear-gradient(135deg,var(--accent-500),var(--accent-600));
                               font-weight:800;font-size:1.5rem;color:var(--primary-900);">
                     ${initial}
                   </div>`
              }
              <div class="avatar-upload-actions">
                <div style="font-weight:600;font-size:var(--text-sm);margin-bottom:.5rem;">
                  Profile Photo
                </div>
                <input type="file" id="avatarFileInput"
                       accept="image/jpeg,image/png,image/webp"
                       style="display:none;"
                       onchange="pUploadAvatar(this)"/>
                <div style="display:flex;gap:.5rem;flex-wrap:wrap;">
                  <button class="btn btn-outline-primary btn-sm"
                          onclick="document.getElementById('avatarFileInput').click()">
                    <i class="bi bi-upload me-1"></i>Upload Photo
                  </button>
                  ${u.avatar_url
                    ? `<button class="btn btn-outline-danger btn-sm" onclick="pRemoveAvatar()">
                         <i class="bi bi-trash me-1"></i>Remove
                       </button>`
                    : ''}
                </div>
                <p style="font-size:var(--text-xs);color:var(--gray-400);
                          margin-top:.35rem;margin-bottom:0;">
                  JPG, PNG or WebP · Max 5 MB
                </p>
              </div>
            </div>

            <div id="editAlert" class="profile-form-alert"></div>

            <div class="row g-3">
              <div class="col-sm-6">
                <label class="form-label">Full Name *</label>
                <input type="text" class="form-control" id="pEditName"
                       value="${safeEsc(u.name)}" maxlength="100"/>
              </div>
              <div class="col-sm-6">
                <label class="form-label">Phone</label>
                <input type="tel" class="form-control" id="pEditPhone"
                       value="${safeEsc(u.phone || '')}"
                       placeholder="10-digit number" maxlength="15"/>
              </div>
              <div class="col-12">
                <label class="form-label">College / University *</label>
                <input type="text" class="form-control" id="pEditCollege"
                       value="${safeEsc(u.college || '')}" maxlength="200"/>
              </div>
              <div class="col-12">
                <label class="form-label">Bio <span style="color:var(--gray-400);font-weight:400;">(optional)</span></label>
                <textarea class="form-control" id="pEditBio"
                          rows="3" maxlength="500"
                          placeholder="Tell other students about yourself…">${safeEsc(u.bio || '')}</textarea>
              </div>
              <div class="col-12">
                <button class="btn btn-primary" id="pSaveBtn" onclick="pSaveProfile()">
                  <span id="pSaveTxt"><i class="bi bi-check-lg me-1"></i>Save Changes</span>
                  <span id="pSaveSpn" class="spinner-border spinner-border-sm ms-1 d-none"></span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- SECURITY -->
        <div id="ptab-security" class="profile-tab-panel">
          <div class="profile-section-header">
            <h5><i class="bi bi-shield-lock me-2"></i>Change Password</h5>
          </div>
          <div class="profile-section-body">
            <div id="secAlert" class="profile-form-alert"></div>
            <div class="row g-3">
              <div class="col-12">
                <label class="form-label">Current Password *</label>
                <input type="password" class="form-control" id="pCurPwd"
                       placeholder="Enter your current password"/>
              </div>
              <div class="col-sm-6">
                <label class="form-label">New Password *</label>
                <input type="password" class="form-control" id="pNewPwd"
                       placeholder="Minimum 8 characters"/>
              </div>
              <div class="col-sm-6">
                <label class="form-label">Confirm New Password *</label>
                <input type="password" class="form-control" id="pConPwd"
                       placeholder="Repeat new password"/>
              </div>
              <div class="col-12">
                <button class="btn btn-primary" id="pPwdBtn" onclick="pChangePassword()">
                  <span id="pPwdTxt"><i class="bi bi-lock me-1"></i>Update Password</span>
                  <span id="pPwdSpn" class="spinner-border spinner-border-sm ms-1 d-none"></span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- DANGER ZONE -->
        <div id="ptab-danger" class="profile-tab-panel">
          <div class="profile-section-header">
            <h5 style="color:var(--color-error);">
              <i class="bi bi-exclamation-triangle me-2"></i>Danger Zone
            </h5>
          </div>
          <div class="profile-section-body">
            <div style="background:var(--color-error-light);border:1px solid var(--color-error);
                        border-radius:var(--radius-lg);padding:1.5rem;">
              <h6 style="color:var(--color-error-dark);margin-bottom:.5rem;">Delete Account</h6>
              <p style="font-size:var(--text-sm);color:var(--gray-600);margin-bottom:1rem;line-height:1.7;">
                Permanently deletes your account, all listings, messages and reservations.
                This cannot be undone.
              </p>
              <button class="btn btn-danger btn-sm" onclick="pDeleteAccount()">
                <i class="bi bi-trash me-1"></i>Delete My Account
              </button>
            </div>
          </div>
        </div>

      </div><!-- /profile-main-card -->
    `;

  } catch (renderError) {
    console.error('[Profile] Render error:', renderError);
    showProfileError('Error rendering profile: ' + renderError.message);
  }
};

/* ── Info box helper ─────────────────────────────────────── */
const infoBox = (label, value) => `
  <div class="col-sm-6">
    <div style="background:var(--gray-50);padding:1rem;border-radius:var(--radius-md);
                border:1px solid var(--gray-200);">
      <div style="font-size:var(--text-xs);color:var(--gray-400);margin-bottom:.3rem;
                  text-transform:uppercase;letter-spacing:.5px;">${label}</div>
      <div style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);">
        ${value || '—'}
      </div>
    </div>
  </div>
`;

/* ── Listings HTML ───────────────────────────────────────── */
const buildListingsHTML = () => {
  if (!myListings || myListings.length === 0) {
    return `
      <div class="empty-state" style="padding:3rem 1rem;">
        <i class="bi bi-tags empty-state-icon"></i>
        <h5>No listings yet</h5>
        <p>Post your first item and start trading with your campus community.</p>
        <a href="/pages/sell.html" class="btn btn-accent btn-sm">
          <i class="bi bi-plus-lg me-1"></i>Post Listing
        </a>
      </div>
    `;
  }

  const tLabel = { sell:'Sale', rent:'Rent', exchange:'Exchange', donate:'Free' };
  const tClass = {
    sell: 'badge-sell', rent: 'badge-rent',
    exchange: 'badge-exchange', donate: 'badge-donate',
  };

  return myListings.map((p) => {
    const thumb  = p.primary_image || '/assets/images/placeholder.svg';
    const badge  = tClass[p.listing_type]  || '';
    const lbl    = tLabel[p.listing_type]  || p.listing_type;
    const price  = (p.listing_type !== 'donate' && p.listing_type !== 'exchange')
      ? `<span style="font-weight:600;color:var(--primary-900);">
           ₹${Number(p.price || 0).toLocaleString('en-IN')}
         </span>`
      : '';
    const avail  = p.is_available ? 'badge-completed' : 'badge-cancelled';
    const avTxt  = p.is_available ? 'Active' : 'Off';
    const safeTitle = safeEsc(p.title || 'Untitled');

    return `
      <div style="display:flex;align-items:center;gap:.75rem;padding:.85rem 1.5rem;
                  border-bottom:1px solid var(--gray-100);"
           onmouseenter="this.style.background='var(--gray-50)'"
           onmouseleave="this.style.background=''">
        <img src="${safeEsc(thumb)}" alt="${safeTitle}"
             style="width:46px;height:38px;border-radius:var(--radius-sm);
                    object-fit:cover;flex-shrink:0;"
             onerror="this.src='/assets/images/placeholder.svg'"/>
        <div style="flex:1;min-width:0;">
          <div style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);
                      white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            ${safeTitle}
          </div>
          <div style="font-size:var(--text-xs);color:var(--gray-500);margin-top:2px;
                      display:flex;align-items:center;gap:.35rem;flex-wrap:wrap;">
            <span class="badge ${badge}" style="font-size:.6rem;">${lbl}</span>
            ${price}
            <span style="color:var(--gray-400);">· ${p.views || 0} views</span>
          </div>
        </div>
        <span class="badge ${avail}" style="font-size:.6rem;flex-shrink:0;">
          ${avTxt}
        </span>
        <div style="display:flex;gap:.35rem;flex-shrink:0;">
          <a href="/pages/product-detail.html?id=${p.id}"
             class="btn btn-sm btn-outline-primary" title="View">
            <i class="bi bi-eye"></i>
          </a>
          <a href="/pages/edit-product.html?id=${p.id}"
             class="btn btn-sm btn-outline-primary" title="Edit">
            <i class="bi bi-pencil"></i>
          </a>
          <button class="btn btn-sm btn-outline-danger" title="Delete"
                  onclick="pDeleteListing(${p.id})">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');
};

/* ── Tab switching ───────────────────────────────────────── */
window.pTab = (tab) => {
  const tabs = ['overview', 'listings', 'edit', 'security', 'danger'];
  document.querySelectorAll('.profile-nav-link').forEach((el, i) => {
    el.classList.toggle('active', tabs[i] === tab);
  });
  tabs.forEach(t => {
    const el = document.getElementById(`ptab-${t}`);
    if (el) el.classList.toggle('active', t === tab);
  });
};

/* ── Avatar upload ───────────────────────────────────────── */
window.pUploadAvatar = async (input) => {
  const file = input.files && input.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    showToast('error', 'Too large', 'Max file size is 5 MB.');
    return;
  }
  const fd = new FormData();
  fd.append('avatar', file);
  try {
    showToast('info', 'Uploading…', 'Please wait.');
    await API.post('/users/avatar', fd);
    showToast('success', 'Updated!', 'Profile photo changed.');
    setTimeout(() => window.location.reload(), 800);
  } catch (err) {
    showToast('error', 'Upload failed', err.message || 'Could not upload photo.');
  }
  input.value = '';
};

window.pRemoveAvatar = async () => {
  if (!confirm('Remove your profile photo?')) return;
  try {
    await API.del('/users/avatar');
    showToast('success', 'Removed', 'Profile photo removed.');
    setTimeout(() => window.location.reload(), 800);
  } catch (err) {
    showToast('error', 'Error', err.message);
  }
};

/* ── Save profile ────────────────────────────────────────── */
window.pSaveProfile = async () => {
  const name    = (document.getElementById('pEditName')?.value   || '').trim();
  const phone   = (document.getElementById('pEditPhone')?.value  || '').trim();
  const college = (document.getElementById('pEditCollege')?.value || '').trim();
  const bio     = (document.getElementById('pEditBio')?.value    || '').trim();

  const alertEl  = document.getElementById('editAlert');
  const setAlert = (type, msg) => {
    if (!alertEl) return;
    alertEl.className   = `profile-form-alert show ${type}`;
    alertEl.textContent = msg;
  };

  if (!name)    return setAlert('error', 'Full name is required.');
  if (!college) return setAlert('error', 'College name is required.');

  const btn = document.getElementById('pSaveBtn');
  const txt = document.getElementById('pSaveTxt');
  const spn = document.getElementById('pSaveSpn');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');

  try {
    await API.put('/users/profile', { name, phone, college, bio });
    setAlert('success', 'Profile saved successfully!');
    showToast('success', 'Saved!', 'Your profile has been updated.');
    setTimeout(() => window.location.reload(), 1000);
  } catch (err) {
    setAlert('error', err.message || 'Could not save profile.');
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = '<i class="bi bi-check-lg me-1"></i>Save Changes';
  }
};

/* ── Change password ─────────────────────────────────────── */
window.pChangePassword = async () => {
  const curPwd = document.getElementById('pCurPwd')?.value || '';
  const newPwd = document.getElementById('pNewPwd')?.value || '';
  const conPwd = document.getElementById('pConPwd')?.value || '';

  const alertEl  = document.getElementById('secAlert');
  const setAlert = (type, msg) => {
    if (!alertEl) return;
    alertEl.className   = `profile-form-alert show ${type}`;
    alertEl.textContent = msg;
  };

  if (!curPwd)             return setAlert('error', 'Current password is required.');
  if (newPwd.length < 8)   return setAlert('error', 'New password must be at least 8 characters.');
  if (newPwd !== conPwd)   return setAlert('error', 'Passwords do not match.');

  const btn = document.getElementById('pPwdBtn');
  const txt = document.getElementById('pPwdTxt');
  const spn = document.getElementById('pPwdSpn');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');

  try {
    await API.post('/auth/change-password', {
      currentPassword: curPwd,
      newPassword:     newPwd,
    });
    setAlert('success', 'Password updated successfully!');
    showToast('success', 'Done!', 'Password has been changed.');
    document.getElementById('pCurPwd').value = '';
    document.getElementById('pNewPwd').value = '';
    document.getElementById('pConPwd').value = '';
  } catch (err) {
    setAlert('error', err.message || 'Could not update password.');
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = '<i class="bi bi-lock me-1"></i>Update Password';
  }
};

/* ── Delete listing ──────────────────────────────────────── */
window.pDeleteListing = async (id) => {
  const listing = myListings.find(p => p.id === id);
  const title   = listing ? listing.title : 'this listing';
  if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
  try {
    await API.del(`/products/${id}`);
    myListings = myListings.filter(p => p.id !== id);
    showToast('success', 'Deleted', 'Listing removed.');
    // Rebuild just the listings section
    const listingBody = document.getElementById('ptab-listings');
    if (listingBody) {
      listingBody.innerHTML = `
        <div class="profile-section-header">
          <h5><i class="bi bi-tags me-2"></i>My Listings (${myListings.length})</h5>
          <a href="/pages/sell.html" class="btn btn-accent btn-sm">
            <i class="bi bi-plus-lg me-1"></i>New Listing
          </a>
        </div>
        <div>${buildListingsHTML()}</div>
      `;
    }
  } catch (err) {
    showToast('error', 'Error', err.message);
  }
};

/* ── Delete account ──────────────────────────────────────── */
window.pDeleteAccount = () => {
  const pwd = prompt('Enter your password to permanently delete your account:');
  if (!pwd) return;
  API.post('/auth/change-password', { currentPassword: pwd, newPassword: pwd })
    .catch(() => {})
    .finally(async () => {
      try {
        await fetch('/api/users/account', {
          method: 'DELETE',
          headers: {
            'Content-Type':  'application/json',
            'Authorization': `Bearer ${API.getToken()}`,
          },
          body: JSON.stringify({ password: pwd }),
        });
        API.clearAuth();
        showToast('info', 'Deleted', 'Your account has been removed.');
        setTimeout(() => window.location.href = '/', 1000);
      } catch (err) {
        showToast('error', 'Error', err.message || 'Could not delete account.');
      }
    });
};