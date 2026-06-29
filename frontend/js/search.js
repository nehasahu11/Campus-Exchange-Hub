document.addEventListener('DOMContentLoaded', () => {
  initNavbarSearch();
  const path = window.location.pathname;
  if (path.includes('search.html')) initSearchPage();
});

window.initNavbarSearch = () => {
  const input = document.querySelector('#mainNavbar input[type="search"], #mainNavbar input[type="text"]');
  if (!input) return;
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const q = input.value.trim();
      if (q) window.location.href = `/pages/search.html?q=${encodeURIComponent(q)}`;
    }
  });
};

const initSearchPage = async () => {
  const params  = new URLSearchParams(window.location.search);
  const q       = params.get('q') || '';
  const queryEl = document.getElementById('searchQuery');
  const main    = document.getElementById('searchPageMain');

  if (queryEl && q) queryEl.textContent = `"${q}"`;
  if (!main) return;

  main.innerHTML = `<div class="text-center py-5"><div class="spinner-border" style="color:var(--accent-500);"></div></div>`;

  try {
    const qs = new URLSearchParams();
    if (q) qs.set('q', q);
    const res      = await API.get(`/search?${qs.toString()}`);
    const products = res?.data?.products || [];
    const total    = res?.data?.pagination?.totalCount || 0;

    if (products.length === 0) {
      main.innerHTML = `
        <div class="empty-state">
          <i class="bi bi-search empty-state-icon"></i>
          <h5>No results for "${q}"</h5>
          <p>Try different keywords or browse all listings.</p>
          <a href="/pages/products.html" class="btn btn-accent btn-sm">Browse All</a>
        </div>
      `;
      return;
    }

    main.innerHTML = `
      <div class="products-toolbar">
        <div class="products-count">
          Found <strong>${total}</strong> result${total !== 1 ? 's' : ''}
          ${q ? ` for "${q}"` : ''}
        </div>
      </div>
      <div class="row row-cols-2 row-cols-md-3 row-cols-lg-4 g-3">
        ${products.map(p => `<div class="col">${window.productCardHTML(p)}</div>`).join('')}
      </div>
    `;
  } catch (err) {
    main.innerHTML = `
      <div class="empty-state">
        <i class="bi bi-exclamation-circle empty-state-icon"></i>
        <h5>Search failed</h5>
        <p>${err.message}</p>
        <button class="btn btn-primary btn-sm" onclick="initSearchPage()">
          <i class="bi bi-arrow-clockwise me-1"></i>Try Again
        </button>
      </div>
    `;
  }
};