/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Transaction History Module
   Page: transactions.html
   Features:
     - Filterable list: All / Sales / Rentals / Exchanges / Donations
     - Role-aware display: "You sold" vs "You bought"
     - Amount shown as earned (green) or spent (red)
     - Pagination
     - Stats summary row (earned, spent, counts)
     - Detail modal for each transaction
     - Empty state per filter
═══════════════════════════════════════════════════════════ */

/* ── State ───────────────────────────────────────────────── */
let currentFilter     = 'all';
let currentPage       = 1;
let totalPages        = 1;
let currentUserId     = null;

/* ── Constants ───────────────────────────────────────────── */
const TYPE_CONFIG = {
  sale:     { label:'Sale',     icon:'bi-tag-fill',          color:'#2563eb', bg:'#dbeafe' },
  rent:     { label:'Rental',   icon:'bi-clock-fill',         color:'#16a34a', bg:'#dcfce7' },
  exchange: { label:'Exchange', icon:'bi-arrow-left-right',   color:'#9333ea', bg:'#ede9fe' },
  donation: { label:'Donation', icon:'bi-gift-fill',          color:'#be185d', bg:'#fce7f3' },
};

/* ── Helpers ─────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);

const rupee = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;

const avatarHTML = (name, url, size = 32) => {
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

/* ── Init ────────────────────────────────────────────────── */
const init = async () => {
  API.requireAuth();
  currentUserId = API.getCurrentUser()?.id;

  await loadStats();
  await loadTransactions();
  attachFilterListeners();
};

/* ── Load stats summary ──────────────────────────────────── */
const loadStats = async () => {
  try {
    const data  = await API.get('/transactions/stats');
    const stats = data?.data?.stats;
    if (stats) renderStats(stats);
  } catch { /* Non-critical */ }
};

/* ── Render stats row ────────────────────────────────────── */
const renderStats = (stats) => {
  const container = $('transactionList');
  if (!container) return;

  // Inject stats above the list
  let statsEl = $('txStatsRow');
  if (!statsEl) {
    statsEl = document.createElement('div');
    statsEl.id = 'txStatsRow';
    container.parentNode.insertBefore(statsEl, container);
  }

  statsEl.innerHTML = `
    <div style="
      display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));
      gap:1rem;margin-bottom:1.5rem;
    ">
      <div style="
        background:#fff;border-radius:var(--radius-lg);
        border:1px solid var(--gray-200);padding:1rem 1.25rem;
        box-shadow:var(--shadow-card);
      ">
        <div style="font-size:var(--text-xs);color:var(--gray-400);
                    text-transform:uppercase;letter-spacing:.5px;margin-bottom:.3rem;">
          Total Earned
        </div>
        <div style="font-size:1.4rem;font-weight:900;font-family:var(--font-heading);
                     color:var(--color-success);">
          ${rupee(stats.total_earned)}
        </div>
      </div>
      <div style="
        background:#fff;border-radius:var(--radius-lg);
        border:1px solid var(--gray-200);padding:1rem 1.25rem;
        box-shadow:var(--shadow-card);
      ">
        <div style="font-size:var(--text-xs);color:var(--gray-400);
                    text-transform:uppercase;letter-spacing:.5px;margin-bottom:.3rem;">
          Total Spent
        </div>
        <div style="font-size:1.4rem;font-weight:900;font-family:var(--font-heading);
                     color:var(--color-error);">
          ${rupee(stats.total_spent)}
        </div>
      </div>
      <div style="
        background:#fff;border-radius:var(--radius-lg);
        border:1px solid var(--gray-200);padding:1rem 1.25rem;
        box-shadow:var(--shadow-card);
      ">
        <div style="font-size:var(--text-xs);color:var(--gray-400);
                    text-transform:uppercase;letter-spacing:.5px;margin-bottom:.3rem;">
          Total Trades
        </div>
        <div style="font-size:1.4rem;font-weight:900;font-family:var(--font-heading);
                     color:var(--primary-900);">
          ${stats.total_transactions || 0}
        </div>
      </div>
      <div style="
        background:#fff;border-radius:var(--radius-lg);
        border:1px solid var(--gray-200);padding:1rem 1.25rem;
        box-shadow:var(--shadow-card);
      ">
        <div style="font-size:var(--text-xs);color:var(--gray-400);
                    text-transform:uppercase;letter-spacing:.5px;margin-bottom:.25rem;">
          Breakdown
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:.3rem;margin-top:.1rem;">
          ${stats.sales    > 0 ? `<span class="badge badge-sell">${stats.sales} Sale${stats.sales > 1 ? 's' : ''}</span>` : ''}
          ${stats.rentals  > 0 ? `<span class="badge badge-rent">${stats.rentals} Rental${stats.rentals > 1 ? 's' : ''}</span>` : ''}
          ${stats.exchanges > 0 ? `<span class="badge badge-exchange">${stats.exchanges} Exchange${stats.exchanges > 1 ? 's' : ''}</span>` : ''}
          ${stats.donations > 0 ? `<span class="badge badge-donate">${stats.donations} Donation${stats.donations > 1 ? 's' : ''}</span>` : ''}
          ${!stats.sales && !stats.rentals && !stats.exchanges && !stats.donations
            ? `<span style="font-size:var(--text-xs);color:var(--gray-400);">No trades yet</span>`
            : ''}
        </div>
      </div>
    </div>
  `;
};

/* ── Load transactions ───────────────────────────────────── */
const loadTransactions = async () => {
  const listEl = $('transactionList');
  if (!listEl) return;

  listEl.innerHTML = `
    <div class="text-center py-5">
      <div class="spinner-border" style="color:var(--accent-500);"></div>
    </div>
  `;

  try {
    const qs   = `type=${currentFilter}&page=${currentPage}&limit=20`;
    const data = await API.get(`/transactions?${qs}`);
    const tx   = data?.data?.transactions  || [];
    const pg   = data?.data?.pagination    || {};

    totalPages = pg.totalPages || 1;

    if (tx.length === 0) {
      listEl.innerHTML = renderEmptyState(currentFilter);
      renderPagination(pg);
      return;
    }

    listEl.innerHTML = tx.map(t => renderTransactionRow(t)).join('');
    renderPagination(pg);

    // Attach detail click listeners
    listEl.querySelectorAll('.tx-row').forEach(el => {
      el.addEventListener('click', () => {
        const id = parseInt(el.dataset.id);
        openDetailModal(id);
      });
    });

  } catch (err) {
    listEl.innerHTML = `
      <div class="empty-state">
        <i class="bi bi-exclamation-circle empty-state-icon"></i>
        <h5>Could not load transactions</h5>
        <p>${err.message || 'Please try refreshing.'}</p>
        <button class="btn btn-primary btn-sm" onclick="window.location.reload()">
          <i class="bi bi-arrow-clockwise me-1"></i>Retry
        </button>
      </div>
    `;
  }
};

/* ── Single transaction row ──────────────────────────────── */
const renderTransactionRow = (t) => {
  const cfg      = TYPE_CONFIG[t.transaction_type] || TYPE_CONFIG.sale;
  const isSeller = t.seller_id === currentUserId;
  const isFree   = t.transaction_type === 'donation' || t.transaction_type === 'exchange';

  const otherParty = isSeller
    ? { name: t.buyer_name,  avatar: t.buyer_avatar  }
    : { name: t.seller_name, avatar: t.seller_avatar };

  const roleLabel = isSeller
    ? (t.transaction_type === 'donation' ? 'You donated to' : 'You sold to')
    : (t.transaction_type === 'donation' ? 'You received from' : 'You bought from');

  const amountDisplay = isFree
    ? `<span style="font-size:var(--text-sm);color:var(--gray-400);font-weight:600;">Free</span>`
    : isSeller
    ? `<span style="font-weight:800;font-family:var(--font-heading);color:var(--color-success);">
         +${rupee(t.amount)}
       </span>`
    : `<span style="font-weight:800;font-family:var(--font-heading);color:var(--color-error);">
         -${rupee(t.amount)}
       </span>`;

  const imgSrc = t.product_image || '/assets/images/placeholder.svg';

  return `
    <div class="transaction-row tx-${t.transaction_type} tx-row"
         data-id="${t.id}"
         style="cursor:pointer;transition:box-shadow var(--t-fast);"
         onmouseenter="this.style.boxShadow='var(--shadow-md)'"
         onmouseleave="this.style.boxShadow=''">

      <!-- Type icon -->
      <div class="transaction-icon"
           style="background:${cfg.bg};">
        <i class="bi ${cfg.icon}" style="color:${cfg.color};"></i>
      </div>

      <!-- Product image -->
      <img src="${imgSrc}" alt="${t.product_title}"
           style="width:46px;height:38px;border-radius:var(--radius-sm);
                  object-fit:cover;flex-shrink:0;"
           onerror="this.src='/assets/images/placeholder.svg'"/>

      <!-- Info -->
      <div class="transaction-info">
        <div class="transaction-title"
             style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
                    max-width:clamp(140px,35vw,320px);">
          ${t.product_title}
        </div>
        <div class="transaction-meta" style="display:flex;align-items:center;gap:.4rem;flex-wrap:wrap;">
          <span class="badge"
                style="background:${cfg.bg};color:${cfg.color};font-size:.58rem;">
            ${cfg.label}
          </span>
          <span>${roleLabel}</span>
          ${avatarHTML(otherParty.name, otherParty.avatar, 18)}
          <span style="font-weight:600;">${otherParty.name}</span>
        </div>
      </div>

      <!-- Amount -->
      <div style="text-align:right;flex-shrink:0;">
        <div class="transaction-amount">${amountDisplay}</div>
        <div style="font-size:var(--text-xs);color:var(--gray-400);margin-top:.15rem;">
          ${new Date(t.completed_at).toLocaleDateString('en-IN', {
            day:'numeric', month:'short', year:'numeric',
          })}
        </div>
      </div>

      <!-- Chevron -->
      <i class="bi bi-chevron-right" style="color:var(--gray-300);font-size:.8rem;flex-shrink:0;"></i>
    </div>
  `;
};

/* ── Empty state ─────────────────────────────────────────── */
const renderEmptyState = (filter) => {
  const labels = {
    all:      'No transactions yet.',
    sale:     'No sale transactions yet.',
    rent:     'No rental transactions yet.',
    exchange: 'No exchange transactions yet.',
    donation: 'No donation transactions yet.',
  };
  return `
    <div class="empty-state">
      <i class="bi bi-receipt empty-state-icon"></i>
      <h5>${labels[filter] || 'No transactions found.'}</h5>
      <p>Completed reservations will appear here as transaction records.</p>
      <a href="/pages/products.html" class="btn btn-accent btn-sm">
        <i class="bi bi-grid me-1"></i>Browse Listings
      </a>
    </div>
  `;
};

/* ── Filter buttons ──────────────────────────────────────── */
const attachFilterListeners = () => {
  document.querySelectorAll('[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.filter;
      currentPage   = 1;

      document.querySelectorAll('[data-filter]').forEach(b => {
        b.className = b.dataset.filter === currentFilter
          ? 'btn btn-primary btn-sm'
          : 'btn btn-outline-primary btn-sm';
      });

      loadTransactions();
    });
  });
};

/* ── Pagination ──────────────────────────────────────────── */
const renderPagination = (pg) => {
  let paginEl = $('txPagination');
  if (!paginEl) {
    paginEl = document.createElement('div');
    paginEl.id = 'txPagination';
    paginEl.className = 'products-pagination mt-4';
    $('transactionList')?.after(paginEl);
  }

  const { currentPage: cp, totalPages: tp } = pg;
  if (!tp || tp <= 1) { paginEl.innerHTML = ''; return; }

  let html = '';
  html += `<button class="page-btn" onclick="txGoToPage(${cp - 1})" ${cp === 1 ? 'disabled' : ''}>
    <i class="bi bi-chevron-left"></i>
  </button>`;

  const range = [];
  for (let i = Math.max(1, cp - 2); i <= Math.min(tp, cp + 2); i++) range.push(i);

  if (range[0] > 1) {
    html += `<button class="page-btn" onclick="txGoToPage(1)">1</button>`;
    if (range[0] > 2) html += `<button class="page-btn" disabled>…</button>`;
  }
  range.forEach(p => {
    html += `<button class="page-btn ${p === cp ? 'active' : ''}" onclick="txGoToPage(${p})">${p}</button>`;
  });
  if (range[range.length - 1] < tp) {
    if (range[range.length - 1] < tp - 1) html += `<button class="page-btn" disabled>…</button>`;
    html += `<button class="page-btn" onclick="txGoToPage(${tp})">${tp}</button>`;
  }

  html += `<button class="page-btn" onclick="txGoToPage(${cp + 1})" ${cp === tp ? 'disabled' : ''}>
    <i class="bi bi-chevron-right"></i>
  </button>`;

  paginEl.innerHTML = html;
};

window.txGoToPage = (page) => {
  if (page < 1 || page > totalPages) return;
  currentPage = page;
  loadTransactions();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

/* ── Transaction detail modal ────────────────────────────── */
const openDetailModal = async (transactionId) => {
  const existing = document.getElementById('txDetailModal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id        = 'txDetailModal';
  modal.className = 'modal fade';
  modal.setAttribute('tabindex', '-1');
  modal.innerHTML = `
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">
            <i class="bi bi-receipt me-2"></i>Transaction Detail
          </h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body" id="txDetailBody">
          <div class="text-center py-4">
            <div class="spinner-border spinner-border-sm" style="color:var(--accent-500);"></div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Close</button>
          <a href="/pages/product-detail.html?id=" class="btn btn-primary" id="txViewProductBtn" style="display:none;">
            <i class="bi bi-box-arrow-up-right me-1"></i>View Listing
          </a>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  const bsModal = new bootstrap.Modal(modal);
  bsModal.show();

  try {
    const data = await API.get(`/transactions/${transactionId}`);
    const t    = data?.data?.transaction;
    if (!t) throw new Error('Transaction data missing.');

    const cfg       = TYPE_CONFIG[t.transaction_type] || TYPE_CONFIG.sale;
    const isSeller  = t.seller_id === currentUserId;
    const isFree    = t.transaction_type === 'donation' || t.transaction_type === 'exchange';

    const viewBtn = document.getElementById('txViewProductBtn');
    if (viewBtn && t.product_id) {
      viewBtn.href         = `/pages/product-detail.html?id=${t.product_id}`;
      viewBtn.style.display = '';
    }

    document.getElementById('txDetailBody').innerHTML = `
      <!-- Product -->
      <div style="
        background:var(--gray-50);border-radius:var(--radius-lg);
        border:1px solid var(--gray-200);padding:1rem 1.25rem;
        display:flex;gap:.85rem;align-items:center;margin-bottom:1.25rem;
      ">
        <img src="${t.product_image || '/assets/images/placeholder.svg'}"
             alt="${t.product_title}"
             style="width:56px;height:48px;border-radius:var(--radius-sm);
                    object-fit:cover;flex-shrink:0;"
             onerror="this.src='/assets/images/placeholder.svg'"/>
        <div style="flex:1;min-width:0;">
          <div style="font-weight:700;font-size:var(--text-sm);color:var(--gray-800);
                      white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            ${t.product_title}
          </div>
          <div style="margin-top:.25rem;">
            <span class="badge" style="background:${cfg.bg};color:${cfg.color};">
              <i class="bi ${cfg.icon} me-1"></i>${cfg.label}
            </span>
          </div>
        </div>
        <div style="text-align:right;flex-shrink:0;">
          <div style="
            font-size:1.3rem;font-weight:900;font-family:var(--font-heading);
            color:${isFree ? 'var(--gray-400)' : isSeller ? 'var(--color-success)' : 'var(--color-error)'};
          ">
            ${isFree
              ? 'Free'
              : `${isSeller ? '+' : '-'}${rupee(t.amount)}`
            }
          </div>
          <div style="font-size:var(--text-xs);color:var(--gray-400);">
            ${isSeller ? 'Earned' : 'Spent'}
          </div>
        </div>
      </div>

      <!-- Parties -->
      <div class="row g-3 mb-3">
        <div class="col-6">
          <div style="
            background:var(--gray-50);border-radius:var(--radius-md);
            border:1px solid var(--gray-200);padding:.85rem 1rem;
          ">
            <div style="font-size:var(--text-xs);font-weight:700;color:var(--gray-500);
                        text-transform:uppercase;letter-spacing:.5px;margin-bottom:.5rem;">
              Seller / Donor
            </div>
            <div style="display:flex;align-items:center;gap:.5rem;">
              ${avatarHTML(t.seller_name, t.seller_avatar, 32)}
              <div>
                <div style="font-weight:600;font-size:var(--text-sm);">${t.seller_name}</div>
                <div style="font-size:var(--text-xs);color:var(--gray-400);">${t.seller_college || ''}</div>
              </div>
            </div>
          </div>
        </div>
        <div class="col-6">
          <div style="
            background:var(--gray-50);border-radius:var(--radius-md);
            border:1px solid var(--gray-200);padding:.85rem 1rem;
          ">
            <div style="font-size:var(--text-xs);font-weight:700;color:var(--gray-500);
                        text-transform:uppercase;letter-spacing:.5px;margin-bottom:.5rem;">
              Buyer / Claimer
            </div>
            <div style="display:flex;align-items:center;gap:.5rem;">
              ${avatarHTML(t.buyer_name, t.buyer_avatar, 32)}
              <div>
                <div style="font-weight:600;font-size:var(--text-sm);">${t.buyer_name}</div>
                <div style="font-size:var(--text-xs);color:var(--gray-400);">${t.buyer_college || ''}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Details rows -->
      <div style="background:var(--gray-50);border-radius:var(--radius-md);
                  border:1px solid var(--gray-200);overflow:hidden;">
        ${[
          { label:'Transaction ID',  value:`#${t.id}` },
          { label:'Type',            value:cfg.label  },
          { label:'Amount',          value: isFree ? 'Free / No Payment' : rupee(t.amount) },
          { label:'Status',          value:`<span class="badge badge-completed">Completed</span>` },
          { label:'Completed',       value:new Date(t.completed_at).toLocaleString('en-IN', {
              day:'numeric', month:'short', year:'numeric',
              hour:'2-digit', minute:'2-digit', hour12:true,
            })
          },
          ...(t.pickup_location ? [
            { label:'Pickup Location', value: t.pickup_location },
          ] : []),
          ...(t.pickup_date ? [
            { label:'Pickup Date', value: new Date(t.pickup_date).toLocaleDateString('en-IN', {
                weekday:'short', day:'numeric', month:'short', year:'numeric',
              })
            },
          ] : []),
        ].map(row => `
          <div style="
            display:flex;justify-content:space-between;align-items:center;
            padding:.6rem 1rem;border-bottom:1px solid var(--gray-100);
            font-size:var(--text-sm);
          ">
            <span style="color:var(--gray-500);font-weight:500;">${row.label}</span>
            <span style="color:var(--gray-800);font-weight:600;">${row.value}</span>
          </div>
        `).join('')}
      </div>

      <!-- Payment reminder -->
      ${!isFree ? `
        <div style="
          background:#ebf8ff;border-left:4px solid #63b3ed;
          border-radius:var(--radius-sm);padding:.7rem 1rem;margin-top:1rem;
        ">
          <p style="margin:0;font-size:var(--text-xs);color:#2c5282;line-height:1.6;">
            <i class="bi bi-cash-coin me-1"></i>
            Payment was made directly at pickup (cash). Campus Exchange Hub does not process payments.
          </p>
        </div>
      ` : ''}
    `;
  } catch (err) {
    document.getElementById('txDetailBody').innerHTML = `
      <p style="color:var(--gray-400);font-size:var(--text-sm);text-align:center;padding:1rem;">
        Could not load transaction details.
      </p>
    `;
  }
};

/* ── Boot ────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', init);