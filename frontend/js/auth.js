/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Auth Module
   Handles: Register, Login, Forgot Password, OTP Verify,
            Reset Password, Password Strength, OTP Inputs
═══════════════════════════════════════════════════════════ */

/* ── Utility: Show inline alert inside auth cards ────────── */
const showAuthAlert = (type, message) => {
  const el = document.getElementById('authAlert');
  if (!el) return;
  el.className = `auth-alert auth-alert-${type} show`;
  el.textContent = message;
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};

const hideAuthAlert = () => {
  const el = document.getElementById('authAlert');
  if (el) el.className = 'auth-alert';
};

/* ── Utility: Toggle submit button loading state ─────────── */
const setLoading = (btnId, spinnerId, textId, isLoading, defaultText) => {
  const btn     = document.getElementById(btnId);
  const spinner = document.getElementById(spinnerId);
  const text    = document.getElementById(textId);
  if (!btn) return;
  btn.disabled = isLoading;
  if (spinner) spinner.classList.toggle('d-none', !isLoading);
  if (text)    text.textContent = isLoading ? 'Please wait...' : defaultText;
};

/* ── Password Strength Meter ──────────────────────────────── */
const initPasswordStrength = (inputId, barId, labelId) => {
  const input = document.getElementById(inputId);
  const bar   = document.getElementById(barId);
  const label = document.getElementById(labelId);
  if (!input || !bar || !label) return;

  input.addEventListener('input', () => {
    const val = input.value;
    let score = 0;
    if (val.length >= 8)              score++;
    if (/[A-Z]/.test(val))           score++;
    if (/[a-z]/.test(val))           score++;
    if (/\d/.test(val))              score++;
    if (/[@$!%*?&]/.test(val))       score++;

    bar.className = 'strength-fill';
    if (val.length === 0) {
      bar.style.width = '0';
      label.textContent = '';
    } else if (score <= 2) {
      bar.classList.add('weak');
      label.textContent = 'Weak password';
      label.style.color = 'var(--color-error)';
    } else if (score <= 3) {
      bar.classList.add('medium');
      label.textContent = 'Medium strength';
      label.style.color = 'var(--color-warning)';
    } else {
      bar.classList.add('strong');
      label.textContent = 'Strong password';
      label.style.color = 'var(--color-success)';
    }
  });
};

/* ── OTP Input Box Builder ────────────────────────────────── */
const buildOTPInputs = (containerId) => {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = '';
  for (let i = 0; i < 6; i++) {
    const input = document.createElement('input');
    input.type        = 'text';
    input.maxLength   = 1;
    input.inputMode   = 'numeric';
    input.pattern     = '[0-9]';
    input.className   = 'otp-input';
    input.dataset.idx = i;
    input.autocomplete = 'off';
    container.appendChild(input);
  }

  // Handle input navigation
  container.addEventListener('input', (e) => {
    const el  = e.target;
    const idx = parseInt(el.dataset.idx);
    if (!/^\d$/.test(el.value)) { el.value = ''; return; }
    el.classList.add('filled');
    const next = container.querySelector(`[data-idx="${idx + 1}"]`);
    if (next) next.focus();
  });

  container.addEventListener('keydown', (e) => {
    const el  = e.target;
    const idx = parseInt(el.dataset.idx);
    if (e.key === 'Backspace' && !el.value) {
      const prev = container.querySelector(`[data-idx="${idx - 1}"]`);
      if (prev) { prev.value = ''; prev.classList.remove('filled'); prev.focus(); }
    }
  });

  // Handle paste
  container.addEventListener('paste', (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6);
    const inputs = container.querySelectorAll('.otp-input');
    pasted.split('').forEach((char, i) => {
      if (inputs[i]) { inputs[i].value = char; inputs[i].classList.add('filled'); }
    });
    const last = container.querySelector(`[data-idx="${pasted.length - 1}"]`);
    if (last) last.focus();
  });

  container.querySelector('.otp-input')?.focus();
};

const getOTPValue = (containerId) => {
  const inputs = document.querySelectorAll(`#${containerId} .otp-input`);
  return Array.from(inputs).map(i => i.value).join('');
};

/* ── OTP Countdown Timer ──────────────────────────────────── */
const startOTPTimer = (displayId, resendBtnId, durationSeconds = 900) => {
  const display   = document.getElementById(displayId);
  const resendBtn = document.getElementById(resendBtnId);
  let remaining   = durationSeconds;

  const interval = setInterval(() => {
    const m = Math.floor(remaining / 60);
    const s = remaining % 60;
    if (display) display.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    remaining--;
    if (remaining < 0) {
      clearInterval(interval);
      if (display)   display.textContent  = '00:00';
      if (resendBtn) resendBtn.disabled   = false;
    }
  }, 1000);

  return interval;
};

/* ═══════════════════════════════════════════════════════════
   REGISTRATION
═══════════════════════════════════════════════════════════ */
const initRegister = () => {
  const form = document.getElementById('registerForm');
  if (!form) return;

  API.requireGuest();

  // Password strength meter
  initPasswordStrength('regPassword', 'strengthBar', 'strengthLabel');

  // Confirm password match indicator
  const confirmInput = document.getElementById('regConfirm');
  const passInput    = document.getElementById('regPassword');
  if (confirmInput && passInput) {
    confirmInput.addEventListener('input', () => {
      if (confirmInput.value && confirmInput.value !== passInput.value) {
        confirmInput.style.borderColor = 'var(--color-error)';
      } else {
        confirmInput.style.borderColor = '';
      }
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAuthAlert();

    const name            = document.getElementById('regName')?.value.trim();
    const email           = document.getElementById('regEmail')?.value.trim();
    const student_id      = document.getElementById('regStudentId')?.value.trim();
    const college         = document.getElementById('regCollege')?.value.trim();
    const phone           = document.getElementById('regPhone')?.value.trim();
    const password        = document.getElementById('regPassword')?.value;
    const confirm_password = document.getElementById('regConfirm')?.value;
    const agreeTerms      = document.getElementById('agreeTerms')?.checked;

    // ── Client-side validation ──
    if (!name || !email || !student_id || !college || !password || !confirm_password) {
      return showAuthAlert('error', 'Please fill in all required fields.');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return showAuthAlert('error', 'Please enter a valid email address.');
    }

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(password)) {
      return showAuthAlert('error', 'Password must be at least 8 characters with uppercase, lowercase, number, and special character.');
    }

    if (password !== confirm_password) {
      return showAuthAlert('error', 'Passwords do not match.');
    }

    if (!agreeTerms) {
      return showAuthAlert('error', 'You must agree to the Terms of Service to continue.');
    }

    setLoading('registerBtn', 'registerSpinner', 'registerBtnText', true, 'Create Account');

    try {
      const data = await API.post('/auth/register', {
        name, email, student_id, college, password, confirm_password,
        phone: phone || undefined,
      });

      API.setAuth(data.data.token, data.data.user);

      showAuthAlert('success', 'Account created! Redirecting to your dashboard...');
      setTimeout(() => window.location.href = '/pages/dashboard.html', 1200);

    } catch (err) {
      showAuthAlert('error', err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading('registerBtn', 'registerSpinner', 'registerBtnText', false, 'Create Account');
    }
  });
};

/* ═══════════════════════════════════════════════════════════
   LOGIN
═══════════════════════════════════════════════════════════ */
const initLogin = () => {
  const form = document.getElementById('loginForm');
  if (!form) return;

  API.requireGuest();

  // Pre-fill email if redirected from register
  const params = new URLSearchParams(window.location.search);
  const prefill = params.get('email');
  if (prefill) {
    const emailInput = document.getElementById('loginEmail');
    if (emailInput) emailInput.value = prefill;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAuthAlert();

    const email    = document.getElementById('loginEmail')?.value.trim();
    const password = document.getElementById('loginPassword')?.value;

    if (!email || !password) {
      return showAuthAlert('error', 'Please enter your email and password.');
    }

    setLoading('loginBtn', 'loginSpinner', 'loginBtnText', true, 'Log In');

    try {
      const data = await API.post('/auth/login', { email, password });

      API.setAuth(data.data.token, data.data.user);

      // Redirect to the page the user was trying to access, or dashboard
      const redirect = params.get('redirect');
      const destination = redirect ? decodeURIComponent(redirect) : '/pages/dashboard.html';

      showAuthAlert('success', `Welcome back, ${data.data.user.name.split(' ')[0]}! Redirecting...`);
      setTimeout(() => window.location.href = destination, 900);

    } catch (err) {
      showAuthAlert('error', err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading('loginBtn', 'loginSpinner', 'loginBtnText', false, 'Log In');
    }
  });
};

/* ═══════════════════════════════════════════════════════════
   FORGOT PASSWORD
═══════════════════════════════════════════════════════════ */
const initForgotPassword = () => {
  const form = document.getElementById('forgotForm');
  if (!form) return;

  // State held in module scope for the OTP step
  let storedUserId  = null;
  let timerInterval = null;

  // Build the 6-box OTP input on page load
  buildOTPInputs('otpInputs');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAuthAlert();

    const email = document.getElementById('forgotEmail')?.value.trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return showAuthAlert('error', 'Please enter a valid email address.');
    }

    setLoading('forgotBtn', 'forgotSpinner', 'forgotBtnText', true, 'Send OTP');

    try {
      const data = await API.post('/auth/forgot-password', { email });

      storedUserId = data.data?.user_id || null;

      // Switch to OTP step
      document.getElementById('stepEmail').style.display = 'none';
      document.getElementById('stepOtp').style.display   = 'block';

      showAuthAlert('success', `OTP sent to ${email}. Please check your inbox.`);

      // Start countdown
      if (timerInterval) clearInterval(timerInterval);
      timerInterval = startOTPTimer('otpTimer', 'resendBtn', 900);

    } catch (err) {
      showAuthAlert('error', err.message || 'Could not send OTP. Please try again.');
    } finally {
      setLoading('forgotBtn', 'forgotSpinner', 'forgotBtnText', false, 'Send OTP');
    }
  });

  // Resend OTP
  document.getElementById('resendBtn')?.addEventListener('click', async () => {
    const email = document.getElementById('forgotEmail')?.value.trim();
    if (!email) return;

    try {
      const data = await API.post('/auth/forgot-password', { email });
      storedUserId = data.data?.user_id || storedUserId;

      showAuthAlert('success', 'New OTP sent. Please check your inbox.');

      // Reset timer
      if (timerInterval) clearInterval(timerInterval);
      const resendBtn = document.getElementById('resendBtn');
      if (resendBtn) resendBtn.disabled = true;
      timerInterval = startOTPTimer('otpTimer', 'resendBtn', 900);

    } catch (err) {
      showAuthAlert('error', err.message || 'Could not resend OTP.');
    }
  });

  // Verify OTP button
  document.getElementById('verifyOtpBtn')?.addEventListener('click', async (e) => {
    e.preventDefault();
    hideAuthAlert();

    const otp = getOTPValue('otpInputs');

    if (otp.length !== 6 || !/^\d{6}$/.test(otp)) {
      return showAuthAlert('error', 'Please enter all 6 digits of your OTP.');
    }

    if (!storedUserId) {
      return showAuthAlert('error', 'Session expired. Please start over.');
    }

    const btn = document.getElementById('verifyOtpBtn');
    btn.textContent = 'Verifying...';
    btn.style.pointerEvents = 'none';

    try {
      const data = await API.post('/auth/verify-otp', { user_id: storedUserId, otp });

      // Store the reset token in sessionStorage (not localStorage — more secure)
      sessionStorage.setItem('ceh_reset_token', data.data.reset_token);

      showAuthAlert('success', 'OTP verified! Redirecting to set new password...');
      if (timerInterval) clearInterval(timerInterval);
      setTimeout(() => window.location.href = '/pages/reset-password.html', 1200);

    } catch (err) {
      showAuthAlert('error', err.message || 'Invalid OTP. Please try again.');
      btn.textContent = 'Verify OTP';
      btn.style.pointerEvents = '';
    }
  });
};

/* ═══════════════════════════════════════════════════════════
   RESET PASSWORD
═══════════════════════════════════════════════════════════ */
const initResetPassword = () => {
  const form = document.getElementById('resetForm');
  if (!form) return;

  // Check that a reset token was carried over from forgot-password page
  const resetToken = sessionStorage.getItem('ceh_reset_token');
  if (!resetToken) {
    document.querySelector('.auth-card').innerHTML = `
      <div class="auth-card-header">
        <div style="font-size:3rem;margin-bottom:1rem;">⚠️</div>
        <h2 style="color:var(--color-error);">Session Expired</h2>
        <p class="auth-subtitle">Your reset session has expired or is invalid.</p>
      </div>
      <a href="/pages/forgot-password.html" class="btn btn-primary w-100 btn-lg mt-3">
        Start Over
      </a>
    `;
    return;
  }

  // Password strength meter
  initPasswordStrength('newPassword', 'strengthBar', 'strengthLabel');

  // Confirm password match
  const confirmInput = document.getElementById('confirmPassword');
  const newPassInput = document.getElementById('newPassword');
  if (confirmInput && newPassInput) {
    confirmInput.addEventListener('input', () => {
      if (confirmInput.value && confirmInput.value !== newPassInput.value) {
        confirmInput.style.borderColor = 'var(--color-error)';
      } else {
        confirmInput.style.borderColor = '';
      }
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAuthAlert();

    const new_password     = document.getElementById('newPassword')?.value;
    const confirm_password = document.getElementById('confirmPassword')?.value;

    if (!new_password || !confirm_password) {
      return showAuthAlert('error', 'Please fill in both password fields.');
    }

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(new_password)) {
      return showAuthAlert('error', 'Password must be at least 8 characters with uppercase, lowercase, number, and special character.');
    }

    if (new_password !== confirm_password) {
      return showAuthAlert('error', 'Passwords do not match.');
    }

    setLoading('resetBtn', 'resetSpinner', 'resetBtnText', true, 'Update Password');

    try {
      await API.post('/auth/reset-password', {
        reset_token:      resetToken,
        new_password,
        confirm_password,
      });

      // Clean up the reset token
      sessionStorage.removeItem('ceh_reset_token');

      showAuthAlert('success', 'Password updated! Redirecting to login...');
      setTimeout(() => window.location.href = '/pages/login.html', 1500);

    } catch (err) {
      showAuthAlert('error', err.message || 'Could not reset password. Please try again.');
    } finally {
      setLoading('resetBtn', 'resetSpinner', 'resetBtnText', false, 'Update Password');
    }
  });
};

/* ═══════════════════════════════════════════════════════════
   CHANGE PASSWORD (used inside profile page)
   Exported to global scope so profile.js can call it
═══════════════════════════════════════════════════════════ */
window.submitChangePassword = async (currentPwd, newPwd, confirmPwd) => {
  return await API.post('/auth/change-password', {
    current_password: currentPwd,
    new_password:     newPwd,
    confirm_password: confirmPwd,
  });
};

/* ═══════════════════════════════════════════════════════════
   AUTO-INIT — detects which page is active and initialises
   the correct module based on the form present in the DOM
═══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('registerForm'))   initRegister();
  if (document.getElementById('loginForm'))      initLogin();
  if (document.getElementById('forgotForm'))     initForgotPassword();
  if (document.getElementById('resetForm'))      initResetPassword();
});