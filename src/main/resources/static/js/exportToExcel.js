/**
 * exportToExcel.js  –  eReport Analytics
 * ─────────────────────────────────────────────────────────────────────────
 * Comprehensive Excel export engine.
 *
 * Provides:
 *   ExcelExporter.build(config)   — low-level workbook builder
 *   ExcelRegistry.register(...)   — register a data extractor per element
 *   ExcelRegistry.get(elementId)  — retrieve a registration
 *   chExcel(elementId, title?)    — unified button handler
 *
 * Sheet config shape (passed inside config.sheets[]):
 * {
 *   sheetName   : string,
 *   title       : string,           // large title row merged across all cols
 *   subtitle    : string,           // optional second title line
 *   multiHeader : [[{label, colspan, rowspan}]],   // multi-level headers
 *   headers     : string[],         // flat single-row header (if no multiHeader)
 *   rows        : Array<
 *     | plain Array                 // [cell, cell, ...]
 *     | { cells[], isSubtotal, isGrandTotal, isSection }
 *   >,
 *   summaryRows : [{label, value}], // appended as key-value pairs before footer
 * }
 *
 * Automatic cleanup on every cell value:
 *   - HTML tags stripped
 *   - Excel illegal chars removed  (\ / * ? : [ ])
 *   - HTML entities decoded
 *   - Non-printable chars removed
 *   - Numeric strings auto-typed as numbers
 * ─────────────────────────────────────────────────────────────────────────
 */

/* ══════════════════════════════════════════════════════════════
   COLOUR PALETTE  (mirrors tisco-tbl / components.css)
══════════════════════════════════════════════════════════════ */
const _XL = {
  HDR1_BG:    '0F172A',  // primary header — navy
  HDR2_BG:    '1E3A52',  // secondary header
  HDR3_BG:    '243B55',  // tertiary header
  TITLE_BG:   '0F172A',
  SECT_BG:    'E2E8F0',  // section divider
  SUBTOT_BG:  'EFF6FF',  // subtotal row (blue-50)
  GRANDTOT_BG:'DBEAFE',  // grand-total (blue-100)
  ALT_BG:     'F8FAFC',  // alternate row (slate-50)
  WHITE:      'FFFFFF',
  META_BG:    'F1F5F9',
  HDR_FG:     'E2E8F0',
  TITLE_FG:   'FFFFFF',
  SECT_FG:    '334155',
  SUBTOT_FG:  '1D4ED8',
  GRANDTOT_FG:'0F172A',
  BODY_FG:    '0F172A',
  MUTED_FG:   '64748B',
  BRAND_FG:   '0EA5E9',
  POS_FG:     '16A34A',
  NEG_FG:     'DC2626',
  BORDER:     'E2E8F0',
  BORDER_MED: '94A3B8',
};

/* Total-row detection keywords */
const _TOTAL_KW = ['total','grand total','grand','subtotal','sub total','ytd','ytd total','sum','overall'];

/* ══════════════════════════════════════════════════════════════
   SANITISER
══════════════════════════════════════════════════════════════ */
function _san(raw) {
  if (raw == null) return '';
  let s = String(raw);
  s = s.replace(/<[^>]*>/g, ' ');
  s = s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>')
       .replace(/&nbsp;/g,' ').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
  s = s.replace(/[\\/*?:[\]]/g, '');
  s = s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  return s.replace(/\s+/g,' ').trim();
}
function _safeSN(n) { return _san(n).substring(0,31) || 'Sheet'; }
function _safeFN(n) { return _san(n).replace(/\s+/g,'_') || 'export'; }

/* ══════════════════════════════════════════════════════════════
   STYLE BUILDERS
══════════════════════════════════════════════════════════════ */
function _bdr(top,bot,col){ const b=s=>({style:s,color:{rgb:col||_XL.BORDER}});
  return {top:b(top||'thin'),bottom:b(bot||'thin'),left:b('thin'),right:b('thin')}; }

function _hdrS(bg,fg,lvl){
  return { fill:{fgColor:{rgb:bg}}, font:{bold:true,sz:lvl===1?9:8.5,color:{rgb:fg}},
           alignment:{horizontal:'center',vertical:'center',wrapText:true},
           border:_bdr('thin','thin') }; }

function _titleS(){ return {
  fill:{fgColor:{rgb:_XL.TITLE_BG}}, font:{bold:true,sz:13,color:{rgb:_XL.TITLE_FG}},
  alignment:{horizontal:'center',vertical:'center'} }; }

function _subtitleS(){ return {
  fill:{fgColor:{rgb:_XL.HDR2_BG}}, font:{italic:true,sz:9,color:{rgb:_XL.HDR_FG}},
  alignment:{horizontal:'center',vertical:'center'} }; }

function _sectS(){ return {
  fill:{fgColor:{rgb:_XL.SECT_BG}}, font:{bold:true,sz:9,color:{rgb:_XL.SECT_FG}},
  alignment:{horizontal:'left',vertical:'center'}, border:_bdr('medium','medium',_XL.BORDER_MED) }; }

function _subS(ci){ return {
  fill:{fgColor:{rgb:_XL.SUBTOT_BG}}, font:{bold:true,sz:9,color:{rgb:_XL.SUBTOT_FG}},
  alignment:{horizontal:ci===0?'left':'right',vertical:'center'},
  border:_bdr('medium','thin',_XL.BORDER_MED) }; }

function _grdS(ci){ return {
  fill:{fgColor:{rgb:_XL.GRANDTOT_BG}}, font:{bold:true,sz:9.5,color:{rgb:_XL.GRANDTOT_FG}},
  alignment:{horizontal:ci===0?'left':'right',vertical:'center'},
  border:_bdr('medium','medium',_XL.BORDER_MED) }; }

function _rowS(alt,ci){ return {
  fill:{fgColor:{rgb:alt?_XL.ALT_BG:_XL.WHITE}}, font:{sz:9,color:{rgb:_XL.BODY_FG}},
  alignment:{horizontal:ci===0?'left':'right',vertical:'center'}, border:_bdr() }; }

function _metaS(align){ return {
  fill:{fgColor:{rgb:_XL.META_BG}}, font:{sz:8,italic:true,color:{rgb:_XL.MUTED_FG}},
  alignment:{horizontal:align||'left'} }; }

function _brandS(){ return {
  fill:{fgColor:{rgb:_XL.META_BG}}, font:{bold:true,sz:8,color:{rgb:_XL.BRAND_FG}},
  alignment:{horizontal:'right'} }; }

/* ══════════════════════════════════════════════════════════════
   HELPERS
══════════════════════════════════════════════════════════════ */
function _addr(c,r){ return XLSX.utils.encode_cell({c,r}); }

function _infer(val){
  if(val==null||val===''||val==='—'||val==='-') return {v:val??'',t:'s'};
  if(typeof val==='number')  return {v:val,t:'n'};
  if(typeof val==='boolean') return {v:val,t:'b'};
  const n=parseFloat(String(val).replace(/[,BD% ]/g,''));
  if(!isNaN(n)&&isFinite(n)&&String(val).trim()!=='') return {v:n,t:'n'};
  return {v:_san(val),t:'s'};
}

function _isTot(lbl){
  const t=_san(String(lbl||'')).toLowerCase().trim();
  return _TOTAL_KW.some(k=>t===k||t.startsWith(k+' '));
}
function _isGrand(lbl){
  const t=_san(String(lbl||'')).toLowerCase().trim();
  return t.startsWith('grand')||t==='total'||t==='overall total';
}

/* Is a column likely a percentage column? (for colour-coding) */
function _isPctCol(headers,ci){
  if(!headers||!headers[ci]) return false;
  const h=String(headers[ci]).toLowerCase();
  return h.includes('%')||h.includes('yoy')||h.includes('mom')||h.includes('ach')||h.includes('growth');
}

/* ══════════════════════════════════════════════════════════════
   WORKSHEET BUILDER
══════════════════════════════════════════════════════════════ */
function _buildWS(cfg){
  const ws={}, merges=[];
  ws['!merges']=merges;

  const mHdrs  = cfg.multiHeader;
  const fHdrs  = cfg.headers;
  const rows   = cfg.rows||[];
  const title  = cfg.title||'';
  const sub    = cfg.subtitle||'';

  /* Resolve column count */
  let CC=1;
  if(mHdrs&&mHdrs.length) CC=mHdrs[0].reduce((s,h)=>s+(h.colspan||1),0);
  else if(fHdrs)           CC=fHdrs.length;
  if(rows.length){
    const mx=Math.max(...rows.map(r=>(Array.isArray(r)?r:r.cells||[]).length));
    CC=Math.max(CC,mx);
  }

  let R=0;

  /* Title */
  if(title){
    const s=_titleS();
    ws[_addr(0,R)]={v:_san(title),t:'s',s};
    merges.push({s:{r:R,c:0},e:{r:R,c:CC-1}});
    for(let c=1;c<CC;c++) ws[_addr(c,R)]={v:'',t:'s',s};
    R++;
  }

  /* Subtitle */
  if(sub){
    const s=_subtitleS();
    ws[_addr(0,R)]={v:_san(sub),t:'s',s};
    merges.push({s:{r:R,c:0},e:{r:R,c:CC-1}});
    for(let c=1;c<CC;c++) ws[_addr(c,R)]={v:'',t:'s',s};
    R++;
  }

  /* Multi-level headers */
  if(mHdrs&&mHdrs.length){
    mHdrs.forEach((hRow,hi)=>{
      const bg=hi===0?_XL.HDR1_BG:hi===1?_XL.HDR2_BG:_XL.HDR3_BG;
      let c=0;
      hRow.forEach(cell=>{
        const span=cell.colspan||1, rspan=cell.rowspan||1;
        const s=_hdrS(bg,_XL.HDR_FG,hi===0?1:2);
        ws[_addr(c,R)]={v:_san(cell.label),t:'s',s};
        if(span>1||rspan>1) merges.push({s:{r:R,c},e:{r:R+rspan-1,c:c+span-1}});
        for(let dc=1;dc<span;dc++) ws[_addr(c+dc,R)]={v:'',t:'s',s};
        c+=span;
      });
      while(c<CC){ ws[_addr(c,R)]={v:'',t:'s',s:_hdrS(bg,_XL.HDR_FG,hi===0?1:2)}; c++; }
      R++;
    });
  } else if(fHdrs&&fHdrs.length){
    fHdrs.forEach((h,ci)=>{ ws[_addr(ci,R)]={v:_san(h),t:'s',s:_hdrS(_XL.HDR1_BG,_XL.HDR_FG,1)}; });
    for(let ci=fHdrs.length;ci<CC;ci++) ws[_addr(ci,R)]={v:'',t:'s',s:_hdrS(_XL.HDR1_BG,_XL.HDR_FG,1)};
    R++;
  }

  /* Data rows */
  let dri=0;
  const flatHdrs = mHdrs ? (mHdrs[mHdrs.length-1]||[]).map(h=>h.label) : (fHdrs||[]);

  rows.forEach(rd=>{
    const cells     = Array.isArray(rd)?rd:(rd.cells||[]);
    const isSect    = !Array.isArray(rd)&&rd.isSection;
    const isGrd     = !Array.isArray(rd)&&(rd.isGrandTotal||_isGrand(cells[0]));
    const isSub     = !Array.isArray(rd)&&!isGrd&&(rd.isSubtotal||_isTot(cells[0]));
    const altRow    = dri%2===1;

    if(isSect){
      const s=_sectS();
      ws[_addr(0,R)]={v:_san(String(cells[0]||'')),t:'s',s};
      merges.push({s:{r:R,c:0},e:{r:R,c:CC-1}});
      for(let c=1;c<CC;c++) ws[_addr(c,R)]={v:'',t:'s',s};
      R++; return;
    }
    dri++;

    cells.forEach((val,ci)=>{
      const inf=_infer(val);
      let st;
      if(isGrd)       st=_grdS(ci);
      else if(isSub)  st=_subS(ci);
      else {
        st=_rowS(altRow,ci);
        // Colour-code percentage / growth values in data columns
        if(inf.t==='n'&&ci>0){
          if(_isPctCol(flatHdrs,ci)){
            st=Object.assign({},st,{font:Object.assign({},st.font,{color:{rgb:inf.v>=0?_XL.POS_FG:_XL.NEG_FG},bold:true})});
          }
        }
      }
      ws[_addr(ci,R)]=Object.assign({},inf,{s:st});
    });
    for(let ci=cells.length;ci<CC;ci++){
      const st=isGrd?_grdS(ci):isSub?_subS(ci):_rowS(altRow,ci);
      ws[_addr(ci,R)]={v:'',t:'s',s:st};
    }
    R++;
  });

  /* Summary rows */
  if(cfg.summaryRows&&cfg.summaryRows.length){
    R++;
    cfg.summaryRows.forEach(({label,value})=>{
      ws[_addr(0,R)]={v:_san(label),t:'s',s:_metaS('left')};
      ws[_addr(1,R)]={v:_san(String(value)),t:'s',s:_metaS('left')};
      if(CC>2) merges.push({s:{r:R,c:2},e:{r:R,c:CC-1}});
      R++;
    });
  }

  /* Metadata footer */
  R++;
  const user=(typeof SessionManager!=='undefined')?SessionManager.get():null;
  const uName=user?user.userName:'Unknown';
  const now=new Date().toLocaleString();
  ws[_addr(0,R)]={v:`Generated By: ${uName}   |   Generated On: ${now}`,t:'s',s:_metaS('left')};
  if(CC>1) merges.push({s:{r:R,c:0},e:{r:R,c:CC-2}});
  ws[_addr(CC-1,R)]={v:'eReport Analytics  |  Tasheelat Insurance',t:'s',s:_brandS()};
  R++;

  ws['!ref']=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:R-1,c:CC-1}});

  /* Column widths */
  const w=new Array(CC).fill(8);
  for(let r=0;r<R;r++) for(let c=0;c<CC;c++){
    const cell=ws[_addr(c,r)];
    if(cell&&cell.v!=null){
      const len=String(cell.v).length;
      w[c]=Math.min(c===0?32:20,Math.max(w[c],len+2));
    }
  }
  ws['!cols']=w.map(wch=>({wch}));

  return ws;
}

/* ══════════════════════════════════════════════════════════════
   ExcelExporter  —  public workbook builder
══════════════════════════════════════════════════════════════ */
const ExcelExporter = {
  build(config){
    if(typeof XLSX==='undefined'){
      if(typeof showError==='function') showError('Excel library (SheetJS) not loaded.');
      return;
    }
    const wb=XLSX.utils.book_new();
    (config.sheets||[]).forEach(sheet=>{
      const ws=_buildWS(sheet);
      let sn=_safeSN(sheet.sheetName||sheet.title||'Sheet'), idx=2, fn=sn;
      while(wb.SheetNames.includes(fn)) fn=sn.substring(0,28)+'_'+idx++;
      XLSX.utils.book_append_sheet(wb,ws,fn);
    });
    const fname=(typeof generateFileName==='function')
      ?generateFileName(_safeFN(config.filename||'report'),'xlsx')
      :`${_safeFN(config.filename||'report')}_${Date.now()}.xlsx`;
    try{
      XLSX.writeFile(wb,fname);
      if(typeof showSuccess==='function') showSuccess('Excel file downloaded.');
    } catch(e){
      if(typeof showError==='function') showError('Excel write failed: '+e.message);
    }
  },
  clean: _san,
  isTotalRow: _isTot,
  isGrandTotal: _isGrand
};

/* ══════════════════════════════════════════════════════════════
   ExcelRegistry  —  per-page data extractor registration
══════════════════════════════════════════════════════════════ */
const ExcelRegistry=(()=>{
  const _map={};
  function register(id,label,extractor){ _map[id]={label,extractor}; }
  function get(id){ return _map[id]||null; }
  return {register,get};
})();

/* ══════════════════════════════════════════════════════════════
   chExcel  —  called by every Export Excel button
══════════════════════════════════════════════════════════════ */
function chExcel(elementId, title){
  if(typeof _requirePermission==='function'){
    if(!_requirePermission('canExport','export to Excel')) return;
  }
  if(typeof XLSX==='undefined'){
    if(typeof showError==='function') showError('Excel library (SheetJS) not loaded.');
    return;
  }

  /* 1. Registry */
  const reg=ExcelRegistry.get(elementId);
  if(reg){
    const label=title||reg.label;
    let sheets;
    try{ sheets=reg.extractor(); }
    catch(e){ if(typeof showError==='function') showError('Excel error: '+e.message); return; }
    if(!sheets||!sheets.length){ if(typeof showError==='function') showError('No data to export.'); return; }
    ExcelExporter.build({filename:label,sheets});
    return;
  }

  /* 2. DOM table fallback */
  const el=document.getElementById(elementId);
  if(!el){ if(typeof showError==='function') showError('Element not found: #'+elementId); return; }
  const tbl=el.tagName==='TABLE'?el:el.querySelector('table');
  if(tbl){
    const hRows=[];
    tbl.querySelectorAll('thead tr').forEach(tr=>{
      hRows.push(Array.from(tr.querySelectorAll('th,td')).map(td=>({
        label:   _san(td.innerText||td.textContent),
        colspan: parseInt(td.getAttribute('colspan')||'1',10),
        rowspan: parseInt(td.getAttribute('rowspan')||'1',10)
      })));
    });
    const dRows=[];
    tbl.querySelectorAll('tbody tr').forEach(tr=>{
      const cells=Array.from(tr.querySelectorAll('td,th')).map(td=>_san(td.innerText||td.textContent));
      dRows.push({cells,isGrandTotal:_isGrand(cells[0]),isSubtotal:!_isGrand(cells[0])&&_isTot(cells[0])});
    });
    const lbl=title||elementId;
    ExcelExporter.build({filename:lbl,sheets:[{
      sheetName:lbl,title:lbl,
      multiHeader:hRows.length>1?hRows:undefined,
      headers:    hRows.length===1?hRows[0].map(h=>h.label):undefined,
      rows:dRows
    }]});
    return;
  }

  if(typeof showError==='function')
    showError('No data registered for #'+elementId+'. Use ExcelRegistry.register().');
}
