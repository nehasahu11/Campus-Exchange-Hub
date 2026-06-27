/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Profile Module
   Handles: view profile, edit profile, avatar upload,
            remove avatar, change password, delete account,
            my listings tab, wishlist tab
═══════════════════════════════════════════════════════════ */

/* ── Module State ────────────────────────────────────────── */
let currentUser    = null;
let profileData    = null;
let activeTab      = 'overview';
let avatarFile     = null;

/* ── Helpers ─────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);

const typeLabel = {
  sell:     'For Sale',
  rent:     'For Rent',
  exchange: 'Exchange',
  donate:   'Free',
};

const typeClass = {
  sell:     'badge-sell',
  rent:     'badge-rent',
  exchange: 'badge-exchange',
  donate:   'badge-donate',
};

const conditionLabel = {
  new:      'New',
  like_new: 'Like New',
  good:     'Good',
  fair:     'Fair',
  poor:     'Poor',
};

/* ── Render Full Profile Layout ──────────────────────────── */
const renderLayout = () => {
  const layout = $('profileLayout');
  if (!layout) return;

  const u     = profileData.user;
  const stats = profileData.stats;

  const avatarHTML = u.avatar_url
    ? `<img src="${u.avatar_url}" alt="${u.name}" class="profile-avatar" id="profileAvatarImg"/>`
    : `<div class="profile-avatar-initials" id="profileAvatarInitials">${u.name.charAt(0).toUpperCase()}</div>`;

  const sellerRating = profileData.seller_rating
    ? `<span class="badge badge-good ms-1"><i class="bi bi-star-fill me-1"></i>${Number(profileData.seller_rating).toFixed(1)} (${profileData.total_reviews})</span>`
    : '';

  layout.innerHTML = `
    <!-- Sidebar -->
    <div class="profile-sidebar">
      <div class="profile-cover"></div>
      <div class="profile-avatar-wrap" id="profileAvatarWrap">
        ${avatarHTML}
      </div>
      <div class="profile-sidebar-body">
        <div class="profile-name" id="profileNameDisplay">${u.name}</div>
        <div class="profile-college" id="profileCollegeDisplay">${u.college}</div>
        ${sellerRating}

        <div class="profile-stats">
          <div class="profile-stat">
            <div class="profile-stat-num" id="statListings">${stats.active_listings}</div>
            <div class="profile-stat-label">Listings</div>
          </div>
          <div class="profile-stat">
            <div class="profile-stat-num" id="statTx">${stats.total_transactions}</div>
            <div class="profile-stat-label">Trades</div>
          </div>
          <div class="profile-stat">
            <div class="profile-stat-num" id="statWishlist">${stats.wishlist_count}</div>
            <div class="profile-stat-label">Wishlisted</div>
          </div>
          <div class="profile-stat">
            <div class="profile-stat-num">${profileData.total_reviews}</div>
            <div class="profile-stat-label">Reviews</div>
          </div>
        </div>

        <div class="profile-badge-list">
          <span class="badge" style="background:var(--gray-100);color:var(--gray-600);">
            <i class="bi bi-credit-card me-1"></i>${u.student_id}
          </span>
        </div>

        ${u.bio ? `<p style="font-size:var(--text-xs);color:var(--gray-500);margin:.5rem 0 1rem;line-height:1.6;">${u.bio}</p>` : ''}
        ${u.phone ? `<p style="font-size:var(--text-xs);color:var(--gray-400);margin-bottom:.25rem;"><i class="bi bi-phone me-1"></i>${u.phone}</p>` : ''}
        <p style="font-size:var(--text-xs);color:var(--gray-400);margin-bottom:1rem;">
          <i class="bi bi-calendar3 me-1"></i>Joined ${window.timeAgo ? window.timeAgo(u.created_at) : new Date(u.created_at).toLocaleDateString()}
        </p>

        <nav class="profile-nav">
          <div class="profile-nav-link active" data-tab="overview">
            <i class="bi bi-grid-1x2"></i>Overview
          </div>
          <div class="profile-nav-link" data-tab="listings">
            <i class="bi bi-tags"></i>My Listings
          </div>
          <div class="profile-nav-link" data-tab="edit">
            <i class="bi bi-pencil-square"></i>Edit Profile
          </div>
          <div class="profile-nav-link" data-tab="security">
            <i class="bi bi-shield-lock"></i>Security
          </div>
          <div class="profile-nav-link" data-tab="danger">
            <i class="bi bi-exclamation-triangle"></i>Danger Zone
          </div>
        </nav>
      </div>
    </div>

    <!-- Main content -->
    <div class="profile-main-card">
      <div id="tabOverview"  class="profile-tab-panel active"></div>
      <div id="tabListings"  class="profile-tab-panel"></div>
      <div id="tabEdit"      class="profile-tab-panel"></div>
      <div id="tabSecurity"  class="profile-tab-panel"></div>
      <div id="tabDanger"    class="profile-tab-panel"></div>
    </div>
  `;

  // Render all tab contents
  renderOverviewTab();
  renderListingsTab();
  renderEditTab();
  renderSecurityTab();
  renderDangerTab();

  // Attach sidebar nav click events
  layout.querySelectorAll('.profile-nav-link').forEach(link => {
    link.addEventListener('click', () => switchTab(link.dataset.tab));
  });

  // Show the active tab from URL hash if present
  const hash = window.location.hash.replace('#', '');
  if (['overview','listings','edit','security','danger'].includes(hash)) {
    switchTab(hash);
  }
};

/* ── Switch Tab ──────────────────────────────────────────── */
const switchTab = (tab) => {
  activeTab = tab;
  window.location.hash = tab;

  document.querySelectorAll('.profile-nav-link').forEach(l => {
    l.classList.toggle('active', l.dataset.tab === tab);
  });

  document.querySelectorAll('.profile-tab-panel').forEach(p => {
    p.classList.toggle('active', p.id === `tab${tab.charAt(0).toUpperCase() + tab.slice(1)}`);
  });
};

/* ── Overview Tab ────────────────────────────────────────── */
const renderOverviewTab = () => {
  const panel = $('tabOverview');
  if (!panel) return;

  const recentListings = (profileData.listings || []).slice(0, 4);

  panel.innerHTML = `
    <div class="profile-section-header">
      <h5><i class="bi bi-grid-1x2 me-2 text-accent"></i>Overview</h5>
      <a href="/pages/sell.html" class="btn btn-accent btn-sm">
        <i class="bi bi-plus-lg me-1"></i>New Listing
      </a>
    </div>
    <div class="profile-section-body">

      <!-- Quick stats row -->
      <div class="row g-3 mb-4">
        <div class="col-6 col-md-3">
          <div style="background:var(--gray-50);border:1px solid var(--gray-200);border-radius:var(--radius-lg);padding:1rem;text-align:center;">
            <div style="font-size:1.6rem;font-weight:900;font-family:var(--font-heading);color:var(--primary-900);">${profileData.stats.active_listings}</div>
            <div style="font-size:var(--text-xs);color:var(--gray-400);">Active Listings</div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div style="background:var(--gray-50);border:1px solid var(--gray-200);border-radius:var(--radius-lg);padding:1rem;text-align:center;">
            <div style="font-size:1.6rem;font-weight:900;font-family:var(--font-heading);color:var(--primary-900);">${profileData.stats.total_transactions}</div>
            <div style="font-size:var(--text-xs);color:var(--gray-400);">Completed Trades</div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div style="background:var(--gray-50);border:1px solid var(--gray-200);border-radius:var(--radius-lg);padding:1rem;text-align:center;">
            <div style="font-size:1.6rem;font-weight:900;font-family:var(--font-heading);color:var(--primary-900);">${profileData.stats.wishlist_count}</div>
            <div style="font-size:var(--text-xs);color:var(--gray-400);">Wishlist Items</div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div style="background:var(--gray-50);border:1px solid var(--gray-200);border-radius:var(--radius-lg);padding:1rem;text-align:center;">
            <div style="font-size:1.6rem;font-weight:900;font-family:var(--font-heading);color:${profileData.seller_rating ? 'var(--accent-600)' : 'var(--gray-400)'};">
              ${profileData.seller_rating ? Number(profileData.seller_rating).toFixed(1) : '—'}
            </div>
            <div style="font-size:var(--text-xs);color:var(--gray-400);">Seller Rating</div>
          </div>
        </div>
      </div>

      <!-- Quick actions -->
      <div class="row g-2 mb-4">
        <div class="col-6 col-sm-3">
          <a href="/pages/sell.html" class="quick-action-btn">
            <i class="bi bi-plus-circle-fill"></i><span>Post Listing</span>
          </a>
        </div>
        <div class="col-6 col-sm-3">
          <a href="/pages/reservations.html" class="quick-action-btn">
            <i class="bi bi-calendar-check-fill"></i><span>Reservations</span>
          </a>
        </div>
        <div class="col-6 col-sm-3">
          <a href="/pages/wishlist.html" class="quick-action-btn">
            <i class="bi bi-heart-fill"></i><span>Wishlist</span>
          </a>
        </div>
        <div class="col-6 col-sm-3">
          <a href="/pages/transactions.html" class="quick-action-btn">
            <i class="bi bi-receipt"></i><span>Transactions</span>
          </a>
        </div>
      </div>

      <!-- Recent listings preview -->
      ${recentListings.length > 0 ? `
        <h6 style="font-weight:700;margin-bottom:1rem;">Recent Listings</h6>
        <div class="row g-3">
          ${recentListings.map(p => `
            <div class="col-6 col-md-3">
              ${window.productCardHTML ? window.productCardHTML({
                ...p,
                seller_name:   profileData.user.name,
                seller_avatar: profileData.user.avatar_url,
              }) : ''}
            </div>
          `).join('')}
        </div>
        ${profileData.listings.length > 4 ? `
          <div class="text-center mt-3">
            <button class="btn btn-outline-primary btn-sm" onclick="switchTab('listings')">
              View all ${profileData.listings.length} listings <i class="bi bi-arrow-right ms-1"></i>
            </button>
          </div>
        ` : ''}
      ` : `
        <div class="empty-state">
          <i class="bi bi-tags empty-state-icon"></i>
          <h5>No listings yet</h5>
          <p>Start sharing your items with the campus community.</p>
          <a href="/pages/sell.html" class="btn btn-accent btn-sm">Post Your First Listing</a>
        </div>
      `}
    </div>
  `;
};

/* ── My Listings Tab ─────────────────────────────────────── */
const renderListingsTab = () => {
  const panel = $('tabListings');
  if (!panel) return;

  const listings = profileData.listings || [];

  panel.innerHTML = `
    <div class="profile-section-header">
      <h5><i class="bi bi-tags me-2 text-accent"></i>My Listings
        <span class="badge ms-2" style="background:var(--gray-100);color:var(--gray-600);font-size:.75rem;">${listings.length}</span>
      </h5>
      <a href="/pages/sell.html" class="btn btn-accent btn-sm">
        <i class="bi bi-plus-lg me-1"></i>New Listing
      </a>
    </div>
    <div class="profile-section-body">
      ${listings.length === 0 ? `
        <div class="empty-state">
          <i class="bi bi-tags empty-state-icon"></i>
          <h5>No listings yet</h5>
          <p>Post your first listing and start trading with your campus community.</p>
          <a href="/pages/sell.html" class="btn btn-accent btn-sm">Post a Listing</a>
        </div>
      ` : `
        <div id="myListingsContainer">
          ${listings.map(p => renderMyListingRow(p)).join('')}
        </div>
      `}
    </div>
  `;
};

const renderMyListingRow = (p) => {
  const imgSrc = p.primary_image || '/assets/images/placeholder.svg';
  const price  = p.listing_type === 'donate'
    ? '<span style="color:var(--color-success);font-weight:700;">Free</span>'
    : p.listing_type === 'exchange'
    ? '<span style="color:#7c3aed;font-weight:700;">Exchange</span>'
    : `<span style="font-weight:700;">₹${Number(p.price).toLocaleString('en-IN')}</span>`;

  return `
    <div class="my-listing-row" id="listingRow_${p.id}">
      <img src="${imgSrc}" alt="${p.title}" class="my-listing-thumb"
           onerror="this.src='/assets/images/placeholder.svg'"/>
      <div class="my-listing-info">
        <div class="my-listing-title">${p.title}</div>
        <div class="my-listing-price">
          ${price}
          <span style="color:var(--gray-400);font-size:var(--text-xs);margin-left:.35rem;">
            • <span class="badge ${typeClass[p.listing_type]}">${typeLabel[p.listing_type]}</span>
            • ${conditionLabel[p.condition_type] || p.condition_type}
            • ${p.views} views
          </span>
        </div>
      </div>
      <div class="my-listing-status">
        <span class="badge ${p.is_available ? 'badge-completed' : 'badge-cancelled'} me-2">
          ${p.is_available ? 'Active' : 'Unavailable'}
        </span>
      </div>
      <div class="d-flex gap-2 flex-shrink-0">
        <a href="/pages/product-detail.html?id=${p.id}"
           class="btn btn-sm btn-outline-primary" title="View">
          <i class="bi bi-eye"></i>
        </a>
        <a href="/pages/edit-product.html?id=${p.id}"
           class="btn btn-sm btn-outline-primary" title="Edit">
          <i class="bi bi-pencil"></i>
        </a>
        <button class="btn btn-sm ${p.is_available ? 'btn-outline-secondary' : 'btn-outline-success'}"
                onclick="toggleAvailability(${p.id}, ${p.is_available})" title="${p.is_available ? 'Mark Unavailable' : 'Mark Available'}">
          <i class="bi ${p.is_available ? 'bi-toggle-on' : 'bi-toggle-off'}"></i>
        </button>
        <button class="btn btn-sm btn-outline-danger"
                onclick="confirmDeleteListing(${p.id}, '${p.title.replace(/'/g, "\\'")}')">
          <i class="bi bi-trash"></i>
        </button>
      </div>
    </div>
  `;
};

/* ── Edit Profile Tab ────────────────────────────────────── */
const renderEditTab = () => {
  const panel = $('tabEdit');
  if (!panel) return;

  const u = profileData.user;

  panel.innerHTML = `
    <div class="profile-section-header">
      <h5><i class="bi bi-pencil-square me-2 text-accent"></i>Edit Profile</h5>
    </div>
    <div class="profile-section-body">

      <!-- Avatar upload -->
      <div class="avatar-upload-area" id="avatarUploadArea">
        <div style="position:relative;flex-shrink:0;">
          ${u.avatar_url
            ? `<img src="${u.avatar_url}" alt="Avatar" class="avatar-upload-preview" id="avatarPreview"/>`
            : `<div class="avatar-upload-preview" id="avatarPreview"
                    style="display:flex;align-items:center;justify-content:center;font-size:1.5rem;font-weight:800;font-family:var(--font-heading);background:linear-gradient(135deg,var(--accent-500),var(--accent-600));color:var(--primary-900);">
                 ${u.name.charAt(0).toUpperCase()}
               </div>`
          }
        </div>
        <div class="avatar-upload-actions">
          <label for="avatarFileInput" class="btn btn-outline-primary btn-sm mb-1" style="cursor:pointer;">
            <i class="bi bi-camera me-1"></i>Change Photo
          </label>
          <input type="file" id="avatarFileInput" accept="image/jpeg,image/png,image/webp"
                 style="display:none;" onchange="onAvatarFileSelected(event)"/>
          ${u.avatar_url
            ? `<button class="btn btn-outline-danger btn-sm ms-1" onclick="removeAvatar()">
                 <i class="bi bi-x me-1"></i>Remove
               </button>`
            : ''
          }
          <p class="avatar-upload-actions p">JPG, PNG or WebP. Max 5 MB.</p>
          <button class="btn btn-accent btn-sm" id="saveAvatarBtn" style="display:none;" onclick="submitAvatar()">
            <i class="bi bi-upload me-1"></i>Upload Photo
          </button>
        </div>
      </div>

      <!-- Profile edit form -->
      <div id="editFormAlert" style="display:none;margin-bottom:1rem;padding:.75rem 1rem;border-radius:var(--radius-md);font-size:var(--text-sm);"></div>

      <form id="editProfileForm" novalidate>
        <div class="row g-3">
          <div class="col-md-6">
            <label class="form-label">Full Name</label>
            <input type="text" class="form-control" id="editName" value="${u.name}" maxlength="100" required/>
          </div>
          <div class="col-md-6">
            <label class="form-label">Phone Number</label>
            <div class="input-icon-wrap">
              <i class="bi bi-phone"></i>
              <input type="tel" class="form-control" id="editPhone" value="${u.phone || ''}" placeholder="10-digit mobile number"/>
            </div>
          </div>
          <div class="col-12">
            <label class="form-label">College / University</label>
            <input type="text" class="form-control" id="editCollege" value="${u.college}" maxlength="200" required/>
          </div>
          <div class="col-12">
            <label class="form-label">Bio <span style="color:var(--gray-400);font-weight:400;">(optional)</span></label>
            <textarea class="form-control" id="editBio" rows="3" maxlength="500"
                      placeholder="Tell your campus community a little about yourself...">${u.bio || ''}</textarea>
            <div style="font-size:var(--text-xs);color:var(--gray-400);margin-top:.25rem;">
              <span id="bioCharCount">${(u.bio || '').length}</span>/500 characters
            </div>
          </div>
          <div class="col-12">
            <label class="form-label" style="color:var(--gray-400);">Email Address <span style="font-weight:400;">(cannot be changed)</span></label>
            <input type="email" class="form-control" value="${u.email}" disabled
                   style="background:var(--gray-50);color:var(--gray-400);"/>
          </div>
          <div class="col-12">
            <label class="form-label" style="color:var(--gray-400);">Student ID <span style="font-weight:400;">(cannot be changed)</span></label>
            <input type="text" class="form-control" value="${u.student_id}" disabled
                   style="background:var(--gray-50);color:var(--gray-400);"/>
          </div>
          <div class="col-12 d-flex gap-2 justify-content-end">
            <button type="button" class="btn btn-outline-primary" onclick="resetEditForm()">
              <i class="bi bi-arrow-counterclockwise me-1"></i>Reset
            </button>
            <button type="submit" class="btn btn-primary" id="saveProfileBtn">
              <span id="saveProfileBtnText"><i class="bi bi-check-lg me-1"></i>Save Changes</span>
              <span id="saveProfileSpinner" class="spinner-border spinner-border-sm ms-2 d-none"></span>
            </button>
          </div>
        </div>
      </form>
    </div>
  `;

  // Bio character counter
  const bioInput = $('editBio');
  const bioCount = $('bioCharCount');
  if (bioInput && bioCount) {
    bioInput.addEventListener('input', () => {
      bioCount.textContent = bioInput.value.length;
    });
  }

  // Profile form submit
  $('editProfileForm')?.addEventListener('submit', submitEditProfile);
};

/* ── Security Tab ────────────────────────────────────────── */
const renderSecurityTab = () => {
  const panel = $('tabSecurity');
  if (!panel) return;

  panel.innerHTML = `
    <div class="profile-section-header">
      <h5><i class="bi bi-shield-lock me-2 text-accent"></i>Security</h5>
    </div>
    <div class="profile-section-body">
      <div id="securityAlert" style="display:none;margin-bottom:1rem;padding:.75rem 1rem;border-radius:var(--radius-md);font-size:var(--text-sm);"></div>

      <h6 style="font-weight:700;margin-bottom:1.25rem;font-size:var(--text-base);">Change Password</h6>
      <form id="changePasswordForm" novalidate>
        <div class="row g-3">
          <div class="col-12">
            <label class="form-label">Current Password</label>
            <div style="position:relative;">
              <input type="password" class="form-control" id="currentPassword"
                     placeholder="Your current password" required/>
              <button type="button"
                      style="position:absolute;top:50%;right:.9rem;transform:translateY(-50%);background:none;border:none;color:var(--gray-400);cursor:pointer;padding:0;font-size:1rem;z-index:2;"
                      onclick="toggleFieldType('currentPassword', this)">
                <i class="bi bi-eye"></i>
              </button>
            </div>
          </div>
          <div class="col-md-6">
            <label class="form-label">New Password</label>
            <div style="position:relative;">
              <input type="password" class="form-control" id="secNewPassword"
                     placeholder="Min 8 characters" required/>
              <button type="button"
                      style="position:absolute;top:50%;right:.9rem;transform:translateY(-50%);background:none;border:none;color:var(--gray-400);cursor:pointer;padding:0;font-size:1rem;z-index:2;"
                      onclick="toggleFieldType('secNewPassword', this)">
                <i class="bi bi-eye"></i>
              </button>
            </div>
            <div class="password-strength mt-1">
              <div class="strength-bar"><div class="strength-fill" id="secStrengthBar"></div></div>
              <span class="strength-label" id="secStrengthLabel"></span>
            </div>
          </div>
          <div class="col-md-6">
            <label class="form-label">Confirm New Password</label>
            <div style="position:relative;">
              <input type="password" class="form-control" id="secConfirmPassword"
                     placeholder="Repeat new password" required/>
              <button type="button"
                      style="position:absolute;top:50%;right:.9rem;transform:translateY(-50%);background:none;border:none;color:var(--gray-400);cursor:pointer;padding:0;font-size:1rem;z-index:2;"
                      onclick="toggleFieldType('secConfirmPassword', this)">
                <i class="bi bi-eye"></i>
              </button>
            </div>
          </div>
          <div class="col-12">
            <ul style="font-size:var(--text-xs);color:var(--gray-500);padding-left:1.25rem;margin:0;">
              <li>Minimum 8 characters</li>
              <li>At least one uppercase letter (A–Z)</li>
              <li>At least one lowercase letter (a–z)</li>
              <li>At least one number (0–9)</li>
              <li>At least one special character (@$!%*?&)</li>
            </ul>
          </div>
          <div class="col-12 d-flex justify-content-end">
            <button type="submit" class="btn btn-primary" id="changePasswordBtn">
              <span id="changePasswordBtnText"><i class="bi bi-lock me-1"></i>Update Password</span>
              <span id="changePasswordSpinner" class="spinner-border spinner-border-sm ms-2 d-none"></span>
            </button>
          </div>
        </div>
      </form>
    </div>
  `;

  // Password strength meter for security tab
  const newPassInput = $('secNewPassword');
  const strengthBar  = $('secStrengthBar');
  const strengthLbl  = $('secStrengthLabel');

  if (newPassInput && strengthBar && strengthLbl) {
    newPassInput.addEventListener('input', () => {
      const val = newPassInput.value;
      let score = 0;
      if (val.length >= 8)         score++;
      if (/[A-Z]/.test(val))      score++;
      if (/[a-z]/.test(val))      score++;
      if (/\d/.test(val))         score++;
      if (/[@$!%*?&]/.test(val))  score++;

      strengthBar.className = 'strength-fill';
      if (val.length === 0) {
        strengthBar.style.width = '0';
        strengthLbl.textContent = '';
      } else if (score <= 2) {
        strengthBar.classList.add('weak');
        strengthLbl.textContent = 'Weak';
        strengthLbl.style.color = 'var(--color-error)';
      } else if (score <= 3) {
        strengthBar.classList.add('medium');
        strengthLbl.textContent = 'Medium';
        strengthLbl.style.color = 'var(--color-warning)';
      } else {
        strengthBar.classList.add('strong');
        strengthLbl.textContent = 'Strong';
        strengthLbl.style.color = 'var(--color-success)';
      }
    });
  }

  $('changePasswordForm')?.addEventListener('submit', submitChangePassword);
};

/* ── Danger Zone Tab ─────────────────────────────────────── */
const renderDangerTab = () => {
  const panel = $('tabDanger');
  if (!panel) return;

  panel.innerHTML = `
    <div class="profile-section-header">
      <h5 style="color:var(--color-error);"><i class="bi bi-exclamation-triangle me-2"></i>Danger Zone</h5>
    </div>
    <div class="profile-section-body">
      <div style="border:1.5px solid var(--color-error-light);border-radius:var(--radius-lg);padding:1.5rem;background:var(--color-error-light);">
        <h6 style="color:var(--color-error);font-weight:700;margin-bottom:.5rem;">Delete Account</h6>
        <p style="font-size:var(--text-sm);color:#7f1d1d;margin-bottom:1.25rem;">
          Once you delete your account, all your listings, reservations, messages and data will be
          permanently deactivated. This action cannot be undone.
        </p>
        <button class="btn btn-sm" style="background:var(--color-error);color:#fff;border:none;"
                onclick="showDeleteAccountModal()">
          <i class="bi bi-trash me-1"></i>Delete My Account
        </button>
      </div>
    </div>
  `;
};

/* ── Form Submissions ────────────────────────────────────── */

// Edit profile submit
const submitEditProfile = async (e) => {
  e.preventDefault();

  const name    = $('editName')?.value.trim();
  const college = $('editCollege')?.value.trim();
  const phone   = $('editPhone')?.value.trim();
  const bio     = $('editBio')?.value.trim();

  if (!name || !college) {
    return showFormAlert('editFormAlert', 'error', 'Name and college are required.');
  }

  if (name.length < 2) {
    return showFormAlert('editFormAlert', 'error', 'Name must be at least 2 characters.');
  }

  if (phone && !/^[6-9]\d{9}$/.test(phone)) {
    return showFormAlert('editFormAlert', 'error', 'Please enter a valid 10-digit mobile number.');
  }

  const btn = $('saveProfileBtn');
  const txt = $('saveProfileBtnText');
  const spn = $('saveProfileSpinner');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.innerHTML = 'Saving...';

  try {
    const data = await API.put('/users/profile', { name, college, phone, bio });

    // Update local state
    profileData.user = data.data.user;

    // Update sidebar display
    const nameEl   = $('profileNameDisplay');
    const collegeEl = $('profileCollegeDisplay');
    if (nameEl)    nameEl.textContent   = data.data.user.name;
    if (collegeEl) collegeEl.textContent = data.data.user.college;

    // Update localStorage user data
    const storedUser = API.getCurrentUser();
    if (storedUser) {
      API.setAuth(API.getToken(), { ...storedUser, name: data.data.user.name });
    }

    showFormAlert('editFormAlert', 'success', 'Profile updated successfully!');
    showToast('success', 'Saved!', 'Your profile has been updated.');
  } catch (err) {
    showFormAlert('editFormAlert', 'error', err.message || 'Could not update profile.');
  } finally {
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = '<i class="bi bi-check-lg me-1"></i>Save Changes';
  }
};

// Change password submit
const submitChangePassword = async (e) => {
  e.preventDefault();

  const current = $('currentPassword')?.value;
  const newPwd  = $('secNewPassword')?.value;
  const confirm = $('secConfirmPassword')?.value;

  if (!current || !newPwd || !confirm) {
    return showFormAlert('securityAlert', 'error', 'All password fields are required.');
  }

  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(newPwd)) {
    return showFormAlert('securityAlert', 'error', 'New password does not meet the requirements.');
  }

  if (newPwd !== confirm) {
    return showFormAlert('securityAlert', 'error', 'New passwords do not match.');
  }

  const btn = $('changePasswordBtn');
  const txt = $('changePasswordBtnText');
  const spn = $('changePasswordSpinner');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.textContent = 'Updating...';

  try {
    await window.submitChangePassword(current, newPwd, confirm);
    $('changePasswordForm').reset();
    showFormAlert('securityAlert', 'success', 'Password changed successfully!');
    showToast('success', 'Done!', 'Your password has been updated.');
  } catch (err) {
    showFormAlert('securityAlert', 'error', err.message || 'Could not change password.');
  } finally {
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = '<i class="bi bi-lock me-1"></i>Update Password';
  }
};

/* ── Avatar Handlers ─────────────────────────────────────── */

window.onAvatarFileSelected = (event) => {
  const file = event.target.files[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    return showToast('error', 'File too large', 'Avatar must be under 5 MB.');
  }

  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return showToast('error', 'Invalid format', 'Only JPG, PNG and WebP are allowed.');
  }

  avatarFile = file;

  // Preview locally before upload
  const reader = new FileReader();
  reader.onload = (e) => {
    const preview = $('avatarPreview');
    if (preview) {
      preview.outerHTML = `<img src="${e.target.result}" alt="Preview" class="avatar-upload-preview" id="avatarPreview"/>`;
    }
  };
  reader.readAsDataURL(file);

  // Show the upload button
  const saveBtn = $('saveAvatarBtn');
  if (saveBtn) saveBtn.style.display = 'inline-flex';
};

window.submitAvatar = async () => {
  if (!avatarFile) return;

  const btn = $('saveAvatarBtn');
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Uploading...'; }

  try {
    const formData = new FormData();
    formData.append('avatar', avatarFile);

    const data = await API.post('/users/avatar', formData);

    // Update local profile data
    profileData.user.avatar_url = data.data.avatar_url;

    // Update sidebar avatar
    const avatarWrap = $('profileAvatarWrap');
    if (avatarWrap) {
      avatarWrap.innerHTML = `<img src="${data.data.avatar_url}" alt="${profileData.user.name}" class="profile-avatar" id="profileAvatarImg"/>`;
    }

    // Update localStorage
    const storedUser = API.getCurrentUser();
    if (storedUser) {
      API.setAuth(API.getToken(), { ...storedUser, avatar_url: data.data.avatar_url });
    }

    showToast('success', 'Done!', 'Profile photo updated successfully.');
    avatarFile = null;

    // Re-render the edit tab to reflect new state
    renderEditTab();
    $('tabEdit').classList.add('active');

  } catch (err) {
    showToast('error', 'Upload failed', err.message || 'Could not upload avatar.');
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="bi bi-upload me-1"></i>Upload Photo'; }
  }
};

window.removeAvatar = async () => {
  if (!confirm('Remove your profile photo?')) return;

  try {
    await API.del('/users/avatar');

    profileData.user.avatar_url = null;

    const avatarWrap = $('profileAvatarWrap');
    if (avatarWrap) {
      const initial = profileData.user.name.charAt(0).toUpperCase();
      avatarWrap.innerHTML = `<div class="profile-avatar-initials" id="profileAvatarInitials">${initial}</div>`;
    }

    const storedUser = API.getCurrentUser();
    if (storedUser) {
      API.setAuth(API.getToken(), { ...storedUser, avatar_url: null });
    }

    showToast('success', 'Removed', 'Profile photo has been removed.');
    renderEditTab();
    $('tabEdit').classList.add('active');
  } catch (err) {
    showToast('error', 'Error', err.message || 'Could not remove avatar.');
  }
};

/* ── Listing Actions ─────────────────────────────────────── */

window.toggleAvailability = async (productId, currentStatus) => {
  try {
    await API.patch(`/products/${productId}/availability`, {
      is_available: currentStatus ? 0 : 1,
    });

    // Update in-memory listing
    const listing = profileData.listings.find(l => l.id === productId);
    if (listing) listing.is_available = currentStatus ? 0 : 1;

    const row = $(`listingRow_${productId}`);
    if (row) row.outerHTML = renderMyListingRow(listing);

    showToast(
      'success',
      currentStatus ? 'Marked Unavailable' : 'Marked Available',
      `Your listing has been updated.`
    );
  } catch (err) {
    showToast('error', 'Error', err.message || 'Could not update availability.');
  }
};

window.confirmDeleteListing = (productId, title) => {
  if (!confirm(`Are you sure you want to delete "${title}"? This cannot be undone.`)) return;
  deleteListing(productId);
};

const deleteListing = async (productId) => {
  try {
    await API.del(`/products/${productId}`);

    // Remove from local state
    profileData.listings = profileData.listings.filter(l => l.id !== productId);
    profileData.stats.active_listings = Math.max(0, profileData.stats.active_listings - 1);

    const row = $(`listingRow_${productId}`);
    if (row) {
      row.style.transition = 'opacity .3s, height .3s';
      row.style.opacity    = '0';
      setTimeout(() => {
        row.remove();
        updateStatCounters();
      }, 300);
    }

    showToast('success', 'Deleted', 'Your listing has been removed.');
  } catch (err) {
    showToast('error', 'Error', err.message || 'Could not delete listing.');
  }
};

const updateStatCounters = () => {
  const el = $('statListings');
  if (el) el.textContent = profileData.stats.active_listings;
};

/* ── Delete Account Modal ────────────────────────────────── */
window.showDeleteAccountModal = () => {
  // Remove any existing modal
  const existing = $('deleteAccountModal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id        = 'deleteAccountModal';
  modal.className = 'modal fade';
  modal.setAttribute('tabindex', '-1');
  modal.innerHTML = `
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header" style="border-bottom:1px solid var(--color-error-light);">
          <h5 class="modal-title" style="color:var(--color-error);">
            <i class="bi bi-exclamation-triangle me-2"></i>Delete Account
          </h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body">
          <p style="font-size:var(--text-sm);color:var(--gray-600);margin-bottom:1.25rem;">
            This will permanently deactivate your account and hide all your listings.
            Enter your password to confirm.
          </p>
          <div id="deleteAccAlert" style="display:none;margin-bottom:1rem;padding:.75rem 1rem;border-radius:var(--radius-md);font-size:var(--text-sm);"></div>
          <label class="form-label">Your Password</label>
          <input type="password" class="form-control" id="deleteAccountPassword"
                 placeholder="Enter your current password"/>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
          <button class="btn btn-danger" id="confirmDeleteAccountBtn" onclick="submitDeleteAccount()">
            <i class="bi bi-trash me-1"></i>Yes, Delete My Account
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  const bsModal = new bootstrap.Modal(modal);
  bsModal.show();
};

window.submitDeleteAccount = async () => {
  const password = $('deleteAccountPassword')?.value;
  if (!password) {
    return showFormAlert('deleteAccAlert', 'error', 'Please enter your password.');
  }

  const btn = $('confirmDeleteAccountBtn');
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Deleting...'; }

  try {
    await API.del('/users/account', { body: JSON.stringify({ password }) });

    API.clearAuth();
    showToast('info', 'Account deleted', 'Your account has been deactivated.');
    setTimeout(() => window.location.href = '/', 1500);
  } catch (err) {
    showFormAlert('deleteAccAlert', 'error', err.message || 'Incorrect password or error.');
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="bi bi-trash me-1"></i>Yes, Delete My Account'; }
  }
};

/* ── Utility Functions ───────────────────────────────────── */

const showFormAlert = (alertId, type, message) => {
  const el = $(alertId);
  if (!el) return;
  el.style.display     = 'block';
  el.style.background  = type === 'success' ? 'var(--color-success-light)' : 'var(--color-error-light)';
  el.style.color       = type === 'success' ? '#14532d' : '#7f1d1d';
  el.style.borderLeft  = `4px solid ${type === 'success' ? 'var(--color-success)' : 'var(--color-error)'}`;
  el.textContent       = message;
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  if (type === 'success') {
    setTimeout(() => { el.style.display = 'none'; }, 4000);
  }
};

window.resetEditForm = () => {
  const u = profileData.user;
  const nameEl    = $('editName');
  const collegeEl = $('editCollege');
  const phoneEl   = $('editPhone');
  const bioEl     = $('editBio');
  if (nameEl)    nameEl.value    = u.name;
  if (collegeEl) collegeEl.value = u.college;
  if (phoneEl)   phoneEl.value   = u.phone || '';
  if (bioEl)     bioEl.value     = u.bio   || '';

  const bioCount = $('bioCharCount');
  if (bioCount && bioEl) bioCount.textContent = bioEl.value.length;

  const alertEl = $('editFormAlert');
  if (alertEl) alertEl.style.display = 'none';
};

window.toggleFieldType = (inputId, btn) => {
  const input  = $(inputId);
  const isText = input?.type === 'text';
  if (input) input.type = isText ? 'password' : 'text';
  const icon = btn?.querySelector('i');
  if (icon) icon.className = isText ? 'bi bi-eye' : 'bi bi-eye-slash';
};

/* ── API.del override to support body ────────────────────── */
// The base api.js del() doesn't pass a body; account deletion needs one
// We override locally just for this call
window.deleteAccountRequest = async (password) => {
  const token = API.getToken();
  const response = await fetch('/api/users/account', {
    method:  'DELETE',
    headers: {
      'Content-Type':  'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ password }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to delete account.');
  return data;
};

/* ── Init ────────────────────────────────────────────────── */
const init = async () => {
  API.requireAuth();

  currentUser = API.getCurrentUser();

  try {
    const data = await API.get('/users/profile');
    profileData = data.data;
    renderLayout();
  } catch (err) {
    const layout = $('profileLayout');
    if (layout) {
      layout.innerHTML = `
        <div class="col-12">
          <div class="empty-state">
            <i class="bi bi-exclamation-circle empty-state-icon"></i>
            <h5>Could not load profile</h5>
            <p>${err.message || 'Please try refreshing the page.'}</p>
            <button class="btn btn-primary btn-sm" onclick="window.location.reload()">
              <i class="bi bi-arrow-clockwise me-1"></i>Retry
            </button>
          </div>
        </div>
      `;
    }
  }
};

// Override submitDeleteAccount to use the correct fetch approach
window.submitDeleteAccount = async () => {
  const password = $('deleteAccountPassword')?.value;
  if (!password) {
    return showFormAlert('deleteAccAlert', 'error', 'Please enter your password.');
  }

  const btn = $('confirmDeleteAccountBtn');
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Deleting...'; }

  try {
    await window.deleteAccountRequest(password);
    API.clearAuth();
    showToast('info', 'Account deactivated', 'Your account has been removed.');
    setTimeout(() => window.location.href = '/', 1500);
  } catch (err) {
    showFormAlert('deleteAccAlert', 'error', err.message || 'Incorrect password. Please try again.');
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="bi bi-trash me-1"></i>Yes, Delete My Account'; }
  }
};

document.addEventListener('DOMContentLoaded', init);