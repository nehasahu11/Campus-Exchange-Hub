window.initProductReviews = async (productId, containerId) => {
  const section = document.getElementById(containerId);
  if (!section) return;

  section.innerHTML = `<div class="text-center py-3"><div class="spinner-border spinner-border-sm" style="color:var(--accent-500);"></div></div>`;

  try {
    const res      = await API.get(`/reviews/${productId}`);
    const reviews  = res?.data?.reviews   || [];
    const summary  = res?.data?.summary   || {};
    const canReview = res?.data?.can_review || false;
    const myReview = res?.data?.user_review || null;

    section.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem;flex-wrap:wrap;gap:.5rem;">
        <h5 style="font-weight:700;margin:0;">Reviews (${summary.total_reviews || 0})</h5>
        ${summary.avg_rating ? `
          <div style="display:flex;align-items:center;gap:.5rem;">
            <div class="star-rating">${window.renderStars ? window.renderStars(summary.avg_rating) : ''}</div>
            <span style="font-weight:700;color:var(--primary-900);">${Number(summary.avg_rating).toFixed(1)}</span>
            <span style="font-size:var(--text-xs);color:var(--gray-400);">(${summary.total_reviews} review${summary.total_reviews !== 1 ? 's' : ''})</span>
          </div>
        ` : ''}
      </div>

      ${canReview && !myReview ? `
        <div style="background:var(--gray-50);border-radius:var(--radius-lg);padding:1.25rem;border:1px solid var(--gray-200);margin-bottom:1.25rem;">
          <div style="font-weight:600;font-size:var(--text-sm);margin-bottom:.75rem;color:var(--primary-900);">Leave a Review</div>
          <div id="reviewFormAlert" style="display:none;padding:.65rem .85rem;border-radius:var(--radius-sm);font-size:var(--text-sm);margin-bottom:.75rem;"></div>
          <div style="margin-bottom:.75rem;">
            <div class="star-input" id="ratingInput">
              ${[1,2,3,4,5].map(n => `
                <button type="button" class="star-btn" data-val="${n}"
                        onmouseenter="hoverStar(${n})" onmouseleave="resetStarHover()"
                        onclick="selectStar(${n})">
                  <i class="bi bi-star"></i>
                </button>
              `).join('')}
            </div>
            <div id="ratingText" style="font-size:var(--text-xs);color:var(--gray-400);margin-top:.3rem;">Click a star to rate</div>
          </div>
          <textarea class="form-control" id="reviewComment" rows="3"
                    placeholder="Share your experience with this item and seller..."
                    maxlength="1000"></textarea>
          <button class="btn btn-primary btn-sm mt-2" onclick="submitReview(${productId})">
            <span id="submitReviewText"><i class="bi bi-send me-1"></i>Submit Review</span>
            <span id="submitReviewSpinner" class="spinner-border spinner-border-sm ms-1 d-none"></span>
          </button>
        </div>
      ` : ''}

      ${myReview ? `
        <div style="background:var(--color-success-light);border:1px solid var(--color-success);border-radius:var(--radius-lg);padding:1rem;margin-bottom:1.25rem;">
          <div style="font-size:var(--text-xs);color:var(--color-success-dark);font-weight:600;margin-bottom:.25rem;">Your Review</div>
          <div class="star-rating" style="margin-bottom:.25rem;">${window.renderStars ? window.renderStars(myReview.rating) : ''}</div>
          ${myReview.comment ? `<div style="font-size:var(--text-sm);color:var(--gray-700);">${myReview.comment}</div>` : ''}
        </div>
      ` : ''}

      ${reviews.length === 0
        ? `<div style="text-align:center;padding:2rem;color:var(--gray-400);font-size:var(--text-sm);">No reviews yet. Be the first to review!</div>`
        : reviews.map(r => `
            <div class="review-card mb-3">
              <div class="review-card-header">
                ${r.reviewer_avatar
                  ? `<img src="${r.reviewer_avatar}" alt="${r.reviewer_name}" class="review-avatar"/>`
                  : `<div class="review-avatar" style="display:flex;align-items:center;justify-content:center;background:var(--accent-400);font-weight:700;color:var(--primary-900);">${r.reviewer_name?.charAt(0)||'?'}</div>`
                }
                <div>
                  <div class="review-author">${r.reviewer_name}</div>
                  <div class="star-rating">${window.renderStars ? window.renderStars(r.rating) : ''}</div>
                  <div class="review-date">${window.timeAgo ? window.timeAgo(r.created_at) : new Date(r.created_at).toLocaleDateString()}</div>
                </div>
              </div>
              ${r.comment ? `<div class="review-comment">${r.comment}</div>` : ''}
            </div>
          `).join('')
      }
    `;
  } catch (err) {
    section.innerHTML = `
      <div style="text-align:center;padding:2rem;color:var(--gray-400);">
        <i class="bi bi-exclamation-circle" style="font-size:2rem;opacity:.4;display:block;margin-bottom:.5rem;"></i>
        Could not load reviews.
      </div>
    `;
  }
};

let selectedRating = 0;

window.hoverStar = (val) => {
  document.querySelectorAll('#ratingInput .star-btn').forEach((btn, i) => {
    const ico = btn.querySelector('i');
    if (!ico) return;
    ico.className = i < val ? 'bi bi-star-fill' : 'bi bi-star';
    if (i < val) ico.style.color = 'var(--accent-500)';
    else ico.style.color = 'var(--gray-300)';
  });
};

window.resetStarHover = () => {
  document.querySelectorAll('#ratingInput .star-btn').forEach((btn, i) => {
    const ico = btn.querySelector('i');
    if (!ico) return;
    ico.className = i < selectedRating ? 'bi bi-star-fill' : 'bi bi-star';
    ico.style.color = i < selectedRating ? 'var(--accent-500)' : 'var(--gray-300)';
  });
};

window.selectStar = (val) => {
  selectedRating = val;
  const labels = ['','Poor','Fair','Good','Very Good','Excellent'];
  const textEl = document.getElementById('ratingText');
  if (textEl) { textEl.textContent = labels[val] || ''; textEl.style.color = 'var(--accent-600)'; textEl.style.fontWeight = '600'; }
  resetStarHover();
};

window.submitReview = async (productId) => {
  if (!selectedRating) { showToast('warning', 'Rating required', 'Please select a star rating.'); return; }
  const comment = document.getElementById('reviewComment')?.value.trim();
  const alertEl = document.getElementById('reviewFormAlert');
  const txt     = document.getElementById('submitReviewText');
  const spn     = document.getElementById('submitReviewSpinner');
  const btn     = document.querySelector('[onclick="submitReview(' + productId + ')"]');

  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.textContent = 'Submitting…';

  try {
    await API.post('/reviews', { product_id: productId, rating: selectedRating, comment: comment || null });
    showToast('success', 'Review submitted!', 'Thank you for your feedback.');
    setTimeout(() => window.location.reload(), 1000);
  } catch (err) {
    if (alertEl) { alertEl.style.display='block'; alertEl.style.background='var(--color-error-light)'; alertEl.style.color='#7f1d1d'; alertEl.textContent=err.message||'Could not submit review.'; }
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = '<i class="bi bi-send me-1"></i>Submit Review';
  }
};