"""Chart bars for the Buzzer call popup: 5-minute (5 days, the page builds 15 m and 1 h from them) and daily (6 months) OHLCV for every stock with a tracked call today or still open.
The browser cannot reach Yahoo directly and the Apps Script proxy has a daily quota, so the Actions runner (which can) publishes them next to hntrack.json.
env: TRK=/tmp/hntrack.json  OUT=/tmp/hnbars.json  OLD=/tmp/oldbars.json (previous file, reused when fresh)"""
import json, os, time, urllib.request, urllib.parse, datetime as dt
from concurrent.futures import ThreadPoolExecutor
T = json.load(open(os.environ.get('TRK', '/tmp/hntrack.json')))
try: OLD = json.load(open(os.environ.get('OLD', '/tmp/oldbars.json')))
except Exception: OLD = {}
today = (dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=5, minutes=30)).strftime('%Y-%m-%d')
syms = sorted({t['s'] for t in T['trades'] if t.get('src_kind') in ('IM', 'HNT') and (t.get('date') == today or t.get('status') == 'OPEN')})
def get(sym, rng, iv):
    u = 'https://query1.finance.yahoo.com/v8/finance/chart/%s.NS?range=%s&interval=%s&includePrePost=false' % (urllib.parse.quote(sym), rng, iv)
    for _ in range(2):
        try:
            x = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=25))['chart']['result'][0]; q = x['indicators']['quote'][0]
            return [[t, q['open'][i], q['high'][i], q['low'][i], q['close'][i], q['volume'][i] or 0] for i, t in enumerate(x.get('timestamp') or []) if None not in (q['open'][i], q['high'][i], q['low'][i], q['close'][i])]
        except Exception: time.sleep(1)
    return None
def one(s):
    o = OLD.get('b', {}).get(s, {}); d = o.get('d')
    if not d or OLD.get('day') != today: d = get(s, '6mo', '1d') or d
    return s, {'f': get(s, '5d', '5m') or o.get('f'), 'd': d}
with ThreadPoolExecutor(8) as ex: B = dict(ex.map(one, syms))
json.dump({'ts': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'), 'day': today, 'b': {k: v for k, v in B.items() if v.get('f') or v['d']}}, open(os.environ.get('OUT', '/tmp/hnbars.json'), 'w'), separators=(',', ':'))
print(len(B), 'stocks')
