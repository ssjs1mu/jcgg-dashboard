/* ===================== Portfolio <-> Drive: safe saves =====================
   In the "JC_STOCK_URL" Apps Script project (Portfolio backend): these functions live in Code.gs (Uploads part) and replace the older
   pfLoad_, pfStateFolder_, pfStateSave_, pfStateLoad_ and pfClear_. Hooks in postRoute_: pf_state_head, pfLoad_(b), and cv_ writes inside pfLock_.
   22 Dec 2026 (Joshi: "no gaps"): the whole-app copy was last-writer-wins, so an older page could wipe the robot's uploads or a trade.
     pf_state_head {key}               -> {ok, t} time of the newest copy (cheap), or {ok, none:true}
     pf_state_save {key, state, base}  -> saved ONLY if base = the newest copy's t; else {conflict:true, t} and nothing is written: the page
                                          joins the newer copy and saves again. No base = a page of an older build: refused.
                                          A copy under half the size of the newest one is refused unless shrink:true (you said yes to it).
     pf_state_load {key}               -> {ok, t, state}
     pf_load {key, types, have}        -> as before without types / have (every file); with them only the asked types, and the text of a file
                                          only when it is newer than have['ledger|S1MU003'] (ms) - the rest come as name and time
   The newest copy is remembered in the script property PF_STATE_HEAD {id, t, n}, read and written under the script lock. */
function pfStateFolder_() {   // folder id remembered: saves two Drive look-ups on every save
  var P = PropertiesService.getScriptProperties(), id = P.getProperty('PF_STATE_DIR');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { } }
  var d = pfFolder_(pfRoot_(), 'App state'); P.setProperty('PF_STATE_DIR', d.getId()); return d;
}
function pfHead_() {
  var P = PropertiesService.getScriptProperties(), h = null;
  try { h = JSON.parse(P.getProperty('PF_STATE_HEAD') || 'null'); } catch (e) { }
  if (h && h.id) { try { var f = DriveApp.getFileById(h.id); if (!f.isTrashed()) { h.f = f; return h; } } catch (e) { } }
  var it = pfStateFolder_().getFiles(), best = null;
  while (it.hasNext()) { var x = it.next(); if (!x.isTrashed() && (!best || x.getDateCreated() > best.getDateCreated())) best = x; }
  return best ? { id: best.getId(), t: best.getDateCreated().getTime(), n: best.getSize(), f: best } : null;
}
function pfHeadSet_(f, n) { var h = { id: f.getId(), t: f.getDateCreated().getTime(), n: n }; PropertiesService.getScriptProperties().setProperty('PF_STATE_HEAD', JSON.stringify(h)); return h; }
function pfStateHead_() { var h = pfHead_(); return JSON.stringify(h ? { ok: true, t: h.t } : { ok: true, none: true }); }
function pfStateSave_(b) {
  if (b.base === undefined || b.base === null) return JSON.stringify({ error: 'older app version - reload the page (nothing was overwritten)' });
  var s = String(b.state || ''); if (!s || s.length > 25000000) throw new Error('state missing or too large');
  var out = pfLock_(function () {
    var h = pfHead_();
    if ((h ? h.t : 0) !== Number(b.base)) return { conflict: true, t: h ? h.t : 0 };
    if (h && h.n > 40000 && s.length < h.n * 0.5 && !b.shrink) return { error: 'much smaller than the Drive copy - not saved' };
    var f = pfStateFolder_().createFile('portfolio state ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HHmmss') + '.json', s, MimeType.PLAIN_TEXT), n = pfHeadSet_(f, s.length);
    return { ok: true, t: n.t, id: n.id };
  });
  if (out.ok) { try { var P = PropertiesService.getScriptProperties(), last = +P.getProperty('PF_STATE_PRUNE') || 0;   // old copies: once an hour, outside the lock, never fails a save
    if (Date.now() - last > 36e5) { P.setProperty('PF_STATE_PRUNE', String(Date.now())); pfStatePrune_(out.id); } } catch (e) { } }
  return JSON.stringify(out);
}
function pfStatePrune_(keepId) {
  var all = [], it = pfStateFolder_().getFiles();
  while (it.hasNext()) { var x = it.next(); if (!x.isTrashed() && x.getId() !== keepId) all.push({ f: x, t: x.getDateCreated().getTime() }); }
  all.sort(function (a, b) { return b.t - a.t; });
  for (var i = 40; i < all.length; i++) all[i].f.setTrashed(true);
}
function pfStateLoad_() {
  var h = pfHead_(); if (!h) return JSON.stringify({ ok: true, none: true });
  return JSON.stringify({ ok: true, t: h.t, state: h.f.getBlob().getDataAsString() });
}
function pfClear_() {
  return pfLock_(function () {
    var root = pfRoot_(), n = 0;
    (function walk(fo) { var fs = fo.getFiles(); while (fs.hasNext()) { var x = fs.next(); if (!x.isTrashed()) { x.setTrashed(true); n++; } }
      var ds = fo.getFolders(); while (ds.hasNext()) walk(ds.next()); })(root);
    var e = JSON.stringify({ v: 1, t: Date.now(), cleared: true, data: {} });
    var f = pfStateFolder_().createFile('portfolio state ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HHmmss') + ' (cleared).json', e, MimeType.PLAIN_TEXT);
    return JSON.stringify({ ok: true, trashed: n, t: pfHeadSet_(f, e.length).t });
  });
}
function pfLoad_(b) {
  b = b || {};
  var root = pfRoot_(), out = [], only = b.types && b.types.length ? b.types : null, have = b.have || null;
  Object.keys(PF_TYPES).forEach(function (k) {
    if (only && only.indexOf(k) < 0) return;
    var it = root.getFoldersByName(PF_TYPES[k]); if (!it.hasNext()) return;
    var cf = it.next().getFolders();
    while (cf.hasNext()) {
      var f = cf.next(), c = f.getName(), fs = f.getFiles(), all = [];
      while (fs.hasNext()) { var x = fs.next(); if (!x.isTrashed() && /\.csv$/i.test(x.getName())) all.push({ x: x, t: x.getDateCreated().getTime() }); }
      all.sort(function (p, q) { return p.t - q.t; });
      if (k === 'dp') all = all.slice(-1);   // DP holdings: a snapshot - only the newest counts; trade files and ledgers: every period, oldest first
      if (have) { var h = +have[k + '|' + c] || 0; all = all.filter(function (o, i) { o.nw = o.t > h - 180000; return o.nw || i === all.length - 1; }); }
      all.forEach(function (o) { var r = { type: k, client: c, id: o.x.getId(), t: o.t, name: o.x.getName() }; if (!have || o.nw) r.csv = o.x.getBlob().getDataAsString(); out.push(r); });
    }
  });
  return JSON.stringify({ ok: true, files: out });
}
