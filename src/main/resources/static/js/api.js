/**
 * api.js  –  eReport Analytics
 * ──────────────────────────────────────────
 * Centralised API helper.
 * • Tries the real REST endpoint first.
 * • Falls back to built-in sample data if the API is unreachable
 *   or returns a non-200 response (network error, 5xx, etc.).
 *
 * Developer notes:
 *   - BASE_URL   → change to your Spring Boot API base URL.
 *   - TIMEOUT_MS → request timeout in milliseconds.
 *   - All functions return a Promise that always resolves (never rejects).
 *   - The resolved value shape: { data: <any>, source: 'api' | 'sample' }
 *   - Check `source` if you want to show a "sample data" banner.
 *   - Sample data mirrors the DB schema defined in ddl.sql / dml.sql.
 */

const ApiService = (() => {

  /* ── Configuration ── */
  const BASE_URL   = '/api/v1';   // Change to real Spring Boot base URL
  const TIMEOUT_MS = 8000;        // 8 second timeout

  /* ── Helper: fetch with timeout ── */
  function fetchWithTimeout(url, options = {}) {
    const ctrl  = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    return fetch(url, { ...options, signal: ctrl.signal })
      .finally(() => clearTimeout(timer));
  }

  /**
   * Generic GET request.
   * @param {string} endpoint  – e.g. '/dashboard/kpi'
   * @param {object} params    – query parameters object
   * @param {any}    fallback  – sample data to return if API fails
   * @returns {Promise<{data, source}>}
   */
  async function get(endpoint, params = {}, fallback = null) {
    const url = new URL(BASE_URL + endpoint, window.location.origin);
    Object.entries(params).forEach(([k,v]) => url.searchParams.set(k, v));

    try {
      const res = await fetchWithTimeout(url.toString());
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return { data, source: 'api' };
    } catch (err) {
      // API failed – use sample data silently
      console.warn(`[ApiService] ${endpoint} failed (${err.message}), using sample data.`);
      return { data: fallback, source: 'sample' };
    }
  }

  /* ══════════════════════════════════════════════════════════════
     SAMPLE DATA  –  mirrors the Oracle DB tables in ddl.sql
     All monetary values in BHD (Bahraini Dinar).
  ══════════════════════════════════════════════════════════════ */

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const CY = 2026, LY = 2025;

  /* ── Random helper ── */
  function rng(seed) {
    let s = seed;
    return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 4294967296; };
  }

  /* ─── HOME DASHBOARD KPIs ─── */
  const SAMPLE_HOME_KPI = {
    year: CY, month: 3,
    policies:      { cy: 9840,  ly: 8950,  target: 10000 },
    premium:       { cy: 485000,ly: 441000, target: 500000 },
    income:        { cy: 54200, ly: 48800,  target: 58000 },
    renewals:      { cy: 6210,  ly: 5780,   target: 6500 },
    rsa:           { cy: 1820,  ly: 1640,   target: 1800 },
    lapse:         { cy: 412,   ly: 388,    target: 400 },
    cancellations: { cy: 198,   ly: 221,    target: 200 },
    endorsements:  { cy: 1340,  ly: 1210,   target: 1400 },
    inForce:       { cy: 28400, ly: 26900,  target: 30000 }
  };

  /* Monthly trend data for home dashboard charts */
  const SAMPLE_HOME_MONTHLY = MONTHS.map((m, i) => {
    const r = rng(i * 31);
    return {
      month: m,
      cy_policies: Math.round(800 + r() * 300),
      ly_policies: Math.round(750 + r() * 280),
      cy_premium:  Math.round(38000 + r() * 12000),
      ly_premium:  Math.round(35000 + r() * 11000),
      cy_income:   Math.round(4200 + r() * 1400),
      ly_income:   Math.round(3900 + r() * 1300),
    };
  });

  /* ─── STAFF DATA ─── */
  const STAFF_NAMES = [
    {name:'Ahmed Al Mannai', dept:'Motor',    designation:'Senior Agent',   manager:'Khalid Hasan',   badge:'MotorBadge'},
    {name:'Sara Yousuf',     dept:'Medical',  designation:'Agent',          manager:'Fatima Ali',     badge:'MedBadge'},
    {name:'Omar Khalil',     dept:'Motor',    designation:'Agent',          manager:'Khalid Hasan',   badge:'MotorBadge'},
    {name:'Fatima Al Zayed', dept:'Travel',   designation:'Senior Agent',   manager:'Hassan Mirza',   badge:'TravelBadge'},
    {name:'Hassan Mirza',    dept:'Medical',  designation:'Team Leader',    manager:'CEO',            badge:'LeaderBadge'},
    {name:'Noura Al Dosari', dept:'Motor',    designation:'Agent',          manager:'Khalid Hasan',   badge:'MotorBadge'},
    {name:'Khalid Hasan',    dept:'Motor',    designation:'Team Leader',    manager:'CEO',            badge:'LeaderBadge'},
    {name:'Aisha Rashid',    dept:'Travel',   designation:'Agent',          manager:'Hassan Mirza',   badge:'TravelBadge'},
    {name:'Yusuf Al Baker',  dept:'Medical',  designation:'Agent',          manager:'Fatima Ali',     badge:'MedBadge'},
    {name:'Fatima Ali',      dept:'Medical',  designation:'Team Leader',    manager:'CEO',            badge:'LeaderBadge'},
    {name:'Mariam Isa',      dept:'Motor',    designation:'Agent',          manager:'Khalid Hasan',   badge:'MotorBadge'},
    {name:'Jassim Al Harbi', dept:'Travel',   designation:'Senior Agent',   manager:'Hassan Mirza',   badge:'TravelBadge'},
  ];

  const SAMPLE_STAFF = STAFF_NAMES.map((s, i) => {
    const r = rng(i * 7919);
    const tgt = Math.round(80 + r() * 60);
    const ach = Math.round(tgt * (0.7 + r() * 0.6));
    return {
      id: i + 1, ...s,
      target: tgt, achieved: ach,
      pct: Math.round((ach / tgt) * 100),
      premium: Math.round(ach * 850),
      incentive: Math.round(ach * 12.5)
    };
  });

  /* ─── PRODUCTS DATA ─── */
  const PRODUCTS = ['Motor Comprehensive','Motor Third Party','Medical Insurance','Travel Insurance','Marine Cargo','Fire & Property','Personal Accident'];
  const SAMPLE_PRODUCTS = PRODUCTS.map((p, i) => {
    const r = rng(i * 4567);
    return {
      id: i + 1, name: p,
      cy_policies: Math.round(1200 + r() * 4000),
      ly_policies: Math.round(1100 + r() * 3700),
      cy_premium:  Math.round(45000 + r() * 180000),
      ly_premium:  Math.round(40000 + r() * 165000),
      cy_income:   Math.round(5000 + r() * 20000),
      ly_income:   Math.round(4500 + r() * 18000),
      target:      Math.round(1300 + r() * 4500)
    };
  });

  /* ─── BRANCHES DATA ─── */
  const BRANCHES = ['Manama Main','Riffa','Muharraq','Hamad Town','Isa Town','Budaiya','Sitra'];
  const SAMPLE_BRANCHES = BRANCHES.map((b, i) => {
    const r = rng(i * 3131);
    return {
      id: i + 1, name: b,
      cy_policies: Math.round(600 + r() * 2000),
      ly_policies: Math.round(550 + r() * 1800),
      cy_premium:  Math.round(25000 + r() * 90000),
      ly_premium:  Math.round(22000 + r() * 82000),
      cy_income:   Math.round(2800 + r() * 10000),
      ly_income:   Math.round(2500 + r() * 9000),
      target:      Math.round(700 + r() * 2200),
      staff_count: Math.round(4 + r() * 12)
    };
  });

  /* ─── PARTNERS (Companies + Agencies) DATA ─── */
  const COMPANIES = [
    {id:1, type:'Company', name:'Solidarity'}, {id:2, type:'Company', name:'BKIC'},
    {id:3, type:'Company', name:'Gulf Union'}, {id:4, type:'Company', name:'SNIC'},
    {id:5, type:'Company', name:'Arabian Insurance'}, {id:6, type:'Company', name:'New India Assurance'},
    {id:7, type:'Agency',  name:'BCFC'}, {id:8, type:'Agency', name:'NMC'},
    {id:9, type:'Agency',  name:'TAC'},  {id:10,type:'Agency', name:'Gulf Centre'},
  ];
  const SAMPLE_PARTNERS = COMPANIES.map((c, i) => {
    const r = rng(i * 1999);
    return {
      ...c,
      cy_policies: Math.round(500 + r() * 2500),
      ly_policies: Math.round(450 + r() * 2300),
      cy_premium:  Math.round(20000 + r() * 100000),
      ly_premium:  Math.round(18000 + r() * 90000),
      cy_commission: Math.round(2000 + r() * 10000),
      ly_commission: Math.round(1800 + r() * 9000)
    };
  });

  /* ─── PAYMENTS DATA ─── */
  const SAMPLE_PAYMENTS = MONTHS.map((m, i) => {
    const r = rng(i * 8888);
    return {
      month: m,
      walkin:  Math.round(8000  + r() * 5000),
      online:  Math.round(12000 + r() * 8000),
      finance: Math.round(5000  + r() * 3000),
      total:   0  // computed below
    };
  }).map(p => ({ ...p, total: p.walkin + p.online + p.finance }));

  /* ─── BUDGET DATA ─── */
  const DEPARTMENTS = ['Operations','IT','Marketing','HR','Finance','Legal','Sales'];
  const SAMPLE_BUDGET = DEPARTMENTS.map((d, i) => {
    const r = rng(i * 6543);
    const planned = Math.round(15000 + r() * 60000);
    const utilized = Math.round(planned * (0.5 + r() * 0.45));
    return { id: i+1, department: d, planned, utilized, remaining: planned - utilized };
  });

  /* ─── CAMPAIGNS DATA ─── */
  const SAMPLE_CAMPAIGNS = [
    { id:1, name:'Ramadan Motor Drive',   status:'Completed', start:'2025-03-01', end:'2025-04-10', budget:8000,  spent:7620,  leads:842,  conversions:198 },
    { id:2, name:'National Day Promo',    status:'Completed', start:'2025-12-01', end:'2025-12-17', budget:6000,  spent:5890,  leads:612,  conversions:142 },
    { id:3, name:'New Year Medical Push', status:'Active',    start:'2026-01-01', end:'2026-03-31', budget:10000, spent:4200,  leads:1240, conversions:287 },
    { id:4, name:'Spring Travel Bundle',  status:'Active',    start:'2026-02-15', end:'2026-05-15', budget:7500,  spent:1800,  leads:590,  conversions:94  },
    { id:5, name:'Q2 Comprehensive Push', status:'Planned',   start:'2026-04-01', end:'2026-06-30', budget:12000, spent:0,     leads:0,    conversions:0   },
  ];

  /* ─── APPLICATION USAGE DATA ─── */
  const SAMPLE_APP = {
    etisco: {
      daily_users: 48, monthly_active: 320, total_transactions: 9840,
      avg_response_ms: 380, uptime_pct: 99.4
    },
    sahel: {
      downloads: 12450, daily_active: 1840, monthly_active: 7200,
      policies_issued: 3140, avg_rating: 4.3
    },
    monthly: MONTHS.map((m, i) => {
      const r = rng(i * 2341);
      return {
        month: m,
        etisco_txn: Math.round(700 + r() * 350),
        sahel_txn:  Math.round(200 + r() * 120),
        sahel_dau:  Math.round(1400 + r() * 600)
      };
    })
  };

  /* ══════════════════════════════════════════════════════════════
     PUBLIC API METHODS
  ══════════════════════════════════════════════════════════════ */

  return {
    /* Home dashboard */
    getHomeKpi:      () => get('/dashboard/kpi',      {}, SAMPLE_HOME_KPI),
    getHomeMonthly:  () => get('/dashboard/monthly',  {}, SAMPLE_HOME_MONTHLY),

    /* Staff */
    getStaff:        () => get('/staff/performance',  {}, SAMPLE_STAFF),

    /* Products */
    getProducts:     () => get('/products/performance',{}, SAMPLE_PRODUCTS),

    /* Branches */
    getBranches:     () => get('/branches/performance',{}, SAMPLE_BRANCHES),

    /* Partners */
    getPartners:     () => get('/partners/performance',{}, SAMPLE_PARTNERS),

    /* Payments */
    getPayments:     () => get('/payments/monthly',   {}, SAMPLE_PAYMENTS),

    /* Budget */
    getBudget:       () => get('/budget/utilization', {}, SAMPLE_BUDGET),

    /* Campaigns */
    getCampaigns:    () => get('/campaigns',          {}, SAMPLE_CAMPAIGNS),

    /* Application */
    getAppStats:     () => get('/application/stats',  {}, SAMPLE_APP),
  };

})();
