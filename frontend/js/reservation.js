document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.includes('reservations.html')) return;
  API.requireAuth();
  loadReservations();
});

let currentTab = 'buyer';

const loadReservations = async () => {
  const container = document.getElementById('reservationsContainer');
  if (!container) return;

  container.innerHTML = `<div class="text-center py-5"><div class="spinner-border" style="color:var(--accent-500);"></div></div>`;

  try {
    const [buyerRes, sellerRes] = await Promise.all([
      API.get('/reservations/buyer'),
      API.get('/reservations/seller'),
    ]);
    const buyerReservations  = buyerRes?.data?.reservations  || [];
    const sellerReservations = sellerRes?.data?.reservations || [];

    const statusLabel = { pending:'Pending', confirmed:'Confirmed', completed:'Completed', cancelled:'Cancelled' };
    const statusClass = { pending:'badge-pending', confirmed:'badge-confirmed', completed:'badge-completed', cancelled:'badge-cancelled' };

    const renderCard = (r, role) => {
      const other     = role === 'buyer' ? r.seller_name : r.buyer_name;
      const otherAv   = role === 'buyer' ? r.seller_avatar : r.buyer_avatar;
      const otherPhone= role === 'buyer' ? r.seller_phone  : r.buyer_phone;
      const otherInit = other ? other.charAt(0).toUpperCase() : '?';
      const avatarHTML = otherAv
        ? `<img src="${otherAv}" alt="${other}" style="width:40px;height:40px;border-radius:50%;object-fit:cover;border:2px solid var(--accent-500);flex-shrink:0;"/>`
        : `<div style="width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,var(--accent-500),var(--accent-600));display:flex;align-items:center;justify-content:center;font-weight:800;color:var(--primary-900);font-size:1rem;flex-shrink:0;">${otherInit}</div>`;

      return `
        <div class="reservation-card">
          <div class="reservation-header">
            <div style="display:flex;align-items:center;gap:.6rem;">
              ${avatarHTML}
              <div>
                <div style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);">${other}</div>
                <div style="font-size:var(--text-xs);color:var(--gray-400);">${role === 'buyer' ? 'Seller' : 'Buyer'}${otherPhone ? ` · ${otherPhone}` : ''}</div>
              </div>
            </div>
            <span class="badge ${statusClass[r.status]||''}">${statusLabel[r.status]||r.status}</span>
          </div>
          <div class="reservation-body">
            <div style="display:flex;align-items:center;gap:.75rem;margin-bottom:.85rem;">
              <img src="${r.product_image || '/assets/images/placeholder.svg'}" alt="${r.product_title}"
                   style="width:56px;height:48px;border-radius:var(--radius-sm);object-fit:cover;flex-shrink:0;"
                   onerror="this.src='/assets/images/placeholder.svg'"/>
              <div>
                <div style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);">${r.product_title}</div>
                <div style="font-size:var(--text-xs);color:var(--gray-500);">${r.product_listing_type === 'donate' ? 'Free' : r.product_listing_type === 'exchange' ? 'Exchange' : `₹${Number(r.product_price||0).toLocaleString('en-IN')}`}</div>
              </div>
            </div>
            <div class="row g-2">
              <div class="col-sm-4">
                <div style="font-size:var(--text-xs);color:var(--gray-400);">Pickup Location</div>
                <div style="font-size:var(--text-sm);font-weight:600;color:var(--gray-700);">${r.pickup_location}</div>
              </div>
              <div class="col-sm-4">
                <div style="font-size:var(--text-xs);color:var(--gray-400);">Date</div>
                <div style="font-size:var(--text-sm);font-weight:600;color:var(--gray-700);">${r.pickup_date ? new Date(r.pickup_date).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }) : '—'}</div>
              </div>
              <div class="col-sm-4">
                <div style="font-size:var(--text-xs);color:var(--gray-400);">Time</div>
                <div style="font-size:var(--text-sm);font-weight:600;color:var(--gray-700);">${r.pickup_time || '—'}</div>
              </div>
            </div>
            ${r.notes ? `<div style="background:var(--gray-50);border-radius:var(--radius-sm);padding:.65rem .85rem;margin-top:.75rem;font-size:var(--text-xs);color:var(--gray-600);">${r.notes}</div>` : ''}
          </div>
          <div class="reservation-footer">
            ${role === 'seller' && r.status === 'pending'   ? `<button class="btn btn-success btn-sm" onclick="confirmRes(${r.id})"><i class="bi bi-check me-1"></i>Confirm</button>` : ''}
            ${role === 'seller' && r.status === 'confirmed' ? `<button class="btn btn-primary btn-sm" onclick="completeRes(${r.id})"><i class="bi bi-check-circle me-1"></i>Mark Complete</button>` : ''}
            ${['pending','confirmed'].includes(r.status) ? `<button class="btn btn-outline-danger btn-sm" onclick="cancelRes(${r.id})"><i class="bi bi-x me-1"></i>Cancel</button>` : ''}
            <a href="/pages/chat.html?seller=${role==='buyer'?r.seller_id:r.buyer_id}&product=${r.product_id}" class="btn btn-outline-primary btn-sm"><i class="bi bi-chat-dots me-1"></i>Message</a>
            <a href="/pages/product-detail.html?id=${r.product_id}" class="btn btn-outline-secondary btn-sm"><i class="bi bi-eye me-1"></i>View</a>
          </div>
        </div>
      `;
    };

    container.innerHTML = `
      <div class="d-flex gap-2 mb-3 flex-wrap">
        <button class="btn ${currentTab==='buyer'?'btn-primary':'btn-outline-secondary'} btn-sm" onclick="switchResTab('buyer')">
          <i class="bi bi-bag me-1"></i>I'm Buying (${buyerReservations.length})
        </button>
        <button class="btn ${currentTab==='seller'?'btn-primary':'btn-outline-secondary'} btn-sm" onclick="switchResTab('seller')">
          <i class="bi bi-tags me-1"></i>I'm Selling (${sellerReservations.length})
        </button>
      </div>

      <div id="resTabBuyer" ${currentTab!=='buyer'?'style="display:none;"':''}>
        ${buyerReservations.length === 0
          ? `<div class="empty-state" style="padding:3rem 1rem;"><i class="bi bi-calendar-x empty-state-icon"></i><h5>No reservations yet</h5><p>Browse listings and reserve items you like.</p><a href="/pages/products.html" class="btn btn-accent btn-sm">Browse Listings</a></div>`
          : buyerReservations.map(r => renderCard(r, 'buyer')).join('')
        }
      </div>

      <div id="resTabSeller" ${currentTab!=='seller'?'style="display:none;"':''}>
        ${sellerReservations.length === 0
          ? `<div class="empty-state" style="padding:3rem 1rem;"><i class="bi bi-calendar-x empty-state-icon"></i><h5>No reservations for your listings</h5><p>When buyers reserve your items, they'll appear here.</p></div>`
          : sellerReservations.map(r => renderCard(r, 'seller')).join('')
        }
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><i class="bi bi-exclamation-circle empty-state-icon"></i><h5>Error</h5><p>${err.message}</p><button class="btn btn-primary btn-sm" onclick="loadReservations()">Retry</button></div>`;
  }
};

window.switchResTab = (tab) => {
  currentTab = tab;
  document.getElementById('resTabBuyer')?.style.setProperty('display', tab === 'buyer' ? '' : 'none');
  document.getElementById('resTabSeller')?.style.setProperty('display', tab === 'seller' ? '' : 'none');
};

window.confirmRes = async (id) => {
  if (!confirm('Confirm this reservation? The buyer will be notified.')) return;
  try { await API.patch(`/reservations/${id}/confirm`); showToast('success', 'Confirmed!', 'Reservation confirmed.'); loadReservations(); }
  catch (err) { showToast('error', 'Error', err.message); }
};

window.completeRes = async (id) => {
  if (!confirm('Mark this reservation as complete? Payment should have been received.')) return;
  try { await API.patch(`/reservations/${id}/complete`); showToast('success', 'Complete!', 'Transaction recorded.'); loadReservations(); }
  catch (err) { showToast('error', 'Error', err.message); }
};

window.cancelRes = async (id) => {
  if (!confirm('Cancel this reservation?')) return;
  try { await API.patch(`/reservations/${id}/cancel`); showToast('info', 'Cancelled', 'Reservation cancelled.'); loadReservations(); }
  catch (err) { showToast('error', 'Error', err.message); }
};