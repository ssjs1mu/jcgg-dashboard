/* Family / group merge for Client Reports - one report per family, unique stocks only.
   Needs the backend add-on tools/backend-client-code-family.gs (cl_fam_list / cl_fam_set / cl_fam_delete).
   Works on schedules.html (window.JCAPI) and on the Client Reports page of jc-stock-analyst (window.jcClients.api).
   Mount:  JCFam.mount(document.getElementById('famBox'))  - on the Client Reports page it mounts itself under #pClient. */
(function () {
  'use strict';
  var S = { fams: [], cl: [], edit: null, msg: '', ok: false }, box = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function api(a, x) { var f = window.JCAPI ? window.JCAPI.api : (window.jcClients && window.jcClients.api); if (!f) return Promise.reject(new Error('Unlock the admin passcode first')); return f(a, x || {}); }
  async function load() {
    S.msg = 'Loading client codes…'; S.ok = false; draw();
    try { var r = await Promise.all([api('cl_list'), api('cl_fam_list')]), c = r[0], f = r[1]; S.cl = (c.clients || []).filter(function (x) { return x.code; }).sort(function (a, b) { return a.code.localeCompare(b.code); }); S.fams = f.families || []; S.ok = true; S.msg = ''; }
    catch (e) { S.ok = false; S.msg = /unknown action/i.test(e.message) ? 'Family merge needs the backend add-on (tools/backend-client-code-family.gs) in Apps Script.' : e.message; }
    draw();
  }
  function own(c) { return (c.syms || []).length; }
  function draw() {
    if (!box) return;
    var famOf = {}; S.fams.forEach(function (f) { f.codes.forEach(function (c) { famOf[c] = f; }); });
    var E = S.edit, h = '<div class="fmH"><b>&#128106; Family / Group Merge</b> <small>One report per family: the head member\'s Telegram chat gets every member\'s stocks once - a stock held in several accounts is not repeated. Watchlists stay stored by client code.</small></div>';
    if (S.msg) h += '<div class="fmM' + (/^Loading/.test(S.msg) ? ' ld' : '') + '">' + esc(S.msg) + '</div>';
    if (S.ok) {
      h += '<table class="fmT"><thead><tr><th>Family</th><th>Head (gets the push)</th><th>Members</th><th>Stocks In Accounts</th><th>Unique Reported</th><th></th></tr></thead><tbody>'
        + (S.fams.map(function (f) { var sum = f.codes.reduce(function (a, c) { return a + (f.own[c] || 0); }, 0); return '<tr><td><b>' + esc(f.name) + '</b></td><td>' + esc(f.head) + '</td><td>' + f.codes.map(esc).join(', ') + '</td><td>' + sum + '</td><td><b>' + f.stocks + '</b>' + (sum > f.stocks ? ' <small>(' + (sum - f.stocks) + ' duplicate removed)</small>' : '') + '</td><td><button data-fe="' + esc(f.id) + '">Edit</button> <button data-fd="' + esc(f.id) + '">Ungroup</button></td></tr>'; }).join('') || '<tr><td colspan="6"><small>No family yet. Tick the client codes below and press Save Family.</small></td></tr>') + '</tbody></table>';
      var sel = E ? E.codes : [];
      h += '<div class="fmF"><label>Family Name <input id="fmName" value="' + esc(E ? E.name : '') + '" placeholder="e.g. Joshi Family" maxlength="40"></label>'
        + '<div class="fmC">' + S.cl.map(function (c) { var o = famOf[c.code.toUpperCase()], mine = E && o && o.id === E.id; return '<label class="fmK' + (o && !mine ? ' fmU' : '') + '" title="' + esc(c.name || '') + (o && !mine ? ' - already in ' + esc(o.name) + ' (moves here if ticked)' : '') + '"><input type="checkbox" class="fmCk" value="' + esc(c.code.toUpperCase()) + '"' + (sel.indexOf(c.code.toUpperCase()) >= 0 ? ' checked' : '') + '> ' + esc(c.code) + (c.name && String(c.name).toUpperCase() !== c.code.toUpperCase() ? ' · ' + esc(c.name) : '') + ' <small>' + own(c) + ' stk' + (o && !mine ? ' · ' + esc(o.name) : '') + '</small></label>'; }).join('') + '</div>'
        + '<label>Head <select id="fmHead"><option value="">Auto (first linked chat)</option>' + S.cl.map(function (c) { return '<option value="' + esc(c.code.toUpperCase()) + '"' + (E && E.head === c.code.toUpperCase() ? ' selected' : '') + '>' + esc(c.code) + (c.name && String(c.name).toUpperCase() !== c.code.toUpperCase() ? ' · ' + esc(c.name) : '') + '</option>'; }).join('') + '</select></label> '
        + '<button id="fmSave">Save Family</button>' + (E ? ' <button id="fmCx">Cancel</button>' : '') + '</div>';
    }
    box.innerHTML = '<style>.fmH small{display:block;color:#b9c4b0;font-weight:500}.fmT{border-collapse:collapse;width:100%;margin:8px 0}.fmT th,.fmT td{border:1px solid #3d5a47;padding:4px 8px;text-align:left;font-size:13px}.fmC{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.fmK{border:1px solid #3d5a47;border-radius:99px;padding:3px 11px;font-size:13px;background:#16241c;color:#f1f3e8;cursor:pointer}.fmK small{color:#b9c4b0}.fmK:has(input:checked){background:#2e4a1e;border-color:#d4af37;color:#fff}.fmU{background:#3a3418;border-color:#a8892e}.fmU small{color:#e6cf8a}.fmM{color:#ff8a80;margin:6px 0}.fmM.ld{color:#b9c4b0}#fmBox button{cursor:pointer}</style>' + h;
  }
  async function act(e) {
    var t = e.target; if (!t || !t.closest || !t.closest('#fmBox')) return;
    var fe = t.getAttribute('data-fe'), fd = t.getAttribute('data-fd');
    if (fe) { var f = S.fams.filter(function (x) { return x.id === fe; })[0]; S.edit = f ? { id: f.id, name: f.name, codes: f.codes.slice(), head: f.head } : null; return draw(); }
    if (t.id === 'fmCx') { S.edit = null; return draw(); }
    try {
      if (fd) { if (!confirm('Ungroup this family? Each client goes back to its own report; no stock is lost.')) return; await api('cl_fam_delete', { id: fd }); S.msg = 'Family ungrouped.'; S.edit = null; return load(); }
      if (t.id === 'fmSave') { var codes = [].map.call(box.querySelectorAll('.fmCk:checked'), function (x) { return x.value; }); await api('cl_fam_set', { id: S.edit && S.edit.id, name: box.querySelector('#fmName').value, codes: codes, head: box.querySelector('#fmHead').value }); S.edit = null; S.msg = ''; await load(); }
    } catch (x) { S.msg = x.message; draw(); }
  }
  document.addEventListener('click', act);
  function mount(el) { box = el; if (box && !box.id) box.id = 'fmBox'; draw(); load(); }
  window.JCFam = { mount: mount, reload: load };
  /* Client Reports page of jc-stock-analyst: mount under #pClient once the admin passcode is unlocked */
  setInterval(function () { var p = document.getElementById('pClient'); if (p && !document.getElementById('fmBox') && window.jcClients) { var d = document.createElement('div'); d.id = 'fmBox'; d.className = 'crb'; p.appendChild(d); mount(d); } }, 1500);
})();
