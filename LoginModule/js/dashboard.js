/**
 * LoginModule — dashboard.js
 * Manages the authenticated dashboard: displays user info, monitors session
 * inactivity, and handles secure logout.
 */

const SESSION_KEY = 'loginModuleSession';
const EXPIRED_KEY = 'loginModuleSessionExpired';
const INACTIVITY_LIMIT = 15 * 60 * 1000; // 15 minutes in milliseconds

// ── Session Helpers ────────────────────────────────────────────────────────────

/** Retrieves the current session object (or null). */
function getSession() {
  const raw = localStorage.getItem(SESSION_KEY) ||
              sessionStorage.getItem(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

/** Returns whichever storage backend holds the current session. */
function sessionStore() {
  return localStorage.getItem(SESSION_KEY) ? localStorage : sessionStorage;
}

/** Ends the session and redirects to login. Optionally flags "expired". */
function endSession(expired = false) {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  if (expired) localStorage.setItem(EXPIRED_KEY, 'true');
  window.location.replace('index.html');
}

/** Resets the lastActivity timestamp to now. */
function refreshActivity() {
  const session = getSession();
  if (!session) return;
  session.lastActivity = Date.now();
  sessionStore().setItem(SESSION_KEY, JSON.stringify(session));
}

/** Checks if the session has exceeded the inactivity limit. */
function checkSession() {
  const session = getSession();
  if (!session) return endSession();
  if (Date.now() - session.lastActivity >= INACTIVITY_LIMIT) {
    return endSession(true);
  }
}

/** Formats remaining minutes into a readable string. */
function formatTimeRemaining(ms) {
  if (ms <= 0) return '';
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/** Updates the session timer display in the navbar. */
function updateTimerDisplay() {
  const timerEl = document.getElementById('sessionTimer');
  if (!timerEl) return;

  const session = getSession();
  if (!session) { timerEl.textContent = ''; return; }

  const elapsed = Date.now() - session.lastActivity;
  const remaining = INACTIVITY_LIMIT - elapsed;

  if (remaining <= 0) {
    endSession(true);
    return;
  }

  timerEl.textContent = `Session: ${formatTimeRemaining(remaining)}`;
}

// ── Initialization ─────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  const session = getSession();

  // No session exists — redirect immediately
  if (!session) return endSession();

  // ── Populate User Info ─────────────────────────────────────────────────
  document.getElementById('welcomeUsername').textContent = session.username;
  document.getElementById('userEmail').textContent = session.email;
  document.getElementById('loginTime').textContent =
    new Date(session.loginTime).toLocaleString();

  // ── Logout Button ──────────────────────────────────────────────────────
  document.getElementById('logoutButton').addEventListener('click', () => {
    endSession(false);
  });

  // ── Activity Listeners (reset inactivity timer) ────────────────────────
  const events = ['click', 'keydown', 'mousemove', 'touchstart', 'scroll'];
  events.forEach(event =>
    document.addEventListener(event, refreshActivity, { passive: true })
  );

  // ── Periodic Checks ────────────────────────────────────────────────────
  // Check session every 5 seconds for accurate timer updates
  setInterval(checkSession, 5 * 1000);
  // Update the visible countdown every second
  setInterval(updateTimerDisplay, 1000);
  // Initial render of the timer
  updateTimerDisplay();
});

