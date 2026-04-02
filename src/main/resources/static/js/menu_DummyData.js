/**
 * menu.js  –  eReport Analytics
 * ─────────────────────────────────────
 * Generates the sidebar navigation dynamically based on user permissions.
 * Called by the template after SessionManager.init().
 *
 * Developer notes:
 *   - MENU_CONFIG defines all possible menu items and their required pageId.
 *   - Items are filtered against SessionManager.canAccess(pageId).
 *   - Sections with no visible items are hidden automatically.
 *   - Active page is determined by the data-page attribute on <body>.
 *   - Call MenuManager.build() once per page load.
 *   - Call MenuManager.setActive(pageId) when switching pages (SPA mode).
 *
 * Active-bar fix notes:
 *   The active indicator bar uses a ::before pseudo-element with
 *   position:absolute. For it to render correctly the .nav-link element
 *   MUST have position:relative and must NOT be inside an overflow:hidden
 *   ancestor that clips the left edge. The layout.css rule should be:
 *
 *     .nav-link {
 *       position: relative;   ← required for ::before anchor
 *       overflow: visible;    ← do NOT set overflow:hidden here
 *     }
 *     .nav-link.active::before,
 *     .nav-link:hover::before {
 *       content: '';
 *       position: absolute;
 *       left: 0;
 *       top: 7px;
 *       bottom: 7px;
 *       width: 4px;
 *       background: var(--accent);
 *       border-radius: 0 2px 2px 0;
 *     }
 */

const MenuManager = (() => {

  /**
   * Full menu configuration.
   * Each item: { pageId, label, icon, section, badge (optional) }
   * Sections group items under headings in the sidebar.
   */
  const MENU_CONFIG = [
    // ── DASHBOARDS ──
    { section: 'Dashboards', pageId: 'home', label: 'Home', icon: 'fa-house', link: 'home-dashboard.html' },
    { section: 'Dashboards', pageId: 'staff', label: 'Staff', icon: 'fa-users', link: 'staff-dashboard.html' },
    { section: 'Dashboards', pageId: 'products', label: 'Products', icon: 'fa-shield-halved', link: 'products-dashboard.html' },
    { section: 'Dashboards', pageId: 'branches', label: 'Branches', icon: 'fa-code-branch', link: 'branches-dashboard.html' },
    { section: 'Dashboards', pageId: 'partners', label: 'Partners', icon: 'fa-handshake', link: 'partners-dashboard.html' },
    { section: 'Dashboards', pageId: 'application', label: 'Application', icon: 'fa-mobile-screen', link: 'application-dashboard.html' },
    { section: 'Dashboards', pageId: 'payments', label: 'Payments', icon: 'fa-credit-card', link: 'payments-dashboard.html' },
    { section: 'Dashboards', pageId: 'board', label: 'Board', icon: 'fa-chart-pie', link: 'board-dashboard.html' },

    // ── REPORTS ──
    { section: 'Reports', pageId: 'budget', label: 'Budget', icon: 'fa-wallet', link: 'budget-dashboard.html' },
    { section: 'Reports', pageId: 'campaign', label: 'Campaigns', icon: 'fa-bullhorn', link: 'campaign-dashboard.html', badge: 'New' },

    // ── ANALYTICS ──
    { section: 'Analytics', pageId: 'budget', label: 'Budget', icon: 'fa-wallet', link: 'budget-dashboard.html' },
    { section: 'Analytics', pageId: 'campaign', label: 'Campaigns', icon: 'fa-bullhorn', link: 'campaign-dashboard.html', badge: 'New' },

    // ── ADMIN ──
    {
      section: 'Admin', pageId: 'settings-users', label: 'Settings', icon: 'fa-gear',
      children: [
        { section: 'Admin', pageId: 'setting-menus', label: 'Menu Master', icon: 'fa-bars', link: 'setting-menus.html' },
        { section: 'Admin', pageId: 'settings-users', label: 'User Master', icon: 'fa-user-gear', link: 'settings-users.html' },
        { section: 'Admin', pageId: 'settings-roles', label: 'Roles & Access', icon: 'fa-lock', link: 'settings-roles.html' },
        { section: 'Admin', pageId: 'settings-system', label: 'System Monitor', icon: 'fa-server', link: 'settings-system.html' }
      ]
    }
  ];

  /**
   * Build the sidebar menu, filtering by user permissions.
   * @param {string} containerId – ID of the <ul> element to populate
   * @param {string} activePageId – the current page ID
   */
  function build(containerId = 'menuContainer', activePageId = '') {
    const user = SessionManager.get();
    const container = document.getElementById(containerId);
    if (!container || !user) return;

    // Group items by section, filtered by permission
    const sections = {};
    MENU_CONFIG.forEach(item => {
      if (!SessionManager.canAccess(item.pageId)) return; // RBAC filter
      if (!sections[item.section]) sections[item.section] = [];
      sections[item.section].push(item);
    });

    // Build HTML
    let html = '';
    Object.entries(sections).forEach(([sectionName, items]) => {
      // Section heading
      html += `<li class="nav-section">${sectionName}</li>`;
      items.forEach(item => {
        /* Use trimmed class string — avoids "nav-link  active" double-space
           which can break CSS selector matching in some engines            */
        const isActive    = item.pageId === activePageId;
        const activeClass = isActive ? ' active' : '';
        const activeAttr  = isActive ? ' aria-current="page"' : '';
        const badge = item.badge ? `<span class="nav-badge">${item.badge}</span>` : '';

        // ── ITEM WITH SUBMENU ──
        if (item.children) {
          /* A parent is "active" if any child matches the current page */
          const anyChildActive = item.children.some(c => c.pageId === activePageId);
          const parentActiveClass = anyChildActive ? ' active' : '';

          html += `
      <li class="nav-item nav-parent${parentActiveClass ? ' open' : ''}">
        <a class="nav-link${parentActiveClass}" href="javascript:void(0)"${anyChildActive ? ' aria-current="page"' : ''}>
          <i class="fa-solid ${item.icon} nav-icon"></i>
          <span class="nav-label">${item.label}</span>
          <i class="fa-solid fa-chevron-down nav-caret"></i>
        </a>
        <ul class="nav-submenu">`;

          item.children.forEach(child => {
            if (!SessionManager.canAccess(child.pageId)) return;
            const childActive      = child.pageId === activePageId;
            const childActiveClass = childActive ? ' active' : '';
            const childActiveAttr  = childActive ? ' aria-current="page"' : '';

            html += `
        <li>
          <a class="nav-link sub${childActiveClass}"
             href="${child.link}"
             data-page="${child.pageId}"${childActiveAttr}
             data-tippy-content="${child.label}"
             data-tippy-placement="right">
            <i class="fa-solid ${child.icon} nav-icon"></i>
            <span class="nav-label">${child.label}</span>
          </a>
        </li>`;
          });

          html += `</ul></li>`;
        }

        // ── NORMAL MENU ITEM ──
        else {
          html += `
          <li class="nav-item">
            <a class="nav-link${activeClass}" href="${item.link}"
               data-page="${item.pageId}"${activeAttr}
               data-tippy-content="${item.label}" data-tippy-placement="right">
              <i class="fa-solid ${item.icon} nav-icon"></i>
              <span class="nav-label">${item.label}</span>
              ${badge}
            </a>
          </li>`;
        }
      });
    });

    container.innerHTML = html;

    /* ── Post-render: force active bar repaint ──────────────────────────────
       Some browsers do not re-evaluate ::before on dynamically inserted nodes.
       Toggling a micro-class forces a style recalc without visual flicker.   */
    requestAnimationFrame(() => {
      container.querySelectorAll('.nav-link.active').forEach(el => {
        el.classList.remove('active');
        void el.offsetWidth; // trigger reflow
        el.classList.add('active');
      });
    });
  }

  /**
   * Build the sidebar footer (user strip).
   * @param {string} footerId – ID of the footer container element
   */
  function buildFooter(footerId = 'menuFooterContainer') {
    const user = SessionManager.get();
    const container = document.getElementById(footerId);
    if (!container || !user) return;

    const initials = user.userName
      .split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();

    container.innerHTML = `
      <div class="user-strip" data-tippy-content="Profile settings">
        <div class="us-avatar" id="sidebarUserAvatar">${initials}</div>
        <div class="us-info">
          <div class="us-name" id="sidebarUserName">${user.userName}</div>
          <div class="us-role" id="sidebarUserRole">${user.role}</div>
        </div>
        <div class="us-icon">
        <i class="fa-solid fa-right-from-bracket" onclick="SessionManager.clear();window.location.reload();"
           data-tippy-content="Logout"></i>
        </div>   
      </div>`;
  }

  /**
   * Mark a nav link as active by pageId (SPA mode / dynamic tab switching).
   * Also forces a ::before repaint so the active indicator bar appears.
   * @param {string} pageId
   */
  function setActive(pageId) {
    document.querySelectorAll('.nav-link').forEach(el => {
      const shouldBeActive = el.dataset.page === pageId;
      el.classList.toggle('active', shouldBeActive);
      if (shouldBeActive) {
        el.setAttribute('aria-current', 'page');
        /* Force pseudo-element repaint */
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
