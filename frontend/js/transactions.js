document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.includes('transactions.html')) return;
  API.requireAuth();
  loadTransactions();
});

let txFilter = 'all';

const loadTransactions = async () => {
  const container = document.getElementById('transactionsContainer');
  const statsEl   = document.getElementById('transactionStats');
  if (!container) return;

  container.innerHTML = `<div class="text-center py-5"><div class="spinner-border" style="color:var(--accent-500);"></div></div>`;

  try {
    const [txRes, statsRes] = await Promise.all([
      API.get(`/transactions?type=${txFilter}&limit=20`),
      API.get('/transactions/stats'),
    ]);

    const transactions = txRes?.data?.transactions || [];
    const stats        = statsRes?.data?.stats     || {};
    const me           = API.getCurrentUser();

    if (statsEl) {
      statsEl.innerHTML = `
        <div class="row g-3 mb-4">
          <div class="col-6 col-md-3">
            <div style="background:#fff;border-radius:var(--radius-xl);padding:1.25rem;border:1px solid var(--gray-200);box-shadow:var(--shadow-card);text-align:center;">
              <div style="font-size:1.75rem;font-weight:900;font-family:var(--font-heading);color:var(--primary-900);">${stats.total_transactions || 0}</div>
              <div style="font-size:var(--text-xs);color:var(--gray-400);margin-top:3px;">Total Trades</div>
            </div>
          </div>
          <div class="col-6 col-md-3">
            <div style="background:#dcfce7;border-radius:var(--radius-xl);padding:1.25rem;border:1px solid #bbf7d0;text-align:center;">
              <div style="font-size:1.75rem;font-weight:900;font-family:var(--font-heading);color:#15803d;">₹${Number(stats.total_earned || 0).toLocaleString('en-IN')}</div>
              <div style="font-size:var(--text-xs);color:#166534;margin-top:3px;">Total Earned</div>
            </div>
          </div>
          <div class="col-6 col-md-3">
            <div style="background:#fee2e2;border-radius:var(--radius-xl);padding:1.25rem;border:1px solid #fecaca;text-align:center;">
              <div style="font-size:1.75rem;font-weight:900;font-family:var(--font-heading);color:#dc2626;">₹${Number(stats.total_spent || 0).toLocaleString('en-IN')}</div>
              <div style="font-size:var(--text-xs);color:#991b1b;margin-top:3px;">Total Spent</div>
            </div>
          </div>
          <div class="col-6 col-md-3">
            <div style="background:#ede9fe;border-radius:var(--radius-xl);padding:1.25rem;border:1px solid #ddd6fe;text-align:center;">
              <div style="font-size:1.75rem;font-weight:900;font-family:var(--font-heading);color:#7c3aed;">${(stats.sales||0)+(stats.rentals||0)+(stats.exchanges||0)+(stats.donations||0)}</div>
              <div style="font-size:var(--text-xs);color:#6d28d9;margin-top:3px;">All Types</div>
            </div>
          </div>
        </div>
        <div class="d-flex gap-2 mb-3 flex-wrap">
          ${[['all','All'],['sale','Sales'],['rent','Rentals'],['exchange','Exchanges'],['donation','Donations']].map(([val,label]) =>
            `<button class="btn btn-sm ${txFilter===val?'btn-primary':'btn-outline-secondary'}" onclick="switchTxFilter('${val}')">${label}</button>`
          ).join('')}
        </div>
      `;
    }

    const typeIcon  = { sale:'bi-tag-fill', rent:'bi-clock-fill', exchange:'bi-arrow-left-right', donation:'bi-gift-fill' };
    const typeCls   = { sale:'tx-sale', rent:'tx-rent', exchange:'tx-exchange', donation:'tx-donation' };

    if (transactions.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="bi bi-receipt empty-state-icon"></i>
          <h5>No transactions yet</h5>
          <p>Your completed trades will appear here.</p>
          <a href="/pages/products.html" class="btn btn-accent btn-sm"><i class="bi bi-grid me-1"></i>Browse Listings</a>
        </div>
      `;
      return;
    }

    container.innerHTML = transactions.map(t => {
      const isSeller = t.seller_id === me?.id;
      const amount   = t.transaction_type === 'donation' || t.transaction_type === 'exchange'
        ? `<span class="transaction-amount tx-free">Free</span>`
        : isSeller
        ? `<span class="transaction-amount tx-earned">+₹${Number(t.amount).toLocaleString('en-IN')}</span>`
        : `<span class="transaction-amount tx-spent">-₹${Number(t.amount).toLocaleString('en-IN')}</span>`;

      return `
        <div class="transaction-row ${typeCls[t.transaction_type]||''}">
          <div class="transaction-icon">
            <i class="bi ${typeIcon[t.transaction_type]||'bi-arrow-left-right'}"></i>
          </div>
          <img src="${t.product_image || '/assets/images/placeholder.svg'}" alt="${t.product_title}"
               style="width:46px;height:38px;border-radius:var(--radius-sm);object-fit:cover;flex-shrink:0;"
               onerror="this.src='/assets/images/placeholder.svg'"/>
          <div class="transaction-info">
            <div class="transaction-title">${t.product_title}</div>
            <div class="transaction-meta">
              ${isSeller ? `Sold to ${t.buyer_name}` : `Bought from ${t.seller_name}`}
              · ${window.timeAgo ? window.timeAgo(t.completed_at) : new Date(t.completed_at).toLocaleDateString()}
            </div>
          </div>
          ${amount}
        </div>
      `;
    }).join('');
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><i class="bi bi-exclamation-circle empty-state-icon"></i><h5>Error</h5><p>${err.message}</p><button class="btn btn-primary btn-sm" onclick="loadTransactions()">Retry</button></div>`;
  }
};

window.switchTxFilter = (filter) => { txFilter = filter; loadTransactions(); };