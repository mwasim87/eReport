/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║  auto-insight.js  —  eReport Analytics · Auto KPI Insight Engine  v3.0 ║
 * ╠══════════════════════════════════════════════════════════════════════════╣
 * ║  Drop-in script. Import once, call anywhere.                            ║
 * ║                                                                         ║
 * ║  Dependencies (already in project):                                     ║
 * ║    • Font Awesome 6.5 (fa-solid icons)                                  ║
 * ║    • theme.css  (project CSS variables — light/dark/glass/all themes)   ║
 * ║                                                                         ║
 * ╠══════════════════════════════════════════════════════════════════════════╣
 * ║  USAGE — THREE MODES                                                    ║
 * ║                                                                         ║
 * ║  ① AUTO  — derive all insights from raw monthly data:                  ║
 * ║    AutoInsight.fromData('containerId', {                                ║
 * ║      metric  : 'Policies',      // label used in narrative text         ║
 * ║      cy      : [120,145,...],   // 12-element CY monthly values         ║
 * ║      ly      : [100,130,...],   // 12-element LY values (optional)      ║
 * ║      target  : 1800,            // full-year target (optional)          ║
 * ║      curMonth: 6,               // 1-based current month (default: 12)  ║
 * ║      unit    : 'BD',           // currency / unit prefix (optional)    ║
 * ║    });                                                                  ║
 * ║                                                                         ║
 * ║  ② BATCH — hand-craft an array of insight objects:                     ║
 * ║    AutoInsight.render('containerId', [                                  ║
 * ║      { key: 'YOY',        value: 23.5,   note: 'Strong Q2 recovery' }, ║
 * ║      { key: 'MOM',        value: -8.2,   note: 'Seasonal dip' },       ║
 * ║      { key: 'BEST_MONTH', value: 18900,  label: 'March 2025' },        ║
 * ║      { key: 'YTD',        value: 156789, unit: 'BD' },                 ║
 * ║    ]);                                                                  ║
 * ║                                                                         ║
 * ║  ③ SINGLE — append one card to a container:                            ║
 * ║    AutoInsight.add('containerId', 'WORST_WEEK', -420, 'Check wk 23'); ║
 * ║                                                                         ║
 * ║  OTHER HELPERS                                                          ║
 * ║    AutoInsight.cardHTML('MOM', 15.2, { note:'...', unit:'BD' })        ║
 * ║      → returns HTML string, no DOM side-effect                          ║
 * ║    AutoInsight.clear('containerId')                                     ║
 * ║    AutoInsight.keys()        → all KPI key strings                      ║
 * ║    AutoInsight.categories()  → all category strings                     ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */
(function (global) {
  'use strict';

  /* ══════════════════════════════════════════════════════════════════
     §1  KPI REGISTRY
         Sourced from Auto_Insight.html + extended with missing KPIs
         requested: MoM, YoY, best/worst month/quarter/year/week,
         monthly avg, quarterly avg, YTD, weekly total, best/worst week.

     format: 'percent' | 'number' | 'integer' | 'currency' | 'time' | 'score'
  ══════════════════════════════════════════════════════════════════ */
  const KPI_CONFIG = {

    /* ── Growth & Trend ─────────────────────────────────── */
    MOM:              { icon:'fa-chart-line',            label:'Month over Month',      category:'growth',      format:'percent',  description:'Change vs previous month'            },
    YOY:              { icon:'fa-arrow-trend-up',        label:'Year over Year',        category:'growth',      format:'percent',  description:'Change vs same period last year'      },
    QOQ:              { icon:'fa-chart-area',            label:'Quarter over Quarter',  category:'growth',      format:'percent',  description:'Change vs previous quarter'          },
    WOW:              { icon:'fa-calendar-week',         label:'Week over Week',        category:'growth',      format:'percent',  description:'Change vs previous week'             },
    DOD:              { icon:'fa-calendar-day',          label:'Day over Day',          category:'growth',      format:'percent',  description:'Change vs previous day'              },
    ANNUAL_GROWTH:    { icon:'fa-arrow-up-right-dots',   label:'Annual Growth',         category:'growth',      format:'percent',  description:'Year-on-year growth rate'            },
    MONTHLY_GROWTH:   { icon:'fa-seedling',              label:'Monthly Growth',        category:'growth',      format:'percent',  description:'Month-on-month growth rate'          },
    QUARTERLY_GROWTH: { icon:'fa-chart-simple',          label:'Quarterly Growth',      category:'growth',      format:'percent',  description:'Quarter-on-quarter growth rate'      },
    CAGR:             { icon:'fa-arrow-up-right-dots',   label:'CAGR',                  category:'growth',      format:'percent',  description:'Compound annual growth rate'         },
    TREND_INDEX:      { icon:'fa-wave-square',           label:'Trend Index',           category:'growth',      format:'number',   description:'Directional momentum (last 3 months)'},

    /* ── Totals & Summaries ──────────────────────────────── */
    TOTAL:            { icon:'fa-calculator',            label:'Total',                 category:'summary',     format:'number',   description:'Overall cumulative sum'              },
    GRAND_TOTAL:      { icon:'fa-grip',                  label:'Grand Total',           category:'summary',     format:'number',   description:'Complete total across all categories'},
    SUBTOTAL:         { icon:'fa-folder-tree',           label:'Subtotal',              category:'summary',     format:'number',   description:'Category subtotal'                   },
    YTD:              { icon:'fa-calendar-check',        label:'Year to Date',          category:'summary',     format:'number',   description:'Cumulative total from start of year' },
    MTD:              { icon:'fa-calendar-alt',          label:'Month to Date',         category:'summary',     format:'number',   description:'Cumulative total from start of month'},
    QTD:              { icon:'fa-calendar-minus',        label:'Quarter to Date',       category:'summary',     format:'number',   description:'Cumulative total from start of quarter'},
    WTD:              { icon:'fa-calendar-week',         label:'Week to Date',          category:'summary',     format:'number',   description:'Cumulative total from start of week' },
    WEEKLY_TOTAL:     { icon:'fa-calendar-week',         label:'Weekly Total',          category:'summary',     format:'number',   description:'Total for the measured week'         },
    HTD:              { icon:'fa-chart-column',          label:'Half-Year to Date',     category:'summary',     format:'number',   description:'Cumulative total for H1 or H2'       },
    RUNNING_TOTAL:    { icon:'fa-sigma',                 label:'Running Total',         category:'summary',     format:'number',   description:'Progressive cumulative sum'           },

    /* ── Averages ────────────────────────────────────────── */
    MONTHLY_AVG:      { icon:'fa-chart-bar',             label:'Monthly Average',       category:'average',     format:'number',   description:'Average value per calendar month'    },
    QUARTERLY_AVG:    { icon:'fa-chart-pie',             label:'Quarterly Average',     category:'average',     format:'number',   description:'Average value per quarter'           },
    ANNUAL_AVG:       { icon:'fa-calendar',              label:'Annual Average',        category:'average',     format:'number',   description:'Average value per year'              },
    WEEKLY_AVG:       { icon:'fa-calendar-week',         label:'Weekly Average',        category:'average',     format:'number',   description:'Average value per week'              },
    DAILY_AVG:        { icon:'fa-sun',                   label:'Daily Average',         category:'average',     format:'number',   description:'Average value per day'               },
    ROLLING_AVG:      { icon:'fa-rotate',                label:'Rolling Average',       category:'average',     format:'number',   description:'Moving average over rolling window'  },
    MEDIAN:           { icon:'fa-ruler-horizontal',      label:'Median',                category:'average',     format:'number',   description:'Midpoint value in distribution'      },

    /* ── Best / Peak ─────────────────────────────────────── */
    BEST_MONTH:       { icon:'fa-trophy',                label:'Best Month',            category:'best',        format:'number',   description:'Highest performing month'            },
    BEST_QUARTER:     { icon:'fa-medal',                 label:'Best Quarter',          category:'best',        format:'number',   description:'Highest performing quarter'          },
    BEST_YEAR:        { icon:'fa-crown',                 label:'Best Year',             category:'best',        format:'number',   description:'Highest performing year on record'   },
    BEST_WEEK:        { icon:'fa-star',                  label:'Best Week',             category:'best',        format:'number',   description:'Highest performing week'             },
    BEST_DAY:         { icon:'fa-sun',                   label:'Best Day',              category:'best',        format:'number',   description:'Highest performing single day'       },
    PEAK_VALUE:       { icon:'fa-mountain',              label:'Peak Value',            category:'best',        format:'number',   description:'All-time highest recorded value'     },
    MAX_VALUE:        { icon:'fa-arrow-up',              label:'Maximum Value',         category:'best',        format:'number',   description:'Maximum value in dataset'            },
    TOP_PERFORMER:    { icon:'fa-user-tie',              label:'Top Performer',         category:'best',        format:'number',   description:'Leading entity in measured period'   },

    /* ── Worst / Bottom ──────────────────────────────────── */
    WORST_MONTH:      { icon:'fa-calendar-xmark',        label:'Worst Month',           category:'worst',       format:'number',   description:'Lowest performing month'             },
    WORST_QUARTER:    { icon:'fa-thumbs-down',           label:'Worst Quarter',         category:'worst',       format:'number',   description:'Lowest performing quarter'           },
    WORST_YEAR:       { icon:'fa-calendar-times',        label:'Worst Year',            category:'worst',       format:'number',   description:'Lowest performing year on record'    },
    WORST_WEEK:       { icon:'fa-face-frown',            label:'Worst Week',            category:'worst',       format:'number',   description:'Lowest performing week'              },
    WORST_DAY:        { icon:'fa-cloud-rain',            label:'Worst Day',             category:'worst',       format:'number',   description:'Lowest performing single day'        },
    MIN_VALUE:        { icon:'fa-minimize',              label:'Minimum Value',         category:'worst',       format:'number',   description:'Minimum value in dataset'            },
    LOWEST_VALUE:     { icon:'fa-arrow-down',            label:'Lowest Value',          category:'worst',       format:'number',   description:'All-time minimum recorded value'     },
    BOTTOM_PERFORMER: { icon:'fa-user-slash',            label:'Bottom Performer',      category:'worst',       format:'number',   description:'Lowest entity in measured period'    },

    /* ── Performance vs Target ───────────────────────────── */
    TARGET_ACHIEVEMENT:{ icon:'fa-bullseye',             label:'Target Achievement',    category:'performance', format:'percent',  description:'Progress toward set goal'            },
    GOAL_PROGRESS:    { icon:'fa-flag-checkered',        label:'Goal Progress',         category:'performance', format:'percent',  description:'Advancement toward target'           },
    ACHIEVEMENT_RATE: { icon:'fa-percent',               label:'Achievement Rate',      category:'performance', format:'percent',  description:'Percentage of target reached'        },
    VARIANCE:         { icon:'fa-code-compare',          label:'Variance',              category:'performance', format:'percent',  description:'Deviation from expected value'       },
    DEVIATION:        { icon:'fa-arrows-left-right',     label:'Deviation',             category:'performance', format:'number',   description:'Difference from baseline'            },
    EXCESS:           { icon:'fa-circle-plus',           label:'Excess / Shortage',     category:'performance', format:'number',   description:'Amount above or below target'        },
    FORECAST_ACH:     { icon:'fa-crosshairs',            label:'Forecast Accuracy',     category:'performance', format:'percent',  description:'Accuracy of projections vs actuals'  },

    /* ── Rates & Ratios ──────────────────────────────────── */
    CONVERSION_RATE:  { icon:'fa-right-left',            label:'Conversion Rate',       category:'rate',        format:'percent',  description:'Percentage of leads converted'       },
    RETENTION_RATE:   { icon:'fa-rotate-left',           label:'Retention Rate',        category:'rate',        format:'percent',  description:'Percentage of customers retained'    },
    RENEWAL_RATE:     { icon:'fa-arrows-rotate',         label:'Renewal Rate',          category:'rate',        format:'percent',  description:'Policy / contract renewal percentage'},
    GROWTH_RATE:      { icon:'fa-arrow-up-wide-short',   label:'Growth Rate',           category:'rate',        format:'percent',  description:'Rate of overall increase'            },
    SUCCESS_RATE:     { icon:'fa-check-double',          label:'Success Rate',          category:'rate',        format:'percent',  description:'Percentage of successful outcomes'   },
    COMPLETION_RATE:  { icon:'fa-circle-notch',          label:'Completion Rate',       category:'rate',        format:'percent',  description:'Percentage of items completed'       },
    LOSS_RATIO:       { icon:'fa-scale-unbalanced',      label:'Loss Ratio',            category:'rate',        format:'percent',  description:'Claims as % of premiums earned'      },
    EXPENSE_RATIO:    { icon:'fa-receipt',               label:'Expense Ratio',         category:'rate',        format:'percent',  description:'Operating expenses as % of premiums' },
    LAPSE_RATE:       { icon:'fa-ban',                   label:'Lapse Rate',            category:'rate',        format:'percent',  description:'Policy lapse / cancellation rate'    },

    /* ── Comparisons ─────────────────────────────────────── */
    VS_TARGET:        { icon:'fa-scale-balanced',        label:'vs Target',             category:'comparison',  format:'percent',  description:'Comparison with target'              },
    VS_BUDGET:        { icon:'fa-coins',                 label:'vs Budget',             category:'comparison',  format:'percent',  description:'Comparison with budget'              },
    VS_LAST_YEAR:     { icon:'fa-clock-rotate-left',     label:'vs Last Year',          category:'comparison',  format:'percent',  description:'Comparison with previous year'       },
    VS_LAST_MONTH:    { icon:'fa-calendar-days',         label:'vs Last Month',         category:'comparison',  format:'percent',  description:'Comparison with previous month'      },
    VS_LAST_QUARTER:  { icon:'fa-calendar-minus',        label:'vs Last Quarter',       category:'comparison',  format:'percent',  description:'Comparison with previous quarter'    },
    VS_FORECAST:      { icon:'fa-chart-line',            label:'vs Forecast',           category:'comparison',  format:'percent',  description:'Actual vs forecasted value'          },
    VS_INDUSTRY:      { icon:'fa-building',              label:'vs Industry',           category:'comparison',  format:'percent',  description:'Performance vs industry benchmark'   },

    /* ── Counts ──────────────────────────────────────────── */
    COUNT:            { icon:'fa-hashtag',               label:'Count',                 category:'count',       format:'integer',  description:'Total number of items'               },
    RECORD_COUNT:     { icon:'fa-database',              label:'Record Count',          category:'count',       format:'integer',  description:'Number of records in dataset'        },
    UNIQUE_COUNT:     { icon:'fa-fingerprint',           label:'Unique Count',          category:'count',       format:'integer',  description:'Number of distinct items'            },
    ACTIVE_COUNT:     { icon:'fa-circle-check',          label:'Active Count',          category:'count',       format:'integer',  description:'Number of currently active items'    },
    NEW_COUNT:        { icon:'fa-circle-plus',           label:'New Count',             category:'count',       format:'integer',  description:'Number of new additions'             },

    /* ── Margins & Profitability ─────────────────────────── */
    PROFIT_MARGIN:    { icon:'fa-sack-dollar',           label:'Profit Margin',         category:'margin',      format:'percent',  description:'Net profit as percentage of revenue' },
    GROSS_MARGIN:     { icon:'fa-money-bill-trend-up',   label:'Gross Margin',          category:'margin',      format:'percent',  description:'Gross profit percentage'             },
    OPERATING_MARGIN: { icon:'fa-gear',                  label:'Operating Margin',      category:'margin',      format:'percent',  description:'Operating profit percentage'         },
    NET_MARGIN:       { icon:'fa-circle-dollar-to-slot', label:'Net Margin',            category:'margin',      format:'percent',  description:'Bottom-line profit percentage'       },

    /* ── Efficiency ──────────────────────────────────────── */
    EFFICIENCY_RATIO: { icon:'fa-gauge-high',            label:'Efficiency Ratio',      category:'efficiency',  format:'percent',  description:'Output vs input ratio'               },
    PRODUCTIVITY:     { icon:'fa-rocket',                label:'Productivity',          category:'efficiency',  format:'number',   description:'Output per unit'                     },
    UTILIZATION:      { icon:'fa-sliders',               label:'Utilization',           category:'efficiency',  format:'percent',  description:'Resource usage percentage'           },

    /* ── Time-based ──────────────────────────────────────── */
    AVG_HANDLE_TIME:  { icon:'fa-stopwatch',             label:'Avg Handle Time',       category:'time',        format:'time',     description:'Average processing time'             },
    CYCLE_TIME:       { icon:'fa-hourglass-half',        label:'Cycle Time',            category:'time',        format:'time',     description:'Total process duration'              },
    LEAD_TIME:        { icon:'fa-timer',                 label:'Lead Time',             category:'time',        format:'time',     description:'Time from start to delivery'         },
    TIME_TO_CLOSE:    { icon:'fa-clock',                 label:'Time to Close',         category:'time',        format:'time',     description:'Average time to close a case'        },

    /* ── Health / Risk ───────────────────────────────────── */
    HEALTH_SCORE:     { icon:'fa-heart-pulse',           label:'Health Score',          category:'health',      format:'score',    description:'Overall portfolio health metric'     },
    RISK_SCORE:       { icon:'fa-triangle-exclamation',  label:'Risk Score',            category:'health',      format:'score',    description:'Composite risk assessment score'     },
    QUALITY_SCORE:    { icon:'fa-gem',                   label:'Quality Score',         category:'health',      format:'score',    description:'Quality assessment metric'           },
    NPS_SCORE:        { icon:'fa-face-smile',            label:'NPS Score',             category:'health',      format:'score',    description:'Net Promoter Score (−100 to 100)'    },

    /* ── §NEW.01  Hour-over-Hour & Sub-daily ──────────────────── */
    HOH:                  { icon:'fa-clock',                   label:'Hour over Hour',                category:'growth',      format:'percent',  description:'Change vs previous hour'                         },
    WEEKLY_GROWTH:        { icon:'fa-arrow-up-short-wide',     label:'Weekly Growth',                 category:'growth',      format:'percent',  description:'Week-on-week growth rate'                        },
    DAILY_GROWTH:         { icon:'fa-arrow-trend-up',          label:'Daily Growth',                  category:'growth',      format:'percent',  description:'Day-on-day growth rate'                          },
    CAGR_3Y:              { icon:'fa-chart-line',              label:'3-Year CAGR',                   category:'growth',      format:'percent',  description:'Compound annual growth rate over 3 years'        },
    CAGR_5Y:              { icon:'fa-chart-line',              label:'5-Year CAGR',                   category:'growth',      format:'percent',  description:'Compound annual growth rate over 5 years'        },
    MOMENTUM_SCORE:       { icon:'fa-gauge',                   label:'Momentum Score',                category:'growth',      format:'score',    description:'Composite growth momentum indicator'             },
    ACCELERATION:         { icon:'fa-rocket',                  label:'Growth Acceleration',           category:'growth',      format:'percent',  description:'Rate of change of the growth rate'               },
    DECELERATION:         { icon:'fa-brake-warning',           label:'Growth Deceleration',           category:'growth',      format:'percent',  description:'Slowdown in growth trajectory'                   },
    ORGANIC_GROWTH:       { icon:'fa-leaf',                    label:'Organic Growth',                category:'growth',      format:'percent',  description:'Growth excluding acquisitions and FX'            },
    INORGANIC_GROWTH:     { icon:'fa-handshake',               label:'Inorganic Growth',              category:'growth',      format:'percent',  description:'Growth from mergers and acquisitions'            },
    SEASONALITY_INDEX:    { icon:'fa-sun',                     label:'Seasonality Index',             category:'growth',      format:'number',   description:'Seasonal demand factor vs annual average'        },

    /* ── §NEW.02  Extended Summaries ──────────────────────────── */
    DTD:                  { icon:'fa-calendar-day',            label:'Day to Date',                   category:'summary',     format:'number',   description:'Cumulative total from start of day'              },
    H1_TOTAL:             { icon:'fa-chart-column',            label:'H1 Total',                      category:'summary',     format:'number',   description:'Total for first half of the year'                },
    H2_TOTAL:             { icon:'fa-chart-column',            label:'H2 Total',                      category:'summary',     format:'number',   description:'Total for second half of the year'               },
    CUMULATIVE_SUM:       { icon:'fa-layer-group',             label:'Cumulative Sum',                category:'summary',     format:'number',   description:'Sum accumulated over the period'                 },
    PORTFOLIO_TOTAL:      { icon:'fa-briefcase',               label:'Portfolio Total',               category:'summary',     format:'number',   description:'Combined total across portfolio'                 },
    SEGMENT_TOTAL:        { icon:'fa-chart-pie',               label:'Segment Total',                 category:'summary',     format:'number',   description:'Total for a specific segment or division'        },
    CHANNEL_TOTAL:        { icon:'fa-sitemap',                 label:'Channel Total',                 category:'summary',     format:'number',   description:'Total across all distribution channels'          },
    REGION_TOTAL:         { icon:'fa-map',                     label:'Region Total',                  category:'summary',     format:'number',   description:'Total for a geographic region'                   },
    PRODUCT_TOTAL:        { icon:'fa-box',                     label:'Product Total',                 category:'summary',     format:'number',   description:'Total for a product line or SKU'                 },

    /* ── §NEW.03  Extended Averages ───────────────────────────── */
    HOURLY_AVG:           { icon:'fa-clock',                   label:'Hourly Average',                category:'average',     format:'number',   description:'Average value per hour'                          },
    ROLLING_AVG_3M:       { icon:'fa-rotate',                  label:'3-Month Rolling Avg',           category:'average',     format:'number',   description:'Moving average over last 3 months'               },
    ROLLING_AVG_6M:       { icon:'fa-rotate',                  label:'6-Month Rolling Avg',           category:'average',     format:'number',   description:'Moving average over last 6 months'               },
    ROLLING_AVG_12M:      { icon:'fa-rotate',                  label:'12-Month Rolling Avg',          category:'average',     format:'number',   description:'Moving average over last 12 months'              },
    MODE:                 { icon:'fa-chart-bar',               label:'Mode',                          category:'average',     format:'number',   description:'Most frequently occurring value'                 },
    WEIGHTED_AVG:         { icon:'fa-scale-balanced',          label:'Weighted Average',              category:'average',     format:'number',   description:'Average weighted by importance factor'           },
    GEOMETRIC_MEAN:       { icon:'fa-square-root-variable',    label:'Geometric Mean',                category:'average',     format:'number',   description:'Nth root product used for rates'                 },
    TRIMMED_MEAN:         { icon:'fa-scissors',                label:'Trimmed Mean',                  category:'average',     format:'number',   description:'Average with outliers removed'                   },
    PER_UNIT_AVG:         { icon:'fa-divide',                  label:'Per Unit Average',              category:'average',     format:'number',   description:'Average value per unit produced or sold'         },
    PER_HEAD_AVG:         { icon:'fa-user',                    label:'Per Head Average',              category:'average',     format:'number',   description:'Average value per employee or headcount'         },

    /* ── §NEW.04  Extended Best ───────────────────────────────── */
    BEST_HOUR:            { icon:'fa-clock',                   label:'Best Hour',                     category:'best',        format:'number',   description:'Highest performing single hour'                  },
    BEST_HALF:            { icon:'fa-chart-column',            label:'Best Half-Year',                category:'best',        format:'number',   description:'Best H1 or H2 on record'                         },
    BEST_PRODUCT:         { icon:'fa-box-open',                label:'Best Product',                  category:'best',        format:'number',   description:'Top performing product or SKU'                   },
    BEST_REGION:          { icon:'fa-map-location-dot',        label:'Best Region',                   category:'best',        format:'number',   description:'Highest revenue or growth region'                },
    BEST_CHANNEL:         { icon:'fa-bullhorn',                label:'Best Channel',                  category:'best',        format:'number',   description:'Top performing distribution channel'             },
    BEST_SEGMENT:         { icon:'fa-users',                   label:'Best Segment',                  category:'best',        format:'number',   description:'Top customer or market segment'                  },
    ALL_TIME_HIGH:        { icon:'fa-arrow-up-from-bracket',   label:'All-Time High',                 category:'best',        format:'number',   description:'Record highest value ever achieved'              },
    TOP_10_PCT:           { icon:'fa-ranking-star',            label:'Top 10 Percentile',             category:'best',        format:'number',   description:'90th percentile threshold value'                 },
    RECORD_HIGH:          { icon:'fa-flag',                    label:'Record High',                   category:'best',        format:'number',   description:'New record highest value'                        },
    BREAKTHROUGH:         { icon:'fa-bolt',                    label:'Breakthrough Value',            category:'best',        format:'number',   description:'Value exceeding previous record significantly'   },

    /* ── §NEW.05  Extended Worst ──────────────────────────────── */
    WORST_HOUR:           { icon:'fa-moon',                    label:'Worst Hour',                    category:'worst',       format:'number',   description:'Lowest performing single hour'                   },
    WORST_HALF:           { icon:'fa-chart-column',            label:'Worst Half-Year',               category:'worst',       format:'number',   description:'Worst H1 or H2 on record'                        },
    WORST_PRODUCT:        { icon:'fa-box',                     label:'Worst Product',                 category:'worst',       format:'number',   description:'Lowest performing product or SKU'                },
    WORST_REGION:         { icon:'fa-map',                     label:'Worst Region',                  category:'worst',       format:'number',   description:'Lowest revenue or growth region'                 },
    WORST_CHANNEL:        { icon:'fa-satellite-dish',          label:'Worst Channel',                 category:'worst',       format:'number',   description:'Lowest performing distribution channel'          },
    ALL_TIME_LOW:         { icon:'fa-arrow-down-to-line',      label:'All-Time Low',                  category:'worst',       format:'number',   description:'Record lowest value ever recorded'               },
    BOTTOM_10_PCT:        { icon:'fa-arrow-down-wide-short',   label:'Bottom 10 Percentile',          category:'worst',       format:'number',   description:'10th percentile threshold value'                 },
    RECORD_LOW:           { icon:'fa-flag',                    label:'Record Low',                    category:'worst',       format:'number',   description:'New record lowest value'                         },

    /* ── §NEW.06  Extended Performance ───────────────────────── */
    BUDGET_VARIANCE:      { icon:'fa-coins',                   label:'Budget Variance',               category:'performance', format:'percent',  description:'Actual vs budgeted amount'                       },
    STD_DEVIATION:        { icon:'fa-wave-square',             label:'Std Deviation',                 category:'performance', format:'number',   description:'Statistical spread around the mean'              },
    PLAN_ACH:             { icon:'fa-clipboard-check',         label:'Plan Achievement',              category:'performance', format:'percent',  description:'Actual vs planned performance'                   },
    OKR_PROGRESS:         { icon:'fa-circle-half-stroke',      label:'OKR Progress',                  category:'performance', format:'percent',  description:'Objectives and key results completion rate'      },
    KPI_SCORE:            { icon:'fa-gauge-high',              label:'KPI Score',                     category:'performance', format:'score',    description:'Composite key performance indicator score'       },
    SLA_COMPLIANCE:       { icon:'fa-file-contract',           label:'SLA Compliance',                category:'performance', format:'percent',  description:'Service level agreement adherence rate'          },
    SLA_BREACH_RATE:      { icon:'fa-triangle-exclamation',    label:'SLA Breach Rate',               category:'performance', format:'percent',  description:'Percentage of SLA violations'                    },
    ON_TIME_DELIVERY:     { icon:'fa-truck-fast',              label:'On-Time Delivery',              category:'performance', format:'percent',  description:'Percentage of deliveries completed on time'      },
    FIRST_PASS_YIELD:     { icon:'fa-award',                   label:'First Pass Yield',              category:'performance', format:'percent',  description:'Units passing quality check on first attempt'    },
    FORECAST_BIAS:        { icon:'fa-arrows-left-right',       label:'Forecast Bias',                 category:'performance', format:'percent',  description:'Systematic over or under-forecasting tendency'   },
    MAPE:                 { icon:'fa-chart-line',              label:'Mean Absolute % Error',         category:'performance', format:'percent',  description:'Forecast accuracy measured by absolute error'    },

    /* ── §NEW.07  Extended Rates ──────────────────────────────── */
    CHURN_RATE:           { icon:'fa-user-minus',              label:'Churn Rate',                    category:'rate',        format:'percent',  description:'Customer attrition rate'                         },
    WIN_RATE:             { icon:'fa-trophy',                  label:'Win Rate',                      category:'rate',        format:'percent',  description:'Percentage of deals won vs pursued'              },
    CLOSE_RATE:           { icon:'fa-handshake',               label:'Close Rate',                    category:'rate',        format:'percent',  description:'Percentage of opportunities closed as won'       },
    RESPONSE_RATE:        { icon:'fa-reply',                   label:'Response Rate',                 category:'rate',        format:'percent',  description:'Percentage of contacts who responded'            },
    OPEN_RATE:            { icon:'fa-envelope-open',           label:'Open Rate',                     category:'rate',        format:'percent',  description:'Email or notification open percentage'           },
    CLICK_RATE:           { icon:'fa-computer-mouse',          label:'Click Rate',                    category:'rate',        format:'percent',  description:'Percentage of recipients who clicked'            },
    BOUNCE_RATE:          { icon:'fa-arrow-turn-down',         label:'Bounce Rate',                   category:'rate',        format:'percent',  description:'Sessions that left without taking action'        },
    ENGAGEMENT_RATE:      { icon:'fa-fire',                    label:'Engagement Rate',               category:'rate',        format:'percent',  description:'User interaction rate with content'              },
    ADOPTION_RATE:        { icon:'fa-users-gear',              label:'Adoption Rate',                 category:'rate',        format:'percent',  description:'Percentage using a new feature or product'       },
    ACTIVATION_RATE:      { icon:'fa-toggle-on',               label:'Activation Rate',               category:'rate',        format:'percent',  description:'Percentage reaching activation milestone'        },
    CANCELLATION_RATE:    { icon:'fa-xmark',                   label:'Cancellation Rate',             category:'rate',        format:'percent',  description:'Subscription or order cancellation rate'         },
    REFUND_RATE:          { icon:'fa-rotate-left',             label:'Refund Rate',                   category:'rate',        format:'percent',  description:'Percentage of transactions refunded'             },
    RETURN_RATE:          { icon:'fa-box-open',                label:'Return Rate',                   category:'rate',        format:'percent',  description:'Product return percentage'                       },
    SHRINKAGE_RATE:       { icon:'fa-compress',                label:'Shrinkage Rate',                category:'rate',        format:'percent',  description:'Inventory loss due to damage or theft'           },
    FILL_RATE:            { icon:'fa-fill',                    label:'Fill Rate',                     category:'rate',        format:'percent',  description:'Order line items fulfilled from stock'           },
    OCCUPANCY_RATE:       { icon:'fa-building',                label:'Occupancy Rate',                category:'rate',        format:'percent',  description:'Percentage of capacity occupied'                 },
    COVERAGE_RATIO:       { icon:'fa-shield',                  label:'Coverage Ratio',                category:'rate',        format:'percent',  description:'Asset coverage vs obligations'                   },
    DEBT_SERVICE_RATIO:   { icon:'fa-money-bill-wave',         label:'Debt Service Ratio',            category:'rate',        format:'percent',  description:'Income available to service debt'                },
    INTEREST_COVERAGE:    { icon:'fa-percent',                 label:'Interest Coverage',             category:'rate',        format:'number',   description:'EBIT divided by interest expense'               },
    CURRENT_RATIO:        { icon:'fa-scale-balanced',          label:'Current Ratio',                 category:'rate',        format:'number',   description:'Current assets divided by current liabilities'  },
    QUICK_RATIO:          { icon:'fa-bolt',                    label:'Quick Ratio',                   category:'rate',        format:'number',   description:'Liquid assets divided by current liabilities'   },
    ASSET_TURNOVER:       { icon:'fa-arrow-right-arrow-left',  label:'Asset Turnover',                category:'rate',        format:'number',   description:'Revenue generated per unit of assets'           },
    INVENTORY_TURNOVER:   { icon:'fa-boxes-stacked',           label:'Inventory Turnover',            category:'rate',        format:'number',   description:'Times inventory sold in a period'                },
    RECEIVABLES_TURNOVER: { icon:'fa-file-invoice-dollar',     label:'Receivables Turnover',          category:'rate',        format:'number',   description:'Efficiency collecting outstanding payments'      },
    PAYABLES_TURNOVER:    { icon:'fa-file-invoice',            label:'Payables Turnover',             category:'rate',        format:'number',   description:'How often payables are paid per period'          },

    /* ── §NEW.08  Extended Comparisons ───────────────────────── */
    VS_LAST_WEEK:         { icon:'fa-calendar-week',           label:'vs Last Week',                  category:'comparison',  format:'percent',  description:'Comparison with previous week'                   },
    VS_BENCHMARK:         { icon:'fa-ruler',                   label:'vs Benchmark',                  category:'comparison',  format:'percent',  description:'Performance vs chosen benchmark'                 },
    VS_PEER_GROUP:        { icon:'fa-people-group',            label:'vs Peer Group',                 category:'comparison',  format:'percent',  description:'Performance relative to peer companies'          },
    VS_MARKET:            { icon:'fa-store',                   label:'vs Market',                     category:'comparison',  format:'percent',  description:'Performance vs overall market'                   },
    VS_PRIOR_PERIOD:      { icon:'fa-backward',                label:'vs Prior Period',               category:'comparison',  format:'percent',  description:'Comparison with any previous period'             },
    INDEX_SCORE:          { icon:'fa-list-ol',                 label:'Index Score',                   category:'comparison',  format:'score',    description:'Normalized score relative to baseline index'    },

    /* ── §NEW.09  Extended Counts ─────────────────────────────── */
    LOST_COUNT:           { icon:'fa-circle-minus',            label:'Lost Count',                    category:'count',       format:'integer',  description:'Number of items lost or churned'                 },
    PENDING_COUNT:        { icon:'fa-hourglass-half',          label:'Pending Count',                 category:'count',       format:'integer',  description:'Number of items in pending status'               },
    OPEN_COUNT:           { icon:'fa-folder-open',             label:'Open Count',                    category:'count',       format:'integer',  description:'Number of open cases or tickets'                 },
    CLOSED_COUNT:         { icon:'fa-folder-closed',           label:'Closed Count',                  category:'count',       format:'integer',  description:'Number of closed cases or tickets'               },
    RESOLVED_COUNT:       { icon:'fa-check-circle',            label:'Resolved Count',                category:'count',       format:'integer',  description:'Number of resolved issues'                       },
    ESCALATED_COUNT:      { icon:'fa-arrow-up',                label:'Escalated Count',               category:'count',       format:'integer',  description:'Number of escalated issues'                      },
    OVERDUE_COUNT:        { icon:'fa-clock',                   label:'Overdue Count',                 category:'count',       format:'integer',  description:'Number of overdue items'                         },
    DEFECT_COUNT:         { icon:'fa-bug',                     label:'Defect Count',                  category:'count',       format:'integer',  description:'Number of defects identified'                    },
    INCIDENT_COUNT:       { icon:'fa-triangle-exclamation',    label:'Incident Count',                category:'count',       format:'integer',  description:'Number of incidents reported'                    },
    COMPLAINT_COUNT:      { icon:'fa-face-angry',              label:'Complaint Count',               category:'count',       format:'integer',  description:'Number of customer complaints received'          },
    ORDER_COUNT:          { icon:'fa-cart-shopping',           label:'Order Count',                   category:'count',       format:'integer',  description:'Total number of orders placed'                   },
    TRANSACTION_COUNT:    { icon:'fa-receipt',                 label:'Transaction Count',             category:'count',       format:'integer',  description:'Total number of transactions processed'          },
    VISIT_COUNT:          { icon:'fa-eye',                     label:'Visit Count',                   category:'count',       format:'integer',  description:'Total site or store visits'                      },
    SESSION_COUNT:        { icon:'fa-computer',                label:'Session Count',                 category:'count',       format:'integer',  description:'Total user sessions recorded'                    },
    PAGE_VIEW_COUNT:      { icon:'fa-file',                    label:'Page View Count',               category:'count',       format:'integer',  description:'Total pages viewed'                              },
    LEAD_COUNT:           { icon:'fa-user-plus',               label:'Lead Count',                    category:'count',       format:'integer',  description:'Total number of leads generated'                 },
    OPPORTUNITY_COUNT:    { icon:'fa-briefcase',               label:'Opportunity Count',             category:'count',       format:'integer',  description:'Total number of sales opportunities'             },
    CONTRACT_COUNT:       { icon:'fa-file-contract',           label:'Contract Count',                category:'count',       format:'integer',  description:'Total number of active contracts'                },
    RENEWAL_COUNT:        { icon:'fa-arrows-rotate',           label:'Renewal Count',                 category:'count',       format:'integer',  description:'Total number of renewals processed'              },
    CLAIM_COUNT:          { icon:'fa-file-medical',            label:'Claim Count',                   category:'count',       format:'integer',  description:'Total number of claims submitted'                },
    POLICY_COUNT:         { icon:'fa-file-shield',             label:'Policy Count',                  category:'count',       format:'integer',  description:'Total active policies in force'                  },
    HEADCOUNT:            { icon:'fa-people-group',            label:'Headcount',                     category:'count',       format:'integer',  description:'Total number of employees'                       },
    HIRE_COUNT:           { icon:'fa-user-plus',               label:'Hire Count',                    category:'count',       format:'integer',  description:'New hires in the period'                         },
    ATTRITION_COUNT:      { icon:'fa-user-minus',              label:'Attrition Count',               category:'count',       format:'integer',  description:'Employees who left in the period'                },
    VACANCY_COUNT:        { icon:'fa-chair',                   label:'Vacancy Count',                 category:'count',       format:'integer',  description:'Number of open positions'                        },

    /* ── §NEW.10  Extended Margins ────────────────────────────── */
    EBITDA_MARGIN:        { icon:'fa-chart-bar',               label:'EBITDA Margin',                 category:'margin',      format:'percent',  description:'EBITDA as % of revenue'                          },
    CONTRIBUTION_MARGIN:  { icon:'fa-plus',                    label:'Contribution Margin',           category:'margin',      format:'percent',  description:'Revenue minus variable costs'                    },
    ADJUSTED_MARGIN:      { icon:'fa-sliders',                 label:'Adjusted Margin',               category:'margin',      format:'percent',  description:'Margin after one-time adjustments'               },
    INCREMENTAL_MARGIN:   { icon:'fa-arrow-up',                label:'Incremental Margin',            category:'margin',      format:'percent',  description:'Margin on last unit sold'                        },
    BLENDED_MARGIN:       { icon:'fa-layer-group',             label:'Blended Margin',                category:'margin',      format:'percent',  description:'Weighted average margin across segments'         },

    /* ── §NEW.11  Extended Efficiency ────────────────────────── */
    CAPACITY_UTILIZATION: { icon:'fa-building-columns',        label:'Capacity Utilization',          category:'efficiency',  format:'percent',  description:'Used capacity as % of total capacity'            },
    THROUGHPUT:           { icon:'fa-forward',                 label:'Throughput',                    category:'efficiency',  format:'number',   description:'Units produced or processed per period'          },
    OUTPUT_PER_HOUR:      { icon:'fa-clock',                   label:'Output per Hour',               category:'efficiency',  format:'number',   description:'Units or value produced per labor hour'          },
    REVENUE_PER_EMPLOYEE: { icon:'fa-user-tie',                label:'Revenue per Employee',          category:'efficiency',  format:'currency', description:'Total revenue divided by headcount'              },
    PROFIT_PER_EMPLOYEE:  { icon:'fa-user-check',              label:'Profit per Employee',           category:'efficiency',  format:'currency', description:'Net profit divided by headcount'                 },
    REVENUE_PER_SQFT:     { icon:'fa-ruler-combined',          label:'Revenue per Sq Ft',             category:'efficiency',  format:'currency', description:'Revenue generated per square foot of space'      },
    COST_PER_UNIT:        { icon:'fa-box',                     label:'Cost per Unit',                 category:'efficiency',  format:'currency', description:'Total cost divided by units produced'            },
    COST_PER_LEAD:        { icon:'fa-user-plus',               label:'Cost per Lead',                 category:'efficiency',  format:'currency', description:'Marketing spend divided by leads generated'      },
    COST_PER_ACQUISITION: { icon:'fa-people-arrows',           label:'Cost per Acquisition',          category:'efficiency',  format:'currency', description:'Total cost to acquire one customer'              },
    COST_PER_CLICK:       { icon:'fa-computer-mouse',          label:'Cost per Click',                category:'efficiency',  format:'currency', description:'Ad spend divided by total clicks'                },
    COST_PER_IMPRESSION:  { icon:'fa-eye',                     label:'Cost per Impression',           category:'efficiency',  format:'currency', description:'Ad spend per thousand impressions CPM'           },
    COST_PER_CONVERSION:  { icon:'fa-right-left',              label:'Cost per Conversion',           category:'efficiency',  format:'currency', description:'Total spend divided by conversions'              },
    OVERHEAD_RATIO:       { icon:'fa-building',                label:'Overhead Ratio',                category:'efficiency',  format:'percent',  description:'Overhead costs as % of revenue'                  },
    AUTOMATION_RATE:      { icon:'fa-robot',                   label:'Automation Rate',               category:'efficiency',  format:'percent',  description:'Percentage of processes automated'               },
    DIGITIZATION_RATE:    { icon:'fa-laptop',                  label:'Digitization Rate',             category:'efficiency',  format:'percent',  description:'Percentage of workflows digitized'               },
    FIRST_CONTACT_RESOLUTION:{ icon:'fa-phone-volume',         label:'First Contact Resolution',      category:'efficiency',  format:'percent',  description:'Issues resolved on first contact'                },
    REWORK_RATE:          { icon:'fa-screwdriver-wrench',      label:'Rework Rate',                   category:'efficiency',  format:'percent',  description:'Percentage of work requiring rework'             },
    WASTE_RATE:           { icon:'fa-trash',                   label:'Waste Rate',                    category:'efficiency',  format:'percent',  description:'Waste as percentage of total input'              },

    /* ── §NEW.12  Extended Time ───────────────────────────────── */
    TIME_TO_MARKET:       { icon:'fa-flag-checkered',          label:'Time to Market',                category:'time',        format:'time',     description:'Time from concept to product launch'             },
    TIME_TO_HIRE:         { icon:'fa-user-clock',              label:'Time to Hire',                  category:'time',        format:'time',     description:'Average days from job post to offer accepted'    },
    TIME_TO_RESPOND:      { icon:'fa-reply',                   label:'Time to Respond',               category:'time',        format:'time',     description:'Average time to respond to inquiry'              },
    TIME_TO_RESOLVE:      { icon:'fa-check',                   label:'Time to Resolve',               category:'time',        format:'time',     description:'Average time to resolve an issue'                },
    TIME_TO_ONBOARD:      { icon:'fa-door-open',               label:'Time to Onboard',               category:'time',        format:'time',     description:'Average time to complete customer onboarding'    },
    TIME_TO_VALUE:        { icon:'fa-gem',                     label:'Time to Value',                 category:'time',        format:'time',     description:'Time for customer to achieve first value'        },
    DWELL_TIME:           { icon:'fa-hourglass',               label:'Dwell Time',                    category:'time',        format:'time',     description:'Average time spent in location or page'          },
    SESSION_DURATION:     { icon:'fa-clock-rotate-left',       label:'Session Duration',              category:'time',        format:'time',     description:'Average length of a user session'                },
    PAYBACK_PERIOD:       { icon:'fa-calendar-check',          label:'Payback Period',                category:'time',        format:'time',     description:'Time to recover initial investment'              },
    DAYS_SALES_OUTSTANDING:{ icon:'fa-calendar-days',          label:'Days Sales Outstanding',        category:'time',        format:'number',   description:'Average days to collect payment after sale'      },
    DAYS_PAYABLE_OUTSTANDING:{ icon:'fa-calendar-minus',       label:'Days Payable Outstanding',      category:'time',        format:'number',   description:'Average days to pay invoices'                    },
    DAYS_INVENTORY_HELD:  { icon:'fa-boxes-stacked',           label:'Days Inventory Held',           category:'time',        format:'number',   description:'Average days inventory held before sale'         },
    MEAN_TIME_TO_REPAIR:  { icon:'fa-wrench',                  label:'Mean Time to Repair',           category:'time',        format:'time',     description:'Average time to repair a system failure'         },
    MEAN_TIME_BETWEEN_FAILURES:{ icon:'fa-server',             label:'Mean Time Between Failures',    category:'time',        format:'time',     description:'Average operational time between failures'       },
    RESPONSE_TIME:        { icon:'fa-bolt',                    label:'Response Time',                 category:'time',        format:'time',     description:'System or service response latency'              },
    UPTIME:               { icon:'fa-circle-check',            label:'Uptime',                        category:'time',        format:'percent',  description:'Percentage time system is operational'           },

    /* ── §NEW.13  Extended Health ─────────────────────────────── */
    NPS:                  { icon:'fa-face-smile-beam',         label:'Net Promoter Score',            category:'health',      format:'score',    description:'Likelihood to recommend score'                   },
    CSAT:                 { icon:'fa-thumbs-up',               label:'Customer Satisfaction Score',   category:'health',      format:'score',    description:'Customer satisfaction survey score'              },
    CES:                  { icon:'fa-person-walking',          label:'Customer Effort Score',         category:'health',      format:'score',    description:'Ease of customer interaction score'              },
    CREDIT_SCORE:         { icon:'fa-credit-card',             label:'Credit Score',                  category:'health',      format:'score',    description:'Creditworthiness assessment score'               },
    COMPLIANCE_SCORE:     { icon:'fa-clipboard-check',         label:'Compliance Score',              category:'health',      format:'score',    description:'Regulatory compliance adherence score'           },
    AUDIT_SCORE:          { icon:'fa-magnifying-glass-chart',  label:'Audit Score',                   category:'health',      format:'score',    description:'Internal or external audit result'               },
    RESILIENCE_SCORE:     { icon:'fa-shield-halved',           label:'Resilience Score',              category:'health',      format:'score',    description:'Operational resilience and recovery capability'  },
    EMPLOYEE_ENGAGEMENT:  { icon:'fa-people-arrows',           label:'Employee Engagement',           category:'health',      format:'score',    description:'Staff engagement and satisfaction score'         },
    CULTURE_INDEX:        { icon:'fa-building-columns',        label:'Culture Index',                 category:'health',      format:'score',    description:'Organizational culture strength metric'          },
    BRAND_HEALTH:         { icon:'fa-heart',                   label:'Brand Health',                  category:'health',      format:'score',    description:'Brand perception and awareness score'            },
    CYBER_RISK_SCORE:     { icon:'fa-shield',                  label:'Cyber Risk Score',              category:'health',      format:'score',    description:'IT and cybersecurity risk assessment'            },
    ESG_SCORE:            { icon:'fa-leaf',                    label:'ESG Score',                     category:'health',      format:'score',    description:'Environmental, social and governance rating'     },
    SUSTAINABILITY_SCORE: { icon:'fa-recycle',                 label:'Sustainability Score',          category:'health',      format:'score',    description:'Sustainability practices measurement'            },
    ERROR_RATE:           { icon:'fa-bug',                     label:'Error Rate',                    category:'health',      format:'percent',  description:'Percentage of transactions with errors'          },
    DEFECT_RATE:          { icon:'fa-circle-xmark',            label:'Defect Rate',                   category:'health',      format:'percent',  description:'Defective units as % of total produced'          },
    INCIDENT_RATE:        { icon:'fa-triangle-exclamation',    label:'Incident Rate',                 category:'health',      format:'percent',  description:'Incidents per unit of time or production'        },
    NEAR_MISS_RATE:       { icon:'fa-exclamation',             label:'Near Miss Rate',                category:'health',      format:'percent',  description:'Near-miss events per period'                     },
    SAFETY_SCORE:         { icon:'fa-hard-hat',                label:'Safety Score',                  category:'health',      format:'score',    description:'Workplace safety performance metric'             },
    VOLATILITY:           { icon:'fa-wave-square',             label:'Volatility',                    category:'health',      format:'percent',  description:'Statistical variability of a metric'             },
    CONCENTRATION_RISK:   { icon:'fa-triangle-exclamation',    label:'Concentration Risk',            category:'health',      format:'percent',  description:'Overexposure to a single customer or segment'    },
    SIGNAL_STRENGTH:      { icon:'fa-wifi',                    label:'Signal Strength',               category:'health',      format:'score',    description:'Quality of data or communication signal'         },

    /* ── §NEW.14  Revenue & SaaS ─────────────────────────────── */
    REVENUE:              { icon:'fa-dollar-sign',             label:'Revenue',                       category:'revenue',     format:'currency', description:'Total revenue generated'                         },
    ARR:                  { icon:'fa-calendar-check',          label:'Annual Recurring Revenue',      category:'revenue',     format:'currency', description:'Annualized recurring subscription revenue'       },
    MRR:                  { icon:'fa-calendar-alt',            label:'Monthly Recurring Revenue',     category:'revenue',     format:'currency', description:'Monthly recurring subscription revenue'          },
    MRR_GROWTH:           { icon:'fa-chart-line',              label:'MRR Growth',                    category:'revenue',     format:'percent',  description:'Month-over-month MRR change'                      },
    ARR_GROWTH:           { icon:'fa-arrow-trend-up',          label:'ARR Growth',                    category:'revenue',     format:'percent',  description:'Annual recurring revenue growth rate'             },
    NEW_MRR:              { icon:'fa-plus-circle',             label:'New MRR',                       category:'revenue',     format:'currency', description:'MRR from new customers this period'              },
    EXPANSION_MRR:        { icon:'fa-up-right-and-down-left-from-center', label:'Expansion MRR',     category:'revenue',     format:'currency', description:'MRR from upsells and expansions'                 },
    CHURNED_MRR:          { icon:'fa-arrow-down',              label:'Churned MRR',                   category:'revenue',     format:'currency', description:'MRR lost from cancelled subscriptions'           },
    NET_NEW_MRR:          { icon:'fa-chart-mixed',             label:'Net New MRR',                   category:'revenue',     format:'currency', description:'New plus expansion minus churned MRR'            },
    ACV:                  { icon:'fa-calendar',                label:'Annual Contract Value',         category:'revenue',     format:'currency', description:'Average annual value of a contract'              },
    TCV:                  { icon:'fa-coins',                   label:'Total Contract Value',          category:'revenue',     format:'currency', description:'Total value over the full contract term'         },
    BOOKINGS:             { icon:'fa-book',                    label:'Bookings',                      category:'revenue',     format:'currency', description:'Total value of new contracts signed'             },
    BILLINGS:             { icon:'fa-file-invoice-dollar',     label:'Billings',                      category:'revenue',     format:'currency', description:'Total invoices issued in the period'             },
    DEFERRED_REVENUE:     { icon:'fa-clock',                   label:'Deferred Revenue',              category:'revenue',     format:'currency', description:'Revenue recognized in future periods'            },
    BACKLOG:              { icon:'fa-layer-group',             label:'Revenue Backlog',               category:'revenue',     format:'currency', description:'Contracted but undelivered revenue'              },
    PIPELINE_VALUE:       { icon:'fa-filter',                  label:'Pipeline Value',                category:'revenue',     format:'currency', description:'Total value of active sales pipeline'            },
    PIPELINE_COVERAGE:    { icon:'fa-shield',                  label:'Pipeline Coverage',             category:'revenue',     format:'number',   description:'Pipeline value as multiple of target'            },
    QUOTA_ATTAINMENT:     { icon:'fa-bullseye',                label:'Quota Attainment',              category:'revenue',     format:'percent',  description:'Sales team achievement vs quota'                 },
    REVENUE_PER_CUSTOMER: { icon:'fa-user-tie',                label:'Revenue per Customer',          category:'revenue',     format:'currency', description:'Average revenue per paying customer'             },
    ARPU:                 { icon:'fa-user-dollar',             label:'Avg Revenue per User',          category:'revenue',     format:'currency', description:'Average revenue per user or account'             },
    ARPPU:                { icon:'fa-coins',                   label:'Avg Revenue per Paying User',   category:'revenue',     format:'currency', description:'Average revenue per paying user only'            },
    NET_REVENUE_RETENTION:{ icon:'fa-rotate',                  label:'Net Revenue Retention',         category:'revenue',     format:'percent',  description:'Revenue retained from existing customers'        },
    GROSS_REVENUE_RETENTION:{ icon:'fa-percent',               label:'Gross Revenue Retention',       category:'revenue',     format:'percent',  description:'Revenue retained excluding expansions'           },
    UPSELL_RATE:          { icon:'fa-arrow-up',                label:'Upsell Rate',                   category:'revenue',     format:'percent',  description:'Percentage of customers upsold'                  },
    CROSS_SELL_RATE:      { icon:'fa-arrows-left-right',       label:'Cross-Sell Rate',               category:'revenue',     format:'percent',  description:'Percentage of customers cross-sold'              },
    DEAL_SIZE:            { icon:'fa-handshake',               label:'Average Deal Size',             category:'revenue',     format:'currency', description:'Average value of a won deal'                     },
    SALES_CYCLE_LENGTH:   { icon:'fa-clock-rotate-left',       label:'Sales Cycle Length',            category:'revenue',     format:'time',     description:'Average days from first touch to close'          },

    /* ── §NEW.15  Customer & CX ──────────────────────────────── */
    LTV:                  { icon:'fa-gem',                     label:'Customer Lifetime Value',       category:'customer',    format:'currency', description:'Predicted revenue from a customer over lifetime' },
    CAC:                  { icon:'fa-user-plus',               label:'Customer Acquisition Cost',     category:'customer',    format:'currency', description:'Total cost to acquire one new customer'          },
    LTV_CAC_RATIO:        { icon:'fa-divide',                  label:'LTV:CAC Ratio',                 category:'customer',    format:'number',   description:'Lifetime value divided by acquisition cost'      },
    CAC_PAYBACK:          { icon:'fa-calendar-check',          label:'CAC Payback Period',            category:'customer',    format:'number',   description:'Months to recover customer acquisition cost'     },
    CUSTOMER_COUNT:       { icon:'fa-users',                   label:'Total Customers',               category:'customer',    format:'integer',  description:'Total number of active customers'                },
    NEW_CUSTOMERS:        { icon:'fa-user-plus',               label:'New Customers',                 category:'customer',    format:'integer',  description:'New customers acquired this period'              },
    LOST_CUSTOMERS:       { icon:'fa-user-minus',              label:'Lost Customers',                category:'customer',    format:'integer',  description:'Customers lost through churn this period'        },
    REACTIVATED_CUSTOMERS:{ icon:'fa-user-check',              label:'Reactivated Customers',         category:'customer',    format:'integer',  description:'Lapsed customers who re-engaged'                 },
    NET_CUSTOMER_GROWTH:  { icon:'fa-chart-line',              label:'Net Customer Growth',           category:'customer',    format:'integer',  description:'New customers minus churned customers'           },
    CUSTOMER_HEALTH_SCORE:{ icon:'fa-heart-pulse',             label:'Customer Health Score',         category:'customer',    format:'score',    description:'Composite score of customer engagement health'   },
    CUSTOMER_SATISFACTION:{ icon:'fa-face-smile',              label:'Customer Satisfaction',         category:'customer',    format:'score',    description:'Overall customer satisfaction rating'            },
    LOYALTY_SCORE:        { icon:'fa-star',                    label:'Loyalty Score',                 category:'customer',    format:'score',    description:'Customer loyalty and advocacy measure'           },
    WALLET_SHARE:         { icon:'fa-wallet',                  label:'Wallet Share',                  category:'customer',    format:'percent',  description:'Customer spend with us vs total category spend'  },
    ENGAGEMENT_SCORE:     { icon:'fa-fire',                    label:'Customer Engagement Score',     category:'customer',    format:'score',    description:'Breadth and depth of customer interactions'      },
    PRODUCT_USAGE_RATE:   { icon:'fa-chart-pie',               label:'Product Usage Rate',            category:'customer',    format:'percent',  description:'Percentage of customers actively using product'  },
    FEATURE_ADOPTION:     { icon:'fa-toggle-on',               label:'Feature Adoption',              category:'customer',    format:'percent',  description:'Percentage using a specific product feature'     },
    SUPPORT_TICKET_RATE:  { icon:'fa-ticket',                  label:'Support Ticket Rate',           category:'customer',    format:'number',   description:'Tickets submitted per customer per period'       },
    REFERRAL_RATE:        { icon:'fa-share-nodes',             label:'Referral Rate',                 category:'customer',    format:'percent',  description:'Percentage of customers who referred others'     },
    ADVOCACY_RATE:        { icon:'fa-bullhorn',                label:'Advocacy Rate',                 category:'customer',    format:'percent',  description:'Customers acting as brand advocates'             },
    COHORT_RETENTION:     { icon:'fa-users',                   label:'Cohort Retention',              category:'customer',    format:'percent',  description:'Retention of a specific customer cohort'         },
    COHORT_REVENUE:       { icon:'fa-dollar-sign',             label:'Cohort Revenue',                category:'customer',    format:'currency', description:'Revenue from a specific customer cohort'         },
    COHORT_LTV:           { icon:'fa-gem',                     label:'Cohort LTV',                    category:'customer',    format:'currency', description:'Lifetime value for a specific cohort'            },

    /* ── §NEW.16  Marketing & Digital ────────────────────────── */
    IMPRESSIONS:          { icon:'fa-eye',                     label:'Impressions',                   category:'marketing',   format:'integer',  description:'Total number of times content was displayed'     },
    REACH:                { icon:'fa-broadcast-tower',         label:'Reach',                         category:'marketing',   format:'integer',  description:'Unique people who saw the content'               },
    CLICKS:               { icon:'fa-computer-mouse',          label:'Clicks',                        category:'marketing',   format:'integer',  description:'Total number of clicks'                          },
    CTR:                  { icon:'fa-percent',                 label:'Click-Through Rate',            category:'marketing',   format:'percent',  description:'Clicks as percentage of impressions'             },
    CPM:                  { icon:'fa-dollar-sign',             label:'Cost per Mille',                category:'marketing',   format:'currency', description:'Cost per thousand impressions'                   },
    CPA:                  { icon:'fa-person-walking-arrow-right',label:'Cost per Action',            category:'marketing',   format:'currency', description:'Average cost per completed action'               },
    ROAS:                 { icon:'fa-chart-line',              label:'Return on Ad Spend',            category:'marketing',   format:'number',   description:'Revenue generated per dollar of ad spend'        },
    ROI:                  { icon:'fa-chart-bar',               label:'Return on Investment',          category:'marketing',   format:'percent',  description:'Net profit as percentage of investment'          },
    ROE:                  { icon:'fa-building-columns',        label:'Return on Equity',              category:'marketing',   format:'percent',  description:'Net income as % of shareholders equity'          },
    ROA:                  { icon:'fa-coins',                   label:'Return on Assets',              category:'marketing',   format:'percent',  description:'Net income as % of total assets'                 },
    ROIC:                 { icon:'fa-circle-dollar-to-slot',   label:'Return on Invested Capital',   category:'marketing',   format:'percent',  description:'Returns generated on invested capital'           },
    EMAIL_OPEN_RATE:      { icon:'fa-envelope-open',           label:'Email Open Rate',               category:'marketing',   format:'percent',  description:'Percentage of emails opened'                     },
    EMAIL_CTR:            { icon:'fa-envelope',                label:'Email Click Rate',              category:'marketing',   format:'percent',  description:'Clicks per email sent'                           },
    SOCIAL_FOLLOWERS:     { icon:'fa-users',                   label:'Social Followers',              category:'marketing',   format:'integer',  description:'Total followers across social platforms'         },
    SOCIAL_ENGAGEMENT:    { icon:'fa-fire',                    label:'Social Engagement',             category:'marketing',   format:'percent',  description:'Interactions as % of followers'                  },
    SHARE_OF_VOICE:       { icon:'fa-microphone',              label:'Share of Voice',                category:'marketing',   format:'percent',  description:'Brand mentions vs total category mentions'       },
    ORGANIC_TRAFFIC:      { icon:'fa-magnifying-glass',        label:'Organic Traffic',               category:'marketing',   format:'integer',  description:'Visits from organic search'                      },
    PAID_TRAFFIC:         { icon:'fa-dollar-sign',             label:'Paid Traffic',                  category:'marketing',   format:'integer',  description:'Visits from paid campaigns'                      },
    DIRECT_TRAFFIC:       { icon:'fa-link',                    label:'Direct Traffic',                category:'marketing',   format:'integer',  description:'Visits from direct URL entry or bookmarks'       },
    REFERRAL_TRAFFIC:     { icon:'fa-share-nodes',             label:'Referral Traffic',              category:'marketing',   format:'integer',  description:'Visits from external referring sites'            },
    LANDING_PAGE_CVR:     { icon:'fa-file-circle-check',       label:'Landing Page CVR',              category:'marketing',   format:'percent',  description:'Visitor to conversion rate on landing pages'     },
    KEYWORD_RANKING:      { icon:'fa-ranking-star',            label:'Keyword Ranking',               category:'marketing',   format:'integer',  description:'Search engine position for target keywords'      },
    DOMAIN_AUTHORITY:     { icon:'fa-star',                    label:'Domain Authority',              category:'marketing',   format:'score',    description:'Website authority score for SEO'                 },
    BACKLINK_COUNT:       { icon:'fa-link',                    label:'Backlink Count',                category:'marketing',   format:'integer',  description:'Number of external sites linking to domain'      },

    /* ── §NEW.17  Finance & Accounting ───────────────────────── */
    EBITDA:               { icon:'fa-chart-bar',               label:'EBITDA',                        category:'finance',     format:'currency', description:'Earnings before interest tax depreciation'       },
    EBIT:                 { icon:'fa-chart-line',              label:'EBIT',                          category:'finance',     format:'currency', description:'Earnings before interest and tax'                },
    NET_INCOME:           { icon:'fa-sack-dollar',             label:'Net Income',                    category:'finance',     format:'currency', description:'Total profit after all expenses and taxes'       },
    GROSS_PROFIT:         { icon:'fa-money-bill-trend-up',     label:'Gross Profit',                  category:'finance',     format:'currency', description:'Revenue minus cost of goods sold'                },
    OPERATING_PROFIT:     { icon:'fa-gear',                    label:'Operating Profit',              category:'finance',     format:'currency', description:'Profit from core business operations'           },
    FREE_CASH_FLOW:       { icon:'fa-water',                   label:'Free Cash Flow',                category:'finance',     format:'currency', description:'Operating cash flow minus capex'                 },
    OPERATING_CASH_FLOW:  { icon:'fa-dollar-sign',             label:'Operating Cash Flow',           category:'finance',     format:'currency', description:'Cash generated from operations'                  },
    CASH_BURN:            { icon:'fa-fire-flame-simple',       label:'Cash Burn Rate',                category:'finance',     format:'currency', description:'Monthly cash consumed by the business'           },
    RUNWAY:               { icon:'fa-plane-departure',         label:'Cash Runway',                   category:'finance',     format:'number',   description:'Months before running out of cash'               },
    TOTAL_ASSETS:         { icon:'fa-building-columns',        label:'Total Assets',                  category:'finance',     format:'currency', description:'Sum of all company assets'                       },
    TOTAL_LIABILITIES:    { icon:'fa-file-invoice-dollar',     label:'Total Liabilities',             category:'finance',     format:'currency', description:'Sum of all company obligations'                  },
    EQUITY:               { icon:'fa-scale-balanced',          label:'Shareholders Equity',           category:'finance',     format:'currency', description:'Total assets minus total liabilities'            },
    WORKING_CAPITAL:      { icon:'fa-coins',                   label:'Working Capital',               category:'finance',     format:'currency', description:'Current assets minus current liabilities'        },
    CAPEX:                { icon:'fa-hammer',                  label:'Capital Expenditure',           category:'finance',     format:'currency', description:'Spending on physical assets'                     },
    OPEX:                 { icon:'fa-money-bills',             label:'Operating Expenditure',         category:'finance',     format:'currency', description:'Day-to-day operational spending'                 },
    COST_OF_REVENUE:      { icon:'fa-truck',                   label:'Cost of Revenue',               category:'finance',     format:'currency', description:'Direct costs tied to revenue generation'         },
    TAX_RATE:             { icon:'fa-landmark',                label:'Effective Tax Rate',            category:'finance',     format:'percent',  description:'Tax paid as % of pre-tax income'                 },
    DEBT_TO_EQUITY:       { icon:'fa-scale-unbalanced-flip',   label:'Debt-to-Equity',                category:'finance',     format:'number',   description:'Total debt divided by shareholders equity'       },
    LEVERAGE_RATIO:       { icon:'fa-weight-hanging',          label:'Leverage Ratio',                category:'finance',     format:'number',   description:'Debt relative to earnings or assets'             },
    NET_DEBT:             { icon:'fa-minus',                   label:'Net Debt',                      category:'finance',     format:'currency', description:'Total debt minus cash and equivalents'           },
    BURN_MULTIPLE:        { icon:'fa-fire',                    label:'Burn Multiple',                 category:'finance',     format:'number',   description:'Cash burned per dollar of ARR added'             },
    RULE_OF_40:           { icon:'fa-check',                   label:'Rule of 40',                    category:'finance',     format:'number',   description:'Growth rate plus profit margin combined score'   },
    MAGIC_NUMBER:         { icon:'fa-wand-magic-sparkles',     label:'Sales Magic Number',            category:'finance',     format:'number',   description:'New ARR vs prior period S&M spend'               },
    DAYS_CASH_ON_HAND:    { icon:'fa-coins',                   label:'Days Cash on Hand',             category:'finance',     format:'number',   description:'Days operations can continue on current cash'    },

    /* ── §NEW.18  Operations & Supply Chain ──────────────────── */
    ORDER_FULFILLMENT_RATE:{ icon:'fa-box-open',               label:'Order Fulfillment Rate',        category:'operations',  format:'percent',  description:'Orders fulfilled on time and in full'            },
    OTIF:                 { icon:'fa-truck-fast',              label:'On Time In Full',               category:'operations',  format:'percent',  description:'Deliveries received on time and complete'        },
    STOCK_AVAILABILITY:   { icon:'fa-boxes-stacked',           label:'Stock Availability',            category:'operations',  format:'percent',  description:'% of SKUs available for order at any time'       },
    STOCKOUT_RATE:        { icon:'fa-box',                     label:'Stockout Rate',                 category:'operations',  format:'percent',  description:'Frequency of items being out of stock'           },
    OVERSTOCK_RATE:       { icon:'fa-warehouse',               label:'Overstock Rate',                category:'operations',  format:'percent',  description:'Inventory held in excess of demand'              },
    PERFECT_ORDER_RATE:   { icon:'fa-circle-check',            label:'Perfect Order Rate',            category:'operations',  format:'percent',  description:'Orders delivered error-free first time'          },
    SUPPLIER_LEAD_TIME:   { icon:'fa-truck-arrow-right',       label:'Supplier Lead Time',            category:'operations',  format:'time',     description:'Average days from PO to receipt'                 },
    SUPPLIER_DEFECT_RATE: { icon:'fa-triangle-exclamation',    label:'Supplier Defect Rate',          category:'operations',  format:'percent',  description:'Defective units received from suppliers'         },
    WAREHOUSE_UTILIZATION:{ icon:'fa-warehouse',               label:'Warehouse Utilization',         category:'operations',  format:'percent',  description:'Used warehouse space as % of total capacity'     },
    PICKING_ACCURACY:     { icon:'fa-check-double',            label:'Picking Accuracy',              category:'operations',  format:'percent',  description:'Correct items picked in warehouse'               },
    SHIPPING_ACCURACY:    { icon:'fa-ship',                    label:'Shipping Accuracy',             category:'operations',  format:'percent',  description:'Orders shipped to correct address first time'    },
    PRODUCTION_YIELD:     { icon:'fa-industry',                label:'Production Yield',              category:'operations',  format:'percent',  description:'Good output as % of total production'            },
    EQUIPMENT_UPTIME:     { icon:'fa-gear',                    label:'Equipment Uptime',              category:'operations',  format:'percent',  description:'Machine operational time as % of scheduled time' },
    OEE:                  { icon:'fa-gauge',                   label:'Overall Equipment Effectiveness',category:'operations', format:'percent',  description:'Availability times Performance times Quality'    },
    DOWNTIME:             { icon:'fa-power-off',               label:'Downtime',                      category:'operations',  format:'time',     description:'Time system or equipment was unavailable'        },
    ENERGY_CONSUMPTION:   { icon:'fa-bolt',                    label:'Energy Consumption',            category:'operations',  format:'number',   description:'Total energy used per period'                    },
    ENERGY_INTENSITY:     { icon:'fa-plug',                    label:'Energy Intensity',              category:'operations',  format:'number',   description:'Energy used per unit of output'                  },
    CARBON_FOOTPRINT:     { icon:'fa-cloud',                   label:'Carbon Footprint',              category:'operations',  format:'number',   description:'CO2 equivalent emissions per period'             },

    /* ── §NEW.19  HR & People ─────────────────────────────────── */
    ATTRITION_RATE:       { icon:'fa-user-minus',              label:'Attrition Rate',                category:'people',      format:'percent',  description:'Employee turnover rate'                          },
    VOLUNTARY_ATTRITION:  { icon:'fa-door-open',               label:'Voluntary Attrition',           category:'people',      format:'percent',  description:'Turnover from employee-initiated departures'     },
    INVOLUNTARY_ATTRITION:{ icon:'fa-door-closed',             label:'Involuntary Attrition',         category:'people',      format:'percent',  description:'Turnover from company-initiated departures'      },
    RETENTION_RATE_HR:    { icon:'fa-people-arrows',           label:'Staff Retention Rate',          category:'people',      format:'percent',  description:'% of employees remaining over the period'        },
    TENURE_AVG:           { icon:'fa-id-badge',                label:'Average Tenure',                category:'people',      format:'number',   description:'Average length of employee service in months'   },
    ABSENTEEISM_RATE:     { icon:'fa-calendar-xmark',          label:'Absenteeism Rate',              category:'people',      format:'percent',  description:'Unplanned absences as % of working days'         },
    TRAINING_COMPLETION:  { icon:'fa-graduation-cap',          label:'Training Completion',           category:'people',      format:'percent',  description:'% of employees completing required training'     },
    TRAINING_HOURS:       { icon:'fa-book-open',               label:'Training Hours per Employee',   category:'people',      format:'number',   description:'Average training hours per employee per period'  },
    PROMOTION_RATE:       { icon:'fa-arrow-up-from-bracket',   label:'Promotion Rate',                category:'people',      format:'percent',  description:'% of employees promoted per period'              },
    INTERNAL_FILL_RATE:   { icon:'fa-people-carry-box',        label:'Internal Fill Rate',            category:'people',      format:'percent',  description:'% of open roles filled from internal candidates' },
    OFFER_ACCEPTANCE_RATE:{ icon:'fa-check',                   label:'Offer Acceptance Rate',         category:'people',      format:'percent',  description:'% of job offers accepted by candidates'          },
    DIVERSITY_RATIO:      { icon:'fa-people-group',            label:'Diversity Ratio',               category:'people',      format:'percent',  description:'Representation of underrepresented groups'       },
    PAY_EQUITY_RATIO:     { icon:'fa-scale-balanced',          label:'Pay Equity Ratio',              category:'people',      format:'number',   description:'Salary comparison across demographic groups'    },
    ESAT:                 { icon:'fa-face-grin',               label:'Employee Satisfaction',         category:'people',      format:'score',    description:'Employee satisfaction survey score'              },
    ENPS:                 { icon:'fa-heart',                   label:'Employee NPS',                  category:'people',      format:'score',    description:'Employee net promoter score'                     },
    MANAGER_EFFECTIVENESS:{ icon:'fa-user-tie',                label:'Manager Effectiveness',         category:'people',      format:'score',    description:'Manager performance rating from direct reports'  },
    REVENUE_PER_HEADCOUNT:{ icon:'fa-dollar-sign',             label:'Revenue per Headcount',         category:'people',      format:'currency', description:'Revenue divided by full-time equivalent count'   },
    COST_PER_HIRE:        { icon:'fa-user-plus',               label:'Cost per Hire',                 category:'people',      format:'currency', description:'Total recruiting cost per successful hire'       },

    /* ── §NEW.20  Technology & Engineering ───────────────────── */
    DEPLOYMENT_FREQUENCY: { icon:'fa-code-branch',             label:'Deployment Frequency',          category:'technology',  format:'number',   description:'Number of deployments per period'                },
    LEAD_TIME_FOR_CHANGES:{ icon:'fa-clock',                   label:'Lead Time for Changes',         category:'technology',  format:'time',     description:'Time from code commit to production'             },
    CHANGE_FAILURE_RATE:  { icon:'fa-bug',                     label:'Change Failure Rate',           category:'technology',  format:'percent',  description:'% of deployments causing production failure'     },
    MTTR:                 { icon:'fa-wrench',                  label:'Mean Time to Recover',          category:'technology',  format:'time',     description:'Time to recover from a production incident'      },
    AVAILABILITY:         { icon:'fa-circle-check',            label:'System Availability',           category:'technology',  format:'percent',  description:'Time system is available and operational'        },
    LATENCY:              { icon:'fa-bolt',                    label:'API Latency',                   category:'technology',  format:'time',     description:'Average response time for API calls'             },
    P99_LATENCY:          { icon:'fa-gauge-high',              label:'P99 Latency',                   category:'technology',  format:'time',     description:'99th percentile response time'                   },
    ERROR_RATE_API:       { icon:'fa-triangle-exclamation',    label:'API Error Rate',                category:'technology',  format:'percent',  description:'Percentage of API calls returning errors'        },
    THROUGHPUT_RPS:       { icon:'fa-forward',                 label:'Throughput RPS',                category:'technology',  format:'number',   description:'Requests processed per second'                   },
    CODE_COVERAGE:        { icon:'fa-code',                    label:'Code Coverage',                 category:'technology',  format:'percent',  description:'% of codebase covered by automated tests'       },
    TECHNICAL_DEBT_RATIO: { icon:'fa-screwdriver-wrench',      label:'Technical Debt Ratio',          category:'technology',  format:'percent',  description:'Cost to fix vs total development cost'           },
    SPRINT_VELOCITY:      { icon:'fa-gauge',                   label:'Sprint Velocity',               category:'technology',  format:'number',   description:'Story points completed per sprint'               },
    BUG_RESOLUTION_TIME:  { icon:'fa-bug',                     label:'Bug Resolution Time',           category:'technology',  format:'time',     description:'Average time to resolve a reported bug'          },
    FEATURE_DELIVERY_RATE:{ icon:'fa-box-open',                label:'Feature Delivery Rate',         category:'technology',  format:'percent',  description:'Features shipped vs committed per sprint'        },
    SECURITY_INCIDENTS:   { icon:'fa-shield',                  label:'Security Incidents',            category:'technology',  format:'integer',  description:'Number of security events per period'            },
    PATCH_COMPLIANCE:     { icon:'fa-circle-check',            label:'Patch Compliance',              category:'technology',  format:'percent',  description:'Systems patched within policy timeframe'         },
    CLOUD_COST_EFFICIENCY:{ icon:'fa-cloud',                   label:'Cloud Cost Efficiency',         category:'technology',  format:'percent',  description:'Actual vs optimized cloud spend ratio'           },
    INFRASTRUCTURE_COST:  { icon:'fa-server',                  label:'Infrastructure Cost',           category:'technology',  format:'currency', description:'Total IT infrastructure spend per period'        },
    LICENSE_UTILIZATION:  { icon:'fa-key',                     label:'License Utilization',           category:'technology',  format:'percent',  description:'% of software licenses actively used'           },
    DATA_QUALITY_SCORE:   { icon:'fa-database',                label:'Data Quality Score',            category:'technology',  format:'score',    description:'Accuracy and completeness of data assets'        },

    /* ── §NEW.21  Insurance-specific ─────────────────────────── */
    COMBINED_RATIO:       { icon:'fa-scale-balanced',          label:'Combined Ratio',                category:'insurance',   format:'percent',  description:'Loss ratio plus expense ratio'                   },
    WRITTEN_PREMIUM:      { icon:'fa-file-shield',             label:'Written Premium',               category:'insurance',   format:'currency', description:'Total premium written in period'                 },
    EARNED_PREMIUM:       { icon:'fa-check-square',            label:'Earned Premium',                category:'insurance',   format:'currency', description:'Premium recognized as earned revenue'            },
    CLAIMS_PAID:          { icon:'fa-hand-holding-dollar',     label:'Claims Paid',                   category:'insurance',   format:'currency', description:'Total claim payments in period'                  },
    CLAIMS_INCURRED:      { icon:'fa-file-medical',            label:'Claims Incurred',               category:'insurance',   format:'currency', description:'Total claims incurred including IBNR'            },
    RESERVE_ADEQUACY:     { icon:'fa-shield-halved',           label:'Reserve Adequacy',              category:'insurance',   format:'percent',  description:'Claims reserves vs projected liabilities'        },
    POLICY_IN_FORCE:      { icon:'fa-file-shield',             label:'Policies in Force',             category:'insurance',   format:'integer',  description:'Total active policies at period end'             },
    NEW_BUSINESS_PREMIUM: { icon:'fa-plus',                    label:'New Business Premium',          category:'insurance',   format:'currency', description:'Premium from newly written policies'             },
    RENEWAL_PREMIUM:      { icon:'fa-arrows-rotate',           label:'Renewal Premium',               category:'insurance',   format:'currency', description:'Premium from policy renewals'                    },
    AVERAGE_PREMIUM:      { icon:'fa-dollar-sign',             label:'Average Premium',               category:'insurance',   format:'currency', description:'Mean premium per policy'                         },
    PERSISTENCY_RATE:     { icon:'fa-clock',                   label:'Persistency Rate',              category:'insurance',   format:'percent',  description:'Policies remaining in force beyond first year'   },
    CLAIM_FREQUENCY:      { icon:'fa-repeat',                  label:'Claim Frequency',               category:'insurance',   format:'percent',  description:'Number of claims per policy in force'            },
    CLAIM_SEVERITY:       { icon:'fa-dollar-sign',             label:'Claim Severity',                category:'insurance',   format:'currency', description:'Average cost per claim paid'                     },
    REINSURANCE_RATIO:    { icon:'fa-shield',                  label:'Reinsurance Ratio',             category:'insurance',   format:'percent',  description:'Ceded premium as % of gross written premium'     },
    SOLVENCY_RATIO:       { icon:'fa-building-columns',        label:'Solvency Ratio',                category:'insurance',   format:'percent',  description:'Available capital vs required capital'           },
    INVESTMENT_INCOME:    { icon:'fa-chart-line',              label:'Investment Income',             category:'insurance',   format:'currency', description:'Returns from invested reserves'                  },

    /* ── §NEW.22  Retail & E-commerce ─────────────────────────── */
    SAME_STORE_SALES:     { icon:'fa-store',                   label:'Same Store Sales',              category:'retail',      format:'percent',  description:'Sales growth from existing store locations'      },
    BASKET_SIZE:          { icon:'fa-cart-shopping',           label:'Average Basket Size',           category:'retail',      format:'currency', description:'Average transaction value per visit'             },
    ITEMS_PER_BASKET:     { icon:'fa-bag-shopping',            label:'Items per Basket',              category:'retail',      format:'number',   description:'Average number of items per transaction'         },
    FOOT_TRAFFIC:         { icon:'fa-person-walking',          label:'Foot Traffic',                  category:'retail',      format:'integer',  description:'Number of in-store or venue visitors'            },
    CONVERSION_WALK_IN:   { icon:'fa-store',                   label:'Walk-in Conversion',            category:'retail',      format:'percent',  description:'Walk-ins converted to purchasers'                },
    CART_ABANDONMENT:     { icon:'fa-cart-arrow-down',         label:'Cart Abandonment Rate',         category:'retail',      format:'percent',  description:'% of carts started but not completed'           },
    CHECKOUT_COMPLETION:  { icon:'fa-circle-check',            label:'Checkout Completion Rate',      category:'retail',      format:'percent',  description:'% of checkouts successfully completed'          },
    GMV:                  { icon:'fa-dollar-sign',             label:'Gross Merchandise Value',       category:'retail',      format:'currency', description:'Total value of merchandise sold'                 },
    TAKE_RATE:            { icon:'fa-percent',                 label:'Take Rate',                     category:'retail',      format:'percent',  description:'Platform fee as % of gross merchandise value'   },
    STOCK_TURN:           { icon:'fa-boxes-stacked',           label:'Stock Turn',                    category:'retail',      format:'number',   description:'Times inventory is sold and replaced per period' },
    SELL_THROUGH_RATE:    { icon:'fa-tags',                    label:'Sell-Through Rate',             category:'retail',      format:'percent',  description:'Units sold vs units received as % in period'     },
    MARKDOWN_RATE:        { icon:'fa-tag',                     label:'Markdown Rate',                 category:'retail',      format:'percent',  description:'Revenue lost to price reductions'                },
    LOYALTY_REDEMPTION:   { icon:'fa-star',                    label:'Loyalty Redemption Rate',       category:'retail',      format:'percent',  description:'Loyalty points redeemed vs earned'               },

    /* ── §NEW.23  Real Estate & Property ─────────────────────── */
    NOI:                  { icon:'fa-building',                label:'Net Operating Income',          category:'realestate',  format:'currency', description:'Gross income minus operating expenses'           },
    CAP_RATE:             { icon:'fa-percent',                 label:'Cap Rate',                      category:'realestate',  format:'percent',  description:'NOI divided by asset market value'               },
    OCCUPANCY_RATE_RE:    { icon:'fa-building',                label:'Property Occupancy Rate',       category:'realestate',  format:'percent',  description:'% of leasable area that is occupied'            },
    VACANCY_RATE:         { icon:'fa-door-open',               label:'Vacancy Rate',                  category:'realestate',  format:'percent',  description:'% of leasable area that is vacant'              },
    RENT_PSF:             { icon:'fa-ruler-combined',          label:'Rent per Sq Ft',                category:'realestate',  format:'currency', description:'Average rent per square foot'                    },
    GROSS_YIELD:          { icon:'fa-percent',                 label:'Gross Yield',                   category:'realestate',  format:'percent',  description:'Annual gross rent as % of property value'        },
    NET_YIELD:            { icon:'fa-percent',                 label:'Net Yield',                     category:'realestate',  format:'percent',  description:'Annual net rent as % of property value'          },
    LEASE_RENEWAL_RATE:   { icon:'fa-arrows-rotate',           label:'Lease Renewal Rate',            category:'realestate',  format:'percent',  description:'% of leases renewed at expiry'                   },
    RENT_COLLECTION_RATE: { icon:'fa-hand-holding-dollar',     label:'Rent Collection Rate',          category:'realestate',  format:'percent',  description:'% of rent due collected on time'                 },
    TENANT_RETENTION:     { icon:'fa-people-roof',             label:'Tenant Retention',              category:'realestate',  format:'percent',  description:'% of tenants renewing or staying'                },
    DAYS_ON_MARKET:       { icon:'fa-clock',                   label:'Days on Market',                category:'realestate',  format:'number',   description:'Average listing days before sale or lease'       },
    PRICE_PER_SQFT:       { icon:'fa-ruler',                   label:'Price per Sq Ft',               category:'realestate',  format:'currency', description:'Transaction price per square foot'               },

    /* ── §NEW.24  Project & Portfolio ────────────────────────── */
    PROJECT_COMPLETION:   { icon:'fa-clipboard-check',         label:'Project Completion Rate',       category:'project',     format:'percent',  description:'% of projects completed on time'                 },
    BUDGET_UTILIZATION:   { icon:'fa-coins',                   label:'Budget Utilization',            category:'project',     format:'percent',  description:'Spent vs total approved project budget'          },
    SCOPE_CHANGE_RATE:    { icon:'fa-arrows-up-down-left-right',label:'Scope Change Rate',            category:'project',     format:'percent',  description:'% of projects with scope changes'                },
    MILESTONE_ACH:        { icon:'fa-flag',                    label:'Milestone Achievement',         category:'project',     format:'percent',  description:'% of milestones hit on schedule'                 },
    RESOURCE_ALLOCATION:  { icon:'fa-people-carry-box',        label:'Resource Allocation',           category:'project',     format:'percent',  description:'% of resource capacity allocated to projects'    },
    PROJECT_ROI:          { icon:'fa-chart-bar',               label:'Project ROI',                   category:'project',     format:'percent',  description:'Return generated by project investment'          },
    EARNED_VALUE:         { icon:'fa-dollar-sign',             label:'Earned Value',                  category:'project',     format:'currency', description:'Budgeted cost of work actually performed'        },
    COST_PERFORMANCE_IDX: { icon:'fa-gauge',                   label:'Cost Performance Index',        category:'project',     format:'number',   description:'Earned value divided by actual cost'             },
    SCHEDULE_PERFORMANCE: { icon:'fa-clock',                   label:'Schedule Performance Index',    category:'project',     format:'number',   description:'Earned value divided by planned value'           },
    REQUIREMENTS_COVERAGE:{ icon:'fa-list-check',              label:'Requirements Coverage',         category:'project',     format:'percent',  description:'Requirements addressed in current delivery'      },

    /* ── §NEW.25  Market & Macro ─────────────────────────────── */
    MARKET_SHARE:         { icon:'fa-pie-chart',               label:'Market Share',                  category:'market',      format:'percent',  description:'Company revenue as % of total market'            },
    MARKET_PENETRATION:   { icon:'fa-arrows-to-dot',           label:'Market Penetration',            category:'market',      format:'percent',  description:'% of target market converted to customers'       },
    MARKET_GROWTH:        { icon:'fa-chart-line',              label:'Market Growth',                 category:'market',      format:'percent',  description:'Total addressable market growth rate'            },
    TAM:                  { icon:'fa-globe',                   label:'Total Addressable Market',      category:'market',      format:'currency', description:'Total potential revenue opportunity'             },
    SAM:                  { icon:'fa-magnifying-glass',        label:'Serviceable Addressable Market',category:'market',      format:'currency', description:'Portion of TAM that can be targeted'            },
    SOM:                  { icon:'fa-crosshairs',              label:'Serviceable Obtainable Market', category:'market',      format:'currency', description:'Portion of SAM realistically capturable'         },
    PRICE_ELASTICITY:     { icon:'fa-arrows-up-down',          label:'Price Elasticity',              category:'market',      format:'number',   description:'% demand change per % price change'             },
    NET_REVENUE_PER_UNIT: { icon:'fa-box',                     label:'Net Revenue per Unit',          category:'market',      format:'currency', description:'Net revenue divided by units sold'               },
    BREAK_EVEN:           { icon:'fa-equals',                  label:'Break-Even Point',              category:'market',      format:'number',   description:'Units or revenue needed to cover costs'          },
  };

  /* ══════════════════════════════════════════════════════════════════
     §2  TREND WORDING
  ══════════════════════════════════════════════════════════════════ */
  const TREND_CONFIG = {
    positive: {
      growth:      { verb:'increased',    noun:'growth',      direction:'up',    sentiment:'Strong'       },
      summary:     { verb:'accumulated',  noun:'total',       direction:'up',    sentiment:'Solid'        },
      average:     { verb:'averaging',    noun:'average',     direction:'stable',sentiment:'Consistent'   },
      best:        { verb:'achieved',     noun:'peak',        direction:'up',    sentiment:'Excellent'    },
      worst:       { verb:'recovered',    noun:'recovery',    direction:'up',    sentiment:'Improving'    },
      performance: { verb:'exceeded',     noun:'target',      direction:'up',    sentiment:'Outstanding'  },
      count:       { verb:'counted',      noun:'items',       direction:'up',    sentiment:'Good'         },
      rate:        { verb:'improved',     noun:'rate',        direction:'up',    sentiment:'Positive'     },
      comparison:  { verb:'outperformed', noun:'benchmark',   direction:'up',    sentiment:'Leading'      },
      margin:      { verb:'expanded',     noun:'margin',      direction:'up',    sentiment:'Profitable'   },
      efficiency:  { verb:'optimized',    noun:'efficiency',  direction:'up',    sentiment:'Efficient'    },
      time:        { verb:'reduced',      noun:'duration',    direction:'down',  sentiment:'Faster'       },
      health:      { verb:'strengthened', noun:'health',      direction:'up',    sentiment:'Healthy'      },
      revenue:     { verb:'grew',         noun:'revenue',     direction:'up',    sentiment:'Strong'       },
      customer:    { verb:'expanded',     noun:'base',        direction:'up',    sentiment:'Growing'      },
      marketing:   { verb:'improved',     noun:'performance', direction:'up',    sentiment:'Effective'    },
      finance:     { verb:'increased',    noun:'value',       direction:'up',    sentiment:'Solid'        },
      operations:  { verb:'improved',     noun:'operations',  direction:'up',    sentiment:'Efficient'    },
      people:      { verb:'strengthened', noun:'workforce',   direction:'up',    sentiment:'Engaged'      },
      technology:  { verb:'improved',     noun:'reliability', direction:'up',    sentiment:'Stable'       },
      insurance:   { verb:'improved',     noun:'performance', direction:'up',    sentiment:'Strong'       },
      retail:      { verb:'grew',         noun:'sales',       direction:'up',    sentiment:'Performing'   },
      realestate:  { verb:'appreciated',  noun:'value',       direction:'up',    sentiment:'Positive'     },
      project:     { verb:'progressed',   noun:'delivery',    direction:'up',    sentiment:'On track'     },
      market:      { verb:'expanded',     noun:'position',    direction:'up',    sentiment:'Growing'      },
    },
    negative: {
      growth:      { verb:'declined',       noun:'decline',    direction:'down',  sentiment:'Concerning'       },
      summary:     { verb:'reduced',        noun:'reduction',  direction:'down',  sentiment:'Below target'     },
      average:     { verb:'dropped',        noun:'drop',       direction:'down',  sentiment:'Below average'    },
      best:        { verb:'missed',         noun:'opportunity',direction:'down',  sentiment:'Underperforming'  },
      worst:       { verb:'hit',            noun:'low',        direction:'down',  sentiment:'Critical'         },
      performance: { verb:'missed',         noun:'target',     direction:'down',  sentiment:'Behind'           },
      count:       { verb:'lost',           noun:'items',      direction:'down',  sentiment:'Reduced'          },
      rate:        { verb:'dropped',        noun:'rate',       direction:'down',  sentiment:'Declining'        },
      comparison:  { verb:'underperformed', noun:'benchmark',  direction:'down',  sentiment:'Behind'           },
      margin:      { verb:'contracted',     noun:'margin',     direction:'down',  sentiment:'Pressure'         },
      efficiency:  { verb:'degraded',       noun:'efficiency', direction:'down',  sentiment:'Inefficient'      },
      time:        { verb:'increased',      noun:'duration',   direction:'up',    sentiment:'Slower'           },
      health:      { verb:'weakened',       noun:'health',     direction:'down',  sentiment:'Attention needed' },
      revenue:     { verb:'fell',           noun:'revenue',    direction:'down',  sentiment:'Declining'        },
      customer:    { verb:'contracted',     noun:'base',       direction:'down',  sentiment:'Shrinking'        },
      marketing:   { verb:'weakened',       noun:'performance',direction:'down',  sentiment:'Underperforming'  },
      finance:     { verb:'decreased',      noun:'value',      direction:'down',  sentiment:'Pressured'        },
      operations:  { verb:'degraded',       noun:'operations', direction:'down',  sentiment:'Disrupted'        },
      people:      { verb:'weakened',       noun:'workforce',  direction:'down',  sentiment:'Disengaged'       },
      technology:  { verb:'degraded',       noun:'reliability',direction:'down',  sentiment:'Unstable'         },
      insurance:   { verb:'worsened',       noun:'performance',direction:'down',  sentiment:'Concerning'       },
      retail:      { verb:'declined',       noun:'sales',      direction:'down',  sentiment:'Declining'        },
      realestate:  { verb:'depreciated',    noun:'value',      direction:'down',  sentiment:'Declining'        },
      project:     { verb:'slipped',        noun:'delivery',   direction:'down',  sentiment:'At risk'          },
      market:      { verb:'contracted',     noun:'position',   direction:'down',  sentiment:'Weakening'        },
    },
    neutral: {
      growth:      { verb:'remained stable',  noun:'stability',  direction:'flat',  sentiment:'Stable'      },
      summary:     { verb:'maintained',       noun:'level',      direction:'flat',  sentiment:'Consistent'  },
      average:     { verb:'held at',          noun:'average',    direction:'flat',  sentiment:'Steady'      },
      best:        { verb:'sustained',        noun:'performance',direction:'flat',  sentiment:'Maintained'  },
      worst:       { verb:'stayed at',        noun:'level',      direction:'flat',  sentiment:'Unchanged'   },
      performance: { verb:'on track',         noun:'target',     direction:'flat',  sentiment:'On target'   },
      count:       { verb:'unchanged',        noun:'count',      direction:'flat',  sentiment:'Consistent'  },
      rate:        { verb:'held steady',      noun:'rate',       direction:'flat',  sentiment:'Stable'      },
      comparison:  { verb:'matched',          noun:'benchmark',  direction:'flat',  sentiment:'In line'     },
      margin:      { verb:'maintained',       noun:'margin',     direction:'flat',  sentiment:'Stable'      },
      efficiency:  { verb:'sustained',        noun:'efficiency', direction:'flat',  sentiment:'Consistent'  },
      time:        { verb:'steady',           noun:'duration',   direction:'flat',  sentiment:'Consistent'  },
      health:      { verb:'stable',           noun:'health',     direction:'flat',  sentiment:'Normal'      },
      revenue:     { verb:'held steady',      noun:'revenue',    direction:'flat',  sentiment:'Stable'      },
      customer:    { verb:'maintained',       noun:'base',       direction:'flat',  sentiment:'Stable'      },
      marketing:   { verb:'held steady',      noun:'performance',direction:'flat',  sentiment:'Consistent'  },
      finance:     { verb:'maintained',       noun:'value',      direction:'flat',  sentiment:'Stable'      },
      operations:  { verb:'sustained',        noun:'operations', direction:'flat',  sentiment:'Consistent'  },
      people:      { verb:'maintained',       noun:'workforce',  direction:'flat',  sentiment:'Steady'      },
      technology:  { verb:'maintained',       noun:'reliability',direction:'flat',  sentiment:'Consistent'  },
      insurance:   { verb:'maintained',       noun:'performance',direction:'flat',  sentiment:'Stable'      },
      retail:      { verb:'held steady',      noun:'sales',      direction:'flat',  sentiment:'Stable'      },
      realestate:  { verb:'maintained',       noun:'value',      direction:'flat',  sentiment:'Stable'      },
      project:     { verb:'maintained pace',  noun:'delivery',   direction:'flat',  sentiment:'On track'    },
      market:      { verb:'maintained',       noun:'position',   direction:'flat',  sentiment:'Stable'      },
    },
  };

  /* ══════════════════════════════════════════════════════════════════
     §3  PERIOD LABEL HELPERS
  ══════════════════════════════════════════════════════════════════ */
  const MONTH_NAMES   = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const QUARTER_NAMES = ['Q1','Q2','Q3','Q4'];
  const mLbl = i => MONTH_NAMES[i]   ?? `M${i+1}`;
  const qLbl = i => QUARTER_NAMES[i] ?? `Q${i+1}`;

  /* ══════════════════════════════════════════════════════════════════
     §4  VALUE FORMATTER
         Extends original formatValue() with: 'time', 'score', 'currency', 'integer'
         + unit prefix support for ALL number types
  ══════════════════════════════════════════════════════════════════ */
  function formatValue(value, key, unit) {
    const cfg    = KPI_CONFIG[key] ?? {};
    const fmt    = cfg.format ?? 'number';
    const abs    = Math.abs(value);
    const sign   = value < 0 ? '−' : (value > 0 ? '+' : '');
    const u      = unit ? `${unit} ` : '';

    switch (fmt) {
      case 'percent':
        return `${sign}${abs.toFixed(1)}%`;

      case 'integer':
        return `${sign}${Math.round(abs).toLocaleString()}`;

      case 'score':
        return `${sign}${abs.toFixed(1)}`;

      case 'time':
        if (abs >= 60) {
          const h = Math.floor(abs / 60), m = Math.round(abs % 60);
          return `${sign}${h}h ${m}m`;
        }
        return `${sign}${Math.round(abs)} min`;

      case 'currency':
        if (abs >= 1000000) return `${u}${sign}${(abs/1000000).toFixed(2)}M`;
        if (abs >= 1000)    return `${u}${sign}${(abs/1000).toFixed(1)}K`;
        return `${u}${sign}${abs.toLocaleString()}`;

      default: // 'number'
        if (abs >= 1000000) return `${u}${sign}${(abs/1000000).toFixed(2)}M`;
        if (abs >= 1000)    return `${u}${sign}${(abs/1000).toFixed(1)}K`;
        // integer if whole number
        return `${u}${sign}${abs % 1 === 0 ? abs.toLocaleString() : abs.toFixed(1)}`;
    }
  }

  /* ══════════════════════════════════════════════════════════════════
     §5  TREND & THEME HELPERS  — preserved from source
  ══════════════════════════════════════════════════════════════════ */
  function getValueTrend(value) {
    if (value > 0) return 'positive';
    if (value < 0) return 'negative';
    return 'neutral';
  }

  // Maps to project theme CSS classes (insight-card variant)
  function getTheme(trend, category) {
    if (category === 'worst') return 'theme-warning';  // amber
    if (category === 'best')  return 'theme-positive'; // green
    return { positive:'theme-positive', negative:'theme-negative', neutral:'theme-neutral' }[trend] ?? 'theme-neutral';
  }

  function getTrendWording(trend, category) {
    return TREND_CONFIG[trend]?.[category] ?? TREND_CONFIG[trend]?.['summary'] ?? {};
  }

  /* ══════════════════════════════════════════════════════════════════
     §6  BODY TEXT GENERATOR  — original switch + extended categories
  ══════════════════════════════════════════════════════════════════ */
  function generateBody(config, value, wording, opts) {
    const abs      = Math.abs(value);
    const trend    = getValueTrend(value);
    const positive = trend === 'positive';
    const negative = trend === 'negative';
    const metric   = opts?.metric ?? config.label;
    const pct      = abs.toFixed(1) + '%';

    switch (config.category) {
      case 'growth':
        if (positive) return `${wording.sentiment} ${wording.noun} of ${pct} recorded. ${config.description} showing upward momentum.`;
        if (negative) return `${wording.sentiment} ${wording.noun} of ${pct} observed. Review underlying factors impacting ${metric}.`;
        return `${wording.sentiment} performance — no significant change. ${config.description} maintaining current levels.`;

      case 'summary':
        return `${wording.sentiment} ${config.description.toLowerCase()}. ${positive ? 'Above' : negative ? 'Below' : 'At'} expected levels.`;

      case 'average':
        return `${wording.sentiment} ${config.description.toLowerCase()}. ${positive ? 'Trending above' : negative ? 'Trending below' : 'Aligned with'} historical patterns.`;

      case 'best':
        return `${wording.sentiment} performance — ${config.description.toLowerCase()} in the measured period. ${positive ? 'New high achieved!' : 'Maintaining peak performance.'}`;

      case 'worst':
        return `${wording.sentiment} — ${config.description.toLowerCase()}. ${negative ? 'Requires immediate attention.' : 'Showing signs of recovery.'}`;

      case 'performance':
        return `${wording.sentiment} ${config.description.toLowerCase()}. ${positive ? 'Exceeding expectations!' : negative ? 'Action plan recommended.' : 'On track to meet goals.'}`;

      case 'count':
        return `${wording.sentiment} — ${config.description.toLowerCase()}. ${positive ? 'Volume expanding.' : negative ? 'Volume declining — investigate.' : 'Unchanged from prior period.'}`;

      case 'rate':
        return `${wording.sentiment} ${config.description.toLowerCase()}. ${positive ? 'Improvement demonstrated.' : negative ? 'Decline noted — review drivers.' : 'Rate stable.'}`;

      case 'comparison':
        return `${wording.sentiment} relative to ${config.description.toLowerCase().replace('comparison with ','').replace('comparison — ','')}. ${positive ? 'Outperforming benchmark.' : negative ? 'Gap identified.' : 'In line with reference.'}`;

      case 'margin':
        return `${wording.sentiment} ${config.description.toLowerCase()}. ${positive ? 'Expansion driving profitability.' : negative ? 'Margin pressure observed.' : 'Margins stable.'}`;

      case 'efficiency':
        return `${wording.sentiment} ${config.description.toLowerCase()}. ${positive ? 'Optimization efforts paying off.' : negative ? 'Efficiency gaps identified.' : 'Operations running smoothly.'}`;

      case 'time':
        return `${wording.sentiment} ${config.description.toLowerCase()}. ${positive ? 'Process acceleration achieved.' : negative ? 'Delays detected.' : 'Timing consistent.'}`;

      case 'health':
        return `${wording.sentiment} ${config.description.toLowerCase()}. ${positive ? 'Metrics improving.' : negative ? 'Attention required.' : 'Status normal.'}`;

      case 'revenue':
        return `${wording.sentiment} ${wording.noun} — ${config.description.toLowerCase()}. ${positive ? 'Revenue momentum is strong.' : negative ? 'Revenue pressure needs addressing.' : 'Revenue is holding steady.'}`;
      case 'customer':
        return `${wording.sentiment} customer ${wording.noun}. ${config.description.toLowerCase()}. ${positive ? 'Customer base expanding.' : negative ? 'Retention actions recommended.' : 'Customer metrics stable.'}`;
      case 'marketing':
        return `${wording.sentiment} marketing ${wording.noun}. ${config.description.toLowerCase()}. ${positive ? 'Campaigns performing well.' : negative ? 'Review campaign strategy.' : 'Performance within expectations.'}`;
      case 'finance':
        return `${wording.sentiment} financial ${wording.noun}. ${config.description.toLowerCase()}. ${positive ? 'Financial health improving.' : negative ? 'Financial review recommended.' : 'Financials stable.'}`;
      case 'operations':
        return `${wording.sentiment} operational ${wording.noun}. ${config.description.toLowerCase()}. ${positive ? 'Operations improving.' : negative ? 'Operational review needed.' : 'Operations stable.'}`;
      case 'people':
        return `${wording.sentiment} people ${wording.noun}. ${config.description.toLowerCase()}. ${positive ? 'Workforce metrics positive.' : negative ? 'People strategy review needed.' : 'Workforce metrics stable.'}`;
      case 'technology':
        return `${wording.sentiment} technology ${wording.noun}. ${config.description.toLowerCase()}. ${positive ? 'Systems performing well.' : negative ? 'Technical review recommended.' : 'Systems stable.'}`;
      case 'insurance':
        return `${wording.sentiment} insurance ${wording.noun}. ${config.description.toLowerCase()}. ${positive ? 'Portfolio performing well.' : negative ? 'Underwriting review recommended.' : 'Portfolio stable.'}`;
      case 'retail':
        return `${wording.sentiment} retail ${wording.noun}. ${config.description.toLowerCase()}. ${positive ? 'Sales momentum is positive.' : negative ? 'Sales strategy review needed.' : 'Sales performance steady.'}`;
      case 'realestate':
        return `${wording.sentiment} property ${wording.noun}. ${config.description.toLowerCase()}. ${positive ? 'Property metrics improving.' : negative ? 'Portfolio review recommended.' : 'Property metrics stable.'}`;
      case 'project':
        return `${wording.sentiment} project ${wording.noun}. ${config.description.toLowerCase()}. ${positive ? 'Delivery on track.' : negative ? 'Project intervention needed.' : 'Project progressing as planned.'}`;
      case 'market':
        return `${wording.sentiment} market ${wording.noun}. ${config.description.toLowerCase()}. ${positive ? 'Market position strengthening.' : negative ? 'Competitive response needed.' : 'Market position stable.'}`;

      default:
        return `${config.description}. ${positive ? 'Trending favorably.' : negative ? 'Requires attention.' : 'Within expected range.'}`;
    }
  }

  /* ══════════════════════════════════════════════════════════════════
     §7  CARD HTML BUILDER  — preserved structure from source + enhancements
  ══════════════════════════════════════════════════════════════════ */
  function buildInsightHTML(config, theme, formattedValue, body, trend, key, note, sublabel) {
    const trendClass = `trend-${trend}`;
    const trendIcon  = trend === 'positive' ? 'fa-arrow-up' : trend === 'negative' ? 'fa-arrow-down' : 'fa-minus';
    const trendLabel = trend === 'positive' ? 'POSITIVE' : trend === 'negative' ? 'NEGATIVE' : 'NEUTRAL';

    const noteHTML = note
      ? `<div class="insight-note"><i class="fa-solid fa-circle-info" style="margin-right:5px"></i>${note}</div>`
      : '';

    const sublabelHTML = sublabel
      ? `<span class="insight-sublabel">${sublabel}</span>`
      : '';

    return `<div class="insight-card ${theme}" data-key="${key}" data-trend="${trend}">
  <div class="insight-icon"><i class="fa-solid ${config.icon}"></i></div>
  <div class="insight-content">
    <div class="insight-title">
      <span class="insight-label-group">
        <!--<span class="insight-kpi-type">${key}</span>-->
        ${config.label}
        ${sublabelHTML}
      </span>
      <span class="insight-trend ${trendClass}">
        <i class="fa-solid ${trendIcon}"></i>${trendLabel}
      </span>
    </div>
    <div class="insight-value-large">${formattedValue}</div>
    <div class="insight-body">${body}</div>
    ${noteHTML}
  </div>
</div>`;
  }

  /* ══════════════════════════════════════════════════════════════════
     §8  CORE generateInsight()  — mirrors original API exactly
  ══════════════════════════════════════════════════════════════════ */
  function generateInsight(key, value, opts) {
    const config = KPI_CONFIG[key];
    if (!config) { console.warn(`[AutoInsight] Unknown key: "${key}"`); return ''; }

    const unit    = opts?.unit ?? '';
    const note    = opts?.note ?? opts?.userInput ?? null;
    const label   = opts?.label ?? null;

    const trend   = getValueTrend(value);
    const theme   = getTheme(trend, config.category);
    const wording = getTrendWording(trend, config.category);
    const fmted   = formatValue(value, key, unit);
    const body    = generateBody(config, value, wording, opts);

    return buildInsightHTML(config, theme, fmted, body, trend, key, note, label);
  }

  /* ══════════════════════════════════════════════════════════════════
     §9  AUTO-DERIVE FROM RAW MONTHLY DATA
         Computes 20+ insight types automatically from cy/ly arrays.
  ══════════════════════════════════════════════════════════════════ */
  function fromData(elementId, opts) {
    const cy      = (opts.cy ?? []).slice();
    const ly      = opts.ly ?? [];
    const curM    = Math.min(Math.max(opts.curMonth ?? 12, 1), 12);  // 1-based
    const target  = opts.target ?? null;
    const metric  = opts.metric ?? 'Value';
    const unit    = opts.unit   ?? '';

    // Only actuals up to curM
    const cyCur = cy.slice(0, curM);
    const lyCur = ly.slice(0, curM);

    const insights = [];
    const shared   = { metric, unit };

    const push = (key, value, note, sublabel) => {
      if (value === null || value === undefined || (typeof value === 'number' && isNaN(value))) return;
      insights.push({ key, value, note, label: sublabel, ...shared });
    };

    /* ── YTD ──────────────────────────────────── */
    const ytdCY = cyCur.reduce((s, v) => s + v, 0);
    const ytdLY = lyCur.reduce((s, v) => s + v, 0);
    push('YTD', ytdCY, `${metric} cumulative Jan–${mLbl(curM-1)}`);

    /* ── Running Total ────────────────────────── */
    push('RUNNING_TOTAL', ytdCY, `Accumulated through ${mLbl(curM-1)}`);

    /* ── MoM ──────────────────────────────────── */
    if (curM >= 2) {
      const prev = cyCur[curM-2] || 0;
      const curr = cyCur[curM-1] || 0;
      const mom  = prev !== 0 ? ((curr - prev) / prev) * 100 : (curr > 0 ? 100 : 0);
      push('MOM', +mom.toFixed(1),
        `${mLbl(curM-2)}: ${formatValue(prev,'TOTAL',unit)} → ${mLbl(curM-1)}: ${formatValue(curr,'TOTAL',unit)}`);
    }

    /* ── YoY (current month vs LY same month) ─── */
    if (ly.length >= curM && ly[curM-1]) {
      const curr  = cyCur[curM-1] ?? 0;
      const lyVal = ly[curM-1];
      const yoy   = lyVal !== 0 ? ((curr - lyVal) / lyVal) * 100 : 0;
      push('YOY', +yoy.toFixed(1),
        `${mLbl(curM-1)} — CY: ${formatValue(curr,'TOTAL',unit)} | LY: ${formatValue(lyVal,'TOTAL',unit)}`);
    }

    /* ── YTD vs LY ────────────────────────────── */
    if (ytdLY) {
      const yoyYtd = ((ytdCY - ytdLY) / ytdLY) * 100;
      push('VS_LAST_YEAR', +yoyYtd.toFixed(1),
        `YTD CY ${formatValue(ytdCY,'TOTAL',unit)} vs LY ${formatValue(ytdLY,'TOTAL',unit)}`);
    }

    /* ── Monthly Average ──────────────────────── */
    if (cyCur.length) {
      push('MONTHLY_AVG', Math.round(ytdCY / cyCur.length), `Based on ${cyCur.length} month(s)`);
    }

    /* ── Best & Worst Month ───────────────────── */
    if (cyCur.length) {
      const bIdx = cyCur.reduce((bi, v, i) => v > cyCur[bi] ? i : bi, 0);
      const wIdx = cyCur.reduce((wi, v, i) => v < cyCur[wi] ? i : wi, 0);
      push('BEST_MONTH',  cyCur[bIdx], `${mLbl(bIdx)} — peak month in period`);
      push('WORST_MONTH', cyCur[wIdx], `${mLbl(wIdx)} — lowest month in period`);
    }

    /* ── Quarterly rollups ────────────────────── */
    const qTotals = [0,1,2,3].map(q => {
      const s = q * 3, e = s + 3;
      const vals = cy.slice(s, Math.min(e, curM));
      return vals.length === 3 ? { val: vals.reduce((a,b) => a+b, 0), qi: q } : null;
    }).filter(Boolean);

    /* ── QoQ ──────────────────────────────────── */
    if (qTotals.length >= 2) {
      const last = qTotals[qTotals.length-1];
      const prev = qTotals[qTotals.length-2];
      const qoq  = prev.val !== 0 ? ((last.val - prev.val) / prev.val) * 100 : 0;
      push('QOQ', +qoq.toFixed(1),
        `${qLbl(last.qi)}: ${formatValue(last.val,'TOTAL',unit)} vs ${qLbl(prev.qi)}: ${formatValue(prev.val,'TOTAL',unit)}`);
    }

    /* ── Quarterly Average ────────────────────── */
    if (qTotals.length) {
      const qAvg = qTotals.reduce((s, q) => s + q.val, 0) / qTotals.length;
      push('QUARTERLY_AVG', Math.round(qAvg), `Based on ${qTotals.length} complete quarter(s)`);
    }

    /* ── Best & Worst Quarter ─────────────────── */
    if (qTotals.length) {
      const bQ = qTotals.reduce((b, q) => q.val > b.val ? q : b);
      push('BEST_QUARTER', bQ.val, `${qLbl(bQ.qi)} — best quarter`);
      if (qTotals.length > 1) {
        const wQ = qTotals.reduce((w, q) => q.val < w.val ? q : w);
        push('WORST_QUARTER', wQ.val, `${qLbl(wQ.qi)} — lowest quarter`);
      }
    }

    /* ── Weekly Average (monthly ÷ 4.33) ─────── */
    if (cyCur.length) {
      const wkAvg = Math.round((ytdCY / cyCur.length) / 4.33);
      push('WEEKLY_AVG', wkAvg, `Approximated from monthly average`);
    }

    /* ── Weekly Total (latest month ÷ 4) ─────── */
    if (curM >= 1) {
      const latestMonth = cyCur[curM-1] ?? 0;
      push('WEEKLY_TOTAL', Math.round(latestMonth / 4),
        `Approx. week in ${mLbl(curM-1)}`);
    }

    /* ── Best & Worst Week ────────────────────── */
    if (cyCur.length >= 2) {
      const bIdx = cyCur.reduce((bi, v, i) => v > cyCur[bi] ? i : bi, 0);
      const wIdx = cyCur.reduce((wi, v, i) => v < cyCur[wi] ? i : wi, 0);
      push('BEST_WEEK',  Math.round((cyCur[bIdx]/4)*1.3), `Best week est. within ${mLbl(bIdx)}`);
      push('WORST_WEEK', Math.round((cyCur[wIdx]/4)*0.7), `Worst week est. within ${mLbl(wIdx)}`);
    }

    /* ── Target Achievement ───────────────────── */
    if (target) {
      const prorated = target * (curM / 12);
      const ach      = (ytdCY / prorated) * 100;
      const excess   = ytdCY - prorated;
      push('TARGET_ACHIEVEMENT', +ach.toFixed(1),
        `Target: ${formatValue(prorated,'TOTAL',unit)} | Actual: ${formatValue(ytdCY,'TOTAL',unit)}`);
      push('EXCESS', Math.round(excess),
        excess >= 0 ? `Surplus vs pro-rated target` : `Shortfall vs pro-rated target`);
    }

    /* ── Trend Index (last 3 months direction) ── */
    if (cyCur.length >= 3) {
      const last3 = cyCur.slice(-3);
      push('TREND_INDEX', Math.round(last3[2] - last3[0]),
        `Net change: ${mLbl(curM-3)} → ${mLbl(curM-1)}`);
    }

    /* ── Half-Year Total (H1 if ≥6 months) ───── */
    if (curM >= 6) {
      const h1 = cy.slice(0, 6).reduce((a,b)=>a+b,0);
      push('HTD', h1, `H1 total (Jan–Jun)`);
    }

    render(elementId, insights);
  }

  /* ══════════════════════════════════════════════════════════════════
     §10  PUBLIC RENDER APIs
  ══════════════════════════════════════════════════════════════════ */

  /** Render a batch of insight objects into a container grid */
  function render(elementId, insights) {
    const panel = document.getElementById(elementId);
    if (!panel) { console.error(`[AutoInsight] #${elementId} not found`); return; }

    if (!insights.length) {
      panel.innerHTML = `<div class="ai-empty-state"><i class="fa-solid fa-chart-pie"></i><p>No insights to display.</p></div>`;
      return;
    }

    panel.innerHTML = `<div class="ai-insights-grid">${
      insights.map(ins => generateInsight(ins.key, ins.value, {
        unit:    ins.unit    ?? '',
        note:    ins.note    ?? ins.userInput ?? null,
        label:   ins.label   ?? null,
        metric:  ins.metric  ?? null,
      })).join('')
    }</div>`;

    // Staggered entrance — matches source animation approach
    requestAnimationFrame(() => {
      panel.querySelectorAll('.insight-card').forEach((card, i) =>
        setTimeout(() => card.classList.add('visible'), i * 30)
      );
    });
  }

  /** Append a single insight card to a container */
  function add(elementId, key, value, noteOrOpts) {
    const panel = document.getElementById(elementId);
    if (!panel) { console.error(`[AutoInsight] #${elementId} not found`); return; }

    const opts = typeof noteOrOpts === 'string'
      ? { note: noteOrOpts }
      : (noteOrOpts ?? {});

    const html = generateInsight(key, value, opts);
    if (!html) return;

    // Ensure grid wrapper exists
    let grid = panel.querySelector('.ai-insights-grid');
    if (!grid) {
      grid = Object.assign(document.createElement('div'), { className:'ai-insights-grid' });
      panel.appendChild(grid);
    }

    const tmp  = document.createElement('div');
    tmp.innerHTML = html.trim();
    const card = tmp.firstElementChild;
    grid.appendChild(card);
    requestAnimationFrame(() => card.classList.add('visible'));
  }

  /** Return HTML string for one card — no DOM side-effects */
  function cardHTML(key, value, opts) {
    return generateInsight(key, value, opts ?? {});
  }

  /** Clear a container */
  function clear(elementId) {
    const panel = document.getElementById(elementId);
    if (panel) panel.innerHTML = `<div class="ai-empty-state"><i class="fa-solid fa-chart-pie"></i><p>No insights to display.</p></div>`;
  }

  /* ══════════════════════════════════════════════════════════════════
     §11  CSS  — injected once into <head>
          Uses project CSS vars from theme.css for all 16 themes.
          Inherits: --surface, --border, --text, --muted, --sh, --r,
                    --green, --red, --amber, --indigo, --purple,
                    --accent, --accent-lt, --bg, --font-mono
          Glass themes handled via [data-theme^="glass"] selector.
  ══════════════════════════════════════════════════════════════════ */
  const AI_CSS = `
/* ════════════════════════════════════════════════════
   auto-insight.js  —  Card Styles
   Compatible with all 16 eReport themes (theme.css)
════════════════════════════════════════════════════ */

/* ── Grid container ─────────────────────────────── */
.ai-insights-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 12px;
}

/* ── Card base ──────────────────────────────────── */
.insight-card {
  background: var(--surface, #fff);
  border: 1px solid var(--border, #e2e8f0);
  border-radius: var(--r, 10px);
  padding: 16px 16px 14px 14px;
  display: flex;
  gap: 14px;
  align-items: flex-start;
  position: relative;
  overflow: hidden;
  opacity: 0;
  transform: translateY(16px);
  transition: opacity .3s ease, transform .3s ease,
              box-shadow .2s ease, border-color .2s ease;
  box-shadow: var(--sh, 0 1px 3px rgba(0,0,0,.08));
}
.insight-card.visible {
  opacity: 1;
  transform: translateY(0);
}
.insight-card::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--card-accent, var(--accent, #0ea5e9)), transparent);
  opacity: 0;
  transition: opacity .25s ease;
}
.insight-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--sh2, 0 6px 18px rgba(0,0,0,.12));
  border-color: var(--card-accent, var(--accent, #0ea5e9));
}
.insight-card:hover::before { opacity: 1; }
.insight-card:hover .insight-icon { transform: scale(1.1) rotate(5deg); }

/* ── Icon ───────────────────────────────────────── */
.insight-icon {
  width: 30px; height: 30px;
  border-radius: 10px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  font-size: clamp(10px,11px,12px);
  transition: transform .25s ease;
}

/* ── Content ────────────────────────────────────── */
.insight-content { flex: 1; min-width: 0; }

.insight-title {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: nowrap;
  margin-bottom: 2px;
}
.insight-label-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: clamp(10px,11px,12px);
  font-weight: 600;
  color: var(--text, #0f172a);
  line-height: 1.3;
  min-width: 0;
}
.insight-sublabel {
  font-size: clamp(9px,10px,11px)
  font-weight: 600;
  color: var(--muted, #64748b);
  display: block;
}

/* ── KPI type tag ───────────────────────────────── */
.insight-kpi-type {
  font-size: clamp(8px,8.5px,9px);
  text-transform: uppercase;
  letter-spacing: .1em;
  color: var(--muted, #64748b);
  background: var(--surface2, #f8fafc);
  border: 1px solid var(--border, #e2e8f0);
  padding: 1px 5px;
  border-radius: 4px;
  font-weight: 600;
  display: inline-block;
  width: fit-content;
}

/* ── Large value ────────────────────────────────── */
.insight-value-large {
  font-family: var(--font-mono, 'JetBrains Mono', monospace);
  font-size: clamp(12px,14px,16px)
  font-weight: 800;
  color: var(--card-accent, var(--accent, #0ea5e9));
  margin: 7px 0 5px;
  letter-spacing: -.02em;
}

/* ── Body text ──────────────────────────────────── */
.insight-body {
  font-size: clamp(9px,10px,11px);
  color: var(--muted, #64748b);
  line-height: 1.55;
  font-weight: 600;
}

/* ── Trend badge ────────────────────────────────── */
.insight-trend {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 20px;
  font-size: clamp(8px,9px,10px);
  font-weight: 800;
  letter-spacing: .05em;
  white-space: nowrap;
  flex-shrink: 0;
  font-family: var(--font-mono, monospace);
}
.trend-positive { background: rgba(34,197,94,.14);  color: var(--green,  #22c55e); }
.trend-negative { background: rgba(239,68,68,.14);   color: var(--red,    #ef4444); }
.trend-neutral  { background: rgba(99,102,241,.13);  color: var(--indigo, #6366f1); }

/* ── Note strip ─────────────────────────────────── */
.insight-note {
  margin-top: 9px; padding: 7px 10px;
  background: rgba(245,158,11,.09);
  border-left: 3px solid var(--amber, #f59e0b);
  border-radius: 0 5px 5px 0;
  font-size:clamp(9px,10px,11px);
  font-weight: 800;
  color: var(--amber, #f59e0b);
  line-height: 1.4;
}

/* ══ Card colour themes ══════════════════════════ */
/* Positive — green */
.theme-positive              { --card-accent: var(--green,  #22c55e); }
.theme-positive .insight-icon{ background: rgba(34,197,94,.12); color: var(--green,#22c55e); }

/* Negative — red */
.theme-negative              { --card-accent: var(--red,    #ef4444); }
.theme-negative .insight-icon{ background: rgba(239,68,68,.12); color: var(--red,#ef4444); }

/* Neutral — indigo */
.theme-neutral               { --card-accent: var(--indigo, #6366f1); }
.theme-neutral  .insight-icon{ background: rgba(99,102,241,.12); color: var(--indigo,#6366f1); }

/* Warning — amber (worst category) */
.theme-warning               { --card-accent: var(--amber,  #f59e0b); }
.theme-warning  .insight-icon{ background: rgba(245,158,11,.12); color: var(--amber,#f59e0b); }

/* Info — accent blue */
.theme-info                  { --card-accent: var(--accent, #0ea5e9); }
.theme-info     .insight-icon{ background: rgba(14,165,233,.12); color: var(--accent,#0ea5e9); }

/* ══ Dark theme adaptation ═══════════════════════ */
[data-theme="dark"] .insight-kpi-type {
  background: #1e293b; border-color: #334155;
}
[data-theme="midnight"] .insight-kpi-type {
  background: #1a1745; border-color: #312e81;
}

/* ══ Glass themes  [data-theme^="glass"] ═════════ */
[data-theme^="glass"] .insight-card {
  background: rgba(255,255,255,.08) !important;
  backdrop-filter: blur(18px) saturate(160%);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
  border-color: rgba(255,255,255,.15) !important;
  box-shadow: 0 4px 20px rgba(0,0,0,.25),
              inset 0 1px 0 rgba(255,255,255,.1) !important;
}
[data-theme^="glass"] .insight-card:hover {
  border-color: rgba(255,255,255,.3) !important;
  box-shadow: 0 8px 32px rgba(0,0,0,.35) !important;
}
[data-theme^="glass"] .insight-kpi-type {
  background: rgba(255,255,255,.07);
  border-color: rgba(255,255,255,.15);
  color: rgba(255,255,255,.5);
}
[data-theme^="glass"] .insight-label-group { color: rgba(255,255,255,.92); }
[data-theme^="glass"] .insight-sublabel    { color: rgba(255,255,255,.5);  }
[data-theme^="glass"] .insight-body        { color: rgba(255,255,255,.6);  }
[data-theme^="glass"] .insight-note        { background: rgba(245,158,11,.14); }
[data-theme^="glass"] .insight-value-large { text-shadow: 0 0 20px currentColor; }

/* ══ Empty state ══════════════════════════════════ */
.ai-empty-state {
  display: flex; flex-direction: column;
  align-items: center; gap: 12px;
  padding: 56px 20px;
  color: var(--muted, #94a3b8);
  text-align: center;
  grid-column: 1/-1;
}
.ai-empty-state i { font-size: 2.4rem; opacity: .35; }
.ai-empty-state p { font-size: 12px; }

/* ══ Responsive ═══════════════════════════════════ */
@media (max-width: 600px) {
  .ai-insights-grid { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  .insight-card { transition: none !important; }
}
`;

  function injectCSS() {
    if (document.getElementById('auto-insight-css')) return;
    const s = document.createElement('style');
    s.id = 'auto-insight-css';
    s.textContent = AI_CSS;
    document.head.appendChild(s);
  }

  // Auto-inject on load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectCSS);
  } else {
    injectCSS();
  }

  /* ══════════════════════════════════════════════════════════════════
     §12  PUBLIC API
  ══════════════════════════════════════════════════════════════════ */
  const AutoInsight = {
    /**
     * AUTO-DERIVE all insights from monthly data arrays.
     * @param {string} elementId  - Target container DOM id
     * @param {object} opts       - { metric, cy[], ly[], target, curMonth, unit }
     */
    fromData,

    /**
     * Render a hand-crafted batch of insight objects.
     * @param {string} elementId  - Target container DOM id
     * @param {Array}  insights   - [{ key, value, note?, label?, unit? }, ...]
     */
    render,

    /**
     * Append a single insight card to a container.
     * @param {string} elementId    - Target container DOM id
     * @param {string} key          - KPI key e.g. 'MOM'
     * @param {number} value        - Numeric value
     * @param {string|object} opts  - Note string or options object
     */
    add,

    /**
     * Return raw HTML string for one card. No DOM side-effects.
     * @param {string} key   - KPI key
     * @param {number} value - Numeric value
     * @param {object} opts  - { note, label, unit, metric }
     */
    cardHTML,

    /** Clear a container */
    clear,

    /** Re-inject CSS (auto-done on import) */
    injectCSS,

    /** Full KPI registry object */
    KPI_CONFIG,

    /** All KPI key strings */
    keys: () => Object.keys(KPI_CONFIG),

    /** All unique category strings */
    categories: () => [...new Set(Object.values(KPI_CONFIG).map(k => k.category))],

    /** Format a value for display (exposed for external use) */
    formatValue,
  };

  global.AutoInsight = AutoInsight;

  // CommonJS / Node support
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AutoInsight;
  }

}(typeof window !== 'undefined' ? window : this));
