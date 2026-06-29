/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Product Detail Page
   Page: product-detail.html
   Handles: gallery, info card, reserve modal,
            report modal, image zoom, reviews, donations
═══════════════════════════════════════════════════════════ */

let product     = null;
let currentUser = null;

const params    = new URLSearchParams(window.location.search);
const productId = parseInt(params.get('id'));

const $d = (id) => document.getElementById(id);

document.addEventListener('DOMContentLoaded', init);

/* ── Boot ────────────────────────────────────────────────── */
async function init() {
  if (!productId || isNaN(productId)) {
    renderError('Invalid product link. Please go back and try again.');
    return;
  }

  currentUser = API.getCurrentUser();

  try {
    const res     = await API.get(`/products/${productId}`);
    product       = res?.data?.product;
    const related = res?.data?.related || [];

    if (!product) {
      renderError('This listing could not be found.');
      return;
    }

    renderProduct(product);
    renderRelated(related);
    buildReserveModal();
    buildReportModal();

    if (typeof window.initProductReviews === 'function') {
      await window.initProductReviews(productId, 'reviewsSection');
    }

    if (typeof window.enhanceProductDetailForDonation === 'function') {
      window.enhanceProductDetailForDonation(product);
    }

  } catch (err) {
    renderError(err.message || 'This product could not be loaded. It may have been removed.');
  }
}

/* ── Error state ─────────────────────────────────────────── */
function renderError(message) {
  const c = $d('productDetailContainer');
  if (!c) return;
  c.innerHTML = `
    <div class="empty-state" style="padding:100px 24px;">
      <i class="bi bi-exclamation-circle empty-state-icon"></i>
      <h5>Product Not Found</h5>
      <p>${message}</p>
      <a href="/pages/products.html" class="btn btn-primary btn-sm">
        <i class="bi bi-arrow-left me-1"></i>Back to Browse
      </a>
    </div>
  `;
}

/* ── Helpers ─────────────────────────────────────────────── */
const esc = (s) =>
  String(s || '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');

const TYPE_LABEL = { sell:'For Sale', rent:'For Rent', exchange:'Exchange', donate:'Free / Donate' };
const TYPE_CLASS = { sell:'badge-sell', rent:'badge-rent', exchange:'badge-exchange', donate:'badge-donate' };
const COND_LABEL = { new:'New', like_new:'Like New', good:'Good', fair:'Fair', poor:'Poor' };

/* ═══════════════════════════════════════════════════════════
   RENDER PRODUCT
═══════════════════════════════════════════════════════════ */
function renderProduct(p) {
  const c = $d('productDetailContainer');
  if (!c) return;

  document.title = `${p.title} — Campus Exchange Hub`;

  const isSeller = currentUser?.id === p.seller_id;
  const isFree   = p.listing_type === 'donate';
  const isExch   = p.listing_type === 'exchange';

  /* ── Price display ── */
  const priceHTML = isFree
    ? `<div class="product-price-lg free">Free</div>`
    : isExch
    ? `<div class="product-price-lg exchange">
         <i class="bi bi-arrow-left-right me-2"></i>Exchange
       </div>`
    : `<div class="product-price-lg">
         ₹${Number(p.price).toLocaleString('en-IN')}
       </div>`;

  /* ── Seller avatar ── */
  const sellerInit = p.seller_name ? p.seller_name.charAt(0).toUpperCase() : '?';
  const sellerAvHTML = p.seller_avatar
    ? `<img src="${p.seller_avatar}" alt="${esc(p.seller_name)}" class="seller-avatar"
            onerror="this.style.display='none'"/>`
    : `<div class="seller-avatar"
           style="display:flex;align-items:center;justify-content:center;
                  background:linear-gradient(135deg,var(--accent-500),var(--accent-600));
                  font-weight:800;color:var(--primary-900);font-size:1rem;">
         ${sellerInit}
       </div>`;

  /* ── Gallery ── */
  const primaryImg = p.primary_image || '/assets/images/placeholder.svg';
  const images     = p.images?.length > 0
    ? p.images
    : [{ id: 0, image_url: primaryImg, is_primary: 1 }];
  const imgUrls    = images.map(i => i.image_url);

  const galleryHTML = `
    <div class="product-gallery">
      <div class="gallery-main">
        <img src="${primaryImg}"
             alt="${esc(p.title)}"
             id="galleryMainImg"
             onerror="this.src='/assets/images/placeholder.svg'"
             onclick="if(window.openZoomModal) openZoomModal(${JSON.stringify(imgUrls)}, 0)"
             style="cursor:zoom-in;"/>
      </div>
      ${images.length > 1 ? `
        <div class="gallery-thumbs">
          ${images.map((img, i) => `
            <div class="gallery-thumb ${i === 0 ? 'active' : ''}"
                 onclick="switchGalleryImage('${esc(img.image_url)}', this, ${i})">
              <img src="${esc(img.image_url)}"
                   alt="Photo ${i + 1}"
                   onerror="this.src='/assets/images/placeholder.svg'"/>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;

  /* ── Star rating display ── */
  const ratingHTML = p.avg_rating
    ? `<div class="d-flex align-items-center gap-2 mb-3">
         <div class="star-rating">
           ${window.renderStars ? window.renderStars(Number(p.avg_rating)) : ''}
         </div>
         <span style="font-size:var(--text-sm);color:var(--gray-500);">
           ${Number(p.avg_rating).toFixed(1)}
           (${p.review_count} review${p.review_count !== 1 ? 's' : ''})
         </span>
       </div>`
    : `<div style="font-size:var(--text-sm);color:var(--gray-400);margin-bottom:.75rem;">
         No reviews yet
       </div>`;

  /* ── Action buttons ── */
  let actionsHTML = '';

  if (!isSeller) {
    /* Buyer actions */
    if (p.is_available) {
      actionsHTML += `
        <button class="btn btn-primary btn-lg" id="reserveBtn"
                onclick="openReserveModal()">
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
        <i class="bi ${p.is_wishlisted ? 'bi-heart-fill' : 'bi-heart'} me-2"
           id="wishlistDetailIcon"></i>
        <span id="wishlistDetailText">
          ${p.is_wishlisted ? 'Saved' : 'Save to Wishlist'}
        </span>
      </button>
      <a href="/pages/chat.html?seller=${p.seller_id}&product=${p.id}"
         class="btn btn-outline-primary">
        <i class="bi bi-chat-dots me-2"></i>Message Seller
      </a>
    `;
  } else {
    /* Seller actions */
    actionsHTML += `
      <a href="/pages/edit-product.html?id=${p.id}" class="btn btn-primary">
        <i class="bi bi-pencil me-2"></i>Edit Listing
      </a>
      <button class="btn btn-outline-secondary" onclick="toggleMyAvailability()">
        <i class="bi ${p.is_available ? 'bi-toggle-on' : 'bi-toggle-off'} me-2"></i>
        ${p.is_available ? 'Mark Unavailable' : 'Mark Available'}
      </button>
      <button class="btn btn-outline-danger" onclick="confirmDeleteListing()">
        <i class="bi bi-trash me-2"></i>Delete Listing
      </button>
    `;
  }

  /* Report link — only for non-sellers */
  if (!isSeller) {
    actionsHTML += `
      <button class="btn btn-link btn-sm text-danger p-0 mt-1"
              data-bs-toggle="modal" data-bs-target="#reportModal">
        <i class="bi bi-flag me-1"></i>Report this listing
      </button>
    `;
  }

  /* ── Full page HTML ── */
  c.innerHTML = `
    <!-- Breadcrumb -->
    <nav aria-label="breadcrumb" class="mb-4">
      <ol class="breadcrumb" style="font-size:var(--text-sm);">
        <li class="breadcrumb-item">
          <a href="/" style="color:var(--gray-500);">Home</a>
        </li>
        <li class="breadcrumb-item">
          <a href="/pages/products.html" style="color:var(--gray-500);">Browse</a>
        </li>
        <li class="breadcrumb-item active" style="color:var(--gray-400);">
          ${esc(p.title).substring(0, 40)}${p.title.length > 40 ? '…' : ''}
        </li>
      </ol>
    </nav>

    <div class="row g-4">
      <!-- LEFT: Gallery + Description + Reviews -->
      <div class="col-lg-7">

        ${galleryHTML}

        <!-- Description -->
        <div style="background:#fff;border-radius:var(--radius-xl);border:1px solid var(--gray-200);
                    padding:1.5rem;margin-top:1.25rem;box-shadow:var(--shadow-card);">
          <h5 style="font-weight:700;margin-bottom:.85rem;font-family:var(--font-heading);">
            Description
          </h5>
          <p style="font-size:var(--text-sm);color:var(--gray-600);line-height:1.8;
                    margin:0;white-space:pre-line;word-break:break-word;">
            ${esc(p.description)}
          </p>
        </div>

        <!-- Reviews Section -->
        <div style="background:#fff;border-radius:var(--radius-xl);border:1px solid var(--gray-200);
                    padding:1.5rem;margin-top:1.25rem;box-shadow:var(--shadow-card);"
             id="reviewsSection">
          <div class="text-center py-3">
            <div class="spinner-border spinner-border-sm" style="color:var(--accent-500);"></div>
            <p style="margin-top:.5rem;font-size:var(--text-xs);color:var(--gray-400);">
              Loading reviews…
            </p>
          </div>
        </div>

      </div>

      <!-- RIGHT: Info Card + Seller Card -->
      <div class="col-lg-5">
        <div class="product-info-card">

          <!-- Badges -->
          <div class="product-detail-meta">
            <span class="badge ${TYPE_CLASS[p.listing_type] || ''}">
              ${TYPE_LABEL[p.listing_type] || p.listing_type}
            </span>
            <span class="badge"
                  style="background:var(--gray-100);color:var(--gray-600);">
              ${COND_LABEL[p.condition_type] || p.condition_type}
            </span>
            <span class="badge ${p.is_available ? 'badge-completed' : 'badge-cancelled'}">
              ${p.is_available ? 'Available' : 'Unavailable'}
            </span>
          </div>

          <!-- Title -->
          <h1 class="product-title">${esc(p.title)}</h1>

          <!-- Price -->
          ${priceHTML}

          <!-- Rating -->
          ${ratingHTML}

          <hr class="divider"/>

          <!-- Detail rows -->
          <div class="product-detail-row">
            <span class="label">Category</span>
            <span class="value">${esc(p.category_name)}</span>
          </div>
          <div class="product-detail-row">
            <span class="label">Location</span>
            <span class="value">${esc(p.location || 'On Campus')}</span>
          </div>
          <div class="product-detail-row">
            <span class="label">Posted</span>
            <span class="value">
              ${window.timeAgo
                ? window.timeAgo(p.created_at)
                : new Date(p.created_at).toLocaleDateString('en-IN')
              }
            </span>
          </div>
          <div class="product-detail-row">
            <span class="label">Views</span>
            <span class="value">${(p.views || 0).toLocaleString()}</span>
          </div>
          ${p.listing_type === 'rent' ? `
            <div class="product-detail-row">
              <span class="label">Listing Type</span>
              <span class="value" style="color:#16a34a;">Monthly Rental</span>
            </div>
          ` : ''}

          <!-- Action Buttons -->
          <div class="product-actions mt-3">
            ${actionsHTML}
          </div>

          <!-- Seller Card -->
          <div class="seller-card">
            <div class="seller-card-header">Listed by</div>
            <div class="seller-info">
              ${sellerAvHTML}
              <div style="min-width:0;">
                <div class="seller-name">${esc(p.seller_name)}</div>
                <div class="seller-college">${esc(p.seller_college || '')}</div>
                ${p.avg_rating
                  ? `<div class="seller-rating">
                       <i class="bi bi-star-fill me-1"
                          style="color:var(--accent-500);font-size:.75rem;"></i>
                       ${Number(p.avg_rating).toFixed(1)} seller rating
                     </div>`
                  : ''
                }
              </div>
            </div>
            <a href="/pages/products.html?seller_id=${p.seller_id}"
               class="btn btn-outline-primary btn-sm w-100">
              <i class="bi bi-tags me-1"></i>View All Listings
            </a>
          </div>

          <!-- Share -->
          <div class="text-center mt-3">
            <button class="btn btn-link btn-sm" style="color:var(--gray-400);font-size:var(--text-xs);"
                    onclick="shareThisListing()">
              <i class="bi bi-share me-1"></i>Share this listing
            </button>
          </div>

        </div>
      </div>
    </div>

    <!-- Related products -->
    <div id="relatedSection" class="related-section"></div>
  `;
}

/* ═══════════════════════════════════════════════════════════
   GALLERY SWITCHER
═══════════════════════════════════════════════════════════ */
window.switchGalleryImage = (url, thumbEl, imgIndex) => {
  const main = $d('galleryMainImg');
  if (main) {
    main.style.opacity = '0';
    setTimeout(() => {
      main.src = url;
      main.style.opacity = '1';
      main.style.transition = 'opacity .18s ease';
      main.onclick = () => {
        if (window.openZoomModal && product?.images) {
          openZoomModal(product.images.map(i => i.image_url), imgIndex);
        }
      };
    }, 80);
  }
  document.querySelectorAll('.gallery-thumb').forEach(t => t.classList.remove('active'));
  if (thumbEl) thumbEl.classList.add('active');
};

/* ═══════════════════════════════════════════════════════════
   RELATED PRODUCTS
═══════════════════════════════════════════════════════════ */
function renderRelated(related) {
  const s = $d('relatedSection');
  if (!s || related.length === 0) return;

  s.innerHTML = `
    <h5 style="font-weight:700;margin-bottom:1.25rem;font-family:var(--font-heading);">
      You Might Also Like
    </h5>
    <div class="related-grid">
      ${related.map(p => `<div>${window.productCardHTML(p)}</div>`).join('')}
    </div>
  `;
}

/* ═══════════════════════════════════════════════════════════
   WISHLIST TOGGLE
═══════════════════════════════════════════════════════════ */
window.toggleWishlistDetail = async () => {
  if (!API.isLoggedIn()) {
    window.location.href = `/pages/login.html?redirect=${encodeURIComponent(window.location.href)}`;
    return;
  }

  const icon  = $d('wishlistDetailIcon');
  const text  = $d('wishlistDetailText');
  const btn   = $d('wishlistDetailBtn');
  const liked = icon?.classList.contains('bi-heart-fill');

  if (btn) btn.disabled = true;

  try {
    if (liked) {
      await API.del(`/wishlist/${productId}`);
      icon?.classList.replace('bi-heart-fill', 'bi-heart');
      if (text) text.textContent = 'Save to Wishlist';
      showToast('info', 'Removed', 'Removed from your wishlist.');
    } else {
      await API.post('/wishlist', { product_id: productId });
      icon?.classList.replace('bi-heart', 'bi-heart-fill');
      if (text) text.textContent = 'Saved';
      showToast('success', 'Saved!', 'Added to your wishlist.');
    }
  } catch (err) {
    showToast('error', 'Error', err.message);
  } finally {
    if (btn) btn.disabled = false;
  }
};

/* ═══════════════════════════════════════════════════════════
   AVAILABILITY TOGGLE (seller only)
═══════════════════════════════════════════════════════════ */
window.toggleMyAvailability = async () => {
  if (!product) return;
  try {
    await API.patch(`/products/${productId}/availability`, {
      is_available: !product.is_available,
    });
    showToast(
      'success',
      'Updated',
      product.is_available ? 'Listing marked as unavailable.' : 'Listing is now available.'
    );
    setTimeout(() => window.location.reload(), 900);
  } catch (err) {
    showToast('error', 'Error', err.message);
  }
};

/* ═══════════════════════════════════════════════════════════
   DELETE LISTING (seller only)
═══════════════════════════════════════════════════════════ */
window.confirmDeleteListing = () => {
  if (!confirm('Delete this listing permanently? This cannot be undone.')) return;

  API.del(`/products/${productId}`)
    .then(() => {
      showToast('success', 'Deleted', 'Your listing has been removed.');
      setTimeout(() => window.location.href = '/pages/profile.html', 1000);
    })
    .catch(err => showToast('error', 'Error', err.message));
};

/* ═══════════════════════════════════════════════════════════
   SHARE LISTING
═══════════════════════════════════════════════════════════ */
window.shareThisListing = () => {
  if (navigator.share) {
    navigator.share({
      title: product?.title || 'Campus Exchange Hub',
      url:   window.location.href,
    }).catch(() => {});
  } else {
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => showToast('success', 'Copied!', 'Link copied to clipboard.'))
      .catch(() => showToast('info', 'Share', window.location.href));
  }
};

/* ═══════════════════════════════════════════════════════════
   RESERVE MODAL
═══════════════════════════════════════════════════════════ */
function buildReserveModal() {
  const body = $d('reserveModalBody');
  if (!body || !product) return;

  const isFreeType =
    product.listing_type === 'donate' ||
    product.listing_type === 'exchange';

  const priceDisplay = isFreeType
    ? 'Free'
    : `₹${Number(product.price).toLocaleString('en-IN')}`;

  const todayStr = new Date().toISOString().split('T')[0];

  body.innerHTML = `
    <div id="reserveAlert"
         style="display:none;padding:.75rem 1rem;border-radius:var(--radius-md);
                margin-bottom:1rem;font-size:var(--text-sm);"></div>

    <!-- Item summary -->
    <div style="background:var(--gray-50);border-radius:var(--radius-lg);
                padding:1rem;margin-bottom:1.25rem;border:1px solid var(--gray-200);">
      <div style="font-size:var(--text-xs);color:var(--gray-400);margin-bottom:.35rem;
                  text-transform:uppercase;letter-spacing:.5px;">Reserving</div>
      <div style="font-weight:700;font-size:var(--text-sm);color:var(--gray-800);">
        ${esc(product.title)}
      </div>
      <div style="font-size:var(--text-xl);font-weight:800;font-family:var(--font-heading);
                  color:var(--primary-900);margin-top:.25rem;">
        ${priceDisplay}
      </div>
      <div style="font-size:var(--text-xs);color:var(--accent-600);
                  margin-top:.25rem;font-weight:600;">
        <i class="bi bi-cash-coin me-1"></i>Pay at Pickup — No online payment required
      </div>
    </div>

    <!-- Pickup form -->
    <div class="row g-3">
      <div class="col-12">
        <label class="form-label">Pickup Location *</label>
        <input type="text" class="form-control" id="reserveLocation"
               value="${esc(product.location || '')}"
               placeholder="e.g. DTU Library entrance, Main Gate"/>
      </div>
      <div class="col-sm-6">
        <label class="form-label">Pickup Date *</label>
        <input type="date" class="form-control" id="reserveDate"
               min="${todayStr}"/>
      </div>
      <div class="col-sm-6">
        <label class="form-label">Pickup Time *</label>
        <input type="time" class="form-control" id="reserveTime"/>
      </div>
      <div class="col-12">
        <label class="form-label">
          Notes
          <span style="color:var(--gray-400);font-weight:400;">(optional)</span>
        </label>
        <textarea class="form-control" id="reserveNotes" rows="2"
                  placeholder="Any special instructions for the seller…"
                  maxlength="500"></textarea>
      </div>
    </div>

    <!-- Info banner -->
    <div style="background:#ebf8ff;border-radius:var(--radius-md);padding:.85rem 1rem;
                margin-top:1.1rem;border-left:4px solid #63b3ed;">
      <p style="margin:0;font-size:var(--text-xs);color:#2c5282;line-height:1.6;">
        <i class="bi bi-info-circle me-1"></i>
        Your request is sent to the seller who will confirm the pickup details.
        You will receive a notification once confirmed.
      </p>
    </div>

    <!-- Buttons -->
    <div class="d-flex gap-2 justify-content-end mt-3">
      <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
      <button class="btn btn-primary" onclick="submitReservation()">
        <span id="reserveBtnText">
          <i class="bi bi-calendar-check me-1"></i>Send Request
        </span>
        <span id="reserveSpinner"
              class="spinner-border spinner-border-sm ms-1 d-none"></span>
      </button>
    </div>
  `;
}

window.openReserveModal = () => {
  if (!API.isLoggedIn()) {
    window.location.href = `/pages/login.html?redirect=${encodeURIComponent(window.location.href)}`;
    return;
  }
  bootstrap.Modal.getOrCreateInstance($d('reserveModal')).show();
};

window.submitReservation = async () => {
  const location = $d('reserveLocation')?.value.trim();
  const date     = $d('reserveDate')?.value;
  const time     = $d('reserveTime')?.value;
  const notes    = $d('reserveNotes')?.value.trim();

  const alertEl   = $d('reserveAlert');
  const showAlert = (msg) => {
    if (!alertEl) return;
    alertEl.style.display        = 'block';
    alertEl.style.background     = 'var(--color-error-light)';
    alertEl.style.color          = '#7f1d1d';
    alertEl.style.borderLeft     = '4px solid var(--color-error)';
    alertEl.textContent          = msg;
  };

  if (!location) return showAlert('Please enter a pickup location.');
  if (!date)     return showAlert('Please select a pickup date.');
  if (!time)     return showAlert('Please select a pickup time.');

  const today = new Date(); today.setHours(0, 0, 0, 0);
  if (new Date(date) < today) return showAlert('Pickup date must be today or in the future.');

  if (alertEl) alertEl.style.display = 'none';

  const btn = document.querySelector('#reserveModal .btn-primary');
  const txt = $d('reserveBtnText');
  const spn = $d('reserveSpinner');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.textContent = 'Sending…';

  try {
    await API.post('/reservations', {
      product_id:      product.id,
      seller_id:       product.seller_id,
      pickup_location: location,
      pickup_date:     date,
      pickup_time:     time,
      notes:           notes || null,
    });

    bootstrap.Modal.getInstance($d('reserveModal'))?.hide();
    showToast('success', 'Request Sent!',
      'The seller will confirm your reservation shortly.');

    /* Disable the reserve button to prevent duplicates */
    const reserveBtn = $d('reserveBtn');
    if (reserveBtn) {
      reserveBtn.disabled   = true;
      reserveBtn.innerHTML  =
        '<i class="bi bi-clock me-2"></i>Reservation Pending';
      reserveBtn.className  = 'btn btn-secondary btn-lg';
    }
  } catch (err) {
    showAlert(err.message || 'Could not send reservation. Please try again.');
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML =
      '<i class="bi bi-calendar-check me-1"></i>Send Request';
  }
};

/* ═══════════════════════════════════════════════════════════
   REPORT MODAL
═══════════════════════════════════════════════════════════ */
function buildReportModal() {
  const body = $d('reportModalBody');
  if (!body) return;

  body.innerHTML = `
    <div id="reportAlert"
         style="display:none;padding:.75rem 1rem;border-radius:var(--radius-md);
                margin-bottom:1rem;font-size:var(--text-sm);"></div>

    <div class="row g-3">
      <div class="col-12">
        <label class="form-label">Reason *</label>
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
        <label class="form-label">
          Details
          <span style="color:var(--gray-400);font-weight:400;">(optional)</span>
        </label>
        <textarea class="form-control" id="reportDescription" rows="3"
                  placeholder="Provide any additional context…"
                  maxlength="1000"></textarea>
      </div>
    </div>

    <div class="d-flex gap-2 justify-content-end mt-3">
      <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
      <button class="btn btn-danger" onclick="submitProductReport()">
        <span id="reportBtnText">
          <i class="bi bi-flag me-1"></i>Submit Report
        </span>
        <span id="reportSpinner"
              class="spinner-border spinner-border-sm ms-1 d-none"></span>
      </button>
    </div>
  `;
}

window.submitProductReport = async () => {
  if (!API.isLoggedIn()) {
    window.location.href = '/pages/login.html';
    return;
  }

  const reason      = $d('reportReason')?.value;
  const description = $d('reportDescription')?.value.trim();
  const alertEl     = $d('reportAlert');

  const showAlert = (msg) => {
    if (!alertEl) return;
    alertEl.style.display    = 'block';
    alertEl.style.background = 'var(--color-error-light)';
    alertEl.style.color      = '#7f1d1d';
    alertEl.style.borderLeft = '4px solid var(--color-error)';
    alertEl.textContent      = msg;
  };

  if (!reason) return showAlert('Please select a reason for your report.');

  const btn = document.querySelector('#reportModal .btn-danger');
  const txt = $d('reportBtnText');
  const spn = $d('reportSpinner');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.textContent = 'Submitting…';

  try {
    await API.post('/reports', {
      reported_product_id: product.id,
      reason,
      description: description || null,
    });

    bootstrap.Modal.getInstance($d('reportModal'))?.hide();
    showToast('success', 'Reported',
      'Thank you. Our team will review this listing.');
  } catch (err) {
    showAlert(err.message || 'Could not submit report. Please try again.');
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = '<i class="bi bi-flag me-1"></i>Submit Report';
  }
};