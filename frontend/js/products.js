/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Products Module
   Handles: Browse page, Sell form, Edit form
═══════════════════════════════════════════════════════════ */

let categories     = [];
let selectedImages = [];
let editProductId  = null;
let currentPage    = 1;
let activeType     = '';

const $g = (id) => document.getElementById(id);

document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;

  if (path.includes('sell.html')) {
    initSell();
    return;
  }
  if (path.includes('edit-product.html')) {
    initEdit();
    return;
  }
  if (path.includes('products.html')) {
    initBrowse();
    return;
  }
});

/* ═══════════════════════════════════════════════════════════
   BROWSE
═══════════════════════════════════════════════════════════ */
const initBrowse = async () => {
  const params = new URLSearchParams(window.location.search);
  activeType   = params.get('type') || '';

  document.querySelectorAll('.listing-type-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.type === activeType);
    btn.addEventListener('click', () => {
      document.querySelectorAll('.listing-type-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeType  = btn.dataset.type;
      currentPage = 1;
      loadProducts();
    });
  });

  await loadCategoriesForFilter();
  await loadProducts();

  $g('sortSelect')?.addEventListener('change', () => { currentPage = 1; loadProducts(); });
  $g('applyFilters')?.addEventListener('click', () => { currentPage = 1; loadProducts(); });
  $g('clearFilters')?.addEventListener('click', () => {
    document.querySelectorAll('#categoryFilters input[type=checkbox]').forEach(cb => cb.checked = false);
    document.querySelectorAll('.filter-check input[type=checkbox]').forEach(cb => cb.checked = false);
    const min = $g('priceMin'); const max = $g('priceMax');
    if (min) min.value = ''; if (max) max.value = '';
    activeType  = ''; currentPage = 1;
    document.querySelectorAll('.listing-type-tab').forEach(b =>
      b.classList.toggle('active', b.dataset.type === ''));
    loadProducts();
  });
};

const loadCategoriesForFilter = async () => {
  try {
    const res  = await API.get('/products/categories');
    categories = (res && res.data && res.data.categories) ? res.data.categories : [];
    const cont = $g('categoryFilters');
    if (!cont) return;
    cont.innerHTML = categories.map(c => `
      <div class="filter-check">
        <div class="form-check">
          <input class="form-check-input" type="checkbox" value="${c.id}" id="cat_${c.id}"/>
          <label class="form-check-label" for="cat_${c.id}">${c.name}</label>
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.warn('[Browse] Could not load categories for filter:', err.message);
  }
};

const loadProducts = async () => {
  const grid    = $g('productsGrid');
  const countEl = $g('resultsCount');
  if (!grid) return;

  grid.innerHTML = Array(8).fill(0).map(() => `
    <div class="col">
      <div class="skeleton-card">
        <div class="skeleton skeleton-img"></div>
        <div style="padding:.9rem 1rem;">
          <div class="skeleton skeleton-line short"></div>
          <div class="skeleton skeleton-line medium" style="margin-top:6px;"></div>
          <div class="skeleton skeleton-line full"   style="margin-top:6px;"></div>
        </div>
      </div>
    </div>
  `).join('');

  try {
    const qs = new URLSearchParams();
    qs.set('page',  currentPage);
    qs.set('limit', 12);
    if (activeType) qs.set('listing_type', activeType);

    const sort = $g('sortSelect')?.value;
    if (sort && sort !== 'newest') qs.set('sort', sort);

    const checkedCats = Array.from(
      document.querySelectorAll('#categoryFilters input:checked')
    ).map(cb => cb.value);
    if (checkedCats.length === 1) qs.set('category_id', checkedCats[0]);

    const priceMin = $g('priceMin')?.value;
    const priceMax = $g('priceMax')?.value;
    if (priceMin) qs.set('price_min', priceMin);
    if (priceMax) qs.set('price_max', priceMax);

    const res      = await API.get(`/products?${qs.toString()}`);
    const products = (res && res.data && res.data.products) ? res.data.products : [];
    const total    = (res && res.data && res.data.pagination)
      ? res.data.pagination.totalCount || 0 : 0;

    if (countEl) countEl.textContent = total;

    if (products.length === 0) {
      grid.innerHTML = `
        <div class="col-12">
          <div class="empty-state">
            <i class="bi bi-search empty-state-icon"></i>
            <h5>No listings found</h5>
            <p>Try adjusting your filters or check back later.</p>
          </div>
        </div>
      `;
    } else {
      grid.innerHTML = products.map(p =>
        `<div class="col">${window.productCardHTML(p)}</div>`
      ).join('');
    }

    renderBrowsePagination(res && res.data && res.data.pagination);
  } catch (err) {
    console.error('[Browse] Load error:', err);
    grid.innerHTML = `
      <div class="col-12">
        <div class="empty-state">
          <i class="bi bi-exclamation-circle empty-state-icon"></i>
          <h5>Could not load listings</h5>
          <p>${err.message || 'Please try again.'}</p>
          <button class="btn btn-primary btn-sm" onclick="loadProducts()">
            <i class="bi bi-arrow-clockwise me-1"></i>Retry
          </button>
        </div>
      </div>
    `;
  }
};

const renderBrowsePagination = (pg) => {
  const el = $g('pagination');
  if (!el) return;
  if (!pg || pg.totalPages <= 1) { el.innerHTML = ''; return; }
  const { currentPage: cp, totalPages: tp } = pg;
  let html = `<button class="page-btn" ${cp===1?'disabled':''} onclick="goBrowsePage(${cp-1})">
    <i class="bi bi-chevron-left"></i></button>`;
  for (let i = 1; i <= tp; i++) {
    if (i === 1 || i === tp || (i >= cp-1 && i <= cp+1)) {
      html += `<button class="page-btn ${i===cp?'active':''}" onclick="goBrowsePage(${i})">${i}</button>`;
    } else if (i === cp-2 || i === cp+2) {
      html += `<button class="page-btn" disabled>…</button>`;
    }
  }
  html += `<button class="page-btn" ${cp===tp?'disabled':''} onclick="goBrowsePage(${cp+1})">
    <i class="bi bi-chevron-right"></i></button>`;
  el.innerHTML = html;
};

window.goBrowsePage = (p) => {
  currentPage = p;
  loadProducts();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

/* ═══════════════════════════════════════════════════════════
   SELL — render form IMMEDIATELY, load categories async
═══════════════════════════════════════════════════════════ */
const initSell = async () => {
  API.requireAuth();
  selectedImages = [];
  editProductId  = null;
  categories     = [];

  // ✅ KEY FIX: render form immediately with empty category dropdown
  renderForm(null, 'sellFormBody');

  // Then load categories and populate the dropdown in background
  try {
    const res  = await API.get('/products/categories');
    categories = (res && res.data && res.data.categories) ? res.data.categories : [];
    populateCategoryDropdown($g('fCategory'), null);
  } catch (err) {
    console.warn('[Sell] Could not load categories:', err.message);
  }
};

/* ═══════════════════════════════════════════════════════════
   EDIT
═══════════════════════════════════════════════════════════ */
const initEdit = async () => {
  API.requireAuth();
  selectedImages = [];
  categories     = [];

  const productId = parseInt(new URLSearchParams(window.location.search).get('id'));
  if (!productId || isNaN(productId)) {
    window.location.href = '/pages/profile.html';
    return;
  }
  editProductId = productId;

  const cont = $g('editFormBody');
  if (cont) {
    cont.innerHTML = `
      <div class="text-center py-5">
        <div class="spinner-border" style="color:var(--accent-500);"></div>
        <p style="margin-top:1rem;color:var(--gray-400);font-size:var(--text-sm);">
          Loading listing…
        </p>
      </div>
    `;
  }

  try {
    const [catRes, prodRes] = await Promise.all([
      API.get('/products/categories'),
      API.get(`/products/${productId}`),
    ]);
    categories = (catRes && catRes.data && catRes.data.categories)
      ? catRes.data.categories : [];
    const product = prodRes && prodRes.data && prodRes.data.product
      ? prodRes.data.product : null;

    if (!product) throw new Error('Product not found.');
    renderForm(product, 'editFormBody');
  } catch (err) {
    const c = $g('editFormBody');
    if (c) c.innerHTML = `
      <div class="empty-state">
        <i class="bi bi-exclamation-circle empty-state-icon"></i>
        <h5>Could not load listing</h5>
        <p>${err.message}</p>
        <a href="/pages/profile.html" class="btn btn-primary btn-sm">Go back</a>
      </div>
    `;
  }
};

/* ═══════════════════════════════════════════════════════════
   FORM RENDERER
═══════════════════════════════════════════════════════════ */
const TICON  = { sell:'bi-tag-fill', rent:'bi-clock-fill', exchange:'bi-arrow-left-right', donate:'bi-gift-fill' };
const TLABEL = { sell:'Sell', rent:'Rent', exchange:'Exchange', donate:'Donate' };

const escF = (s) => String(s || '')
  .replace(/&/g,'&amp;').replace(/</g,'&lt;')
  .replace(/>/g,'&gt;').replace(/"/g,'&quot;');

/* Build category options HTML */
const categoryOptionsHTML = (selectedId) => {
  if (!categories || categories.length === 0) {
    return '<option value="">— Loading categories… —</option>';
  }
  const opts = categories.map(c =>
    `<option value="${c.id}" ${selectedId && c.id === selectedId ? 'selected' : ''}>${c.name}</option>`
  ).join('');
  return `<option value="">— Select Category —</option>${opts}`;
};

/* Populate category dropdown after async load */
const populateCategoryDropdown = (select, selectedId) => {
  if (!select) return;
  select.innerHTML = categoryOptionsHTML(selectedId);
};

const renderForm = (product, containerId) => {
  const container = $g(containerId);
  if (!container) {
    console.error(`[Form] Container #${containerId} not found`);
    return;
  }

  const p      = product || {};
  const isEdit = !!product;
  const curType = p.listing_type || 'sell';
  const hidePrice = (curType === 'donate' || curType === 'exchange');

  container.innerHTML = `
    <div id="sellAlertBox" style="display:none;padding:.85rem 1rem;
         border-radius:var(--radius-md);margin-bottom:1.25rem;
         font-size:var(--text-sm);border-left:4px solid transparent;"></div>

    <!-- 1. Listing Type -->
    <div class="sell-form-section">
      <div class="sell-form-section-title">Listing Type</div>
      <div class="listing-type-selector">
        ${['sell','rent','exchange','donate'].map(type => `
          <label class="listing-type-option">
            <input type="radio" name="listing_type" value="${type}"
                   ${curType === type ? 'checked' : ''}
                   onchange="fTypeChange('${type}')"/>
            <div class="listing-type-option-label">
              <i class="bi ${TICON[type]}"></i>
              <span>${TLABEL[type]}</span>
            </div>
          </label>
        `).join('')}
      </div>
    </div>

    <!-- 2. Item Details -->
    <div class="sell-form-section">
      <div class="sell-form-section-title">Item Details</div>
      <div class="row g-3">
        <div class="col-12">
          <label class="form-label">Title *</label>
          <input type="text" class="form-control" id="fTitle"
                 value="${escF(p.title)}"
                 placeholder="e.g. Engineering Mathematics Book, HP Laptop 15s"
                 maxlength="150"/>
        </div>
        <div class="col-12">
          <label class="form-label">Description *</label>
          <textarea class="form-control" id="fDescription" rows="4"
                    placeholder="Describe the item — condition, what's included, reason for selling…"
                    maxlength="2000">${escF(p.description)}</textarea>
          <div style="font-size:var(--text-xs);color:var(--gray-400);margin-top:.2rem;text-align:right;">
            <span id="fDescCount">${(p.description||'').length}</span>/2000
          </div>
        </div>
        <div class="col-sm-6">
          <label class="form-label">Category *</label>
          <select class="form-select" id="fCategory">
            ${categoryOptionsHTML(p.category_id)}
          </select>
        </div>
        <div class="col-sm-6">
          <label class="form-label">Condition *</label>
          <select class="form-select" id="fCondition">
            <option value="">— Select Condition —</option>
            ${[['new','New'],['like_new','Like New'],['good','Good'],['fair','Fair'],['poor','Poor']]
              .map(([v,l]) => `<option value="${v}" ${p.condition_type===v?'selected':''}>${l}</option>`)
              .join('')}
          </select>
        </div>
        <div class="col-sm-6" id="fPriceRow" style="${hidePrice ? 'display:none;' : ''}">
          <label class="form-label">Price (₹) *</label>
          <div style="position:relative;">
            <span style="position:absolute;left:.9rem;top:50%;transform:translateY(-50%);
                         color:var(--gray-500);font-weight:600;pointer-events:none;">₹</span>
            <input type="number" class="form-control" id="fPrice"
                   value="${p.price || ''}" placeholder="0"
                   min="0" style="padding-left:2rem;"/>
          </div>
        </div>
        <div class="col-sm-6">
          <label class="form-label">Pickup Location *</label>
          <input type="text" class="form-control" id="fLocation"
                 value="${escF(p.location)}"
                 placeholder="e.g. DTU Library Gate, Hostel Block A"
                 maxlength="200"/>
        </div>
      </div>
    </div>

    <!-- 3. Photos -->
    <div class="sell-form-section">
      <div class="sell-form-section-title">
        Photos ${isEdit ? '(add more or remove existing)' : '(at least 1, up to 5)'}
      </div>

      ${isEdit && p.images && p.images.length > 0 ? `
        <div style="margin-bottom:1rem;">
          <div style="font-size:var(--text-xs);font-weight:700;color:var(--gray-500);
                      text-transform:uppercase;letter-spacing:.5px;margin-bottom:.5rem;">
            Current Photos
          </div>
          <div class="upload-preview-grid" id="existingImages">
            ${p.images.map(img => `
              <div class="upload-preview-item" id="eimg_${img.id}">
                <img src="${escF(img.image_url)}" alt="Photo"
                     onerror="this.src='/assets/images/placeholder.svg'"/>
                ${img.is_primary ? '<div class="upload-primary-badge">Cover</div>' : ''}
                <button class="upload-remove-btn"
                        onclick="fRemoveExistingImg(${img.id})">
                  <i class="bi bi-x"></i>
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="upload-area" id="fUploadArea"
           onclick="document.getElementById('fImgInput').click()"
           ondragover="event.preventDefault();this.classList.add('dragover')"
           ondragleave="this.classList.remove('dragover')"
           ondrop="fImgDrop(event)">
        <i class="bi bi-cloud-upload upload-icon"></i>
        <div class="upload-text">
          Click to choose photos or drag and drop here
        </div>
        <div class="upload-hint">JPG, PNG or WebP · Max 5 MB each · Up to 5 total</div>
      </div>
      <input type="file" id="fImgInput"
             accept="image/jpeg,image/png,image/webp"
             multiple style="display:none;"
             onchange="fImgSelect(this)"/>
      <div class="upload-preview-grid mt-2" id="fNewImgPreview"></div>
    </div>

    <!-- 4. Submit -->
    <div style="display:flex;gap:.75rem;align-items:center;flex-wrap:wrap;">
      <button class="btn btn-primary btn-lg" id="fSubmitBtn" onclick="fSubmit()">
        <span id="fSubmitTxt">
          <i class="bi bi-${isEdit ? 'check-lg' : 'plus-lg'} me-2"></i>
          ${isEdit ? 'Save Changes' : 'Post Listing'}
        </span>
        <span id="fSubmitSpn"
              class="spinner-border spinner-border-sm ms-1 d-none"></span>
      </button>
      <a href="${isEdit ? '/pages/profile.html' : '/pages/products.html'}"
         class="btn btn-outline-secondary btn-lg">
        Cancel
      </a>
    </div>
  `;

  // Description character counter
  const descEl  = $g('fDescription');
  const cntEl   = $g('fDescCount');
  if (descEl && cntEl) {
    descEl.addEventListener('input', () => {
      cntEl.textContent = descEl.value.length;
    });
  }
};

/* ── Type change ─────────────────────────────────────────── */
window.fTypeChange = (type) => {
  const row = $g('fPriceRow');
  if (!row) return;
  if (type === 'donate' || type === 'exchange') {
    row.style.display = 'none';
    const p = $g('fPrice'); if (p) p.value = '0';
  } else {
    row.style.display = '';
  }
};

/* ── Image selection ─────────────────────────────────────── */
window.fImgSelect = (input) => {
  addImagesToQueue(Array.from(input.files));
  input.value = '';
};

window.fImgDrop = (e) => {
  e.preventDefault();
  $g('fUploadArea')?.classList.remove('dragover');
  addImagesToQueue(
    Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'))
  );
};

const addImagesToQueue = (files) => {
  const existingCount = document.querySelectorAll('#existingImages .upload-preview-item').length;
  const slots = 5 - existingCount - selectedImages.length;
  if (slots <= 0) {
    showToast('warning', 'Limit reached', 'Maximum 5 photos per listing.');
    return;
  }
  files.slice(0, slots).forEach(file => {
    if (file.size > 5 * 1024 * 1024) {
      showToast('warning', 'Too large', `${file.name} is over 5 MB.`);
      return;
    }
    selectedImages.push(file);
  });
  refreshNewImgPreviews();
};

const refreshNewImgPreviews = () => {
  const preview = $g('fNewImgPreview');
  if (!preview) return;
  preview.innerHTML = selectedImages.map((file, i) => `
    <div class="upload-preview-item">
      <img src="${URL.createObjectURL(file)}" alt="Preview ${i+1}"/>
      ${i === 0 && !document.querySelector('#existingImages .upload-preview-item')
        ? '<div class="upload-primary-badge">Cover</div>' : ''}
      <button class="upload-remove-btn" onclick="fRemoveNewImg(${i})">
        <i class="bi bi-x"></i>
      </button>
    </div>
  `).join('');
};

window.fRemoveNewImg = (idx) => {
  selectedImages.splice(idx, 1);
  refreshNewImgPreviews();
};

window.fRemoveExistingImg = async (imageId) => {
  if (!editProductId) return;
  try {
    await API.del(`/products/${editProductId}/images/${imageId}`);
    document.getElementById(`eimg_${imageId}`)?.remove();
    showToast('info', 'Removed', 'Photo removed.');
  } catch (err) {
    showToast('error', 'Error', err.message);
  }
};

/* ── Submit ──────────────────────────────────────────────── */
window.fSubmit = async () => {
  const listing_type   = document.querySelector('input[name="listing_type"]:checked')?.value;
  const title          = ($g('fTitle')?.value       || '').trim();
  const description    = ($g('fDescription')?.value || '').trim();
  const category_id    = $g('fCategory')?.value     || '';
  const condition_type = $g('fCondition')?.value    || '';
  const price          = $g('fPrice')?.value        || '0';
  const location       = ($g('fLocation')?.value    || '').trim();

  const alertEl   = $g('sellAlertBox');
  const showAlert = (msg) => {
    if (!alertEl) return;
    alertEl.style.display         = 'block';
    alertEl.style.background      = 'var(--color-error-light)';
    alertEl.style.color           = '#7f1d1d';
    alertEl.style.borderLeftColor = 'var(--color-error)';
    alertEl.textContent           = msg;
    alertEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Validate
  if (!listing_type)             return showAlert('Please select a listing type.');
  if (title.length < 3)          return showAlert('Title must be at least 3 characters.');
  if (description.length < 10)   return showAlert('Description must be at least 10 characters.');
  if (!category_id)              return showAlert('Please select a category.');
  if (!condition_type)           return showAlert('Please select the item condition.');
  if (!location)                 return showAlert('Please enter a pickup location.');

  if (listing_type !== 'donate' && listing_type !== 'exchange') {
    if (isNaN(parseFloat(price)) || parseFloat(price) < 0) {
      return showAlert('Please enter a valid price (0 or more).');
    }
  }

  const existingCount = document.querySelectorAll('#existingImages .upload-preview-item').length;
  if (!editProductId && selectedImages.length === 0) {
    return showAlert('Please add at least one photo of your item.');
  }
  if (editProductId && existingCount === 0 && selectedImages.length === 0) {
    return showAlert('Please keep at least one photo.');
  }

  if (alertEl) alertEl.style.display = 'none';

  const btn = $g('fSubmitBtn');
  const txt = $g('fSubmitTxt');
  const spn = $g('fSubmitSpn');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.textContent = editProductId ? 'Saving…' : 'Posting…';

  try {
    const fd = new FormData();
    fd.append('listing_type',   listing_type);
    fd.append('title',          title);
    fd.append('description',    description);
    fd.append('category_id',    category_id);
    fd.append('condition_type', condition_type);
    fd.append('price',
      (listing_type === 'donate' || listing_type === 'exchange') ? '0' : price);
    fd.append('location', location);
    selectedImages.forEach(file => fd.append('images', file));

    let res;
    if (editProductId) {
      res = await API.put(`/products/${editProductId}`, fd);
    } else {
      res = await API.post('/products', fd);
    }

    const savedId = (res && res.data && res.data.product)
      ? res.data.product.id : editProductId;

    showToast('success', editProductId ? 'Updated!' : 'Posted!',
      'Your listing is now live.');

    setTimeout(() => {
      window.location.href = `/pages/product-detail.html?id=${savedId}`;
    }, 900);

  } catch (err) {
    console.error('[Form] Submit error:', err);
    if (alertEl) {
      alertEl.style.display = 'block';
      alertEl.textContent   = err.message || 'Could not save listing. Please try again.';
    }
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML =
      `<i class="bi bi-${editProductId ? 'check-lg' : 'plus-lg'} me-2"></i>` +
      (editProductId ? 'Save Changes' : 'Post Listing');
  }
};