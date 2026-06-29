/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Reservations Page
   Complete rewrite — robust and defensive
═══════════════════════════════════════════════════════════ */

let resCurrentTab = 'buyer';

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.includes('reservations.html')) return;
  API.requireAuth();
  loadReservations();
});

/* ── Load ────────────────────────────────────────────────── */
const loadReservations = async () => {
  const container = document.getElementById('reservationsContainer');
  if (!container) {
    console.error('[Reservations] #reservationsContainer not found');
    return;
  }

  container.innerHTML = `
    <div class="text-center py-5">
      <div class="spinner-border" style="color:var(--accent-500);"></div>
      <p style="margin-top:1rem;color:var(--gray-400);font-size:var(--text-sm);">
        Loading your reservations…
      </p>
    </div>
  `;

  let buyerList  = [];
  let sellerList = [];
  let hasError   = false;
  let errorMsg   = '';

  // Load buyer reservations
  try {
    const res = await API.get('/reservations/buyer');
    buyerList = (res && res.data && res.data.reservations)
      ? res.data.reservations
      : [];
    console.log('[Reservations] Buyer reservations loaded:', buyerList.length);
  } catch (err) {
    console.error('[Reservations] Buyer error:', err);
    hasError = true;
    errorMsg = err.message || 'Unknown error';
  }

  // Load seller reservations
  try {
    const res = await API.get('/reservations/seller');
    sellerList = (res && res.data && res.data.reservations)
      ? res.data.reservations
      : [];
    console.log('[Reservations] Seller reservations loaded:', sellerList.length);
  } catch (err) {
    console.error('[Reservations] Seller error:', err);
    hasError = true;
    errorMsg = err.message || 'Unknown error';
  }

  if (hasError && buyerList.length === 0 && sellerList.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="bi bi-exclamation-circle empty-state-icon"></i>
        <h5>Could not load reservations</h5>
        <p>${errorMsg}</p>
        <button class="btn btn-primary btn-sm" onclick="loadReservations()">
          <i class="bi bi-arrow-clockwise me-1"></i>Try Again
        </button>
      </div>
    `;
    return;
  }

  renderReservationTabs(container, buyerList, sellerList);
};

/* ── Render ──────────────────────────────────────────────── */
const renderReservationTabs = (container, buyerList, sellerList) => {
  container.innerHTML = `
    <div class="d-flex gap-2 mb-4 flex-wrap">
      <button id="rTabBuyerBtn"
              class="btn btn-sm ${resCurrentTab === 'buyer' ? 'btn-primary' : 'btn-outline-secondary'}"
              onclick="rSwitchTab('buyer')">
        <i class="bi bi-bag me-1"></i>I'm Buying (${buyerList.length})
      </button>
      <button id="rTabSellerBtn"
              class="btn btn-sm ${resCurrentTab === 'seller' ? 'btn-primary' : 'btn-outline-secondary'}"
              onclick="rSwitchTab('seller')">
        <i class="bi bi-tags me-1"></i>I'm Selling (${sellerList.length})
      </button>
    </div>

    <div id="rTabBuyer" ${resCurrentTab !== 'buyer' ? 'style="display:none;"' : ''}>
      ${buyerList.length === 0
        ? `<div class="empty-state" style="padding:3rem 1rem;">
             <i class="bi bi-calendar-x empty-state-icon"></i>
             <h5>No reservations as buyer</h5>
             <p>Browse listings and reserve items you want.</p>
             <a href="/pages/products.html" class="btn btn-accent btn-sm">Browse Listings</a>
           </div>`
        : buyerList.map(r => renderResCard(r, 'buyer')).join('')}
    </div>

    <div id="rTabSeller" ${resCurrentTab !== 'seller' ? 'style="display:none;"' : ''}>
      ${sellerList.length === 0
        ? `<div class="empty-state" style="padding:3rem 1rem;">
             <i class="bi bi-calendar-x empty-state-icon"></i>
             <h5>No reservations for your listings</h5>
             <p>When buyers reserve your items they will appear here.</p>
           </div>`
        : sellerList.map(r => renderResCard(r, 'seller')).join('')}
    </div>
  `;
};

/* ── Single reservation card ─────────────────────────────── */
const renderResCard = (r, role) => {
  if (!r) return '';

  const statusClass = {
    pending:   'badge-pending',
    confirmed: 'badge-confirmed',
    completed: 'badge-completed',
    cancelled: 'badge-cancelled',
  };
  const statusLabel = {
    pending: 'Pending', confirmed: 'Confirmed',
    completed: 'Completed', cancelled: 'Cancelled',
  };

  const otherName  = role === 'buyer'
    ? (r.seller_name  || 'Seller')
    : (r.buyer_name   || 'Buyer');
  const otherAv    = role === 'buyer' ? r.seller_avatar : r.buyer_avatar;
  const otherPhone = role === 'buyer' ? r.seller_phone  : r.buyer_phone;
  const otherOther = role === 'buyer' ? r.seller_id     : r.buyer_id;
  const init       = otherName.charAt(0).toUpperCase();

  const avatarHTML = otherAv
    ? `<img src="${otherAv}" alt="${otherName}"
            style="width:42px;height:42px;border-radius:50%;object-fit:cover;
                   border:2px solid var(--accent-500);flex-shrink:0;"
            onerror="this.style.display='none'"/>`
    : `<div style="width:42px;height:42px;border-radius:50%;flex-shrink:0;
                   background:linear-gradient(135deg,var(--accent-500),var(--accent-600));
                   display:flex;align-items:center;justify-content:center;
                   font-weight:800;color:var(--primary-900);font-size:1rem;">
         ${init}
       </div>`;

  const productImg   = r.product_image || '/assets/images/placeholder.svg';
  const productTitle = r.product_title || 'Item';
  const productPrice = r.product_listing_type === 'donate'
    ? 'Free'
    : r.product_listing_type === 'exchange'
    ? 'Exchange'
    : `₹${Number(r.product_price || 0).toLocaleString('en-IN')}`;

  const pickupDate = r.pickup_date
    ? new Date(r.pickup_date).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric',
      })
    : 'Not set';

  const statusCls = statusClass[r.status]  || 'badge-pending';
  const statusLbl = statusLabel[r.status]  || r.status;

  const canConfirm = role === 'seller' && r.status === 'pending';
  const canComplete= role === 'seller' && r.status === 'confirmed';
  const canCancel  = r.status === 'pending' || r.status === 'confirmed';

  return `
    <div class="reservation-card">
      <div class="reservation-header">
        <div style="display:flex;align-items:center;gap:.75rem;">
          ${avatarHTML}
          <div>
            <div style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);">
              ${otherName}
            </div>
            <div style="font-size:var(--text-xs);color:var(--gray-400);">
              ${role === 'buyer' ? 'Seller' : 'Buyer'}
              ${otherPhone ? ` · ${otherPhone}` : ''}
            </div>
          </div>
        </div>
        <span class="badge ${statusCls}" style="font-size:.7rem;">
          ${statusLbl}
        </span>
      </div>

      <div class="reservation-body">
        <div style="display:flex;align-items:center;gap:.75rem;margin-bottom:1rem;">
          <img src="${productImg}" alt="${productTitle}"
               style="width:60px;height:50px;border-radius:var(--radius-sm);
                      object-fit:cover;flex-shrink:0;"
               onerror="this.src='/assets/images/placeholder.svg'"/>
          <div>
            <div style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);">
              ${productTitle}
            </div>
            <div style="font-size:var(--text-xs);color:var(--gray-500);">
              ${productPrice}
            </div>
          </div>
        </div>

        <div class="row g-2">
          <div class="col-sm-4">
            <div style="font-size:var(--text-xs);color:var(--gray-400);margin-bottom:.2rem;">
              Pickup Location
            </div>
            <div style="font-size:var(--text-sm);font-weight:600;color:var(--gray-700);">
              ${r.pickup_location || 'Not specified'}
            </div>
          </div>
          <div class="col-sm-4">
            <div style="font-size:var(--text-xs);color:var(--gray-400);margin-bottom:.2rem;">
              Date
            </div>
            <div style="font-size:var(--text-sm);font-weight:600;color:var(--gray-700);">
              ${pickupDate}
            </div>
          </div>
          <div class="col-sm-4">
            <div style="font-size:var(--text-xs);color:var(--gray-400);margin-bottom:.2rem;">
              Time
            </div>
            <div style="font-size:var(--text-sm);font-weight:600;color:var(--gray-700);">
              ${r.pickup_time || 'Not set'}
            </div>
          </div>
        </div>

        ${r.notes ? `
          <div style="background:var(--gray-50);border-radius:var(--radius-sm);
                      padding:.65rem .85rem;margin-top:.75rem;
                      font-size:var(--text-xs);color:var(--gray-600);">
            <i class="bi bi-chat-left-text me-1"></i>${r.notes}
          </div>` : ''}
      </div>

      <div class="reservation-footer">
        ${canConfirm ? `
          <button class="btn btn-success btn-sm" onclick="rConfirm(${r.id})">
            <i class="bi bi-check me-1"></i>Confirm
          </button>` : ''}
        ${canComplete ? `
          <button class="btn btn-primary btn-sm" onclick="rComplete(${r.id})">
            <i class="bi bi-check-circle me-1"></i>Mark Complete
          </button>` : ''}
        ${canCancel ? `
          <button class="btn btn-outline-danger btn-sm" onclick="rCancel(${r.id})">
            <i class="bi bi-x me-1"></i>Cancel
          </button>` : ''}
        <a href="/pages/chat.html?seller=${otherOther}&product=${r.product_id}"
           class="btn btn-outline-primary btn-sm">
          <i class="bi bi-chat-dots me-1"></i>Message
        </a>
        <a href="/pages/product-detail.html?id=${r.product_id}"
           class="btn btn-outline-secondary btn-sm">
          <i class="bi bi-eye me-1"></i>View Item
        </a>
      </div>
    </div>
  `;
};

/* ── Tab switch ──────────────────────────────────────────── */
window.rSwitchTab = (tab) => {
  resCurrentTab = tab;
  const bt = document.getElementById('rTabBuyer');
  const st = document.getElementById('rTabSeller');
  const bb = document.getElementById('rTabBuyerBtn');
  const sb = document.getElementById('rTabSellerBtn');
  if (bt) bt.style.display = tab === 'buyer'  ? '' : 'none';
  if (st) st.style.display = tab === 'seller' ? '' : 'none';
  if (bb) bb.className = `btn btn-sm ${tab === 'buyer'  ? 'btn-primary' : 'btn-outline-secondary'}`;
  if (sb) sb.className = `btn btn-sm ${tab === 'seller' ? 'btn-primary' : 'btn-outline-secondary'}`;
};

/* ── Actions ─────────────────────────────────────────────── */
window.rConfirm = async (id) => {
  if (!confirm('Confirm this reservation? The buyer will be notified.')) return;
  try {
    await API.patch(`/reservations/${id}/confirm`);
    showToast('success', 'Confirmed!', 'Buyer has been notified.');
    loadReservations();
  } catch (err) {
    showToast('error', 'Error', err.message);
  }
};

window.rComplete = async (id) => {
  if (!confirm('Mark as complete? Ensure you have received payment.')) return;
  try {
    await API.patch(`/reservations/${id}/complete`);
    showToast('success', 'Complete!', 'Transaction recorded.');
    loadReservations();
  } catch (err) {
    showToast('error', 'Error', err.message);
  }
};

window.rCancel = async (id) => {
  if (!confirm('Cancel this reservation?')) return;
  try {
    await API.patch(`/reservations/${id}/cancel`);
    showToast('info', 'Cancelled', 'Reservation cancelled.');
    loadReservations();
  } catch (err) {
    showToast('error', 'Error', err.message);
  }
};

// Keep old function names working too
window.confirmRes  = window.rConfirm;
window.completeRes = window.rComplete;
window.cancelRes   = window.rCancel;
window.switchResTab= window.rSwitchTab;