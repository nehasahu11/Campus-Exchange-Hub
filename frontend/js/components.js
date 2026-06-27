/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Shared UI Components
   Navbar, Toast, Skeleton, Product Card, Wishlist, Stars
═══════════════════════════════════════════════════════════ */

/* ── Toast ───────────────────────────────────────────────── */
const TOAST_ICONS = {
  success: 'bi-check-circle-fill',
  error:   'bi-x-circle-fill',
  warning: 'bi-exclamation-triangle-fill',
  info:    'bi-info-circle-fill',
};

window.showToast = (type = 'info', title = '', message = '', duration = 4000) => {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `app-toast toast-${type}`;
  toast.innerHTML = `
    <i class="bi ${TOAST_ICONS[type]} toast-icon"></i>
    <div class="toast-body">
      ${title   ? `<div class="toast-title">${title}</div>`   : ''}
      ${message ? `<div class="toast-msg">${message}</div>` : ''}
    </div>
    <button class="toast-close"><i class="bi bi-x"></i></button>
  `;

  const close = () => {
    toast.style.transition = 'opacity .25s, transform .25s';
    toast.style.opacity    = '0';
    toast.style.transform  = 'translateX(120%)';
    setTimeout(() => toast.remove(), 280);
  };

  toast.querySelector('.toast-close').addEventListener('click', close);
  container.appendChild(toast);
  setTimeout(close, duration);
};

/* ── Navbar ──────────────────────────────────────────────── */
window.renderNavbar = () => {
  const user     = window.API?.getCurrentUser?.();
  const authArea = document.getElementById('navbarAuth');
  if (!authArea) return;

  if (user) {
    const initial = user.name ? user.name.charAt(0).toUpperCase() : '?';
    const avatar  = user.avatar_url
      ? `<img src="${user.avatar_url}" alt="${user.name}" class="nav-avatar">`
      : `<div class="nav-avatar-placeholder">${initial}</div>`;

    authArea.innerHTML = `
      <a href="/pages/notifications.html" class="nav-icon-btn" title="Notifications">
        <i class="bi bi-bell"></i>
        <span class="badge" id="navNotifBadge" style="display:none">0</span>
      </a>
      <a href="/pages/wishlist.html" class="nav-icon-btn" title="Wishlist">
        <i class="bi bi-heart"></i>
      </a>
      <a href="/pages/chat.html" class="nav-icon-btn" title="Messages">
        <i class="bi bi-chat-dots"></i>
        <span class="badge" id="navMsgBadge" style="display:none">0</span>
      </a>
      <div class="dropdown">
        <button class="nav-icon-btn dropdown-toggle" data-bs-toggle="dropdown"
                title="${user.name}" style="width:auto;gap:.4rem;padding:.3rem .6rem;">
          ${avatar}
        </button>
        <ul class="dropdown-menu dropdown-menu-end">
          <li class="px-3 py-2">
            <div class="fw-600" style="font-size:.82rem;color:#fff;">${user.name}</div>
            <div style="font-size:.72rem;color:rgba(255,255,255,.45);">${user.email}</div>
          </li>
          <li><hr class="dropdown-divider"></li>
          <li><a class="dropdown-item" href="/pages/dashboard.html"><i class="bi bi-speedometer2 me-2"></i>Dashboard</a></li>
          <li><a class="dropdown-item" href="/pages/profile.html"><i class="bi bi-person me-2"></i>My Profile</a></li>
          <li><a class="dropdown-item" href="/pages/sell.html"><i class="bi bi-plus-circle me-2"></i>Post a Listing</a></li>
          <li><a class="dropdown-item" href="/pages/reservations.html"><i class="bi bi-calendar-check me-2"></i>Reservations</a></li>
          <li><a class="dropdown-item" href="/pages/transactions.html"><i class="bi bi-receipt me-2"></i>Transactions</a></li>
          <li><hr class="dropdown-divider"></li>
          <li><a class="dropdown-item" href="#" id="navLogoutBtn"><i class="bi bi-box-arrow-right me-2"></i>Log Out</a></li>
        </ul>
      </div>
      <a href="/pages/sell.html" class="btn btn-accent btn-sm ms-1">
        <i class="bi bi-plus-lg me-1"></i>Post
      </a>
    `;

    document.getElementById('navLogoutBtn')?.addEventListener('click', (e) => {
      e.preventDefault();
      window.API.clearAuth();
      showToast('info', 'Logged out', 'See you soon!');
      setTimeout(() => window.location.href = '/', 800);
    });

    loadNavNotifCount();
  } else {
    authArea.innerHTML = `
      <a href="/pages/login.html"    class="btn btn-outline-accent btn-sm">Log In</a>
      <a href="/pages/register.html" class="btn btn-accent btn-sm">Sign Up</a>
    `;
  }
};

const loadNavNotifCount = async () => {
  try {
    const data  = await window.API.get('/notifications?unread=true');
    const count = data?.data?.unreadCount || 0;
    const badge = document.getElementById('navNotifBadge');
    if (badge && count > 0) {
      badge.textContent  = count > 9 ? '9+' : count;
      badge.style.display = 'inline-flex';
    }
  } catch { /* silent */ }
};

/* ── Scroll to Top ───────────────────────────────────────── */
const initScrollTop = () => {
  let btn = document.getElementById('scrollTopBtn');
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'scrollTopBtn';
    btn.title = 'Back to top';
    btn.innerHTML = '<i class="bi bi-arrow-up"></i>';
    document.body.appendChild(btn);
  }
  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 400);
  }, { passive: true });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
};

/* ── Active Nav Highlight ────────────────────────────────── */
const highlightActiveNav = () => {
  const path = window.location.pathname;
  document.querySelectorAll('#mainNavbar .nav-link').forEach(link => {
    const href = link.getAttribute('href');
    if (href && path.includes(href) && href !== '/') {
      link.classList.add('active');
    }
  });
};

/* ── Skeleton Loader ─────────────────────────────────────── */
window.skeletonCard = () => `
  <div class="skeleton-card">
    <div class="skeleton skeleton-img"></div>
    <div style="padding:.9rem 1rem;">
      <div class="skeleton skeleton-line short"></div>
      <div class="skeleton skeleton-line medium" style="margin-top:6px;"></div>
      <div class="skeleton skeleton-line full"   style="margin-top:6px;"></div>
    </div>
  </div>
`;

window.renderSkeletonGrid = (container, count = 8) => {
  container.innerHTML = Array.from({ length: count }, () =>
    `<div class="col">${window.skeletonCard()}</div>`
  ).join('');
};

/* ── Product Card HTML ───────────────────────────────────── */
window.productCardHTML = (product) => {
  const typeLabel = { sell:'For Sale', rent:'For Rent', exchange:'Exchange', donate:'Free' };
  const typeClass = { sell:'badge-sell', rent:'badge-rent', exchange:'badge-exchange', donate:'badge-donate' };

  const priceDisplay = product.listing_type === 'donate'
    ? `<div class="product-card-price free">Free</div>`
    : product.listing_type === 'exchange'
    ? `<div class="product-card-price exchange-price"><i class="bi bi-arrow-left-right me-1"></i>Exchange</div>`
    : `<div class="product-card-price">₹${Number(product.price).toLocaleString('en-IN')}</div>`;

  const imgSrc        = product.primary_image || '/assets/images/placeholder.svg';
  const sellerInitial = product.seller_name ? product.seller_name.charAt(0) : '?';
  const sellerAvatar  = product.seller_avatar
    ? `<img src="${product.seller_avatar}" alt="">`
    : `<div style="width:22px;height:22px;border-radius:50%;background:var(--accent-400);display:flex;align-items:center;justify-content:center;font-size:.6rem;font-weight:800;color:var(--primary-900);flex-shrink:0;">${sellerInitial}</div>`;

  return `
    <div class="product-card" onclick="window.location='/pages/product-detail.html?id=${product.id}'">
      <div class="product-card-img">
        <img src="${imgSrc}" alt="${product.title}" loading="lazy"
             onerror="this.src='/assets/images/placeholder.svg'">
        <span class="product-card-type badge ${typeClass[product.listing_type]}">
          ${typeLabel[product.listing_type]}
        </span>
        <button class="product-card-wishlist ${product.is_wishlisted ? 'wishlisted' : ''}"
                onclick="event.stopPropagation();toggleWishlist(${product.id},this)"
                title="${product.is_wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}">
          <i class="bi ${product.is_wishlisted ? 'bi-heart-fill' : 'bi-heart'}"></i>
        </button>
        ${!product.is_available ? `<div class="product-card-unavailable-tag">Unavailable</div>` : ''}
      </div>
      <div class="product-card-body">
        <div class="product-card-category">${product.category_name || ''}</div>
        <div class="product-card-title">${product.title}</div>
        ${priceDisplay}
        <div class="product-card-meta">${product.condition_type?.replace('_',' ') || ''} • ${product.location || 'On Campus'}</div>
        <div class="product-card-footer">
          <div class="product-card-seller">
            ${sellerAvatar}
            <span>${product.seller_name || 'Unknown'}</span>
          </div>
          ${product.avg_rating ? `
            <div class="star-rating">
              <i class="bi bi-star-fill star-filled" style="font-size:.75rem;"></i>
              <span style="font-size:.72rem;color:var(--gray-500);font-weight:600;">${Number(product.avg_rating).toFixed(1)}</span>
            </div>` : ''}
        </div>
      </div>
    </div>
  `;
};

/* ── Global Wishlist Toggle ──────────────────────────────── */
window.toggleWishlist = async (productId, btn) => {
  if (!window.API.isLoggedIn()) { window.location.href = '/pages/login.html'; return; }
  const wishlisted = btn.classList.contains('wishlisted');
  try {
    if (wishlisted) {
      await window.API.del(`/wishlist/${productId}`);
      btn.classList.remove('wishlisted');
      btn.querySelector('i').className = 'bi bi-heart';
      btn.title = 'Add to wishlist';
      showToast('info', 'Removed', 'Removed from wishlist.');
    } else {
      await window.API.post('/wishlist', { product_id: productId });
      btn.classList.add('wishlisted');
      btn.querySelector('i').className = 'bi bi-heart-fill';
      btn.title = 'Remove from wishlist';
      showToast('success', 'Saved!', 'Added to your wishlist.');
    }
  } catch (err) {
    showToast('error', 'Error', err.message);
  }
};

/* ── Star Renderer ───────────────────────────────────────── */
window.renderStars = (rating, maxStars = 5) => {
  const full  = Math.floor(rating);
  const half  = rating % 1 >= 0.5 ? 1 : 0;
  const empty = maxStars - full - half;
  return [
    ...Array(full).fill('<i class="bi bi-star-fill star-filled"></i>'),
    ...Array(half).fill('<i class="bi bi-star-half star-half"></i>'),
    ...Array(empty).fill('<i class="bi bi-star star-empty"></i>'),
  ].join('');
};

/* ── Time Ago ────────────────────────────────────────────── */
window.timeAgo = (dateString) => {
  const seconds = Math.floor((Date.now() - new Date(dateString)) / 1000);
  const steps = [
    [60,       'just now',   0],
    [3600,     'min ago',    60],
    [86400,    'hrs ago',    3600],
    [604800,   'days ago',   86400],
    [2592000,  'weeks ago',  604800],
    [31536000, 'months ago', 2592000],
    [Infinity, 'years ago',  31536000],
  ];
  for (const [max, label, div] of steps) {
    if (seconds < max) {
      if (div === 0) return label;
      return `${Math.floor(seconds / div)} ${label}`;
    }
  }
};

/* ── Init ────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  renderNavbar();
  initScrollTop();
  highlightActiveNav();
  if (typeof window.initNavbarSearch === 'function') {
    window.initNavbarSearch();
  }
});