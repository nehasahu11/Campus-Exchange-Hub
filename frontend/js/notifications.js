document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.includes('notifications.html')) return;
  API.requireAuth();
  loadNotifications();
});

const loadNotifications = async () => {
  const container = document.getElementById('notificationsContainer');
  if (!container) return;

  container.innerHTML = `<div class="text-center py-5"><div class="spinner-border" style="color:var(--accent-500);"></div></div>`;

  try {
    const res           = await API.get('/notifications');
    const notifications = res?.data?.notifications || [];
    const unreadCount   = res?.data?.unreadCount   || 0;

    const countEl = document.getElementById('unreadCount');
    if (countEl) countEl.textContent = unreadCount;

    if (notifications.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="bi bi-bell-slash empty-state-icon"></i>
          <h5>No notifications yet</h5>
          <p>You'll see updates about your listings, reservations, messages and reviews here.</p>
        </div>
      `;
      return;
    }

    const iconMap  = { message:'bi-chat-dots-fill', review:'bi-star-fill', reservation:'bi-calendar-check-fill', wishlist:'bi-heart-fill', system:'bi-bell-fill' };
    const unread   = notifications.filter(n => !n.is_read);
    const read     = notifications.filter(n =>  n.is_read);

    container.innerHTML = `
      ${unread.length > 0 ? `
        <div style="font-size:var(--text-xs);font-weight:700;color:var(--gray-400);text-transform:uppercase;letter-spacing:.8px;padding:.75rem 1.25rem;background:var(--gray-50);border-bottom:1px solid var(--gray-100);">
          Unread (${unread.length})
        </div>
        ${unread.map(n => notifItemHTML(n, iconMap)).join('')}
      ` : ''}
      ${read.length > 0 ? `
        <div style="font-size:var(--text-xs);font-weight:700;color:var(--gray-400);text-transform:uppercase;letter-spacing:.8px;padding:.75rem 1.25rem;background:var(--gray-50);border-bottom:1px solid var(--gray-100);">
          Earlier
        </div>
        ${read.map(n => notifItemHTML(n, iconMap)).join('')}
      ` : ''}
    `;
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="bi bi-exclamation-circle empty-state-icon"></i>
        <h5>Could not load notifications</h5>
        <p>${err.message}</p>
        <button class="btn btn-primary btn-sm" onclick="loadNotifications()">
          <i class="bi bi-arrow-clockwise me-1"></i>Retry
        </button>
      </div>
    `;
  }
};

const notifItemHTML = (n, iconMap) => `
  <div class="notif-item ${!n.is_read ? 'unread' : ''}"
       onclick="markAndNavigate(${n.id}, '${n.link || ''}')">
    <div class="notif-icon type-${n.type}">
      <i class="bi ${iconMap[n.type] || 'bi-bell-fill'}"></i>
    </div>
    <div class="notif-body">
      <div class="notif-title">${n.title}</div>
      <div class="notif-msg">${n.message}</div>
    </div>
    <div class="notif-time">${window.timeAgo ? window.timeAgo(n.created_at) : new Date(n.created_at).toLocaleDateString()}</div>
  </div>
`;

window.markAndNavigate = async (id, link) => {
  try { await API.patch(`/notifications/${id}/read`); } catch {}
  if (link) window.location.href = link;
};

window.markAllNotifRead = async () => {
  try {
    await API.patch('/notifications/read-all');
    showToast('success', 'Done', 'All notifications marked as read.');
    loadNotifications();
  } catch (err) { showToast('error', 'Error', err.message); }
};