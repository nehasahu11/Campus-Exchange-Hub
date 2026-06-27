/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Donation Module
   Features:
     - Auto-enhances product-detail.html for donation listings
       (changes button label + opens donation-specific claim modal)
     - Browse donations page support (products.html?type=donate)
     - Donation history for profile.html
     - Donation stats for dashboard.html
     - Top donors community section
═══════════════════════════════════════════════════════════ */

/* ── Constants ───────────────────────────────────────────── */
const CLAIM_STATUS_LABELS = {
  pending:   { label: 'Claim Pending',   class: 'badge-pending',   icon: 'bi-clock'        },
  confirmed: { label: 'Claim Confirmed', class: 'badge-confirmed', icon: 'bi-check-circle' },
  completed: { label: 'Received',        class: 'badge-completed', icon: 'bi-gift'          },
  cancelled: { label: 'Cancelled',       class: 'badge-cancelled', icon: 'bi-x-circle'     },
};

/* ── Helpers ─────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);

const formatPickupDate = (dateStr) => {
  if (!dateStr) return 'TBD';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  });
};

const formatPickupTime = (timeStr) => {
  if (!timeStr) return 'TBD';
  const [h, m] = timeStr.split(':');
  const d      = new Date();
  d.setHours(parseInt(h), parseInt(m));
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
};

const avatarHTML = (name, url, size = 36) => {
  if (url) {
    return `<img src="${url}" alt="${name}"
                 style="width:${size}px;height:${size}px;border-radius:50%;
                        object-fit:cover;border:2px solid var(--gray-200);"
                 onerror="this.style.display='none'"/>`;
  }
  const initial = name ? name.charAt(0).toUpperCase() : '?';
  return `<div style="width:${size}px;height:${size}px;border-radius:50%;
                       background:linear-gradient(135deg,var(--accent-400),var(--accent-500));
                       display:flex;align-items:center;justify-content:center;
                       font-weight:800;font-size:${Math.round(size * 0.38)}px;
                       color:var(--primary-900);flex-shrink:0;">
            ${initial}
          </div>`;
};

/* ═══════════════════════════════════════════════════════════
   PRODUCT DETAIL PAGE — Donation Enhancement
   Uses MutationObserver to detect when the product is rendered.
   If the product is a donation type, patches the Reserve button
   to show "Claim This Item" and opens a donation-specific modal.
═══════════════════════════════════════════════════════════ */

const enhanceProductDetailForDonation = () => {
  const isProductDetailPage = window.location.pathname.includes('product-detail');
  if (!isProductDetailPage) return;

  // Observe the product detail container for content changes
  const container = $('productDetailContainer');
  if (!container) return;

  const observer = new MutationObserver(() => {
    // Check if a "Reserve" button is present and the listing type badge says "Free"
    const reserveBtn = document.getElementById('reserveBtn');
    const donationBadge = document.querySelector('.badge-donate');

    if (reserveBtn && donationBadge) {
      observer.disconnect(); // One-time enhancement

      // Get product ID from URL
      const productId = parseInt(new URLSearchParams(window.location.search).get('id'));

      // Replace button appearance and handler
      reserveBtn.innerHTML = `<i class="bi bi-gift me-2"></i>Claim This Item — Free`;
      reserveBtn.onclick   = (e) => {
        e.preventDefault();
        openDonationClaimModal(productId);
      };

      // If logged in, check existing claim status
      if (API.isLoggedIn() && productId) {
        checkAndUpdateClaimStatus(productId, reserveBtn);
      }
    }
  });

  observer.observe(container, { childList: true, subtree: true });
};

const checkAndUpdateClaimStatus = async (productId, btn) => {
  try {
    const data = await API.get(`/donations/check/${productId}`);
    if (data?.data?.has_claimed) {
      const status = data.data.claim_status;
      const cfg    = CLAIM_STATUS_LABELS[status] || CLAIM_STATUS_LABELS.pending;
      btn.disabled = true;
      btn.innerHTML = `<i class="bi ${cfg.icon} me-2"></i>${cfg.label}`;
      btn.style.opacity = '.75';

      // Show a helpful message below the button
      const actionsDiv = btn.closest('.product-actions');
      if (actionsDiv) {
        const existingInfo = actionsDiv.querySelector('.claim-status-info');
        if (!existingInfo) {
          const infoEl = document.createElement('div');
          infoEl.className = 'claim-status-info';
          infoEl.style.cssText = `
            background:var(--color-info-light);border-left:4px solid var(--color-info);
            border-radius:var(--radius-sm);padding:.65rem 1rem;
            font-size:var(--text-xs);color:#1e40af;line-height:1.6;
          `;
          infoEl.innerHTML = `
            <i class="bi bi-info-circle me-1"></i>
            You have claimed this item (${cfg.label}).
            <a href="/pages/reservations.html" style="color:var(--primary-700);font-weight:600;">
              View in Reservations →
            </a>
          `;
          actionsDiv.insertBefore(infoEl, btn.nextSibling);
        }
      }
    }
  } catch { /* Silent — claim check is non-critical */ }
};

/* ── Donation Claim Modal ────────────────────────────────── */
const openDonationClaimModal = (productId) => {
  if (!API.isLoggedIn()) {
    window.location.href = `/pages/login.html?redirect=${encodeURIComponent(window.location.href)}`;
    return;
  }

  const existing = document.getElementById('donationClaimModal');
  if (existing) existing.remove();

  const today = new Date().toISOString().split('T')[0];

  const modal = document.createElement('div');
  modal.id        = 'donationClaimModal';
  modal.className = 'modal fade';
  modal.setAttribute('tabindex', '-1');
  modal.innerHTML = `
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header" style="background:linear-gradient(135deg,var(--primary-900),var(--primary-700));">
          <h5 class="modal-title" style="color:var(--accent-500);">
            <i class="bi bi-gift-fill me-2"></i>Claim This Donation
          </h5>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>

        <div class="modal-body">

          <!-- Info banner -->
          <div style="
            background:linear-gradient(135deg,#f0fdf4,#dcfce7);
            border:1px solid #86efac; border-radius:var(--radius-md);
            padding:.85rem 1rem; margin-bottom:1.25rem;
            display:flex; gap:.65rem; align-items:flex-start;
          ">
            <i class="bi bi-gift-fill" style="color:var(--color-success);font-size:1.15rem;flex-shrink:0;margin-top:1px;"></i>
            <div>
              <div style="font-weight:700;font-size:var(--text-sm);color:#14532d;">
                This item is completely free!
              </div>
              <div style="font-size:var(--text-xs);color:#166534;margin-top:.2rem;line-height:1.6;">
                No payment required. Just arrange a time to pick it up from the donor.
              </div>
            </div>
          </div>

          <div id="claimModalAlert" style="display:none;margin-bottom:1rem;padding:.75rem 1rem;
               border-radius:var(--radius-md);font-size:var(--text-sm);"></div>

          <div class="row g-3">
            <div class="col-12">
              <label class="form-label">
                Preferred Pickup Location
                <span style="color:var(--gray-400);font-weight:400;">(optional)</span>
              </label>
              <div style="position:relative;">
                <i class="bi bi-geo-alt" style="position:absolute;top:50%;left:.9rem;
                   transform:translateY(-50%);color:var(--gray-400);pointer-events:none;"></i>
                <input type="text" class="form-control" id="claimPickupLocation"
                       placeholder="e.g. DTU Library entrance, Gate 2"
                       style="padding-left:2.4rem;" maxlength="200"/>
              </div>
              <div style="font-size:var(--text-xs);color:var(--gray-400);margin-top:.2rem;">
                Leave blank if you'd like to arrange via chat.
              </div>
            </div>

            <div class="col-6">
              <label class="form-label">
                Preferred Date
                <span style="color:var(--gray-400);font-weight:400;">(optional)</span>
              </label>
              <input type="date" class="form-control" id="claimPickupDate"
                     min="${today}"/>
            </div>

            <div class="col-6">
              <label class="form-label">
                Preferred Time
                <span style="color:var(--gray-400);font-weight:400;">(optional)</span>
              </label>
              <input type="time" class="form-control" id="claimPickupTime"/>
            </div>

            <div class="col-12">
              <label class="form-label">
                Message to Donor
                <span style="color:var(--gray-400);font-weight:400;">(optional)</span>
              </label>
              <textarea class="form-control" id="claimNotes" rows="2"
                        placeholder="Introduce yourself, explain why you need it, or ask any questions…"
                        maxlength="500"></textarea>
            </div>
          </div>

          <div style="
            background:#ebf8ff;border-left:4px solid #63b3ed;
            border-radius:var(--radius-sm);padding:.75rem 1rem;margin-top:1rem;
          ">
            <p style="margin:0;font-size:var(--text-xs);color:#2c5282;line-height:1.6;">
              <i class="bi bi-info-circle me-1"></i>
              The donor will be notified and can confirm or suggest a different time.
              You can also message them directly via the chat button on this page.
            </p>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
          <button class="btn btn-accent" id="submitClaimBtn"
                  onclick="submitDonationClaim(${productId})">
            <span id="submitClaimBtnText">
              <i class="bi bi-gift me-1"></i>Claim This Item
            </span>
            <span id="submitClaimSpinner" class="spinner-border spinner-border-sm ms-1 d-none"></span>
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  new bootstrap.Modal(modal).show();
};

window.submitDonationClaim = async (productId) => {
  const location = $('claimPickupLocation')?.value.trim() || null;
  const date     = $('claimPickupDate')?.value           || null;
  const time     = $('claimPickupTime')?.value           || null;
  const notes    = $('claimNotes')?.value.trim()         || null;

  const alertEl   = $('claimModalAlert');
  const showAlert = (msg) => {
    if (!alertEl) return;
    alertEl.style.display    = 'block';
    alertEl.style.background = 'var(--color-error-light)';
    alertEl.style.color      = '#7f1d1d';
    alertEl.style.borderLeft = '4px solid var(--color-error)';
    alertEl.textContent      = msg;
  };

  const btn = $('submitClaimBtn');
  const txt = $('submitClaimBtnText');
  const spn = $('submitClaimSpinner');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.textContent = 'Claiming…';

  try {
    await API.post('/donations/claim', {
      product_id:      productId,
      pickup_location: location,
      pickup_date:     date,
      pickup_time:     time,
      notes,
    });

    bootstrap.Modal.getInstance($('donationClaimModal'))?.hide();
    showToast('success', 'Claimed!', 'The donor has been notified. Check your reservations for updates.');

    // Update the "Claim" button on the page
    const reserveBtn = $('reserveBtn');
    if (reserveBtn) {
      reserveBtn.disabled  = true;
      reserveBtn.innerHTML = '<i class="bi bi-clock me-2"></i>Claim Pending';
      reserveBtn.style.opacity = '.75';
    }

  } catch (err) {
    showAlert(err.message || 'Could not claim this item. Please try again.');
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = '<i class="bi bi-gift me-1"></i>Claim This Item';
  }
};

/* ═══════════════════════════════════════════════════════════
   DONATION HISTORY — profile.html tabs
═══════════════════════════════════════════════════════════ */

/**
 * Load and render items the user has listed as donations (donor side).
 * @param {string} containerId
 */
window.initGivenDonations = async (containerId = 'givenDonationsContainer') => {
  const container = $(containerId);
  if (!container) return;

  container.innerHTML = `
    <div class="text-center py-4">
      <div class="spinner-border spinner-border-sm" style="color:var(--accent-500);"></div>
    </div>
  `;

  try {
    const data      = await API.get('/donations/given');
    const donations = data?.data?.donations || [];

    if (donations.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding:2.5rem 1rem;">
          <i class="bi bi-gift empty-state-icon"></i>
          <h5>No donations listed yet</h5>
          <p>Help your campus community by donating items you no longer need.</p>
          <a href="/pages/sell.html" class="btn btn-accent btn-sm">
            <i class="bi bi-plus-lg me-1"></i>Post a Donation
          </a>
        </div>
      `;
      return;
    }

    container.innerHTML = donations.map(d => `
      <div style="
        display:flex; align-items:center; gap:.85rem;
        padding:.9rem 1.25rem; border-bottom:1px solid var(--gray-100);
        transition:background var(--t-fast);
      " onmouseenter="this.style.background='var(--gray-50)'"
         onmouseleave="this.style.background=''"
      >
        <img src="${d.primary_image || '/assets/images/placeholder.svg'}"
             alt="${d.product_title || d.title}"
             style="width:52px;height:44px;border-radius:var(--radius-sm);
                    object-fit:cover;flex-shrink:0;"
             onerror="this.src='/assets/images/placeholder.svg'"/>

        <div style="flex:1;min-width:0;">
          <a href="/pages/product-detail.html?id=${d.id}"
             style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);
                    display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            ${d.title}
          </a>
          <div style="font-size:var(--text-xs);color:var(--gray-400);margin-top:.15rem;">
            ${d.category_name || ''}
            • Condition: ${d.condition_type?.replace('_',' ') || ''}
            • ${d.views} views
          </div>
        </div>

        <div style="text-align:right;flex-shrink:0;">
          ${d.times_donated > 0
            ? `<span class="badge badge-completed" style="display:block;margin-bottom:.3rem;">
                 <i class="bi bi-check-circle me-1"></i>Handed Off
               </span>`
            : ''
          }
          ${d.active_claims > 0
            ? `<span class="badge badge-pending">
                 ${d.active_claims} claim${d.active_claims > 1 ? 's' : ''}
               </span>`
            : (d.times_donated === 0
              ? `<span class="badge" style="background:var(--gray-100);color:var(--gray-500);">
                   ${d.is_available ? 'Available' : 'Unavailable'}
                 </span>`
              : ''
              )
          }
          ${d.latest_claimer_name
            ? `<div style="font-size:.65rem;color:var(--gray-400);margin-top:.25rem;">
                 Claimed by ${d.latest_claimer_name}
               </div>`
            : ''
          }
        </div>

        <div style="flex-shrink:0;display:flex;gap:.35rem;">
          <a href="/pages/product-detail.html?id=${d.id}"
             class="btn btn-sm btn-outline-primary" title="View">
            <i class="bi bi-eye"></i>
          </a>
          <a href="/pages/edit-product.html?id=${d.id}"
             class="btn btn-sm btn-outline-primary" title="Edit">
            <i class="bi bi-pencil"></i>
          </a>
        </div>
      </div>
    `).join('');

  } catch (err) {
    container.innerHTML = `
      <p style="font-size:var(--text-sm);color:var(--gray-400);padding:1rem;">
        Could not load donations: ${err.message}
      </p>
    `;
  }
};

/**
 * Load and render donation items the user has claimed/received (claimer side).
 * @param {string} containerId
 */
window.initReceivedDonations = async (containerId = 'receivedDonationsContainer') => {
  const container = $(containerId);
  if (!container) return;

  container.innerHTML = `
    <div class="text-center py-4">
      <div class="spinner-border spinner-border-sm" style="color:var(--accent-500);"></div>
    </div>
  `;

  try {
    const data      = await API.get('/donations/received');
    const donations = data?.data?.donations || [];

    if (donations.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding:2.5rem 1rem;">
          <i class="bi bi-gift empty-state-icon"></i>
          <h5>No items claimed yet</h5>
          <p>Browse free items available from your campus community.</p>
          <a href="/pages/products.html?type=donate" class="btn btn-accent btn-sm">
            <i class="bi bi-grid me-1"></i>Browse Free Items
          </a>
        </div>
      `;
      return;
    }

    container.innerHTML = donations.map(d => {
      const cfg = CLAIM_STATUS_LABELS[d.status] || CLAIM_STATUS_LABELS.pending;
      return `
        <div class="reservation-card mb-2" style="border-left:3px solid ${
          d.status === 'completed' ? 'var(--color-success)' :
          d.status === 'confirmed' ? 'var(--color-info)'    :
          d.status === 'cancelled' ? 'var(--gray-300)'      :
                                     'var(--color-warning)'
        };">
          <div class="reservation-header">
            <div style="display:flex;align-items:center;gap:.7rem;">
              <img src="${d.product_image || '/assets/images/placeholder.svg'}"
                   alt="${d.product_title}"
                   style="width:46px;height:38px;border-radius:var(--radius-sm);
                          object-fit:cover;flex-shrink:0;"
                   onerror="this.src='/assets/images/placeholder.svg'"/>
              <div>
                <a href="/pages/product-detail.html?id=${d.product_id}"
                   style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);">
                  ${d.product_title}
                </a>
                <div style="font-size:var(--text-xs);color:var(--gray-400);">
                  Donor: ${d.donor_name}
                </div>
              </div>
            </div>
            <span class="badge ${cfg.class}">
              <i class="bi ${cfg.icon} me-1"></i>${cfg.label}
            </span>
          </div>

          <div class="reservation-body">
            <div class="row g-2">
              <div class="col-sm-6">
                <div style="font-size:var(--text-xs);font-weight:700;color:var(--gray-500);margin-bottom:.3rem;">
                  <i class="bi bi-geo-alt me-1"></i>Pickup
                </div>
                <div style="font-size:var(--text-sm);color:var(--gray-700);">
                  ${d.pickup_location || 'To be arranged'}
                </div>
                ${d.pickup_date ? `
                  <div style="font-size:var(--text-xs);color:var(--gray-500);margin-top:.2rem;">
                    ${formatPickupDate(d.pickup_date)}
                    ${d.pickup_time ? `at ${formatPickupTime(d.pickup_time)}` : ''}
                  </div>
                ` : ''}
              </div>
              <div class="col-sm-6">
                <div style="font-size:var(--text-xs);font-weight:700;color:var(--gray-500);margin-bottom:.3rem;">
                  <i class="bi bi-person me-1"></i>Donor Contact
                </div>
                <div style="display:flex;align-items:center;gap:.5rem;">
                  ${avatarHTML(d.donor_name, d.donor_avatar, 28)}
                  <div>
                    <div style="font-weight:600;font-size:var(--text-xs);color:var(--gray-700);">${d.donor_name}</div>
                    ${d.donor_phone
                      ? `<div style="font-size:.65rem;color:var(--gray-400);">${d.donor_phone}</div>`
                      : ''
                    }
                  </div>
                </div>
              </div>
            </div>
            ${d.notes ? `
              <div style="
                margin-top:.75rem;background:#ebf8ff;border-left:3px solid #63b3ed;
                border-radius:var(--radius-sm);padding:.55rem .85rem;
                font-size:var(--text-xs);color:#2c5282;
              ">${d.notes}</div>
            ` : ''}
          </div>

          <div class="reservation-footer">
            <div style="font-size:var(--text-xs);color:var(--gray-400);margin-right:auto;">
              <i class="bi bi-clock-history me-1"></i>
              Claimed ${window.timeAgo ? window.timeAgo(d.claimed_at) : new Date(d.claimed_at).toLocaleDateString()}
            </div>
            <a href="/pages/chat.html?seller=${d.donor_id}&product=${d.product_id}"
               class="btn btn-sm btn-outline-primary">
              <i class="bi bi-chat-dots me-1"></i>Message Donor
            </a>
            <a href="/pages/reservations.html" class="btn btn-sm btn-outline-secondary">
              <i class="bi bi-calendar-check me-1"></i>View Reservation
            </a>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    container.innerHTML = `
      <p style="font-size:var(--text-sm);color:var(--gray-400);padding:1rem;">
        Could not load claimed donations: ${err.message}
      </p>
    `;
  }
};

/* ═══════════════════════════════════════════════════════════
   DONATION STATS — dashboard.html card
═══════════════════════════════════════════════════════════ */

/**
 * Load and inject donation stats into the dashboard.
 * @param {string} containerId
 */
window.initDonationStats = async (containerId = 'donationStatsCard') => {
  const container = $(containerId);
  if (!container) return;

  try {
    const data  = await API.get('/donations/stats');
    const stats = data?.data?.stats || {};

    container.innerHTML = `
      <div style="
        background:linear-gradient(135deg,#fdf2f8,#fce7f3);
        border:1px solid #f9a8d4; border-radius:var(--radius-lg);
        padding:1.25rem 1.5rem;
      ">
        <div style="display:flex;align-items:center;gap:.6rem;margin-bottom:1rem;">
          <div style="
            width:36px;height:36px;border-radius:var(--radius-sm);
            background:linear-gradient(135deg,#ec4899,#be185d);
            display:flex;align-items:center;justify-content:center;
            color:#fff;font-size:1rem;
          "><i class="bi bi-gift-fill"></i></div>
          <h6 style="margin:0;font-weight:700;color:var(--primary-900);">Donations</h6>
        </div>
        <div class="row g-2">
          <div class="col-6">
            <div style="text-align:center;background:rgba(255,255,255,.7);
                        border-radius:var(--radius-md);padding:.75rem .5rem;">
              <div style="font-size:1.5rem;font-weight:900;font-family:var(--font-heading);
                           color:var(--primary-900);">${stats.items_donated || 0}</div>
              <div style="font-size:.65rem;color:var(--gray-500);text-transform:uppercase;letter-spacing:.4px;">
                Items Given
              </div>
            </div>
          </div>
          <div class="col-6">
            <div style="text-align:center;background:rgba(255,255,255,.7);
                        border-radius:var(--radius-md);padding:.75rem .5rem;">
              <div style="font-size:1.5rem;font-weight:900;font-family:var(--font-heading);
                           color:var(--primary-900);">${stats.items_received || 0}</div>
              <div style="font-size:.65rem;color:var(--gray-500);text-transform:uppercase;letter-spacing:.4px;">
                Items Received
              </div>
            </div>
          </div>
          ${stats.active_claims > 0 ? `
            <div class="col-12">
              <div style="
                background:rgba(255,255,255,.7);border-radius:var(--radius-md);
                padding:.55rem 1rem;display:flex;justify-content:space-between;align-items:center;
              ">
                <span style="font-size:var(--text-xs);color:var(--gray-600);">
                  <i class="bi bi-clock me-1"></i>Active Claims
                </span>
                <span class="badge badge-pending">${stats.active_claims}</span>
              </div>
            </div>
          ` : ''}
        </div>
        <div style="margin-top:.85rem;display:flex;gap:.5rem;">
          <a href="/pages/products.html?type=donate"
             class="btn btn-sm w-100" style="background:#be185d;color:#fff;border:none;">
            <i class="bi bi-grid me-1"></i>Browse Free Items
          </a>
          <a href="/pages/sell.html"
             class="btn btn-sm btn-outline-secondary w-100">
            <i class="bi bi-gift me-1"></i>Donate
          </a>
        </div>
      </div>
    `;
  } catch { /* Silent — non-critical widget */ }
};

/* ═══════════════════════════════════════════════════════════
   TOP DONORS — community section
═══════════════════════════════════════════════════════════ */

/**
 * Load and render the top donors leaderboard.
 * @param {string} containerId
 * @param {number} limit
 */
window.initTopDonors = async (containerId = 'topDonorsContainer', limit = 5) => {
  const container = $(containerId);
  if (!container) return;

  container.innerHTML = `
    <div class="text-center py-3">
      <div class="spinner-border spinner-border-sm" style="color:var(--accent-500);"></div>
    </div>
  `;

  try {
    const data   = await API.get(`/donations/top-donors?limit=${limit}`);
    const donors = data?.data?.donors || [];

    if (donors.length === 0) {
      container.innerHTML = `
        <p style="font-size:var(--text-sm);color:var(--gray-400);text-align:center;padding:1rem;">
          No donors yet. Be the first!
        </p>
      `;
      return;
    }

    const medals = ['🥇', '🥈', '🥉'];

    container.innerHTML = `
      <div style="
        background:#fff;border-radius:var(--radius-xl);
        border:1px solid var(--gray-200);overflow:hidden;
        box-shadow:var(--shadow-card);
      ">
        <div style="
          padding:1rem 1.5rem;border-bottom:1px solid var(--gray-100);
          background:linear-gradient(135deg,#fdf2f8,#fce7f3);
          display:flex;align-items:center;gap:.6rem;
        ">
          <i class="bi bi-trophy-fill" style="color:#d97706;font-size:1.1rem;"></i>
          <h6 style="margin:0;font-weight:700;color:var(--primary-900);">Top Community Donors</h6>
        </div>
        ${donors.map((donor, i) => `
          <div style="
            display:flex;align-items:center;gap:.85rem;
            padding:.85rem 1.5rem;border-bottom:1px solid var(--gray-100);
            transition:background var(--t-fast);
          " onmouseenter="this.style.background='var(--gray-50)'"
             onmouseleave="this.style.background=''">

            <span style="
              font-size:${i < 3 ? '1.3rem' : 'var(--text-sm)'};
              font-weight:700;width:28px;text-align:center;flex-shrink:0;
              ${i >= 3 ? 'color:var(--gray-400);font-family:var(--font-heading);' : ''}
            ">${i < 3 ? medals[i] : `#${i+1}`}</span>

            ${avatarHTML(donor.name, donor.avatar_url, 38)}

            <div style="flex:1;min-width:0;">
              <div style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);
                          white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                ${donor.name}
              </div>
              <div style="font-size:var(--text-xs);color:var(--gray-400);">
                ${donor.college || ''}
              </div>
            </div>

            <div style="
              flex-shrink:0;text-align:right;
              font-family:var(--font-heading);font-weight:800;
              font-size:var(--text-lg);color:${i === 0 ? '#d97706' : i === 1 ? '#9ca3af' : i === 2 ? '#b45309' : 'var(--primary-900)'};
            ">
              ${donor.total_donated}
              <div style="font-size:.6rem;font-weight:500;color:var(--gray-400);font-family:var(--font-primary);">
                item${donor.total_donated !== 1 ? 's' : ''}
              </div>
            </div>
          </div>
        `).join('')}
        <div style="padding:.75rem 1.5rem;text-align:center;">
          <a href="/pages/products.html?type=donate"
             style="font-size:var(--text-xs);color:var(--color-info);font-weight:600;">
            View all free items <i class="bi bi-arrow-right ms-1"></i>
          </a>
        </div>
      </div>
    `;
  } catch { /* Silent */ }
};

/* ═══════════════════════════════════════════════════════════
   DONATIONS BROWSE — products.html?type=donate enhancement
   Injects a "Free Items Near You" section header and
   loads top donors widget alongside the grid
═══════════════════════════════════════════════════════════ */

const enhanceDonationsBrowse = () => {
  const isProductsPage = window.location.pathname.includes('products.html');
  const typeDonate     = new URLSearchParams(window.location.search).get('type') === 'donate';
  if (!isProductsPage || !typeDonate) return;

  // Inject a donation-specific hero banner above the products grid
  const container = document.querySelector('.container-xl.section-pad-sm');
  if (!container) return;

  const banner = document.createElement('div');
  banner.style.cssText = `
    background:linear-gradient(135deg,#fdf2f8 0%,#fce7f3 50%,#fdf4ff 100%);
    border:1px solid #f9a8d4;border-radius:var(--radius-xl);
    padding:1.5rem 2rem;margin-bottom:1.5rem;
    display:flex;align-items:center;justify-content:space-between;
    flex-wrap:wrap;gap:1rem;
  `;
  banner.innerHTML = `
    <div style="display:flex;align-items:center;gap:1rem;">
      <div style="
        width:56px;height:56px;border-radius:var(--radius-lg);
        background:linear-gradient(135deg,#ec4899,#be185d);
        display:flex;align-items:center;justify-content:center;
        color:#fff;font-size:1.5rem;flex-shrink:0;
      "><i class="bi bi-gift-fill"></i></div>
      <div>
        <h5 style="margin:0;font-weight:800;color:var(--primary-900);">Free Items — Donate & Receive</h5>
        <p style="margin:0;font-size:var(--text-sm);color:var(--gray-600);">
          Everything here is completely free. Help reduce waste and support your campus community.
        </p>
      </div>
    </div>
    ${API.isLoggedIn() ? `
      <a href="/pages/sell.html" class="btn" style="background:#be185d;color:#fff;border:none;white-space:nowrap;">
        <i class="bi bi-gift me-1"></i>Donate an Item
      </a>
    ` : `
      <a href="/pages/register.html" class="btn btn-accent">
        <i class="bi bi-person-plus me-1"></i>Join to Donate
      </a>
    `}
  `;

  container.insertBefore(banner, container.firstChild);
};

/* ═══════════════════════════════════════════════════════════
   AUTO-INIT
═══════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;

  // Enhance product-detail page for donation listings
  if (path.includes('product-detail')) {
    enhanceProductDetailForDonation();
  }

  // Enhance donations browse page
  if (path.includes('products')) {
    enhanceDonationsBrowse();
  }
});