/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Wishlist Module
   Page: wishlist.html
   Features:
     - Load all wishlisted products with full cards
     - Remove individual items with animated fade-out
     - Clear entire wishlist with confirmation
     - Sort by: date added, price, availability
     - Empty state with browse CTA
     - Real-time count update in page header
═══════════════════════════════════════════════════════════ */

/* ── State ───────────────────────────────────────────────── */
let wishlistItems  = [];
let currentSort    = 'date_added';

/* ── Helpers ─────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);

/* ── Init ────────────────────────────────────────────────── */
const init = async () => {
  API.requireAuth();
  await loadWishlist();
  renderSortControls();
  attachSortListener();
};

/* ── Load wishlist data ──────────────────────────────────── */
const loadWishlist = async () => {
  const grid      = $('wishlistGrid');
  const statsEl   = $('wishlistStats');
  if (!grid) return;

  grid.innerHTML = `
    <div class="col-12 text-center py-5">
      <div class="spinner-border" style="color:var(--accent-500);"></div>
    </div>
  `;

  try {
    const data    = await API.get('/wishlist');
    wishlistItems = data?.data?.items || [];

    renderStats(wishlistItems.length);
    renderGrid();
  } catch (err) {
    grid.innerHTML = `
      <div class="col-12">
        <div class="empty-state">
          <i class="bi bi-exclamation-circle empty-state-icon"></i>
          <h5>Could not load wishlist</h5>
          <p>${err.message || 'Please try refreshing the page.'}</p>
          <button class="btn btn-primary btn-sm" onclick="window.location.reload()">
            <i class="bi bi-arrow-clockwise me-1"></i>Retry
          </button>
        </div>
      </div>
    `;
  }
};

/* ── Render stats bar ────────────────────────────────────── */
const renderStats = (count) => {
  const el = $('wishlistStats');
  if (!el) return;

  if (count === 0) { el.innerHTML = ''; return; }

  el.innerHTML = `
    <div style="
      display:flex; align-items:center; justify-content:space-between;
      flex-wrap:wrap; gap:.75rem;
      background:#fff; border:1px solid var(--gray-200);
      border-radius:var(--radius-lg); padding:1rem 1.25rem;
      margin-bottom:1.25rem; box-shadow:var(--shadow-card);
    ">
      <div style="display:flex;align-items:center;gap:.6rem;">
        <i class="bi bi-heart-fill" style="color:var(--color-error);font-size:1.1rem;"></i>
        <span style="font-weight:700;font-size:var(--text-sm);color:var(--primary-900);">
          <span id="wishlistCountDisplay">${count}</span> saved item${count !== 1 ? 's' : ''}
        </span>
      </div>
      <div style="display:flex;gap:.5rem;align-items:center;">
        <select id="wishlistSort" class="form-select form-select-sm" style="width:auto;">
          <option value="date_added">Recently Saved</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="available_first">Available First</option>
        </select>
        <button class="btn btn-sm btn-outline-danger" onclick="confirmClearWishlist()">
          <i class="bi bi-trash me-1"></i>Clear All
        </button>
      </div>
    </div>
  `;

  // Attach sort listener after rendering
  document.getElementById('wishlistSort')?.addEventListener('change', (e) => {
    currentSort = e.target.value;
    renderGrid();
  });
};

/* ── Sort items ──────────────────────────────────────────── */
const getSortedItems = () => {
  const items = [...wishlistItems];
  switch (currentSort) {
    case 'price_asc':
      return items.sort((a, b) => Number(a.price) - Number(b.price));
    case 'price_desc':
      return items.sort((a, b) => Number(b.price) - Number(a.price));
    case 'available_first':
      return items.sort((a, b) => b.is_available - a.is_available);
    case 'date_added':
    default:
      return items.sort((a, b) => new Date(b.wishlisted_at) - new Date(a.wishlisted_at));
  }
};

/* ── Render grid ─────────────────────────────────────────── */
const renderGrid = () => {
  const grid = $('wishlistGrid');
  if (!grid) return;

  if (wishlistItems.length === 0) {
    renderEmptyState(grid);
    return;
  }

  const sorted = getSortedItems();

  grid.innerHTML = sorted.map(item => `
    <div class="col" id="wishlistItem_${item.id}">
      <div style="position:relative;">
        ${window.productCardHTML ? window.productCardHTML(item) : ''}
        <button
          class="wishlist-remove-btn"
          onclick="removeItem(${item.id})"
          title="Remove from wishlist"
          style="
            position:absolute; top:46px; right:8px;
            width:28px; height:28px;
            background:#fff; border:none;
            border-radius:var(--radius-full);
            display:flex; align-items:center; justify-content:center;
            cursor:pointer; font-size:.75rem;
            color:var(--color-error);
            box-shadow:var(--shadow-sm);
            transition:all var(--t-fast);
            z-index:3;
          "
        ><i class="bi bi-x-lg"></i></button>
        ${!item.is_available ? `
          <div style="
            position:absolute; top:8px; left:8px;
            background:rgba(26,26,46,.85); color:#fff;
            font-size:.65rem; font-weight:700;
            padding:.2rem .5rem; border-radius:var(--radius-sm);
            font-family:var(--font-heading); letter-spacing:.3px;
            z-index:3;
          ">Unavailable</div>
        ` : ''}
        <div style="
          position:absolute; bottom:0; left:0; right:0;
          background:linear-gradient(to top, rgba(255,255,255,.95) 0%, transparent 100%);
          padding:.5rem .75rem .4rem;
          border-bottom-left-radius:var(--radius-lg);
          border-bottom-right-radius:var(--radius-lg);
          pointer-events:none;
        ">
          <div style="font-size:.62rem;color:var(--gray-400);">
            <i class="bi bi-heart-fill me-1" style="color:var(--color-error);font-size:.55rem;"></i>
            Saved ${window.timeAgo ? window.timeAgo(item.wishlisted_at) : new Date(item.wishlisted_at).toLocaleDateString()}
          </div>
        </div>
      </div>
    </div>
  `).join('');
};

/* ── Empty state ─────────────────────────────────────────── */
const renderEmptyState = (grid) => {
  const statsEl = $('wishlistStats');
  if (statsEl) statsEl.innerHTML = '';

  grid.innerHTML = `
    <div class="col-12">
      <div class="empty-state">
        <i class="bi bi-heart empty-state-icon"></i>
        <h5>Your wishlist is empty</h5>
        <p>Save items you're interested in and come back to them anytime. Tap the heart icon on any listing to save it.</p>
        <div class="d-flex gap-2 justify-content-center flex-wrap">
          <a href="/pages/products.html" class="btn btn-accent btn-sm">
            <i class="bi bi-grid me-1"></i>Browse Listings
          </a>
          <a href="/pages/products.html?type=donate" class="btn btn-outline-primary btn-sm">
            <i class="bi bi-gift me-1"></i>Free Items
          </a>
        </div>
      </div>
    </div>
  `;
};

/* ── Remove one item ─────────────────────────────────────── */
window.removeItem = async (productId) => {
  const itemEl = $(`wishlistItem_${productId}`);

  // Optimistic UI — fade out immediately
  if (itemEl) {
    itemEl.style.transition = 'opacity .25s, transform .25s';
    itemEl.style.opacity    = '0';
    itemEl.style.transform  = 'scale(.95)';
  }

  try {
    await API.del(`/wishlist/${productId}`);

    // Remove from local state
    wishlistItems = wishlistItems.filter(i => i.id !== productId);

    // Remove DOM element after fade
    setTimeout(() => itemEl?.remove(), 260);

    // Update count
    updateCountDisplay(wishlistItems.length);

    // If last item removed, show empty state
    if (wishlistItems.length === 0) {
      setTimeout(() => renderGrid(), 280);
      const statsEl = $('wishlistStats');
      if (statsEl) statsEl.innerHTML = '';
    }

    showToast('info', 'Removed', 'Item removed from your wishlist.');
  } catch (err) {
    // Revert optimistic update on error
    if (itemEl) {
      itemEl.style.opacity   = '1';
      itemEl.style.transform = 'scale(1)';
    }
    showToast('error', 'Error', err.message || 'Could not remove item. Please try again.');
  }
};

/* ── Clear entire wishlist ───────────────────────────────── */
window.confirmClearWishlist = () => {
  // Build a confirmation modal
  const existing = document.getElementById('clearWishlistModal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id        = 'clearWishlistModal';
  modal.className = 'modal fade';
  modal.setAttribute('tabindex', '-1');
  modal.innerHTML = `
    <div class="modal-dialog modal-dialog-centered modal-sm">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">Clear Wishlist?</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body">
          <p style="font-size:var(--text-sm);color:var(--gray-600);margin:0;">
            This will remove all <strong>${wishlistItems.length}</strong> item${wishlistItems.length !== 1 ? 's' : ''} from your wishlist. This cannot be undone.
          </p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline-secondary btn-sm" data-bs-dismiss="modal">Cancel</button>
          <button class="btn btn-danger btn-sm" id="confirmClearBtn" onclick="executeClearWishlist()">
            <i class="bi bi-trash me-1"></i>Clear All
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  new bootstrap.Modal(modal).show();
};

window.executeClearWishlist = async () => {
  const btn = $('confirmClearBtn');
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Clearing...'; }

  try {
    await API.del('/wishlist');

    // Close modal
    bootstrap.Modal.getInstance($('clearWishlistModal'))?.hide();

    // Clear state and re-render empty state
    wishlistItems = [];
    renderGrid();

    const statsEl = $('wishlistStats');
    if (statsEl) statsEl.innerHTML = '';

    showToast('success', 'Cleared', 'Your wishlist has been cleared.');
  } catch (err) {
    showToast('error', 'Error', err.message || 'Could not clear wishlist.');
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="bi bi-trash me-1"></i>Clear All'; }
  }
};

/* ── Update count display ────────────────────────────────── */
const updateCountDisplay = (count) => {
  const el = $('wishlistCountDisplay');
  if (el) {
    el.textContent = count;
    // Update surrounding text
    const parent = el.parentElement;
    if (parent) {
      parent.innerHTML = `<span id="wishlistCountDisplay">${count}</span> saved item${count !== 1 ? 's' : ''}`;
    }
  }
};

/* ── Sort controls (fallback if stats bar not rendered) ──── */
const renderSortControls = () => {
  // Sort controls are rendered inside renderStats()
  // This function is a no-op but kept for clarity
};

const attachSortListener = () => {
  // Sort listener is attached inside renderStats()
};

/* ── Override the global toggleWishlist for wishlist page ── */
// On the wishlist page, "remove from wishlist" via the card heart should
// also update our local state, not just call the API
const originalToggleWishlist = window.toggleWishlist;
window.toggleWishlist = async (productId, btn) => {
  const isOnWishlistPage = window.location.pathname.includes('wishlist.html');

  if (isOnWishlistPage) {
    // On wishlist page, heart click always removes
    await window.removeItem(productId);
  } else {
    await originalToggleWishlist(productId, btn);
  }
};

/* ── Boot ────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', init);