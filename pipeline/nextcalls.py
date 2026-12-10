#!/usr/bin/env python3
"""BTST, STBT and next-day early calls -> nextcalls.json (branch `nextcalls`), in stages on trading days (IST):

  scan   14:50-15:25  live cash indicators + F&O activity (live OI from the office PC when fresh, else the last end-of-day file)
                      -> BTST / STBT to act on before the close, draft early calls for tomorrow
  draft  15:40        same on the closing data; BTST / STBT entry price = close
  final  19:35        today's end-of-day F&O file (fno.json) checks every call: a call the F&O picture stands against is DROPPED
                      (BTST/STBT already held get HOLD or EXIT AT OPEN). Early-call list for tomorrow is final; reserves are kept
  news   08:30        stock news of the last 18 h: negative news removes an early call (or EXIT AT OPEN for a held BTST/STBT),
                      a reserve with positive news fills a gap
  fresh  08:50        the list for 09:00 - what the Buzzer shows and Telegram sends at 09:00

F&O rule (every F&O stock, every stage): futures price vs open interest (long build-up / short build-up / short covering /
long unwinding) and option Call / Put OI writing or unwinding decide fresh buy, fresh sell, short covering or profit booking.
A BUY is dropped when either reads bearish; a SELL is dropped when either reads bullish.
STBT is for F&O stocks only (an overnight short needs futures). Every row carries its F&O reading.
Usage: STAGE=scan|draft|final|news|fresh OLD=/tmp/old.json FNO=/tmp/fno.json OUT=/tmp/nextcalls.json python pipeline/nextcalls.py"""
import concurrent.futures as cf, datetime as dt, html, json, os, re, sys, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hn_tracker as H
import next_day as N

IST = H.IST
getj = H.getj
BACKEND = 'https://script.google.com/macros/s/AKfycbzMp82oHzLzKpaE0LrnUqEGGot7jqSw9e9VA1QhJNOPV35vOIYcfIChFL5PCDuD2Ahi5Q/exec'
N_BTST, N_STBT, N_EARLY_B, N_EARLY_S, N_RES = 8, 5, 12, 6, 6
NEG = re.compile(r'\b(fraud|raid|probe|penalt|fine[ds]?|ban(?:ned)?|downgrad|resign|quits|default|loss widen|net loss|profit (?:falls|drops|declines|slumps|plunges)|'
                 r'misses|weak (?:q[1-4]|quarter|results)|block deal|stake sale|offloads?|pledge|insolvency|nclt|show[- ]cause|sebi (?:order|bars)|tax demand|recall|fire at|plant shut|'
                 r'cut(?:s)? (?:target|rating|guidance)|sell rating|underperform|slump|crash|tumble|plunge)', re.I)
POS = re.compile(r'\b(order win|wins order|bags order|bags? (?:a )?contract|bagged|upgrad|buy rating|target (?:raised|hike)|raises target|buyback|bonus|record date|'
                 r'profit (?:rises|jumps|surges|soars|up)|beats|strong (?:q[1-4]|quarter|results)|approval|usfda nod|acquires|stake buy|rallies|surges|jumps)', re.I)


def ist_now():
    return dt.datetime.now(IST)


def mins(t):
    return t.hour * 60 + t.minute


def trading_days():
    fest = getj('https://raw.githubusercontent.com/ssjs1mu/jc-stock-analyst/main/data/festivals.json')
    hol = {x['date'] for x in fest.get('days', []) if x.get('trading_holiday')}
    return lambda d: d.weekday() < 5 and d.isoformat() not in hol


def live_oi():
    """live F&O OI uploaded by the office PC robot (backend action fno_live) - used only when under 20 minutes old"""
    try:
        j = getj(BACKEND + '?action=fno_live', 30)
        at = dt.datetime.fromisoformat(j['at'])
        if (ist_now() - at).total_seconds() < 1200 and j.get('stocks'):
            return j
    except Exception as e:
        print('live OI not available:', str(e)[:80])
    return None


def fno_reading(sym, FN, LV):
    """the F&O reading for a stock: live (robot) first, else end of day. None = not an F&O stock"""
    if LV and sym in LV['stocks']:
        r = dict(LV['stocks'][sym]); r['src'] = 'live %s' % LV['at'][11:16]; return r
    if FN and sym in FN.get('stocks', {}):
        r = dict(FN['stocks'][sym]); r['src'] = 'EOD %s' % FN['date'][5:]; return r
    return None


def fno_ok(c, FN, LV, fo_set):
    """True / False / None (not F&O). Adds the reading to the call."""
    r = fno_reading(c['s'], FN, LV)
    if r is None:
        if c['s'] in fo_set:
            c['fno'] = {'label': 'F&O data missing', 'src': '-'}
        return None
    c['fno'] = {k: r.get(k) for k in ('fut', 'opt', 'label', 'pcr', 'oi_chg_pct', 'ce_wall', 'pe_wall', 'conf', 'src')}
    return bool(r['ok_buy'] if c['d'] > 0 else r['ok_sell'])


def overnight(rows, frac, FN, LV, fo_set, today):
    """BTST (buy into the close, sell next morning) and STBT (sell futures into the close, cover next morning)"""
    C = []
    for r in rows:
        sy, cap, p, pc, o, h, l, v, av = r[:9]; mh, ml, wh, wl, rs = (r + [None] * 15)[10:15]
        if p < 50 or h <= l or not av:
            continue
        ch = (p / pc - 1) * 100; pos = (p - l) / (h - l); vx = v / (av * max(frac, 0.05))
        for d in (1, -1):
            if d < 0 and sy not in fo_set:
                continue                          # no overnight short in cash
            strong = pos >= 0.8 if d > 0 else pos <= 0.2
            if not strong or d * ch < 1.2 or d * ch > 7 or vx < 1.3:
                continue
            pts = 0; why = ['%+.1f%% today' % ch, 'closing at the day %s' % ('high' if d > 0 else 'low'), 'volume %.1fx' % vx]
            pts += min(d * ch, 5) / 2 + min(vx, 4) / 2 + (pos if d > 0 else 1 - pos)
            if d > 0 and ((mh and p >= mh) or (wh and p >= wh * 0.98)): pts += 1.5; why.append('breakout: 1-month / 52-week high')
            if d < 0 and ((ml and p <= ml) or (wl and p <= wl * 1.02)): pts += 1.5; why.append('breakdown: 1-month / 52-week low')
            if rs is not None:
                if (d > 0 and rs >= 82) or (d < 0 and rs <= 18):
                    continue                      # stretched - the overnight edge is gone
                if (55 <= rs <= 80 if d > 0 else 20 <= rs <= 45): pts += 1; why.append('RSI %.0f' % rs)
            C.append({'s': sy, 'd': d, 'side': 'BUY' if d > 0 else 'SELL', 'pts': pts, 'why': why, 'r': r})
    C.sort(key=lambda c: -c['pts'])
    C = C[:40]
    with cf.ThreadPoolExecutor(10) as ex:
        D = dict(zip([c['s'] for c in C], ex.map(N.daily, [c['s'] for c in C])))
    out = {1: [], -1: []}
    for c in C:
        B = D.get(c['s']); r = c['r']; d = c['d']
        if not B or len(B) < 30:
            continue
        if B[-1][0] != today:
            B = B + [(today, r[4], r[5], r[6], r[2], r[7])]
        else:
            B[-1] = (today, r[4], r[5], r[6], r[2], r[7])
        cl = [b[4] for b in B]; e9 = N.ema(cl, 9); e21 = N.ema(cl, 21); a = N.atr(B)
        if not a:
            continue
        p = r[2]
        if not ((p > e9[-1] > e21[-1]) if d > 0 else (p < e9[-1] < e21[-1])):
            continue                              # overnight only with the trend
        c['why'].append('EMA 9 %s EMA 21' % ('>' if d > 0 else '<'))
        ok = fno_ok(c, FN, LV, fo_set)
        if ok is False:
            continue                              # F&O stands against the call: dropped
        if ok and c['fno'].get('conf') == d:
            c['pts'] += 1.5; c['why'].append('F&O: ' + c['fno']['label'].lower())
        st = r[6] if d > 0 else r[5]              # the other side of today's range ...
        if abs(p - st) > 1.2 * a:
            st = p - d * 1.2 * a                  # ... but never more than 1.2 x ATR
        R = abs(p - st); risk = R / p * 100
        if risk < 0.5 or risk > 3.5:
            continue
        out[d].append({'s': c['s'], 'side': c['side'], 'd': d, 'score': round(c['pts'], 1), 'why': c['why'], 'entry': round(p, 2),
                       'stop': round(st, 2), 't1': round(p + d * R, 2), 't2': round(p + d * 2 * R, 2), 'risk': round(risk, 2),
                       'chg': round((p / r[3] - 1) * 100, 2), 'cap': r[1], 'fno': c.get('fno'),
                       'how': ('Buy near the close today; sell tomorrow at T1/T2 or by 10:30. Stop on a close below %.2f; '
                               'exit at the open if it opens below the stop.' % st) if d > 0 else
                              ('Sell futures near the close today; cover tomorrow at T1/T2 or by 10:30. Stop on a close above %.2f; '
                               'cover at the open if it opens above the stop.' % st)})
    for d in (1, -1):
        out[d].sort(key=lambda x: -x['score'])
    return out[1], out[-1]


def early(heat, cons, today, frac, FN, LV, fo_set):
    res = N.screen(heat, cons, today, frac)
    if res is None:
        return [], [], [], []
    calls = res[0]; keep = {1: [], -1: []}; drop = []
    for c in calls:
        ok = fno_ok(c, FN, LV, fo_set)
        if ok is False:
            drop.append({'s': c['s'], 'side': c['side'], 'why': 'F&O against: %s / %s' % (c['fno']['fut'], c['fno']['opt'])}); continue
        if ok and c['fno'].get('conf') == c['d']:
            c['why'].append('F&O: ' + c['fno']['label'].lower())
        keep[c['d']].append(c)
    b, s = keep[1], keep[-1]
    return b[:N_EARLY_B], s[:N_EARLY_S], b[N_EARLY_B:N_EARLY_B + N_RES] + s[N_EARLY_S:N_EARLY_S + 3], drop


def gnews(sym):
    u = 'https://news.google.com/rss/search?q=%s&hl=en-IN&gl=IN&ceid=IN:en' % urllib.parse.quote('"%s" share OR stock when:1d' % sym)
    try:
        raw = urllib.request.urlopen(urllib.request.Request(u, headers=H.UA), timeout=15).read()
        out = []
        for it in ET.fromstring(raw).iter('item'):
            t = html.unescape((it.findtext('title') or '').strip())
            if ' - ' in t: t = t.rsplit(' - ', 1)[0]
            out.append(t)
        return out[:8]
    except Exception:
        return []


def news_mark(c):
    hs = gnews(c['s']); neg = [h for h in hs if NEG.search(h)]; pos = [h for h in hs if POS.search(h)]
    side_bad = neg if c['d'] > 0 else pos          # for a SELL, strongly positive news is the risk
    side_good = pos if c['d'] > 0 else neg
    c['news'] = {'bad': side_bad[:2], 'good': side_good[:2], 'n': len(hs)}
    return c


def main():
    stage = os.environ.get('STAGE', 'scan'); now = ist_now(); today = now.date()
    trade = trading_days()
    try:
        P = json.load(open(os.environ.get('OLD', '/tmp/old.json')))
    except Exception:
        P = {}
    try:
        FN = json.load(open(os.environ.get('FNO', '/tmp/fno.json')))
    except Exception:
        FN = None
    fo_set = set((FN or {}).get('stocks', {}))
    if stage in ('news', 'fresh'):
        if not trade(today):
            print('not a trading day'); return
        if P.get('for') != today.isoformat():
            print('no list for today (%s) - nothing to recheck' % P.get('for')); return
        L = P
        if stage == 'news':
            items = L.get('early', []) + L.get('btst', []) + L.get('stbt', []) + L.get('reserve', [])
            with cf.ThreadPoolExecutor(8) as ex:
                list(ex.map(news_mark, items))
            removed = []
            keep = []
            for c in L.get('early', []):
                if c.get('news', {}).get('bad'):
                    removed.append({'s': c['s'], 'side': c['side'], 'list': 'early', 'why': 'news: ' + c['news']['bad'][0]})
                else:
                    keep.append(c)
            for k in ('btst', 'stbt'):
                for c in L.get(k, []):
                    c['action'] = 'EXIT AT OPEN (news: %s)' % c['news']['bad'][0] if c.get('news', {}).get('bad') else c.get('action', 'HOLD')
            added = []
            nb = sum(1 for c in keep if c['d'] > 0); ns = len(keep) - nb
            for c in L.get('reserve', []):
                if c.get('news', {}).get('bad'):
                    continue
                if c['d'] > 0 and nb < N_EARLY_B and c.get('news', {}).get('good'):
                    keep.append(c); nb += 1; added.append({'s': c['s'], 'side': c['side'], 'why': 'news: ' + c['news']['good'][0]})
                elif c['d'] < 0 and ns < N_EARLY_S and c.get('news', {}).get('good'):
                    keep.append(c); ns += 1; added.append({'s': c['s'], 'side': c['side'], 'why': 'news: ' + c['news']['good'][0]})
            L['early'] = keep; L['removed'] = L.get('removed', []) + removed; L['added'] = L.get('added', []) + added
        L['stage'] = stage; L.setdefault('stages', {})[stage] = now.isoformat(timespec='seconds'); L['updated'] = now.isoformat(timespec='seconds')
        json.dump(L, open(os.environ.get('OUT', '/tmp/nextcalls.json'), 'w'), separators=(',', ':'))
        print(stage, 'for', L['for'], ': early', len(L.get('early', [])), 'btst', len(L.get('btst', [])), 'stbt', len(L.get('stbt', [])),
              '| removed', [x['s'] for x in L.get('removed', [])], '| added', [x['s'] for x in L.get('added', [])])
        return
    # afternoon / evening stages
    if not trade(today):
        print('not a trading day'); return
    m = mins(now)
    if stage == 'scan' and not (885 <= m <= 929):
        print('scan runs 14:45-15:29 IST only'); return
    nd = today + dt.timedelta(days=1)
    while not trade(nd):
        nd += dt.timedelta(days=1)
    heat = getj('https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/heat/heat.json?x=%d' % now.timestamp())
    cons = getj('https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/idx/idx.json', 40)
    frac = min(max((m - 555) / 375, 0.5), 1.0)          # share of the session gone (volume pace); 1 after the close
    LV = live_oi() if stage == 'scan' else None
    rows = [r for r in heat['rows'] if r[9] == today.isoformat() and r[3] and r[4] and r[5] and r[6]]
    if len(rows) < 200:
        print('heat feed has only %d rows for today' % len(rows)); return
    t = today.isoformat()
    eb, es, res, drop = early(heat, cons, t, frac, FN, LV, fo_set)
    have = P.get('from') == t and P.get('btst') is not None
    if stage == 'final' and have:
        # BTST / STBT were bought / sold into the close: keep them, judge them with tonight's F&O file
        bt, st = P.get('btst', []), P.get('stbt', [])
        for c in bt + st:
            ok = fno_ok(c, FN, None, fo_set)
            c['action'] = 'EXIT AT OPEN (F&O: %s)' % c['fno']['label'].lower() if ok is False else 'HOLD'
    elif stage == 'draft' and have and P.get('stage') == 'scan':
        # the 15:00 / 15:15 calls were for entry before the close: they stay as given
        bt, st = P.get('btst', []), P.get('stbt', [])
        for c in bt + st:
            c['action'] = 'ENTERED BEFORE CLOSE'
    else:
        bt, st = overnight(rows, frac, FN, LV, fo_set, t)
        bt, st = bt[:N_BTST], st[:N_STBT]
        for c in bt + st:
            c['action'] = 'ENTER BY 15:25' if stage == 'scan' else 'ENTER AT CLOSE / NEXT SESSION'
        if stage == 'scan' and have:              # a call already shown at 15:00 stays on the list at 15:15
            for k, cur in (('btst', bt), ('stbt', st)):
                got = {c['s'] for c in cur}
                cur.extend(dict(c, action='ENTER BY 15:25 (from the earlier scan)') for c in P.get(k, []) if c['s'] not in got)
    held = {c['s'] for c in bt + st}             # a stock held overnight is not repeated as an early call
    eb = [c for c in eb if c['s'] not in held]; es = [c for c in es if c['s'] not in held]; res = [c for c in res if c['s'] not in held]
    L = {'for': nd.isoformat(), 'from': t, 'stage': stage, 'stages': dict(P.get('stages', {})) if P.get('from') == t else {},
         'btst': bt, 'stbt': st, 'early': eb + es, 'reserve': res, 'dropped': drop[:30], 'removed': [], 'added': [],
         'fno': {'eod': (FN or {}).get('date'), 'live': (LV or {}).get('at'), 'stocks': len(fo_set)},
         'rules': {'btst': 'buy near the close, sell next day at T1/T2 or by 10:30', 'stbt': 'F&O stocks only: sell futures near the close, cover next day by 10:30',
                   'early': 'breakout plan for tomorrow: valid 09:15-14:00, skip a gap beyond the trigger of more than 1.5%, exit by 15:15'},
         'updated': now.isoformat(timespec='seconds')}
    L['stages'][stage] = now.isoformat(timespec='seconds')
    for c in L['early'] + L['reserve']:
        c.pop('r', None)
    json.dump(L, open(os.environ.get('OUT', '/tmp/nextcalls.json'), 'w'), separators=(',', ':'))
    print('%s for %s: BTST %d, STBT %d, early %d BUY %d SELL, reserve %d, dropped by F&O %d (F&O file %s, live %s)' % (
        stage, nd, len(bt), len(st), len(eb), len(es), len(res), len(drop), L['fno']['eod'], L['fno']['live']))
    for k in ('btst', 'stbt', 'early'):
        for x in L[k]:
            print(' ', k, x['side'], x['s'], x['entry'], x['stop'], x['t1'], x['t2'], (x.get('fno') or {}).get('label'), '|', '; '.join(x['why'][:5]))


if __name__ == '__main__':
    main()
