window.enhanceProductDetailForDonation = async (product) => {
  if (product.listing_type !== 'donate') return;
  if (!API.isLoggedIn()) return;

  const reserveBtn = document.getElementById('reserveBtn');
  if (!reserveBtn) return;

  try {
    const res  = await API.get(`/donations/check/${product.id}`);
    const data = res?.data;

    if (data?.has_claimed) {
      reserveBtn.innerHTML = `<i class="bi bi-check-circle me-2"></i>Already Claimed (${data.claim_status})`;
      reserveBtn.disabled  = true;
      reserveBtn.className = 'btn btn-secondary btn-lg';
    } else {
      reserveBtn.innerHTML = '<i class="bi bi-gift me-2"></i>Claim This Item (Free)';
      reserveBtn.onclick   = () => openDonationClaimModal(product);
    }
  } catch {}
};

window.openDonationClaimModal = (product) => {
  if (!API.isLoggedIn()) { window.location.href = '/pages/login.html'; return; }

  let modal = document.getElementById('donationClaimModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.className = 'modal fade';
    modal.id        = 'donationClaimModal';
    modal.tabIndex  = -1;
    modal.innerHTML = `
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header" style="background:linear-gradient(135deg,#be185d,#9d174d);">
            <h5 class="modal-title" style="color:#fff;"><i class="bi bi-gift me-2"></i>Claim This Item</h5>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body" id="donationClaimBody"></div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  const body = document.getElementById('donationClaimBody');
  if (body) {
    body.innerHTML = `
      <div id="claimAlert" style="display:none;padding:.75rem 1rem;border-radius:var(--radius-md);margin-bottom:1rem;font-size:var(--text-sm);"></div>
      <div style="background:#fdf2f8;border-radius:var(--radius-lg);padding:1rem;border:1px solid #f9a8d4;margin-bottom:1rem;">
        <div style="font-weight:700;font-size:var(--text-base);color:var(--primary-900);margin-bottom:.25rem;">${product.title}</div>
        <div style="font-size:var(--text-xs);color:#be185d;font-weight:600;"><i class="bi bi-gift me-1"></i>This item is being donated for free</div>
      </div>
      <div class="row g-3">
        <div class="col-12">
          <label class="form-label">Your Notes <span style="color:var(--gray-400);font-weight:400;">(optional)</span></label>
          <textarea class="form-control" id="claimNotes" rows="2" placeholder="Introduce yourself or add pickup notes…"></textarea>
        </div>
      </div>
      <div style="background:#eff6ff;border-radius:var(--radius-md);padding:.75rem 1rem;margin-top:1rem;border-left:4px solid #60a5fa;">
        <p style="margin:0;font-size:var(--text-xs);color:#2c5282;line-height:1.6;"><i class="bi bi-info-circle me-1"></i>The donor will contact you to arrange pickup. No payment required.</p>
      </div>
      <div class="d-flex gap-2 justify-content-end mt-3">
        <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
        <button class="btn" style="background:#be185d;color:#fff;border:none;" onclick="submitDonationClaim(${product.id})">
          <span id="claimBtnText"><i class="bi bi-gift me-1"></i>Claim Item</span>
          <span id="claimSpinner" class="spinner-border spinner-border-sm ms-1 d-none"></span>
        </button>
      </div>
    `;
  }

  bootstrap.Modal.getOrCreateInstance(modal).show();
};

window.submitDonationClaim = async (productId) => {
  const notes   = document.getElementById('claimNotes')?.value.trim();
  const alertEl = document.getElementById('claimAlert');
  const txt     = document.getElementById('claimBtnText');
  const spn     = document.getElementById('claimSpinner');
  const btn     = document.querySelector('#donationClaimBody .btn:not(.btn-outline-secondary)');

  if (btn) btn.disabled = true;
  if (spn) spn.classList.remove('d-none');
  if (txt) txt.textContent = 'Claiming…';

  try {
    await API.post('/donations/claim', { product_id: productId, notes: notes || null });
    bootstrap.Modal.getInstance(document.getElementById('donationClaimModal'))?.hide();
    showToast('success', 'Claimed!', 'The donor will contact you to arrange pickup.');
    setTimeout(() => window.location.reload(), 1000);
  } catch (err) {
    if (alertEl) { alertEl.style.display='block'; alertEl.style.background='var(--color-error-light)'; alertEl.style.color='#7f1d1d'; alertEl.textContent=err.message||'Could not claim item.'; }
    if (btn) btn.disabled = false;
    if (spn) spn.classList.add('d-none');
    if (txt) txt.innerHTML = '<i class="bi bi-gift me-1"></i>Claim Item';
  }
};