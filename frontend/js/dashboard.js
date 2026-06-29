let dashData     = null;
let refreshTimer = null;
const $d = (id) => document.getElementById(id);

document.addEventListener('DOMContentLoaded', () => {
  API.requireAuth();
  loadDashboard();
});

const loadDashboard = async () => {
  const container = $d('dashboardContainer');
  if (!container) return;

  container.innerHTML = `
    <div class="skeleton" style="height:120px;border-radius:var(--radius-xl);margin-bottom:1.75rem;"></div>
    <div class="row g-3 mb-3">
      ${Array(4).fill('<div class="col-sm-6 col-lg-3"><div class="skeleton" style="height:110px;border-radius:var(--radius-xl);"></div></div>').join('')}
    </div>
    <div class="skeleton" style="height:60px;border-radius:var(--radius-xl);margin-bottom:1.75rem;"></div>
    <div class="row g-3">
      <div class="col-lg-8"><div class="skeleton" style="height:360px;border-radius:var(--radius-xl);"></div></div>
      <div class="col-lg-4"><div class="skeleton" style="height:360px;border-radius:var(--radius-xl);"></div></div>
    </div>
  `;

  try {
    const res = await API.get('/dashboard');
    dashData  = res?.data;
    if (!dashData) throw new Error('No data returned.');
    renderDashboard();
    startAutoRefresh();
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state" style="padding:80px 24px;">
        <i class="bi bi-exclamation-circle empty-state-icon"></i>
        <h5>Could not load dashboard</h5>
        <p>${err.message || 'Please try refreshing the page.'}</p>
        <button class="btn btn-primary btn-sm" onclick="window.location.reload()">
          <i class="bi bi-arrow-clockwise me-1"></i>Retry
        </button>
      </div>
    `;
  }
};

const renderDashboard = () => {
  const container = $d('dashboardContainer');
  if (!container || !dashData) return;

  const { user, stats, reservations, recent_activity, recent_listings, unread, donation_stats } = dashData;
  const h        = new Date().getHours();
  const greeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const initial  = user?.name?.charAt(0).toUpperCase() || '?';
  const avatarHTML = user?.avatar_url
    ? `<img src="${user.avatar_url}" alt="${user.name}" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:3px solid rgba(255,255,255,.3);flex-shrink:0;"/>`
    : `<div style="width:56px;height:56px;border-radius:50%;background:rgba(232,201,126,.25);border:3px solid rgba(232,201,126,.3);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.4rem;color:var(--accent-400);flex-shrink:0;">${initial}</div>`;

  const typeLabel = { sell:'Sale', rent:'Rent', exchange:'Exchange', donate:'Free' };
  const typeClass = { sell:'badge-sell', rent:'badge-rent', exchange:'badge-exchange', donate:'badge-donate' };

  const iconMap  = { sale:'bi-tag-fill', rent:'bi-clock-fill', exchange:'bi-arrow-left-right', donation:'bi-gift-fill', message:'bi-chat-dots-fill', review:'bi-star-fill', reservation:'bi-calendar-check-fill', system:'bi-bell-fill', wishlist:'bi-heart-fill' };
  const colorMap = { sale:'#2563eb', rent:'#16a34a', exchange:'#9333ea', donation:'#be185d', message:'#2563eb', review:'#b45309', reservation:'#16a34a', system:'var(--gray-500)', wishlist:'#e11d48' };

  container.innerHTML = `
    <!-- WELCOME BANNER -->
    <div class="dashboard-welcome">
      <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;position:relative;z-index:1;">
        ${avatarHTML}
        <div style="flex:1;min-width:0;">
          <div class="welcome-greeting">${greeting},</div>
          <div class="welcome-name">${user?.name || ''}</div>
          <div class="welcome-meta">
            <i class="bi bi-building me-1"></i>${user?.college || ''}
            <span style="margin:0 .4rem;opacity:.4;">·</span>
            <i class="bi bi-credit-card me-1"></i>${user?.student_id || ''}
          </div>
          ${(unread?.total || 0) > 0
            ? `<div style="margin-top:.65rem;"><span style="background:rgba(232,201,126,.15);border:1px solid rgba(232,201,126,.25);color:rgba(255,255,255,.85);font-size:var(--text-xs);font-weight:600;padding:.35rem .85rem;border-radius:var(--radius-full);"><i class="bi bi-bell-fill me-1" style="color:var(--accent-400);"></i>${unread.total} unread update${unread.total > 1 ? 's' : ''}</span></div>`
            : ''
          }
        </div>
        <div style="display:flex;gap:.5rem;flex-wrap:wrap;flex-shrink:0;">
          <a href="/pages/sell.html" class="btn btn-accent btn-sm"><i class="bi bi-plus-lg me-1"></i>New Listing</a>
          <a href="/pages/profile.html" style="background:rgba(255,255,255,.1);color:rgba(255,255,255,.85);border:1px solid rgba(255,255,255,.2);" class="btn btn-sm"><i class="bi bi-person me-1"></i>Profile</a>
        </div>
      </div>
    </div>

    <!-- RESERVATION ALERTS -->
    ${(reservations?.pending_as_seller || 0) > 0
      ? `<div style="background:#fefcbf;border:1px solid #fbbf24;border-left:4px solid var(--color-warning);border-radius:var(--radius-md);padding:.75rem 1.1rem;margin-bottom:.6rem;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.75rem;">
           <div style="display:flex;align-items:center;gap:.65rem;"><i class="bi bi-calendar-check-fill" style="color:var(--color-warning);font-size:1rem;"></i><span style="font-size:var(--text-sm);color:var(--gray-700);">You have <strong>${reservations.pending_as_seller}</strong> pending reservation${reservations.pending_as_seller > 1 ? 's' : ''} waiting for confirmation.</span></div>
           <a href="/pages/reservations.html" class="btn btn-sm" style="background:var(--color-warning);color:#fff;border:none;">Confirm Now <i class="bi bi-arrow-right ms-1"></i></a>
         </div>`
      : ''
    }
    ${(reservations?.confirmed_as_buyer || 0) > 0
      ? `<div style="background:#eff6ff;border:1px solid #60a5fa;border-left:4px solid var(--color-info);border-radius:var(--radius-md);padding:.75rem 1.1rem;margin-bottom:.6rem;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.75rem;">
           <div style="display:flex;align-items:center;gap:.65rem;"><i class="bi bi-calendar-event-fill" style="color:var(--color-info);font-size:1rem;"></i><span style="font-size:var(--text-sm);color:var(--gray-700);">You have <strong>${reservations.confirmed_as_buyer}</strong> confirmed pickup${reservations.confirmed_as_buyer > 1 ? 's' : ''} scheduled.</span></div>
           <a href="/pages/reservations.html" class="btn btn-sm" style="background:var(--color-info);color:#fff;border:none;">View Details <i class="bi bi-arrow-right ms-1"></i></a>
         </div>`
      : ''
    }

    <!-- STATS GRID -->
    <div class="stats-grid">
      ${[
        { icon:'bi-tags-fill', cls:'stat-icon-blue',   num: stats?.active_listings    || 0, label:'Active Listings',  link:'/pages/profile.html' },
        { icon:'bi-bag-check-fill', cls:'stat-icon-green', num: stats?.completed_trades  || 0, label:'Completed Trades', link:'/pages/transactions.html' },
        { icon:'bi-heart-fill', cls:'stat-icon-purple', num: stats?.wishlist_count    || 0, label:'Wishlist Items',   link:'/pages/wishlist.html' },
        { icon:'bi-star-fill',  cls:'stat-icon-gold',   num: stats?.avg_seller_rating ? Number(stats.avg_seller_rating).toFixed(1) : '—', label:`Rating${stats?.reviews_received > 0 ? ` (${stats.reviews_received})` : ''}`, link:'/pages/profile.html' },
      ].map(c => `
        <a href="${c.link}" class="stat-card" style="text-decoration:none;">
          <div class="stat-icon ${c.cls}"><i class="bi ${c.icon}"></i></div>
          <div class="stat-info">
            <div class="stat-num">${c.num}</div>
            <div class="stat-label">${c.label}</div>
          </div>
        </a>
      `).join('')}
    </div>

    <!-- QUICK ACTIONS -->
    <div class="quick-actions-grid mb-3">
      ${[
        ['/pages/sell.html',          'bi-plus-circle-fill', 'Post Listing'],
        ['/pages/products.html',      'bi-grid-fill',        'Browse'],
        ['/pages/reservations.html',  'bi-calendar-check-fill', 'Reservations'],
        ['/pages/chat.html',          'bi-chat-dots-fill',   'Messages'],
        ['/pages/wishlist.html',      'bi-heart-fill',       'Wishlist'],
        ['/pages/transactions.html',  'bi-receipt',          'Transactions'],
        ['/pages/notifications.html', 'bi-bell-fill',        'Notifications'],
        ['/pages/products.html?type=donate', 'bi-gift-fill', 'Free Items'],
      ].map(([href, icon, label]) => `
        <a href="${href}" class="quick-action-btn">
          <i class="bi ${icon}"></i>
          <span>${label}</span>
        </a>
      `).join('')}
    </div>

    <!-- PANELS ROW -->
    <div class="row g-3 mt-1">
      <!-- ACTIVITY FEED -->
      <div class="col-lg-8">
        <div class="dashboard-panel">
          <div class="panel-header">
            <h6><i class="bi bi-activity me-2" style="color:var(--accent-500);"></i>Recent Activity</h6>
            <a href="/pages/transactions.html">View all</a>
          </div>
          ${!recent_activity || recent_activity.length === 0
            ? `<div class="empty-state" style="padding:3rem 1rem;"><i class="bi bi-activity empty-state-icon"></i><h5>No activity yet</h5><p>Your transactions and updates will appear here.</p></div>`
            : recent_activity.map(item => `
                <a href="${item.link || '#'}" class="activity-item" style="text-decoration:none;">
                  <div style="width:34px;height:34px;border-radius:var(--radius-md);background:${(colorMap[item.subtype]||'var(--gray-400)') + '18'};display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                    <i class="bi ${iconMap[item.subtype]||'bi-circle-fill'}" style="color:${colorMap[item.subtype]||'var(--gray-400)'};font-size:.9rem;"></i>
                  </div>
                  <div class="activity-body">
                    <div class="activity-text" style="${!item.is_read && item.type==='notification'?'font-weight:600;':''}">${item.title}</div>
                    <div style="font-size:var(--text-xs);color:var(--gray-400);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${item.detail}</div>
                    <div class="activity-time">${window.timeAgo ? window.timeAgo(item.created_at) : new Date(item.created_at).toLocaleDateString()}</div>
                  </div>
                  ${!item.is_read && item.type==='notification' ? `<div style="width:8px;height:8px;border-radius:50%;background:var(--accent-500);flex-shrink:0;"></div>` : ''}
                </a>
              `).join('')
          }
        </div>
      </div>

      <!-- RIGHT COLUMN -->
      <div class="col-lg-4 d-flex flex-column gap-3">
        <!-- MY LISTINGS PANEL -->
        <div class="dashboard-panel">
          <div class="panel-header">
            <h6><i class="bi bi-tags me-2" style="color:var(--accent-500);"></i>My Listings</h6>
            <a href="/pages/profile.html">View all</a>
          </div>
          ${!recent_listings || recent_listings.length === 0
            ? `<div class="empty-state" style="padding:2rem 1rem;"><i class="bi bi-tags empty-state-icon"></i><p>No listings yet.</p><a href="/pages/sell.html" class="btn btn-accent btn-sm">Post First Listing</a></div>`
            : recent_listings.map(p => `
                <a href="/pages/product-detail.html?id=${p.id}" class="my-listing-row">
                  <img src="${p.primary_image || '/assets/images/placeholder.svg'}" alt="${p.title}" class="my-listing-thumb" onerror="this.src='/assets/images/placeholder.svg'"/>
                  <div class="my-listing-info">
                    <div class="my-listing-title">${p.title}</div>
                    <div class="my-listing-price" style="display:flex;align-items:center;gap:.3rem;flex-wrap:wrap;">
                      <span class="badge ${typeClass[p.listing_type]||''}" style="font-size:.58rem;">${typeLabel[p.listing_type]||p.listing_type}</span>
                      ${p.listing_type !== 'donate' && p.listing_type !== 'exchange' ? `<span style="font-weight:600;font-size:var(--text-xs);color:var(--primary-900);">₹${Number(p.price).toLocaleString('en-IN')}</span>` : ''}
                    </div>
                  </div>
                  <span class="badge ${p.is_available?'badge-completed':'badge-cancelled'}" style="font-size:.58rem;flex-shrink:0;">${p.is_available?'Active':'Off'}</span>
                </a>
              `).join('')
          }
          <div style="padding:.85rem 1.25rem;border-top:1px solid var(--gray-100);">
            <a href="/pages/sell.html" class="btn btn-outline-primary btn-sm w-100"><i class="bi bi-plus-lg me-1"></i>Add New Listing</a>
          </div>
        </div>

        <!-- DONATION CARD -->
        ${donation_stats ? `
          <div style="background:linear-gradient(135deg,#fdf2f8,#fce7f3);border:1px solid #f9a8d4;border-radius:var(--radius-xl);padding:1.25rem 1.5rem;box-shadow:var(--shadow-card);">
            <div style="display:flex;align-items:center;gap:.65rem;margin-bottom:1rem;">
              <div style="width:36px;height:36px;border-radius:var(--radius-md);background:linear-gradient(135deg,#ec4899,#be185d);display:flex;align-items:center;justify-content:center;color:#fff;font-size:1rem;flex-shrink:0;">
                <i class="bi bi-gift-fill"></i>
              </div>
              <h6 style="margin:0;font-weight:700;color:var(--primary-900);">Community Giving</h6>
            </div>
            <div class="row g-2 mb-3">
              <div class="col-6"><div style="background:rgba(255,255,255,.7);border-radius:var(--radius-sm);padding:.6rem .5rem;text-align:center;"><div style="font-size:1.35rem;font-weight:900;font-family:var(--font-heading);color:var(--primary-900);">${donation_stats.items_donated || 0}</div><div style="font-size:.62rem;color:var(--gray-500);">Items Given</div></div></div>
              <div class="col-6"><div style="background:rgba(255,255,255,.7);border-radius:var(--radius-sm);padding:.6rem .5rem;text-align:center;"><div style="font-size:1.35rem;font-weight:900;font-family:var(--font-heading);color:var(--primary-900);">${donation_stats.items_received || 0}</div><div style="font-size:.62rem;color:var(--gray-500);">Items Received</div></div></div>
            </div>
            <div style="display:flex;gap:.4rem;">
              <a href="/pages/products.html?type=donate" class="btn btn-sm flex-fill" style="background:#be185d;color:#fff;border:none;font-size:var(--text-xs);">Browse Free</a>
              <a href="/pages/sell.html" class="btn btn-sm btn-outline-secondary flex-fill" style="font-size:var(--text-xs);">Donate Item</a>
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;

  // Update nav badges
  const nb = document.getElementById('navNotifBadge');
  const cb = document.getElementById('navMsgBadge');
  if (nb && unread) { const n = unread.notifications || 0; nb.textContent = n > 9 ? '9+' : n; nb.style.display = n > 0 ? 'inline-flex' : 'none'; }
  if (cb && unread) { const c = unread.chat || 0; cb.textContent = c > 9 ? '9+' : c; cb.style.display = c > 0 ? 'inline-flex' : 'none'; }
};

const startAutoRefresh = () => {
  refreshTimer = setInterval(async () => {
    try {
      const res = await API.get('/dashboard/quick-stats');
      const qs  = res?.data;
      if (!qs) return;
      const nb = document.getElementById('navNotifBadge');
      const cb = document.getElementById('navMsgBadge');
      if (nb) { const n = qs.unread_notifications || 0; nb.textContent = n > 9 ? '9+' : n; nb.style.display = n > 0 ? 'inline-flex' : 'none'; }
      if (cb) { const c = qs.unread_chat || 0; cb.textContent = c > 9 ? '9+' : c; cb.style.display = c > 0 ? 'inline-flex' : 'none'; }
    } catch {}
  }, 60000);
};

window.addEventListener('beforeunload', () => { if (refreshTimer) clearInterval(refreshTimer); });