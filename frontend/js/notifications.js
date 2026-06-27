/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Notifications Module
   Page: notifications.html
   Features:
     - Chronological list — unread grouped at top
     - Type-specific icons and colour coding
     - Mark individual notification as read on click
     - Mark all as read button
     - Unread count badge in header
     - Navigate to linked page on click
     - Empty state
     - Delete old notifications
═══════════════════════════════════════════════════════════ */

/* ── State ───────────────────────────────────────────────── */
let notifications = [];
let unreadCount   = 0;

/* ── Helpers ─────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);

const NOTIF_CONFIG = {
  message:     { icon: 'bi-chat-dots-fill',     bg: '#dbeafe', color: '#2563eb', label: 'Message'     },
  review:      { icon: 'bi-star-fill',          bg: '#fef9c3', color: '#b45309', label: 'Review'      },
  reservation: { icon: 'bi-calendar-check-fill',bg: '#dcfce7', color: '#166534', label: 'Reservation' },
  wishlist:    { icon: 'bi-heart-fill',         bg: '#fce7f3', color: '#9d174d', label: 'Wishlist'    },
  system:      { icon: 'bi-bell-fill',          bg: '#f1f5f9', color: '#64748b', label: 'System'      },
};

const getConfig = (type) => NOTIF_CONFIG[type] || NOTIF_CONFIG.system;

/* ── Init ────────────────────────────────────────────────── */
const init = async () => {
  API.requireAuth();
  await loadNotifications();
  attachListeners();
};

/* ── Load ────────────────────────────────────────────────── */
const loadNotifications = async () => {
  const listEl = $('notifList');
  if (!listEl) return;

  listEl.innerHTML = `
    <div class="text-center py-5">
      <div class="spinner-border" style="color:var(--accent-500);"></div>
    </div>
  `;

  try {
    const data    = await API.get('/notifications');
    notifications = data?.data?.notifications || [];
    unreadCount   = data?.data?.unreadCount   || 0;

    updateUnreadBadge();
    renderList();
  } catch (err) {
    listEl.innerHTML = `
      <div class="empty-state">
        <i class="bi bi-exclamation-circle empty-state-icon"></i>
        <h5>Could not load notifications</h5>
        <p>${err.message || 'Please refresh.'}</p>
        <button class="btn btn-primary btn-sm" onclick="window.location.reload()">
          <i class="bi bi-arrow-clockwise me-1"></i>Retry
        </button>
      </div>
    `;
  }
};

/* ── Render notification list ────────────────────────────── */
const renderList = () => {
  const listEl = $('notifList');
  if (!listEl) return;

  if (notifications.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <i class="bi bi-bell empty-state-icon"></i>
        <h5>All caught up!</h5>
        <p>No notifications yet. Activity from your listings, chats, and reservations will appear here.</p>
      </div>
    `;
    return;
  }

  // Split into unread and read
  const unread = notifications.filter(n => !n.is_read);
  const read   = notifications.filter(n =>  n.is_read);

  let html = '';

  if (unread.length > 0) {
    html += `
      <div style="
        padding:.5rem 1.25rem .3rem;
        font-size:var(--text-xs);font-weight:700;
        color:var(--gray-500);text-transform:uppercase;
        letter-spacing:.8px;background:var(--gray-50);
        border-bottom:1px solid var(--gray-100);
      ">
        <i class="bi bi-circle-fill me-1" style="color:var(--accent-500);font-size:.4rem;vertical-align:middle;"></i>
        Unread (${unread.length})
      </div>
      ${unread.map(n => renderNotifItem(n)).join('')}
    `;
  }

  if (read.length > 0) {
    html += `
      <div style="
        padding:.5rem 1.25rem .3rem;
        font-size:var(--text-xs);font-weight:700;
        color:var(--gray-400);text-transform:uppercase;
        letter-spacing:.8px;background:var(--gray-50);
        border-bottom:1px solid var(--gray-100);
        ${unread.length > 0 ? 'border-top:1px solid var(--gray-200);' : ''}
      ">
        Earlier
      </div>
      ${read.map(n => renderNotifItem(n)).join('')}
    `;
  }

  listEl.innerHTML = html;

  // Attach click listeners to each item
  listEl.querySelectorAll('.notif-item').forEach(el => {
    el.addEventListener('click', () => {
      const id   = parseInt(el.dataset.id);
      const link = el.dataset.link;
      handleNotifClick(id, link);
    });
  });
};

/* ── Single notification item ────────────────────────────── */
const renderNotifItem = (n) => {
  const cfg = getConfig(n.type);
  return `
    <div class="notif-item ${!n.is_read ? 'unread' : ''}"
         data-id="${n.id}" data-link="${n.link || ''}">
      <div class="notif-icon type-${n.type}"
           style="background:${cfg.bg};">
        <i class="bi ${cfg.icon}" style="color:${cfg.color};"></i>
      </div>
      <div class="notif-body">
        <div class="notif-title">${n.title}</div>
        <div class="notif-msg">${n.message}</div>
        <div style="
          font-size:.65rem;color:var(--gray-400);margin-top:.25rem;
          display:flex;align-items:center;gap:.4rem;
        ">
          <span class="badge" style="
            background:${cfg.bg};color:${cfg.color};
            font-size:.58rem;
          ">${cfg.label}</span>
          <span>${window.timeAgo ? window.timeAgo(n.created_at) : new Date(n.created_at).toLocaleDateString()}</span>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:.3rem;flex-shrink:0;">
        <span class="notif-time">
          ${new Date(n.created_at).toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', hour12:true })}
        </span>
        ${!n.is_read
          ? `<div style="
               width:9px;height:9px;border-radius:50%;
               background:var(--accent-500);flex-shrink:0;
             "></div>`
          : ''
        }
      </div>
    </div>
  `;
};

/* ── Handle notification click ───────────────────────────── */
const handleNotifClick = async (id, link) => {
  // Mark as read in the background
  const notif = notifications.find(n => n.id === id);
  if (notif && !notif.is_read) {
    notif.is_read = true;
    unreadCount   = Math.max(0, unreadCount - 1);
    updateUnreadBadge();
    renderList();

    try {
      await API.patch(`/notifications/${id}/read`);
    } catch { /* Silent */ }
  }

  // Navigate to linked page
  if (link && link !== 'null' && link !== '') {
    window.location.href = link;
  }
};

/* ── Mark all as read ────────────────────────────────────── */
const markAllRead = async () => {
  const btn = $('markAllRead');
  if (btn) { btn.disabled = true; btn.textContent = 'Marking…'; }

  try {
    await API.patch('/notifications/read-all');
    notifications.forEach(n => n.is_read = true);
    unreadCount = 0;
    updateUnreadBadge();
    renderList();
    showToast('success', 'Done', 'All notifications marked as read.');
  } catch (err) {
    showToast('error', 'Error', err.message || 'Could not mark as read.');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Mark all as read'; }
  }
};

/* ── Update unread badge in page header ──────────────────── */
const updateUnreadBadge = () => {
  // Update navbar badge
  const navBadge = $('navNotifBadge');
  if (navBadge) {
    if (unreadCount > 0) {
      navBadge.textContent   = unreadCount > 9 ? '9+' : unreadCount;
      navBadge.style.display = 'inline-flex';
    } else {
      navBadge.style.display = 'none';
    }
  }

  // Update page title count
  const titleCount = $('notifUnreadCount');
  if (titleCount) {
    titleCount.textContent = unreadCount > 0 ? ` (${unreadCount})` : '';
  }
};

/* ── Attach event listeners ──────────────────────────────── */
const attachListeners = () => {
  $('markAllRead')?.addEventListener('click', markAllRead);
};

/* ── Boot ────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', init);