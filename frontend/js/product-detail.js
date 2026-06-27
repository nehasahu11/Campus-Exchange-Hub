/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Product Detail Module
   Page: product-detail.html
   Handles: render product, gallery, reserve modal,
            report modal, wishlist, related products
═══════════════════════════════════════════════════════════ */

/* ── State ───────────────────────────────────────────────── */
let product = null;
let currentUser = null;

const params = new URLSearchParams(window.location.search);
const productId = parseInt(params.get('id'));

/* ── Helpers ─────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);

const typeLabel = {
  sell: 'For Sale', rent: 'For Rent',
  exchange: 'Exchange', donate: 'Free / Donate',
};
const typeClass = {
  sell: 'badge-sell', rent: 'badge-rent',
  exchange: 'badge-exchange', donate: 'badge-donate',
};
const condLabel = {
  new: 'New', like_new: 'Like New',
  good: 'Good', fair: 'Fair', poor: 'Poor',
};

/* ── Init ────────────────────────────────────────────────── */
const init = async () => {
  if (!productId || isNaN(productId)) {
    renderError('Invalid product link.');
    return;
  }

  currentUser = API.getCurrentUser();

  try {
    const data = await API.get(`/products/${productId}`);
    product    = data.data.product;
    const related = data.data.related || [];

    renderProduct(product);
    renderRelated(related);
    renderReserveModalBody();
    renderReportModalBody();
  } catch (err) {
    renderError(err.message || 'Product not found or has been removed.');
  }
};

/* ── Render error state ──────────────────────────────────── */
const renderError = (message) => {
  const container = $('productDetailContainer');
  if (!container) return;
  container.innerHTML = `
    <div class="empty-state" style="padding:100px 24px;">
      <i class="bi bi-exclamation-circle empty-state-icon"></i>
      <h5>Product Not Found</h5>
      <p>${message}</p>
      <a href="/pages/products.html" class="btn btn-primary btn-sm">
        <i class="bi bi-arrow-left me-1"></i>Back to Browse
      </a>
    </div>
  `;
};

/* ── Render full product page ────────────────────────────── */
const renderProduct = (p) => {
  const container = $('productDetailContainer');
  if (!container) return;

  document.title = `${p.title} — Campus Exchange Hub`;

  const isSeller = currentUser?.id === p.seller_id;
  const isFree   = p.listing_type === 'donate';
  const isExch   = p.listing_type === 'exchange';

  const priceHTML = isFree
    ? `<div class="product-price-lg free">Free</div>`
    : isExch
    ? `<div class="product-price-lg exchange"><i class="bi bi-arrow-left-right me-2"></i>Exchange</div>`
    : `<div class="product-price-lg">₹${Number(p.price).toLocaleString('en-IN')}</div>`;

  const sellerAvatarHTML = p.seller_avatar
    ? `<img src="${p.seller_avatar}" alt="${p.seller_name}" class="seller-avatar"/>`
    : `<div class="seller-avatar" style="display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,var(--accent-500),var(--accent-600));font-weight:800;color:var(--primary-900);font-size:1rem;">${p.seller_name?.charAt(0) || '?'}</div>`;

  const primaryImg  = p.primary_image || '/assets/images/placeholder.svg';
  const images      = p.images?.length > 0 ? p.images : [{ id: 0, image_url: primaryImg, is_primary: 1 }];

  // Build gallery HTML
  const galleryHTML = `
    <div class="product-gallery">
      <div class="gallery-main">
        <img src="${primaryImg}" alt="${p.title}" id="galleryMain"
             onerror="this.src='/assets/images/placeholder.svg'"/>
      </div>
      ${images.length > 1 ? `
        <div class="gallery-thumbs">
          ${images.map((img, i) => `
            <div class="gallery-thumb ${i === 0 ? 'active' : ''}"
                 onclick="setGalleryImage('${img.image_url}', this)">
              <img src="${img.image_url}" alt="Image ${i + 1}"
                   onerror="this.src='/assets/images/placeholder.svg'"/>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;

  // Build actions HTML
  let actionsHTML = '';
  if (!isSeller) {
    if (p.is_available) {
      actionsHTML += `
        <button class="btn btn-primary btn-lg" onclick="openReserveModal()" id="reserveBtn">
          <i class="bi bi-calendar-check me-2"></i>Reserve — Pay at Pickup
        </button>
      `;
    } else {
      actionsHTML += `
        <button class="btn btn-secondary btn-lg" disabled>
          <i class="bi bi-x-circle me-2"></i>Currently Unavailable
        </button>
      `;
    }

    actionsHTML += `
      <button class="btn btn-outline-primary" id="wishlistDetailBtn"
              onclick="toggleWishlistDetail()">
        <i class="bi ${p.is_wishlisted ? 'bi-heart-fill' : 'bi-heart'} me-2" id="wishlistDetailIcon"></i>
        <span id="wishlistDetailText">${p.is_wishlisted ? 'Saved' : 'Save to Wishlist'}</span>
      </button>
      <a href="/pages/chat.html?seller=${p.seller_id}&product=${p.id}"
         class="btn btn-outline-primary">
        <i class="bi bi-chat-dots me-2"></i>Message Seller
      </a>
    `;
  } else {
    // Owner actions
    actionsHTML += `
      <a href="/pages/edit-product.html?id=${p.id}" class="btn btn-primary">
        <i class="bi bi-pencil me-2"></i>Edit Listing
      </a>
      <button class="btn btn-outline-secondary" onclick="toggleMyAvailability()">
        <i class="bi ${p.is_available ? 'bi-toggle-on' : 'bi-toggle-off'} me-2"></i>
        ${p.is_available ? 'Mark Unavailable' : 'Mark Available'}
      </button>
      <button class="btn btn-outline-danger" onclick="confirmDeleteThis()">
        <i class="bi bi-trash me-2"></i>Delete Listing
      </button>
    `;
  }

  if (!isSeller) {
    actionsHTML += `
      <button class="btn btn-link btn-sm text-danger p-0 mt-1" data-bs-toggle="modal" data-bs-target="#reportModal">
        <i class="bi bi-flag me-1"></i>Report this listing
      </button>
    `;
  }

  // Rating display
  const ratingHTML = p.avg_rating
    ? `<div class="d-flex align-items-center gap-2 mb-3">
         <div class="star-rating">${window.renderStars(p.avg_rating)}</div>
         <span style="font-size:var(--text-sm);color:var(--gray-500);">
           ${Number(p.avg_rating).toFixed(1)} (${p.review_count} review${p.review_count !== 1 ? 's' : ''})
         </span>
       </div>`
    : `<div style="font-size:var(--text-sm);color:var(--gray-400);margin-bottom:.75rem;">No reviews yet</div>`;

  // Availability badge
  const availBadge = p.is_available
    ? `<span class="badge badge-completed">Available</span>`
    : `<span class="badge badge-cancelled">Unavailable</span>`;

  container.innerHTML = `
    <!-- Breadcrumb -->
    <nav aria-label="breadcrumb" class="mb-4">
      <ol class="breadcrumb" style="font-size:var(--text-sm);">
        <li class="breadcrumb-item"><a href="/" style="color:var(--gray-500);">Home</a></li>
        <li class="breadcrumb-item"><a href="/pages/products.html" style="color:var(--gray-500);">Browse</a></li>
        <li class="breadcrumb-item"><a href="/pages/products.html?category=${p.category_slug}" style="color:var(--gray-500);">${p.category_name}</a></li>
        <li class="breadcrumb-item active" style="color:var(--gray-400);">${p.title.substring(0,40)}${p.title.length > 40 ? '…' : ''}</li>
      </ol>
    </nav>

    <div class="row g-4">
      <!-- Left: Gallery -->
      <div class="col-lg-7">
        ${galleryHTML}

        <!-- Description card -->
        <div style="background:#fff;border-radius:var(--radius-xl);border:1px solid var(--gray-200);padding:1.5rem;margin-top:1.25rem;box-shadow:var(--shadow-card);">
          <h5 style="font-weight:700;margin-bottom:.75rem;">Description</h5>
          <p class="product-description">${p.description.replace(/\n/g, '<br/>')}</p>
        </div>

        <!-- Reviews section -->
        <div style="background:#fff;border-radius:var(--radius-xl);border:1px solid var(--gray-200);padding:1.5rem;margin-top:1.25rem;box-shadow:var(--shadow-card);"
             id="reviewsSection">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h5 style="font-weight:700;margin:0;">Reviews</h5>
            ${!isSeller && currentUser ? `
              <button class="btn btn-outline-primary btn-sm" data-bs-toggle="collapse" data-bs-target="#reviewFormCollapse">
                <i class="bi bi-star me-1"></i>Write a Review
              </button>
            ` : ''}
          </div>
          ${!isSeller && currentUser ? `
            <div class="collapse mb-3" id="reviewFormCollapse">
              <div style="background:var(--gray-50);border-radius:var(--radius-lg);padding:1.25rem;border:1px solid var(--gray-200);">
                <div id="reviewFormAlert" style="display:none;margin-bottom:.75rem;padding:.6rem .9rem;border-radius:var(--radius-sm);font-size:var(--text-sm);"></div>
                <label class="form-label">Your Rating</label>
                <div class="star-input mb-3" id="starInput">
                  ${[1,2,3,4,5].map(n =>
                    `<button type="button" class="star-btn" data-value="${n}" onclick="setRating(${n})">
                       <i class="bi bi-star"></i>
                     </button>`
                  ).join('')}
                </div>
                <label class="form-label">Review <span style="color:var(--gray-400);font-weight:400;">(optional)</span></label>
                <textarea class="form-control mb-3" id="reviewComment" rows="3"
                          placeholder="Share your experience with this seller and item..."></textarea>
                <button class="btn btn-primary btn-sm" onclick="submitReview()">
                  <span id="reviewBtnText"><i class="bi bi-check me-1"></i>Submit Review</span>
                  <span id="reviewSpinner" class="spinner-border spinner-border-sm ms-1 d-none"></span>
                </button>
              </div>
            </div>
          ` : ''}
          <div id="reviewsList">
            <div class="text-center py-3"><div class="spinner-border spinner-border-sm" style="color:var(--accent-500);"></div></div>
          </div>
        </div>
      </div>

      <!-- Right: Info card -->
      <div class="col-lg-5">
        <div class="product-info-card">
          <div class="product-detail-meta">
            <span class="badge ${typeClass[p.listing_type]}">${typeLabel[p.listing_type]}</span>
            <span class="badge" style="background:var(--gray-100);color:var(--gray-600);">${condLabel[p.condition_type]}</span>
            ${availBadge}
          </div>

          <h1 class="product-title">${p.title}</h1>
          ${priceHTML}
          ${ratingHTML}

          <hr class="divider"/>

          <div class="product-detail-row"><span class="label">Category</span><span class="value">${p.category_name}</span></div>
          <div class="product-detail-row"><span class="label">Location</span><span class="value">${p.location || 'On Campus'}</span></div>
          <div class="product-detail-row"><span class="label">Posted</span><span class="value">${window.timeAgo ? window.timeAgo(p.created_at) : new Date(p.created_at).toLocaleDateString()}</span></div>
          <div class="product-detail-row"><span class="label">Views</span><span class="value">${p.views}</span></div>

          <div class="product-actions mt-3">
            ${actionsHTML}
          </div>

          <!-- Seller card -->
          <div class="seller-card">
            <div class="seller-card-header">Listed by</div>
            <div class="seller-info">
              ${sellerAvatarHTML}
              <div>
                <div class="seller-name">${p.seller_name}</div>
                <div class="seller-college">${p.seller_college}</div>
                ${p.avg_rating
                  ? `<div class="seller-rating"><i class="bi bi-star-fill me-1" style="color:var(--accent-500);font-size:.75rem;"></i>${Number(p.avg_rating).toFixed(1)} seller rating</div>`
                  : ''
                }
              </div>
            </div>
            <a href="/pages/products.html?seller=${p.seller_id}" class="btn btn-outline-primary btn-sm w-100 mt-2">
              View All Listings by ${p.seller_name?.split(' ')[0] || 'Seller'}
            </a>
          </div>
        </div>
      </div>
    </div>

    <!-- Related products -->
    <div class="related-section" id="relatedSection"></div>
  `;

  // Load reviews
  loadReviews();
};

/* ── Gallery ─────────────────────────────────────────────── */
window.setGalleryImage = (url, thumbEl) => {
  const main = $('galleryMain');
  if (main) main.src = url;
  document.querySelectorAll('.gallery-thumb').forEach(t => t.classList.remove('active'));
  thumbEl.classList.add('active');
};

/* ── Related Products ────────────────────────────────────── */
const renderRelated = (related) => {
  const section = $('relatedSection');
  if (!section || related.length === 0) return;

  section.innerHTML = `
    <h5 style="font-weight:700;margin-bottom:1.25rem;">You Might Also Like</h5>
    <div class="related-grid">
      ${related.map(p => `<div>${window.productCardHTML(p)}</div>`).join('')}
    </div>
  `;
};

/* ── Wishlist ─────────────────────────────────────────────── */
window.toggleWishlistDetail = async () => {
  if (!API.isLoggedIn()) {
    window.location.href = '/pages/login.html';
    return;
  }

  const icon   = $('wishlistDetailIcon');
  const text   = $('wishlistDetailText');
  const btn    = $('wishlistDetailBtn');
  const isLiked = icon?.classList.contains('bi-heart-fill');

  if (btn) btn.disabled = true;

  try {
    if (isLiked) {
      await API.del(`/wishlist/${productId}`);
      icon?.classList.replace('bi-heart-fill', 'bi-heart');
      if (text) text.textContent = 'Save to Wishlist';
      showToast('info', 'Removed', 'Removed from wishlist.');
      if (product) product.is_wishlisted = 0;
    } else {
      await API.post('/wishlist', { product_id: productId });
      icon?.classList.replace('bi-heart', 'bi-heart-fill');
      if (text) text.textContent = 'Saved';
      showToast('success', 'Saved!', 'Added to your wishlist.');
      if (product) product.is_wishlisted = 1;
    }
  } catch (err) {
    showToast('error', 'Error', err.message);
  } finally {
    if (btn) btn.disabled = false;
  }
};

/* ── Owner Availability Toggle ───────────────────────────── */
window.toggleMyAvailability = async () => {
  try {
    const newStatus = product.is_available ? 0 : 1;
    await API.patch(`/products/${productId}/availability`, { is_available: newStatus });
    product.is_available = newStatus;
    showToast('success', 'Updated', newStatus ? 'Listing marked available.' : 'Listing marked unavailable.');
    setTimeout(() => window.location.reload(), 800);
  } catch (err) {
    showToast('error', 'Error', err.message);
  }
};

/* ── Owner Delete ────────────────────────────────────────── */
window.confirmDeleteThis = () => {
  if (!confirm('Are you sure you want to delete this listing? This cannot be undone.')) return;
  deleteThisProduct();
};

const deleteThisProduct = async () => {
  try {
    await API.del(`/products/${productId}`);
    showToast('success', 'Deleted', 'Your listing has been removed.');
    setTimeout(() => window.location.href = '/pages/profile.html#listings', 1000);
  } catch (err) {
    showToast('error', 'Error', err.message);
  }
};

/* ── Reserve Modal ───────────────────────────────────────── */
const renderReserveModalBody = () => {
  const body = $('reserveModalBody');
  if (!body || !product) return;

  const isFree = product.listing_type === 'donate' || product.listing_type === 'exchange';

  body.innerHTML = `
    <div id="reserveAlert" style="display:none;margin-bottom:1rem;padding:.75rem 1rem;border-radius:var(--radius-md);font-size:var(--text-sm);"></div>

    <div style="background:var(--gray-50);border-radius:var(--radius-lg);padding:1rem;margin-bottom:1.25rem;border:1px solid var(--gray-200);">
      <div style="font-size:var(--text-xs);color:var(--gray-400);margin-bottom:.35rem;text-transform:uppercase;letter-spacing:.5px;">Item</div>
      <div style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);">${product.title}</div>
      <div style="font-size:var(--text-xl);font-weight:800;font-family:var(--font-heading);color:var(--primary-900);margin-top:.25rem;">
        ${isFree ? 'Free' : `₹${Number(product.price).toLocaleString('en-IN')}`}
      </div>
      <div style="font-size:var(--text-xs);color:var(--accent-600);margin-top:.25rem;font-weight:600;">
        <i class="bi bi-cash me-1"></i>Pay at Pickup — No online payment required
      </div>
    </div>

    <div class="row g-3">
      <div class="col-12">
        <label class="form-label">Preferred Pickup Location <span style="color:var(--color-error);">*</span></label>
        <input type="text" class="form-control" id="reserveLocation"
               value="${product.location || ''}" placeholder="e.g. DTU Library entrance, Gate 2"/>
      </div>
      <div class="col-6">
        <label class="form-label">Date <span style="color:var(--color-error);">*</span></label>
        <input type="date" class="form-control" id="reserveDate"
               min="${new Date().toISOString().split('T')[0]}"/>
      </div>
      <div class="col-6">
        <label class="form-label">Time <span style="color:var(--color-error);">*</span></label>
        <input type="time" class="form-control" id="reserveTime"/>
      </div>
      <div class="col-12">
        <label class="form-label">Notes <span style="color:var(--gray-400);font-weight:400;">(optional)</span></label>
        <textarea class="form-control" id="reserveNotes" rows="2"
                  placeholder="Any special instructions for the seller..."></textarea>
      </div>
    </div>

    <div style="background:#ebf8ff;border-radius:var(--radius-md);padding:.85rem 1rem;margin-top:1.1rem;border-left:4px solid #63b3ed;">
      <p style="margin:0;font-size:var(--text-xs);color:#2c5282;line-height:1.6;">
        <i class="bi bi-info-circle me-1"></i>
        Your request is sent to the seller. They will confirm and you will be notified.
        Payment is cash only — directly to the seller at pickup.
      </p>
    </div>

    <div class="d-flex gap-2 justify-content-end mt-3">
      <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
      <button class="btn btn-primary" id="confirmReserveBtn" onclick="submitReservation()">
        <span id="reserveBtnText"><i class="bi bi-calendar-check me-1"></i>Send Request</span>
        <span id="reserveSpinner" class="spinner-border spinner-border-sm ms-1 d-none"></span>
      </button>
    </div>
  `;
};

window.openReserveModal = () => {
  if (!API.isLoggedIn()) {
    window.location.href = `/pages/login.html?redirect=${encodeURIComponent(window.location.href)}`;
    return;
  }
  const modal = bootstrap.Modal.getOrCreateInstance($('reserveModal'));
  modal.show();
};

window.submitReservation = async () => {
  const location = $('reserveLocation')?.value.trim();
  const date     = $('reserveDate')?.value;
  const time     = $('reserveTime')?.value;
  const notes    = $('reserveNotes')?.value.trim();

  const alertEl = $('reserveAlert');
  const showAlert = (msg) => {
    if (!alertEl) return;
    alertEl.style.display    = 'block';
    alertEl.style.background = 'var(--color-error-light)';
    alertEl.style.color      = '#7f1d1d';
    alertEl.textContent      = msg;
  };

  if (!location) return showAlert('Please enter a pickup location.');
  if (!date)     return showAlert('Please select a pickup date.');
  if (!time)     return showAlert('Please select a pickup time.');

  const btn = $('confirmReserveBtn');
  const txt = $('reserveBtnText');
  const spn = $('reserveSpinner');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.textContent = 'Sending...';

  try {
    await API.post('/reservations', {
      product_id:      product.id,
      seller_id:       product.seller_id,
      pickup_location: location,
      pickup_date:     date,
      pickup_time:     time,
      notes:           notes || null,
    });

    bootstrap.Modal.getInstance($('reserveModal'))?.hide();
    showToast('success', 'Request Sent!', 'The seller will confirm your reservation shortly.');

    // Disable the reserve button on the page
    const reserveBtn = $('reserveBtn');
    if (reserveBtn) {
      reserveBtn.disabled   = true;
      reserveBtn.innerHTML  = '<i class="bi bi-clock me-2"></i>Reservation Pending';
    }

  } catch (err) {
    showAlert(err.message || 'Could not send reservation. Please try again.');
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = '<i class="bi bi-calendar-check me-1"></i>Send Request';
  }
};

/* ── Report Modal ────────────────────────────────────────── */
const renderReportModalBody = () => {
  const body = $('reportModalBody');
  if (!body) return;

  body.innerHTML = `
    <div id="reportAlert" style="display:none;margin-bottom:1rem;padding:.75rem 1rem;border-radius:var(--radius-md);font-size:var(--text-sm);"></div>
    <div class="row g-3">
      <div class="col-12">
        <label class="form-label">Reason <span style="color:var(--color-error);">*</span></label>
        <select class="form-select" id="reportReason">
          <option value="">Select a reason</option>
          <option value="spam">Spam or repeated posting</option>
          <option value="misleading">Misleading or incorrect information</option>
          <option value="prohibited">Prohibited or illegal item</option>
          <option value="fraud">Suspected fraud or scam</option>
          <option value="offensive">Offensive content</option>
          <option value="other">Other</option>
        </select>
      </div>
      <div class="col-12">
        <label class="form-label">Additional Details <span style="color:var(--gray-400);font-weight:400;">(optional)</span></label>
        <textarea class="form-control" id="reportDescription" rows="3"
                  placeholder="Provide any additional context about this report..."></textarea>
      </div>
    </div>
    <div class="d-flex gap-2 justify-content-end mt-3">
      <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
      <button class="btn btn-danger" id="submitReportBtn" onclick="submitReport()">
        <span id="reportBtnText"><i class="bi bi-flag me-1"></i>Submit Report</span>
        <span id="reportSpinner" class="spinner-border spinner-border-sm ms-1 d-none"></span>
      </button>
    </div>
  `;
};

window.submitReport = async () => {
  if (!API.isLoggedIn()) {
    window.location.href = '/pages/login.html';
    return;
  }

  const reason      = $('reportReason')?.value;
  const description = $('reportDescription')?.value.trim();

  const alertEl = $('reportAlert');
  if (!reason) {
    if (alertEl) {
      alertEl.style.display    = 'block';
      alertEl.style.background = 'var(--color-error-light)';
      alertEl.style.color      = '#7f1d1d';
      alertEl.textContent      = 'Please select a reason for the report.';
    }
    return;
  }

  const btn = $('submitReportBtn');
  const txt = $('reportBtnText');
  const spn = $('reportSpinner');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.textContent = 'Submitting...';

  try {
    await API.post('/reports', {
      reported_product_id: product.id,
      reason,
      description: description || null,
    });

    bootstrap.Modal.getInstance($('reportModal'))?.hide();
    showToast('success', 'Reported', 'Thank you. Our community team will review your report.');
  } catch (err) {
    if (alertEl) {
      alertEl.style.display = 'block';
      alertEl.textContent   = err.message || 'Could not submit report.';
    }
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = '<i class="bi bi-flag me-1"></i>Submit Report';
  }
};

/* ── Reviews ─────────────────────────────────────────────── */
let selectedRating = 0;

window.setRating = (value) => {
  selectedRating = value;
  document.querySelectorAll('#starInput .star-btn').forEach((btn, idx) => {
    const icon = btn.querySelector('i');
    if (idx < value) {
      icon.className = 'bi bi-star-fill';
      btn.classList.add('active');
    } else {
      icon.className = 'bi bi-star';
      btn.classList.remove('active');
    }
  });
};

const loadReviews = async () => {
  const container = $('reviewsList');
  if (!container) return;

  try {
    const data    = await API.get(`/reviews/${productId}`);
    const reviews = data?.data?.reviews || [];

    if (reviews.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding:2rem 1rem;">
          <i class="bi bi-star empty-state-icon" style="font-size:2rem;"></i>
          <p style="font-size:var(--text-sm);color:var(--gray-400);">No reviews yet. Be the first to review!</p>
        </div>
      `;
      return;
    }

    container.innerHTML = reviews.map(r => `
      <div class="review-card mb-2">
        <div class="review-card-header">
          ${r.reviewer_avatar
            ? `<img src="${r.reviewer_avatar}" alt="${r.reviewer_name}" class="review-avatar"/>`
            : `<div class="review-avatar" style="display:flex;align-items:center;justify-content:center;background:var(--gray-200);font-weight:700;color:var(--gray-600);">${r.reviewer_name?.charAt(0) || '?'}</div>`
          }
          <div class="flex-1">
            <div class="review-author">${r.reviewer_name}</div>
            <div class="d-flex align-items-center gap-2">
              <div class="star-rating">${window.renderStars(r.rating)}</div>
              <span class="review-date">${window.timeAgo ? window.timeAgo(r.created_at) : new Date(r.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
        ${r.comment ? `<p class="review-comment">${r.comment}</p>` : ''}
      </div>
    `).join('');
  } catch {
    container.innerHTML = `
      <p style="font-size:var(--text-sm);color:var(--gray-400);padding:.75rem 0;">Could not load reviews.</p>
    `;
  }
};

window.submitReview = async () => {
  if (!API.isLoggedIn()) {
    window.location.href = '/pages/login.html';
    return;
  }

  const alertEl = $('reviewFormAlert');
  const showRvAlert = (type, msg) => {
    if (!alertEl) return;
    alertEl.style.display    = 'block';
    alertEl.style.background = type === 'error' ? 'var(--color-error-light)' : 'var(--color-success-light)';
    alertEl.style.color      = type === 'error' ? '#7f1d1d' : '#14532d';
    alertEl.textContent      = msg;
  };

  if (!selectedRating) return showRvAlert('error', 'Please select a star rating.');

  const comment = $('reviewComment')?.value.trim();
  const btn     = $('reviewBtnText');
  const spn     = $('reviewSpinner');
  if (spn) spn.classList.remove('d-none');
  if (btn) btn.textContent = 'Submitting...';

  try {
    await API.post('/reviews', {
      product_id: product.id,
      rating:     selectedRating,
      comment:    comment || null,
    });

    showRvAlert('success', 'Review submitted! Thank you.');
    selectedRating = 0;
    document.querySelectorAll('#starInput .star-btn i').forEach(i => i.className = 'bi bi-star');
    const commentEl = $('reviewComment');
    if (commentEl) commentEl.value = '';

    // Reload reviews
    setTimeout(loadReviews, 800);
  } catch (err) {
    showRvAlert('error', err.message || 'Could not submit review. You may have already reviewed this listing.');
  } finally {
    if (spn) spn.classList.add('d-none');
    if (btn) btn.innerHTML = '<i class="bi bi-check me-1"></i>Submit Review';
  }
};

/* ── Boot ────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', init);