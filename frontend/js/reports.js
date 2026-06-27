/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Community Reporting Module
   Page: reports.html
   Features:
     - Report a product or user via URL params
     - Reason selector with descriptions
     - Optional detail textarea
     - My submitted reports history
     - Status badges per report
     - Success confirmation state
═══════════════════════════════════════════════════════════ */

/* ── Helpers ─────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);

const REASON_OPTIONS = [
  {
    value:       'spam',
    label:       'Spam or Repeated Posting',
    description: 'This listing or user is posting duplicate or unsolicited content.',
  },
  {
    value:       'misleading',
    label:       'Misleading or Incorrect Information',
    description: 'The title, description, images or price are inaccurate or deceptive.',
  },
  {
    value:       'prohibited',
    label:       'Prohibited or Illegal Item',
    description: 'This item violates campus or legal policies.',
  },
  {
    value:       'fraud',
    label:       'Suspected Fraud or Scam',
    description: 'This listing or user may be attempting to deceive or defraud others.',
  },
  {
    value:       'offensive',
    label:       'Offensive or Inappropriate Content',
    description: 'This content is offensive, hateful or otherwise inappropriate.',
  },
  {
    value:       'other',
    label:       'Other',
    description: 'Another reason not covered by the options above.',
  },
];

const STATUS_CONFIG = {
  pending:   { label: 'Under Review', class: 'badge-pending',   icon: 'bi-clock'        },
  reviewed:  { label: 'Reviewed',     class: 'badge-confirmed', icon: 'bi-eye'           },
  resolved:  { label: 'Resolved',     class: 'badge-completed', icon: 'bi-check-circle' },
  dismissed: { label: 'Dismissed',    class: 'badge-cancelled', icon: 'bi-x-circle'     },
};

const params = new URLSearchParams(window.location.search);

/* ── Init ────────────────────────────────────────────────── */
const init = () => {
  API.requireAuth();
  renderReportForm();
  loadMyReports();
};

/* ── Build and render report form ────────────────────────── */
const renderReportForm = async () => {
  const wrap = $('reportFormWrap');
  if (!wrap) return;

  // Read URL params: ?product=N or ?user=N
  const productId = params.get('product') ? parseInt(params.get('product')) : null;
  const userId    = params.get('user')    ? parseInt(params.get('user'))    : null;

  // Fetch context info for the subject being reported
  let contextHTML = '';
  let contextDesc = '';

  if (productId) {
    try {
      const data    = await API.get(`/products/${productId}`);
      const product = data?.data?.product;
      if (product) {
        contextDesc = `Listing: "${product.title}"`;
        contextHTML = `
          <div style="
            background:var(--gray-50);border:1px solid var(--gray-200);
            border-radius:var(--radius-md);padding:.85rem 1rem;
            margin-bottom:1.25rem;display:flex;gap:.75rem;align-items:center;
          ">
            <img src="${product.primary_image || '/assets/images/placeholder.svg'}"
                 alt="${product.title}"
                 style="width:52px;height:44px;border-radius:var(--radius-sm);
                        object-fit:cover;flex-shrink:0;"
                 onerror="this.src='/assets/images/placeholder.svg'"/>
            <div>
              <div style="font-size:var(--text-xs);color:var(--gray-400);margin-bottom:.1rem;">
                Reporting this listing
              </div>
              <div style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);">
                ${product.title}
              </div>
              <div style="font-size:var(--text-xs);color:var(--gray-500);">
                By ${product.seller_name} • ${product.category_name}
              </div>
            </div>
          </div>
        `;
      }
    } catch { /* Product may not be accessible */ }
  } else if (userId) {
    contextDesc = `User ID: ${userId}`;
    contextHTML = `
      <div style="
        background:var(--gray-50);border:1px solid var(--gray-200);
        border-radius:var(--radius-md);padding:.85rem 1rem;margin-bottom:1.25rem;
      ">
        <div style="font-size:var(--text-xs);color:var(--gray-400);">Reporting user ID: ${userId}</div>
      </div>
    `;
  }

  wrap.innerHTML = `
    <div id="reportFormAlert" style="display:none;margin-bottom:1rem;padding:.8rem 1rem;
         border-radius:var(--radius-md);font-size:var(--text-sm);"></div>

    ${contextHTML}

    <form id="reportForm" novalidate>
      <!-- Report type toggle if no URL param -->
      ${!productId && !userId ? `
        <div style="margin-bottom:1.25rem;">
          <label class="form-label">What are you reporting?</label>
          <div style="display:flex;gap:.5rem;">
            <label style="
              flex:1;display:flex;align-items:center;gap:.5rem;
              border:2px solid var(--gray-200);border-radius:var(--radius-md);
              padding:.65rem .9rem;cursor:pointer;transition:all var(--t-fast);
              font-size:var(--text-sm);font-weight:600;
            " id="typeProductLabel">
              <input type="radio" name="report_type" value="product" checked
                     onchange="toggleReportType('product')"/>
              <i class="bi bi-tag me-1"></i>A Listing
            </label>
            <label style="
              flex:1;display:flex;align-items:center;gap:.5rem;
              border:2px solid var(--gray-200);border-radius:var(--radius-md);
              padding:.65rem .9rem;cursor:pointer;transition:all var(--t-fast);
              font-size:var(--text-sm);font-weight:600;
            " id="typeUserLabel">
              <input type="radio" name="report_type" value="user"
                     onchange="toggleReportType('user')"/>
              <i class="bi bi-person me-1"></i>A User
            </label>
          </div>
        </div>

        <!-- ID input -->
        <div style="margin-bottom:1.25rem;" id="idInputWrap">
          <label class="form-label" id="idInputLabel">Listing ID</label>
          <input type="number" class="form-control" id="reportSubjectId"
                 placeholder="Enter the listing ID from the product page URL"/>
          <div style="font-size:var(--text-xs);color:var(--gray-400);margin-top:.2rem;">
            You can find the ID in the URL: /product-detail.html?id=<strong>12</strong>
          </div>
        </div>
      ` : ''}

      <!-- Reason selector -->
      <div style="margin-bottom:1.25rem;">
        <label class="form-label">Reason <span style="color:var(--color-error);">*</span></label>
        <div style="display:flex;flex-direction:column;gap:.4rem;" id="reasonOptions">
          ${REASON_OPTIONS.map(r => `
            <label style="
              display:flex;align-items:flex-start;gap:.75rem;
              border:1.5px solid var(--gray-200);border-radius:var(--radius-md);
              padding:.75rem 1rem;cursor:pointer;
              transition:all var(--t-fast);
            " class="reason-label" data-value="${r.value}">
              <input type="radio" name="reason" value="${r.value}"
                     style="margin-top:2px;flex-shrink:0;"
                     onchange="highlightReason('${r.value}')"/>
              <div>
                <div style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);">
                  ${r.label}
                </div>
                <div style="font-size:var(--text-xs);color:var(--gray-500);margin-top:.1rem;">
                  ${r.description}
                </div>
              </div>
            </label>
          `).join('')}
        </div>
      </div>

      <!-- Description -->
      <div style="margin-bottom:1.5rem;">
        <label class="form-label">
          Additional Details
          <span style="color:var(--gray-400);font-weight:400;">(optional)</span>
        </label>
        <textarea class="form-control" id="reportDescription" rows="3"
                  maxlength="1000"
                  placeholder="Provide any extra context that will help our review team…"></textarea>
        <div style="font-size:var(--text-xs);color:var(--gray-400);margin-top:.2rem;text-align:right;">
          <span id="descCharCount">0</span>/1000
        </div>
      </div>

      <!-- Submit -->
      <div style="
        background:#fef9c3;border:1px solid #fde68a;border-radius:var(--radius-md);
        padding:.75rem 1rem;margin-bottom:1.25rem;
      ">
        <p style="margin:0;font-size:var(--text-xs);color:#713f12;line-height:1.6;">
          <i class="bi bi-shield-check me-1"></i>
          Reports are anonymous to the person being reported and reviewed by our team within 24–48 hours.
          False or malicious reports may result in account suspension.
        </p>
      </div>

      <button type="submit" class="btn btn-primary w-100" id="submitReportBtn">
        <span id="submitReportBtnText">
          <i class="bi bi-flag me-1"></i>Submit Report
        </span>
        <span id="submitReportSpinner" class="spinner-border spinner-border-sm ms-1 d-none"></span>
      </button>
    </form>
  `;

  // Character counter
  $('reportDescription')?.addEventListener('input', () => {
    const count = $('descCharCount');
    if (count) count.textContent = $('reportDescription').value.length;
  });

  // Form submit
  $('reportForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    submitReport(productId, userId);
  });
};

/* ── Reason label highlight ──────────────────────────────── */
window.highlightReason = (value) => {
  document.querySelectorAll('.reason-label').forEach(label => {
    const isSelected = label.dataset.value === value;
    label.style.borderColor  = isSelected ? 'var(--primary-900)' : 'var(--gray-200)';
    label.style.background   = isSelected ? 'var(--gray-50)'     : '#fff';
  });
};

/* ── Toggle report type (product vs user) ────────────────── */
window.toggleReportType = (type) => {
  const label     = $('idInputLabel');
  const input     = $('reportSubjectId');
  const prodLabel = $('typeProductLabel');
  const userLabel = $('typeUserLabel');

  if (label) label.textContent = type === 'product' ? 'Listing ID' : 'User ID';
  if (input) {
    input.value       = '';
    input.placeholder = type === 'product'
      ? 'Enter the listing ID from the product page URL'
      : 'Enter the user ID';
  }

  // Highlight selected radio card
  if (prodLabel) {
    prodLabel.style.borderColor = type === 'product' ? 'var(--primary-900)' : 'var(--gray-200)';
    prodLabel.style.background  = type === 'product' ? 'var(--gray-50)' : '#fff';
  }
  if (userLabel) {
    userLabel.style.borderColor = type === 'user' ? 'var(--primary-900)' : 'var(--gray-200)';
    userLabel.style.background  = type === 'user' ? 'var(--gray-50)' : '#fff';
  }
};

/* ── Submit report ───────────────────────────────────────── */
const submitReport = async (prefilledProductId, prefilledUserId) => {
  const reason      = document.querySelector('input[name="reason"]:checked')?.value;
  const description = $('reportDescription')?.value.trim() || null;

  const alertEl   = $('reportFormAlert');
  const showAlert = (type, msg) => {
    if (!alertEl) return;
    alertEl.style.display    = 'block';
    alertEl.style.background = type === 'error' ? 'var(--color-error-light)' : 'var(--color-success-light)';
    alertEl.style.color      = type === 'error' ? '#7f1d1d' : '#14532d';
    alertEl.style.borderLeft = `4px solid ${type === 'error' ? 'var(--color-error)' : 'var(--color-success)'}`;
    alertEl.textContent      = msg;
  };

  if (!reason) {
    return showAlert('error', 'Please select a reason for your report.');
  }

  // Determine subject
  let reportedProductId = prefilledProductId;
  let reportedUserId    = prefilledUserId;

  if (!reportedProductId && !reportedUserId) {
    const type    = document.querySelector('input[name="report_type"]:checked')?.value;
    const inputId = parseInt($('reportSubjectId')?.value);

    if (!inputId || isNaN(inputId)) {
      return showAlert('error', `Please enter a valid ${type === 'product' ? 'listing' : 'user'} ID.`);
    }

    if (type === 'product') reportedProductId = inputId;
    else                     reportedUserId    = inputId;
  }

  const btn = $('submitReportBtn');
  const txt = $('submitReportBtnText');
  const spn = $('submitReportSpinner');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.textContent = 'Submitting…';

  try {
    await API.post('/reports', {
      reported_product_id: reportedProductId || undefined,
      reported_user_id:    reportedUserId    || undefined,
      reason,
      description,
    });

    // Show success state
    const wrap = $('reportFormWrap');
    if (wrap) {
      wrap.innerHTML = `
        <div style="text-align:center;padding:2.5rem 1rem;">
          <div style="
            width:72px;height:72px;border-radius:50%;
            background:var(--color-success-light);
            display:flex;align-items:center;justify-content:center;
            margin:0 auto 1.25rem;
          ">
            <i class="bi bi-shield-check-fill"
               style="font-size:2rem;color:var(--color-success);"></i>
          </div>
          <h5 style="font-weight:800;margin-bottom:.6rem;">Report Submitted</h5>
          <p style="font-size:var(--text-sm);color:var(--gray-500);max-width:320px;margin:0 auto 1.5rem;line-height:1.7;">
            Thank you for helping keep Campus Exchange Hub safe.
            Our team will review your report within 24–48 hours.
          </p>
          <div style="display:flex;gap:.6rem;justify-content:center;flex-wrap:wrap;">
            <a href="/pages/products.html" class="btn btn-primary btn-sm">
              <i class="bi bi-grid me-1"></i>Browse Listings
            </a>
            <button class="btn btn-outline-secondary btn-sm" onclick="window.location.reload()">
              <i class="bi bi-flag me-1"></i>Submit Another Report
            </button>
          </div>
        </div>
      `;
    }

    // Refresh my reports section
    loadMyReports();

  } catch (err) {
    showAlert('error', err.message || 'Could not submit report. Please try again.');
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = '<i class="bi bi-flag me-1"></i>Submit Report';
  }
};

/* ── Load my submitted reports ───────────────────────────── */
const loadMyReports = async () => {
  if (!API.isLoggedIn()) return;

  // Inject "My Reports" section below the form card if not yet present
  let myReportsSection = $('myReportsSection');
  if (!myReportsSection) {
    const parent = document.querySelector('.container-xl.section-pad-sm .row .col-lg-6');
    if (!parent) return;
    myReportsSection = document.createElement('div');
    myReportsSection.id = 'myReportsSection';
    myReportsSection.style.marginTop = '1.5rem';
    parent.appendChild(myReportsSection);
  }

  myReportsSection.innerHTML = `
    <div style="
      background:#fff;border-radius:var(--radius-xl);
      border:1px solid var(--gray-200);box-shadow:var(--shadow-card);overflow:hidden;
    ">
      <div style="
        padding:1rem 1.5rem;border-bottom:1px solid var(--gray-100);
        display:flex;justify-content:space-between;align-items:center;
      ">
        <h6 style="margin:0;font-weight:700;">My Submitted Reports</h6>
      </div>
      <div id="myReportsList">
        <div class="text-center py-4">
          <div class="spinner-border spinner-border-sm" style="color:var(--accent-500);"></div>
        </div>
      </div>
    </div>
  `;

  try {
    const data    = await API.get('/reports/my');
    const reports = data?.data?.reports || [];
    const listEl  = $('myReportsList');
    if (!listEl) return;

    if (reports.length === 0) {
      listEl.innerHTML = `
        <div style="padding:1.5rem;text-align:center;color:var(--gray-400);font-size:var(--text-sm);">
          You haven't submitted any reports yet.
        </div>
      `;
      return;
    }

    listEl.innerHTML = reports.map(r => {
      const cfg     = STATUS_CONFIG[r.status] || STATUS_CONFIG.pending;
      const subject = r.reported_product_title
        ? `Listing: "${r.reported_product_title}"`
        : r.reported_user_name
        ? `User: ${r.reported_user_name}`
        : 'Unknown';

      const reasonLabel = REASON_OPTIONS.find(o => o.value === r.reason)?.label || r.reason;

      return `
        <div style="
          padding:.9rem 1.25rem;border-bottom:1px solid var(--gray-100);
          display:flex;align-items:flex-start;gap:.75rem;
        ">
          <div style="
            width:34px;height:34px;border-radius:var(--radius-sm);
            background:var(--gray-100);
            display:flex;align-items:center;justify-content:center;
            color:var(--gray-400);font-size:.9rem;flex-shrink:0;
          ">
            <i class="bi bi-flag-fill"></i>
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-weight:600;font-size:var(--text-sm);color:var(--gray-800);">
              ${subject}
            </div>
            <div style="font-size:var(--text-xs);color:var(--gray-500);margin-top:.15rem;">
              ${reasonLabel}
            </div>
            <div style="font-size:var(--text-xs);color:var(--gray-400);margin-top:.1rem;">
              ${window.timeAgo ? window.timeAgo(r.created_at) : new Date(r.created_at).toLocaleDateString()}
            </div>
          </div>
          <span class="badge ${cfg.class}">
            <i class="bi ${cfg.icon} me-1"></i>${cfg.label}
          </span>
        </div>
      `;
    }).join('');
  } catch { /* Silent */ }
};

/* ── Boot ────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', init);