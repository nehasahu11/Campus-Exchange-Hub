/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Wishlist Page
   Page: wishlist.html
═══════════════════════════════════════════════════════════ */

let wishlistItems = [];

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.includes('wishlist.html')) return;
  API.requireAuth();
  loadWishlist();
});

const loadWishlist = async () => {
  const container = document.getElementById('wishlistContainer');
  const countEl   = document.getElementById('wishlistCount');

  if (!container) {
    console.error('wishlistContainer element not found in HTML');
    return;
  }

  container.innerHTML = `
    <div class="text-center py-5">
      <div class="spinner-border" style="color:var(--accent-500);"></div>
      <p style="margin-top:1rem;color:var(--gray-400);font-size:var(--text-sm);">
        Loading your wishlist…
      </p>
    </div>
  `;

  try {
    const res    = await API.get('/wishlist');
    wishlistItems = res?.data?.items || [];

    if (countEl) {
      countEl.textContent = wishlistItems.length > 0
        ? `(${wishlistItems.length})`
        : '';
    }

    if (wishlistItems.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="bi bi-heart empty-state-icon"></i>
          <h5>Your wishlist is empty</h5>
          <p>Browse listings and tap the ♡ heart icon on any item to save it here.</p>
          <a href="/pages/products.html" class="btn btn-accent btn-sm">
            <i class="bi bi-grid me-1"></i>Browse Listings
          </a>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div style="font-size:var(--text-sm);color:var(--gray-500);">
          <strong>${wishlistItems.length}</strong>
          saved item${wishlistItems.length !== 1 ? 's' : ''}
        </div>
        <button class="btn btn-outline-danger btn-sm" onclick="clearAllWishlist()">
          <i class="bi bi-trash me-1"></i>Clear All
        </button>
      </div>
      <div class="row row-cols-2 row-cols-md-3 row-cols-lg-4 g-3" id="wishlistGrid">
        ${wishlistItems.map(p => `
          <div class="col" id="wcard_${p.id}">
            ${window.productCardHTML ? window.productCardHTML(p) : ''}
          </div>
        `).join('')}
      </div>
    `;
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="bi bi-exclamation-circle empty-state-icon"></i>
        <h5>Could not load wishlist</h5>
        <p>${err.message || 'Please try again.'}</p>
        <button class="btn btn-primary btn-sm" onclick="loadWishlist()">
          <i class="bi bi-arrow-clockwise me-1"></i>Retry
        </button>
      </div>
    `;
  }
};

window.clearAllWishlist = async () => {
  if (!confirm(`Remove all ${wishlistItems.length} item${wishlistItems.length !== 1 ? 's' : ''} from your wishlist?`)) return;
  try {
    await API.del('/wishlist');
    showToast('success', 'Cleared', 'Your wishlist has been emptied.');
    wishlistItems = [];
    loadWishlist();
  } catch (err) {
    showToast('error', 'Error', err.message);
  }
};