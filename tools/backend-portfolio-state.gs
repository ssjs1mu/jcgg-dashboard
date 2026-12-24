/* ===================== Portfolio <-> Drive: safe saves =====================
   In the "JC_STOCK_URL" Apps Script project (Portfolio backend): these functions live in Code.gs (Uploads part) and replace the older
   pfLoad_, pfStateFolder_, pfStateSave_, pfStateLoad_ and pfClear_. Hooks in postRoute_: pf_state_head, pfLoad_(b), and cv_ writes inside pfLock_.
   22 Dec 2026 (Joshi: "no gaps"): the whole-app copy was last-writer-wins, so an older page could wipe the robot's uploads or a trade.
     pf_state_head {key}               -> {ok, t} time of the newest copy (cheap), or {ok, none:true}
     pf_state_save {key, state, base}  -> saved ONLY if base = the newest copy's t; else {conflict:true, t} and nothing is written: the page
                                          joins the newer copy and saves again. No base = a page of an older build: refused.
                                          A copy under half the size of the newest one is refused unless shrink:true (you said yes to it).
     pf_state_load {key}               -> {ok, t, state}
     24 Dec 2026: copies are kept zipped (4.35 MB -> under 1 MB). A page that asks with gz:1 gets the zipped copy (gzs, base64) and saves with
     {gzs, len}; other pages still send and get plain text. Which old copies stay: see pfStatePrune_ and driveClean below.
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
  return best ? { id: best.getId(), t: best.getDateCreated().getTime(), n: pfLen_(best), f: best } : null;
}
function pfLen_(f) { var m = / n(\d+)\.json\.gz$/.exec(f.getName()); return m ? +m[1] : f.getSize(); }      // length of the text inside a zipped copy
function pfIsGz_(f) { return /\.gz$/.test(f.getName()); }
function pfUngz_(blob) { return Utilities.ungzip(blob.setContentType('application/x-gzip')).getDataAsString(); }
function pfText_(f) { return pfIsGz_(f) ? pfUngz_(f.getBlob()) : f.getBlob().getDataAsString(); }
function pfHeadSet_(f, n) { var h = { id: f.getId(), t: f.getDateCreated().getTime(), n: n }; PropertiesService.getScriptProperties().setProperty('PF_STATE_HEAD', JSON.stringify(h)); return h; }
function pfStateHead_() { var h = pfHead_(), o = h ? { ok: true, t: h.t, gz: 1 } : { ok: true, none: true, gz: 1 };
  try { o.dc = JSON.parse(PropertiesService.getScriptProperties().getProperty('DRIVE_CLEAN') || 'null'); } catch (e) { } return JSON.stringify(o); }
function pfStateSave_(b) {
  if (b.base === undefined || b.base === null) return JSON.stringify({ error: 'older app version - reload the page (nothing was overwritten)' });
  var zip = null, s;
  if (b.gzs) {   // zipped by the page: opened and checked before it is accepted
    zip = Utilities.newBlob(Utilities.base64Decode(String(b.gzs)), 'application/x-gzip', 'state.gz'); s = pfUngz_(zip);
    if (s.length !== Number(b.len) || s.charAt(0) !== '{' || s.charAt(s.length - 1) !== '}') return JSON.stringify({ error: 'copy damaged on the way - not saved', gz: 1 });
  } else s = String(b.state || '');
  if (!s || s.length > 25000000) throw new Error('state missing or too large');
  var out = pfLock_(function () {
    var h = pfHead_();
    if ((h ? h.t : 0) !== Number(b.base)) return { conflict: true, t: h ? h.t : 0 };
    if (h && h.n > 40000 && s.length < h.n * 0.5 && !b.shrink) return { error: 'much smaller than the Drive copy - not saved' };
    var nm = 'portfolio state ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HHmmss') + ' n' + s.length + '.json.gz';
    var bl = zip || Utilities.gzip(Utilities.newBlob(s, 'text/plain', 'state.json')); bl.setContentType('application/x-gzip'); bl.setName(nm);
    var f = pfStateFolder_().createFile(bl), n = pfHeadSet_(f, s.length);
    return { ok: true, t: n.t, id: n.id, gz: 1 };
  });
  if (out.ok) { try { var P = PropertiesService.getScriptProperties(), last = +P.getProperty('PF_STATE_PRUNE') || 0;   // old copies: once an hour, outside the lock, never fails a save
    if (Date.now() - last > 36e5) { P.setProperty('PF_STATE_PRUNE', String(Date.now())); pfStatePrune_(out.id); } } catch (e) { } }
  return JSON.stringify(out);
}
/* which whole-app copies stay: the newest one always, the newest 10, the last copy of each day for 14 days, the last copy of each month for
   12 months and the last copy of each year for good. The rest go to Drive trash (recoverable 30 days). */
function pfKeep_(all, now) {   // all: [{id, t}] -> {id: 1}
  var keep = {}, day = {}, mon = {}, yr = {}, D = 864e5, k = function (t, n) { return new Date(t + 19800000).toISOString().slice(0, n); };
  all.slice().sort(function (a, b) { return b.t - a.t; }).forEach(function (o, i) {
    if (i < 10) keep[o.id] = 1;
    var d = k(o.t, 10), m = k(o.t, 7), y = k(o.t, 4);
    if (!day[d]) { day[d] = 1; if (now - o.t < 14 * D) keep[o.id] = 1; }
    if (!mon[m]) { mon[m] = 1; if (now - o.t < 366 * D) keep[o.id] = 1; }
    if (!yr[y]) { yr[y] = 1; keep[o.id] = 1; } });
  return keep;
}
function pfStatePrune_(keepId, dry) {
  var all = [], it = pfStateFolder_().getFiles(), h = pfHead_(), n = 0;
  while (it.hasNext()) { var x = it.next(); if (!x.isTrashed() && /^portfolio state /.test(x.getName())) all.push({ f: x, id: x.getId(), t: x.getDateCreated().getTime(), z: x.getSize() }); }
  var keep = pfKeep_(all, Date.now()), mb = 0;
  all.forEach(function (o) { if (keep[o.id] || o.id === keepId || (h && o.id === h.id)) return; if (!dry) o.f.setTrashed(true); n++; mb += o.z / 1048576; });
  return { copies: all.length, out: n, mb: Math.round(mb) };
}
function pfStateLoad_(b) {
  var h = pfHead_(); if (!h) return JSON.stringify({ ok: true, none: true, gz: 1 });
  if (b && b.gz) { var z = pfIsGz_(h.f) ? h.f.getBlob() : Utilities.gzip(h.f.getBlob()); return JSON.stringify({ ok: true, t: h.t, gz: 1, gzs: Utilities.base64Encode(z.getBytes()) }); }
  return JSON.stringify({ ok: true, t: h.t, state: pfText_(h.f) });
}
/* ===================== Drive clean-up every night (Joshi, 24 Dec 2026) =====================
   About 02:00 IST. Touches ONLY what this app makes: (1) old whole-app copies (rule above), (2) Client Uploads: old trade / ledger / DP files whose
   data newer kept files cover (pruneUploads_, backend-dp-retention.gs). Never the newest copy, never a personal file or any other folder.
   Everything goes to Drive trash, nothing is deleted for good here. Result and storage used are kept in DRIVE_CLEAN and sent with pf_state_head.
   One time: select installDriveClean -> Run (replaces the older pruneUploads timer). Test without moving anything: driveCleanPreview -> Run. */
function driveClean() { return driveClean_(false); }
function driveCleanPreview() { return driveClean_(true); }
function driveClean_(dry) {
  var o = { at: Date.now(), dry: !!dry }, up = '';
  try { var h = pfHead_(); o.state = pfStatePrune_(h && h.id, dry); } catch (e) { o.err = 'state ' + String(e).slice(0, 120); }
  try { up = pruneUploads_(!!dry); o.up = (up.match(/(?:moved to trash|would trash) (\d+)/g) || []).reduce(function (a, x) { return a + (+x.replace(/\D/g, '')); }, 0); } catch (e) { o.err = (o.err ? o.err + ' · ' : '') + 'uploads ' + String(e).slice(0, 120); }
  try { o.used = DriveApp.getStorageUsed(); o.limit = DriveApp.getStorageLimit(); } catch (e) { }
  if (!dry) PropertiesService.getScriptProperties().setProperty('DRIVE_CLEAN', JSON.stringify(o));
  Logger.log(JSON.stringify(o) + '\n' + up); return o;
}
function installDriveClean() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (/^(prune(DpHoldings|Uploads)|driveClean)$/.test(t.getHandlerFunction())) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('driveClean').timeBased().atHour(2).everyDays(1).inTimezone('Asia/Kolkata').create();
  return driveClean();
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
