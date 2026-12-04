"""Exports a static snapshot of a running Market Lab server (heysanjeevv/market-lab, MIT) into JSON files.
Usage: python pipeline/ml_export.py http://127.0.0.1:8810 OUTDIR
File names follow the same key rule as ml/shim.js, so the page can read them without a server."""
import sys, os, re, json, time, urllib.request, urllib.parse
BASE, OUT = sys.argv[1].rstrip('/'), sys.argv[2]
os.makedirs(OUT, exist_ok=True)
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
def get(path, t=60):
    return json.load(urllib.request.urlopen(BASE + path, timeout=t))
def save(key, obj):
    json.dump(obj, open(os.path.join(OUT, key + '.json'), 'w'), separators=(',', ':'))
    print('saved', key, flush=True)
def try_save(key, path):
    try:
        d = get(path)
        if isinstance(d, dict) and d.get('error'): print('skip', key, d['error']); return None
        save(key, d); return d
    except Exception as e:
        print('fail', key, e); return None
# wait until the server has data (history build takes a while on a fresh runner)
t0 = time.time()
while time.time() - t0 < 45 * 60:
    try:
        st = get('/api/status', 10)
        live = get('/api/sm/live?paths=0', 30)
        if st.get('ready') and st.get('classified') and live.get('stocks'): break
        print('waiting:', st.get('progress'), flush=True)
    except Exception as e:
        print('waiting (server):', e, flush=True)
    time.sleep(30)
else:
    sys.exit('Market Lab never became ready - nothing exported')
save('status', st)
live = try_save('sm_live', '/api/sm/live') or live
try_save('lab_swing', '/api/lab/swing'); try_save('lab_summary', '/api/lab/summary')
secs = []
for r in ('today', 'w1', 'm1', 'm3'):
    d = try_save('horizon_' + r, '/api/horizon?range=' + r)
    if d and r == 'today': secs = [s['name'] for s in d['sectors']]
for n in secs:
    for r in ('today', 'w1', 'm1', 'm3'):
        try_save('sector_%s_%s' % (slug(n), r), '/api/sector?name=%s&range=%s' % (urllib.parse.quote(n), r))
IDX = ['NIFTY', 'BANKNIFTY', 'SENSEX', 'FINNIFTY']
top = (live.get('bull') or [])[:10] + (live.get('bear') or [])[:10]
for s in IDX + top:
    for tf in (('5m', '1d') if s in IDX else ('1d',)):
        try_save('chart_%s_%s' % (s, tf), '/api/chart?sym=%s&tf=%s' % (s, tf))
        try_save('smchart_%s_%s' % (s, tf), '/api/sm/chart?sym=%s&tf=%s' % (s, tf))
    try_save('trades_' + s, '/api/lab/trades?sym=' + s)
    if s not in IDX: try_save('research_' + s, '/api/research?sym=' + s)
save('meta', {'ts': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'sectors': secs, 'stocks': top})
