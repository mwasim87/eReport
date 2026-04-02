/**
 * ╔══════════════════════════════════════════════════════════════════════════════╗
 * ║  insight-config.js  —  eReport Analytics · Configurable Insight Engine     ║
 * ║  VERSION : 1.0                                                              ║
 * ╠══════════════════════════════════════════════════════════════════════════════╣
 * ║  PURPOSE                                                                    ║
 * ║  Central configuration registry for ALL auto-insight panels in the         ║
 * ║  Home Dashboard. Each section has its own independently configurable        ║
 * ║  insight list. Supports both fromData (auto-derive) and render (manual)    ║
 * ║  modes from auto-insight.js.                                                ║
 * ╠══════════════════════════════════════════════════════════════════════════════╣
 * ║  SECTIONS COVERED                                                           ║
 * ║  1. KPI Cards (per KPI: policies, premium, commission, etc.)               ║
 * ║  2. TISCO Performance (total, new business, renewals)                      ║
 * ║  3. CY vs LY Policies Chart                                                 ║
 * ║  4. Product Performance Chart                                               ║
 * ║  5. Branch Performance Chart                                                ║
 * ║  6. Company Performance Chart                                               ║
 * ║  7. Top 10 Analysis (companies, products, agencies, customers, packages,   ║
 * ║     rsa packages) — per-item insight panels (policies, premium, income)    ║
 * ╠══════════════════════════════════════════════════════════════════════════════╣
 * ║  HOW TO CONFIGURE                                                           ║
 * ║  Each section exposes a `keys` array — these are AutoInsight KPI key       ║
 * ║  strings (e.g. 'YOY', 'MOM', 'YTD', 'BEST_MONTH', etc.).                 ║
 * ║  For render() mode, provide a `buildInsights(ctx)` function instead —     ║
 * ║  it receives a context object with computed values and returns an array    ║
 * ║  of {key, value, note?, unit?, label?} objects.                           ║
 * ║                                                                             ║
 * ║  Mode = 'auto'   → uses AutoInsight.fromData() — keys array controls what ║
 * ║                     KPI cards appear. Pass null to show all auto-derived.  ║
 * ║  Mode = 'manual' → uses AutoInsight.render() — buildInsights(ctx) drives  ║
 * ║                     the cards entirely.                                    ║
 * ║  Mode = 'both'   → renders manual cards first, then auto-derived below.   ║
 * ╚══════════════════════════════════════════════════════════════════════════════╝
 */
(function (global) {
  'use strict';

  /* ══════════════════════════════════════════════════════════════
     §1  HELPER — Filter auto-derived insight keys
     When mode='auto', InsightEngine passes these keys to
     AutoInsight.fromData() via the `filter` option (if supported)
     or post-filters the rendered cards. Set to null to show all.
  ══════════════════════════════════════════════════════════════ */

  /* ══════════════════════════════════════════════════════════════
     §2  KPI SECTION CONFIGS
     One entry per KPI id in KDEFS. Supports mode:'auto' with
     optional keys[] to restrict which insight cards appear.
     Set keys to null to show all auto-derived insights.
  ══════════════════════════════════════════════════════════════ */
  const KPI_INSIGHT_CONFIG = {

    policies: {
      label: 'Policies',
      mode: 'auto',
      // null = auto-derive all. Provide array to restrict/order cards:
      keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'TARGET_ACHIEVEMENT', 'TREND_INDEX']
    },

    premium: {
      label: 'Premium',
      mode: 'auto',
      keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'QUARTERLY_AVG', 'TARGET_ACHIEVEMENT']
    },

    commission: {
      label: 'Commission / Revenue',
      mode: 'auto',
      keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'TREND_INDEX']
    },

    newPolicies: {
      label: 'New Business',
      mode: 'auto',
      keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'ACHIEVEMENT_RATE']
    },

    renewalPolicies: {
      label: 'Renewal Policies',
      mode: 'auto',
      keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'RETENTION_RATE', 'MONTHLY_AVG']
    },

    newPremium: {
      label: 'New Premium',
      mode: 'auto',
      keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG']
    },

    renewalPremium: {
      label: 'Renewal Premium',
      mode: 'auto',
      keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'TREND_INDEX']
    },

    avgPremium: {
      label: 'Average Premium',
      mode: 'auto',
      keys: ['YOY', 'MOM', 'MONTHLY_AVG', 'BEST_MONTH', 'WORST_MONTH', 'MEDIAN']
    },

    netIncome: {
      label: 'Net Income',
      mode: 'auto',
      keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'PROFIT_MARGIN']
    },

    cancellations: {
      label: 'Cancellations',
      mode: 'auto',
      keys: ['YOY', 'MOM', 'YTD', 'WORST_MONTH', 'BEST_MONTH', 'MONTHLY_AVG', 'CANCELLATION_RATE']
    },

    endorsements: {
      label: 'Endorsements',
      mode: 'auto',
      keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG']
    },

    // Fallback for any KPI not explicitly listed above
    _default: {
      mode: 'auto',
      keys: null  // null = show all auto-derived insights
    }
  };

  /* ══════════════════════════════════════════════════════════════
     §3  TISCO PERFORMANCE INSIGHTS CONFIG
     Three sub-sections: overall totals, new business, renewals.
     mode='auto' uses fromData(). mode='manual' uses render().
  ══════════════════════════════════════════════════════════════ */
  const TISCO_INSIGHT_CONFIG = {

    // ── Sub-section: Overall Policies ─────────────────────────
    total: {
      label: 'Overall Policies',
      icon: 'fa-chart-column',
      iconColor: '#0ea5e9',
      mode: 'auto',
      keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'TARGET_ACHIEVEMENT', 'TREND_INDEX']
    },

    // ── Sub-section: New Business ──────────────────────────────
    new: {
      label: 'New Business',
      icon: 'fa-file-plus',
      iconColor: '#9333ea',
      mode: 'auto',
      keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'ACHIEVEMENT_RATE']
    },

    // ── Sub-section: Renewals ──────────────────────────────────
    renewal: {
      label: 'Renewals',
      icon: 'fa-rotate',
      iconColor: '#06b6d4',
      mode: 'auto',
      keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'RETENTION_RATE']
    }
  };

  /* ══════════════════════════════════════════════════════════════
     §4  CY vs LY POLICIES CHART INSIGHTS CONFIG
  ══════════════════════════════════════════════════════════════ */
  const CY_VS_LY_INSIGHT_CONFIG = {
    label: 'Policies Performance',
    mode: 'auto',
    keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'TREND_INDEX', 'CAGR']
  };

  /* ══════════════════════════════════════════════════════════════
     §5  PRODUCT PERFORMANCE INSIGHTS CONFIG
     mode='manual' uses buildInsights(ctx) where ctx = {
       items   : [{name, color, cy, ly}],  sorted desc by cy
       totalCY : number,
       totalLY : number
     }
  ══════════════════════════════════════════════════════════════ */
  const PRODUCT_INSIGHT_CONFIG = {
    label: 'Product Mix',
    mode: 'manual',
    buildInsights(ctx) {
      const { items, totalCY, totalLY } = ctx;
      const best  = items[0];
      const worst = items[items.length - 1];
      const yoy   = totalLY > 0 ? +(((totalCY - totalLY) / totalLY) * 100).toFixed(1) : 0;

      const base = [
        { key: 'YOY',            value: yoy,                                         note: 'All products combined' },
        { key: 'TOTAL',          value: totalCY,                                     note: `CY — all products` },
        { key: 'MONTHLY_AVG',    value: Math.round(totalCY / (items.length || 1)),   note: `Avg per product (${items.length} products)` },
        { key: 'TOP_PERFORMER',  value: best?.cy  || 0,                              note: best?.name  || '—' },
        { key: 'BOTTOM_PERFORMER', value: worst?.cy || 0,                            note: worst?.name || '—' },
      ];

      // Per-product YoY cards
      const perProduct = items.map(it => ({
        key: 'YOY',
        value: +(((it.cy - it.ly) / (it.ly || 1)) * 100).toFixed(1),
        note: it.name
      }));

      return [...base, ...perProduct];
    }
  };

  /* ══════════════════════════════════════════════════════════════
     §6  BRANCH PERFORMANCE INSIGHTS CONFIG
     ctx = { branches:[{name, color, cy, ly}], totalCY, totalLY, m }
  ══════════════════════════════════════════════════════════════ */
  const BRANCH_INSIGHT_CONFIG = {
    label: 'Branch Performance',
    mode: 'manual',
    buildInsights(ctx) {
      const { branches, totalCY, totalLY } = ctx;
      const top    = branches[0];
      const bottom = branches[branches.length - 1];
      const yoy    = totalLY > 0 ? +(((totalCY - totalLY) / totalLY) * 100).toFixed(1) : 0;

      const base = [
        { key: 'YOY',              value: yoy,                                              note: 'All branches combined' },
        { key: 'YTD',              value: totalCY,                                           note: `CY — all branches` },
        { key: 'MONTHLY_AVG',      value: Math.round(totalCY / (branches.length || 1)),     note: `Avg per branch (${branches.length} branches)` },
        { key: 'TOP_PERFORMER',    value: top?.cy    || 0,                                   note: top?.name    || '—' },
        { key: 'BOTTOM_PERFORMER', value: bottom?.cy || 0,                                   note: bottom?.name || '—' },
      ];

      const perBranch = branches.map(b => ({
        key: 'YOY',
        value: +(((b.cy - b.ly) / (b.ly || 1)) * 100).toFixed(1),
        note: b.name
      }));

      return [...base, ...perBranch];
    }
  };

  /* ══════════════════════════════════════════════════════════════
     §7  COMPANY PERFORMANCE INSIGHTS CONFIG
     ctx = { companies:[{name, color, cy, ly, cyP, lyP}],
             totalCY, totalLY, totalPremCY }
  ══════════════════════════════════════════════════════════════ */
  const COMPANY_INSIGHT_CONFIG = {
    label: 'Company Performance',
    mode: 'manual',
    buildInsights(ctx) {
      const { companies, totalCY, totalLY, totalPremCY } = ctx;
      const top    = companies[0];
      const bottom = companies[companies.length - 1];
      const yoy    = totalLY > 0 ? +(((totalCY - totalLY) / totalLY) * 100).toFixed(1) : 0;

      const base = [
        { key: 'YOY',              value: yoy,                                                note: 'All companies combined' },
        { key: 'TOTAL',            value: totalCY,                                             note: `CY — total policies` },
        { key: 'GRAND_TOTAL',      value: totalPremCY,                                         note: `CY — total premium`, unit: 'BD' },
        { key: 'MONTHLY_AVG',      value: Math.round(totalCY / (companies.length || 1)),       note: `Avg per company (${companies.length} companies)` },
        { key: 'TOP_PERFORMER',    value: top?.cy    || 0,                                     note: top?.name    || '—' },
        { key: 'BOTTOM_PERFORMER', value: bottom?.cy || 0,                                     note: bottom?.name || '—' },
      ];

      const perCompany = companies.map(co => ({
        key: 'YOY',
        value: +(((co.cy - co.ly) / (co.ly || 1)) * 100).toFixed(1),
        note: co.name
      }));

      return [...base, ...perCompany];
    }
  };

  /* ══════════════════════════════════════════════════════════════
     §8  TOP 10 ANALYSIS INSIGHT CONFIGS
     Each card has 3 sub-sections: policies, premium, income.
     mode='auto' uses fromData(). mode='manual' uses render().
     For 'auto', `keys` restricts which insight cards appear.
  ══════════════════════════════════════════════════════════════ */
  const TOP10_INSIGHT_CONFIG = {

    // ── Top Companies ──────────────────────────────────────────
    companies: {
      label: 'Top Companies',
      policies: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'TREND_INDEX']
      },
      premium: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'QUARTERLY_AVG']
      },
      income: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'PROFIT_MARGIN']
      }
    },

    // ── Top Products ───────────────────────────────────────────
    products: {
      label: 'Top Products',
      policies: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG']
      },
      premium: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'QUARTERLY_AVG']
      },
      income: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG']
      }
    },

    // ── Top Agencies ───────────────────────────────────────────
    agencies: {
      label: 'Top Agencies',
      policies: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'TREND_INDEX']
      },
      premium: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG']
      },
      income: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'COMMISSION_RATE']
      }
    },

    // ── Top Customers ──────────────────────────────────────────
    customers: {
      label: 'Top Customers',
      policies: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'RETENTION_RATE']
      },
      premium: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'CLVR']
      },
      income: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG']
      }
    },

    // ── Top Packages ───────────────────────────────────────────
    packages: {
      label: 'Top Packages',
      policies: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'MARKET_SHARE']
      },
      premium: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'AVG_REVENUE_PER_UNIT']
      },
      income: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG']
      }
    },

    // ── Top RSA Packages ───────────────────────────────────────
    rsa: {
      label: 'Top RSA Packages',
      policies: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG', 'MARKET_SHARE']
      },
      premium: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG']
      },
      income: {
        mode: 'auto',
        keys: ['YOY', 'MOM', 'YTD', 'BEST_MONTH', 'WORST_MONTH', 'MONTHLY_AVG']
      }
    },

    // ── Fallback for unmapped card IDs ─────────────────────────
    _default: {
      policies: { mode: 'auto', keys: null },
      premium:  { mode: 'auto', keys: null },
      income:   { mode: 'auto', keys: null }
    }
  };

  /* ══════════════════════════════════════════════════════════════
     §9  INSIGHT ENGINE — Public API
     InsightEngine.renderKPI(kpiId, containerId, dataOpts)
     InsightEngine.renderTisco(subSection, containerId, dataOpts)
     InsightEngine.renderCyVsLy(containerId, dataOpts)
     InsightEngine.renderProduct(containerId, ctx)
     InsightEngine.renderBranch(containerId, ctx)
     InsightEngine.renderCompany(containerId, ctx)
     InsightEngine.renderTop10(cardId, metric, containerId, dataOpts)
  ══════════════════════════════════════════════════════════════ */

  /**
   * Core renderer — resolves config, picks mode, calls AutoInsight.
   * @param {string} containerId  - DOM id to render into
   * @param {object} cfg          - Config object {mode, keys?, buildInsights?}
   * @param {object} dataOpts     - AutoInsight.fromData() opts (mode=auto)
   * @param {object} ctx          - Context for buildInsights (mode=manual)
   */
  function _render(containerId, cfg, dataOpts, ctx) {
    if (typeof AutoInsight === 'undefined') {
      const el = document.getElementById(containerId);
      if (el) el.innerHTML = `<div style="padding:28px;text-align:center;color:var(--muted);font-size:12px">
        <i class="fa-solid fa-triangle-exclamation" style="font-size:1.6rem;opacity:.35;display:block;margin-bottom:10px"></i>
        auto-insight.js is not loaded.
      </div>`;
      return;
    }

    const mode = (cfg && cfg.mode) || 'auto';

    if (mode === 'auto') {
      AutoInsight.fromData(containerId, dataOpts);
    } else if (mode === 'manual') {
      const insights = cfg.buildInsights(ctx);
      AutoInsight.render(containerId, insights);
    } else if (mode === 'both') {
      // Render manual cards first, then auto-derived
      const insights = cfg.buildInsights(ctx);
      AutoInsight.render(containerId, insights);
      // Auto append — create a sub-container
      const subId = containerId + '_auto';
      const el = document.getElementById(containerId);
      if (el) {
        const sub = document.createElement('div');
        sub.id = subId;
        el.appendChild(sub);
        AutoInsight.fromData(subId, dataOpts);
      }
    }
  }

  const InsightEngine = {

    /* ── 1. KPI Side Panel Insights ── */
    renderKPI(kpiId, containerId, dataOpts) {
      const cfg = KPI_INSIGHT_CONFIG[kpiId] || KPI_INSIGHT_CONFIG._default;
      _render(containerId, cfg, dataOpts, null);
    },

    /* ── 2. TISCO Performance Insights ── */
    renderTisco(subSection, containerId, dataOpts) {
      const cfg = TISCO_INSIGHT_CONFIG[subSection] || { mode: 'auto', keys: null };
      _render(containerId, cfg, dataOpts, null);
    },

    /* ── 3. CY vs LY Policies Chart Insights ── */
    renderCyVsLy(containerId, dataOpts) {
      _render(containerId, CY_VS_LY_INSIGHT_CONFIG, dataOpts, null);
    },

    /* ── 4. Product Performance Insights ── */
    renderProduct(containerId, ctx) {
      _render(containerId, PRODUCT_INSIGHT_CONFIG, null, ctx);
    },

    /* ── 5. Branch Performance Insights ── */
    renderBranch(containerId, ctx) {
      _render(containerId, BRANCH_INSIGHT_CONFIG, null, ctx);
    },

    /* ── 6. Company Performance Insights ── */
    renderCompany(containerId, ctx) {
      _render(containerId, COMPANY_INSIGHT_CONFIG, null, ctx);
    },

    /* ── 7. Top 10 Analysis Insights ── */
    renderTop10(cardId, metric, containerId, dataOpts) {
      // Normalise cardId: 'companies', 'products', 'agencies', 'customers', 'packages', 'rsa'
      // Also accepts the raw card.id values from TOP10_CONFIG
      const normalMap = {
        companies: 'companies', company: 'companies',
        products: 'products', product: 'products',
        agencies: 'agencies', agency: 'agencies',
        customers: 'customers', customer: 'customers',
        packages: 'packages', package: 'packages',
        rsa: 'rsa', 'rsa-packages': 'rsa', rsaPackages: 'rsa'
      };
      const normId = normalMap[cardId] || cardId;
      const cardCfg = TOP10_INSIGHT_CONFIG[normId] || TOP10_INSIGHT_CONFIG._default;
      // metric: 'policies' | 'premium' | 'income'
      const metricKey = metric === 'income' ? 'income' : metric === 'premium' ? 'premium' : 'policies';
      const cfg = cardCfg[metricKey] || { mode: 'auto', keys: null };
      _render(containerId, cfg, dataOpts, null);
    },

    /* ── Config accessors (for runtime editing) ── */
    config: {
      kpi:        KPI_INSIGHT_CONFIG,
      tisco:      TISCO_INSIGHT_CONFIG,
      cyVsLy:     CY_VS_LY_INSIGHT_CONFIG,
      product:    PRODUCT_INSIGHT_CONFIG,
      branch:     BRANCH_INSIGHT_CONFIG,
      company:    COMPANY_INSIGHT_CONFIG,
      top10:      TOP10_INSIGHT_CONFIG
    }
  };

  global.InsightEngine = InsightEngine;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = InsightEngine;
  }

}(typeof window !== 'undefined' ? window : this));
