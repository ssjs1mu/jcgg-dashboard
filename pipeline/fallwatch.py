"""Fall Watch: sudden-fall alarm for every liquid NSE stock (not only the Nifty 500 of the heat map).
Free sources only: Yahoo 1-min bars, NSE sec_list.csv (price bands). No keys, no Claude, no Apps Script quota."""
import csv, io, json, os, sys, time, urllib.request, urllib.parse, urllib.error
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36', 'Accept': '*/*'}
IST = timezone(timedelta(hours=5, minutes=30))
def raw(u, t=20): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t).read()
def bands():
    """NSE symbol -> price band % (None = F&O stock, no fixed band)"""
    out = {}
    for r in csv.DictReader(io.StringIO(raw('https://nsearchives.nseindia.com/content/equities/sec_list.csv', 40).decode('latin-1'))):
        r = {(k or '').strip().lower(): (v or '').strip() for k, v in r.items() if isinstance(v, (str, type(None)))}
        if r.get('series') not in ('EQ', 'BE'): continue
        try: b = float(r.get('band', ''))
        except ValueError: b = None
        out[r['symbol']] = b
    return out
def bars(sym, rng='1d'):
    """[(epoch, close, high, low, volume)] 1-min bars, oldest first"""
    u = 'https://query1.finance.yahoo.com/v8/finance/chart/%s.NS?range=%s&interval=1m&includePrePost=false' % (urllib.parse.quote(sym), rng)
    for k in range(3):
        try:
            x = json.loads(raw(u))['chart']['result'][0]; q = x['indicators']['quote'][0]; ts = x.get('timestamp') or []
            return [(ts[i], q['close'][i], q['high'][i], q['low'][i], q['volume'][i] or 0) for i in range(len(ts)) if None not in (q['close'][i], q['high'][i], q['low'][i])]
        except urllib.error.HTTPError as e:
            if e.code == 404: return []
            time.sleep(1 + 2 * k)
        except Exception: time.sleep(1 + k)
    return []
def scan(B, X5=3.0, X10=4.5, VK=3.0):
    """First sudden-fall bar of one day. B = that day's 1-min bars. Uses only bars up to the moment (no hindsight)."""
    cum = 0
    for i, (t, c, h, l, v) in enumerate(B):
        cum += v
        d = datetime.fromtimestamp(t, IST); m = d.hour * 60 + d.minute
        if m < 560 or i < 6: continue
        w5 = [b for b in B[max(0, i - 10):i] if b[0] >= t - 300]; w10 = [b for b in B[max(0, i - 20):i] if b[0] >= t - 600]
        if not w5: continue
        f5 = (c / max(b[1] for b in w5) - 1) * 100; f10 = (c / max(b[1] for b in w10) - 1) * 100
        v5 = v + sum(b[4] for b in w5); n = len(w5) + 1; base = (cum - v5) / max(i + 1 - n, 1)
        vx = v5 / n / base if base > 0 else 0
        if (f5 <= -X5 or f10 <= -X10) and vx >= VK: return i, round(f5, 2), round(f10, 2), round(vx, 1)
    return None
def weak(B, pc, X=4.0, av=0):
    """First bar X% or more below the previous close with volume pace 1.5x+ of the other days' average day volume."""
    cum = 0
    for i, (t, c, h, l, v) in enumerate(B):
        cum += v; d = datetime.fromtimestamp(t, IST); m = d.hour * 60 + d.minute
        if m >= 560 and (c / pc - 1) * 100 <= -X and av and cum / (av * max((m - 555) / 375, .04)) >= 1.5: return i
    return None
