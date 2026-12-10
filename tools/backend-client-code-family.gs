/* ===================== Client code entry + Family (group) reporting =====================
   Add as a NEW file in the "JC_STOCK_URL" Apps Script project (next to Clients.server.gs), e.g. ClientFamily.server.gs.
   Then make the 5 one-line hooks listed at the bottom, and Deploy > Manage deployments > Edit > New version.

   1. cl_code_set  {id | name, code}   Give a client its client code (Telegram Send Log rows that show "-").
                                        Sets the record's list id to pf_<CODE>, so the Portfolio -> Client Reports watchlist sync
                                        (cl_link / cl_merge, keyed pf_<code>) keeps filling the same record. JC_Clients.json is the
                                        Client Reports source, so it is updated at once. A code already used by another record is refused
                                        (never silently merged).
   2. Families                         d.families = { <fid>: {id, name, head, codes:[CODE,...]} }, stored in JC_Clients.json.
        cl_fam_list                    -> {families:[{id,name,head,codes,stocks,own:{CODE:n}}]}
        cl_fam_set {id?, name, codes[], head?}   create / replace one family. A code belongs to one family only (moved if listed again).
        cl_fam_delete {id}
      Reporting rule: the HEAD member (the one whose Telegram chat receives the push) reports the UNIQUE union of every member's stocks;
      a stock held in several accounts counts once. The other members are not pushed separately (no duplicate reports).
      Stocks stay stored per client code (watchlist by code); the union is computed on read, so nothing is lost if a family is undone. */

function famRead_(d) { d.families = d.families || {}; return d.families; }
function famCode_(x) { return String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14); }
function famByCode_(d) { var m = {}, F = famRead_(d); Object.keys(F).forEach(function (k) { (F[k].codes || []).forEach(function (c) { m[c] = F[k]; }); }); return m; }
function famClientByCode_(d, code) { var hit = null; Object.keys(d.clients).forEach(function (k) { if (cliCode_(d.clients[k]).toUpperCase() === code) hit = d.clients[k]; }); return hit; }
/* unique stocks of a family = union of the members' watchlists, in member order, no duplicates */
function famSyms_(d, fam) {
  var all = []; (fam.codes || []).forEach(function (code) { var c = famClientByCode_(d, code); if (c) all = all.concat(c.syms || []); });
  return cliSyms_(all);
}
/* the stocks a client is reported on: own list, or the family union when it is the head of a family */
function famSymsFor_(d, c) {
  var code = cliCode_(c).toUpperCase(), fam = code ? famByCode_(d)[code] : null;
  return (fam && String(fam.head).toUpperCase() === code) ? famSyms_(d, fam) : (c.syms || []);
}
/* true = this client is a non-head member of a family: the head reports for it, so no separate push */
function famSkip_(d, c) {
  var code = cliCode_(c).toUpperCase(), fam = code ? famByCode_(d)[code] : null;
  return !!(fam && fam.head && String(fam.head).toUpperCase() !== code);
}
function famPub_(d, f) {
  var own = {}; (f.codes || []).forEach(function (code) { var c = famClientByCode_(d, code); own[code] = c ? (c.syms || []).length : 0; });
  return { id: f.id, name: f.name, head: f.head, codes: f.codes, stocks: famSyms_(d, f).length, own: own, syms: famSyms_(d, f) };
}

function famRoute_(a, b) {   // returns a JSON string, or null when the action is not ours
  if (a === 'cl_fam_list') { var d0 = cliRead_(), F0 = famRead_(d0); return JSON.stringify({ ok: true, families: Object.keys(F0).map(function (k) { return famPub_(d0, F0[k]); }) }); }
  if (a !== 'cl_code_set' && a !== 'cl_fam_set' && a !== 'cl_fam_delete') return null;
  return cliTx_(function () {
    var d = cliRead_(), now = Date.now();
    if (a === 'cl_code_set') {
      var code = famCode_(b.code); if (code.length < 4) throw new Error('enter the client code (4 to 14 letters / digits)');
      var c = null, key = String(b.name || '').trim().toLowerCase();
      if (b.id) c = d.clients[String(b.id)];
      if (!c && key) Object.keys(d.clients).forEach(function (k) { var x = d.clients[k]; if (!c && (String(x.name || '').toLowerCase() === key || String(x.listName || '').toLowerCase() === key)) c = x; });
      if (!c) throw new Error('client not found');
      var other = famClientByCode_(d, code); if (other && other.id !== c.id) throw new Error('code ' + code + ' is already on the client record "' + (other.name || other.listName) + '"');
      var old = cliCode_(c); c.listId = 'pf_' + code; if (!c.listName || c.listName.toUpperCase() === old.toUpperCase() || c.listName === c.name) c.listName = code;
      c.updated = now; cliWrite_(d); return JSON.stringify({ ok: true, client: cliPub_(c) });
    }
    var F = famRead_(d);
    if (a === 'cl_fam_delete') { delete F[String(b.id)]; cliWrite_(d); return JSON.stringify({ ok: true }); }
    var codes = []; (b.codes || []).forEach(function (x) { x = famCode_(x); if (x && codes.indexOf(x) < 0) codes.push(x); });
    if (codes.length < 2) throw new Error('pick at least two client codes for a family');
    codes.forEach(function (code) { if (!famClientByCode_(d, code)) throw new Error('no client record with code ' + code); });
    var name = String(b.name || '').trim().slice(0, 40); if (!name) throw new Error('give the family a name');
    var f = b.id && F[String(b.id)] ? F[String(b.id)] : { id: 'f' + Utilities.getUuid().replace(/-/g, '').slice(0, 8) };
    Object.keys(F).forEach(function (k) { if (k !== f.id) F[k].codes = (F[k].codes || []).filter(function (x) { return codes.indexOf(x) < 0; }); if (k !== f.id && F[k].codes.length < 2) delete F[k]; });   // a code is in one family only
    var head = famCode_(b.head); if (codes.indexOf(head) < 0) { head = ''; codes.forEach(function (x) { if (!head) { var c2 = famClientByCode_(d, x); if (c2 && c2.chat) head = x; } }); head = head || codes[0]; }
    f.name = name; f.codes = codes; f.head = head; f.updated = now; F[f.id] = f; cliWrite_(d);
    return JSON.stringify({ ok: true, family: famPub_(d, f) });
  });
}

/* ---- the hooks (each is one line in Clients.server.gs) ----
   1. cliRoute_(a, b), first line:               var fr = famRoute_(a, b); if (fr !== null) return fr;
   2. cliPub_(c)  -> add to the returned object:  fam: famName_(c)       (optional, see below)
   3. clGet_(k)   (client dashboard link), replace  (c.syms || [])  with  famSymsFor_(d, c)
   4. tgClients_ and tgClientsEve_ loops: after the "if (!c.chat ...) return" line add:   if (famSkip_(d, c)) return;   (use "continue" form in filter: && !famSkip_(d, d.clients[id]))
   5. cliStatus_ rows: replace  stocks: (c.syms || []).length  with  stocks: famSymsFor_(d, c).length,  and add  fam: (famByCode_(d)[cliCode_(c).toUpperCase()] || {}).name || '',
      famMember: famSkip_(d, c)
   The JCGG-Sync robot (cl_push by client code) should also use famSkip_ / the head: push the family report to the head's chat only. */
function famName_(c) { var d = cliRead_(), f = famByCode_(d)[cliCode_(c).toUpperCase()]; return f ? f.name : ''; }
