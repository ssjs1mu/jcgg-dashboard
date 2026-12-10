#!/usr/bin/env python3
"""High Net-worth Trade tracker -> hntrack.json (branch `hntrack`).

record: EVERY recommendation of the High Net-worth Trade screen (the 15 set-ups the page lists), all session long
        (09:20-15:20 IST, a run every ~10 minutes), stamped with the date and time it first appeared, its rank and whether it was
        the top pick; one entry per stock and side per day. Exactly the page's rules on the live heat-map feed
        (watchlist calls are per-browser, so tracked picks use the scanners only).
update: follow every open pick on 5-minute Yahoo bars from the minute it was recorded:
        TARGET or STOP, whichever is touched first (if one bar touches both, the stop is counted - conservative),
        sessions taken, best price reached (how close it came), exit after 20 sessions at the close if neither.
Usage: OLD=/tmp/old.json OUT=/tmp/hntrack.json python pipeline/hn_tracker.py
"""
import datetime as dt, json, os, urllib.parse, urllib.request

IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36', 'Accept': '*/*'}
MAX_SESSIONS = 20
# Dec-2026 call-book study (1,052 closed calls, 17 sessions): HNT calls at volume pace >= 3x hit the stop 60-63% of the time (chasing a move already spent);
# pace 1.5-3x was the only HNT band profitable in both halves of the sample. The old score ranked those chases first (top-3 ranks: -51 pts, 65% stops).
HNT_MAX_PACE = 3.0


def getj(u, t=30):
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t))


def eq2(a, b):
    return a is not None and b is not None and round(a * 100) == round(b * 100)


def crit(r, frac):
    sy, g, p, pc, o, h, l, v, av = r[:9]
    mh, ml, wh, wl, rs = (r + [None] * 15)[10:15]
    pace = v / (av * frac) if av else None
    rng = (h - l) / l * 100 if l else 0
    fo = (p / o - 1) * 100 if o else 0
    H = set()
    if eq2(o, l): H.add('OL')
    if eq2(o, h): H.add('OH')
    if pace is not None and rs is not None and mh is not None and p >= 50 and v >= 350000 and pace >= 1.5 and rng >= 1.5 and fo >= 2 and rs > 55 and p > mh: H.add('BF')
    if rs is not None and ml is not None and p >= 50 and v >= 350000 and rng >= 1.5 and fo <= -1.5 and rs < 40 and p < ml: H.add('BS')
    if mh is not None and p > mh: H.add('MH')
    if ml is not None and p < ml: H.add('ML')
    if wh is not None and p >= wh: H.add('WH')
    if wl is not None and p <= wl: H.add('WL')
    if pace is not None and pace >= 2 and p > pc and ((mh is not None and p > mh) or p >= h): H.add('VU')
    if pace is not None and pace >= 2 and p < pc and ((ml is not None and p < ml) or p <= l): H.add('VD')
    return H, pace


def pick(rows, frac):
    """the page's hnPick() without the watchlist part"""
    C = []
    for r in rows:
        if not r[3] or not r[4] or not r[5] or not r[6]:
            continue
        sy, g, p, pc, o, h, l = r[:7]
        mh, ml, wh, wl = (r + [None] * 15)[10:14]
        H, pace = crit(r, frac)
        ls = [n for k, n in (('BF', 'Big Fish'), ('VU', 'Vol up breakout'), ('MH', '1-month high'), ('WH', '52-week high')) if k in H]
        if 'OL' in H and p > pc: ls.insert(1, 'Open = Low')
        ss = [n for k, n in (('BS', 'Tail Fish'), ('VD', 'Vol down breakout'), ('ML', '1-month low'), ('WL', '52-week low')) if k in H]
        if 'OH' in H and p < pc: ss.insert(1, 'Open = High')
        for d, src in ((1, ls), (-1, ss)):
            if not src or not any(('Fish' in x or 'Open' in x or 'breakout' in x) for x in src) or pace is None or pace < 1.5 or pace >= HNT_MAX_PACE:
                continue
            stop = (max(l, o if o < p else l) * 0.998) if d > 0 else (min(h, o if o > p else h) * 1.002)
            risk = abs(p - stop) / p * 100
            if risk <= 0.15 or risk > 3:
                continue
            lv = sorted([x for x in ((mh, '1-month high'), (wh, '52-week high')) if x[0] and x[0] > p * 1.003]) if d > 0 else \
                sorted([x for x in ((ml, '1-month low'), (wl, '52-week low')) if x[0] and x[0] < p * 0.997], reverse=True)
            tg = list(lv[0]) if lv else [p + d * 2 * abs(p - stop), 'past all highs: 2 x risk' if d > 0 else 'past all lows: 2 x risk']
            reach = 1.5 * (h - l)
            if abs(tg[0] - p) > reach:
                tg = [p + d * reach, "1.5 x today's range"]
            room = abs(tg[0] - p) / p * 100
            rr = room / risk
            if rr < 1.5:
                continue
            C.append({'s': sy, 'side': 'BUY' if d > 0 else 'SELL', 'd': d, 'entry': round(p, 2), 'stop': round(stop, 2), 'target': round(tg[0], 2), 'tgN': tg[1],
                      'room': round(room, 2), 'risk': round(risk, 2), 'rr': round(rr, 2), 'pace': round(pace, 1), 'src': src,
                      'score': min(room, 4) * (1 + 0.25 * (len(src) - 1)) * min(pace, 2.5) / 2.5 * min(rr, 2.5) / 2.5})
    C.sort(key=lambda c: -c['score'])
    return C


BC = {}


BROAD = {'NIFTY 50', 'NIFTY NEXT 50', 'NIFTY 100', 'NIFTY 200', 'NIFTY 500', 'NIFTY MIDCAP 50', 'NIFTY MIDCAP 100', 'NIFTY MIDCAP 150',
         'NIFTY SMALLCAP 50', 'NIFTY SMALLCAP 100', 'NIFTY SMALLCAP 250', 'SENSEX'}
KIND = {'LEADER': 'Sector leader', 'LAGGARD': 'Sector laggard', 'HEAVY': 'Index heavyweight', 'BOUNCE': 'Quality bounce'}


def im_calls(rows, frac, cons):
    """Day-trade calls from the Index movers 'How to build wealth' readings (same rules as signals.js):
    1 sector money flow -> 2 leaders (BUY) / laggards (SELL) in those sectors, 3 heavyweights driving the Nifty, 4 quality bounce."""
    Q = {r[0]: r for r in rows if r[3] and r[4] and r[5] and r[6]}
    fl = cons.get('floats', {})

    def calc(name):
        out = []; sp = sc = 0
        for c in cons['indices'][name]['rows']:
            r = Q.get(c[0]); fs = fl.get(c[0])
            if r and fs:
                out.append(r); sp += fs * r[2]; sc += fs * r[3]
        return out, ((sp / sc - 1) * 100 if sc else 0), {r[0]: fl[r[0]] * r[2] / sp * 100 for r in out} if sp else {}
    pace = lambda r: r[7] / (r[8] * frac) if r[8] else 0
    pct = lambda r: (r[2] / r[3] - 1) * 100
    C = {}

    def add(r, d, kind):
        sy, g, p, pc, o, h, l = r[:7]; mh, ml, wh, wl = (r + [None] * 15)[10:14]
        stop = (max(l, o if o < p else l) * 0.998) if d > 0 else (min(h, o if o > p else h) * 1.002)
        risk = abs(p - stop) / p * 100
        if risk <= 0.15 or risk > 3:
            return
        R = abs(p - stop)
        lv = sorted(x for x in (mh, wh) if x and x > p * 1.003) if d > 0 else sorted((x for x in (ml, wl) if x and x < p * 0.997), reverse=True)
        t2 = lv[0] if lv else p + d * 2 * R
        if abs(t2 - p) > 1.5 * (h - l):
            t2 = p + d * 1.5 * (h - l)
        room = abs(t2 - p) / p * 100; rr = room / risk
        if rr < 1.5:
            return
        k = (sy, d)
        if k in C:
            if kind not in C[k]['kinds']:
                C[k]['kinds'].append(kind)
            return
        C[k] = {'s': sy, 'd': d, 'side': 'BUY' if d > 0 else 'SELL', 'entry': round(p, 2), 'stop': round(stop, 2), 't1': round(p + d * R, 2), 'target': round(t2, 2),
                'room': round(room, 2), 'risk': round(risk, 2), 'rr': round(rr, 2), 'pace': round(pace(r), 1), 'kinds': [kind],
                'score': room * min(pace(r), 4) / 4 * min(rr, 3) / 3 * {'LEADER': 1.2, 'HEAVY': 1.1, 'LAGGARD': 1.0, 'BOUNCE': 0.9}[kind]}
    for n in cons['indices']:
        if n in BROAD:
            continue
        rs_, ip, _ = calc(n)
        if len(rs_) < 8:
            continue
        br = sum(1 for r in rs_ if r[2] > r[3]) / len(rs_) * 100
        arv = sum(pace(r) for r in rs_) / len(rs_)
        if ip >= 0.5 and br >= 60 and arv >= 1:          # money flowing in -> leaders
            for r in rs_:
                mh, wh, rsi = r[10], r[12], r[14]
                if pct(r) > 0 and pace(r) >= 1.2 and ((mh and r[2] >= mh) or (wh and r[2] >= wh * 0.97)) and (rsi is None or rsi <= 75):
                    add(r, 1, 'LEADER')
        elif ip <= -0.5 and br <= 40:                     # money leaving -> laggards
            for r in rs_:
                ml, wl, rsi = r[11], r[13], r[14]
                if pct(r) < 0 and pace(r) >= 1.2 and ((ml and r[2] <= ml) or (wl and r[2] <= wl * 1.03)) and (rsi is None or rsi >= 25):
                    add(r, -1, 'LAGGARD')
    if 'NIFTY 50' in cons['indices']:
        rs_, ip, W = calc('NIFTY 50')
        for r in sorted(rs_, key=lambda r: -abs(W.get(r[0], 0) * pct(r)))[:6]:
            if abs(pct(r)) >= 1 and pace(r) >= 1.2 and pct(r) * ip > 0:
                add(r, 1 if pct(r) > 0 else -1, 'HEAVY')
    if 'NIFTY 100' in cons['indices']:
        rs_, ip, W = calc('NIFTY 100')
        for r in rs_:
            wh, rsi = r[12], r[14]
            if W.get(r[0], 0) >= 1 and wh and r[2] <= wh * 0.85 and rsi is not None and rsi < 45 and pct(r) >= 1 and r[2] > r[4] and pace(r) >= 1.2:
                add(r, 1, 'BOUNCE')
    return sorted(C.values(), key=lambda c: -c['score'])


def bars5(sym, rng='60d'):
    if (sym, rng) in BC:
        return BC[(sym, rng)]
    u = 'https://query1.finance.yahoo.com/v8/finance/chart/%s.NS?range=%s&interval=5m&includePrePost=false' % (urllib.parse.quote(sym), rng)
    x = getj(u)['chart']['result'][0]; q = x['indicators']['quote'][0]
    out = []
    for i, t in enumerate(x.get('timestamp') or []):
        if None in (q['high'][i], q['low'][i], q['close'][i]):
            continue
        out.append((t, q['high'][i], q['low'][i], q['close'][i]))
    BC[(sym, rng)] = out
    return out


def follow(tr, now):
    age = (now.timestamp() - tr['ts']) / 86400
    B = bars5(tr['s'], '5d' if age < 3 else '1mo' if age < 25 else '60d')
    t0 = tr['ts']; d = tr['d']; best = tr['entry']; best_day = None
    # frozen levels: entry, first stop, T1, T2 never change. T1 hit -> stop trails to entry; each later target hit -> stop trails to the
    # previous target and one more target is added a risk-step further (T3, T4, T5). Exit on the trailed stop (TRAIL) or at T5 (TARGET).
    en = tr['entry']; R = abs(en - tr['stop']) or en * 0.005
    tg = [tr.get('t1') or round(en + d * R, 2)]
    tg.append(tr['target'] if d * (tr['target'] - tg[0]) > 0 else round(tg[0] + d * R, 2))
    if tr.get('t3') and d * (tr['t3'] - tg[1]) > 0:
        tg.append(tr['t3'])
    sl = tr['stop']; hits = []
    days = []; nb = 0      # nb = 5-minute bars in the market since the entry (duration in market minutes)
    for t, h, l, c in B:
        if t + 300 <= t0:      # bar closed before the pick was made
            continue
        day = dt.datetime.fromtimestamp(t, IST).strftime('%Y-%m-%d')
        if not days or days[-1] != day:
            days.append(day)
        n = len(days) - 1          # sessions after the entry session (0 = same day)
        hit_stop = l <= sl if d > 0 else h >= sl
        if (d > 0 and h > best) or (d < 0 and l < best):
            best = h if d > 0 else l; best_day = n
        nb += 1
        ex = dict(exit_date=day, exit_time=dt.datetime.fromtimestamp(t + 300, IST).strftime('%H:%M'), days=n, best=round(best, 2), best_day=best_day, mins=nb * 5)
        tm = dt.datetime.fromtimestamp(t + 300, IST).strftime('%H:%M')
        if hit_stop:      # checked before any target in the same bar (conservative)
            return dict(status='TRAIL' if hits else 'STOP', exit=round(sl, 2), sl_now=round(sl, 2), tg=tg, hits=hits, t1_hit=hits[0][0] if hits else None, **ex)
        while len(hits) < len(tg) and ((d > 0 and h >= tg[len(hits)]) or (d < 0 and l <= tg[len(hits)])):
            hits.append([day, tm]); k = len(hits)
            sl = en if k == 1 else tg[k - 2]
            if k == len(tg):
                if len(tg) < 5:
                    tg.append(round(tg[-1] + d * R, 2))
                else:
                    return dict(status='TARGET', exit=tg[4], sl_now=round(sl, 2), tg=tg, hits=hits, t1_hit=hits[0][0], **ex)
        bt = dt.datetime.fromtimestamp(t, IST)
        lv = dict(sl_now=round(sl, 2), tg=tg, hits=hits, t1_hit=hits[0][0] if hits else None)
        if tr.get('src_kind') in ('PLAN', 'IM') and bt.hour * 60 + bt.minute >= 910:      # day trades: square off at 15:15 (close of the 15:10 bar)
            return dict(status='EXPIRED', exit=round(c, 2), dayend=True, **lv, **ex)
        if n >= MAX_SESSIONS:
            return dict(status='EXPIRED', exit=round(c, 2), **lv, **ex)
    last = B[-1] if B else None
    return dict(status='OPEN', sl_now=round(sl, 2), tg=tg, hits=hits, t1_hit=hits[0][0] if hits else None, last=round(last[3], 2) if last else None, last_date=days[-1] if days else None, days=len(days) - 1 if days else 0, best=round(best, 2), best_day=best_day, mins=nb * 5)


FNO_EOD = 'https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/nextcalls/fno.json'
FNO_BACKEND = 'https://script.google.com/macros/s/AKfycbzMp82oHzLzKpaE0LrnUqEGGot7jqSw9e9VA1QhJNOPV35vOIYcfIChFL5PCDuD2Ahi5Q/exec?action=fno_live'


def fno_book(now):
    """F&O readings for the gate: live OI from the office PC (backend fno_live, under 20 min old) over the last end-of-day file"""
    R = {}
    try:
        R.update({k: dict(v, src='EOD') for k, v in getj(FNO_EOD + '?x=%d' % now.timestamp(), 30).get('stocks', {}).items()})
    except Exception:
        pass
    try:
        j = getj(FNO_BACKEND, 30); at = dt.datetime.fromisoformat(j['at'])
        if (now - at).total_seconds() < 1200:
            R.update({k: dict(v, src='live') for k, v in j.get('stocks', {}).items()})
    except Exception:
        pass
    return R


def fno_against(R, sym, d):
    """None = allowed (or not an F&O stock); else the reason the F&O picture stands against the call"""
    r = R.get(sym)
    if not r:
        return None
    ok = r.get('ok_buy') if d > 0 else r.get('ok_sell')
    return None if ok else '%s / %s (%s)' % (r.get('fut'), r.get('opt'), r.get('src'))


def main():
    now = dt.datetime.now(IST); today = now.strftime('%Y-%m-%d'); mm = now.hour * 60 + now.minute
    try:
        T = json.load(open(os.environ.get('OLD', '/tmp/old.json')))
    except Exception:
        T = {}
    T.setdefault('trades', []); T.setdefault('log', [])
    fest = getj('https://raw.githubusercontent.com/ssjs1mu/jc-stock-analyst/main/data/festivals.json')
    hol = {x['date'] for x in fest.get('days', []) if x.get('trading_holiday')}
    trading = now.weekday() < 5 and today not in hol
    # record every recommendation of the screen (first appearance, time-stamped)
    if trading and 560 <= mm <= 920:
        heat = json.load(open(os.environ['HEAT'])) if os.environ.get('HEAT') else getj('https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/heat/heat.json?x=%d' % now.timestamp())
        hts = dt.datetime.fromisoformat(heat['ts'].replace('Z', '+00:00'))
        age = (now - hts).total_seconds() / 60
        rows = [r for r in heat['rows'] if r[9] == today]
        if age <= 20 and len(rows) > 200:
            frac = max(((hts.astimezone(IST).hour * 60 + hts.astimezone(IST).minute) - 555) / 375, 0.04)
            have = {(t['date'], t['s'], t['side']) for t in T['trades'] if t.get('src_kind', 'HNT') == 'HNT'}
            new = []; FR = fno_book(now); fdrop = []
            for rank, c in enumerate(pick(rows, frac)[:15], 1):
                if (today, c['s'], c['side']) in have:
                    continue
                why = fno_against(FR, c['s'], c['d'])
                if why:                      # F&O rule: futures / option OI stand against the call - not generated
                    fdrop.append('%s %s (%s)' % (c['s'], c['side'], why)); have.add((today, c['s'], c['side'])); continue
                c.pop('score')
                if c['s'] in FR: c['fno'] = FR[c['s']].get('label')
                c.update(date=today, time=hts.astimezone(IST).strftime('%H:%M'), ts=int(hts.timestamp()), status='OPEN', rank=rank, top=rank == 1, src_kind='HNT')
                T['trades'].append(c); new.append('%s %s #%d' % (c['s'], c['side'], rank))
            # index-movers day-trade calls (09:25-14:45)
            if 565 <= mm <= 885:
                try:
                    cons = getj('https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/idx/idx.json', 40)
                    haveI = {(t['date'], t['s'], t['side']) for t in T['trades'] if t.get('src_kind') == 'IM'}
                    for c in im_calls(rows, frac, cons)[:15]:
                        if (today, c['s'], c['side']) in haveI:
                            continue
                        why = fno_against(FR, c['s'], c['d'])
                        if why:
                            fdrop.append('%s %s (%s)' % (c['s'], c['side'], why)); continue
                        c.pop('score')
                        if c['s'] in FR: c['fno'] = FR[c['s']].get('label')
                        c.update(date=today, time=hts.astimezone(IST).strftime('%H:%M'), ts=int(hts.timestamp()), status='OPEN', src_kind='IM', src=[KIND[k] for k in c.pop('kinds')])
                        T['trades'].append(c); new.append('%s %s (index movers)' % (c['s'], c['side']))
                except Exception as e:
                    T['log'].append('%s: index-movers calls skipped (%s)' % (today, e))
            if new:
                T['log'].append('%s %s: recorded %s' % (today, hts.astimezone(IST).strftime('%H:%M'), ', '.join(new)))
            if fdrop:
                T['log'].append('%s %s: dropped by the F&O check: %s' % (today, hts.astimezone(IST).strftime('%H:%M'), '; '.join(fdrop[:12])))
        else:
            T['log'].append('%s %02d:%02d: heat feed %.0f min old / %d rows - nothing recorded this run' % (today, now.hour, now.minute, age, len(rows)))
    # 📅 next-day plan: a call becomes a trade when today's price crosses its trigger (09:15-14:00), not if it gapped past by > 1.5%
    if trading and mm >= 560:
        try:
            PL = getj('https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/plan/plans.json?x=%d' % now.timestamp()).get('plans', {}).get(today)
        except Exception:
            PL = None
        if PL:
            haveP = {(t['date'], t['s'], t['side']) for t in T['trades'] if t.get('src_kind') == 'PLAN'}
            skips = T.setdefault('plan_skip', {}).setdefault(today, {})
            for c in PL.get('calls', []):
                if (today, c['s'], c['side']) in haveP or c['s'] in skips:
                    continue
                adj = c.get('adj') or {}
                if adj.get('action') == 'SKIP':
                    skips[c['s']] = 'morning check: ' + adj.get('reason', ''); continue
                fm = int(adj.get('from', '09:15')[:2]) * 60 + int(adj.get('from', '09:15')[3:5])
                try:
                    B = [b for b in bars5(c['s'], '5d') if dt.datetime.fromtimestamp(b[0], IST).strftime('%Y-%m-%d') == today
                     and (lambda x: x.hour * 60 + x.minute)(dt.datetime.fromtimestamp(b[0], IST)) >= fm]      # WAIT: only from 09:45
                except Exception:
                    continue
                if not B:
                    continue
                d = c["d"]; en = c["entry"]
                hit = None
                for t, h, l, cl in B:
                    tm = dt.datetime.fromtimestamp(t, IST); m_ = tm.hour * 60 + tm.minute
                    if m_ > 840:
                        break
                    if (d > 0 and h >= en) or (d < 0 and l <= en):
                        hit = (t, tm.strftime('%H:%M')); break
                if not hit:
                    if mm > 840:
                        skips[c['s']] = 'not triggered by 14:00'
                    continue
                # gap check: the first bar's range starts beyond the trigger
                if hit[0] == B[0][0] and ((d > 0 and B[0][2] > en * 1.015) or (d < 0 and B[0][1] < en * 0.985)):
                    skips[c['s']] = 'gapped past the trigger by more than 1.5% - not chased'; continue
                T['trades'].append({'s': c['s'], 'side': c['side'], 'd': d, 'entry': en, 'stop': c['stop'], 't1': c['t1'], 'target': c['t2'], 't3': c['t3'],
                                    'risk': c['risk'], 'date': today, 'time': hit[1], 'ts': hit[0], 'status': 'OPEN', 'src_kind': 'PLAN', 'src': c.get('why', []),
                                    'plan_from': PL.get('from')})
                T['log'].append('%s %s: next-day plan %s %s triggered at %.2f' % (today, hit[1], c['s'], c['side'], en))
            T['plan_skip'] = {k: T['plan_skip'][k] for k in sorted(T['plan_skip'])[-10:]}
    # day trades (index-movers, next-day plan) close at 15:15 of their own day; re-check any that were closed on a later day
    for tr in T['trades']:
        if tr.get('src_kind') in ('PLAN', 'IM') and tr['status'] != 'OPEN' and not tr.get('dayend') and tr.get('exit_date', tr['date']) > tr['date']:
            tr['status'] = 'OPEN'
    # follow open picks
    for tr in T['trades']:
        if tr['status'] in ('TARGET', 'STOP', 'EXPIRED', 'TRAIL'):
            continue
        try:
            tr.update(follow(tr, now))
        except Exception as e:
            T['log'].append('%s: %s not updated (%s)' % (today, tr['s'], e))
    # returns
    for tr in T['trades']:
        px = tr.get('exit') if tr['status'] != 'OPEN' else tr.get('last')
        tr['ret'] = round((px / tr['entry'] - 1) * 100 * tr['d'], 2) if px else None
        tr['pts'] = round((px - tr['entry']) * tr['d'], 2) if px else None
        if tr['status'] == 'STOP' and tr.get('best') is not None:
            tr['missed_by'] = round(abs(tr['target'] - tr['best']), 2)
    # genuine-call grade + cap on every trade (rule = genuine.js): IM with stop >= 1% away, or HNT pace 1.5-3x with stop 1-2.5% away, entered before 11:00; A large / B mid / C small
    try:
        _ix = getj('https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/idx/idx.json', 40)['indices']
        _L = {r[0] for r in _ix['NIFTY 100']['rows']}; _M = {r[0] for r in _ix['NIFTY MIDCAP 150']['rows']}
        for tr in T['trades']:
            if tr.get('src_kind') not in ('IM', 'HNT'):
                tr['grade'] = 'N'; continue
            hh, mm = (tr.get('time') or '12:00').split(':'); mins = int(hh) * 60 + int(mm); risk = tr.get('risk') or abs(tr['entry'] - tr['stop']) / tr['entry'] * 100
            ok = mins < 660 and risk >= 1 and (tr['src_kind'] == 'IM' or (tr.get('pace', 0) < 3 and risk <= 2.5))
            tr['cap'] = 'Large' if tr['s'] in _L else 'Mid' if tr['s'] in _M else 'Small'
            tr['grade'] = ('A' if tr['cap'] == 'Large' else 'B' if tr['cap'] == 'Mid' else 'C') if ok else 'N'
    except Exception as e:
        print('grade skipped', e)
    closed = [t for t in T['trades'] if t['status'] != 'OPEN' and t.get('ret') is not None]
    eq = 1.0
    for t in closed:
        eq *= 1 + t['ret'] / 100
    T['summary'] = {'picks': len(T['trades']), 'closed': len(closed), 'open': sum(1 for t in T['trades'] if t['status'] == 'OPEN'),
                    'targets': sum(1 for t in closed if t['status'] in ('TARGET', 'TRAIL')), 'trails': sum(1 for t in closed if t['status'] == 'TRAIL'), 'stops': sum(1 for t in closed if t['status'] == 'STOP'),
                    'expired': sum(1 for t in closed if t['status'] == 'EXPIRED'),
                    'net_sum': round(sum(t['ret'] for t in closed), 2), 'net_compound': round((eq - 1) * 100, 2),
                    'avg': round(sum(t['ret'] for t in closed) / len(closed), 2) if closed else None,
                    'open_mtm': round(sum(t['ret'] or 0 for t in T['trades'] if t['status'] == 'OPEN'), 2),
                    'avg_mins_target': round(sum(t.get('mins') or 0 for t in closed if t['status'] in ('TARGET', 'TRAIL')) / max(1, sum(1 for t in closed if t['status'] in ('TARGET', 'TRAIL')))),
                    'avg_mins_stop': round(sum(t.get('mins') or 0 for t in closed if t['status'] == 'STOP') / max(1, sum(1 for t in closed if t['status'] == 'STOP'))),
                    'top_picks': sum(1 for t in T['trades'] if t.get('top', True))}
    for k in ('HNT', 'IM', 'PLAN'):
        L = [t for t in T['trades'] if t.get('src_kind', 'HNT') == k]; Lc = [t for t in L if t['status'] != 'OPEN' and t.get('ret') is not None]
        T['summary'][k] = {'calls': len(L), 'closed': len(Lc), 'targets': sum(1 for t in Lc if t['status'] in ('TARGET', 'TRAIL')), 'stops': sum(1 for t in Lc if t['status'] == 'STOP'),
                           'net_sum': round(sum(t['ret'] for t in Lc), 2), 'open_mtm': round(sum(t['ret'] or 0 for t in L if t['status'] == 'OPEN'), 2)}
    T['summary']['GEN'] = {}
    for g in ('A', 'B', 'C', 'N'):
        L = [t for t in T['trades'] if t.get('grade') == g]; Lc = [t for t in L if t['status'] != 'OPEN' and t.get('ret') is not None]
        T['summary']['GEN'][g] = {'calls': len(L), 'closed': len(Lc), 'stops': sum(1 for t in Lc if t['status'] == 'STOP'), 'net_sum': round(sum(t['ret'] for t in Lc), 2)}
    T['updated'] = now.isoformat(timespec='seconds'); T['log'] = T['log'][-120:]
    json.dump(T, open(os.environ.get('OUT', '/tmp/hntrack.json'), 'w'), indent=1)
    print(json.dumps(T['summary']), '|', T['log'][-3:])


if __name__ == '__main__':
    main()
