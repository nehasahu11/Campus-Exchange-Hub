document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.includes('reports.html')) return;
  API.requireAuth();
  prefillFromParams();
  loadMyReports();
});

const prefillFromParams = () => {
  const params = new URLSearchParams(window.location.search);
  const productId = params.get('product');
  const userId    = params.get('user');
  if (productId) {
    const el = document.getElementById('reportedProductId');
    if (el) el.value = productId;
  }
  if (userId) {
    const el = document.getElementById('reportedUserId');
    if (el) el.value = userId;
  }
};

window.submitReport = async () => {
  const reason      = document.getElementById('reportReason')?.value;
  const description = document.getElementById('reportDescription')?.value.trim();
  const productId   = document.getElementById('reportedProductId')?.value;
  const userId      = document.getElementById('reportedUserId')?.value;
  const alertEl     = document.getElementById('reportAlert');

  const showErr = (msg) => { if (alertEl) { alertEl.className='auth-alert auth-alert-error show'; alertEl.textContent=msg; } };
  const showOk  = (msg) => { if (alertEl) { alertEl.className='auth-alert auth-alert-success show'; alertEl.textContent=msg; } };

  if (!reason)           return showErr('Please select a reason for your report.');
  if (!productId && !userId) return showErr('Please specify what you are reporting.');

  const btn = document.getElementById('submitReportBtn');
  const txt = document.getElementById('submitReportBtnText');
  const spn = document.getElementById('submitReportSpinner');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.textContent = 'Submitting…';

  try {
    await API.post('/reports', {
      reported_product_id: productId ? parseInt(productId) : null,
      reported_user_id:    userId    ? parseInt(userId)    : null,
      reason,
      description: description || null,
    });
    showOk('Report submitted. Thank you for keeping our community safe!');
    if (btn) btn.disabled = true;
    loadMyReports();
  } catch (err) {
    showErr(err.message || 'Could not submit report.');
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = '<i class="bi bi-flag me-1"></i>Submit Report';
  }
};

const loadMyReports = async () => {
  const container = document.getElementById('myReportsContainer');
  if (!container) return;

  try {
    const res     = await API.get('/reports/my');
    const reports = res?.data?.reports || [];

    if (reports.length === 0) { container.innerHTML = ''; return; }

    const statusClass = { pending:'badge-pending', reviewed:'badge-confirmed', resolved:'badge-completed', dismissed:'badge-cancelled' };

    container.innerHTML = `
      <h6 style="font-weight:700;margin-bottom:1rem;font-size:var(--text-sm);color:var(--gray-600);">My Submitted Reports</h6>
      ${reports.map(r => `
        <div style="background:#fff;border-radius:var(--radius-md);border:1px solid var(--gray-200);padding:.85rem 1rem;margin-bottom:.6rem;display:flex;align-items:center;justify-content:space-between;gap:.75rem;flex-wrap:wrap;">
          <div>
            <div style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);">${r.reported_product_title || r.reported_user_name || 'Unknown'}</div>
            <div style="font-size:var(--text-xs);color:var(--gray-500);margin-top:2px;">
              Reason: ${r.reason} · ${new Date(r.created_at).toLocaleDateString()}
            </div>
          </div>
          <span class="badge ${statusClass[r.status]||''}">${r.status}</span>
        </div>
      `).join('')}
    `;
  } catch {}
};