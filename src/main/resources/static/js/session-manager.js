/**
 * session-manager.js  –  eReport Analytics  v2.0  (API-driven)
 * ─────────────────────────────────────────────────────────────────────────────
 * Manages the authenticated user session across all pages.
 * All data is fetched from the REST API — zero hard-coded sample data.
 *
 * API endpoints consumed:
 *   POST /api/auth/session          – validate session token → UserSessionDto
 *   GET  /api/users/{userId}/session – load full user + permissions
 *   GET  /api/nav/menus?appId=      – load active menus for the user's app
 *
 * Session object stored in sessionStorage:
 * {
 *   userId      : string,
 *   userName    : string,
 *   role        : string,
 *   appId       : number,
 *   appName     : string,
 *   appColor    : string,
 *   department  : string,
 *   email       : string,
 *   permissions : { canDownload, canPrint, canExport, isAdmin },
 *   menuItems   : [ { pageId, menuLabel, menuIcon, menuLink, menuSection,
 *                     parentId, displayOrder, badgeText } ]
 * }
 *
 * Developer notes:
 *   – Call SessionManager.init() on every page load.
 *   – In development, if the API is unreachable, SessionManager falls back
 *     to MOCK_USER (controlled by CONFIG.devFallback = true).
 *   – Set CONFIG.devFallback = false in production to force real AD/SSO.
 *   – The LOGIN_URL redirect is triggered when no session exists in prod mode.
 */

const SessionManager = (() => {
    'use strict';

    /* ══════════════════════════════════════════════════════════════════════
       CONFIG  —  adjust for each environment
    ══════════════════════════════════════════════════════════════════════ */
    const CONFIG = {
        apiBase:     '/ereport/api',        // Spring Boot context-path + /api
        sessionKey:  'eReport_Session',     // sessionStorage key
        loginUrl:    '/login.html',         // redirect when no session in prod
        devFallback: true,                  // ← set false in production
        sessionTtlMs: 8 * 60 * 60 * 1000,  // 8-hour session lifetime
    };

    /* ══════════════════════════════════════════════════════════════════════
       DEVELOPMENT FALLBACK USER
       Only used when CONFIG.devFallback = true AND the API is unreachable.
    ══════════════════════════════════════════════════════════════════════ */
    const DEV_FALLBACK_USER = {
        userId:     'MSHEHABI',
        userName:   'Mohamed Shehabi',
        role:       'Admin',
        appId:      1,
        appName:    'eTisco',
        appColor:   '#0ea5e9',
        department: 'IT',
        email:      'admin@tisco.bh',
        permissions: {
            canDownload: true,
            canPrint:    true,
            canExport:   true,
            isAdmin:     true,
        },
        menuItems: [],   // populated from API even in fallback mode
        _isFallback: true,
    };

    /* ══════════════════════════════════════════════════════════════════════
       PRIVATE — storage helpers
    ══════════════════════════════════════════════════════════════════════ */
    function _store(userObj) {
        const payload = { ...userObj, _storedAt: Date.now() };
        sessionStorage.setItem(CONFIG.sessionKey, JSON.stringify(payload));
    }

    function _read() {
        const raw = sessionStorage.getItem(CONFIG.sessionKey);
        if (!raw) return null;
        try {
            const obj = JSON.parse(raw);
            // Expire session after TTL
            if (obj._storedAt && (Date.now() - obj._storedAt) > CONFIG.sessionTtlMs) {
                sessionStorage.removeItem(CONFIG.sessionKey);
                return null;
            }
            return obj;
        } catch {
            return null;
        }
    }

    /* ══════════════════════════════════════════════════════════════════════
       PRIVATE — REST helpers
    ══════════════════════════════════════════════════════════════════════ */
    async function _apiGet(path) {
        const res = await fetch(CONFIG.apiBase + path, {
            method:  'GET',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
        });
        if (!res.ok) throw new Error(`API ${res.status}: ${res.statusText}`);
        const json = await res.json();
        if (json.success === false) throw new Error(json.message || 'API error');
        return json.data ?? json;
    }

    /**
     * Load the full user session from:
     *   GET /api/users/{userId}/session
     * Returns a UserDto enriched with permissions from the user's role.
     *
     * Maps to SessionManager's user object shape.
     */
    async function _fetchUserSession(userId) {
        // The UserController's GET /api/users/{id} returns UserDto which
        // already includes permDownload/permPrint/permExport/permIsAdmin
        // resolved from the user's role (see UserService.toDto()).
        const dto = await _apiGet(`/users/${encodeURIComponent(userId)}`);

        return {
            userId:     dto.username,
            userName:   `${dto.firstName} ${dto.lastName}`,
            role:       dto.roleName,
            appId:      dto.appId,
            appName:    dto.appName,
            appColor:   dto.appColor || '#0ea5e9',
            department: dto.department || '',
            email:      dto.email,
            permissions: {
                canDownload: !!dto.permDownload,
                canPrint:    !!dto.permPrint,
                canExport:   !!dto.permExport,
                isAdmin:     !!dto.permIsAdmin,
            },
            menuItems: [],  // filled by _fetchMenus()
        };
    }

    /**
     * Load active menus for the user's application from:
     *   GET /api/nav/menus?appId={appId}
     *
     * Returns array of MenuDto — used to build the sidebar and for
     * SessionManager.canAccess(pageId) checks.
     */
    async function _fetchMenus(appId) {
        const menus = await _apiGet(`/nav/menus?appId=${appId}`);
        // Normalise to the shape MenuManager.build() expects
        return Array.isArray(menus) ? menus.map(m => ({
            pageId:       m.pageId,
            menuLabel:    m.menuLabel,
            menuIcon:     m.menuIcon     || 'fa-circle',
            menuLink:     m.menuLink     || '#',
            menuSection:  m.menuSection  || 'Dashboards',
            parentId:     m.parentId     || null,
            displayOrder: m.displayOrder || 10,
            badgeText:    m.badgeText    || null,
            isActive:     m.isActive     || 'Y',
        })) : [];
    }

    /* ══════════════════════════════════════════════════════════════════════
       PRIVATE — inject user info into the topbar / sidebar
    ══════════════════════════════════════════════════════════════════════ */
    function _injectUserUI(user) {
        const initials = (user.userName || 'SA')
            .split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();

        // Topbar avatar
        const tbAv = document.getElementById('userAvatar');
        if (tbAv) {
            tbAv.textContent  = initials;
            tbAv.title        = `${user.userName}  ·  ${user.role}`;
        }

        // Sidebar strips — populated by MenuManager.buildFooter()
        // but also set here so they're available before MenuManager runs
        const usName = document.getElementById('sidebarUserName');
        const usRole = document.getElementById('sidebarUserRole');
        const usAv   = document.getElementById('sidebarUserAvatar');
        if (usName) usName.textContent = user.userName;
        if (usRole) usRole.textContent = user.role;
        if (usAv)   usAv.textContent   = initials;
    }

    /* ══════════════════════════════════════════════════════════════════════
       PUBLIC API
    ══════════════════════════════════════════════════════════════════════ */

    /**
     * get() — returns the cached session object or null.
     */
    function get() {
        return _read();
    }

    /**
     * set() — manually store a session object (e.g. after AD login redirect).
     */
    function set(userObj) {
        _store(userObj);
    }

    /**
     * clear() — removes the session (logout).
     */
    function clear() {
        sessionStorage.removeItem(CONFIG.sessionKey);
    }

    /**
     * can(perm) — check a single permission key.
     * @param {'canDownload'|'canPrint'|'canExport'|'isAdmin'} perm
     */
    function can(perm) {
        const user = get();
        return user ? !!user.permissions?.[perm] : false;
    }

    /**
     * canAccess(pageId) — check if a menu page is in the user's allowed list.
     * Used by MenuManager to filter the sidebar.
     */
    function canAccess(pageId) {
        const user = get();
        if (!user || !Array.isArray(user.menuItems)) return false;
        return user.menuItems.some(m => m.pageId === pageId);
    }

    /**
     * init() — called once on every page load.
     *
     * Flow:
     *  1. Check sessionStorage cache (valid if within TTL).
     *  2. If cached → inject UI and return user.
     *  3. If not cached → attempt to load from API.
     *  4. On API failure in dev → use DEV_FALLBACK_USER, still try menus.
     *  5. On API failure in prod → redirect to login page.
     *
     * @returns {Promise<object>} resolved user session object
     */
    async function init() {
        // ── 1. Use cached session if still valid ───────────────────────────
        let user = _read();
        if (user && !user._needsRefresh) {
            _injectUserUI(user);
            return user;
        }

        // ── 2. Determine userId to load ────────────────────────────────────
        // In production this would come from a JWT cookie / AD token.
        // For development we read from the cached object or fall back to the
        // mock user id so the API call uses a real DB record if seeded.
        const userId = user?.userId || DEV_FALLBACK_USER.userId;

        try {
            // ── 3. Load user from API ──────────────────────────────────────
            user = await _fetchUserSession(userId);

            // ── 4. Load menus for this user's application ──────────────────
            if (user.appId) {
                try {
                    user.menuItems = await _fetchMenus(user.appId);
                } catch (menuErr) {
                    console.warn('[SessionManager] Menu load failed, nav will be empty:', menuErr);
                    user.menuItems = [];
                }
            }

            _store(user);
            _injectUserUI(user);
            return user;

        } catch (err) {
            console.error('[SessionManager] Session load error:', err);

            if (CONFIG.devFallback) {
                // ── 5a. Dev fallback ───────────────────────────────────────
                console.warn('[SessionManager] Using DEV_FALLBACK_USER (API unreachable).');
                user = { ...DEV_FALLBACK_USER };

                // Still try to load menus even in fallback
                try {
                    user.menuItems = await _fetchMenus(user.appId);
                } catch {
                    user.menuItems = [];
                }

                _store(user);
                _injectUserUI(user);
                return user;
            } else {
                // ── 5b. Production — redirect to login ────────────────────
                console.error('[SessionManager] No valid session. Redirecting to login.');
                window.location.href = CONFIG.loginUrl;
                return null;
            }
        }
    }

    // Public API
    return { init, get, set, clear, can, canAccess };
})();
