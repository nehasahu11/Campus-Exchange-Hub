document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.includes('wishlist.html')) return;
  API.requireAuth();
  loadWishlist();
});

let wishlistItems = [];

const loadWishlist = async () => {
  const container = document.getElementById('wishlistContainer');
  const countEl   = document.getElementById('wishlistCount');
  if (!container) return;

  container.innerHTML = `
    <div class="row row-cols-2 row-cols-md-3 row-cols-lg-4 g-3">
      ${Array(8).fill(`<div class="col"><div class="skeleton-card"><div class="skeleton skeleton-img"></div><div style="padding:.9rem 1rem;"><div class="skeleton skeleton-line short"></div><div class="skeleton skeleton-line medium" style="margin-top:6px;"></div></div></div></div>`).join('')}
    </div>
  `;

  try {
    const res    = await API.get('/wishlist');
    wishlistItems = res?.data?.items || [];
    if (countEl) countEl.textContent = wishlistItems.length;

    if (wishlistItems.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="bi bi-heart empty-state-icon"></i>
          <h5>Your wishlist is empty</h5>
          <p>Browse listings and tap the heart to save items you love.</p>
          <a href="/pages/products.html" class="btn btn-accent btn-sm"><i class="bi bi-grid me-1"></i>Browse Listings</a>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div style="font-size:var(--text-sm);color:var(--gray-500);">
          <strong>${wishlistItems.length}</strong> saved item${wishlistItems.length !== 1 ? 's' : ''}
        </div>
        <button class="btn btn-outline-danger btn-sm" onclick="clearWishlist()">
          <i class="bi bi-trash me-1"></i>Clear All
        </button>
      </div>
      <div class="row row-cols-2 row-cols-md-3 row-cols-lg-4 g-3" id="wishlistGrid">
        ${wishlistItems.map(p => `<div class="col" id="wcard_${p.id}">${window.productCardHTML(p)}</div>`).join('')}
      </div>
    `;
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="bi bi-exclamation-circle empty-state-icon"></i>
        <h5>Could not load wishlist</h5>
        <p>${err.message}</p>
        <button class="btn btn-primary btn-sm" onclick="loadWishlist()">Retry</button>
      </div>
    `;
  }
};

window.clearWishlist = async () => {
  if (!confirm(`Remove all ${wishlistItems.length} items from your wishlist?`)) return;
  try {
    await API.del('/wishlist');
    showToast('success', 'Cleared', 'Your wishlist has been emptied.');
    loadWishlist();
  } catch (err) { showToast('error', 'Error', err.message); }
};