"""Fall Watch and Rise Watch: alarm for sudden falls AND sudden rises in every liquid NSE stock, not only the Nifty 500 of the heat map (Joshi, 30 Dec 2026, after TFCILTD froze at -20% unseen).
Free sources only: Yahoo 1-min bars, NSE sec_list.csv (price bands), Google News RSS. No keys, no Claude, no Apps Script quota.
Runs ~30 min per start (ticker.yml), one sweep a minute, and force-pushes ONE commit to branch `fall` (fall.json).
No client data here: which alert touches a client's holding is decided in the browser (fallwatch.js).

Alert kinds (each at most once a day per stock):
  F  fast fall     3%+ in 5 min or 4.5%+ in 10 min on 2x+ volume        (5-day test 23-30 Dec 2026: 22 a day; 46% fell 2%+ more in the next hour, 34% rose 2%+)
  C  near circuit  within 3% of the lower price band (1% when the band is 5% or less) and falling
  L  locked        at the lower price band
  W  weak          4%+ below yesterday's close on 1.5x+ volume pace       (shown only for stocks clients hold)
  K  linked stock  the partner in data/fall_links.json gave F / C / L or W
`big` = 5%+ in 5 min (or 7%+ in 10) on 3x+ volume with 25 Cr+ traded a day: big pop-up even when no client holds it.
Rises (30 Dec 2026, Joshi: "why not for similar rise cases"), the same rules turned round, in list `r` (falls stay in `a`):
  U  fast rise     3%+ in 5 min or 4.5%+ in 10 min on 2x+ volume     X  near the upper band     T  locked at the upper band
  S  strong        4%+ above yesterday's close on 1.5x+ volume pace  J  the linked partner gave a rise alert
Files on branch `fall`: fall.json (alerts), px.json (price of every watched stock) and the same two plus c (alerts without the price path, for client links) under a
minute name, fHHMM / pHHMM / cHHMM.json, last 6 minutes kept. GitHub's raw server caches a file for 5 minutes; a new name each minute is never an old copy (jc-feed.js)."""
import csv, glob, io, json, os, re, subprocess, sys, time, urllib.request, urllib.parse, urllib.error
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36', 'Accept': '*/*'}
IST = timezone(timedelta(hours=5, minutes=30))
now = lambda: datetime.now(IST)
day = lambda t: datetime.fromtimestamp(t, IST).strftime('%Y-%m-%d')
hm = lambda t: datetime.fromtimestamp(t, IST).strftime('%H:%M')
mins = lambda t: (lambda d: d.hour * 60 + d.minute)(datetime.fromtimestamp(t, IST))
def raw(u, t=20): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t).read()

def bands():
    """NSE symbol -> price band % (None = F&O stock, no fixed band)"""
    out = {}
    for r in csv.DictReader(io.StringIO(raw('https://nsearchives.nseindia.com/content/equities/sec_list.csv', 40).decode('latin-1'))):
        r = {(k or '').strip().lower(): (v or '').strip() for k, v in r.items() if v is None or isinstance(v, str)}
        if r.get('series') not in ('EQ', 'BE'): continue
        try: b = float(r.get('band', ''))
        except ValueError: b = None
        out[r['symbol']] = b
    return out

def bars(sym, rng='1d', tries=2):
    """([(epoch, close, high, low, volume)] 1-min bars, previous close) - ([], None) when not read"""
    u = 'https://query1.finance.yahoo.com/v8/finance/chart/%s.NS?range=%s&interval=1m&includePrePost=false' % (urllib.parse.quote(sym), rng)
    for k in range(tries):
        try:
            x = json.loads(raw(u, 12))['chart']['result'][0]; q = x['indicators']['quote'][0]; ts = x.get('timestamp') or []
            return [(ts[i], q['close'][i], q['high'][i], q['low'][i], q['volume'][i] or 0) for i in range(len(ts)) if None not in (q['close'][i], q['high'][i], q['low'][i])], x['meta'].get('chartPreviousClose')
        except urllib.error.HTTPError as e:
            if e.code == 404: return [], None
            time.sleep(1 + 2 * k)
        except Exception: time.sleep(1)
    return [], None

def speed(B, i, up=False):
    """fall (or rise) % over 5 and 10 minutes and the volume multiple at bar i, from bars up to i only"""
    t, c, h, l, v = B[i]
    w5 = [b for b in B[max(0, i - 10):i] if b[0] >= t - 300]; w10 = [b for b in B[max(0, i - 20):i] if b[0] >= t - 600]
    if not w5: return 0, 0, 0
    v5 = v + sum(b[4] for b in w5); n = len(w5) + 1; base = (sum(b[4] for b in B[:i + 1]) - v5) / max(i + 1 - n, 1)
    f = min if up else max
    return (c / f(b[1] for b in w5) - 1) * 100, (c / f(b[1] for b in w10) - 1) * 100, (v5 / n / base if base > 0 else 0)

def scan(B, pc, band, av):
    """{kind: first event} of one day. B = the day's 1-min bars, pc = previous close, av = average day volume. No hindsight: each bar sees only the past."""
    ev, cum = {}, 0; lb = pc * (1 - band / 100) if pc and band else None
    corp = bool(pc and B and abs(B[0][1] / pc - 1) > 0.25)      # split / bonus / demerger opening: day-change rules would be wrong
    for i, (t, c, h, l, v) in enumerate(B):
        cum += v; m = mins(t)
        if m < 556: continue
        d = (c / pc - 1) * 100 if pc else 0
        def put(k, **x): ev.setdefault(k, dict({'t': hm(t + 60), 'p': round(c, 2), 'd': round(d, 2)}, **x))
        if lb and not corp:
            if l <= lb * 1.002: put('L')
            elif c <= lb * (1 + (0.01 if band <= 5 else 0.03)): put('C')
        if m >= 560 and i >= 6:
            f5, f10, vx = speed(B, i)
            if (f5 <= -3 or f10 <= -4.5) and vx >= 2: put('F', f5=round(f5, 1), f10=round(f10, 1), vx=round(vx, 1), s=int((f5 <= -5 or f10 <= -7) and vx >= 3))
            if 'F' in ev and not ev['F'].get('s') and (f5 <= -5 or f10 <= -7) and vx >= 3: ev['F'].update(s=1, t2=hm(t + 60), p2=round(c, 2), f5=round(f5, 1), f10=round(f10, 1), vx=round(vx, 1))
            if pc and not corp and av and d <= -4 and cum / (av * max((m - 555) / 375, .04)) >= 1.5: put('W')
    return ev

def scan_up(B, pc, band, av):
    """the same for rises: U fast, X near the upper band, T locked at it, S strong on heavy volume"""
    ev, cum = {}, 0; ub = pc * (1 + band / 100) if pc and band else None
    corp = bool(pc and B and abs(B[0][1] / pc - 1) > 0.25)
    for i, (t, c, h, l, v) in enumerate(B):
        cum += v; m = mins(t)
        if m < 556: continue
        d = (c / pc - 1) * 100 if pc else 0
        def put(k, **x): ev.setdefault(k, dict({'t': hm(t + 60), 'p': round(c, 2), 'd': round(d, 2)}, **x))
        if ub and not corp:
            if h >= ub * 0.998: put('T')
            elif c >= ub * (1 - (0.01 if band <= 5 else 0.03)): put('X')
        if m >= 560 and i >= 6:
            f5, f10, vx = speed(B, i, True); hard = (f5 >= 5 or f10 >= 7) and vx >= 3
            if (f5 >= 3 or f10 >= 4.5) and vx >= 2: put('U', f5=round(f5, 1), f10=round(f10, 1), vx=round(vx, 1), s=int(hard))
            if hard and 'U' in ev and not ev['U'].get('s'): ev['U'].update(s=1, t2=hm(t + 60), p2=round(c, 2), f5=round(f5, 1), f10=round(f10, 1), vx=round(vx, 1))
            if pc and not corp and av and d >= 4 and cum / (av * max((m - 555) / 375, .04)) >= 1.5: put('S')
    return ev

def news(sym, name):
    """newest headline of the last 24 h naming the company, or None"""
    try:
        q = urllib.parse.quote('"%s" share when:1d' % (re.sub(r'\s+(Limited|Ltd\.?)$', '', name or sym, flags=re.I)))
        for i in ET.fromstring(raw('https://news.google.com/rss/search?q=%s&hl=en-IN&gl=IN&ceid=IN:en' % q, 12)).iter('item'):
            return {'h': (i.findtext('title') or '')[:160], 'u': i.findtext('link') or '', 't': (i.findtext('pubDate') or '')[:25]}
    except Exception: pass
    return None

def main():
    FEED = os.environ.get('FEED', '/tmp/feed'); once = os.environ.get('ONCE'); t0 = time.time(); today = now().strftime('%Y-%m-%d')
    end = time.time() + float(os.environ.get('MINUTES', '29')) * 60; stop = now().replace(hour=15, minute=32, second=0)
    links = json.load(open('data/fall_links.json'))['pairs']
    try: prev = json.load(open('/tmp/fall_prev.json'))
    except Exception: prev = {}
    if prev.get('date') != today: prev = {}
    NEWS = {a['s']: a['n'] for a in prev.get('a', []) + prev.get('r', []) if a.get('n')}; NT = {}
    BD = bands(); print('bands', len(BD), flush=True)
    names = {}
    try: names = {v: k for k, v in json.load(open('data/isin.json'))['n'].items()}
    except Exception: pass
    with ThreadPoolExecutor(16) as ex: R = dict(zip(BD, ex.map(lambda s: bars(s, '5d')[0], BD)))
    U = {}
    for s, b in R.items():
        D = {}
        for x in b: D.setdefault(day(x[0]), []).append(x)
        past = [v for k, v in D.items() if k < today]
        if not past: continue
        val = sum(x[1] * x[4] for v in past for x in v) / len(past) / 1e7
        if (val >= 2 and past[-1][-1][1] >= 10) or any(s in p for p in links): U[s] = (sum(x[4] for v in past for x in v) / len(past), val, min(x[3] for x in past[-1]))
    print('watching', len(U), 'stocks · ready in', round(time.time() - t0), 's', flush=True); R = None
    if len(U) < 500: sys.exit('stock list not read - keeping the previous feed')
    k = 0
    while True:
        s0 = time.time(); k += 1
        with ThreadPoolExecutor(16) as ex: X = dict(zip(U, ex.map(bars, U)))
        got = {s: ([b for b in B if day(b[0]) == today], pc) for s, (B, pc) in X.items()}; live = {s: v for s, v in got.items() if v[0]}
        if len(live) < 200:
            print('no session today or feed down:', len(live), flush=True)
            if now().hour * 60 + now().minute > 580 and k > 3: return
        else:
            EV = {s: scan(B, pc, BD.get(s), U[s][0]) for s, (B, pc) in live.items()}; UP = {s: scan_up(B, pc, BD.get(s), U[s][0]) for s, (B, pc) in live.items()}
            for ev, kk in ((EV, 'K'), (UP, 'J')):
                own = {s: dict(ev[s]) for p in links for s in p if s in ev}      # the partner's own alerts only, never one it got from a link
                for p in links:
                    for a in p:
                        for b in p:
                            if a == b or a not in ev or not own.get(b): continue
                            f = min(own[b].items(), key=lambda x: x[1]['t']); ev[a].setdefault(kk, {'t': f[1]['t'], 'by': b, 'k': f[0], 'd': f[1]['d'], 'p': f[1]['p']})
            def rows(ev, fast, weak):
                A = []
                for s, e in ev.items():
                    if not e: continue
                    B, pc = live[s]; vol = sum(b[4] for b in B); vw = sum((b[1] + b[2] + b[3]) / 3 * b[4] for b in B) / vol if vol else None; val, bd = U[s][1], BD.get(s)
                    big = int(bool(e.get(fast, {}).get('s')) and val >= 25); step = max(1, len(B) // 70)
                    A.append({'s': s, 'e': e, 'big': big, 'at': max(x.get('t2') or x['t'] for x in e.values()), 'p': round(B[-1][1], 2), 'pt': hm(B[-1][0] + 60), 'pc': round(pc, 2) if pc else None, 'h': round(max(b[2] for b in B), 2), 'l': round(min(b[3] for b in B), 2),
                              'vw': round(vw, 2) if vw else None, 'yl': round(U[s][2], 2), 'v': vol, 'vx': round(vol / (U[s][0] * max(min((mins(B[-1][0]) - 555) / 375, 1), .04)), 1) if U[s][0] else None, 'cr': round(val, 1), 'bd': bd, 'lb': round(pc * (1 - bd / 100), 2) if pc and bd else None, 'ub': round(pc * (1 + bd / 100), 2) if pc and bd else None,
                              'sp': [] if set(e) == {weak} else [round(b[1], 2) for b in B[::step]] + [round(B[-1][1], 2)]})
                return sorted(A, key=lambda a: a['at'], reverse=True)
            A, P = rows(EV, 'F', 'W'), rows(UP, 'U', 'S')
            want = sorted([a for a in A if a['big'] or 'L' in a['e'] or 'F' in a['e']] + [a for a in P if a['big'] or 'T' in a['e'] or 'U' in a['e']], key=lambda a: a['at'], reverse=True)
            for a in [a for a in want if a['s'] not in NEWS and time.time() - NT.get(a['s'], 0) > 900][:8]:
                NT[a['s']] = time.time(); n = news(a['s'], names.get(a['s'], ''))
                if n: NEWS[a['s']] = n
            for a in A + P: a['n'] = NEWS.get(a['s'])
            J = {'date': today, 'ts': datetime.fromtimestamp(s0, timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'watch': len(live), 'secs': round(time.time() - s0), 'a': A, 'r': P}
            slim = lambda L, weak: [{k: v for k, v in a.items() if k not in ('sp', 'yl', 'big')} for a in L if set(a['e']) - set(weak)]
            PX = {'date': today, 'ts': J['ts'], 'q': {s: [round(B[-1][1], 2), round(pc, 2) if pc else None, round(B[0][1], 2), round(max(b[2] for b in B), 2), round(min(b[3] for b in B), 2), sum(b[4] for b in B), B[-1][0]] for s, (B, pc) in live.items()}}
            os.makedirs(FEED, exist_ok=True); tag = datetime.fromtimestamp(s0, IST).strftime('%H%M')
            def out(name, o): json.dump(o, open(os.path.join(FEED, name + '.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
            for f in sorted(glob.glob(FEED + '/f[0-9]*.json'))[:-5]:
                for x in 'fpc':
                    try: os.remove(os.path.join(FEED, x + os.path.basename(f)[1:]))
                    except OSError: pass
            for n, o in (('fall', J), ('f' + tag, J), ('px', PX), ('p' + tag, PX), ('c' + tag, dict(J, a=slim(A, 'WK'), r=slim(P, 'SJ')))): out(n, o)
            print(now().strftime('%H:%M:%S'), 'sweep', k, 'read', len(live), 'of', len(U), 'falls', len(A), 'rises', len(P), 'big', sum(a['big'] for a in A + P), J['secs'], 's', flush=True)
            if os.environ.get('PUSH') and subprocess.call(['sh', os.environ['PUSH']]): print('push failed', flush=True)
        if once or time.time() > end or now() >= stop: return
        time.sleep(max(3, 60 - time.time() % 60))      # each sweep starts on the minute: its files carry that minute's name
if __name__ == '__main__': main()
