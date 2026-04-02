/**
 * ============================================================
 *  charts.js  –  eReport Analytics  |  Chart Framework Module
 * ============================================================
 *  VERSION   : 2.0
 *  DEPENDS   : Highcharts (loaded via CDN in template.html)
 *              theme.css  (CSS variables for colours)
 *
 *  PURPOSE
 *  -------
 *  Central chart management module for ALL pages in eReport.
 *  Every chart across every dashboard page MUST be created
 *  through ChartManager to guarantee consistent look & feel.
 *
 *  DEVELOPER NOTES
 *  ---------------
 *  - All theme colours are read from CSS variables at render-time.
 *  - To add a new chart type: add a builder and expose in return {}.
 *  - No-data state handled automatically when data is empty/null.
 *
 *  PUBLIC API
 *  ----------
 *  ChartManager.getBase()
 *  ChartManager.render(id, options)
 *  ChartManager.destroy(id)
 *  ChartManager.destroyAll()
 *  ChartManager.reflow()
 *  ChartManager.showNoData(id, msg)
 *  ChartManager.clearNoData(id)
 *
 *  BUILDERS
 *  --------
 *  buildColumnChart, buildBarChart, buildLineChart, buildAreaChart,
 *  buildSplineChart, buildPieChart, buildDonutChart, buildComboChart,
 *  buildStackedChart, buildStackedBarChart,
 *  buildGaugeChart, buildSolidGaugeChart, buildSparklineChart,
 *  buildHeatmapChart, buildWaterfallChart, buildTreemapChart, buildBubbleChart
 * ============================================================
 */

const ChartManager = (() => {

  /* ── Colour palette – aligned with theme.css accents ── */
  const PALETTE = [
    '#0ea5e9','#22c55e','#f59e0b','#9333ea',
    '#ef4444','#14b8a6','#f97316','#ec4899',
    '#6366f1','#84cc16','#06b6d4','#a855f7'
  ];

  /* ── Helpers ── */
  function cssVar(v) {
    return getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  }
  function isDark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }
  function _deepMerge(target, source) {
    if (!source) return target;
    const out = Object.assign({}, target);
    Object.keys(source).forEach(key => {
      const sv = source[key];
      if (sv && typeof sv === 'object' && !Array.isArray(sv)) {
        out[key] = _deepMerge(out[key] || {}, sv);
      } else { out[key] = sv; }
    });
    return out;
  }
  function _isEmpty(data) {
    if (data === null || data === undefined) return true;
    if (Array.isArray(data) && data.length === 0) return true;
    return false;
  }

  /* ─────────────────────────────────────────────────────────
   *  NO-DATA PLACEHOLDER
   *  Shown whenever data is empty or API returns nothing.
   * ───────────────────────────────────────────────────────── */
  function showNoData(containerId, msg) {
    destroy(containerId);
    const el = document.getElementById(containerId);
    if (!el) return null;
    el.classList.add('chart-no-data');
    el.innerHTML = `
      <div class="ereport-no-data" style="
        display:flex;flex-direction:column;align-items:center;
        justify-content:center;height:100%;min-height:180px;
        color:var(--muted,#94a3b8);gap:10px;user-select:none;">
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none"
             stroke="currentColor" stroke-width="1.4"
             stroke-linecap="round" stroke-linejoin="round" opacity="0.45">
          <circle cx="12" cy="12" r="10"/>
          <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>
        </svg>
        <span style="font-size:13px;font-weight:600;letter-spacing:.3px;">
          ${msg || 'No Data Available'}
        </span>
        <span style="font-size:11px;opacity:.6;text-align:center;max-width:180px;line-height:1.5">
          Data for this chart is currently unavailable.<br>Please try again later.
        </span>
      </div>`;
    return null;
  }

  function clearNoData(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.classList.remove('chart-no-data');
    const ph = el.querySelector('.ereport-no-data');
    if (ph) ph.remove();
  }

  /* ─────────────────────────────────────────────────────────
   *  BASE CONFIG
   *  Shared Highcharts options for ALL charts.
   *  Read at render-time so dark/light theme always applies.
   * ───────────────────────────────────────────────────────── */
  function getBase() {
    const dark    = isDark();
    const textClr = dark ? '#e2e8f0' : '#1e293b';
    const mutedClr= dark ? '#64748b' : '#94a3b8';
    const gridClr = dark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)';
    const bgClr   = dark ? '#1e293b' : '#ffffff';

    return {
      chart: {
        backgroundColor: bgClr,
        style: { fontFamily: "'DM Sans','Space Grotesk',sans-serif" },
        animation: { duration: 500 },
        spacingTop: 10, spacingBottom: 10,
        spacingLeft: 6, spacingRight: 10,
      },
      title   : { text: null, style: { color: textClr, fontWeight:'700', fontSize:'13px' } },
      subtitle: { text: null, style: { color: mutedClr, fontSize:'11px' } },
      xAxis: {
        lineColor: gridClr, tickColor: gridClr,
        labels: { style: { color: mutedClr, fontSize:'11px' } },
        crosshair: { color: gridClr },
      },
      yAxis: {
        gridLineColor: gridClr, gridLineDashStyle:'Dot',
        labels: { style: { color: mutedClr, fontSize:'11px' } },
        title: { text: null, style: { color: mutedClr } },
      },
      tooltip: {
        backgroundColor: dark ? '#0f172a' : '#ffffff',
        borderColor: dark ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.08)',
        borderRadius: 8, borderWidth: 1,
        shadow: { color:'rgba(0,0,0,.2)', offsetX:0, offsetY:4, blur:12 },
        style: { color: textClr, fontSize:'12px' },
        useHTML: true,
      },
      legend: {
        enabled: true,
        itemStyle: { color: textClr, fontWeight:'500', fontSize:'11px' },
        itemHoverStyle: { color:'#0ea5e9' },
      },
      plotOptions: {
        series: {
          animation: { duration: 600 }, borderWidth: 0, borderRadius: 4,
          states: { hover: { brightness: 0.1 } },
          dataLabels: { style: { textOutline:'none', fontSize:'10px', fontWeight:'700', color: textClr } },
        },
        column: { groupPadding:0.1, pointPadding:0.05 },
        bar   : { groupPadding:0.1, pointPadding:0.05 },
        pie   : {
          allowPointSelect: true, cursor: 'pointer',
          dataLabels: { enabled:true, format:'<b>{point.name}</b>: {point.percentage:.1f}%',
            style: { fontSize:'11px', textOutline:'none', color: textClr } },
        },
        line  : { lineWidth:2, marker:{ radius:4, symbol:'circle' } },
        spline: { lineWidth:2, marker:{ radius:4, symbol:'circle' } },
        area  : { fillOpacity:0.2, lineWidth:2 },
      },
      credits  : { enabled: false },
      exporting: { enabled: false },
      responsive: { rules:[{ condition:{ maxWidth:480 },
        chartOptions:{ legend:{ enabled:false }, xAxis:{ labels:{ style:{ fontSize:'9px' } } } } }] }
    };
  }

  /* ─────────────────────────────────────────────────────────
   *  CORE RENDER / DESTROY
   * ───────────────────────────────────────────────────────── */

  /**
   * Render a Highcharts chart by deep-merging base + options.
   * @param  {string} containerId  – target <div> ID
   * @param  {object} options      – Highcharts options
   * @returns {Highcharts.Chart|null}
   */
  function render(containerId, options) {
    if (typeof Highcharts === 'undefined') {
      console.error('[ChartManager] Highcharts not loaded.');
      return null;
    }
    destroy(containerId);
    clearNoData(containerId);
    const el = document.getElementById(containerId);
    if (!el) {
      console.warn(`[ChartManager] Container #${containerId} not found.`);
      return null;
    }
    const merged = _deepMerge(getBase(), options);
    merged.chart = { ...(merged.chart||{}), renderTo: containerId };
    try {
      return new Highcharts.Chart(merged);
    } catch(e) {
      console.error(`[ChartManager] Error in #${containerId}:`, e);
      showNoData(containerId, 'Chart render error');
      return null;
    }
  }

  /** Safely destroy chart by container ID */
  function destroy(containerId) {
    if (typeof Highcharts === 'undefined') return;
    const ch = Highcharts.charts.find(c => c && c.renderTo && c.renderTo.id === containerId);
    if (ch) { try { ch.destroy(); } catch(e) {} }
  }

  /** Destroy all active charts (call before page re-render) */
  function destroyAll() {
    if (typeof Highcharts === 'undefined') return;
    Highcharts.charts.forEach(ch => { if (ch) { try { ch.destroy(); } catch(e) {} } });
  }

  /** Reflow all charts (call after resize / sidebar / fullscreen) */
  function reflow() {
    if (typeof Highcharts === 'undefined') return;
    Highcharts.charts.forEach(ch => { if (ch) { try { ch.reflow(); } catch(e) {} } });
  }

  /* ─────────────────────────────────────────────────────────
   *  CONVENIENCE BUILDERS
   *
   *  All builders:
   *  • Validate data and call showNoData() when empty.
   *  • Accept an `opts._hc` escape-hatch for raw Highcharts
   *    options that override anything built here.
   *
   *  Common opts keys:
   *    height      {number}    container height in px
   *    title       {string}    chart title
   *    subtitle    {string}    chart subtitle
   *    legend      {boolean}   show/hide legend (default true)
   *    dataLabels  {boolean}   show/hide data labels
   *    colors      {string[]}  override colour palette
   *    yLabel      {string}    y-axis label
   * ───────────────────────────────────────────────────────── */

  /* Column chart */
  function buildColumnChart(id, categories, series, opts={}) {
    if (_isEmpty(series)||_isEmpty(categories)) return showNoData(id);
    return render(id, {
      chart  :{ type:'column', height: opts.height||260 },
      title  :{ text: opts.title||null },
      subtitle:{ text: opts.subtitle||null },
      xAxis  :{ categories },
      yAxis  :{ title:{ text: opts.yLabel||null } },
      series : series.map((s,i)=>({ type:'column', name:s.name, data:s.data,
        color: s.color||(opts.colors||PALETTE)[i%PALETTE.length],
        dataLabels:{ enabled: opts.dataLabels!==false },
        borderRadius:4, ...s })),
      legend :{ enabled: opts.legend!==false },
      ...(opts._hc||{})
    });
  }

  /* Bar chart (horizontal) */
  function buildBarChart(id, categories, series, opts={}) {
    if (_isEmpty(series)||_isEmpty(categories)) return showNoData(id);
    return render(id, {
      chart  :{ type:'bar', height: opts.height||260 },
      title  :{ text: opts.title||null },
      subtitle:{ text: opts.subtitle||null },
      xAxis  :{ categories },
      yAxis  :{ title:{ text: opts.yLabel||null } },
      series : series.map((s,i)=>({ type:'bar', name:s.name, data:s.data,
        color: s.color||(opts.colors||PALETTE)[i%PALETTE.length],
        dataLabels:{ enabled: opts.dataLabels!==false },
        borderRadius:4, ...s })),
      legend :{ enabled: opts.legend!==false },
      ...(opts._hc||{})
    });
  }

  /* Line chart */
  function buildLineChart(id, categories, series, opts={}) {
    if (_isEmpty(series)||_isEmpty(categories)) return showNoData(id);
    return render(id, {
      chart  :{ type:'line', height: opts.height||260 },
      title  :{ text: opts.title||null },
      subtitle:{ text: opts.subtitle||null },
      xAxis  :{ categories },
      series : series.map((s,i)=>({ type:'line', name:s.name, data:s.data,
        color: s.color||(opts.colors||PALETTE)[i%PALETTE.length],
        dataLabels:{ enabled:!!opts.dataLabels }, ...s })),
      legend :{ enabled: opts.legend!==false },
      ...(opts._hc||{})
    });
  }

  /* Area chart */
  function buildAreaChart(id, categories, series, opts={}) {
    if (_isEmpty(series)||_isEmpty(categories)) return showNoData(id);
    return render(id, {
      chart  :{ type:'area', height: opts.height||260 },
      title  :{ text: opts.title||null },
      subtitle:{ text: opts.subtitle||null },
      xAxis  :{ categories },
      series : series.map((s,i)=>({ type:'area', name:s.name, data:s.data,
        color: s.color||(opts.colors||PALETTE)[i%PALETTE.length],
        fillOpacity: s.fillOpacity||0.2, ...s })),
      legend :{ enabled: opts.legend!==false },
      ...(opts._hc||{})
    });
  }

  /* Spline chart */
  function buildSplineChart(id, categories, series, opts={}) {
    if (_isEmpty(series)||_isEmpty(categories)) return showNoData(id);
    return render(id, {
      chart  :{ type:'spline', height: opts.height||260 },
      title  :{ text: opts.title||null },
      subtitle:{ text: opts.subtitle||null },
      xAxis  :{ categories },
      series : series.map((s,i)=>({ type:'spline', name:s.name, data:s.data,
        color: s.color||(opts.colors||PALETTE)[i%PALETTE.length], ...s })),
      legend :{ enabled: opts.legend!==false },
      ...(opts._hc||{})
    });
  }

  /* Pie chart */
  function buildPieChart(id, data, opts={}) {
    if (_isEmpty(data)) return showNoData(id);
    return render(id, {
      chart  :{ type:'pie', height: opts.height||260 },
      title  :{ text: opts.title||null },
      subtitle:{ text: opts.subtitle||null },
      plotOptions:{ pie:{ innerSize:'0%', allowPointSelect:true } },
      series :[{ name: opts.seriesName||'Value', type:'pie', colorByPoint:true, data }],
      legend :{ enabled: opts.legend!==false },
      ...(opts._hc||{})
    });
  }

  /* Donut chart */
  function buildDonutChart(id, data, opts={}) {
    if (_isEmpty(data)) return showNoData(id);
    return render(id, {
      chart  :{ type:'pie', height: opts.height||260 },
      title  :{ text: opts.title||null },
      subtitle:{ text: opts.subtitle||null },
      plotOptions:{ pie:{ innerSize: opts.innerSize||'55%', allowPointSelect:true } },
      series :[{ name: opts.seriesName||'Value', type:'pie', colorByPoint:true, data }],
      legend :{ enabled: opts.legend!==false },
      ...(opts._hc||{})
    });
  }

  /* Combo chart — columns + spline overlay, dual y-axis */
  function buildComboChart(id, categories, series, opts={}) {
    if (_isEmpty(series)||_isEmpty(categories)) return showNoData(id);
    return render(id, {
      chart  :{ height: opts.height||280 },
      title  :{ text: opts.title||null },
      subtitle:{ text: opts.subtitle||null },
      xAxis  :{ categories, crosshair:true },
      yAxis  :[
        { title:{ text: opts.y1Label||null } },
        { title:{ text: opts.y2Label||null }, opposite:true, gridLineWidth:0 }
      ],
      series : series.map((s,i)=>({
        name: s.name, data: s.data,
        type: s.type||(i===series.length-1 ? 'spline' : 'column'),
        yAxis: s.yAxis||0,
        color: s.color||(opts.colors||PALETTE)[i%PALETTE.length],
        borderRadius:4, ...s })),
      legend :{ enabled: opts.legend!==false },
      ...(opts._hc||{})
    });
  }

  /* Stacked column chart */
  function buildStackedChart(id, categories, series, opts={}) {
    if (_isEmpty(series)||_isEmpty(categories)) return showNoData(id);
    return render(id, {
      chart      :{ type:'column', height: opts.height||280 },
      title      :{ text: opts.title||null },
      subtitle   :{ text: opts.subtitle||null },
      xAxis      :{ categories },
      yAxis      :{ stackLabels:{ enabled:true, style:{ fontWeight:'700', fontSize:'10px' } } },
      plotOptions:{ column:{ stacking: opts.stackType||'normal',
        dataLabels:{ enabled:!!opts.dataLabels } } },
      series : series.map((s,i)=>({ type:'column', name:s.name, data:s.data,
        color: s.color||(opts.colors||PALETTE)[i%PALETTE.length], ...s })),
      legend :{ enabled: opts.legend!==false },
      ...(opts._hc||{})
    });
  }

  /* Stacked bar chart (horizontal) */
  function buildStackedBarChart(id, categories, series, opts={}) {
    if (_isEmpty(series)||_isEmpty(categories)) return showNoData(id);
    return render(id, {
      chart      :{ type:'bar', height: opts.height||280 },
      title      :{ text: opts.title||null },
      subtitle   :{ text: opts.subtitle||null },
      xAxis      :{ categories },
      plotOptions:{ bar:{ stacking: opts.stackType||'normal',
        dataLabels:{ enabled:!!opts.dataLabels } } },
      series : series.map((s,i)=>({ type:'bar', name:s.name, data:s.data,
        color: s.color||(opts.colors||PALETTE)[i%PALETTE.length], ...s })),
      legend :{ enabled: opts.legend!==false },
      ...(opts._hc||{})
    });
  }

  /**
   * Gauge chart (angular / speedometer style)
   * Requires: highcharts-more.js
   * @param {number} value  – gauge reading
   * opts: min, max, suffix, stops, label, title, height
   */
  function buildGaugeChart(id, value, opts={}) {
    if (value===null||value===undefined) return showNoData(id);
    if (typeof Highcharts==='undefined'||!Highcharts.seriesTypes.gauge) {
      return showNoData(id,'Gauge module not loaded');
    }
    const min=opts.min??0, max=opts.max??200, suffix=opts.suffix||'';
    return render(id, {
      chart:{ type:'gauge', height: opts.height||240,
        plotBackgroundColor:null, plotBorderWidth:0, plotShadow:false },
      title:{ text: opts.title||null },
      pane :{ startAngle:-90, endAngle:90,
        background:[{ backgroundColor: isDark()?'rgba(255,255,255,.06)':'rgba(0,0,0,.06)',
          innerRadius:'60%', outerRadius:'100%', shape:'arc' }] },
      yAxis:{
        min, max, minorTickInterval:'auto',
        stops: opts.stops||[[.5,'#ef4444'],[.75,'#f59e0b'],[1,'#22c55e']],
        labels:{ distance:18, style:{ fontSize:'10px' } },
        plotLines:[{ value:100, color:'#94a3b8', dashStyle:'Dot', width:2,
          label:{ text:'100%', style:{ fontSize:'10px', color:'#94a3b8' } } }],
        title:{ text:null }
      },
      series:[{ name: opts.label||'Value', data:[value],
        dataLabels:{
          format:`<div style="text-align:center">
            <span style="font-size:22px;font-weight:700;color:var(--text)">{y}${suffix}</span><br>
            <span style="font-size:10px;color:var(--muted)">${opts.label||''}</span></div>`,
          borderWidth:0, useHTML:true, y:-40 },
        dial:{ radius:'80%', backgroundColor:PALETTE[0], baseWidth:12 },
        pivot:{ backgroundColor:PALETTE[0] }
      }],
      ...(opts._hc||{})
    });
  }

  /**
   * Solid-gauge chart (arc fill style)
   * Requires: highcharts-more.js + solid-gauge.js
   * @param {number} value  – gauge reading
   * opts: min, max, suffix, stops, color, label, title, height
   */
  function buildSolidGaugeChart(id, value, opts={}) {
    if (value===null||value===undefined) return showNoData(id);
    if (typeof Highcharts==='undefined'||!Highcharts.seriesTypes.solidgauge) {
      return showNoData(id,'Solid-gauge module not loaded');
    }
    const min=opts.min??0, max=opts.max??200, suffix=opts.suffix||'';
    const color=opts.color||'#0ea5e9';
    return render(id, {
      chart:{ type:'solidgauge', height: opts.height||220, margin:[0,0,0,0] },
      title:{ text: opts.title||null },
      pane :{ startAngle:-90, endAngle:90,
        background:[{ backgroundColor: isDark()?'rgba(255,255,255,.08)':'rgba(0,0,0,.07)',
          innerRadius:'60%', outerRadius:'100%', shape:'arc' }] },
      yAxis:{ min, max, lineWidth:0, tickWidth:0, minorTickInterval:null,
        labels:{ enabled:false }, title:{ text:null },
        stops: opts.stops||[[.5,'#ef4444'],[.75,'#f59e0b'],[1,'#22c55e']] },
      plotOptions:{ solidgauge:{ dataLabels:{
        borderWidth:0, useHTML:true, y:-44,
        formatter: function(){
          return `<div style="text-align:center">
            <span style="font-size:28px;font-weight:700;color:var(--text)">${this.y}${suffix}</span><br>
            <span style="font-size:10px;color:var(--muted)">${opts.label||'Achievement'}</span></div>`;
        }
      }}},
      series:[{ name: opts.label||'Value', data:[value],
        innerRadius:'60%', radius:'100%', color }],
      ...(opts._hc||{})
    });
  }

  /**
   * Sparkline – lightweight inline mini-chart.
   * No axes, no legend, no tooltip chrome.
   * @param {number[]} data  – array of numeric values
   * opts: color, type ('line'|'area'|'column'), height
   */
  function buildSparklineChart(id, data, opts={}) {
    if (_isEmpty(data)) return showNoData(id);
    const color=opts.color||PALETTE[0], type=opts.type||'area';
    return render(id, {
      chart:{ type, height: opts.height||60, margin:[2,0,2,0],
        backgroundColor:'transparent', style:{ overflow:'visible' } },
      title  :{ text:null },
      xAxis  :{ visible:false },
      yAxis  :{ visible:false, min: Math.min(...data)*0.95 },
      tooltip:{ hideDelay:0, outside:true, shared:true,
        formatter: function(){ return `<b>${this.y}</b>`; } },
      plotOptions:{ series:{ animation:false, lineWidth:1.5,
        shadow:false, marker:{ radius:2 }, fillOpacity:0.15 } },
      series :[{ data, color, fillColor:color, ...(opts._series||{}) }],
      legend :{ enabled:false },
      ...(opts._hc||{})
    });
  }

  /**
   * Heatmap chart
   * Requires: heatmap.js module
   * @param {Array<[colIdx,rowIdx,value]>} data
   * opts: xCategories, yCategories, title, height, dataLabels
   */
  function buildHeatmapChart(id, data, opts={}) {
    if (_isEmpty(data)) return showNoData(id);
    if (typeof Highcharts==='undefined'||!Highcharts.seriesTypes.heatmap) {
      return showNoData(id,'Heatmap module not loaded');
    }
    return render(id, {
      chart  :{ type:'heatmap', height: opts.height||300 },
      title  :{ text: opts.title||null },
      xAxis  :{ categories: opts.xCategories||[] },
      yAxis  :{ categories: opts.yCategories||[], title:null },
      colorAxis:{ min:0, stops:[[0,'#f1f5f9'],[0.5,'#38bdf8'],[1,'#0369a1']] },
      legend :{ align:'right', layout:'vertical', verticalAlign:'middle' },
      series :[{ name: opts.seriesName||'Value', data,
        borderWidth:2, borderColor: isDark()?'#0f172a':'#fff',
        dataLabels:{ enabled: opts.dataLabels!==false,
          style:{ fontSize:'10px', textOutline:'none' } } }],
      ...(opts._hc||{})
    });
  }

  /**
   * Waterfall chart
   * @param {string[]} categories
   * @param {Array<{name,y,color?,isSum?,isIntermediateSum?}>} data
   */
  function buildWaterfallChart(id, categories, data, opts={}) {
    if (_isEmpty(data)) return showNoData(id);
    return render(id, {
      chart  :{ type:'waterfall', height: opts.height||300 },
      title  :{ text: opts.title||null },
      xAxis  :{ categories },
      yAxis  :{ title:{ text: opts.yLabel||null } },
      plotOptions:{ waterfall:{ upColor:'#22c55e', color:'#ef4444',
        borderWidth:0, borderRadius:4,
        dataLabels:{ enabled:true,
          formatter: function(){ return this.y>0?`+${this.y.toLocaleString()}`:this.y.toLocaleString(); },
          style:{ fontSize:'10px', textOutline:'none' } } } },
      series :[{ name: opts.seriesName||'Value', data }],
      legend :{ enabled:false },
      ...(opts._hc||{})
    });
  }

  /**
   * Treemap chart
   * Requires: treemap.js module
   * @param {Array<{name,value,colorValue?}>} data
   */
  function buildTreemapChart(id, data, opts={}) {
    if (_isEmpty(data)) return showNoData(id);
    if (typeof Highcharts==='undefined'||!Highcharts.seriesTypes.treemap) {
      return showNoData(id,'Treemap module not loaded');
    }
    return render(id, {
      chart  :{ height: opts.height||300 },
      title  :{ text: opts.title||null },
      colorAxis:{ minColor:PALETTE[0], maxColor:PALETTE[3] },
      series :[{ type:'treemap', layoutAlgorithm:'squarified',
        colorByPoint:true, data,
        dataLabels:{ enabled:true, style:{ fontSize:'11px', textOutline:'2px contrast' } } }],
      legend :{ enabled:false },
      ...(opts._hc||{})
    });
  }

  /**
   * Bubble chart
   * @param {Array<{name?,x,y,z,color?}>} data
   */
  function buildBubbleChart(id, data, opts={}) {
    if (_isEmpty(data)) return showNoData(id);
    return render(id, {
      chart  :{ type:'bubble', height: opts.height||300, zoomType:'xy' },
      title  :{ text: opts.title||null },
      xAxis  :{ title:{ text: opts.xLabel||null }, gridLineWidth:1 },
      yAxis  :{ title:{ text: opts.yLabel||null } },
      series :[{ name: opts.seriesName||'Data', data,
        color: opts.color||PALETTE[0],
        dataLabels:{ enabled:!!opts.dataLabels } }],
      legend :{ enabled:false },
      ...(opts._hc||{})
    });
  }

  /* ── Auto-reflow on window resize (debounced 150ms) ── */
  let _reflowTimer;
  window.addEventListener('resize', () => {
    clearTimeout(_reflowTimer);
    _reflowTimer = setTimeout(reflow, 150);
  });

  /* ── Public API ── */
  return {
    getBase, render, destroy, destroyAll, reflow,
    showNoData, clearNoData,
    PALETTE,
    buildColumnChart, buildBarChart, buildLineChart,
    buildAreaChart, buildSplineChart,
    buildPieChart, buildDonutChart,
    buildComboChart, buildStackedChart, buildStackedBarChart,
    buildGaugeChart, buildSolidGaugeChart, buildSparklineChart,
    buildHeatmapChart, buildWaterfallChart,
    buildTreemapChart, buildBubbleChart,
  };
})();

/* ─── End of charts.js ──────────────────────────────────── */
