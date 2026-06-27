/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Ratings & Reviews Module
   Used on:
     - product-detail.html  (inline reviews section)
     - profile.html         (reviews tab — given + received)
   Features:
     - Interactive 5-star input with hover + keyboard support
     - Rating summary bar with percentage breakdown
     - Review cards with star display + time-ago
     - Edit own review (inline)
     - Delete own review with confirmation
     - Eligibility gate (must have completed reservation)
     - "Already reviewed" state
═══════════════════════════════════════════════════════════ */

/* ── Module State ────────────────────────────────────────── */
let selectedRating  = 0;
let hoveredRating   = 0;
let currentReviews  = [];
let currentSummary  = null;
let userReview      = null;
let canReview       = false;
let currentProductId = null;

/* ── Helpers ─────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);

/**
 * Render a row of filled / empty stars for display.
 * @param {number} rating   — 1–5, allows .5 increments
 * @param {number} size     — font-size in rem (default 0.95)
 */
window.renderStars = (rating, size = 0.95) => {
  const full  = Math.floor(rating);
  const half  = rating % 1 >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  const s     = `font-size:${size}rem;`;
  return [
    ...Array(full).fill(`<i class="bi bi-star-fill star-filled" style="${s}"></i>`),
    ...Array(half).fill(`<i class="bi bi-star-half star-half" style="${s}"></i>`),
    ...Array(empty).fill(`<i class="bi bi-star star-empty" style="${s}"></i>`),
  ].join('');
};

/* ─────────────────────────────────────────────────────────
   PRODUCT REVIEWS SECTION
   Called from product-detail.js after product is rendered
───────────────────────────────────────────────────────── */

/**
 * Load and render the full reviews section for a product.
 * @param {number} productId
 * @param {string} containerId  — id of the container element
 */
window.initProductReviews = async (productId, containerId = 'reviewsSection') => {
  currentProductId = productId;
  const container  = $(containerId);
  if (!container) return;

  try {
    const data   = await API.get(`/reviews/${productId}`);
    currentReviews = data?.data?.reviews   || [];
    currentSummary = data?.data?.summary   || null;
    userReview     = data?.data?.user_review || null;
    canReview      = data?.data?.can_review  || false;

    renderReviewsSection(container);
  } catch {
    const listEl = container.querySelector('#reviewsList');
    if (listEl) {
      listEl.innerHTML = `
        <p style="font-size:var(--text-sm);color:var(--gray-400);padding:.75rem 0;">
          Could not load reviews.
        </p>
      `;
    }
  }
};

/* ── Full reviews section HTML ───────────────────────────── */
const renderReviewsSection = (container) => {
  const user = API.getCurrentUser();

  container.innerHTML = `
    <!-- Section header -->
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h5 style="font-weight:700;margin:0;">
        Reviews
        ${currentSummary?.total_reviews
          ? `<span style="color:var(--gray-400);font-weight:500;font-size:var(--text-sm);">
               (${currentSummary.total_reviews})
             </span>`
          : ''
        }
      </h5>
    </div>

    <!-- Rating summary -->
    ${currentSummary?.total_reviews > 0
      ? renderRatingSummary(currentSummary)
      : ''
    }

    <!-- Review form -->
    ${renderReviewForm(user)}

    <!-- Reviews list -->
    <div id="reviewsList">
      ${currentReviews.length > 0
        ? currentReviews.map(r => renderReviewCard(r, user)).join('')
        : renderEmptyReviews()
      }
    </div>
  `;

  // Attach star input listeners
  initStarInput();
};

/* ── Rating summary bar ──────────────────────────────────── */
const renderRatingSummary = (summary) => {
  const total = summary.total_reviews || 0;
  if (total === 0) return '';

  const bars = [
    { label: '5 stars', count: summary.five_star  || 0 },
    { label: '4 stars', count: summary.four_star  || 0 },
    { label: '3 stars', count: summary.three_star || 0 },
    { label: '2 stars', count: summary.two_star   || 0 },
    { label: '1 star',  count: summary.one_star   || 0 },
  ];

  return `
    <div style="
      background:var(--gray-50); border-radius:var(--radius-lg);
      padding:1.25rem 1.5rem; border:1px solid var(--gray-200);
      margin-bottom:1.5rem;
      display:flex; gap:1.5rem; align-items:center; flex-wrap:wrap;
    ">
      <!-- Big average -->
      <div style="text-align:center; flex-shrink:0;">
        <div style="
          font-size:3rem; font-weight:900;
          font-family:var(--font-heading); color:var(--primary-900);
          line-height:1;
        ">${Number(summary.avg_rating).toFixed(1)}</div>
        <div class="star-rating" style="justify-content:center;margin:.35rem 0;">
          ${window.renderStars(summary.avg_rating, 1.05)}
        </div>
        <div style="font-size:var(--text-xs);color:var(--gray-400);">
          ${total} review${total !== 1 ? 's' : ''}
        </div>
      </div>

      <!-- Bar breakdown -->
      <div style="flex:1; min-width:200px;">
        ${bars.map(b => {
          const pct = total > 0 ? Math.round((b.count / total) * 100) : 0;
          return `
            <div style="display:flex;align-items:center;gap:.6rem;margin-bottom:.35rem;">
              <span style="
                font-size:var(--text-xs);color:var(--gray-500);
                white-space:nowrap;width:48px;text-align:right;
              ">${b.label}</span>
              <div style="
                flex:1; height:8px; background:var(--gray-200);
                border-radius:var(--radius-full); overflow:hidden;
              ">
                <div style="
                  height:100%;
                  width:${pct}%;
                  background:${pct > 60 ? 'var(--color-success)' : pct > 30 ? 'var(--accent-500)' : 'var(--color-error)'};
                  border-radius:var(--radius-full);
                  transition:width .4s ease;
                "></div>
              </div>
              <span style="font-size:var(--text-xs);color:var(--gray-400);width:28px;">${b.count}</span>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
};

/* ── Review form (submit / edit / already reviewed) ─────── */
const renderReviewForm = (user) => {
  if (!user) {
    return `
      <div style="
        background:var(--gray-50); border-radius:var(--radius-lg);
        padding:1.25rem; border:1px solid var(--gray-200);
        text-align:center; margin-bottom:1.5rem;
      ">
        <p style="font-size:var(--text-sm);color:var(--gray-500);margin-bottom:.75rem;">
          <a href="/pages/login.html" style="color:var(--primary-700);font-weight:600;">Log in</a>
          to leave a review.
        </p>
      </div>
    `;
  }

  if (userReview) {
    return renderMyExistingReview(userReview);
  }

  if (!canReview) {
    return `
      <div style="
        background:#ebf8ff; border-left:4px solid #63b3ed;
        border-radius:var(--radius-md); padding:.85rem 1rem;
        margin-bottom:1.5rem;
      ">
        <p style="margin:0;font-size:var(--text-xs);color:#2c5282;line-height:1.6;">
          <i class="bi bi-info-circle me-1"></i>
          You can review this item after completing a reservation pickup.
        </p>
      </div>
    `;
  }

  return `
    <div style="
      background:#fff; border-radius:var(--radius-lg);
      border:1px solid var(--gray-200); padding:1.25rem 1.5rem;
      margin-bottom:1.5rem; box-shadow:var(--shadow-card);
    " id="reviewFormCard">
      <h6 style="font-weight:700;margin-bottom:1rem;font-size:var(--text-sm);">
        <i class="bi bi-star me-2 text-accent"></i>Write a Review
      </h6>

      <div id="reviewFormAlert" style="display:none;margin-bottom:.85rem;padding:.65rem 1rem;
           border-radius:var(--radius-md);font-size:var(--text-sm);"></div>

      <!-- Star input -->
      <div style="margin-bottom:1rem;">
        <label style="font-size:var(--text-xs);font-weight:700;color:var(--gray-500);
                      text-transform:uppercase;letter-spacing:.6px;display:block;margin-bottom:.5rem;">
          Your Rating *
        </label>
        <div class="star-input" id="starInputWidget" role="radiogroup" aria-label="Rating">
          ${[1,2,3,4,5].map(n => `
            <button
              type="button"
              class="star-btn"
              data-value="${n}"
              role="radio"
              aria-label="${n} star${n > 1 ? 's' : ''}"
              aria-checked="false"
              tabindex="${n === 1 ? '0' : '-1'}"
            >
              <i class="bi bi-star"></i>
            </button>
          `).join('')}
        </div>
        <div id="ratingLabel" style="
          font-size:var(--text-xs);color:var(--gray-400);margin-top:.35rem;height:1rem;
        "></div>
      </div>

      <!-- Comment -->
      <div style="margin-bottom:1rem;">
        <label class="form-label" for="reviewCommentInput">
          Your Review
          <span style="color:var(--gray-400);font-weight:400;">(optional)</span>
        </label>
        <textarea
          class="form-control"
          id="reviewCommentInput"
          rows="3"
          maxlength="1000"
          placeholder="Share your experience — condition of the item, how the transaction went, seller communication…"
        ></textarea>
        <div style="font-size:var(--text-xs);color:var(--gray-400);margin-top:.2rem;text-align:right;">
          <span id="reviewCharCount">0</span>/1000
        </div>
      </div>

      <button class="btn btn-primary btn-sm" id="submitReviewBtn" onclick="submitReview()">
        <span id="submitReviewBtnText">
          <i class="bi bi-check-lg me-1"></i>Submit Review
        </span>
        <span id="submitReviewSpinner" class="spinner-border spinner-border-sm ms-1 d-none"></span>
      </button>
    </div>
  `;
};

/* ── Show user's existing review with edit / delete ──────── */
const renderMyExistingReview = (review) => `
  <div style="
    background:#fdfbf3; border-radius:var(--radius-lg);
    border:1px solid var(--accent-400); padding:1.25rem 1.5rem;
    margin-bottom:1.5rem;
  " id="myReviewCard">
    <div style="
      display:flex; justify-content:space-between;
      align-items:flex-start; margin-bottom:.75rem;
    ">
      <div>
        <div style="font-size:var(--text-xs);font-weight:700;color:var(--accent-600);
                    text-transform:uppercase;letter-spacing:.5px;margin-bottom:.35rem;">
          Your Review
        </div>
        <div class="star-rating">${window.renderStars(review.rating)}</div>
      </div>
      <div style="display:flex;gap:.4rem;">
        <button class="btn btn-outline-primary btn-sm"
                onclick="openEditReviewModal(${review.id}, ${review.rating}, \`${(review.comment || '').replace(/`/g,'\\`')}\`)">
          <i class="bi bi-pencil"></i>
        </button>
        <button class="btn btn-outline-danger btn-sm"
                onclick="deleteMyReview(${review.id})">
          <i class="bi bi-trash"></i>
        </button>
      </div>
    </div>
    ${review.comment
      ? `<p style="font-size:var(--text-sm);color:var(--gray-600);line-height:1.65;margin:0;">
           ${review.comment}
         </p>`
      : `<p style="font-size:var(--text-xs);color:var(--gray-400);margin:0;">
           No written comment.
         </p>`
    }
    <div style="font-size:var(--text-xs);color:var(--gray-400);margin-top:.65rem;">
      <i class="bi bi-clock me-1"></i>
      ${window.timeAgo ? window.timeAgo(review.created_at) : new Date(review.created_at).toLocaleDateString()}
    </div>
  </div>
`;

/* ── Single review card ──────────────────────────────────── */
const renderReviewCard = (r, currentUserObj = null) => {
  const isOwn = currentUserObj?.id === r.reviewer_id;

  const avatarHTML = r.reviewer_avatar
    ? `<img src="${r.reviewer_avatar}" alt="${r.reviewer_name}" class="review-avatar"
            onerror="this.style.display='none'"/>`
    : `<div class="review-avatar" style="
         display:flex;align-items:center;justify-content:center;
         background:var(--gray-200);font-weight:700;color:var(--gray-600);
         font-size:.9rem;
       ">${r.reviewer_name?.charAt(0) || '?'}</div>`;

  return `
    <div class="review-card mb-3" id="reviewCard_${r.id}">
      <div class="review-card-header">
        ${avatarHTML}
        <div style="flex:1;min-width:0;">
          <div class="review-author">${r.reviewer_name}</div>
          ${r.reviewer_college
            ? `<div style="font-size:.68rem;color:var(--gray-400);">${r.reviewer_college}</div>`
            : ''
          }
          <div style="display:flex;align-items:center;gap:.5rem;margin-top:.2rem;">
            <div class="star-rating">${window.renderStars(r.rating, 0.85)}</div>
            <span class="review-date">${window.timeAgo ? window.timeAgo(r.created_at) : new Date(r.created_at).toLocaleDateString()}</span>
          </div>
        </div>
        ${isOwn ? `
          <div style="display:flex;gap:.3rem;flex-shrink:0;">
            <button class="btn btn-outline-primary btn-sm" style="padding:.2rem .5rem;font-size:.72rem;"
                    onclick="openEditReviewModal(${r.id}, ${r.rating}, \`${(r.comment || '').replace(/`/g,'\\`')}\`)">
              <i class="bi bi-pencil"></i>
            </button>
            <button class="btn btn-outline-danger btn-sm" style="padding:.2rem .5rem;font-size:.72rem;"
                    onclick="deleteMyReview(${r.id})">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        ` : ''}
      </div>
      ${r.comment
        ? `<p class="review-comment">${r.comment}</p>`
        : ''
      }
    </div>
  `;
};

/* ── Empty reviews state ─────────────────────────────────── */
const renderEmptyReviews = () => `
  <div style="
    text-align:center; padding:2.5rem 1rem;
    color:var(--gray-400);
  ">
    <i class="bi bi-star" style="font-size:2.5rem;opacity:.3;display:block;margin-bottom:.75rem;"></i>
    <p style="font-size:var(--text-sm);">No reviews yet. Be the first to share your experience!</p>
  </div>
`;

/* ─────────────────────────────────────────────────────────
   STAR INPUT WIDGET
───────────────────────────────────────────────────────── */

const RATING_LABELS = {
  1: 'Poor — not as described',
  2: 'Fair — below expectations',
  3: 'Good — as expected',
  4: 'Very Good — exceeded expectations',
  5: 'Excellent — highly recommend!',
};

const initStarInput = () => {
  const widget = $('starInputWidget');
  if (!widget) return;

  selectedRating = 0;
  hoveredRating  = 0;

  const buttons = widget.querySelectorAll('.star-btn');

  const updateStars = (hovered, selected) => {
    const active = hovered || selected;
    buttons.forEach((btn, idx) => {
      const icon = btn.querySelector('i');
      const val  = idx + 1;
      if (val <= active) {
        icon.className = 'bi bi-star-fill';
        icon.style.color = 'var(--accent-500)';
      } else {
        icon.className = 'bi bi-star';
        icon.style.color = 'var(--gray-300)';
      }
      btn.setAttribute('aria-checked', val === selected ? 'true' : 'false');
    });

    const labelEl = $('ratingLabel');
    if (labelEl) {
      labelEl.textContent = active ? RATING_LABELS[active] : '';
      labelEl.style.color = active ? 'var(--gray-600)' : '';
    }
  };

  buttons.forEach((btn, idx) => {
    const val = idx + 1;

    btn.addEventListener('mouseenter', () => {
      hoveredRating = val;
      updateStars(hoveredRating, selectedRating);
      btn.style.transform = 'scale(1.18)';
    });

    btn.addEventListener('mouseleave', () => {
      hoveredRating = 0;
      btn.style.transform = '';
      updateStars(0, selectedRating);
    });

    btn.addEventListener('click', () => {
      selectedRating = val;
      updateStars(0, selectedRating);
    });

    // Keyboard support
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        const next = buttons[Math.min(idx + 1, 4)];
        next.focus();
        next.tabIndex = 0;
        btn.tabIndex = -1;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        const prev = buttons[Math.max(idx - 1, 0)];
        prev.focus();
        prev.tabIndex = 0;
        btn.tabIndex = -1;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectedRating = val;
        updateStars(0, selectedRating);
      }
    });
  });

  // Character counter
  const commentInput = $('reviewCommentInput');
  const charCount    = $('reviewCharCount');
  if (commentInput && charCount) {
    commentInput.addEventListener('input', () => {
      charCount.textContent = commentInput.value.length;
    });
  }
};

/* ─────────────────────────────────────────────────────────
   SUBMIT REVIEW
───────────────────────────────────────────────────────── */

window.submitReview = async () => {
  const comment = $('reviewCommentInput')?.value.trim() || null;

  const alertEl   = $('reviewFormAlert');
  const showAlert = (type, msg) => {
    if (!alertEl) return;
    alertEl.style.display    = 'block';
    alertEl.style.background = type === 'error'
      ? 'var(--color-error-light)' : 'var(--color-success-light)';
    alertEl.style.color = type === 'error' ? '#7f1d1d' : '#14532d';
    alertEl.style.borderLeft = `4px solid ${type === 'error' ? 'var(--color-error)' : 'var(--color-success)'}`;
    alertEl.textContent = msg;
  };

  if (!selectedRating) {
    return showAlert('error', 'Please select a star rating before submitting.');
  }

  const btn = $('submitReviewBtn');
  const txt = $('submitReviewBtnText');
  const spn = $('submitReviewSpinner');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.textContent = 'Submitting…';

  try {
    const data = await API.post('/reviews', {
      product_id: currentProductId,
      rating:     selectedRating,
      comment,
    });

    userReview     = data.data.review;
    currentSummary = data.data.summary;
    canReview      = false;

    // Update reviews list
    currentReviews.unshift(userReview);

    // Re-render section
    const container = $('reviewsSection');
    if (container) renderReviewsSection(container);

    showToast('success', 'Review posted!', 'Thank you for sharing your experience.');

  } catch (err) {
    showAlert('error', err.message || 'Could not submit review. Please try again.');
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = '<i class="bi bi-check-lg me-1"></i>Submit Review';
  }
};

/* ─────────────────────────────────────────────────────────
   EDIT REVIEW MODAL
───────────────────────────────────────────────────────── */

window.openEditReviewModal = (reviewId, currentRating, currentComment) => {
  const existing = document.getElementById('editReviewModal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id        = 'editReviewModal';
  modal.className = 'modal fade';
  modal.setAttribute('tabindex', '-1');
  modal.innerHTML = `
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">
            <i class="bi bi-pencil-square me-2"></i>Edit Your Review
          </h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body">
          <div id="editReviewAlert" style="display:none;margin-bottom:1rem;
               padding:.75rem 1rem;border-radius:var(--radius-md);font-size:var(--text-sm);"></div>

          <!-- Star input -->
          <div style="margin-bottom:1rem;">
            <label style="font-size:var(--text-xs);font-weight:700;color:var(--gray-500);
                          text-transform:uppercase;letter-spacing:.6px;display:block;margin-bottom:.5rem;">
              Rating *
            </label>
            <div class="star-input" id="editStarWidget">
              ${[1,2,3,4,5].map(n => `
                <button type="button" class="star-btn" data-value="${n}">
                  <i class="bi ${n <= currentRating ? 'bi-star-fill' : 'bi-star'}"
                     style="color:${n <= currentRating ? 'var(--accent-500)' : 'var(--gray-300)'}"></i>
                </button>
              `).join('')}
            </div>
          </div>

          <!-- Comment -->
          <div>
            <label class="form-label" for="editReviewComment">Review</label>
            <textarea class="form-control" id="editReviewComment"
                      rows="3" maxlength="1000"
                      placeholder="Update your review…">${currentComment || ''}</textarea>
            <div style="font-size:var(--text-xs);color:var(--gray-400);margin-top:.2rem;text-align:right;">
              <span id="editCharCount">${(currentComment || '').length}</span>/1000
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
          <button class="btn btn-primary" id="saveEditReviewBtn"
                  onclick="saveEditedReview(${reviewId})">
            <span id="saveEditBtnText"><i class="bi bi-check-lg me-1"></i>Save Changes</span>
            <span id="saveEditSpinner" class="spinner-border spinner-border-sm ms-1 d-none"></span>
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  const bsModal = new bootstrap.Modal(modal);
  bsModal.show();

  // Init edit star widget
  let editRating = currentRating;
  const editButtons = modal.querySelectorAll('#editStarWidget .star-btn');

  editButtons.forEach((btn, idx) => {
    const val = idx + 1;
    btn.addEventListener('mouseenter', () => {
      editButtons.forEach((b, i) => {
        const icon = b.querySelector('i');
        icon.className  = `bi ${i < val ? 'bi-star-fill' : 'bi-star'}`;
        icon.style.color = i < val ? 'var(--accent-500)' : 'var(--gray-300)';
      });
    });
    btn.addEventListener('mouseleave', () => {
      editButtons.forEach((b, i) => {
        const icon = b.querySelector('i');
        icon.className  = `bi ${i < editRating ? 'bi-star-fill' : 'bi-star'}`;
        icon.style.color = i < editRating ? 'var(--accent-500)' : 'var(--gray-300)';
      });
    });
    btn.addEventListener('click', () => {
      editRating = val;
      editButtons.forEach((b, i) => {
        const icon = b.querySelector('i');
        icon.className  = `bi ${i < editRating ? 'bi-star-fill' : 'bi-star'}`;
        icon.style.color = i < editRating ? 'var(--accent-500)' : 'var(--gray-300)';
      });
    });
  });

  // Char counter
  const editComment = modal.querySelector('#editReviewComment');
  const editCount   = modal.querySelector('#editCharCount');
  if (editComment && editCount) {
    editComment.addEventListener('input', () => {
      editCount.textContent = editComment.value.length;
    });
  }

  // Store editRating ref for save
  modal._editRating = () => editRating;
};

window.saveEditedReview = async (reviewId) => {
  const modal      = document.getElementById('editReviewModal');
  const editRating = modal?._editRating?.() || 0;
  const comment    = document.getElementById('editReviewComment')?.value.trim();

  const alertEl   = document.getElementById('editReviewAlert');
  const showAlert = (msg) => {
    if (!alertEl) return;
    alertEl.style.display    = 'block';
    alertEl.style.background = 'var(--color-error-light)';
    alertEl.style.color      = '#7f1d1d';
    alertEl.textContent      = msg;
  };

  if (!editRating) return showAlert('Please select a star rating.');

  const btn = document.getElementById('saveEditReviewBtn');
  const txt = document.getElementById('saveEditBtnText');
  const spn = document.getElementById('saveEditSpinner');
  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.textContent = 'Saving…';

  try {
    const data = await API.put(`/reviews/${reviewId}`, {
      rating:  editRating,
      comment: comment || null,
    });

    const updated = data.data.review;
    currentSummary = data.data.summary;

    // Update in local array
    const idx = currentReviews.findIndex(r => r.id === reviewId);
    if (idx >= 0) currentReviews[idx] = { ...currentReviews[idx], ...updated };
    userReview = { ...userReview, ...updated };

    bootstrap.Modal.getInstance(modal)?.hide();
    setTimeout(() => modal.remove(), 300);

    // Re-render
    const container = $('reviewsSection');
    if (container) renderReviewsSection(container);

    showToast('success', 'Updated!', 'Your review has been updated.');
  } catch (err) {
    showAlert(err.message || 'Could not save changes.');
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = '<i class="bi bi-check-lg me-1"></i>Save Changes';
  }
};

/* ─────────────────────────────────────────────────────────
   DELETE REVIEW
───────────────────────────────────────────────────────── */

window.deleteMyReview = async (reviewId) => {
  const confirmed = confirm('Delete your review? This cannot be undone.');
  if (!confirmed) return;

  try {
    const data = await API.del(`/reviews/${reviewId}`);
    currentSummary = data.data.summary;

    // Remove from local array
    currentReviews = currentReviews.filter(r => r.id !== reviewId);
    userReview     = null;
    canReview      = true;

    const container = $('reviewsSection');
    if (container) renderReviewsSection(container);

    showToast('info', 'Deleted', 'Your review has been removed.');
  } catch (err) {
    showToast('error', 'Error', err.message || 'Could not delete review.');
  }
};

/* ─────────────────────────────────────────────────────────
   SELLER REVIEWS — for public profile page
───────────────────────────────────────────────────────── */

/**
 * Load and render seller reviews on the public profile page.
 * @param {number} sellerId
 * @param {string} containerId
 */
window.initSellerReviews = async (sellerId, containerId = 'sellerReviewsContainer') => {
  const container = $(containerId);
  if (!container) return;

  container.innerHTML = `
    <div class="text-center py-3">
      <div class="spinner-border spinner-border-sm" style="color:var(--accent-500);"></div>
    </div>
  `;

  try {
    const data    = await API.get(`/reviews/seller/${sellerId}`);
    const reviews = data?.data?.reviews || [];
    const summary = data?.data?.summary  || null;

    if (reviews.length === 0) {
      container.innerHTML = `
        <div style="text-align:center;padding:1.5rem;color:var(--gray-400);">
          <i class="bi bi-star" style="font-size:2rem;opacity:.3;display:block;margin-bottom:.5rem;"></i>
          <p style="font-size:var(--text-sm);">No reviews yet.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      ${summary?.total_reviews > 0 ? renderRatingSummary(summary) : ''}
      <div>
        ${reviews.map(r => renderSellerReviewCard(r)).join('')}
      </div>
    `;
  } catch {
    container.innerHTML = `
      <p style="font-size:var(--text-sm);color:var(--gray-400);">Could not load reviews.</p>
    `;
  }
};

/* ── Review card for seller profile ─────────────────────── */
const renderSellerReviewCard = (r) => {
  const avatarHTML = r.reviewer_avatar
    ? `<img src="${r.reviewer_avatar}" alt="${r.reviewer_name}" class="review-avatar"
            onerror="this.style.display='none'"/>`
    : `<div class="review-avatar" style="
         display:flex;align-items:center;justify-content:center;
         background:var(--gray-200);font-weight:700;color:var(--gray-600);
       ">${r.reviewer_name?.charAt(0) || '?'}</div>`;

  return `
    <div class="review-card mb-3">
      <div class="review-card-header">
        ${avatarHTML}
        <div style="flex:1;min-width:0;">
          <div class="review-author">${r.reviewer_name}</div>
          <div style="display:flex;align-items:center;gap:.5rem;margin-top:.2rem;">
            <div class="star-rating">${window.renderStars(r.rating, 0.85)}</div>
            <span class="review-date">
              ${window.timeAgo ? window.timeAgo(r.created_at) : new Date(r.created_at).toLocaleDateString()}
            </span>
          </div>
          ${r.product_title
            ? `<div style="font-size:.68rem;color:var(--gray-400);margin-top:.15rem;">
                 <i class="bi bi-tag me-1"></i>${r.product_title}
               </div>`
            : ''
          }
        </div>
      </div>
      ${r.comment
        ? `<p class="review-comment">${r.comment}</p>`
        : ''
      }
    </div>
  `;
};

/* ─────────────────────────────────────────────────────────
   MY REVIEWS — for profile.html "Reviews Given" tab
───────────────────────────────────────────────────────── */

/**
 * Load and render reviews written by the current user.
 * @param {string} containerId
 */
window.initMyReviews = async (containerId = 'myReviewsContainer') => {
  const container = $(containerId);
  if (!container) return;

  container.innerHTML = `
    <div class="text-center py-3">
      <div class="spinner-border spinner-border-sm" style="color:var(--accent-500);"></div>
    </div>
  `;

  try {
    const data    = await API.get('/reviews/my');
    const reviews = data?.data?.reviews || [];

    if (reviews.length === 0) {
      container.innerHTML = `
        <div style="text-align:center;padding:1.5rem;color:var(--gray-400);">
          <i class="bi bi-star" style="font-size:2rem;opacity:.3;display:block;margin-bottom:.5rem;"></i>
          <p style="font-size:var(--text-sm);">You haven't written any reviews yet.</p>
          <a href="/pages/products.html" class="btn btn-accent btn-sm mt-1">
            <i class="bi bi-grid me-1"></i>Browse Listings
          </a>
        </div>
      `;
      return;
    }

    container.innerHTML = reviews.map(r => `
      <div class="review-card mb-3">
        <div class="review-card-header">
          <a href="/pages/product-detail.html?id=${r.product_id}"
             style="text-decoration:none;flex:1;min-width:0;">
            <div style="font-weight:600;font-size:var(--text-sm);color:var(--primary-900);
                        white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${r.product_title}
            </div>
            <div style="display:flex;align-items:center;gap:.5rem;margin-top:.2rem;">
              <div class="star-rating">${window.renderStars(r.rating, 0.85)}</div>
              <span class="review-date">
                ${window.timeAgo ? window.timeAgo(r.created_at) : new Date(r.created_at).toLocaleDateString()}
              </span>
            </div>
            ${r.seller_name
              ? `<div style="font-size:.68rem;color:var(--gray-400);margin-top:.15rem;">
                   Seller: ${r.seller_name}
                 </div>`
              : ''
            }
          </a>
        </div>
        ${r.comment
          ? `<p class="review-comment">${r.comment}</p>`
          : ''
        }
      </div>
    `).join('');
  } catch {
    container.innerHTML = `
      <p style="font-size:var(--text-sm);color:var(--gray-400);">Could not load your reviews.</p>
    `;
  }
};