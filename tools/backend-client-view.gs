/* ===================== Client view links (holdings + pivot levels, view only) =====================
   Joshi, 15 Dec 2026. Each client gets a secret link  https://ssjs1mu.github.io/jcgg-dashboard/client.html?k=<key>
   plus a 4-digit PIN. The link shows ONLY that client's holdings and the pivot levels of his scrips - no calls, no actions,
   no other client. The Portfolio page pushes each linked client's holdings snapshot here whenever his holdings or the
   day's levels change (and after the JCGG-Sync uploads, which feed the Portfolio page), so the link is always current.

   Storage: one Drive file  JC_ClientView.json  (keys, PIN hashes, snapshots). PINs are stored only as salted SHA-256 hashes.
   5 wrong PINs on a link lock it for 15 minutes.

   Actions
     cv_get   {k, pin}                    PUBLIC (no passcode): the snapshot of the link's client, or an error
     cv_list  {}                          passcode: [{code, k, on, created, pushed}]
     cv_set   {code, pin}                 passcode: create the link (or reset its PIN); returns {code, k}
     cv_off   {code}                      passcode: switch the link off (the key dies; a new link gets a new key)
     cv_push  {snaps:{CODE:{...}}}        passcode: store snapshots for codes that have a live link

   INSTALL (in the "JC_STOCK_URL" Apps Script project - the Portfolio backend):
   1. Add this file as a NEW script file, e.g.  ClientView.server.gs
   2. In  postRoute_(a, b)  (Clients.server.gs), add as the FIRST line inside the function, BEFORE the passcode check:
          if (a === 'cv_get') return cvGet_(b);
   3. In the same function, AFTER the passcode check (next to the  /^(cl_|tg_)/  block), add:
          if (/^cv_/.test(a)) return cvRoute_(a, b);
   4. Deploy > Manage deployments > Edit > Version: New version > Deploy  (the URL stays the same).
   Undo = remove the two lines. */

var CV_FILE = 'JC_ClientView.json';
function cvFile_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('CV_FILE_ID'), f = null;
  if (id) { try { f = DriveApp.getFileById(id); if (f.isTrashed()) f = null; } catch (e) { f = null; } }
  if (!f) { var it = DriveApp.getFilesByName(CV_FILE); f = it.hasNext() ? it.next() : DriveApp.createFile(CV_FILE, JSON.stringify({ keys: {}, codes: {}, snaps: {} }), 'application/json'); p.setProperty('CV_FILE_ID', f.getId()); }
  return f;
}
function cvRead_() { try { var d = JSON.parse(cvFile_().getBlob().getDataAsString()); d.keys = d.keys || {}; d.codes = d.codes || {}; d.snaps = d.snaps || {}; return d; } catch (e) { return { keys: {}, codes: {}, snaps: {} }; } }
function cvWrite_(d) { cvFile_().setContent(JSON.stringify(d)); }
function cvCode_(x) { return String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14); }
function cvHash_(pin, salt) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + pin, Utilities.Charset.UTF_8)); }
function cvKey_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 32); }
function cvOut_(o) { return JSON.stringify(o); }

/* PUBLIC: key + PIN -> that client's snapshot only */
function cvGet_(b) {
  var k = String(b.k || '').replace(/[^a-f0-9]/g, '').slice(0, 40), pin = String(b.pin || '').replace(/\D/g, '').slice(0, 8);
  if (!k) return cvOut_({ error: 'link not valid' });
  var cache = CacheService.getScriptCache(), lk = 'cvlock_' + k, bad = +(cache.get(lk) || 0);
  if (bad >= 5) return cvOut_({ error: 'too many wrong PINs - try again in 15 minutes' });
  var d = cvRead_(), r = d.keys[k];
  if (!r || !r.on) return cvOut_({ error: 'this link is not active - ask your advisor for a new link' });
  if (!pin || cvHash_(pin, r.salt) !== r.pinH) { cache.put(lk, String(bad + 1), 900); return cvOut_({ error: 'wrong PIN', left: Math.max(0, 4 - bad) }); }
  cache.remove(lk);
  var s = d.snaps[r.code];
  if (!s) return cvOut_({ ok: true, code: r.code, none: true });
  return cvOut_({ ok: true, code: r.code, snap: cvWish_(s) });
}
/* 24 Dec 2026: birthday / anniversary wishes. The Portfolio page stores each client's occasions as {d:'MM-DD', r, n, o} (no year); the client is given
   only today's (Indian time), without the date. 29 February is wished on 28 February in other years. */
function cvWish_(s) {
  if (!s.wsh) return s;
  var td = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd'), y = +td.slice(0, 4), md = td.slice(5), leap = new Date(y, 2, 0).getDate() === 29;
  s.wsh = s.wsh.filter(function (x) { return x.d === md || (x.d === '02-29' && !leap && md === '02-28'); }).map(function (x) { return { r: x.r, n: x.n, o: x.o }; });
  s.wd = td;
  if (!s.wsh.length) { delete s.wsh; delete s.wl; }
  return s;
}

/* passcode-protected actions (called after the existing passcode check) */
function cvRoute_(a, b) {
  var d = cvRead_(), now = Date.now();
  if (a === 'cv_list') {
    return cvOut_({ ok: true, ws: 1, links: Object.keys(d.codes).map(function (c) { var k = d.codes[c], r = d.keys[k] || {}; return { code: c, k: k, on: !!r.on, created: r.created || 0, pushed: (d.snaps[c] || {}).t || 0 }; }) });
  }
  if (a === 'cv_set') {
    var code = cvCode_(b.code), pin = String(b.pin || '').replace(/\D/g, '');
    if (!code) throw new Error('client code missing');
    if (!/^\d{4}$/.test(pin)) throw new Error('PIN must be 4 digits');
    var k = d.codes[code], r = k && d.keys[k];
    if (!r || !r.on) { k = cvKey_(); r = { code: code, created: now }; d.keys[k] = r; d.codes[code] = k; }
    r.on = true; r.salt = Utilities.getUuid(); r.pinH = cvHash_(pin, r.salt); r.pinAt = now;
    cvWrite_(d); CacheService.getScriptCache().remove('cvlock_' + k);
    return cvOut_({ ok: true, code: code, k: k });
  }
  if (a === 'cv_off') {
    var c2 = cvCode_(b.code), k2 = d.codes[c2];
    if (k2) { delete d.keys[k2]; delete d.codes[c2]; delete d.snaps[c2]; cvWrite_(d); }
    return cvOut_({ ok: true });
  }
  if (a === 'cv_push') {
    var S = b.snaps || {}, n = 0;
    Object.keys(S).forEach(function (c) { var cc = cvCode_(c); if (!d.codes[cc]) return; var s = S[c] || {}; if (!s.reco && !(s.hold || []).length && !(s.led || []).some(function (l) { return l && l.bal != null; })) return; /* never store a blank view */ s.t = now; d.snaps[cc] = s; n++; });
    if (n) cvWrite_(d);
    return cvOut_({ ok: true, n: n });
  }
  return null;
}
