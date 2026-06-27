/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Search & Filter Module
   Pages: search.html (results) + global navbar search bar
   Features:
     - Keyword search with debounced autocomplete
     - Multi-select listing type, category, condition filters
     - Price range filter
     - Sort dropdown
     - Pagination
     - URL-driven state (shareable / back-button friendly)
     - Popular searches on empty input
═══════════════════════════════════════════════════════════ */

/* ── State ───────────────────────────────────────────────── */
let currentPage      = 1;
let totalPages       = 1;
let categories       = [];
let popularSearches  = [];
let autocompleteOpen = false;
let debounceTimer    = null;

/* ── Helpers ─────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);
const qs = () => new URLSearchParams(window.location.search);

const readParam  = (key, fallback = '') => qs().get(key) || fallback;
const readParams = (key) => {
  const val = qs().get(key);
  return val ? val.split(',').filter(Boolean) : [];
};

/* ═══════════════════════════════════════════════════════════
   GLOBAL NAVBAR SEARCH BAR
   Injected into every page via components.js
═══════════════════════════════════════════════════════════ */

/**
 * Build and inject the search bar into the navbar.
 * Called from components.js after renderNavbar().
 */
window.initNavbarSearch = () => {
  const navbar = document.getElementById('mainNavbar');
  if (!navbar) return;

  // Find the nav list and insert search before auth area
  const navCollapse = document.getElementById('navCollapse');
  if (!navCollapse) return;

  // Create search wrapper
  const searchWrapper = document.createElement('div');
  searchWrapper.className = 'navbar-search-wrap';
  searchWrapper.style.cssText = `
    position: relative;
    margin: 0 .75rem;
    flex: 0 0 260px;
  `;
  searchWrapper.innerHTML = `
    <div style="position:relative;">
      <i class="bi bi-search" style="
        position:absolute; left:.75rem; top:50%;
        transform:translateY(-50%);
        color:rgba(255,255,255,.4);
        font-size:.85rem;
        pointer-events:none;
        z-index:2;
      "></i>
      <input
        type="text"
        id="navSearchInput"
        placeholder="Search listings..."
        autocomplete="off"
        style="
          width:100%;
          background:rgba(255,255,255,.08);
          border:1px solid rgba(255,255,255,.12);
          border-radius:var(--radius-full);
          padding:.45rem 2.5rem .45rem 2.2rem;
          color:#fff;
          font-size:var(--text-sm);
          font-family:var(--font-primary);
          outline:none;
          transition:all var(--t-fast);
        "
      />
      <button
        id="navSearchClear"
        style="
          display:none;
          position:absolute; right:.65rem; top:50%;
          transform:translateY(-50%);
          background:none; border:none;
          color:rgba(255,255,255,.5);
          cursor:pointer; padding:0;
          font-size:.85rem; z-index:2;
          line-height:1;
        "
      ><i class="bi bi-x-lg"></i></button>
    </div>
    <div id="navSearchDropdown" style="
      display:none;
      position:absolute;
      top:calc(100% + 6px);
      left:0; right:0;
      background:#fff;
      border-radius:var(--radius-lg);
      box-shadow:var(--shadow-xl);
      border:1px solid var(--gray-200);
      overflow:hidden;
      z-index:1060;
      max-height:420px;
      overflow-y:auto;
    "></div>
  `;

  // Insert before auth area
  const authArea = document.getElementById('navbarAuth');
  if (authArea) {
    navCollapse.querySelector('.navbar-nav')
      ?.parentNode?.insertBefore(searchWrapper, authArea);
  }

  const input    = document.getElementById('navSearchInput');
  const dropdown = document.getElementById('navSearchDropdown');
  const clearBtn = document.getElementById('navSearchClear');

  if (!input || !dropdown) return;

  // Focus styling
  input.addEventListener('focus', () => {
    input.style.background   = 'rgba(255,255,255,.13)';
    input.style.borderColor  = 'rgba(232,201,126,.35)';
    showNavDropdown(input.value.trim());
  });

  input.addEventListener('blur', () => {
    input.style.background  = 'rgba(255,255,255,.08)';
    input.style.borderColor = 'rgba(255,255,255,.12)';
    // Delay so click on suggestion registers first
    setTimeout(() => closeNavDropdown(), 200);
  });

  input.addEventListener('input', () => {
    const val = input.value.trim();
    clearBtn.style.display = val ? 'block' : 'none';
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => showNavDropdown(val), 280);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const val = input.value.trim();
      if (val) navigateToSearch(val);
    }
    if (e.key === 'Escape') closeNavDropdown();
  });

  clearBtn.addEventListener('click', () => {
    input.value            = '';
    clearBtn.style.display = 'none';
    input.focus();
    showNavDropdown('');
  });

  // Close on outside click
  document.addEventListener('click', (e) => {
    if (!searchWrapper.contains(e.target)) closeNavDropdown();
  });
};

const showNavDropdown = async (query) => {
  const dropdown = $('navSearchDropdown');
  if (!dropdown) return;

  dropdown.style.display = 'block';
  autocompleteOpen = true;

  if (!query || query.length < 2) {
    // Show popular searches
    await loadPopularSearches();
    renderPopularDropdown(dropdown);
    return;
  }

  // Show autocomplete suggestions
  try {
    const data        = await API.get(`/search/suggestions?q=${encodeURIComponent(query)}`);
    const suggestions = data?.data?.suggestions || [];
    renderSuggestionsDropdown(dropdown, suggestions, query);
  } catch {
    closeNavDropdown();
  }
};

const renderPopularDropdown = (dropdown) => {
  if (popularSearches.length === 0) {
    dropdown.style.display = 'none';
    return;
  }

  dropdown.innerHTML = `
    <div style="padding:.6rem .9rem .3rem;font-size:.68rem;font-weight:700;color:var(--gray-400);text-transform:uppercase;letter-spacing:.8px;">
      <i class="bi bi-fire me-1" style="color:var(--accent-600);"></i>Trending
    </div>
    ${popularSearches.map(term => `
      <div class="nav-search-item" onclick="navigateToSearch('${term.replace(/'/g, "\\'")}')">
        <i class="bi bi-arrow-up-right" style="color:var(--gray-300);font-size:.8rem;"></i>
        <span>${term}</span>
      </div>
    `).join('')}
    <div style="padding:.5rem .9rem;border-top:1px solid var(--gray-100);margin-top:.25rem;">
      <button onclick="navigateToSearch('')"
        style="background:none;border:none;color:var(--primary-700);font-size:var(--text-xs);font-weight:600;cursor:pointer;padding:0;">
        Browse all listings <i class="bi bi-arrow-right ms-1"></i>
      </button>
    </div>
  `;

  injectNavSearchItemStyles();
};

const renderSuggestionsDropdown = (dropdown, suggestions, query) => {
  if (suggestions.length === 0) {
    dropdown.innerHTML = `
      <div style="padding:1.25rem;text-align:center;color:var(--gray-400);font-size:var(--text-sm);">
        <i class="bi bi-search me-1"></i>No results for "<strong>${query}</strong>"
      </div>
      <div style="padding:.5rem .9rem;border-top:1px solid var(--gray-100);">
        <button onclick="navigateToSearch('${query.replace(/'/g, "\\'")}')"
          style="background:none;border:none;color:var(--primary-700);font-size:var(--text-xs);font-weight:600;cursor:pointer;padding:0;">
          Search for "${query}" <i class="bi bi-arrow-right ms-1"></i>
        </button>
      </div>
    `;
    return;
  }

  const typeLabel = { sell:'Sale', rent:'Rent', exchange:'Exchange', donate:'Free' };

  dropdown.innerHTML = `
    <div style="padding:.6rem .9rem .3rem;font-size:.68rem;font-weight:700;color:var(--gray-400);text-transform:uppercase;letter-spacing:.8px;">
      Suggestions
    </div>
    ${suggestions.map(s => {
      const imgSrc = s.primary_image || '/assets/images/placeholder.svg';
      const price  = s.listing_type === 'donate' ? 'Free'
                   : s.listing_type === 'exchange' ? 'Exchange'
                   : `₹${Number(s.price).toLocaleString('en-IN')}`;
      return `
        <div class="nav-search-item" onclick="window.location='/pages/product-detail.html?id=${s.id}'">
          <img src="${imgSrc}" alt=""
               style="width:36px;height:30px;border-radius:var(--radius-sm);object-fit:cover;flex-shrink:0;"
               onerror="this.src='/assets/images/placeholder.svg'"/>
          <div style="flex:1;min-width:0;">
            <div style="font-size:var(--text-sm);font-weight:600;color:var(--gray-800);
                        white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${highlightMatch(s.title, query)}
            </div>
            <div style="font-size:var(--text-xs);color:var(--gray-400);">
              ${typeLabel[s.listing_type]} • ${price}
            </div>
          </div>
        </div>
      `;
    }).join('')}
    <div style="padding:.5rem .9rem;border-top:1px solid var(--gray-100);margin-top:.25rem;">
      <button onclick="navigateToSearch('${query.replace(/'/g, "\\'")}')"
        style="background:none;border:none;color:var(--primary-700);font-size:var(--text-xs);font-weight:600;cursor:pointer;padding:0;">
        See all results for "${query}" <i class="bi bi-arrow-right ms-1"></i>
      </button>
    </div>
  `;

  injectNavSearchItemStyles();
};

const injectNavSearchItemStyles = () => {
  if (document.getElementById('navSearchItemStyle')) return;
  const style = document.createElement('style');
  style.id = 'navSearchItemStyle';
  style.textContent = `
    .nav-search-item {
      display:flex; align-items:center; gap:.65rem;
      padding:.55rem .9rem;
      cursor:pointer;
      transition:background var(--t-fast);
      font-size:var(--text-sm);
      color:var(--gray-700);
    }
    .nav-search-item:hover { background:var(--gray-50); }
  `;
  document.head.appendChild(style);
};

const highlightMatch = (text, query) => {
  if (!query) return text;
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return text.replace(regex, '<strong style="color:var(--primary-900);">$1</strong>');
};

const closeNavDropdown = () => {
  const dropdown = $('navSearchDropdown');
  if (dropdown) dropdown.style.display = 'none';
  autocompleteOpen = false;
};

const loadPopularSearches = async () => {
  if (popularSearches.length > 0) return;
  try {
    const data     = await API.get('/search/popular');
    popularSearches = data?.data?.popular || [];
  } catch { popularSearches = []; }
};

window.navigateToSearch = (query) => {
  closeNavDropdown();
  const url = query
    ? `/pages/search.html?q=${encodeURIComponent(query)}`
    : '/pages/products.html';
  window.location.href = url;
};

/* ═══════════════════════════════════════════════════════════
   SEARCH RESULTS PAGE — search.html
═══════════════════════════════════════════════════════════ */

const initSearchPage = async () => {
  // Restore state from URL
  currentPage = parseInt(readParam('page', '1')) || 1;

  // Update the page subtitle with the search query
  const query    = readParam('q');
  const queryEl  = $('searchQuery');
  if (queryEl) {
    queryEl.textContent = query
      ? `Results for "${query}"`
      : 'Browse all listings';
  }

  // Sync the navbar search input with the current query
  const navInput = $('navSearchInput');
  if (navInput && query) navInput.value = query;

  // Load categories for filter sidebar
  await loadSearchCategories();

  // Pre-check filter controls from URL
  restoreFiltersFromURL();

  // Run initial search
  await runSearch();

  // ── Event listeners ──

  // Sort
  $('sortSelect')?.addEventListener('change', () => {
    currentPage = 1;
    updateURLAndSearch();
  });

  // Apply filters button
  $('applyFilters')?.addEventListener('click', () => {
    currentPage = 1;
    updateURLAndSearch();
  });

  // Clear filters
  $('clearFilters')?.addEventListener('click', clearSearchFilters);

  // Filter checkboxes — auto-apply on change
  document.querySelectorAll('.search-filter-check input').forEach(cb => {
    cb.addEventListener('change', () => {
      currentPage = 1;
      updateURLAndSearch();
    });
  });

  // Price inputs — apply on Enter or blur
  ['priceMin','priceMax'].forEach(id => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { currentPage = 1; updateURLAndSearch(); }
    });
    el.addEventListener('blur', () => { currentPage = 1; updateURLAndSearch(); });
  });

  // Browser back / forward
  window.addEventListener('popstate', () => {
    currentPage = parseInt(readParam('page','1')) || 1;
    restoreFiltersFromURL();
    runSearch();
  });
};

/* ── Load categories with counts for sidebar ─────────────── */
const loadSearchCategories = async () => {
  try {
    const data   = await API.get('/search/categories');
    categories   = data?.data?.categories || [];
    renderSearchCategoryFilters();
  } catch { categories = []; }
};

const renderSearchCategoryFilters = () => {
  const container = $('categoryFilters');
  if (!container) return;

  container.innerHTML = categories.map(c => `
    <div class="filter-check search-filter-check">
      <div class="form-check d-flex justify-content-between align-items-center">
        <div>
          <input class="form-check-input" type="checkbox"
                 name="category" value="${c.id}" id="sc_${c.id}"/>
          <label class="form-check-label" for="sc_${c.id}">${c.name}</label>
        </div>
        <span style="font-size:.68rem;color:var(--gray-400);font-weight:600;">
          ${c.product_count}
        </span>
      </div>
    </div>
  `).join('');

  // Re-attach change listeners
  container.querySelectorAll('input').forEach(cb => {
    cb.addEventListener('change', () => {
      currentPage = 1;
      updateURLAndSearch();
    });
  });
};

/* ── Restore filter UI from URL params ───────────────────── */
const restoreFiltersFromURL = () => {
  const typesFromURL      = readParams('types');
  const categoriesFromURL = readParams('categories');
  const conditionsFromURL = readParams('conditions');
  const sortFromURL       = readParam('sort', 'relevance');
  const minPrice          = readParam('min_price');
  const maxPrice          = readParam('max_price');

  // Listing type checkboxes
  document.querySelectorAll('input[name="listing_type_filter"]').forEach(cb => {
    cb.checked = typesFromURL.includes(cb.value);
  });

  // Category checkboxes
  document.querySelectorAll('input[name="category"]').forEach(cb => {
    cb.checked = categoriesFromURL.includes(cb.value);
  });

  // Condition checkboxes
  document.querySelectorAll('input[name="condition_filter"]').forEach(cb => {
    cb.checked = conditionsFromURL.includes(cb.value);
  });

  // Sort
  const sortEl = $('sortSelect');
  if (sortEl) sortEl.value = sortFromURL;

  // Price
  const minEl = $('priceMin'); if (minEl) minEl.value = minPrice;
  const maxEl = $('priceMax'); if (maxEl) maxEl.value = maxPrice;
};

/* ── Collect current filter state ────────────────────────── */
const collectFilters = () => {
  const types = Array.from(
    document.querySelectorAll('input[name="listing_type_filter"]:checked')
  ).map(cb => cb.value);

  const cats = Array.from(
    document.querySelectorAll('input[name="category"]:checked')
  ).map(cb => cb.value);

  const conds = Array.from(
    document.querySelectorAll('input[name="condition_filter"]:checked')
  ).map(cb => cb.value);

  return {
    q:          readParam('q'),
    types:      types.join(',')    || undefined,
    categories: cats.join(',')     || undefined,
    conditions: conds.join(',')    || undefined,
    min_price:  $('priceMin')?.value || undefined,
    max_price:  $('priceMax')?.value || undefined,
    sort:       $('sortSelect')?.value || 'relevance',
    page:       currentPage,
    limit:      12,
  };
};

/* ── Update URL and re-run search ────────────────────────── */
const updateURLAndSearch = () => {
  const filters = collectFilters();

  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== '' && val !== null) {
      params.set(key, val);
    }
  });

  window.history.pushState({}, '', `${window.location.pathname}?${params.toString()}`);

  // Update page subtitle
  const queryEl = $('searchQuery');
  if (queryEl) {
    queryEl.textContent = filters.q
      ? `Results for "${filters.q}"`
      : 'All listings';
  }

  runSearch(filters);
};

/* ── Run the search API call ─────────────────────────────── */
const runSearch = async (filters) => {
  const grid = $('searchGrid');
  if (!grid) return;

  if (!filters) filters = collectFilters();

  // Show skeletons
  window.renderSkeletonGrid(grid, 8);
  const countEl = $('resultsCount');
  if (countEl) countEl.textContent = '...';

  // Build query string from filters
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== '' && val !== null) {
      params.set(key, val);
    }
  });

  try {
    const data       = await API.get(`/search?${params.toString()}`);
    const results    = data?.data?.results    || [];
    const pagination = data?.data?.pagination || {};
    const query      = data?.data?.query      || '';

    totalPages = pagination.totalPages || 1;

    // Update count
    if (countEl) {
      countEl.innerHTML = pagination.totalCount !== undefined
        ? `<strong>${pagination.totalCount}</strong> result${pagination.totalCount !== 1 ? 's' : ''}${query ? ` for "<em>${query}</em>"` : ''}`
        : '0 results';
    }

    // Active filter chips
    renderActiveFilterChips(data?.data?.filters || {}, query);

    if (results.length === 0) {
      grid.innerHTML = renderNoResults(query);
      $('pagination') && ($('pagination').innerHTML = '');
      return;
    }

    grid.innerHTML = results
      .map(p => `<div class="col">${window.productCardHTML(p)}</div>`)
      .join('');

    renderSearchPagination(pagination);

  } catch (err) {
    grid.innerHTML = `
      <div class="col-12 text-center py-5">
        <i class="bi bi-exclamation-circle" style="font-size:2rem;color:var(--gray-300);display:block;margin-bottom:.75rem;"></i>
        <p style="color:var(--gray-400);font-size:var(--text-sm);">Search failed. ${err.message || 'Please try again.'}</p>
        <button class="btn btn-sm btn-outline-primary mt-2" onclick="runSearch()">
          <i class="bi bi-arrow-clockwise me-1"></i>Retry
        </button>
      </div>
    `;
  }
};

/* ── Active filter chips ─────────────────────────────────── */
const renderActiveFilterChips = (filters, query) => {
  const container = $('activeFilterChips');
  if (!container) return;

  const chips = [];

  if (filters.listing_types?.length) {
    const typeLabel = { sell:'For Sale', rent:'For Rent', exchange:'Exchange', donate:'Free' };
    filters.listing_types.forEach(t => {
      chips.push({ label: typeLabel[t] || t, key: 'types', val: t });
    });
  }

  if (filters.conditions?.length) {
    const condLabel = { new:'New', like_new:'Like New', good:'Good', fair:'Fair', poor:'Poor' };
    filters.conditions.forEach(c => {
      chips.push({ label: condLabel[c] || c, key: 'conditions', val: c });
    });
  }

  if (filters.min_price !== undefined) {
    chips.push({ label: `Min ₹${filters.min_price}`, key: 'min_price' });
  }

  if (filters.max_price !== undefined) {
    chips.push({ label: `Max ₹${filters.max_price}`, key: 'max_price' });
  }

  if (chips.length === 0) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;gap:.4rem;margin-bottom:1rem;align-items:center;">
      <span style="font-size:var(--text-xs);color:var(--gray-500);font-weight:600;">Active Filters:</span>
      ${chips.map(chip => `
        <span style="
          display:inline-flex;align-items:center;gap:.3rem;
          background:var(--primary-900);color:var(--accent-400);
          border-radius:var(--radius-full);
          padding:.25rem .65rem;
          font-size:var(--text-xs);font-weight:600;
        ">
          ${chip.label}
          <button onclick="removeFilterChip('${chip.key}','${chip.val || ''}')"
                  style="background:none;border:none;color:var(--accent-400);cursor:pointer;padding:0;font-size:.7rem;line-height:1;">
            <i class="bi bi-x-lg"></i>
          </button>
        </span>
      `).join('')}
      <button onclick="clearSearchFilters()"
              style="background:none;border:none;color:var(--gray-400);font-size:var(--text-xs);cursor:pointer;text-decoration:underline;">
        Clear all
      </button>
    </div>
  `;
};

window.removeFilterChip = (key, val) => {
  if (key === 'min_price') {
    const el = $('priceMin'); if (el) el.value = '';
  } else if (key === 'max_price') {
    const el = $('priceMax'); if (el) el.value = '';
  } else if (key === 'types') {
    const cb = document.querySelector(`input[name="listing_type_filter"][value="${val}"]`);
    if (cb) cb.checked = false;
  } else if (key === 'conditions') {
    const cb = document.querySelector(`input[name="condition_filter"][value="${val}"]`);
    if (cb) cb.checked = false;
  }

  currentPage = 1;
  updateURLAndSearch();
};

/* ── No results state ────────────────────────────────────── */
const renderNoResults = (query) => `
  <div class="col-12">
    <div class="empty-state">
      <i class="bi bi-search empty-state-icon"></i>
      <h5>No results found${query ? ` for "${query}"` : ''}</h5>
      <p>Try different keywords, remove some filters, or browse all available listings.</p>
      <div class="d-flex gap-2 justify-content-center flex-wrap">
        <button class="btn btn-outline-primary btn-sm" onclick="clearSearchFilters()">
          <i class="bi bi-x-circle me-1"></i>Clear Filters
        </button>
        <a href="/pages/products.html" class="btn btn-accent btn-sm">
          <i class="bi bi-grid me-1"></i>Browse All
        </a>
      </div>
    </div>
  </div>
`;

/* ── Clear all filters ───────────────────────────────────── */
window.clearSearchFilters = () => {
  document.querySelectorAll(
    'input[name="listing_type_filter"], input[name="category"], input[name="condition_filter"]'
  ).forEach(cb => cb.checked = false);

  const minEl  = $('priceMin');  if (minEl)  minEl.value  = '';
  const maxEl  = $('priceMax');  if (maxEl)  maxEl.value  = '';
  const sortEl = $('sortSelect');if (sortEl) sortEl.value = 'relevance';

  currentPage = 1;

  // Preserve only q and page in URL
  const query = readParam('q');
  const url   = query
    ? `/pages/search.html?q=${encodeURIComponent(query)}`
    : '/pages/search.html';
  window.history.pushState({}, '', url);

  runSearch();
};

/* ── Pagination ──────────────────────────────────────────── */
const renderSearchPagination = (pagination) => {
  const container = $('pagination');
  if (!container) return;

  const { currentPage: cp, totalPages: tp } = pagination;
  if (!tp || tp <= 1) { container.innerHTML = ''; return; }

  let html = '';

  html += `<button class="page-btn" onclick="searchGoToPage(${cp - 1})" ${cp === 1 ? 'disabled' : ''}>
    <i class="bi bi-chevron-left"></i>
  </button>`;

  const range = [];
  for (let i = Math.max(1, cp - 2); i <= Math.min(tp, cp + 2); i++) range.push(i);

  if (range[0] > 1) {
    html += `<button class="page-btn" onclick="searchGoToPage(1)">1</button>`;
    if (range[0] > 2) html += `<button class="page-btn" disabled>…</button>`;
  }

  range.forEach(p => {
    html += `<button class="page-btn ${p === cp ? 'active' : ''}" onclick="searchGoToPage(${p})">${p}</button>`;
  });

  if (range[range.length - 1] < tp) {
    if (range[range.length - 1] < tp - 1) html += `<button class="page-btn" disabled>…</button>`;
    html += `<button class="page-btn" onclick="searchGoToPage(${tp})">${tp}</button>`;
  }

  html += `<button class="page-btn" onclick="searchGoToPage(${cp + 1})" ${cp === tp ? 'disabled' : ''}>
    <i class="bi bi-chevron-right"></i>
  </button>`;

  container.innerHTML = html;
};

window.searchGoToPage = (page) => {
  if (page < 1 || page > totalPages) return;
  currentPage = page;
  updateURLAndSearch();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

/* ── Inject active filter chips container into search page ── */
const injectFilterChipsContainer = () => {
  const toolbar = document.querySelector('.products-toolbar');
  if (!toolbar || $('activeFilterChips')) return;
  const div      = document.createElement('div');
  div.id         = 'activeFilterChips';
  toolbar.parentNode.insertBefore(div, toolbar);
};

/* ── Build search filter sidebar HTML on search.html ────── */
const buildSearchFilterSidebar = () => {
  const container = $('searchFilterSidebar');
  if (!container) return;

  container.innerHTML = `
    <div class="filter-sidebar">
      <div class="filter-header">
        <h6>Filters</h6>
        <button class="filter-clear" onclick="clearSearchFilters()">Clear all</button>
      </div>

      <!-- Listing Type -->
      <div class="filter-section">
        <span class="filter-section-label">Listing Type</span>
        ${[
          { value:'sell',     label:'For Sale'   },
          { value:'rent',     label:'For Rent'   },
          { value:'exchange', label:'Exchange'   },
          { value:'donate',   label:'Free/Donate'},
        ].map(t => `
          <div class="filter-check search-filter-check">
            <div class="form-check">
              <input class="form-check-input" type="checkbox"
                     name="listing_type_filter" value="${t.value}" id="sf_${t.value}"/>
              <label class="form-check-label" for="sf_${t.value}">${t.label}</label>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Category -->
      <div class="filter-section">
        <span class="filter-section-label">Category</span>
        <div id="categoryFilters"></div>
      </div>

      <!-- Condition -->
      <div class="filter-section">
        <span class="filter-section-label">Condition</span>
        ${[
          { value:'new',      label:'New'       },
          { value:'like_new', label:'Like New'  },
          { value:'good',     label:'Good'      },
          { value:'fair',     label:'Fair'      },
          { value:'poor',     label:'Poor'      },
        ].map(c => `
          <div class="filter-check search-filter-check">
            <div class="form-check">
              <input class="form-check-input" type="checkbox"
                     name="condition_filter" value="${c.value}" id="sf_cond_${c.value}"/>
              <label class="form-check-label" for="sf_cond_${c.value}">${c.label}</label>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Price Range -->
      <div class="filter-section">
        <span class="filter-section-label">Price Range</span>
        <div class="row g-2">
          <div class="col-6">
            <input type="number" class="form-control" id="priceMin"
                   placeholder="Min ₹" min="0"/>
          </div>
          <div class="col-6">
            <input type="number" class="form-control" id="priceMax"
                   placeholder="Max ₹" min="0"/>
          </div>
        </div>
      </div>

      <div class="filter-section">
        <button class="btn btn-primary w-100 btn-sm" id="applyFilters">
          <i class="bi bi-funnel me-1"></i>Apply Filters
        </button>
      </div>
    </div>
  `;
};

/* ── search.html layout HTML injection ───────────────────── */
const buildSearchPageLayout = () => {
  const main = document.querySelector('.container-xl.section-pad-sm');
  if (!main) return;

  main.innerHTML = `
    <!-- Search header bar -->
    <div style="
      background:#fff;
      border:1px solid var(--gray-200);
      border-radius:var(--radius-xl);
      padding:1.25rem 1.5rem;
      margin-bottom:1.5rem;
      box-shadow:var(--shadow-card);
      display:flex;
      gap:.75rem;
      align-items:center;
      flex-wrap:wrap;
    ">
      <div style="flex:1;min-width:240px;position:relative;">
        <i class="bi bi-search" style="position:absolute;left:.9rem;top:50%;transform:translateY(-50%);color:var(--gray-400);pointer-events:none;"></i>
        <input
          type="text"
          id="pageSearchInput"
          value="${readParam('q')}"
          placeholder="Search for items, textbooks, electronics..."
          class="form-control"
          style="padding-left:2.4rem;"
        />
      </div>
      <button class="btn btn-primary" id="pageSearchBtn">
        <i class="bi bi-search me-1"></i>Search
      </button>
    </div>

    <div class="products-layout">
      <!-- Filter sidebar -->
      <aside id="searchFilterSidebar"></aside>

      <!-- Results -->
      <div>
        <div class="products-toolbar">
          <div class="products-count">
            Found <span id="resultsCount">...</span>
          </div>
          <select class="form-select" id="sortSelect" style="width:auto;font-size:var(--text-sm);">
            <option value="relevance">Most Relevant</option>
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="popular">Most Popular</option>
          </select>
        </div>
        <div id="activeFilterChips"></div>
        <div class="row row-cols-2 row-cols-md-3 g-3" id="searchGrid"></div>
        <div class="products-pagination" id="pagination"></div>
      </div>
    </div>
  `;

  // Page-level search bar submit
  const pageSearchBtn   = $('pageSearchBtn');
  const pageSearchInput = $('pageSearchInput');

  pageSearchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitPageSearch();
  });

  pageSearchBtn?.addEventListener('click', submitPageSearch);
};

const submitPageSearch = () => {
  const input = $('pageSearchInput');
  const query = input?.value.trim() || '';

  // Update URL q param and reset page
  const params = new URLSearchParams(window.location.search);
  if (query) {
    params.set('q', query);
  } else {
    params.delete('q');
  }
  params.set('page', '1');
  window.history.pushState({}, '', `${window.location.pathname}?${params.toString()}`);

  // Update subtitle
  const queryEl = $('searchQuery');
  if (queryEl) queryEl.textContent = query ? `Results for "${query}"` : 'All listings';

  currentPage = 1;
  runSearch();
};

/* ═══════════════════════════════════════════════════════════
   AUTO-INIT
═══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  const isSearchPage = window.location.pathname.includes('search.html');

  if (isSearchPage) {
    buildSearchPageLayout();
    buildSearchFilterSidebar();
    initSearchPage();
  }

  // Navbar search is initialised by components.js after renderNavbar()
  // We hook into it here by extending components.js renderNavbar
  const originalRenderNavbar = window.renderNavbar;
  if (typeof originalRenderNavbar === 'function') {
    window.renderNavbar = () => {
      originalRenderNavbar();
      window.initNavbarSearch?.();
    };
  }
});