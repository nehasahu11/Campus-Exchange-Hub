const TOAST_ICONS = {
  success: 'bi-check-circle-fill',
  error:   'bi-x-circle-fill',
  warning: 'bi-exclamation-triangle-fill',
  info:    'bi-info-circle-fill',
};

window.showToast = (type = 'info', title = '', message = '', duration = 4000) => {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container    = document.createElement('div');
    container.id = 'toastContainer';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `app-toast toast-${type}`;
  toast.innerHTML = `
    <i class="bi ${TOAST_ICONS[type] || TOAST_ICONS.info} toast-icon"></i>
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
        <span class="badge" id="navNotifBadge" style="display:none;">0</span>
      </a>
      <a href="/pages/wishlist.html" class="nav-icon-btn" title="Wishlist">
        <i class="bi bi-heart"></i>
      </a>
      <a href="/pages/chat.html" class="nav-icon-btn" title="Messages">
        <i class="bi bi-chat-dots"></i>
        <span class="badge" id="navMsgBadge" style="display:none;">0</span>
      </a>
      <div class="dropdown">
        <button class="nav-icon-btn dropdown-toggle" data-bs-toggle="dropdown"
                style="width:auto;gap:.4rem;padding:.3rem .6rem;border:none;">
          ${avatar}
        </button>
        <ul class="dropdown-menu dropdown-menu-end">
          <li class="px-3 py-2">
            <div style="font-weight:600;font-size:.82rem;color:#fff;">${user.name}</div>
            <div style="font-size:.72rem;color:rgba(255,255,255,.45);">${user.email}</div>
          </li>
          <li><hr class="dropdown-divider"></li>
          <li><a class="dropdown-item" href="/pages/dashboard.html"><i class="bi bi-speedometer2 me-2"></i>Dashboard</a></li>
          <li><a class="dropdown-item" href="/pages/profile.html"><i class="bi bi-person me-2"></i>My Profile</a></li>
          <li><a class="dropdown-item" href="/pages/sell.html"><i class="bi bi-plus-circle me-2"></i>Post Listing</a></li>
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

    loadNavBadges();
  } else {
    authArea.innerHTML = `
      <a href="/pages/login.html"    class="btn btn-outline-accent btn-sm">Log In</a>
      <a href="/pages/register.html" class="btn btn-accent btn-sm">Sign Up</a>
    `;
  }
};

const loadNavBadges = async () => {
  try {
    const [notifRes, chatRes] = await Promise.all([
      window.API.get('/notifications/count'),
      window.API.get('/chat/unread'),
    ]);
    const n = notifRes?.data?.unreadCount || 0;
    const c = chatRes?.data?.count        || 0;
    const nb = document.getElementById('navNotifBadge');
    const cb = document.getElementById('navMsgBadge');
    if (nb) { nb.textContent = n > 9 ? '9+' : n; nb.style.display = n > 0 ? 'inline-flex' : 'none'; }
    if (cb) { cb.textContent = c > 9 ? '9+' : c; cb.style.display = c > 0 ? 'inline-flex' : 'none'; }
  } catch {}
};

const initScrollTop = () => {
  let btn = document.getElementById('scrollTopBtn');
  if (!btn) {
    btn    = document.createElement('button');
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

const highlightActiveNav = () => {
  const path = window.location.pathname;
  document.querySelectorAll('#mainNavbar .nav-link').forEach(link => {
    const href = link.getAttribute('href');
    if (href && href !== '/' && path.includes(href)) link.classList.add('active');
  });
};

window.productCardHTML = (p) => {
  const typeLabel = { sell:'For Sale', rent:'For Rent', exchange:'Exchange', donate:'Free' };
  const typeClass = { sell:'badge-sell', rent:'badge-rent', exchange:'badge-exchange', donate:'badge-donate' };

  const priceDisplay = p.listing_type === 'donate'
    ? `<div class="product-card-price free">Free</div>`
    : p.listing_type === 'exchange'
    ? `<div class="product-card-price exchange-price"><i class="bi bi-arrow-left-right me-1"></i>Exchange</div>`
    : `<div class="product-card-price">₹${Number(p.price).toLocaleString('en-IN')}</div>`;

  const imgSrc       = p.primary_image || '/assets/images/placeholder.svg';
  const sellerInit   = p.seller_name ? p.seller_name.charAt(0).toUpperCase() : '?';
  const sellerAvatar = p.seller_avatar
    ? `<img src="${p.seller_avatar}" alt="" style="width:22px;height:22px;border-radius:50%;object-fit:cover;flex-shrink:0;">`
    : `<div style="width:22px;height:22px;border-radius:50%;background:var(--accent-400);display:flex;align-items:center;justify-content:center;font-size:.6rem;font-weight:800;color:var(--primary-900);flex-shrink:0;">${sellerInit}</div>`;

  return `
    <div class="product-card" onclick="window.location='/pages/product-detail.html?id=${p.id}'">
      <div class="product-card-img">
        <img src="${imgSrc}" alt="${p.title}" loading="lazy"
             onerror="this.src='/assets/images/placeholder.svg'">
        <span class="product-card-type badge ${typeClass[p.listing_type] || ''}">
          ${typeLabel[p.listing_type] || p.listing_type}
        </span>
        <button class="product-card-wishlist ${p.is_wishlisted ? 'wishlisted' : ''}"
                onclick="event.stopPropagation();toggleWishlist(${p.id},this)"
                title="${p.is_wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}">
          <i class="bi ${p.is_wishlisted ? 'bi-heart-fill' : 'bi-heart'}"></i>
        </button>
        ${!p.is_available ? `<div class="product-card-unavailable-tag">Unavailable</div>` : ''}
      </div>
      <div class="product-card-body">
        <div class="product-card-category">${p.category_name || ''}</div>
        <div class="product-card-title">${p.title}</div>
        ${priceDisplay}
        <div class="product-card-meta">${(p.condition_type || '').replace('_',' ')} · ${p.location || 'On Campus'}</div>
        <div class="product-card-footer">
          <div class="product-card-seller">
            ${sellerAvatar}
            <span>${p.seller_name || 'Unknown'}</span>
          </div>
          ${p.avg_rating
            ? `<div class="star-rating">
                 <i class="bi bi-star-fill star-filled" style="font-size:.75rem;"></i>
                 <span style="font-size:.72rem;color:var(--gray-500);font-weight:600;">${Number(p.avg_rating).toFixed(1)}</span>
               </div>`
            : ''
          }
        </div>
      </div>
    </div>
  `;
};

window.toggleWishlist = async (productId, btn) => {
  if (!window.API.isLoggedIn()) { window.location.href = '/pages/login.html'; return; }
  const liked = btn.classList.contains('wishlisted');
  try {
    if (liked) {
      await window.API.del(`/wishlist/${productId}`);
      btn.classList.remove('wishlisted');
      btn.querySelector('i').className = 'bi bi-heart';
      showToast('info', 'Removed', 'Removed from wishlist.');
    } else {
      await window.API.post('/wishlist', { product_id: productId });
      btn.classList.add('wishlisted');
      btn.querySelector('i').className = 'bi bi-heart-fill';
      showToast('success', 'Saved!', 'Added to your wishlist.');
    }
  } catch (err) { showToast('error', 'Error', err.message); }
};

window.renderStars = (rating, size = 0.95) => {
  const full  = Math.floor(rating);
  const half  = rating % 1 >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  const s     = `font-size:${size}rem;`;
  return [
    ...Array(full).fill(`<i class="bi bi-star-fill star-filled" style="${s}"></i>`),
    ...Array(half).fill(`<i class="bi bi-star-half star-half" style="${s}"></i>`),
    ...Array(empty).fill(`<i class="bi bi-star star-empty" style="${s}"></i>`),
  ].join('');
};

window.timeAgo = (dateStr) => {
  const seconds = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (seconds < 60)    return 'just now';
  if (seconds < 3600)  return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hrs ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
  if (seconds < 2592000) return `${Math.floor(seconds / 604800)} weeks ago`;
  if (seconds < 31536000) return `${Math.floor(seconds / 2592000)} months ago`;
  return `${Math.floor(seconds / 31536000)} years ago`;
};

document.addEventListener('DOMContentLoaded', () => {
  renderNavbar();
  initScrollTop();
  highlightActiveNav();
});