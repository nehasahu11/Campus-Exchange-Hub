/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Student Dashboard
   Page: dashboard.html
   Features:
     - Welcome banner with personalised greeting
     - Stats grid (listings, trades, wishlist, rating)
     - Quick actions bar
     - Reservation alerts (pending actions needed)
     - Recent activity feed (transactions + notifications)
     - My listings mini-grid (last 4)
     - Donation stats card
     - Unread counts in badge UI
     - Auto-refresh quick stats every 60 seconds
═══════════════════════════════════════════════════════════ */

/* ── State ───────────────────────────────────────────────── */
let dashboardData    = null;
let refreshTimer     = null;

/* ── Helpers ─────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);

const TYPE_ICON = {
  sale:     'bi-tag-fill',
  rent:     'bi-clock-fill',
  exchange: 'bi-arrow-left-right',
  donation: 'bi-gift-fill',
};

const TYPE_COLOR = {
  sale:     '#2563eb',
  rent:     '#16a34a',
  exchange: '#9333ea',
  donation: '#be185d',
};

const NOTIF_ICON = {
  message:     'bi-chat-dots-fill',
  review:      'bi-star-fill',
  reservation: 'bi-calendar-check-fill',
  wishlist:    'bi-heart-fill',
  system:      'bi-bell-fill',
};

const NOTIF_COLOR = {
  message:     '#2563eb',
  review:      '#b45309',
  reservation: '#16a34a',
  wishlist:    '#be185d',
  system:      'var(--gray-500)',
};

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

const rupee = (amount) =>
  `₹${Number(amount).toLocaleString('en-IN')}`;

/* ── Init ────────────────────────────────────────────────── */
const init = async () => {
  API.requireAuth();
  await loadDashboard();
  startAutoRefresh();
};

/* ── Load dashboard data ─────────────────────────────────── */
const loadDashboard = async () => {
  const container = $('dashboardContainer');
  if (!container) return;

  // Show skeleton while loading
  container.innerHTML = renderSkeleton();

  try {
    const data    = await API.get('/dashboard');
    dashboardData = data?.data;
    renderDashboard();
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state" style="padding:80px 24px;">
        <i class="bi bi-exclamation-circle empty-state-icon"></i>
        <h5>Could not load dashboard</h5>
        <p>${err.message || 'Please refresh the page.'}</p>
        <button class="btn btn-primary btn-sm" onclick="window.location.reload()">
          <i class="bi bi-arrow-clockwise me-1"></i>Retry
        </button>
      </div>
    `;
  }
};

/* ── Skeleton loader ─────────────────────────────────────── */
const renderSkeleton = () => `
  <div class="skeleton" style="height:120px;border-radius:var(--radius-xl);margin-bottom:1.75rem;"></div>
  <div class="stats-grid" style="margin-bottom:1.75rem;">
    ${Array(4).fill(`<div class="skeleton" style="height:110px;border-radius:var(--radius-xl);"></div>`).join('')}
  </div>
  <div class="row g-3">
    <div class="col-lg-8">
      <div class="skeleton" style="height:360px;border-radius:var(--radius-xl);"></div>
    </div>
    <div class="col-lg-4">
      <div class="skeleton" style="height:360px;border-radius:var(--radius-xl);"></div>
    </div>
  </div>
`;

/* ── Main render ─────────────────────────────────────────── */
const renderDashboard = () => {
  const container = $('dashboardContainer');
  if (!container || !dashboardData) return;

  const {
    user,
    stats,
    reservations,
    recent_activity,
    recent_listings,
    recent_transactions,
    unread,
    donation_stats,
  } = dashboardData;

  container.innerHTML = `
    ${renderWelcomeBanner(user, stats, unread)}
    ${renderReservationAlerts(reservations)}
    ${renderStatsGrid(stats, unread)}
    ${renderQuickActions()}
    <div class="row g-3 mt-1">
      <div class="col-lg-8">
        ${renderActivityFeed(recent_activity)}
      </div>
      <div class="col-lg-4 d-flex flex-column gap-3">
        ${renderMyListingsPanel(recent_listings)}
        ${renderDonationCard(donation_stats)}
      </div>
    </div>
  `;

  // Update navbar unread badges
  updateNavbarBadges(unread);
};

/* ── Welcome Banner ──────────────────────────────────────── */
const renderWelcomeBanner = (user, stats, unread) => {
  if (!user) return '';

  const initial = user.name ? user.name.charAt(0).toUpperCase() : '?';
  const avatar  = user.avatar_url
    ? `<img src="${user.avatar_url}" alt="${user.name}"
             style="width:56px;height:56px;border-radius:50%;
                    object-fit:cover;border:3px solid rgba(255,255,255,.3);"
             onerror="this.style.display='none'"/>`
    : `<div style="width:56px;height:56px;border-radius:50%;
                   background:rgba(232,201,126,.25);
                   display:flex;align-items:center;justify-content:center;
                   font-weight:800;font-size:1.4rem;font-family:var(--font-heading);
                   color:var(--accent-400);border:3px solid rgba(232,201,126,.3);">
         ${initial}
       </div>`;

  const unreadTotal = (unread?.total || 0);
  const urgentAlerts = unreadTotal > 0
    ? `<div style="
         background:rgba(232,201,126,.15);border:1px solid rgba(232,201,126,.25);
         border-radius:var(--radius-md);padding:.5rem .85rem;
         display:inline-flex;align-items:center;gap:.5rem;
         font-size:var(--text-xs);color:rgba(255,255,255,.8);
       ">
         <i class="bi bi-bell-fill" style="color:var(--accent-400);"></i>
         ${unreadTotal} unread update${unreadTotal > 1 ? 's' : ''}
       </div>`
    : '';

  return `
    <div class="dashboard-welcome">
      <!-- Background decoration -->
      <div style="position:absolute;right:2rem;top:50%;transform:translateY(-50%);
                  font-size:5rem;color:rgba(232,201,126,.07);pointer-events:none;
                  font-family:var(--font-heading);font-weight:900;user-select:none;">
        CEH
      </div>

      <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;position:relative;z-index:1;">
        ${avatar}
        <div style="flex:1;min-width:0;">
          <div class="welcome-greeting">${getGreeting()},</div>
          <div class="welcome-name">${user.name}</div>
          <div class="welcome-meta">
            <i class="bi bi-building me-1"></i>${user.college}
            <span style="margin:0 .5rem;opacity:.4;">•</span>
            <i class="bi bi-credit-card me-1"></i>${user.student_id}
          </div>
          ${urgentAlerts ? `<div style="margin-top:.65rem;">${urgentAlerts}</div>` : ''}
        </div>
        <div style="display:flex;gap:.5rem;flex-shrink:0;flex-wrap:wrap;">
          <a href="/pages/sell.html" class="btn btn-accent btn-sm">
            <i class="bi bi-plus-lg me-1"></i>New Listing
          </a>
          <a href="/pages/profile.html" class="btn btn-sm"
             style="background:rgba(255,255,255,.1);color:rgba(255,255,255,.85);
                    border:1px solid rgba(255,255,255,.2);">
            <i class="bi bi-person me-1"></i>Profile
          </a>
        </div>
      </div>
    </div>
  `;
};

/* ── Reservation Alerts ──────────────────────────────────── */
const renderReservationAlerts = (reservations) => {
  if (!reservations) return '';

  const alerts = [];

  if (reservations.pending_as_seller > 0) {
    alerts.push({
      icon:    'bi-calendar-check-fill',
      color:   'var(--color-warning)',
      bg:      '#fefcbf',
      border:  '#fbbf24',
      text:    `You have <strong>${reservations.pending_as_seller}</strong> pending reservation request${reservations.pending_as_seller > 1 ? 's' : ''} waiting for your confirmation.`,
      link:    '/pages/reservations.html',
      linkTxt: 'Confirm Now',
    });
  }

  if (reservations.confirmed_as_buyer > 0) {
    alerts.push({
      icon:    'bi-calendar-event-fill',
      color:   'var(--color-info)',
      bg:      '#eff6ff',
      border:  '#60a5fa',
      text:    `You have <strong>${reservations.confirmed_as_buyer}</strong> confirmed pickup${reservations.confirmed_as_buyer > 1 ? 's' : ''} scheduled.`,
      link:    '/pages/reservations.html',
      linkTxt: 'View Details',
    });
  }

  if (alerts.length === 0) return '';

  return `
    <div style="display:flex;flex-direction:column;gap:.6rem;margin-bottom:1.5rem;">
      ${alerts.map(a => `
        <div style="
          background:${a.bg};border:1px solid ${a.border};
          border-left:4px solid ${a.color};border-radius:var(--radius-md);
          padding:.75rem 1.1rem;
          display:flex;align-items:center;justify-content:space-between;
          gap:.75rem;flex-wrap:wrap;
        ">
          <div style="display:flex;align-items:center;gap:.65rem;">
            <i class="bi ${a.icon}" style="color:${a.color};font-size:1rem;flex-shrink:0;"></i>
            <span style="font-size:var(--text-sm);color:var(--gray-700);">${a.text}</span>
          </div>
          <a href="${a.link}" class="btn btn-sm"
             style="background:${a.color};color:#fff;border:none;white-space:nowrap;flex-shrink:0;">
            ${a.linkTxt} <i class="bi bi-arrow-right ms-1"></i>
          </a>
        </div>
      `).join('')}
    </div>
  `;
};

/* ── Stats Grid ──────────────────────────────────────────── */
const renderStatsGrid = (stats, unread) => {
  if (!stats) return '';

  const cards = [
    {
      icon:       'bi-tags-fill',
      iconClass:  'stat-icon-blue',
      num:        stats.active_listings,
      label:      'Active Listings',
      trend:      null,
      link:       '/pages/profile.html#listings',
    },
    {
      icon:       'bi-bag-check-fill',
      iconClass:  'stat-icon-green',
      num:        stats.completed_trades,
      label:      'Completed Trades',
      trend:      null,
      link:       '/pages/transactions.html',
    },
    {
      icon:       'bi-heart-fill',
      iconClass:  'stat-icon-purple',
      num:        stats.wishlist_count,
      label:      'Wishlist Items',
      trend:      null,
      link:       '/pages/wishlist.html',
    },
    {
      icon:       'bi-star-fill',
      iconClass:  'stat-icon-gold',
      num:        stats.avg_seller_rating
        ? Number(stats.avg_seller_rating).toFixed(1)
        : '—',
      label:      `Seller Rating${stats.reviews_received > 0 ? ` (${stats.reviews_received})` : ''}`,
      trend:      null,
      link:       '/pages/profile.html',
    },
  ];

  return `
    <div class="stats-grid">
      ${cards.map(c => `
        <a href="${c.link}" class="stat-card" style="text-decoration:none;">
          <div class="stat-icon ${c.iconClass}">
            <i class="bi ${c.icon}"></i>
          </div>
          <div>
            <div class="stat-num">${c.num}</div>
            <div class="stat-label">${c.label}</div>
            ${c.trend
              ? `<div class="stat-trend ${c.trend > 0 ? 'up' : 'down'}">
                   <i class="bi bi-arrow-${c.trend > 0 ? 'up' : 'down'}-short"></i>
                   ${Math.abs(c.trend)} this month
                 </div>`
              : ''
            }
          </div>
        </a>
      `).join('')}
    </div>
  `;
};

/* ── Quick Actions ───────────────────────────────────────── */
const renderQuickActions = () => `
  <div class="quick-actions-grid mb-3">
    <a href="/pages/sell.html" class="quick-action-btn">
      <i class="bi bi-plus-circle-fill"></i>
      <span>Post Listing</span>
    </a>
    <a href="/pages/products.html" class="quick-action-btn">
      <i class="bi bi-grid-fill"></i>
      <span>Browse</span>
    </a>
    <a href="/pages/reservations.html" class="quick-action-btn">
      <i class="bi bi-calendar-check-fill"></i>
      <span>Reservations</span>
    </a>
    <a href="/pages/chat.html" class="quick-action-btn">
      <i class="bi bi-chat-dots-fill"></i>
      <span>Messages</span>
    </a>
    <a href="/pages/wishlist.html" class="quick-action-btn">
      <i class="bi bi-heart-fill"></i>
      <span>Wishlist</span>
    </a>
    <a href="/pages/transactions.html" class="quick-action-btn">
      <i class="bi bi-receipt"></i>
      <span>Transactions</span>
    </a>
    <a href="/pages/notifications.html" class="quick-action-btn">
      <i class="bi bi-bell-fill"></i>
      <span>Notifications</span>
    </a>
    <a href="/pages/products.html?type=donate" class="quick-action-btn">
      <i class="bi bi-gift-fill"></i>
      <span>Free Items</span>
    </a>
  </div>
`;

/* ── Activity Feed ───────────────────────────────────────── */
const renderActivityFeed = (activity) => `
  <div class="dashboard-panel">
    <div class="panel-header">
      <h6><i class="bi bi-activity me-2" style="color:var(--accent-500);"></i>Recent Activity</h6>
      <a href="/pages/transactions.html">View all</a>
    </div>
    <div class="panel-body">
      ${!activity || activity.length === 0
        ? `<div class="empty-state" style="padding:3rem 1rem;">
             <i class="bi bi-activity empty-state-icon"></i>
             <h5>No activity yet</h5>
             <p>Your transactions, reservations and notifications will appear here.</p>
           </div>`
        : activity.map(item => renderActivityItem(item)).join('')
      }
    </div>
  </div>
`;

/* ── Single activity item ────────────────────────────────── */
const renderActivityItem = (item) => {
  const isTransaction = item.type === 'transaction';
  const icon = isTransaction
    ? TYPE_ICON[item.subtype]   || 'bi-arrow-left-right'
    : NOTIF_ICON[item.subtype] || 'bi-bell-fill';
  const color = isTransaction
    ? TYPE_COLOR[item.subtype]   || 'var(--gray-400)'
    : NOTIF_COLOR[item.subtype] || 'var(--gray-400)';

  const dot_opacity = (item.is_read === 0 || item.is_read === undefined)
    ? '1'
    : '0.4';

  return `
    <a href="${item.link || '#'}"
       class="activity-item" style="text-decoration:none;">
      <!-- Icon dot -->
      <div style="
        width:34px;height:34px;border-radius:var(--radius-md);
        background:${color}18;
        display:flex;align-items:center;justify-content:center;
        flex-shrink:0;
      ">
        <i class="bi ${icon}" style="color:${color};font-size:.9rem;"></i>
      </div>

      <!-- Text -->
      <div class="activity-body" style="flex:1;min-width:0;">
        <div class="activity-text" style="
          ${!item.is_read && item.type === 'notification' ? 'font-weight:600;' : ''}
        ">
          ${item.title}
        </div>
        <div style="
          font-size:var(--text-xs);color:var(--gray-400);
          white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
          max-width:100%;
        ">
          ${item.detail}
        </div>
        <div class="activity-time">
          ${window.timeAgo ? window.timeAgo(item.created_at) : new Date(item.created_at).toLocaleDateString()}
        </div>
      </div>

      <!-- Unread indicator -->
      ${item.type === 'notification' && !item.is_read
        ? `<div style="
             width:8px;height:8px;border-radius:50%;
             background:var(--accent-500);flex-shrink:0;
             opacity:${dot_opacity};
           "></div>`
        : ''
      }
    </a>
  `;
};

/* ── My Listings Panel ───────────────────────────────────── */
const renderMyListingsPanel = (listings) => {
  const TYPE_LABEL = { sell:'Sale', rent:'Rent', exchange:'Exchange', donate:'Free' };
  const TYPE_CLASS = {
    sell:'badge-sell', rent:'badge-rent',
    exchange:'badge-exchange', donate:'badge-donate',
  };

  return `
    <div class="dashboard-panel">
      <div class="panel-header">
        <h6><i class="bi bi-tags me-2" style="color:var(--accent-500);"></i>My Listings</h6>
        <a href="/pages/profile.html#listings">View all</a>
      </div>
      <div class="panel-body">
        ${!listings || listings.length === 0
          ? `<div class="empty-state" style="padding:2rem 1rem;">
               <i class="bi bi-tags empty-state-icon"></i>
               <p>No listings yet.</p>
               <a href="/pages/sell.html" class="btn btn-accent btn-sm">Post First Listing</a>
             </div>`
          : listings.map(p => `
              <a href="/pages/product-detail.html?id=${p.id}"
                 class="my-listing-row" style="text-decoration:none;">
                <img src="${p.primary_image || '/assets/images/placeholder.svg'}"
                     alt="${p.title}" class="my-listing-thumb"
                     onerror="this.src='/assets/images/placeholder.svg'"/>
                <div class="my-listing-info">
                  <div class="my-listing-title">${p.title}</div>
                  <div class="my-listing-price">
                    <span class="badge ${TYPE_CLASS[p.listing_type]}"
                          style="font-size:.6rem;">
                      ${TYPE_LABEL[p.listing_type]}
                    </span>
                    ${p.listing_type !== 'donate' && p.listing_type !== 'exchange'
                      ? `<span style="margin-left:.3rem;font-weight:600;color:var(--primary-900);">
                           ${rupee(p.price)}
                         </span>`
                      : ''
                    }
                    <span style="color:var(--gray-400);font-size:.65rem;margin-left:.3rem;">
                      • ${p.views} views
                    </span>
                  </div>
                </div>
                <div class="my-listing-status">
                  <span class="badge ${p.is_available ? 'badge-completed' : 'badge-cancelled'}"
                        style="font-size:.6rem;">
                    ${p.is_available ? 'Active' : 'Off'}
                  </span>
                </div>
              </a>
            `).join('')
        }
        <div style="padding:.85rem 1.25rem;border-top:1px solid var(--gray-100);">
          <a href="/pages/sell.html" class="btn btn-outline-primary btn-sm w-100">
            <i class="bi bi-plus-lg me-1"></i>Add New Listing
          </a>
        </div>
      </div>
    </div>
  `;
};

/* ── Donation Stats Card ─────────────────────────────────── */
const renderDonationCard = (stats) => {
  if (!stats) return '';

  const total = (stats.items_donated || 0) + (stats.items_received || 0);

  return `
    <div style="
      background:linear-gradient(135deg,#fdf2f8 0%,#fce7f3 100%);
      border:1px solid #f9a8d4;border-radius:var(--radius-xl);
      padding:1.25rem 1.5rem;box-shadow:var(--shadow-card);
    ">
      <div style="display:flex;align-items:center;gap:.65rem;margin-bottom:1rem;">
        <div style="
          width:36px;height:36px;border-radius:var(--radius-md);
          background:linear-gradient(135deg,#ec4899,#be185d);
          display:flex;align-items:center;justify-content:center;
          color:#fff;font-size:1rem;flex-shrink:0;
        "><i class="bi bi-gift-fill"></i></div>
        <h6 style="margin:0;font-weight:700;color:var(--primary-900);">
          Community Giving
        </h6>
      </div>

      ${total > 0 ? `
        <div style="
          background:rgba(255,255,255,.7);border-radius:var(--radius-md);
          padding:.7rem 1rem;margin-bottom:.75rem;text-align:center;
        ">
          <div style="font-size:1.75rem;font-weight:900;font-family:var(--font-heading);
                       color:#be185d;">${total}</div>
          <div style="font-size:.68rem;color:var(--gray-500);text-transform:uppercase;
                       letter-spacing:.4px;">Items Exchanged</div>
        </div>
      ` : ''}

      <div class="row g-2 mb-3">
        <div class="col-6">
          <div style="background:rgba(255,255,255,.7);border-radius:var(--radius-sm);
                      padding:.55rem .5rem;text-align:center;">
            <div style="font-size:1.25rem;font-weight:800;font-family:var(--font-heading);
                         color:var(--primary-900);">${stats.items_donated || 0}</div>
            <div style="font-size:.62rem;color:var(--gray-500);">Given</div>
          </div>
        </div>
        <div class="col-6">
          <div style="background:rgba(255,255,255,.7);border-radius:var(--radius-sm);
                      padding:.55rem .5rem;text-align:center;">
            <div style="font-size:1.25rem;font-weight:800;font-family:var(--font-heading);
                         color:var(--primary-900);">${stats.items_received || 0}</div>
            <div style="font-size:.62rem;color:var(--gray-500);">Received</div>
          </div>
        </div>
      </div>

      ${stats.active_claims > 0 ? `
        <div style="
          background:rgba(255,255,255,.8);border:1px solid #fca5a5;
          border-radius:var(--radius-sm);padding:.5rem .85rem;
          display:flex;justify-content:space-between;align-items:center;
          margin-bottom:.75rem;
        ">
          <span style="font-size:var(--text-xs);color:var(--gray-600);">
            <i class="bi bi-clock me-1"></i>Active Claims
          </span>
          <span class="badge badge-pending">${stats.active_claims}</span>
        </div>
      ` : ''}

      <div style="display:flex;gap:.4rem;">
        <a href="/pages/products.html?type=donate"
           class="btn btn-sm flex-fill"
           style="background:#be185d;color:#fff;border:none;font-size:var(--text-xs);">
          <i class="bi bi-grid me-1"></i>Browse
        </a>
        <a href="/pages/sell.html"
           class="btn btn-sm btn-outline-secondary flex-fill"
           style="font-size:var(--text-xs);">
          <i class="bi bi-gift me-1"></i>Donate
        </a>
      </div>
    </div>
  `;
};

/* ── Update navbar badges ────────────────────────────────── */
const updateNavbarBadges = (unread) => {
  if (!unread) return;

  const notifBadge = $('navNotifBadge');
  const msgBadge   = $('navMsgBadge');

  if (notifBadge) {
    const n = unread.notifications || 0;
    if (n > 0) {
      notifBadge.textContent  = n > 9 ? '9+' : n;
      notifBadge.style.display = 'inline-flex';
    } else {
      notifBadge.style.display = 'none';
    }
  }

  if (msgBadge) {
    const c = unread.chat || 0;
    if (c > 0) {
      msgBadge.textContent  = c > 9 ? '9+' : c;
      msgBadge.style.display = 'inline-flex';
    } else {
      msgBadge.style.display = 'none';
    }
  }
};

/* ── Auto-refresh quick stats every 60 seconds ───────────── */
const startAutoRefresh = () => {
  refreshTimer = setInterval(async () => {
    try {
      const data = await API.get('/dashboard/quick-stats');
      const qs   = data?.data;
      if (!qs) return;

      updateNavbarBadges({
        notifications: qs.unread_notifications,
        chat:          qs.unread_chat,
      });

      // Update pending reservation alert count if visible
      const pendingBadge = document.querySelector('.pending-seller-count');
      if (pendingBadge && qs.active_reservations !== undefined) {
        pendingBadge.textContent = qs.active_reservations;
      }
    } catch { /* Silent */ }
  }, 60000);
};

/* ── Stop refresh on page unload ─────────────────────────── */
window.addEventListener('beforeunload', () => {
  if (refreshTimer) clearInterval(refreshTimer);
});

/* ── Boot ────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', init);