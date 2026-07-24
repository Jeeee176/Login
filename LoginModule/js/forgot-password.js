/**
 * LoginModule — forgot-password.js
 * Handles password reset: verifies account existence, validates new password
 * strength, and updates user data in localStorage.
 */

const USERS_KEY = 'loginModuleUsers';

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Returns the users array from localStorage, or empty array. */
function users() {
  return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
}

/** Shows a Bootstrap alert on the reset form. */
function showResetAlert(message, type) {
  const alert = document.getElementById('resetAlert');
  alert.textContent = message;
  alert.className = `alert alert-${type}`;
}

/** Validates password against security rules. */
function validPassword(value) {
  return (
    value.length >= 8 &&
    /[A-Z]/.test(value) &&       // at least one uppercase
    /[a-z]/.test(value) &&       // at least one lowercase
    /\d/.test(value) &&          // at least one digit
    /[^A-Za-z0-9]/.test(value)  // at least one special character
  );
}

/**
 * Evaluates password strength and returns { score: 0-4, label, color }.
 * Score: 0 = empty, 1 = weak, 2 = fair, 3 = good, 4 = strong.
 */
function evaluateStrength(password) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { score, label: 'Weak', color: '#dc3545' };
  if (score === 2) return { score, label: 'Fair', color: '#fd7e14' };
  if (score === 3) return { score, label: 'Good', color: '#ffc107' };
  return { score, label: 'Strong', color: '#198754' };
}

/** Updates the password strength meter bar and label. */
function updateStrengthMeter(password) {
  const bar = document.getElementById('strengthBar');
  const text = document.getElementById('strengthText');
  if (!bar || !text) return;

  if (!password) {
    bar.style.width = '0%';
    bar.style.background = '#e9ecef';
    text.textContent = '';
    return;
  }

  const { score, label, color } = evaluateStrength(password);
  const pct = (score / 5) * 100;
  bar.style.width = `${pct}%`;
  bar.style.background = color;
  text.textContent = `Password strength: ${label}`;
}

/** Attaches click handlers to all toggle-password buttons. */
function initPasswordToggles() {
  document.querySelectorAll('.toggle-password').forEach(btn => {
    btn.addEventListener('click', function () {
      const targetId = this.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPassword = input.getAttribute('type') === 'password';
      input.setAttribute('type', isPassword ? 'text' : 'password');
      this.querySelector('.eye-icon').style.opacity = isPassword ? '0.4' : '1';
    });
  });
}

// ── Initialization ─────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  // Enable password visibility toggles
  initPasswordToggles();

  // Real-time password strength meter
  const newPasswordInput = document.getElementById('newPassword');
  if (newPasswordInput) {
    newPasswordInput.addEventListener('input', function () {
      updateStrengthMeter(this.value);
    });
  }

  // ── Reset Form Submission ──────────────────────────────────────────────
  document.getElementById('resetForm').addEventListener('submit', event => {
    event.preventDefault();

    const identifier = document.getElementById('resetIdentifier').value.trim();
    const password   = document.getElementById('newPassword').value;
    const confirm    = document.getElementById('confirmPassword').value;

    // Validate all fields are filled
    if (!identifier || !password || !confirm) {
      return showResetAlert('Please complete all fields.', 'danger');
    }

    // Look up account (case-insensitive username or email)
    const allUsers = users();
    const index = allUsers.findIndex(user =>
      user.username.toLowerCase() === identifier.toLowerCase() ||
      user.email.toLowerCase() === identifier.toLowerCase()
    );

    // Account not found — don't reveal which field was wrong
    if (index === -1) {
      return showResetAlert('Account not found. Please check your username or email.', 'danger');
    }

    // Validate password rules
    if (!validPassword(password)) {
      return showResetAlert(
        'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
        'danger'
      );
    }

    // Confirm passwords match
    if (password !== confirm) {
      return showResetAlert('Passwords do not match.', 'danger');
    }

    // ── Success — update password in localStorage ────────────────────────
    allUsers[index].password = password;
    localStorage.setItem(USERS_KEY, JSON.stringify(allUsers));

    showResetAlert('Password updated successfully. You can now sign in.', 'success');
    event.target.reset();
    // Reset strength meter
    updateStrengthMeter('');
  });
});

