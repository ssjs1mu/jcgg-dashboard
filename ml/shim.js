/* Reads Market Lab's /api/... calls from the daily snapshot (branch ml-data) instead of a live server.
   Key rule must match pipeline/ml_export.py. */
window.MLShim = function (base) {
  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const cache = {};
  function key(u) {
    const p = u.pathname.replace(/^\/api\//, ""), q = u.searchParams, s = (q.get("sym") || "").toUpperCase();
    switch (p) {
      case "sm/live": return "sm_live";
      case "status": return "status";
      case "lab/swing": return "lab_swing";
      case "lab/summary": return "lab_summary";
      case "horizon": return "horizon_" + (q.get("range") || "today");
      case "sector": return "sector_" + slug(q.get("name") || "") + "_" + (q.get("range") || "today");
      case "chart": return "chart_" + s + "_" + (q.get("tf") || "5m");
      case "sm/chart": return "smchart_" + s + "_" + (q.get("tf") || "5m");
      case "lab/trades": return "trades_" + s;
      case "research": return "research_" + s;
    }
    return null;
  }
  const json = o => new Response(JSON.stringify(o), {headers: {"Content-Type": "application/json"}});
  const NA = {error: "Not in the daily snapshot. Run Market Lab live for this view."};
  return async function (input, init) {
    const raw = typeof input === "string" ? input : input.url;
    if (!raw.startsWith("/api/")) return fetch(input, init);
    const u = new URL(raw, "http://x"), k = key(u);
    if (u.pathname === "/api/tick") return json({stocks: {}, sectors: {}, nifty: {}, time: null, market: "snapshot"});
    if (u.pathname === "/api/search") return json([]);
    if (u.pathname === "/api/sm/quote") return json({});
    if (!k) return json(NA);
    try {
      if (!cache[k]) { const r = await fetch(base + "/" + k + ".json?t=" + Math.floor(Date.now() / 300000), {cache: "no-store"}); if (!r.ok) throw 0; cache[k] = await r.text(); }
      return new Response(cache[k], {headers: {"Content-Type": "application/json"}});
    } catch (e) { return json(NA); }
  };
};
