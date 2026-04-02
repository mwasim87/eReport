/**
 * session-manager.js  –  eReport Analytics
 * ─────────────────────────────────────────
 * Manages the authenticated user session across all pages.
 * Stores user data in sessionStorage for cross-page access.
 *
 * Developer notes:
 *   - Call SessionManager.init() on every page load (done by template).
 *   - SessionManager.get()  returns the current user object.
 *   - SessionManager.set()  stores a new user object (used after AD login).
 *   - SessionManager.clear() logs the user out.
 *   - The mock AD login is for development only. Replace with real AD call.
 *
 * Session user object shape:
 * {
 *   userId    : string,   – e.g. "jdoe"
 *   userName  : string,   – full display name
 *   role      : string,   – "Admin" | "Executive" | "Manager" | "Viewer"
 *   department: string,
 *   email     : string,
 *   permissions: {
 *     canDownload: bool,
 *     canPrint   : bool,
 *     canExport  : bool,
 *     isAdmin    : bool
 *   },
 *   menuItems : []        – list of allowed page IDs
 * }
 */

const SessionManager = (() => {
  // Storage key used in sessionStorage
  const KEY = 'eReport_Session';

  /**
   * Default mock user used when no real AD session is available.
   * Replace this with actual AD/SSO integration.
   */
  const MOCK_USER = {
    userId:     'MSHEHABI',
    userName:   'Mohamed Shehabi',
    role:       'General Manager',
    department: 'TISCO',
    email:      'admin@tisco.bh',
    permissions: {
      canDownload: true,
      canPrint:    true,
      canExport:   true,
      isAdmin:     true
    },
    // All menu page IDs allowed for Admin
    menuItems: [
      'home','staff','products','branches','partners',
      'application','payments','budget','campaign','board',
      'setting-menus','settings-users','settings-roles','settings-system'
    ]
  };

  /** Store a user session */
  function set(userObj) {
    sessionStorage.setItem(KEY, JSON.stringify(userObj));
  }

  /** Retrieve the current user session. Returns null if not set. */
  function get() {
    const raw = sessionStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  }

  /** Clear session (logout) */
  function clear() {
    sessionStorage.removeItem(KEY);
  }

  /**
   * Initialise the session on page load.
   * In development: creates mock session if none exists.
   * In production:  redirect to login if no session found.
   */
  function init() {
    let user = get();
    if (!user) {
      // ── DEV ONLY: auto-create mock session ──
      // In production, replace with: window.location.href = '/login.html';
      set(MOCK_USER);
      user = MOCK_USER;
    }
    // Inject user details into topbar / sidebar footer
    _injectUserUI(user);
    return user;
  }

  /** Update the topbar avatar and sidebar footer with user info */
  function _injectUserUI(user) {
    const initials = user.userName
      .split(' ').map(w => w[0]).join('').substring(0,2).toUpperCase();

    // Topbar avatar
    const tbAv = document.getElementById('userAvatar');
    if (tbAv) {
      tbAv.textContent = initials;
      tbAv.setAttribute('data-tippy-content', `${user.userName} (${user.role})`);
    }

    // Sidebar user name and role
    const usName = document.getElementById('sidebarUserName');
    const usRole = document.getElementById('sidebarUserRole');
    const usAv   = document.getElementById('sidebarUserAvatar');
    if (usName) usName.textContent = user.userName;
    if (usRole) usRole.textContent = user.role;
    if (usAv)   usAv.textContent   = initials;
  }

  /**
   * Check if the current user has a specific permission.
   * @param {string} perm – key from permissions object
   * @returns {boolean}
   */
  function can(perm) {
    const user = get();
    return user ? !!user.permissions[perm] : false;
  }

  /**
   * Check if a menu item is accessible by the current user.
   * @param {string} pageId
   * @returns {boolean}
   */
  function canAccess(pageId) {
    const user = get();
    return user ? user.menuItems.includes(pageId) : false;
  }

  // Public API
  return { init, get, set, clear, can, canAccess };
})();
