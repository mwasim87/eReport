/**
 * menu.js  –  eReport Analytics  v2.0  (API-driven)
 * ─────────────────────────────────────────────────────────────────────────────
 * Generates the sidebar navigation dynamically from the REST API.
 * Zero hard-coded menu items — every item comes from:
 *   GET /api/nav/menus?appId={appId}
 *
 * The API returns MenuDto[] which is already filtered and ordered by the
 * backend (active menus only, ordered by menuSection + displayOrder).
 * MenuManager then:
 *   1. Groups items by menuSection.
 *   2. Builds parent/child hierarchy using parentId.
 *   3. Filters by SessionManager.canAccess(pageId) for per-user RBAC.
 *   4. Marks the active page using data-page on <body>.
 *   5. Builds the sidebar footer user strip.
 *
 * API endpoint consumed:
 *   GET /api/nav/menus?appId=          → List<MenuDto>   (active menus)
 *
 * MenuDto shape (from backend):
 * {
 *   pageId, menuLabel, menuIcon, menuLink, menuSection,
 *   parentId, displayOrder, badgeText, isActive
 * }
 *
 * Developer notes:
 *   – build() is async and returns a Promise. Await it or call without await
 *     for fire-and-forget (renders when ready).
 *   – build() reads the user's appId from SessionManager.get().appId.
 *   – If the API call fails it logs the error and renders an empty nav.
 *   – setActive(pageId) can be called to re-mark the active link without
 *     a full rebuild (useful for SPA tab switching).
 *
 * CSS requirements (identical to home-dashboard.html layout.css):
 *   .nav-link   { position: relative; overflow: visible; }
 *   .nav-link.active::before {
 *     content: ''; position: absolute;
 *     left: 0; top: 7px; bottom: 7px;
 *     width: 4px; background: var(--accent);
 *     border-radius: 0 2px 2px 0;
 *   }
 */

const MenuManager = (() => {
    'use strict';

    const API_BASE = '/ereport/api';

    /* ══════════════════════════════════════════════════════════════════════
       PRIVATE — fetch menu items from API
    ══════════════════════════════════════════════════════════════════════ */
    async function _fetchMenuItems(appId) {
        const res = await fetch(`${API_BASE}/nav/menus?appId=${appId}`, {
            method:  'GET',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
        });
        if (!res.ok) throw new Error(`Menu API ${res.status}: ${res.statusText}`);
        const json = await res.json();
        if (json.success === false) throw new Error(json.message || 'Menu API error');
        return Array.isArray(json.data) ? json.data : [];
    }

    /* ══════════════════════════════════════════════════════════════════════
       PRIVATE — build hierarchy from flat list
       Returns { roots: [], byId: Map }
       Root items have parentId = null.
    ══════════════════════════════════════════════════════════════════════ */
    function _buildHierarchy(items) {
        const byId  = new Map(items.map(m => [m.menuId ?? m.pageId, { ...m, children: [] }]));
        const roots = [];

        items.forEach(m => {
            const node = byId.get(m.menuId ?? m.pageId);
            if (m.parentId && byId.has(m.parentId)) {
                byId.get(m.parentId).children.push(node);
            } else {
                roots.push(node);
            }
        });

        return { roots, byId };
    }

    /* ══════════════════════════════════════════════════════════════════════
       PRIVATE — render a single menu item <li> (possibly with submenu)
    ══════════════════════════════════════════════════════════════════════ */
    function _renderItem(item, activePageId) {
        const isActive    = item.pageId === activePageId;
        const activeClass = isActive ? ' active' : '';
        const activeAttr  = isActive ? ' aria-current="page"' : '';
        const badge       = item.badgeText
            ? `<span class="nav-badge">${item.badgeText}</span>` : '';

        // ── Item WITH children (submenu) ──────────────────────────────────
        if (item.children && item.children.length > 0) {
            const anyChildActive = item.children.some(c => c.pageId === activePageId);
            const parentActive   = anyChildActive ? ' active' : '';
            const openClass      = anyChildActive ? ' open'   : '';

            const childrenHtml = item.children
                .filter(child => SessionManager.canAccess(child.pageId))
                .map(child => {
                    const cActive    = child.pageId === activePageId;
                    const cClass     = cActive ? ' active' : '';
                    const cAttr      = cActive ? ' aria-current="page"' : '';
                    const cBadge     = child.badgeText
                        ? `<span class="nav-badge">${child.badgeText}</span>` : '';
                    return `
                    <li>
                      <a class="nav-link sub${cClass}"
                         href="${child.menuLink || '#'}"
                         data-page="${child.pageId}"${cAttr}>
                        <i class="fa-solid ${child.menuIcon || 'fa-circle'} nav-icon"></i>
                        <span class="nav-label">${child.menuLabel}</span>
                        ${cBadge}
                      </a>
                    </li>`;
                }).join('');

            if (!childrenHtml) return ''; // all children filtered out

            return `
            <li class="nav-item nav-parent${openClass}">
              <a class="nav-link${parentActive}" href="javascript:void(0)"${anyChildActive ? ' aria-current="page"' : ''}>
                <i class="fa-solid ${item.menuIcon || 'fa-circle'} nav-icon"></i>
                <span class="nav-label">${item.menuLabel}</span>
                <i class="fa-solid fa-chevron-down nav-caret"></i>
              </a>
              <ul class="nav-submenu">${childrenHtml}</ul>
            </li>`;
        }

        // ── Normal item ───────────────────────────────────────────────────
        return `
        <li class="nav-item">
          <a class="nav-link${activeClass}"
             href="${item.menuLink || '#'}"
             data-page="${item.pageId}"${activeAttr}>
            <i class="fa-solid ${item.menuIcon || 'fa-circle'} nav-icon"></i>
            <span class="nav-label">${item.menuLabel}</span>
            ${badge}
          </a>
        </li>`;
    }

    /* ══════════════════════════════════════════════════════════════════════
       PRIVATE — force active-bar repaint after DOM insertion
    ══════════════════════════════════════════════════════════════════════ */
    function _repaintActive(container) {
        requestAnimationFrame(() => {
            container.querySelectorAll('.nav-link.active').forEach(el => {
                el.classList.remove('active');
                void el.offsetWidth;
                el.classList.add('active');
            });
        });
    }

    /* ══════════════════════════════════════════════════════════════════════
       PRIVATE — expand the active parent submenu on load
    ══════════════════════════════════════════════════════════════════════ */
    function _expandActiveParent(container) {
        container.querySelectorAll('.nav-parent.open').forEach(parent => {
            const sub = parent.querySelector('.nav-submenu');
            if (sub) sub.style.maxHeight = sub.scrollHeight + 'px';
        });
    }

    /* ══════════════════════════════════════════════════════════════════════
       PRIVATE — wire submenu click-toggle
    ══════════════════════════════════════════════════════════════════════ */
    function _wireSubmenus(container) {
        container.addEventListener('click', e => {
            const parentItem = e.target.closest('.nav-parent');
            if (!parentItem) return;
            const link = e.target.closest('a.nav-link');
            if (!link || link.classList.contains('sub')) return; // child click passthrough

            const wasOpen = parentItem.classList.contains('open');
            // Close all open parents
            container.querySelectorAll('.nav-parent.open').forEach(p => {
                p.classList.remove('open');
                const s = p.querySelector('.nav-submenu');
                if (s) s.style.maxHeight = null;
            });
            // Toggle this one
            if (!wasOpen) {
                parentItem.classList.add('open');
                const sub = parentItem.querySelector('.nav-submenu');
                if (sub) sub.style.maxHeight = sub.scrollHeight + 'px';
            }
        });
    }

    /* ══════════════════════════════════════════════════════════════════════
       PUBLIC — build(containerId, activePageId)
       Async — fetches menus from API then renders the sidebar.
    ══════════════════════════════════════════════════════════════════════ */
    async function build(containerId = 'menuContainer', activePageId = '') {
        const container = document.getElementById(containerId);
        if (!container) return;

        // Resolve activePageId from <body data-page="..."> if not passed
        if (!activePageId) {
            activePageId = document.body.dataset.page || '';
        }

        const user = SessionManager.get();
        if (!user) {
            container.innerHTML = '';
            return;
        }

        // Show loading skeleton in sidebar while fetching
        container.innerHTML = `
            <li class="nav-item" style="padding:10px 16px">
              <div style="height:10px;width:70%;border-radius:4px;background:rgba(255,255,255,.1);animation:shimmer 1.4s infinite"></div>
            </li>`.repeat(5);

        let items = [];
        try {
            items = await _fetchMenuItems(user.appId);
        } catch (err) {
            console.error('[MenuManager] Failed to fetch menus:', err);
            // Use menuItems from session cache as fallback
            items = user.menuItems || [];
        }

        // Persist menu list in session (so canAccess() works offline)
        if (items.length > 0) {
            const updated = { ...user, menuItems: items };
            SessionManager.set(updated);
        }

        // Filter by user permissions
        const allowed = items.filter(m => SessionManager.canAccess(m.pageId));

        // Build id→node hierarchy
        const { roots } = _buildHierarchy(allowed);

        // Group root items by section
        const sections = new Map();
        roots.forEach(item => {
            const sec = item.menuSection || 'Main';
            if (!sections.has(sec)) sections.set(sec, []);
            sections.get(sec).push(item);
        });

        // Render HTML
        let html = '';
        sections.forEach((sectionItems, sectionName) => {
            const visibleItems = sectionItems
                .map(item => _renderItem(item, activePageId))
                .filter(Boolean);
            if (!visibleItems.length) return;
            html += `<li class="nav-section">${sectionName}</li>`;
            html += visibleItems.join('');
        });

        container.innerHTML = html || `
            <li style="padding:12px 16px;font-size:10.5px;color:rgba(255,255,255,.3)">
              No menus available
            </li>`;

        _repaintActive(container);
        _expandActiveParent(container);
        _wireSubmenus(container);
    }

    /* ══════════════════════════════════════════════════════════════════════
       PUBLIC — buildFooter(footerId)
       Renders the sidebar footer user strip.
       Reads from SessionManager.get() — no extra API call.
    ══════════════════════════════════════════════════════════════════════ */
    function buildFooter(footerId = 'menuFooterContainer') {
        const container = document.getElementById(footerId);
        if (!container) return;

        const user = SessionManager.get();
        if (!user) {
            container.innerHTML = '';
            return;
        }

        const initials = (user.userName || 'SA')
            .split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();

        container.innerHTML = `
          <div class="user-strip">
            <div class="us-avatar" id="sidebarUserAvatar">${initials}</div>
            <div class="us-info">
              <div class="us-name" id="sidebarUserName">${user.userName}</div>
              <div class="us-role" id="sidebarUserRole">${user.role}</div>
            </div>
            <div class="us-icon">
              <i class="fa-solid fa-right-from-bracket"
                 title="Logout"
                 style="cursor:pointer;opacity:.6;transition:opacity .15s"
                 onmouseenter="this.style.opacity=1"
                 onmouseleave="this.style.opacity=.6"
                 onclick="SessionManager.clear();window.location.href='/login.html'">
              </i>
            </div>
          </div>`;
    }

    /* ══════════════════════════════════════════════════════════════════════
       PUBLIC — setActive(pageId)
       Re-marks a nav link as active without a full rebuild.
       Used by SPA pages when switching tabs.
    ══════════════════════════════════════════════════════════════════════ */
    function setActive(pageId) {
        document.querySelectorAll('.nav-link').forEach(el => {
            const active = el.dataset.page === pageId;
            el.classList.toggle('active', active);
            if (active) {
                el.setAttribute('aria-current', 'page');
                // Force ::before repaint
                el.classList.remove('active');
                void el.offsetWidth;
                el.classList.add('active');
            } else {
                el.removeAttribute('aria-current');
            }
        });
    }

    // Public API
    return { build, buildFooter, setActive };
})();
