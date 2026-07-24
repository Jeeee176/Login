/**
 * LoginModule — login.js
 * Handles user authentication, session management, failed attempt tracking,
 * password toggle visibility, and auto-redirect for active sessions.
 */

// ── Storage Constants ──────────────────────────────────────────────────────────
const STORAGE_KEYS = {
  users: 'loginModuleUsers',
  session: 'loginModuleSession',
  attempts: 'loginModuleFailedAttempts',
  lockUntil: 'loginModuleLockUntil',
  expired: 'loginModuleSessionExpired'
};
const MAX_ATTEMPTS = 5;
const LOCK_DURATION = 15 * 60 * 1000; // 15-minute lockout

// ── User Helpers ───────────────────────────────────────────────────────────────

/** Returns the users array from localStorage, or an empty array. */
function getUsers() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.users)) || [];
}

/** Persists the users array to localStorage. */
function saveUsers(users) {
  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
}

/** Seeds the default admin user if no users exist yet. */
function initializeDefaultUser() {
  if (!localStorage.getItem(STORAGE_KEYS.users)) {
    saveUsers([
      { username: 'admin', email: 'admin@gmail.com', password: 'Hrm@2026!' }
    ]);
  }
}

// ── Alert Helper ───────────────────────────────────────────────────────────────

/** Shows a Bootstrap alert inside the login card. */
function showAlert(message, type = 'danger') {
  const alert = document.getElementById('loginAlert');
  alert.textContent = message;
  alert.className = `alert alert-${type}`;
}

// ── Lockout Helpers ────────────────────────────────────────────────────────────

/** Returns the timestamp when the lock expires (0 if no lock). */
function getLockUntil() {
  return Number(localStorage.getItem(STORAGE_KEYS.lockUntil) || 0);
}

/** Checks whether the account is currently locked. Clears lock if expired. */
function isLocked() {
  const until = getLockUntil();
  if (until && Date.now() >= until) {
    // Lock period has passed — clear lock data
    localStorage.removeItem(STORAGE_KEYS.lockUntil);
    localStorage.removeItem(STORAGE_KEYS.attempts);
    return false;
  }
  return until > Date.now();
}

/** Returns the remaining lock time in minutes (rounded up). */
function getLockRemainingMinutes() {
  const until = getLockUntil();
  if (until <= Date.now()) return 0;
  return Math.ceil((until - Date.now()) / 60000);
}

// ── Session Helpers ────────────────────────────────────────────────────────────

/** Removes session data from both storage types. */
function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.session);
  sessionStorage.removeItem(STORAGE_KEYS.session);
}

/** Checks if a session already exists in either storage. */
function existingSession() {
  return localStorage.getItem(STORAGE_KEYS.session) ||
         sessionStorage.getItem(STORAGE_KEYS.session);
}

/** Records a failed login attempt. Returns true if account just became locked. */
function recordFailedAttempt() {
  const attempts = Number(localStorage.getItem(STORAGE_KEYS.attempts) || 0) + 1;
  localStorage.setItem(STORAGE_KEYS.attempts, attempts);
  if (attempts >= MAX_ATTEMPTS) {
    localStorage.setItem(STORAGE_KEYS.lockUntil, Date.now() + LOCK_DURATION);
    return true; // Account locked
  }
  return false;
}

/** Returns the current attempt count. */
function getAttemptCount() {
  return Number(localStorage.getItem(STORAGE_KEYS.attempts) || 0);
}

/** Creates a session for the authenticated user. */
function createSession(user, remember) {
  const session = {
    username: user.username,
    email: user.email,
    loginTime: new Date().toISOString(),
    lastActivity: Date.now()
  };
  clearSession();
  // Remember Me: localStorage (persists) vs sessionStorage (clears on tab close)
  (remember ? localStorage : sessionStorage)
    .setItem(STORAGE_KEYS.session, JSON.stringify(session));
}

// ── Password Toggle ────────────────────────────────────────────────────────────

/** Attaches click handlers to all toggle-password buttons on the page. */
function initPasswordToggles() {
  document.querySelectorAll('.toggle-password').forEach(btn => {
    btn.addEventListener('click', function () {
      const targetId = this.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPassword = input.getAttribute('type') === 'password';
      input.setAttribute('type', isPassword ? 'text' : 'password');
      // Toggle eye icon visibility (show / hide)
      this.querySelector('.eye-icon').style.opacity = isPassword ? '0.4' : '1';
    });
  });
}

// ── Attempts Display ───────────────────────────────────────────────────────────

/** Updates the attempts info message below the password field. */
function updateAttemptsDisplay() {
  const infoEl = document.getElementById('attemptsInfo');
  const msgEl = document.getElementById('attemptsMessage');
  if (!infoEl || !msgEl) return;

  const attempts = getAttemptCount();
  if (attempts > 0 && attempts < MAX_ATTEMPTS) {
    const remaining = MAX_ATTEMPTS - attempts;
    msgEl.textContent = `${remaining} login attempt${remaining > 1 ? 's' : ''} remaining before lockout.`;
    infoEl.classList.remove('d-none');
  } else if (isLocked()) {
    const mins = getLockRemainingMinutes();
    msgEl.textContent = `Account locked. Try again in ${mins} minute${mins > 1 ? 's' : ''}.`;
    infoEl.classList.remove('d-none');
  } else {
    infoEl.classList.add('d-none');
  }
}

// ── Initialization ─────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  // Seed default user
  initializeDefaultUser();

  // If a valid session already exists, go straight to dashboard
  if (existingSession()) {
    window.location.replace('dashboard.html');
    return;
  }

  // Show "Session expired" warning if redirected from dashboard
  if (localStorage.getItem(STORAGE_KEYS.expired)) {
    localStorage.removeItem(STORAGE_KEYS.expired);
    showAlert('Session expired. Please log in again.', 'warning');
  }

  // Show remaining attempts if user previously failed
  updateAttemptsDisplay();

  // Enable password visibility toggles
  initPasswordToggles();

  // ── Login Form Submission ──────────────────────────────────────────────
  document.getElementById('loginForm').addEventListener('submit', event => {
    event.preventDefault();

    // Check lockout
    if (isLocked()) {
      const mins = getLockRemainingMinutes();
      showAlert(
        `Your account has been locked due to multiple failed login attempts. Please try again in ${mins} minute${mins > 1 ? 's' : ''}.`
      );
      updateAttemptsDisplay();
      return;
    }

    const identifier = document.getElementById('identifier').value.trim();
    const password   = document.getElementById('password').value;

    // Validate both fields are filled
    if (!identifier || !password) {
      showAlert('Please enter both username and password.');
      return;
    }

    // Find user by username OR email (case-insensitive)
    const user = getUsers().find(item =>
      (item.username.toLowerCase() === identifier.toLowerCase() ||
       item.email.toLowerCase() === identifier.toLowerCase()) &&
      item.password === password
    );

    // Authentication failed
    if (!user) {
      const locked = recordFailedAttempt();
      if (locked) {
        showAlert('Your account has been locked due to multiple failed login attempts.');
      } else {
        // Generic error — never reveal whether username or password is wrong
        showAlert('Invalid username or password.');
      }
      updateAttemptsDisplay();
      return;
    }

    // ── Success ──────────────────────────────────────────────────────────
    // Reset failed-attempt tracking on successful login
    localStorage.removeItem(STORAGE_KEYS.attempts);
    localStorage.removeItem(STORAGE_KEYS.lockUntil);

    // Create session based on "Remember Me"
    createSession(user, document.getElementById('rememberMe').checked);

    // Redirect to dashboard
    window.location.assign('dashboard.html');
  });
});

