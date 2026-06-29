document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;
  if (path.includes('login.html'))            initLogin();
  else if (path.includes('register.html'))    initRegister();
  else if (path.includes('forgot-password'))  initForgotPassword();
  else if (path.includes('reset-password'))   initResetPassword();
});

/* ── LOGIN ─────────────────────────────────────────────── */
const initLogin = () => {
  API.requireGuest();
  const form = document.getElementById('loginForm');
  if (!form) return;

  document.getElementById('toggleLoginPwd')?.addEventListener('click', function () {
    const input = document.getElementById('loginPassword');
    if (!input) return;
    input.type = input.type === 'password' ? 'text' : 'password';
    this.querySelector('i').className = input.type === 'password' ? 'bi bi-eye' : 'bi bi-eye-slash';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email    = document.getElementById('loginEmail')?.value.trim();
    const password = document.getElementById('loginPassword')?.value;
    const alertEl  = document.getElementById('authAlert');
    const btn      = document.getElementById('loginBtn');
    const txt      = document.getElementById('loginBtnText');
    const spn      = document.getElementById('loginSpinner');

    const showErr = (msg) => { if (alertEl) { alertEl.className='auth-alert auth-alert-error show'; alertEl.textContent=msg; } };

    if (!email || !password) return showErr('Please enter your email and password.');

    if (btn) btn.disabled = true;
    if (spn) spn.classList.remove('d-none');
    if (txt) txt.textContent = 'Logging in…';

    try {
      const res = await API.post('/auth/login', { email, password });
      API.setAuth(res.data.token, res.data.user);
      const redirect = new URLSearchParams(window.location.search).get('redirect');
      window.location.href = redirect ? decodeURIComponent(redirect) : '/pages/dashboard.html';
    } catch (err) {
      showErr(err.message || 'Login failed. Please try again.');
      if (btn) btn.disabled = false;
      if (spn) spn.classList.add('d-none');
      if (txt) txt.innerHTML = '<i class="bi bi-box-arrow-in-right me-2"></i>Log In';
    }
  });
};

/* ── REGISTER ──────────────────────────────────────────── */
const initRegister = () => {
  API.requireGuest();
  const form = document.getElementById('registerForm');
  if (!form) return;

  const pwdInput  = document.getElementById('regPassword');
  const barEl     = document.getElementById('strengthBar');
  const labelEl   = document.getElementById('strengthLabel');

  if (pwdInput && barEl) {
    pwdInput.addEventListener('input', () => {
      const len = pwdInput.value.length;
      let cls = '', txt = '';
      if (len === 0)     { cls = '';       txt = ''; }
      else if (len < 6)  { cls = 'weak';   txt = 'Too short'; }
      else if (len < 10) { cls = 'medium'; txt = 'Good'; }
      else               { cls = 'strong'; txt = 'Strong'; }
      barEl.className = `strength-fill ${cls}`;
      if (labelEl) { labelEl.textContent = txt; labelEl.style.color = cls === 'weak' ? 'var(--color-error)' : cls === 'medium' ? 'var(--color-warning)' : 'var(--color-success)'; }
    });
  }

  document.getElementById('toggleRegPwd')?.addEventListener('click', function () {
    const inp = document.getElementById('regPassword');
    if (!inp) return;
    inp.type = inp.type === 'password' ? 'text' : 'password';
    this.querySelector('i').className = inp.type === 'password' ? 'bi bi-eye' : 'bi bi-eye-slash';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name      = document.getElementById('regName')?.value.trim();
    const college   = document.getElementById('regCollege')?.value.trim();
    const studentId = document.getElementById('regStudentId')?.value.trim();
    const phone     = document.getElementById('regPhone')?.value.trim();
    const email     = document.getElementById('regEmail')?.value.trim();
    const password  = document.getElementById('regPassword')?.value;
    const confirm   = document.getElementById('regConfirm')?.value;
    const terms     = document.getElementById('agreeTerms')?.checked;

    const alertEl = document.getElementById('authAlert');
    const showErr = (msg) => { if (alertEl) { alertEl.className='auth-alert auth-alert-error show'; alertEl.textContent=msg; } };

    if (!name || !college || !studentId || !email || !password) return showErr('Please fill in all required fields.');
    if (password.length < 8)      return showErr('Password must be at least 8 characters.');
    if (password !== confirm)      return showErr('Passwords do not match.');
    if (!terms)                    return showErr('Please agree to the terms and conditions.');

    const btn = document.getElementById('registerBtn');
    const txt = document.getElementById('registerBtnText');
    const spn = document.getElementById('registerSpinner');
    if (btn) btn.disabled = true;
    if (spn) spn.classList.remove('d-none');
    if (txt) txt.textContent = 'Creating account…';

    try {
      const res = await API.post('/auth/register', { name, email, password, student_id: studentId, college, phone: phone || null });
      API.setAuth(res.data.token, res.data.user);
      window.location.href = '/pages/dashboard.html';
    } catch (err) {
      showErr(err.message || 'Registration failed. Please try again.');
      if (btn) btn.disabled = false;
      if (spn) spn.classList.add('d-none');
      if (txt) txt.innerHTML = '<i class="bi bi-person-plus me-2"></i>Create Account';
    }
  });
};

/* ── FORGOT PASSWORD ───────────────────────────────────── */
const initForgotPassword = () => {
  const form = document.getElementById('forgotForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email   = document.getElementById('forgotEmail')?.value.trim();
    const alertEl = document.getElementById('authAlert');
    const btn     = document.getElementById('forgotBtn');
    const txt     = document.getElementById('forgotBtnText');
    const spn     = document.getElementById('forgotSpinner');

    const showErr = (msg) => { if (alertEl) { alertEl.className='auth-alert auth-alert-error show'; alertEl.textContent=msg; } };
    if (!email) return showErr('Please enter your email address.');

    if (btn) btn.disabled = true;
    if (spn) spn.classList.remove('d-none');
    if (txt) txt.textContent = 'Sending OTP…';

    try {
      const res = await API.post('/auth/forgot-password', { email });
      sessionStorage.setItem('reset_user_id', res.data.userId);

      const stepEmail = document.getElementById('stepEmail');
      const stepOtp   = document.getElementById('stepOtp');
      if (stepEmail) stepEmail.style.display = 'none';
      if (stepOtp)   stepOtp.style.display   = '';

      if (alertEl) { alertEl.className='auth-alert auth-alert-success show'; alertEl.textContent='OTP sent! Check your email inbox.'; }

      buildOTPInputs();
      startOTPTimer();
    } catch (err) {
      showErr(err.message || 'Could not send OTP. Please try again.');
      if (btn) btn.disabled = false;
      if (spn) spn.classList.add('d-none');
      if (txt) txt.innerHTML = '<i class="bi bi-envelope me-2"></i>Send OTP';
    }
  });
};

const buildOTPInputs = () => {
  const container = document.getElementById('otpInputs');
  if (!container) return;

  container.innerHTML = Array(6).fill(0).map((_, i) =>
    `<input type="text" class="otp-input" maxlength="1" data-idx="${i}"
            inputmode="numeric" autocomplete="off"/>`
  ).join('');

  const inputs = container.querySelectorAll('.otp-input');
  inputs.forEach((inp, idx) => {
    inp.addEventListener('input', () => {
      inp.value = inp.value.replace(/\D/g, '');
      if (inp.value && idx < 5) inputs[idx + 1].focus();
      inp.classList.toggle('filled', !!inp.value);
    });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !inp.value && idx > 0) inputs[idx - 1].focus();
    });
    inp.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasted = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '');
      pasted.split('').slice(0, 6).forEach((ch, i) => {
        if (inputs[i]) { inputs[i].value = ch; inputs[i].classList.add('filled'); }
      });
      if (inputs[Math.min(pasted.length, 5)]) inputs[Math.min(pasted.length, 5)].focus();
    });
  });

  document.getElementById('verifyOtpBtn')?.addEventListener('click', async () => {
    const otp     = Array.from(inputs).map(i => i.value).join('');
    const alertEl = document.getElementById('authAlert');
    if (otp.length !== 6) {
      if (alertEl) { alertEl.className='auth-alert auth-alert-error show'; alertEl.textContent='Please enter all 6 digits.'; }
      return;
    }
    const userId = sessionStorage.getItem('reset_user_id');
    try {
      await API.post('/auth/verify-otp', { userId, otp });
      sessionStorage.setItem('reset_verified', '1');
      window.location.href = '/pages/reset-password.html';
    } catch (err) {
      if (alertEl) { alertEl.className='auth-alert auth-alert-error show'; alertEl.textContent=err.message||'Invalid or expired OTP.'; }
    }
  });

  if (inputs[0]) inputs[0].focus();
};

const startOTPTimer = () => {
  const timerEl = document.getElementById('otpTimer');
  if (!timerEl) return;
  let seconds = 900;
  const iv = setInterval(() => {
    seconds--;
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    timerEl.textContent = `${m}:${s.toString().padStart(2, '0')}`;
    if (seconds <= 0) { clearInterval(iv); timerEl.textContent = 'Expired'; }
  }, 1000);
};

/* ── RESET PASSWORD ────────────────────────────────────── */
const initResetPassword = () => {
  const form = document.getElementById('resetForm');
  if (!form) return;

  const barEl   = document.getElementById('strengthBar');
  const labelEl = document.getElementById('strengthLabel');
  const pwd     = document.getElementById('newPassword');

  if (pwd && barEl) {
    pwd.addEventListener('input', () => {
      const len = pwd.value.length;
      let cls = '', txt = '';
      if (len > 0 && len < 6)  { cls = 'weak';   txt = 'Too short'; }
      else if (len < 10)        { cls = 'medium'; txt = 'Good'; }
      else if (len >= 10)       { cls = 'strong'; txt = 'Strong'; }
      barEl.className = `strength-fill ${cls}`;
      if (labelEl) labelEl.textContent = txt;
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const newPassword     = document.getElementById('newPassword')?.value;
    const confirmPassword = document.getElementById('confirmPassword')?.value;
    const userId          = sessionStorage.getItem('reset_user_id');
    const alertEl         = document.getElementById('authAlert');

    const showErr = (msg) => { if (alertEl) { alertEl.className='auth-alert auth-alert-error show'; alertEl.textContent=msg; } };

    if (!userId)                         return showErr('Session expired. Please start the process again.');
    if (!newPassword || newPassword.length < 8) return showErr('Password must be at least 8 characters.');
    if (newPassword !== confirmPassword)  return showErr('Passwords do not match.');

    const btn = document.getElementById('resetBtn');
    const txt = document.getElementById('resetBtnText');
    const spn = document.getElementById('resetSpinner');
    if (btn) btn.disabled = true;
    if (spn) spn.classList.remove('d-none');

    try {
      await API.post('/auth/reset-password', { userId, newPassword });
      sessionStorage.removeItem('reset_user_id');
      sessionStorage.removeItem('reset_verified');
      if (alertEl) { alertEl.className='auth-alert auth-alert-success show'; alertEl.textContent='Password updated! Redirecting to login…'; }
      setTimeout(() => window.location.href = '/pages/login.html', 1500);
    } catch (err) {
      showErr(err.message || 'Could not reset password.');
      if (btn) btn.disabled = false;
      if (spn) spn.classList.add('d-none');
      if (txt) txt.innerHTML = '<i class="bi bi-lock me-2"></i>Update Password';
    }
  });
};