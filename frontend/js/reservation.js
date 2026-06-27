/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Reservation Module
   Page: reservations.html
   Features:
     - Two tabs: As Buyer / As Seller
     - Status-colour coded reservation cards
     - Seller actions: Confirm, Update Pickup, Mark Complete
     - Buyer actions: Cancel (pending only)
     - Pickup details edit modal (seller)
     - Real-time DOM updates without page reload
     - Empty states per tab
═══════════════════════════════════════════════════════════ */

/* ── State ───────────────────────────────────────────────── */
let buyerReservations  = [];
let sellerReservations = [];
let activeRole         = 'buyer';
let currentUser        = null;

/* ── Helpers ─────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);

const STATUS_CONFIG = {
  pending:   { label: 'Pending',   class: 'badge-pending',   icon: 'bi-clock'           },
  confirmed: { label: 'Confirmed', class: 'badge-confirmed', icon: 'bi-check-circle'    },
  completed: { label: 'Completed', class: 'badge-completed', icon: 'bi-bag-check'       },
  cancelled: { label: 'Cancelled', class: 'badge-cancelled', icon: 'bi-x-circle'        },
};

const TYPE_LABEL = {
  sell:     'Sale',
  rent:     'Rental',
  exchange: 'Exchange',
  donate:   'Donation',
};

const formatPickupDate = (dateStr) => {
  if (!dateStr) return 'TBD';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
};

const formatPickupTime = (timeStr) => {
  if (!timeStr) return 'TBD';
  const [h, m] = timeStr.split(':');
  const date   = new Date();
  date.setHours(parseInt(h), parseInt(m));
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
};

const isFree = (type) => type === 'donate' || type === 'exchange';

/* ── Init ────────────────────────────────────────────────── */
const init = async () => {
  API.requireAuth();
  currentUser = API.getCurrentUser();

  // Tab switching
  document.querySelectorAll('#reservationTabs .nav-link').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#reservationTabs .nav-link')
        .forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeRole = btn.dataset.role;
      renderActiveTab();
    });
  });

  await loadAllReservations();
};

/* ── Load data ───────────────────────────────────────────── */
const loadAllReservations = async () => {
  const container = $('reservationsContainer');
  if (!container) return;

  container.innerHTML = `
    <div class="text-center py-5">
      <div class="spinner-border" style="color:var(--accent-500);"></div>
    </div>
  `;

  try {
    const [buyerData, sellerData] = await Promise.all([
      API.get('/reservations/buyer'),
      API.get('/reservations/seller'),
    ]);

    buyerReservations  = buyerData?.data?.reservations  || [];
    sellerReservations = sellerData?.data?.reservations || [];

    // Update tab labels with counts
    updateTabCounts();
    renderActiveTab();

  } catch (err) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="bi bi-exclamation-circle empty-state-icon"></i>
        <h5>Could not load reservations</h5>
        <p>${err.message || 'Please refresh the page.'}</p>
        <button class="btn btn-primary btn-sm" onclick="window.location.reload()">
          <i class="bi bi-arrow-clockwise me-1"></i>Retry
        </button>
      </div>
    `;
  }
};

/* ── Tab count labels ────────────────────────────────────── */
const updateTabCounts = () => {
  document.querySelectorAll('#reservationTabs .nav-link').forEach(btn => {
    const role  = btn.dataset.role;
    const list  = role === 'buyer' ? buyerReservations : sellerReservations;
    const active = list.filter(r => r.status === 'pending' || r.status === 'confirmed').length;

    btn.innerHTML = `
      ${role === 'buyer' ? 'As Buyer' : 'As Seller'}
      ${active > 0 ? `<span class="badge ms-1" style="background:var(--color-error);color:#fff;font-size:.62rem;">${active}</span>` : ''}
    `;
  });
};

/* ── Render the active tab ───────────────────────────────── */
const renderActiveTab = () => {
  const container = $('reservationsContainer');
  if (!container) return;

  const list = activeRole === 'buyer' ? buyerReservations : sellerReservations;

  if (list.length === 0) {
    container.innerHTML = renderEmptyState(activeRole);
    return;
  }

  // Group by status for better UX
  const groups = {
    pending:   list.filter(r => r.status === 'pending'),
    confirmed: list.filter(r => r.status === 'confirmed'),
    completed: list.filter(r => r.status === 'completed'),
    cancelled: list.filter(r => r.status === 'cancelled'),
  };

  let html = '';

  // Show active statuses first
  ['pending', 'confirmed', 'completed', 'cancelled'].forEach(status => {
    if (groups[status].length === 0) return;

    const cfg = STATUS_CONFIG[status];
    html += `
      <div class="mb-4">
        <div style="
          display:flex; align-items:center; gap:.6rem;
          margin-bottom:.85rem;
        ">
          <i class="bi ${cfg.icon}" style="color:${
            status === 'pending'   ? 'var(--color-warning)' :
            status === 'confirmed' ? 'var(--color-info)'    :
            status === 'completed' ? 'var(--color-success)' :
                                     'var(--gray-400)'
          };"></i>
          <h6 style="margin:0;font-weight:700;font-size:var(--text-sm);">
            ${cfg.label}
            <span style="color:var(--gray-400);font-weight:500;margin-left:.3rem;">
              (${groups[status].length})
            </span>
          </h6>
        </div>
        ${groups[status].map(r => renderReservationCard(r, activeRole)).join('')}
      </div>
    `;
  });

  container.innerHTML = html;
};

/* ── Reservation card ────────────────────────────────────── */
const renderReservationCard = (r, role) => {
  const cfg     = STATUS_CONFIG[r.status] || STATUS_CONFIG.pending;
  const imgSrc  = r.product_image || '/assets/images/placeholder.svg';
  const price   = isFree(r.product_listing_type)
    ? `<span style="color:var(--color-success);font-weight:700;">Free</span>`
    : `<span style="font-weight:700;font-family:var(--font-heading);">₹${Number(r.product_price).toLocaleString('en-IN')}</span>`;

  const otherParty = role === 'buyer'
    ? { label: 'Seller', name: r.seller_name, avatar: r.seller_avatar, phone: r.seller_phone }
    : { label: 'Buyer',  name: r.buyer_name,  avatar: r.buyer_avatar,  phone: r.buyer_phone  };

  const avatarHTML = otherParty.avatar
    ? `<img src="${otherParty.avatar}" alt="${otherParty.name}"
           style="width:32px;height:32px;border-radius:50%;object-fit:cover;border:2px solid var(--gray-200);"/>`
    : `<div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,var(--accent-400),var(--accent-500));display:flex;align-items:center;justify-content:center;font-weight:800;font-size:.75rem;color:var(--primary-900);">${otherParty.name?.charAt(0) || '?'}</div>`;

  // Build action buttons based on role and status
  const actions = buildActionButtons(r, role);

  return `
    <div class="reservation-card" id="resCard_${r.id}">

      <!-- Header -->
      <div class="reservation-header">
        <div style="display:flex;align-items:center;gap:.65rem;">
          <img src="${imgSrc}" alt="${r.product_title}"
               style="width:44px;height:38px;border-radius:var(--radius-sm);object-fit:cover;flex-shrink:0;"
               onerror="this.src='/assets/images/placeholder.svg'"/>
          <div>
            <a href="/pages/product-detail.html?id=${r.product_id}"
               style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);display:block;
                      white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:260px;">
              ${r.product_title}
            </a>
            <div style="font-size:var(--text-xs);color:var(--gray-400);">
              <span class="badge" style="background:var(--gray-100);color:var(--gray-600);font-size:.62rem;">
                ${TYPE_LABEL[r.product_listing_type] || r.product_listing_type}
              </span>
              <span style="margin-left:.4rem;">${price}</span>
            </div>
          </div>
        </div>
        <span class="badge ${cfg.class}">
          <i class="bi ${cfg.icon} me-1"></i>${cfg.label}
        </span>
      </div>

      <!-- Body -->
      <div class="reservation-body">
        <div class="row g-3">

          <!-- Pickup details -->
          <div class="col-md-6">
            <div style="background:var(--gray-50);border-radius:var(--radius-md);padding:.85rem 1rem;border:1px solid var(--gray-200);">
              <div style="font-size:var(--text-xs);font-weight:700;color:var(--gray-500);text-transform:uppercase;letter-spacing:.6px;margin-bottom:.6rem;">
                <i class="bi bi-geo-alt me-1"></i>Pickup Details
              </div>
              <div style="font-size:var(--text-sm);color:var(--gray-700);margin-bottom:.3rem;">
                <i class="bi bi-pin-map me-1 text-muted"></i>
                <strong>${r.pickup_location || 'Location TBD'}</strong>
              </div>
              <div style="font-size:var(--text-sm);color:var(--gray-600);">
                <i class="bi bi-calendar3 me-1 text-muted"></i>
                ${formatPickupDate(r.pickup_date)}
              </div>
              <div style="font-size:var(--text-sm);color:var(--gray-600);margin-top:.15rem;">
                <i class="bi bi-clock me-1 text-muted"></i>
                ${formatPickupTime(r.pickup_time)}
              </div>
            </div>
          </div>

          <!-- Other party info -->
          <div class="col-md-6">
            <div style="background:var(--gray-50);border-radius:var(--radius-md);padding:.85rem 1rem;border:1px solid var(--gray-200);">
              <div style="font-size:var(--text-xs);font-weight:700;color:var(--gray-500);text-transform:uppercase;letter-spacing:.6px;margin-bottom:.6rem;">
                <i class="bi bi-person me-1"></i>${otherParty.label}
              </div>
              <div style="display:flex;align-items:center;gap:.6rem;margin-bottom:.5rem;">
                ${avatarHTML}
                <div>
                  <div style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);">${otherParty.name}</div>
                  ${otherParty.phone
                    ? `<div style="font-size:var(--text-xs);color:var(--gray-400);">
                         <i class="bi bi-phone me-1"></i>${otherParty.phone}
                       </div>`
                    : '<div style="font-size:var(--text-xs);color:var(--gray-400);">No phone listed</div>'
                  }
                </div>
              </div>
              <a href="/pages/chat.html?conv=${role === 'buyer' ? r.seller_id : r.buyer_id}&product=${r.product_id}"
                 class="btn btn-outline-primary btn-sm w-100" style="font-size:var(--text-xs);">
                <i class="bi bi-chat-dots me-1"></i>Message ${otherParty.label}
              </a>
            </div>
          </div>

          <!-- Notes -->
          ${r.notes ? `
            <div class="col-12">
              <div style="background:#ebf8ff;border-left:4px solid #63b3ed;border-radius:var(--radius-sm);padding:.7rem 1rem;">
                <div style="font-size:var(--text-xs);font-weight:700;color:#2c5282;margin-bottom:.2rem;">Notes</div>
                <div style="font-size:var(--text-sm);color:#2c5282;">${r.notes}</div>
              </div>
            </div>
          ` : ''}

        </div>
      </div>

      <!-- Footer with actions -->
      ${actions ? `
        <div class="reservation-footer">
          <div style="font-size:var(--text-xs);color:var(--gray-400);margin-right:auto;">
            <i class="bi bi-clock-history me-1"></i>
            Requested ${window.timeAgo ? window.timeAgo(r.created_at) : new Date(r.created_at).toLocaleDateString()}
          </div>
          ${actions}
        </div>
      ` : `
        <div style="padding:.6rem 1.25rem;border-top:1px solid var(--gray-100);">
          <div style="font-size:var(--text-xs);color:var(--gray-400);">
            <i class="bi bi-clock-history me-1"></i>
            Requested ${window.timeAgo ? window.timeAgo(r.created_at) : new Date(r.created_at).toLocaleDateString()}
          </div>
        </div>
      `}

    </div>
  `;
};

/* ── Build action buttons per role + status ──────────────── */
const buildActionButtons = (r, role) => {
  const btns = [];

  if (role === 'seller') {
    if (r.status === 'pending') {
      btns.push(`
        <button class="btn btn-primary btn-sm" onclick="confirmReservation(${r.id})">
          <i class="bi bi-check-lg me-1"></i>Confirm Pickup
        </button>
        <button class="btn btn-outline-secondary btn-sm" onclick="openPickupModal(${r.id})">
          <i class="bi bi-pencil me-1"></i>Edit Details
        </button>
        <button class="btn btn-outline-danger btn-sm" onclick="cancelReservation(${r.id}, 'seller')">
          <i class="bi bi-x-lg me-1"></i>Decline
        </button>
      `);
    }
    if (r.status === 'confirmed') {
      btns.push(`
        <button class="btn btn-accent btn-sm" onclick="completeReservation(${r.id})">
          <i class="bi bi-bag-check me-1"></i>Mark as Completed
        </button>
        <button class="btn btn-outline-secondary btn-sm" onclick="openPickupModal(${r.id})">
          <i class="bi bi-pencil me-1"></i>Edit Details
        </button>
        <button class="btn btn-outline-danger btn-sm" onclick="cancelReservation(${r.id}, 'seller')">
          <i class="bi bi-x-lg me-1"></i>Cancel
        </button>
      `);
    }
  }

  if (role === 'buyer') {
    if (r.status === 'pending') {
      btns.push(`
        <button class="btn btn-outline-danger btn-sm" onclick="cancelReservation(${r.id}, 'buyer')">
          <i class="bi bi-x-lg me-1"></i>Cancel Request
        </button>
      `);
    }
    if (r.status === 'confirmed') {
      btns.push(`
        <div style="background:var(--color-success-light);color:#14532d;border-radius:var(--radius-sm);padding:.45rem .85rem;font-size:var(--text-xs);font-weight:600;">
          <i class="bi bi-check-circle-fill me-1"></i>
          Confirmed — meet the seller at the agreed pickup point and pay cash.
        </div>
      `);
    }
    if (r.status === 'completed') {
      btns.push(`
        <a href="/pages/product-detail.html?id=${r.product_id}#reviewFormCollapse"
           class="btn btn-outline-primary btn-sm">
          <i class="bi bi-star me-1"></i>Leave a Review
        </a>
      `);
    }
  }

  return btns.join('');
};

/* ── Empty state ─────────────────────────────────────────── */
const renderEmptyState = (role) => `
  <div class="empty-state">
    <i class="bi bi-calendar-x empty-state-icon"></i>
    <h5>${role === 'buyer' ? "You haven't reserved anything yet" : "No reservation requests yet"}</h5>
    <p>${role === 'buyer'
      ? 'Browse listings and reserve items you want to buy or rent from other students.'
      : 'When students request to reserve your listings, they will appear here.'
    }</p>
    <a href="/pages/products.html" class="btn btn-accent btn-sm">
      <i class="bi bi-grid me-1"></i>${role === 'buyer' ? 'Browse Listings' : 'View My Listings'}
    </a>
  </div>
`;

/* ═══════════════════════════════════════════════════════════
   ACTION HANDLERS
═══════════════════════════════════════════════════════════ */

/* ── Confirm reservation (seller) ────────────────────────── */
window.confirmReservation = async (reservationId) => {
  const confirmed = await showConfirmDialog(
    'Confirm Reservation',
    'Confirm this pickup request? The buyer will be notified with the pickup details.',
    'Confirm Pickup',
    'btn-primary'
  );
  if (!confirmed) return;

  try {
    setCardLoading(reservationId, true);
    const data = await API.patch(`/reservations/${reservationId}/confirm`);

    updateLocalReservation(data.data.reservation);
    renderActiveTab();

    showToast('success', 'Confirmed!', 'Reservation confirmed. The buyer has been notified.');
  } catch (err) {
    showToast('error', 'Error', err.message || 'Could not confirm reservation.');
  } finally {
    setCardLoading(reservationId, false);
  }
};

/* ── Complete reservation (seller) ───────────────────────── */
window.completeReservation = async (reservationId) => {
  const confirmed = await showConfirmDialog(
    'Mark as Completed',
    'Mark this reservation as completed? This confirms the item was handed over and payment received. A transaction record will be created.',
    'Mark Complete',
    'btn-accent'
  );
  if (!confirmed) return;

  try {
    setCardLoading(reservationId, true);
    const data = await API.patch(`/reservations/${reservationId}/complete`);

    updateLocalReservation(data.data.reservation);
    renderActiveTab();

    showToast('success', 'Completed!', 'Transaction recorded successfully.');
  } catch (err) {
    showToast('error', 'Error', err.message || 'Could not complete reservation.');
  } finally {
    setCardLoading(reservationId, false);
  }
};

/* ── Cancel reservation (buyer or seller) ────────────────── */
window.cancelReservation = async (reservationId, role) => {
  const label = role === 'seller' ? 'Decline' : 'Cancel';
  const confirmed = await showConfirmDialog(
    `${label} Reservation`,
    `Are you sure you want to ${label.toLowerCase()} this reservation? The other party will be notified.`,
    label,
    'btn-danger'
  );
  if (!confirmed) return;

  try {
    setCardLoading(reservationId, true);
    const data = await API.patch(`/reservations/${reservationId}/cancel`);

    updateLocalReservation(data.data.reservation);
    renderActiveTab();
    updateTabCounts();

    showToast('info', 'Cancelled', 'Reservation has been cancelled.');
  } catch (err) {
    showToast('error', 'Error', err.message || 'Could not cancel reservation.');
  } finally {
    setCardLoading(reservationId, false);
  }
};

/* ── Open pickup edit modal (seller) ─────────────────────── */
window.openPickupModal = (reservationId) => {
  const list = activeRole === 'buyer' ? buyerReservations : sellerReservations;
  const r    = list.find(item => item.id === reservationId);
  if (!r) return;

  const existing = document.getElementById('pickupEditModal');
  if (existing) existing.remove();

  const today = new Date().toISOString().split('T')[0];

  const modal = document.createElement('div');
  modal.id        = 'pickupEditModal';
  modal.className = 'modal fade';
  modal.setAttribute('tabindex', '-1');
  modal.innerHTML = `
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title"><i class="bi bi-pencil me-2"></i>Edit Pickup Details</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body">
          <div id="pickupModalAlert" style="display:none;margin-bottom:1rem;padding:.75rem 1rem;border-radius:var(--radius-md);font-size:var(--text-sm);"></div>
          <div style="background:var(--gray-50);border-radius:var(--radius-md);padding:.75rem 1rem;margin-bottom:1.25rem;border:1px solid var(--gray-200);">
            <div style="font-size:var(--text-xs);color:var(--gray-400);margin-bottom:.2rem;">Item</div>
            <div style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);">${r.product_title}</div>
            <div style="font-size:var(--text-xs);color:var(--gray-500);">Buyer: ${r.buyer_name}</div>
          </div>
          <div class="row g-3">
            <div class="col-12">
              <label class="form-label">Pickup Location <span style="color:var(--color-error);">*</span></label>
              <input type="text" class="form-control" id="editPickupLocation"
                     value="${r.pickup_location || ''}"
                     placeholder="e.g. DTU Library entrance, Gate 2"/>
            </div>
            <div class="col-6">
              <label class="form-label">Date <span style="color:var(--color-error);">*</span></label>
              <input type="date" class="form-control" id="editPickupDate"
                     value="${r.pickup_date ? r.pickup_date.split('T')[0] : ''}"
                     min="${today}"/>
            </div>
            <div class="col-6">
              <label class="form-label">Time <span style="color:var(--color-error);">*</span></label>
              <input type="time" class="form-control" id="editPickupTime"
                     value="${r.pickup_time ? r.pickup_time.slice(0,5) : ''}"/>
            </div>
            <div class="col-12">
              <label class="form-label">Notes <span style="color:var(--gray-400);font-weight:400;">(optional)</span></label>
              <textarea class="form-control" id="editPickupNotes" rows="2"
                        placeholder="Any special instructions...">${r.notes || ''}</textarea>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
          <button class="btn btn-primary" id="savePickupBtn"
                  onclick="savePickupDetails(${reservationId})">
            <span id="savePickupBtnText"><i class="bi bi-check-lg me-1"></i>Save Changes</span>
            <span id="savePickupSpinner" class="spinner-border spinner-border-sm ms-1 d-none"></span>
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  new bootstrap.Modal(modal).show();
};

window.savePickupDetails = async (reservationId) => {
  const location = document.getElementById('editPickupLocation')?.value.trim();
  const date     = document.getElementById('editPickupDate')?.value;
  const time     = document.getElementById('editPickupTime')?.value;
  const notes    = document.getElementById('editPickupNotes')?.value.trim();

  const alertEl = document.getElementById('pickupModalAlert');
  const showAlert = (msg) => {
    if (!alertEl) return;
    alertEl.style.display    = 'block';
    alertEl.style.background = 'var(--color-error-light)';
    alertEl.style.color      = '#7f1d1d';
    alertEl.textContent      = msg;
  };

  if (!location) return showAlert('Pickup location is required.');
  if (!date)     return showAlert('Pickup date is required.');
  if (!time)     return showAlert('Pickup time is required.');

  const btn = document.getElementById('savePickupBtn');
  const txt = document.getElementById('savePickupBtnText');
  const spn = document.getElementById('savePickupSpinner');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.textContent = 'Saving...';

  try {
    const data = await API.patch(`/reservations/${reservationId}/pickup`, {
      pickup_location: location,
      pickup_date:     date,
      pickup_time:     time,
      notes:           notes || null,
    });

    bootstrap.Modal.getInstance(document.getElementById('pickupEditModal'))?.hide();

    updateLocalReservation(data.data.reservation);
    renderActiveTab();

    showToast('success', 'Updated!', 'Pickup details saved. Buyer has been notified.');
  } catch (err) {
    showAlert(err.message || 'Could not save pickup details.');
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = '<i class="bi bi-check-lg me-1"></i>Save Changes';
  }
};

/* ═══════════════════════════════════════════════════════════
   UTILITIES
═══════════════════════════════════════════════════════════ */

/* ── Update a single reservation in local state ──────────── */
const updateLocalReservation = (updated) => {
  const updateList = (list) => list.map(r => r.id === updated.id ? { ...r, ...updated } : r);
  buyerReservations  = updateList(buyerReservations);
  sellerReservations = updateList(sellerReservations);
};

/* ── Set a card's loading visual ─────────────────────────── */
const setCardLoading = (reservationId, loading) => {
  const card = $(`resCard_${reservationId}`);
  if (!card) return;
  card.style.opacity        = loading ? '.6' : '1';
  card.style.pointerEvents  = loading ? 'none' : '';
};

/* ── Generic confirm dialog (returns Promise<boolean>) ────── */
const showConfirmDialog = (title, body, confirmLabel, confirmClass = 'btn-primary') => {
  return new Promise((resolve) => {
    const existing = document.getElementById('genericConfirmModal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id        = 'genericConfirmModal';
    modal.className = 'modal fade';
    modal.setAttribute('tabindex', '-1');
    modal.innerHTML = `
      <div class="modal-dialog modal-dialog-centered modal-sm">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" style="font-size:var(--text-base);">${title}</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <p style="font-size:var(--text-sm);color:var(--gray-600);margin:0;">${body}</p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline-secondary btn-sm" id="confirmModalNo" data-bs-dismiss="modal">No, Go Back</button>
            <button class="btn ${confirmClass} btn-sm" id="confirmModalYes">${confirmLabel}</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    const bsModal = new bootstrap.Modal(modal);
    bsModal.show();

    document.getElementById('confirmModalYes').addEventListener('click', () => {
      bsModal.hide();
      resolve(true);
    });

    modal.addEventListener('hidden.bs.modal', () => {
      resolve(false);
      modal.remove();
    });

    document.getElementById('confirmModalNo').addEventListener('click', () => {
      bsModal.hide();
    });
  });
};

/* ── Boot ────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', init);