/* Joshi's Corner - Next-Day Calls on the Buzzer: BTST (green), STBT (red), next-day early calls (blue), from branch `nextcalls`
   (pipeline/nextcalls.py). Stages: Scan 15:00-15:15 · Draft 15:40 · Final 20:00 (F&O end-of-day check) · News 08:30 · Fresh 09:00.
   Every F&O stock row shows its F&O reading (futures build-up / unwinding, Call-Put OI writing / unwinding); calls the F&O picture stood
   against were dropped before they reached this list. Mount: <div id="nxc"></div>. */
(function () {
  'use strict';
  var U = 'https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/nextcalls/nextcalls.json', D = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fx = function (v) { return v == null || !isFinite(v) ? '–' : Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var hm = function (s) { return s ? String(s).slice(11, 16) : ''; };
  var dd = function (s) { if (!s) return ''; var d = new Date(s + 'T00:00:00+05:30'); return d.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', day: '2-digit', month: 'short' }); };
  var CSS = '<style>#nxc{margin-top:10px}#nxc .nxh{display:flex;flex-wrap:wrap;align-items:center;gap:6px;background:#2E2C14;color:#fff;border-radius:9px 9px 0 0;padding:6px 10px;font:900 13px Inter,Arial}'
    + '#nxc .nxh small{font:600 11px Inter;color:#e7e3a8}#nxc .stg{display:inline-block;border:1px solid #6b6840;border-radius:99px;padding:1px 8px;font:800 10.5px Inter;color:#cfcba0}'
    + '#nxc .stg.dn{background:#3d6b2a;border-color:#7fb35f;color:#fff}#nxc .stg.on{background:#c9a24a;border-color:#ffd54a;color:#2E2C14}'
    + '#nxc .nxb{border:1px solid #CFC9A3;border-top:0;border-radius:0 0 9px 9px;background:#fff;padding:6px}'
    + '#nxc .nt{margin:6px 0 10px;border-radius:8px;overflow:hidden;border:2px solid}#nxc .nt h4{margin:0;padding:5px 9px;font:900 12.5px Inter,Arial;color:#fff}'
    + '#nxc .nt h4 small{font:600 10.5px Inter;opacity:.9;margin-left:6px}#nxc table{width:100%;border-collapse:collapse;font:700 12px ui-monospace,Consolas,monospace}'
    + '#nxc th{font:800 10px Inter,Arial;text-transform:uppercase;padding:4px 6px;text-align:right}#nxc th:nth-child(-n+3),#nxc td:nth-child(-n+3){text-align:left}'
    + '#nxc td{padding:4px 6px;text-align:right;border-bottom:1px solid #eee;white-space:nowrap}#nxc td.w{white-space:normal;text-align:left;font:600 11px Inter,Arial;color:#444;max-width:360px}'
    + '#nxc .B{border-color:#0b9e5f}#nxc .B h4{background:#0b9e5f}#nxc .B th{background:#e6f6ec;color:#075c38}'
    + '#nxc .S{border-color:#d0143c}#nxc .S h4{background:#d0143c}#nxc .S th{background:#fde8ec;color:#8a0d28}'
    + '#nxc .E{border-color:#1d5fd6}#nxc .E h4{background:#1d5fd6}#nxc .E th{background:#e7efff;color:#123f91}'
    + '#nxc .fo{display:inline-block;border-radius:5px;padding:0 5px;font:800 10px Inter;background:#eee;color:#444}#nxc .fo.p{background:#d8f3e2;color:#075c38}#nxc .fo.n{background:#fde2e7;color:#8a0d28}'
    + '#nxc .ac{font:800 10.5px Inter}#nxc .ac.x{color:#d0143c}#nxc .ac.h{color:#0b9e5f}#nxc .sd{font:900 11px Inter;border-radius:4px;padding:0 5px;color:#fff}#nxc .sd.b{background:#0b9e5f}#nxc .sd.s{background:#d0143c}'
    + '#nxc .em{padding:6px 9px;font:600 11.5px Inter;color:#666}#nxc .ch{font:600 11.5px/1.5 Inter,Arial;color:#444;margin:4px 2px}#nxc .ch b{color:#2E2C14}'
    + '#nxc details{margin:4px 2px;font:600 11.5px Inter,Arial;color:#444}#nxc details summary{cursor:pointer;font-weight:800}</style>';
  function foTag(f) {
    if (!f) return '<span class="fo">Cash only</span>';
    var c = f.conf > 0 ? ' p' : f.conf < 0 ? ' n' : '', t = (f.fut || '') + (f.opt ? ' · ' + f.opt : '') + (f.pcr != null ? ' · PCR ' + f.pcr : '') + (f.oi_chg_pct != null ? ' · fut OI ' + f.oi_chg_pct + '%' : '') + (f.ce_wall ? ' · Call wall ' + f.ce_wall : '') + (f.pe_wall ? ' · Put wall ' + f.pe_wall : '') + ' (' + (f.src || '') + ')';
    return '<span class="fo' + c + '" title="' + esc(t) + '">' + esc(f.label || '–') + '</span>';
  }
  function act(a) { if (!a) return ''; var x = /^EXIT/.test(a) ? ' x' : /^HOLD|ENTER/.test(a) ? ' h' : ''; return '<span class="ac' + x + '">' + esc(a) + '</span>'; }
  function why(c) { var w = (c.why || []).slice(0, 6).join('; '); if (c.news && c.news.bad && c.news.bad.length) w += ' · ⚠ news: ' + c.news.bad[0]; else if (c.news && c.news.good && c.news.good.length) w += ' · 📰 ' + c.news.good[0]; return esc(w); }
  function rowsON(L, kind) {
    if (!L || !L.length) return '<div class="em">No ' + kind + ' call - nothing passed the cash and F&O checks.</div>';
    return '<table><tr><th>#</th><th>Stock</th><th>Action</th><th>Entry</th><th>Stop</th><th>T1</th><th>T2</th><th>Risk %</th><th>F&amp;O</th><th>Why</th></tr>'
      + L.map(function (c, i) { return '<tr title="' + esc(c.how || '') + '"><td>' + (i + 1) + '</td><td><b>' + esc(c.s) + '</b> <small>' + esc(c.cap || '') + '</small></td><td>' + act(c.action) + '</td><td>' + fx(c.entry) + '</td><td>' + fx(c.stop) + '</td><td>' + fx(c.t1) + '</td><td>' + fx(c.t2) + '</td><td>' + (c.risk != null ? c.risk.toFixed(2) : '–') + '</td><td>' + foTag(c.fno) + '</td><td class="w">' + why(c) + '</td></tr>'; }).join('') + '</table>';
  }
  function rowsE(L) {
    if (!L || !L.length) return '<div class="em">No early call for the next session yet.</div>';
    return '<table><tr><th>#</th><th>Stock</th><th>Side</th><th>Trigger</th><th>Stop</th><th>T1</th><th>T2</th><th>T3</th><th>Risk %</th><th>F&amp;O</th><th>Why</th></tr>'
      + L.map(function (c, i) { return '<tr><td>' + (i + 1) + '</td><td><b>' + esc(c.s) + '</b></td><td><span class="sd ' + (c.d > 0 ? 'b' : 's') + '">' + esc(c.side) + '</span></td><td>' + fx(c.entry) + '</td><td>' + fx(c.stop) + '</td><td>' + fx(c.t1) + '</td><td>' + fx(c.t2) + '</td><td>' + fx(c.t3) + '</td><td>' + (c.risk != null ? c.risk.toFixed(2) : '–') + '</td><td>' + foTag(c.fno) + '</td><td class="w">' + why(c) + '</td></tr>'; }).join('') + '</table>';
  }
  function draw() {
    var el = document.getElementById('nxc'); if (!el) return;
    if (!D || !D.for) { el.innerHTML = CSS + '<div class="nxh">📅 Next-Day Calls <small>first list at 15:00 on a trading day</small></div><div class="nxb"><div class="em">No list yet.</div></div>'; return; }
    var S = D.stages || {}, order = [['scan', 'Scan 15:00-15:15'], ['draft', 'Draft 15:40'], ['final', 'Final 20:00'], ['news', 'News 08:30'], ['fresh', 'Fresh 09:00']];
    var chips = order.map(function (o) { return '<span class="stg' + (D.stage === o[0] ? ' on' : S[o[0]] ? ' dn' : '') + '" title="' + (S[o[0]] ? 'done ' + hm(S[o[0]]) : 'not yet') + '">' + (S[o[0]] ? '✓ ' : '') + o[1] + '</span>'; }).join('');
    var h = '<div class="nxh">📅 Next-Day Calls For ' + esc(dd(D.for)) + ' ' + chips + ' <small>made from ' + esc(dd(D.from)) + ' · F&amp;O file ' + esc((D.fno && D.fno.eod) || '–') + (D.fno && D.fno.live ? ' · live OI ' + esc(hm(D.fno.live)) : '') + '</small></div><div class="nxb">';
    h += '<div class="nt B"><h4>🟢 BTST - Buy Today, Sell Tomorrow<small>' + esc((D.rules || {}).btst || '') + '</small></h4>' + rowsON(D.btst, 'BTST') + '</div>';
    h += '<div class="nt S"><h4>🔴 STBT - Sell Today, Buy Tomorrow<small>' + esc((D.rules || {}).stbt || '') + '</small></h4>' + rowsON(D.stbt, 'STBT') + '</div>';
    h += '<div class="nt E"><h4>🔵 Next-Day Early Calls<small>' + esc((D.rules || {}).early || '') + '</small></h4>' + rowsE(D.early) + '</div>';
    if ((D.removed || []).length || (D.added || []).length) h += '<div class="ch">' + (D.removed || []).map(function (x) { return '<b>✖ Removed ' + esc(x.s) + '</b> (' + esc(x.why) + ')'; }).join(' · ') + ((D.removed || []).length && (D.added || []).length ? ' · ' : '') + (D.added || []).map(function (x) { return '<b>✚ Added ' + esc(x.s) + '</b> (' + esc(x.why) + ')'; }).join(' · ') + '</div>';
    if ((D.dropped || []).length) h += '<details><summary>Dropped by the F&amp;O check (' + D.dropped.length + ')</summary>' + D.dropped.map(function (x) { return esc(x.side + ' ' + x.s) + ' - ' + esc(x.why); }).join('<br>') + '</details>';
    if ((D.reserve || []).length) h += '<details><summary>Reserve (can be added at the 08:30 news check) (' + D.reserve.length + ')</summary>' + D.reserve.map(function (x) { return esc(x.side + ' ' + x.s) + ' @ ' + fx(x.entry); }).join(' · ') + '</details>';
    el.innerHTML = CSS + h + '<div class="ch">Updated ' + esc(hm(D.updated)) + ' IST</div></div>';
  }
  async function load() { try { var r = await fetch(U + '?x=' + Math.floor(Date.now() / 60000), { cache: 'no-store' }); D = await r.json(); } catch (e) { } draw(); }
  window.JCNext = { load: load };
  load(); setInterval(function () { if (!document.hidden) load(); }, 120000);
})();
