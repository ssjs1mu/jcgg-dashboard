"""Next-3-month trend drivers for the Instant Advisor, looked up and updated by itself (29 Dec 2026, Joshi: "each event and outcomes u need to
look up and update automatically"). Runs hourly in events.yml on GitHub - no Claude, no keys.
 In : data/macro.json (base: names, effects, scrips that react differently, seed) + PREV (the last published macro.json = its memory)
 Out: OUT (default /tmp/macro.json), the base file with date / now / v / until filled in, plus results[] (outcomes of the last 60 days with the
      Nifty move that day), cal[] (dates for the client calendar) and chk (per source: last time it was read).
 Results : official rate first (rbi.org.in, Fed statement, ECB data API, BoE, BoJ page), headlines confirm. A changed rate = hike / cut; an
      unchanged one is called Held only when 3+ headlines agree or a day has gone by. Until then the row says Result awaited and its vote is 0.
 Votes : last move up -0.25, held 0, down +0.25 (RBI). Fed: odds of the next move on Kalshi, 60% or more. Other banks: only if all three moved the
      same way. Budget and election: the Nifty's own move on the day, 1% or more, for 30 days. Geopolitics: tension or easing in 60%+ of headlines.
 Anything that cannot be read keeps its last good value."""
import json, os, re, html, time, datetime as dt, urllib.request, urllib.parse
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from zoneinfo import ZoneInfo
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36"}
MON = {m: i + 1 for i, m in enumerate("jan feb mar apr may jun jul aug sep oct nov dec".split())}
mon = lambda s: MON[s[:3].lower()]
DEC_T = {"rbi": ("Asia/Kolkata", 10, 0), "fed": ("America/New_York", 14, 0), "ecb": ("Europe/Berlin", 14, 15), "boe": ("Europe/London", 12, 0), "boj": ("Asia/Tokyo", 12, 0)}   # local time of the decision
def at_ist(k, d):   # summer time abroad moves the Indian time by an hour
    z, h, mi = DEC_T[k]; return dt.datetime.combine(dt.date.fromisoformat(d), dt.time(h, mi), ZoneInfo(z)).astimezone(IST)
BANK = {"rbi": "RBI", "fed": "US Fed", "ecb": "ECB", "boe": "Bank of England", "boj": "Bank of Japan"}
WORD = {"rbi": r"\brbi\b|repo|reserve bank of india", "fed": r"\bfed\b|federal reserve|fomc", "ecb": r"\becb\b|european central bank", "boe": r"\bboe\b|bank of england", "boj": r"\bboj\b|bank of japan"}

def get(u, n=2):
    for a in range(n):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=20).read().decode("utf8", "replace")
        except Exception as ex: err = ex; time.sleep(1)
    print("  not read:", u[:80], str(err)[:80]); return ""
def text(b):
    b = re.sub(r"<(script|style).*?</\1>", " ", b, flags=re.S | re.I); return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", b)))
def news(q):
    """[(date, title, source, link)] newest first, one per source and title"""
    b = get("https://news.google.com/rss/search?q=%s&hl=en-IN&gl=IN&ceid=IN:en" % urllib.parse.quote(q)); out, seen = [], set()
    try:
        for it in ET.fromstring(b).iter("item"):
            t = html.unescape(it.findtext("title") or ""); s = (it.findtext("source") or "").strip()
            if s and t.endswith(" - " + s): t = t[:-len(s) - 3]
            k = t.lower()[:60]
            if k in seen: continue
            seen.add(k); out.append((parsedate_to_datetime(it.findtext("pubDate")).astimezone(IST), t.strip(), s, it.findtext("link") or ""))
    except Exception: pass
    return sorted(out, key=lambda r: r[0], reverse=True)

# ---------- pure readers (tested in tools/tests/test_macro.py)
def frac(s):
    s = s.strip().replace("\u2011", "-").replace("\u2013", "-"); m = re.match(r"^(\d+)(?:[- ](\d)/(\d))?$", s)
    if m: return int(m[1]) + (int(m[2]) / int(m[3]) if m[2] else 0)
    m = re.match(r"^(\d)/(\d)$", s); return int(m[1]) / int(m[2]) if m else float(s)
def rd_rbi(t):
    m = re.search(r"Policy Repo Rate\s*:?\s*(\d+\.\d+)\s*%", t); return float(m[1]) if m else None
def rd_fed(t):
    m = re.search(r"target range for the federal funds rate[^.]{0,80}?(?:to|at)\s+(\d[\d/\-\u2011\u2013 .]*?)\s+to\s+(\d[\d/\-\u2011\u2013 .]*?)\s+percent", t)
    return frac(m[2]) if m else None
def rd_boe(t):
    m = re.search(r"Current official Bank Rate\s*(\d+(?:\.\d+)?)\s*%", t); return float(m[1]) if m else None
def rd_ecb(b):
    L = [r.split(",") for r in b.strip().splitlines()]
    if len(L) < 2: return None
    i = L[0].index("OBS_VALUE"); return float(L[-1][i])
def rd_heads_rate(H, wd):
    """rate named in most headlines: 'to 1.5%', 'at 4%'"""
    c = {}
    for r in H:
        if not re.search(wd, r[1], re.I): continue
        for m in re.findall(r"\b(?:to|at|of)\s+(?:around |about )?(\d+(?:\.\d+)?)\s*(?:%|per ?cent)", r[1]): c[float(m)] = c.get(float(m), 0) + 1
    if not c: return None
    k = max(c, key=c.get); return k if c[k] >= 3 else None
UPW, DNW, HOW = r"\b(raises?|raised|hikes?|hiked|lifts?|lifted|increases?|increased)\b", r"\b(cuts?|lowers?|lowered|reduces?|reduced|slash\w*)\b", r"\b(holds?|held|keeps?|kept|unchanged|pauses?|paused|status quo|maintain\w*|steady|on hold)\b"
SOFT = r"\b(expect\w*|likely|may|might|could|will|to raise|to hike|to cut|to hold|poised|preview|ahead of|what to|should|calls? for|poll|if)\b|\?"
def rd_heads(H, wd, since):
    """(hike, held, cut) headline counts since the decision, forecasts left out"""
    n = [0, 0, 0]
    for r in H:
        t = r[1]
        if r[0] < since or not re.search(wd, t, re.I) or re.search(SOFT, t, re.I): continue
        for i, w in enumerate((UPW, HOW, DNW)):
            if re.search(w, t, re.I): n[i] += 1; break
    return n
def outcome(old, rate, n, hours):
    """change in points, or None = not known yet. A move needs the official rate; Held needs headlines or a full day."""
    if rate is not None and abs(rate - old) >= 0.05: return round(rate - old, 2)
    if n[1] >= 3 and n[1] >= 2 * (n[0] + n[2]): return 0.0
    if hours >= 24 and rate is not None and n[0] + n[2] < 3: return 0.0
    return None
def dates_fed(t):
    out = []
    for y, sec in re.findall(r"(20\d\d) FOMC Meetings(.*?)(?=20\d\d FOMC Meetings|$)", t):
        for a, b, d1, d2 in re.findall(r"\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Apr|Oct)(?:/(\w+))? (\d{1,2})-(\d{1,2})\b(?!, 20\d\d|\*? Monetary Policy Strategy)", sec):
            out.append("%s-%02d-%02d" % (y, mon(b or a), int(d2)))
    return sorted(set(out))
def dates_boe(t):
    out = []
    for y, sec in re.findall(r"(20\d\d) (?:confirmed|provisional) dates(.*?)(?=20\d\d (?:confirmed|provisional) dates|$)", t):
        for d, m in re.findall(r"Thursday (\d{1,2}) (\w+)", sec):
            if m[:3].lower() in MON: out.append("%s-%02d-%02d" % (y, mon(m), int(d)))
    return sorted(set(out))
def dates_boj(t):
    out = []
    for y, sec in re.findall(r"Table : (20\d\d)(.*?)(?=Table : 20\d\d|$)", t):
        for m, d1, m2, d2 in re.findall(r"(\w{3,5})\.? (\d{1,2}) \(\w+\.?\), (?:(\w{3,5})\.? )?(\d{1,2}) \(", sec):
            if (m2 or m)[:3].lower() in MON: out.append("%s-%02d-%02d" % (y, mon(m2 or m), int(d2)))
    return sorted(set(out))
def dates_ecb(t):
    return sorted({"%s-%s-%s" % (y, m, d) for d, m, y in re.findall(r"(\d\d)/(\d\d)/(20\d\d) Governing Council of the ECB: monetary policy meeting[^/]{0,60}?\(Day 2\)", t)})
def dates_rbi(t):
    m = re.search(r"next meeting of the MPC is scheduled (?:for|from|during|on)?\s*(?:from |during )?(\w+) (\d{1,2})(?:,? \d{1,2})*(?: ?(?:to|and|-|\u2013) ?(?:(\w+) )?(\d{1,2}))?,? (20\d\d)", t)
    if not m or m[1][:3].lower() not in MON: return []
    return ["%s-%02d-%02d" % (m[5], mon(m[3] or m[1]), int(m[4] or m[2]))]
TENSE = r"strike|struck|attack|\bhits?\b|\bwar\b|blockade|rules? out|no talks|stall|threat|missile|escalat|seiz|sanction|closure|explosion|refuse|reject|warn"
EASE = r"ceasefire|truce|peace (?:deal|pact)|reopen|breakthrough|eas(?:e|es|ing)|agree(?:s|d|ment)|reduces?|de-escalat|lifts? (?:the )?(?:blockade|sanctions)|calm"
def geo(H):
    a = sum(1 for r in H if re.search(TENSE, r[1], re.I)); b = sum(1 for r in H if not re.search(TENSE, r[1], re.I) and re.search(EASE, r[1], re.I)); n = a + b
    return a, b, (0 if n < 8 else -0.25 if a / n >= 0.6 else 0.25 if b / n >= 0.6 else 0)
def srcs(H): return len({r[2] for r in H})

def main():
    now = dt.datetime.fromisoformat(os.environ["NOW"]).replace(tzinfo=IST) if os.environ.get("NOW") else dt.datetime.now(IST); today = now.date().isoformat(); base = json.load(open("data/macro.json"))
    try: prev = json.load(open(os.environ.get("PREV", "/tmp/prev.json")))
    except Exception: prev = {}
    st = {k: dict(v) for k, v in base["seed"].items()}
    for k, v in (prev.get("state") or {}).items(): st.setdefault(k, {}).update(v)
    chk, res = prev.get("chk") or {}, prev["results"] if "results" in prev else base.get("seed_results", []); D = {d["id"]: d for d in base["drivers"]}
    iso = now.strftime("%Y-%m-%dT%H:%M:%S+05:30"); f = lambda d: dt.date.fromisoformat(d).strftime("%-d %b") if d else "date awaited"
    ok = lambda k: chk.__setitem__(k, iso)
    # Nifty daily closes: the market's own answer on the event day
    nf = {}
    try:
        r = json.loads(get("https://query1.finance.yahoo.com/v8/finance/chart/%5ENSEI?range=3mo&interval=1d"))["chart"]["result"][0]
        nf = {dt.datetime.fromtimestamp(t, IST).date().isoformat(): c for t, c in zip(r["timestamp"], r["indicators"]["quote"][0]["close"]) if c}; ok("nifty")
    except Exception as ex: print("  nifty:", str(ex)[:80])
    def nmove(d, after=False):
        K = sorted(nf); L = [k for k in K if (k > d if after else k >= d)]
        if not L or K.index(L[0]) == 0 or (L[0] == today and now.hour * 60 + now.minute < 935): return None
        i = K.index(L[0]); return round((nf[K[i]] / nf[K[i - 1]] - 1) * 100, 2)
    # ---------- central banks
    Q = {"rbi": "RBI MPC repo rate", "fed": "Federal Reserve FOMC interest rate decision", "ecb": "ECB interest rate decision", "boe": "Bank of England Bank Rate decision", "boj": "Bank of Japan interest rate decision"}
    rate, cal, H = {}, {}, {k: news(q + " when:7d") for k, q in Q.items()}
    home = text(get("https://www.rbi.org.in/")); rate["rbi"] = rd_rbi(home)
    rss = get("https://www.rbi.org.in/pressreleases_rss.xml"); cal["rbi"] = dates_rbi(text(html.unescape(rss)))
    fr = get("https://www.federalreserve.gov/feeds/press_monetary.xml"); m = re.search(r"<title>Federal Reserve issues FOMC statement</title>\s*<link><!\[CDATA\[(.*?)\]\]>", fr)
    rate["fed"] = rd_fed(text(get(m[1]))) if m else None; cal["fed"] = dates_fed(text(get("https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm")))
    rate["ecb"] = rd_ecb(get("https://data-api.ecb.europa.eu/service/data/FM/B.U2.EUR.4F.KR.DFR.LEV?lastNObservations=1&format=csvdata")); cal["ecb"] = dates_ecb(text(get("https://www.ecb.europa.eu/press/calendars/mgcgc/html/index.en.html")))
    rate["boe"] = rd_boe(text(get("https://www.bankofengland.co.uk/boeapps/database/Bank-Rate.asp"))); cal["boe"] = dates_boe(text(get("https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates")))
    rate["boj"] = rd_heads_rate([r for r in H["boj"] if r[0].date().isoformat() >= (st["boj"].get("next") or "9999")], WORD["boj"]); cal["boj"] = dates_boj(text(get("https://www.boj.or.jp/en/mopo/mpmsche_minu/index.htm")))
    for k in BANK:
        s = st[k]; print(k, "rate", rate[k], "dates", [d for d in cal[k] if d >= today][:3], "state", s)
        if rate[k] is not None: ok(k)
        due = s.get("next")
        if due and not s.get("open"):   # the bank's own calendar moved the date
            c = [d for d in cal[k] if d >= today]
            if c and due >= today and c[0] != due and abs((dt.date.fromisoformat(c[0]) - dt.date.fromisoformat(due)).days) <= 14: s["next"] = due = c[0]
        if due:
            at = at_ist(k, due)
            if now >= at:
                n = rd_heads(H[k], WORD[k], at); h = (now - at).total_seconds() / 3600; o = outcome(s["rate"], rate[k], n, h); s["open"] = True
                if o is None and k == "boj" and h >= 24 and n[1] >= 1 and n[0] + n[2] == 0: o = 0.0   # no official number to read here: some headline must say it
                print("  decision", due, "headlines hike/held/cut", n, "->", o)
                if o is not None:
                    s.update(rate=round(s["rate"] + o, 2), chg=o, d=due); s.pop("open", None); res.append({"k": k, "d": due, "n": BANK[k], "o": txt(o, s["rate"], k)})
                    c = [d for d in cal[k] if d > due]; s["next"] = c[0] if c else None
        elif [d for d in cal[k] if d > (s.get("d") or today)]: s["next"] = [d for d in cal[k] if d > (s.get("d") or today)][0]
    lvl = lambda k: "%.2f-%.2f%%" % (st[k]["rate"] - 0.25, st[k]["rate"]) if k == "fed" else "%.2f%%" % st[k]["rate"]
    last = lambda k: ("raised %.2f%%" % st[k]["chg"] if st[k]["chg"] > 0 else "cut %.2f%%" % -st[k]["chg"] if st[k]["chg"] < 0 else "held") + " on " + f(st[k]["d"])
    wait = lambda k: "Result of %s awaited. " % f(st[k]["next"]) if st[k].get("open") else ""
    sgn = lambda c: -0.25 if c > 0 else 0.25 if c < 0 else 0
    s = st["rbi"]; D["rbi"].update(date=s.get("next") or "", now=wait("rbi") + "Repo %s, %s" % (lvl("rbi"), last("rbi")), v=0 if s.get("open") else sgn(s["chg"]), src="rbi.org.in")
    if s["chg"] < 0: D["rbi"]["eff"] = "Cheaper loans: helps realty, auto, NBFC, banks"
    elif s["chg"] == 0: D["rbi"]["eff"] = "Rates steady: no push"
    # Fed: what traders expect next
    s = st["fed"]; od = s.get("odds") or {}
    try:
        nx = dt.date.fromisoformat(s["next"]); tk = "KXFEDDECISION-" + nx.strftime("%y%b").upper()
        M = json.loads(get("https://api.elections.kalshi.com/trade-api/v2/markets?event_ticker=%s&limit=50" % tk))["markets"]; P = {"H": 0, "0": 0, "C": 0}
        for m in M:
            a, b = float(m.get("yes_bid_dollars") or 0), float(m.get("yes_ask_dollars") or 0); suf = m["ticker"].rsplit("-", 1)[1]; P["0" if suf == "H0" else suf[0]] += (a + b) / 2
        T = sum(P.values())
        if T > 0.5: od = {k: round(100 * v / T) for k, v in P.items()}; od["for"] = s["next"]; ok("odds")
    except Exception as ex: print("  odds:", str(ex)[:80])
    if od.get("for") != s.get("next"): od = {}
    s["odds"] = od; top = max(("H", "0", "C"), key=lambda k: od.get(k, 0)) if od else None
    v = -0.25 if od.get("H", 0) >= 60 else 0.25 if od.get("C", 0) >= 60 else 0 if od else sgn(s["chg"])
    D["fed"].update(date=s.get("next") or "", now=wait("fed") + "%s, %s. " % (lvl("fed"), last("fed")) + ("Next: traders see %d%% odds of %s" % (od[top], {"H": "a hike", "0": "no change", "C": "a cut"}[top]) if od else ""), v=0 if s.get("open") else v, src="federalreserve.gov, Kalshi",
        eff="A cut: weaker dollar, FII money comes in" if v > 0 else "Higher US yields pull FII money out" if v < 0 else "No clear push")
    c3 = [st[k]["chg"] for k in ("boj", "ecb", "boe")]; nx = sorted(st[k]["next"] for k in ("boj", "ecb", "boe") if st[k].get("next"))
    D["cb"].update(date=nx[0] if nx else "", now="; ".join("%s%s %s, %s, next %s" % (wait(k), {"boj": "BoJ", "ecb": "ECB", "boe": "BoE"}[k], lvl(k), last(k), f(st[k].get("next"))) for k in ("boj", "ecb", "boe")),
        v=-0.25 if min(c3) > 0 else 0.25 if max(c3) < 0 else 0, src="boj.or.jp, ecb.europa.eu, bankofengland.co.uk")
    # ---------- Union Budget
    b = st["budget"]; HB = news("Union Budget 2027 presented February 1 Budget session dates when:15d"); bd = b["next"]
    conf = [r for r in HB if re.search(r"budget", r[1], re.I) and re.search(r"(?:Budget session|Union Budget|Sitharaman).{0,60}\b(?:Feb(?:ruary)?\.? 1|1 Feb(?:ruary)?|Jan(?:uary)? (?:2[5-9]|3[01])|(?:2[5-9]|3[01]) Jan(?:uary)?)\b", r[1], re.I) and re.search(r"announce|confirm|CCPA|Rijiju|Speaker|to begin|will begin|summon|notif|convene", r[1], re.I)]
    if srcs(conf) >= 3: b["ok"] = True
    if today > bd or (today == bd and now.hour >= 16):
        mv = nmove(bd)
        if mv is not None and b.get("d") != bd:
            b.update(d=bd, mv=mv); hd = next((r[1] for r in HB if r[0].date().isoformat() == bd and re.search(r"budget", r[1], re.I)), ""); res.append({"k": "budget", "d": bd, "n": "Union Budget", "o": hd[:140] or "Presented"})
    if b.get("d") == bd:
        live = (now.date() - dt.date.fromisoformat(bd)).days <= 30
        D["budget"].update(date="", now="Presented on %s; Nifty %+.2f%% that day" % (f(bd), b["mv"]), v=(0.25 if b["mv"] >= 1 else -0.25 if b["mv"] <= -1 else 0) if live else 0, vx=0, until="", eff="Market's own verdict on the day")
    else: D["budget"].update(date=bd, until=bd, now="1 February, confirmed in reports" if b.get("ok") else "1 February by custom; date not announced yet")
    # ---------- trade deal
    HT = news("India US trade deal when:7d"); t2 = [r for r in HT if now - r[0] <= dt.timedelta(days=3)]
    sg = [r for r in t2 if re.search(r"\b(signed|signs|sign)\b", r[1], re.I) and re.search(r"final|formal|agreement|pact|deal", r[1], re.I) and not re.search(SOFT, r[1], re.I)]
    bad = [r for r in t2 if re.search(r"called off|collapse|suspend|scrap|new tariffs?|raises? tariffs?|hikes? tariffs?|walks? out|breaks? down", r[1], re.I)]
    if HT:
        ok("trade"); T = D["trade"]; v = -0.25 if srcs(bad) >= 4 and srcs(bad) > srcs(sg) else 0.25; pick = (bad if v < 0 else sg if srcs(sg) >= 4 else [])
        T.update(v=v, until="", src="news headlines", now=("Reports of trouble: " if v < 0 else "Reports of signing: ") + pick[0][1][:140] if pick else D["trade"]["now"], eff="Exporters hurt" if v < 0 else T["eff"])
        if T["date"] < today: T["date"] = ""
    # ---------- geopolitics
    HG = [r for r in news("Iran OR Hormuz OR Israel US talks strikes when:3d") if re.search(r"iran|hormuz|israel|gulf|tehran", r[1], re.I)]
    if len(HG) >= 8:
        ok("geo"); a, e, v = geo(HG); D["geo"].update(v=v, until="", date="", now="%d headlines in 3 days: %d tension, %d easing. Latest: %s (%s)" % (len(HG), a, e, HG[0][1][:150], HG[0][0].strftime("%-d %b")), src="news headlines",
            eff="Tension: crude up, market down" if v < 0 else "Easing: crude down, market up" if v > 0 else "Mixed: no clear push")
        if v > 0: D["geo"]["xeff"] = "Easing takes the shine off defence and oil producers"
    # ---------- state elections
    HP = [r for r in news('Election Commission announces assembly election schedule Uttar Pradesh Punjab counting when:30d') if not re.search(r"council|MLC|bypoll|by-election|rajya sabha", r[1], re.I)]; p = st["poll"]
    an = [r for r in HP if re.search(r"(election commission|\bECI?\b).{0,60}(announce[sd]?|declare[sd]?)", r[1], re.I) and re.search(r"schedule|dates|phases|poll", r[1], re.I) and not re.search(SOFT, r[1], re.I)]
    if srcs(an) >= 3 and not p.get("an"): p["an"] = max(r[0] for r in an).date().isoformat(); p["t"] = an[0][1][:140]
    if p.get("an") and not p.get("next"):
        c = {}
        for r in HP:
            for a, b1, c1, d1 in re.findall(r"(?:counting|results?)[^.;]{0,30}?(?:on )?(?:(March|April|Mar) (\d{1,2})|(\d{1,2}) (March|April|Mar))\b", r[1], re.I): k = "%d-%02d-%02d" % (now.year, mon(a or d1), int(b1 or c1)); c[k] = c.get(k, 0) + 1
        if c and max(c.values()) >= 2: p["next"] = max(c, key=c.get)
    if p.get("next") and p["next"] <= today and not p.get("d"):
        mv = nmove(p["next"])
        if mv is not None: p.update(d=p["next"], mv=mv); res.append({"k": "poll", "d": p["d"], "n": "State Election Results", "o": next((r[1] for r in HP if r[0].date().isoformat() >= p["d"]), "Counted")[:140]})
    if p.get("d"): D["poll"].update(date="", now="Counted on %s; Nifty %+.2f%% that day" % (f(p["d"]), p["mv"]), v=(0.25 if p["mv"] >= 1 else -0.25 if p["mv"] <= -1 else 0) if (now.date() - dt.date.fromisoformat(p["d"])).days <= 30 else 0, until="")
    elif p.get("an"): D["poll"].update(date=p.get("next") or "", now=p["t"] + ("; counting " + f(p["next"]) if p.get("next") else ""), until="")
    # ---------- crude: latest forecast and OPEC+ headlines
    HO = [r for r in news("OPEC+ output policy when:30d") if re.search(r"OPEC", r[1])]; HE = [r for r in news("EIA short-term energy outlook Brent forecast when:40d") if re.search(r"EIA", r[1]) and re.search(r"brent|oil|crude", r[1], re.I) and re.search(r"\$\s?\d{2,3}", r[1])]
    cr = st.setdefault("crude", {})
    if HE: cr["e"] = "%s (%s)" % (HE[0][1][:140], HE[0][0].strftime("%-d %b")); ok("eia")
    if HO: cr["o"] = "%s (%s)" % (HO[0][1][:140], HO[0][0].strftime("%-d %b")); ok("opec")
    if cr: base["crude"]["now"] = " ".join(x + "." for x in ("US forecast: " + cr["e"] if cr.get("e") else "", "OPEC+: " + cr["o"] if cr.get("o") else "") if x)
    # ---------- results with the Nifty's move, 60 days
    for r in res:
        if r.get("nifty") is None: r["nifty"] = nmove(r["d"], after=r["k"] in ("fed", "ecb", "boe"))
    lim = (now.date() - dt.timedelta(days=60)).isoformat(); res = sorted([r for r in res if r["d"] >= lim], key=lambda r: r["d"], reverse=True)
    for d in base["drivers"]:
        if d["id"] in ("rbi", "fed", "cb"): d["until"] = ""
    T = {"rbi": ("INR", "RBI MPC policy decision", True), "fed": ("USD", "US Fed (FOMC) policy decision", True), "ecb": ("EUR", "ECB policy decision", False), "boe": ("GBP", "Bank of England policy decision", False), "boj": ("JPY", "Bank of Japan policy decision (time not fixed)", False)}
    C = []
    for k, (cy, ti, hi) in T.items():
        if st[k].get("next"): d = at_ist(k, st[k]["next"]); C.append({"date": d.date().isoformat(), "t": d.strftime("%H:%M"), "ccy": cy, "title": ti, "hi": hi})
    base.pop("seed", None); base.pop("seed_results", None); base.update(rev=today, at=iso, state=st, results=res, cal=C, chk=chk, auto=True)
    json.dump(base, open(os.environ.get("OUT", "/tmp/macro.json"), "w"), ensure_ascii=False, indent=1)
    for d in base["drivers"]: print("%-7s %-11s %+.2f  %s" % (d["id"], d.get("date"), d["v"], d["now"][:230]))
    print("crude  ", base["crude"]["now"]); print("results", res); print("checked", list(chk))
def txt(o, r, k):
    lv = "%.2f-%.2f%%" % (r - 0.25, r) if k == "fed" else "%.2f%%" % r
    return "Held at " + lv if o == 0 else ("Raised %.2f%% to " % o if o > 0 else "Cut %.2f%% to " % -o) + lv
if __name__ == "__main__": main()
