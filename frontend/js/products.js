/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Products Module
   Handles: Browse grid, Sell form, Edit form
   Pages: products.html, sell.html, edit-product.html
═══════════════════════════════════════════════════════════ */

/* ── Module State ────────────────────────────────────────── */
let allCategories    = [];
let currentPage      = 1;
let currentFilters   = {};
let currentSort      = 'newest';
let currentType      = '';
let isEditMode       = false;
let editProductId    = null;
let selectedFiles    = [];
let existingImages   = [];

/* ── Helpers ─────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(window.location.search);

/* ═══════════════════════════════════════════════════════════
   BROWSE PAGE — products.html
═══════════════════════════════════════════════════════════ */
const initBrowse = async () => {
  // Read URL params for pre-selected filters
  currentType = params.get('type') || '';
  const categorySlug = params.get('category') || '';

  await loadCategories();
  renderCategoryFilters(categorySlug);
  setActiveTypeTab(currentType);
  await loadProducts();

  // Type tab switching
  document.querySelectorAll('.listing-type-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      currentType = tab.dataset.type;
      currentPage = 1;
      setActiveTypeTab(currentType);
      loadProducts();
    });
  });

  // Sort change
  $('sortSelect')?.addEventListener('change', (e) => {
    currentSort = e.target.value;
    currentPage = 1;
    loadProducts();
  });

  // Apply filters button
  $('applyFilters')?.addEventListener('click', () => {
    currentPage = 1;
    loadProducts();
  });

  // Clear filters
  $('clearFilters')?.addEventListener('click', clearAllFilters);
};

const loadCategories = async () => {
  try {
    const data = await API.get('/products/categories');
    allCategories = data?.data?.categories || [];
  } catch { allCategories = []; }
};

const renderCategoryFilters = (preselectedSlug = '') => {
  const container = $('categoryFilters');
  if (!container) return;

  container.innerHTML = allCategories.map(c => `
    <div class="filter-check">
      <div class="form-check">
        <input class="form-check-input" type="radio" name="categoryFilter"
               value="${c.id}" id="cat_${c.id}"
               ${preselectedSlug && preselectedSlug === c.slug ? 'checked' : ''}/>
        <label class="form-check-label" for="cat_${c.id}">${c.name}</label>
      </div>
    </div>
  `).join('');
};

const setActiveTypeTab = (type) => {
  document.querySelectorAll('.listing-type-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.type === type);
  });
};

const buildFilters = () => {
  const checkedCat  = document.querySelector('input[name="categoryFilter"]:checked');
  const checkedConds = Array.from(document.querySelectorAll('.filter-check input[type="checkbox"]:checked'))
                            .map(el => el.value);

  return {
    type:      currentType  || undefined,
    category:  checkedCat?.value || undefined,
    condition: checkedConds.length ? checkedConds.join(',') : undefined,
    min_price: $('priceMin')?.value  || undefined,
    max_price: $('priceMax')?.value  || undefined,
    sort:      currentSort,
    page:      currentPage,
    limit:     12,
  };
};

const loadProducts = async () => {
  const grid = $('productsGrid');
  if (!grid) return;

  window.renderSkeletonGrid(grid, 8);
  $('resultsCount') && ($('resultsCount').textContent = '...');

  const filters = buildFilters();
  const qs = new URLSearchParams(
    Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined))
  ).toString();

  try {
    const data = await API.get(`/products?${qs}`);
    const { products, pagination } = data.data;

    $('resultsCount') && ($('resultsCount').innerHTML =
      `<strong>${pagination.totalCount}</strong> listings`);

    if (products.length === 0) {
      grid.innerHTML = `
        <div class="col-12">
          <div class="empty-state">
            <i class="bi bi-search empty-state-icon"></i>
            <h5>No listings found</h5>
            <p>Try adjusting your filters or check back later.</p>
            <button class="btn btn-outline-primary btn-sm" onclick="clearAllFilters()">Clear Filters</button>
          </div>
        </div>
      `;
      renderPagination(pagination);
      return;
    }

    grid.innerHTML = products
      .map(p => `<div class="col">${window.productCardHTML(p)}</div>`)
      .join('');

    renderPagination(pagination);
  } catch (err) {
    grid.innerHTML = `
      <div class="col-12 text-center py-5">
        <p style="color:var(--gray-400);">Could not load listings. ${err.message}</p>
        <button class="btn btn-sm btn-outline-primary mt-2" onclick="loadProducts()">Retry</button>
      </div>
    `;
  }
};

const renderPagination = (pagination) => {
  const container = $('pagination');
  if (!container) return;

  const { currentPage: cp, totalPages } = pagination;
  if (totalPages <= 1) { container.innerHTML = ''; return; }

  let html = '';

  html += `<button class="page-btn" onclick="goToPage(${cp - 1})" ${cp === 1 ? 'disabled' : ''}>
    <i class="bi bi-chevron-left"></i>
  </button>`;

  const range = [];
  for (let i = Math.max(1, cp - 2); i <= Math.min(totalPages, cp + 2); i++) {
    range.push(i);
  }
  if (range[0] > 1) {
    html += `<button class="page-btn" onclick="goToPage(1)">1</button>`;
    if (range[0] > 2) html += `<button class="page-btn" disabled>…</button>`;
  }
  range.forEach(p => {
    html += `<button class="page-btn ${p === cp ? 'active' : ''}" onclick="goToPage(${p})">${p}</button>`;
  });
  if (range[range.length - 1] < totalPages) {
    if (range[range.length - 1] < totalPages - 1) html += `<button class="page-btn" disabled>…</button>`;
    html += `<button class="page-btn" onclick="goToPage(${totalPages})">${totalPages}</button>`;
  }

  html += `<button class="page-btn" onclick="goToPage(${cp + 1})" ${cp === totalPages ? 'disabled' : ''}>
    <i class="bi bi-chevron-right"></i>
  </button>`;

  container.innerHTML = html;
};

window.goToPage = (page) => {
  currentPage = page;
  loadProducts();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.clearAllFilters = () => {
  currentType = '';
  currentPage = 1;
  currentSort = 'newest';
  document.querySelectorAll('#categoryFilters input').forEach(i => i.checked = false);
  document.querySelectorAll('.filter-check input[type="checkbox"]').forEach(i => i.checked = false);
  const priceMin = $('priceMin'); if (priceMin) priceMin.value = '';
  const priceMax = $('priceMax'); if (priceMax) priceMax.value = '';
  const sortSel  = $('sortSelect'); if (sortSel) sortSel.value = 'newest';
  setActiveTypeTab('');
  loadProducts();
};

/* ═══════════════════════════════════════════════════════════
   SELL FORM — sell.html / edit-product.html
═══════════════════════════════════════════════════════════ */
const initSellForm = async () => {
  API.requireAuth();

  await loadCategories();

  isEditMode    = window.location.pathname.includes('edit-product');
  editProductId = isEditMode ? parseInt(params.get('id')) : null;

  const containerId = isEditMode ? 'editFormBody' : 'sellFormBody';
  const container   = $(containerId);
  if (!container) return;

  renderSellForm(container);

  if (isEditMode && editProductId) {
    await prefillEditForm(editProductId);
  }
};

const renderSellForm = (container) => {
  const categoryOptions = allCategories.map(c =>
    `<option value="${c.id}">${c.name}</option>`
  ).join('');

  container.innerHTML = `
    <div class="sell-form-body" id="sellFormInner">

      <div id="sellFormAlert" style="display:none;margin-bottom:1rem;padding:.85rem 1.1rem;border-radius:var(--radius-md);font-size:var(--text-sm);"></div>

      <form id="sellForm" novalidate>

        <!-- Section: Listing Type -->
        <div class="sell-form-section">
          <div class="sell-form-section-title">Listing Type</div>
          <div class="listing-type-selector" id="listingTypeSelector">
            ${[
              { value: 'sell',     label: 'Sell',     icon: 'bi-tag-fill',          color: '#2563eb' },
              { value: 'rent',     label: 'Rent',     icon: 'bi-clock-fill',         color: '#16a34a' },
              { value: 'exchange', label: 'Exchange', icon: 'bi-arrow-left-right',   color: '#9333ea' },
              { value: 'donate',   label: 'Donate',   icon: 'bi-gift-fill',          color: '#e11d48' },
            ].map(t => `
              <div class="listing-type-option">
                <input type="radio" name="listing_type" id="lt_${t.value}" value="${t.value}"
                       ${t.value === 'sell' ? 'checked' : ''}/>
                <label class="listing-type-option-label" for="lt_${t.value}">
                  <i class="bi ${t.icon}" style="color:${t.color};"></i>
                  <span>${t.label}</span>
                </label>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Section: Basic Info -->
        <div class="sell-form-section">
          <div class="sell-form-section-title">Item Details</div>
          <div class="row g-3">
            <div class="col-12">
              <label class="form-label">Title <span style="color:var(--color-error);">*</span></label>
              <input type="text" class="form-control" id="fTitle"
                     placeholder="e.g. Engineering Maths Textbook by R.K. Jain"
                     maxlength="255" required/>
              <div style="font-size:var(--text-xs);color:var(--gray-400);margin-top:.2rem;">
                <span id="titleCharCount">0</span>/255 characters
              </div>
            </div>
            <div class="col-md-6">
              <label class="form-label">Category <span style="color:var(--color-error);">*</span></label>
              <select class="form-select" id="fCategory" required>
                <option value="">Select a category</option>
                ${categoryOptions}
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label">Condition <span style="color:var(--color-error);">*</span></label>
              <select class="form-select" id="fCondition" required>
                <option value="">Select condition</option>
                <option value="new">New</option>
                <option value="like_new">Like New</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
                <option value="poor">Poor</option>
              </select>
            </div>
            <div class="col-12">
              <label class="form-label">Description <span style="color:var(--color-error);">*</span></label>
              <textarea class="form-control" id="fDescription" rows="4"
                        placeholder="Describe your item — condition details, what's included, reason for selling, etc. (minimum 20 characters)"
                        required></textarea>
              <div style="font-size:var(--text-xs);color:var(--gray-400);margin-top:.2rem;">
                <span id="descCharCount">0</span> characters (min 20)
              </div>
            </div>
          </div>
        </div>

        <!-- Section: Price & Location -->
        <div class="sell-form-section">
          <div class="sell-form-section-title">Price & Location</div>
          <div class="row g-3">
            <div class="col-md-6 price-field-wrap" id="priceFieldWrap">
              <label class="form-label">Price (₹) <span style="color:var(--color-error);" id="priceRequired">*</span></label>
              <div style="position:relative;">
                <span style="position:absolute;top:50%;left:.9rem;transform:translateY(-50%);color:var(--gray-400);font-weight:600;">₹</span>
                <input type="number" class="form-control" id="fPrice" min="0" step="0.01"
                       placeholder="0.00" style="padding-left:1.8rem;"/>
              </div>
              <div id="priceHint" style="font-size:var(--text-xs);color:var(--gray-400);margin-top:.2rem;"></div>
            </div>
            <div class="col-md-6">
              <label class="form-label">Pickup Location <span style="color:var(--gray-400);font-weight:400;">(optional)</span></label>
              <div style="position:relative;">
                <i class="bi bi-geo-alt" style="position:absolute;top:50%;left:.9rem;transform:translateY(-50%);color:var(--gray-400);pointer-events:none;"></i>
                <input type="text" class="form-control" id="fLocation"
                       placeholder="e.g. DTU Library, Gate 2"
                       style="padding-left:2.2rem;" maxlength="200"/>
              </div>
            </div>
          </div>
        </div>

        <!-- Section: Images -->
        <div class="sell-form-section">
          <div class="sell-form-section-title">
            Photos
            <span style="color:var(--gray-400);font-weight:400;font-size:var(--text-xs);margin-left:.5rem;">
              Up to 5 images. First image is the cover.
            </span>
          </div>

          ${isEditMode ? `
            <div id="existingImagesGrid" class="upload-preview-grid mb-3"></div>
          ` : ''}

          <div class="upload-area" id="uploadArea">
            <i class="bi bi-cloud-arrow-up upload-icon"></i>
            <div class="upload-text">Drag & drop photos here, or <strong style="color:var(--primary-700);cursor:pointer;" onclick="$('imageFileInput').click()">browse</strong></div>
            <div class="upload-hint">JPG, PNG or WebP • Max 5 MB each • Up to 5 images total</div>
          </div>
          <input type="file" id="imageFileInput" multiple accept="image/jpeg,image/png,image/webp"
                 style="display:none;" onchange="onImagesSelected(event)"/>
          <div class="upload-preview-grid mt-2" id="newImagesPreview"></div>
        </div>

        <!-- Submit -->
        <div class="d-flex gap-2 justify-content-end pt-2">
          <a href="/pages/products.html" class="btn btn-outline-secondary">Cancel</a>
          <button type="submit" class="btn btn-primary px-4" id="submitListingBtn">
            <span id="submitBtnText">
              <i class="bi bi-check-lg me-1"></i>${isEditMode ? 'Save Changes' : 'Post Listing'}
            </span>
            <span id="submitSpinner" class="spinner-border spinner-border-sm ms-2 d-none"></span>
          </button>
        </div>

      </form>
    </div>
  `;

  // ── Event listeners ──

  // Listing type change — show/hide price field
  document.querySelectorAll('input[name="listing_type"]').forEach(radio => {
    radio.addEventListener('change', onListingTypeChange);
  });
  onListingTypeChange(); // run once on init

  // Character counters
  $('fTitle')?.addEventListener('input', () => {
    const count = $('titleCharCount');
    if (count) count.textContent = $('fTitle').value.length;
  });
  $('fDescription')?.addEventListener('input', () => {
    const count = $('descCharCount');
    if (count) count.textContent = $('fDescription').value.length;
  });

  // Upload area drag & drop
  const uploadArea = $('uploadArea');
  if (uploadArea) {
    uploadArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadArea.classList.add('dragover');
    });
    uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('dragover'));
    uploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadArea.classList.remove('dragover');
      const files = Array.from(e.dataTransfer.files).filter(f =>
        ['image/jpeg','image/png','image/webp'].includes(f.type)
      );
      addNewFiles(files);
    });
    uploadArea.addEventListener('click', () => $('imageFileInput')?.click());
  }

  // Form submit
  $('sellForm')?.addEventListener('submit', submitSellForm);
};

const onListingTypeChange = () => {
  const selected = document.querySelector('input[name="listing_type"]:checked')?.value || 'sell';
  const priceWrap    = $('priceFieldWrap');
  const priceHint    = $('priceHint');
  const priceReq     = $('priceRequired');

  if (!priceWrap) return;

  if (selected === 'donate' || selected === 'exchange') {
    priceWrap.classList.add('hidden');
    if (priceReq)  priceReq.style.display = 'none';
    if (priceHint) priceHint.textContent  = selected === 'donate'
      ? 'This item will be listed as free.'
      : 'Exchange listings have no price.';
    const priceInput = $('fPrice');
    if (priceInput) priceInput.value = '';
  } else {
    priceWrap.classList.remove('hidden');
    if (priceReq)  priceReq.style.display = '';
    if (priceHint) priceHint.textContent  = selected === 'rent'
      ? 'Set your monthly rent amount.'
      : '';
  }
};

/* ── Image Selection & Preview ───────────────────────────── */

window.onImagesSelected = (event) => {
  const files = Array.from(event.target.files);
  addNewFiles(files);
  event.target.value = ''; // reset so same file can be re-selected
};

const addNewFiles = (files) => {
  const maxTotal = 5;
  const usedSlots = existingImages.filter(i => !i.deleted).length + selectedFiles.length;
  const remaining  = maxTotal - usedSlots;

  if (remaining <= 0) {
    showToast('warning', 'Limit reached', 'Maximum 5 images allowed per listing.');
    return;
  }

  const toAdd = files.slice(0, remaining);
  const oversized = files.filter(f => f.size > 5 * 1024 * 1024);
  if (oversized.length > 0) {
    showToast('warning', 'File too large', `${oversized.length} image(s) exceed 5 MB and were skipped.`);
  }

  const valid = toAdd.filter(f => f.size <= 5 * 1024 * 1024);
  selectedFiles = [...selectedFiles, ...valid];
  renderNewImagePreviews();
};

const renderNewImagePreviews = () => {
  const container = $('newImagesPreview');
  if (!container) return;

  container.innerHTML = selectedFiles.map((file, idx) => {
    const url = URL.createObjectURL(file);
    return `
      <div class="upload-preview-item" id="newImg_${idx}">
        <img src="${url}" alt="Preview"/>
        ${idx === 0 && existingImages.filter(i => !i.deleted).length === 0
          ? `<span class="upload-primary-badge">Cover</span>`
          : ''}
        <button class="upload-remove-btn" onclick="removeNewImage(${idx})" title="Remove">
          <i class="bi bi-x"></i>
        </button>
      </div>
    `;
  }).join('');
};

window.removeNewImage = (idx) => {
  selectedFiles.splice(idx, 1);
  renderNewImagePreviews();
};

/* ── Existing images (edit mode) ─────────────────────────── */

const renderExistingImages = () => {
  const container = $('existingImagesGrid');
  if (!container) return;

  container.innerHTML = existingImages
    .filter(img => !img.deleted)
    .map(img => `
      <div class="upload-preview-item" id="existImg_${img.id}">
        <img src="${img.image_url}" alt="Product Image"/>
        ${img.is_primary ? `<span class="upload-primary-badge">Cover</span>` : ''}
        <button class="upload-remove-btn" onclick="removeExistingImage(${img.id})" title="Remove">
          <i class="bi bi-x"></i>
        </button>
      </div>
    `).join('');
};

window.removeExistingImage = async (imageId) => {
  const img = existingImages.find(i => i.id === imageId);
  if (!img) return;

  try {
    await API.del(`/products/${editProductId}/images/${imageId}`);
    img.deleted = true;
    renderExistingImages();
    showToast('info', 'Removed', 'Image deleted from listing.');
  } catch (err) {
    showToast('error', 'Error', err.message || 'Could not delete image.');
  }
};

/* ── Prefill edit form ───────────────────────────────────── */

const prefillEditForm = async (productId) => {
  try {
    const data    = await API.get(`/products/${productId}`);
    const product = data.data.product;

    // Verify ownership
    const me = API.getCurrentUser();
    if (product.seller_id !== me?.id) {
      showFormAlert('You are not authorised to edit this listing.');
      setTimeout(() => window.location.href = '/pages/products.html', 2000);
      return;
    }

    // Set listing type radio
    const ltRadio = document.querySelector(`input[name="listing_type"][value="${product.listing_type}"]`);
    if (ltRadio) { ltRadio.checked = true; onListingTypeChange(); }

    // Fill fields
    const fTitle = $('fTitle');        if (fTitle)   { fTitle.value   = product.title;         $('titleCharCount').textContent = product.title.length; }
    const fDesc  = $('fDescription');  if (fDesc)    { fDesc.value    = product.description;   $('descCharCount').textContent  = product.description.length; }
    const fPrice = $('fPrice');        if (fPrice)   fPrice.value     = product.price > 0 ? product.price : '';
    const fLoc   = $('fLocation');     if (fLoc)     fLoc.value       = product.location || '';
    const fCat   = $('fCategory');     if (fCat)     fCat.value       = product.category_id;
    const fCond  = $('fCondition');    if (fCond)    fCond.value      = product.condition_type;

    // Existing images
    existingImages = product.images.map(img => ({ ...img, deleted: false }));
    renderExistingImages();

    // Update page header
    const header = document.querySelector('.sell-form-header h4');
    if (header) header.textContent = 'Edit Listing';

    const btnText = $('submitBtnText');
    if (btnText) btnText.innerHTML = '<i class="bi bi-check-lg me-1"></i>Save Changes';

  } catch (err) {
    showFormAlert('error', `Could not load listing: ${err.message}`);
  }
};

/* ── Submit sell / edit form ─────────────────────────────── */

const submitSellForm = async (e) => {
  e.preventDefault();

  const listing_type   = document.querySelector('input[name="listing_type"]:checked')?.value;
  const title          = $('fTitle')?.value.trim();
  const description    = $('fDescription')?.value.trim();
  const price          = $('fPrice')?.value;
  const category_id    = $('fCategory')?.value;
  const condition_type = $('fCondition')?.value;
  const location       = $('fLocation')?.value.trim();

  // ── Client-side validation ──
  if (!title)          return showFormAlert('error', 'Please enter a title.');
  if (title.length < 5) return showFormAlert('error', 'Title must be at least 5 characters.');
  if (!category_id)    return showFormAlert('error', 'Please select a category.');
  if (!condition_type) return showFormAlert('error', 'Please select the item condition.');
  if (!description)    return showFormAlert('error', 'Please enter a description.');
  if (description.length < 20) return showFormAlert('error', 'Description must be at least 20 characters.');

  if ((listing_type === 'sell' || listing_type === 'rent') && (!price || parseFloat(price) <= 0)) {
    return showFormAlert('error', 'Please enter a valid price greater than 0.');
  }

  if (!isEditMode && selectedFiles.length === 0) {
    return showFormAlert('error', 'Please upload at least one photo of the item.');
  }

  // ── Build FormData ──
  const formData = new FormData();
  formData.append('title',          title);
  formData.append('description',    description);
  formData.append('listing_type',   listing_type);
  formData.append('condition_type', condition_type);
  formData.append('category_id',    category_id);
  formData.append('price', (listing_type === 'donate' || listing_type === 'exchange') ? 0 : parseFloat(price));
  if (location) formData.append('location', location);
  selectedFiles.forEach(file => formData.append('images', file));

  const btn = $('submitListingBtn');
  const txt = $('submitBtnText');
  const spn = $('submitSpinner');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.textContent = isEditMode ? 'Saving...' : 'Posting...';

  try {
    let data;
    if (isEditMode) {
      data = await API.put(`/products/${editProductId}`, formData);
    } else {
      data = await API.post('/products', formData);
    }

    const productId = data.data.product.id;
    showToast('success', isEditMode ? 'Updated!' : 'Posted!',
      isEditMode ? 'Your listing has been updated.' : 'Your listing is now live!');
    setTimeout(() => window.location.href = `/pages/product-detail.html?id=${productId}`, 1000);

  } catch (err) {
    showFormAlert('error', err.message || 'Could not save listing. Please try again.');
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = isEditMode
      ? '<i class="bi bi-check-lg me-1"></i>Save Changes'
      : '<i class="bi bi-check-lg me-1"></i>Post Listing';
  }
};

const showFormAlert = (type, message) => {
  const el = $('sellFormAlert');
  if (!el) return;
  el.style.display    = 'block';
  el.style.background = type === 'error' ? 'var(--color-error-light)' : 'var(--color-success-light)';
  el.style.color      = type === 'error' ? '#7f1d1d' : '#14532d';
  el.style.borderLeft = `4px solid ${type === 'error' ? 'var(--color-error)' : 'var(--color-success)'}`;
  el.textContent      = message;
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};

/* ═══════════════════════════════════════════════════════════
   AUTO-INIT
═══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;

  if (path.includes('products.html')) {
    initBrowse();
  } else if (path.includes('sell.html') || path.includes('edit-product.html')) {
    initSellForm();
  }
});