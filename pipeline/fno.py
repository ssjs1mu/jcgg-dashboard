#!/usr/bin/env python3
"""F&O activity per stock -> fno.json (branch `plan`), from NSE's end-of-day F&O bhavcopy (UDiFF file, nsearchives).

For every F&O stock:
  futures (all expiries together): price change of the near month vs open-interest change
      price up   + OI up   = LONG BUILD-UP   (fresh buying)        bias +1
      price down + OI up   = SHORT BUILD-UP  (fresh selling)       bias -1
      price up   + OI down = SHORT COVERING  (shorts exiting)      bias +1 (weaker)
      price down + OI down = LONG UNWINDING  (profit booking)      bias -1 (weaker)
      OI change under 2 %  = no clear build-up                     bias 0
  options (nearest expiry, all strikes): change in Call OI and Put OI
      Put OI up, Call OI down   = put writing + call unwinding  -> bullish
      Call OI up, Put OI down   = call writing + put unwinding  -> bearish
      both up = range (writers on both sides) · both down = unwinding on both sides
      PCR (put OI / call OI), biggest Call OI strike = resistance, biggest Put OI strike = support
  verdict: 'ok_buy' / 'ok_sell' says whether a BUY / SELL call on the stock is allowed by the F&O picture.
The same classify() is used on live OI uploaded by the office PC robot.
Usage: OUT=/tmp/fno.json [DATE=YYYY-MM-DD] python pipeline/fno.py"""
import csv, datetime as dt, io, json, os, sys, urllib.request, zipfile

IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36', 'Accept': '*/*'}
URL = 'https://nsearchives.nseindia.com/content/fo/BhavCopy_NSE_FO_0_0_0_%s_F_0000.csv.zip'
OI_MIN = 2.0     # % change in futures OI that counts as a build-up / unwinding
PX_MIN = 0.15    # % price change below this is flat


def fetch(day):
    u = URL % day.strftime('%Y%m%d')
    try:
        b = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
        z = zipfile.ZipFile(io.BytesIO(b)); n = z.namelist()[0]
        return list(csv.DictReader(io.StringIO(z.read(n).decode('utf-8', 'replace'))))
    except Exception as e:
        print('no file for', day, '-', str(e)[:80]); return None


def num(x):
    try:
        return float(str(x).replace(',', '').strip() or 0)
    except Exception:
        return 0.0


def fut_state(px, oi):
    if abs(oi) < OI_MIN or abs(px) < PX_MIN:
        return 'NO CLEAR BUILD-UP', 0
    if px > 0 and oi > 0: return 'LONG BUILD-UP', 1
    if px < 0 and oi > 0: return 'SHORT BUILD-UP', -1
    if px > 0 and oi < 0: return 'SHORT COVERING', 1
    return 'LONG UNWINDING', -1


def opt_state(ce_chg, pe_chg, ce_oi, pe_oi):
    # changes as % of the open interest on each side, so small stocks and big stocks read the same
    cp = ce_chg / ce_oi * 100 if ce_oi else 0; pp = pe_chg / pe_oi * 100 if pe_oi else 0
    th = 3.0
    if pp >= th and cp <= -th: return 'PUT WRITING + CALL UNWINDING', 1
    if cp >= th and pp <= -th: return 'CALL WRITING + PUT UNWINDING', -1
    if pp >= th and cp < th / 2: return 'PUT WRITING', 1
    if cp >= th and pp < th / 2: return 'CALL WRITING', -1
    if pp <= -th and cp > -th / 2: return 'PUT UNWINDING', -1
    if cp <= -th and pp > -th / 2: return 'CALL UNWINDING', 1
    if pp >= th and cp >= th: return 'WRITING BOTH SIDES (RANGE)', 0
    if pp <= -th and cp <= -th: return 'UNWINDING BOTH SIDES', 0
    return 'NO CLEAR CHANGE', 0


def classify(fut, opt):
    """fut = {px_chg %, oi, oi_chg} · opt = {ce_oi, pe_oi, ce_chg, pe_chg, ce_wall, pe_wall} -> per-stock reading"""
    oi_pct = fut['oi_chg'] / (fut['oi'] - fut['oi_chg']) * 100 if fut and fut['oi'] - fut['oi_chg'] > 0 else 0
    fs, fb = fut_state(fut['px_chg'], oi_pct) if fut else ('NO FUTURES DATA', 0)
    if opt and (opt['ce_oi'] or opt['pe_oi']):
        os_, ob = opt_state(opt['ce_chg'], opt['pe_chg'], opt['ce_oi'], opt['pe_oi'])
        pcr = round(opt['pe_oi'] / opt['ce_oi'], 2) if opt['ce_oi'] else None
    else:
        os_, ob, pcr = 'NO OPTIONS DATA', 0, None
    # a call is allowed only when the futures do not stand against it and the options do not stand against it
    # (neutral on one side does not block; a reading AGAINST the call drops it). conf = F&O actively confirms the side.
    ok_buy = fb >= 0 and ob >= 0
    ok_sell = fb <= 0 and ob <= 0
    conf = 1 if (fb > 0 or ob > 0) and ok_buy else -1 if (fb < 0 or ob < 0) and ok_sell else 0
    label = {'LONG BUILD-UP': 'Fresh buying', 'SHORT BUILD-UP': 'Fresh selling', 'SHORT COVERING': 'Short covering',
             'LONG UNWINDING': 'Profit booking'}.get(fs)
    if not label:                                 # futures flat: the options decide the reading
        label = {1: 'Options bullish (%s)' % os_.lower(), -1: 'Options bearish (%s)' % os_.lower()}.get(ob, 'No clear F&O signal')
    r = {'fut': fs, 'fut_bias': fb, 'px_chg': round(fut['px_chg'], 2) if fut else None, 'oi_chg_pct': round(oi_pct, 1),
         'opt': os_, 'opt_bias': ob, 'pcr': pcr, 'label': label, 'ok_buy': ok_buy, 'ok_sell': ok_sell, 'conf': conf}
    if opt:
        r.update({'ce_wall': opt.get('ce_wall'), 'pe_wall': opt.get('pe_wall'),
                  'ce_chg_pct': round(opt['ce_chg'] / opt['ce_oi'] * 100, 1) if opt['ce_oi'] else None,
                  'pe_chg_pct': round(opt['pe_chg'] / opt['pe_oi'] * 100, 1) if opt['pe_oi'] else None})
    return r


def build(rows):
    h = rows[0].keys()
    def col(*names):
        for n in names:
            if n in h: return n
        raise KeyError('none of %s in %s' % (names, list(h)))
    TP = col('FinInstrmTp', 'INSTRUMENT'); SY = col('TckrSymb', 'SYMBOL'); XP = col('XpryDt', 'EXPIRY_DT')
    ST = col('StrkPric', 'STRIKE_PR'); OT = col('OptnTp', 'OPTION_TYP'); CL = col('ClsPric', 'CLOSE')
    PC = col('PrvsClsgPric', 'PREV_CLOSE') if ('PrvsClsgPric' in h or 'PREV_CLOSE' in h) else None
    OI = col('OpnIntrst', 'OPEN_INT'); CH = col('ChngInOpnIntrst', 'CHG_IN_OI'); UP = 'UndrlygPric' if 'UndrlygPric' in h else None
    LOT = 'NewBrdLotQty' if 'NewBrdLotQty' in h else None
    F = {}; O = {}; FX = {}    # FX: futures per expiry {sym: {expiry: [close, prev close, oi, oi change, underlying, lot]}}
    for r in rows:
        tp = r[TP].strip(); s = r[SY].strip()
        if tp in ('STF', 'FUTSTK'):
            f = F.setdefault(s, {'oi': 0.0, 'oi_chg': 0.0, 'near': None})
            f['oi'] += num(r[OI]); f['oi_chg'] += num(r[CH])
            x = r[XP].strip()
            if f['near'] is None or x < f['near'][0]:
                f['near'] = (x, num(r[CL]), num(r[PC]) if PC else 0)
            FX.setdefault(s, {})[x] = [num(r[CL]), num(r[PC]) if PC else 0, num(r[OI]), num(r[CH]), num(r[UP]) if UP else 0, num(r[LOT]) if LOT else 0]
        elif tp in ('STO', 'OPTSTK'):
            x = r[XP].strip(); o = O.setdefault(s, {})
            e = o.setdefault(x, {'ce_oi': 0.0, 'pe_oi': 0.0, 'ce_chg': 0.0, 'pe_chg': 0.0, 'ce_max': (0, None), 'pe_max': (0, None), 'u': 0})
            side = 'ce' if r[OT].strip().upper().startswith('C') else 'pe'; oi = num(r[OI])
            e[side + '_oi'] += oi; e[side + '_chg'] += num(r[CH])
            if oi > e[side + '_max'][0]: e[side + '_max'] = (oi, num(r[ST]))
            if UP: e['u'] = num(r[UP]) or e['u']
    out = {}
    for s in sorted(set(F) | set(O)):
        f = F.get(s); fut = None
        if f and f['near']:
            _, c, p = f['near']
            fut = {'px_chg': (c / p - 1) * 100 if p else 0, 'oi': f['oi'], 'oi_chg': f['oi_chg']}
        opt = None
        if s in O and O[s]:
            x = sorted(O[s])[0]; e = O[s][x]
            opt = {'ce_oi': e['ce_oi'], 'pe_oi': e['pe_oi'], 'ce_chg': e['ce_chg'], 'pe_chg': e['pe_chg'],
                   'ce_wall': e['ce_max'][1], 'pe_wall': e['pe_max'][1], 'expiry': x}
        out[s] = classify(fut, opt)
        if opt: out[s]['expiry'] = opt['expiry']
        if fut: out[s]['fut_oi'] = int(fut['oi'])
        if s in FX:   # current and next month futures: price, OI, premium / discount to the cash close of the same day, rollover
            xs = sorted(FX[s]); u = next((FX[s][x][4] for x in xs if FX[s][x][4]), 0); tot = sum(FX[s][x][2] for x in xs) or 0
            out[s]['futs'] = [[x, FX[s][x][0], FX[s][x][1], int(FX[s][x][2]), int(FX[s][x][3])] for x in xs[:3]]
            if u: out[s]['u'] = u
            lot = next((FX[s][x][5] for x in xs if FX[s][x][5]), 0)
            if lot: out[s]['lot'] = int(lot)
            if tot and len(xs) > 1: out[s]['roll'] = round(sum(FX[s][x][2] for x in xs[1:]) / tot * 100, 1)
    return out


def main():
    now = dt.datetime.now(IST)
    want = dt.date.fromisoformat(os.environ['DATE']) if os.environ.get('DATE') else now.date()
    rows = None; d = want
    for _ in range(8):
        if d.weekday() < 5:
            rows = fetch(d)
            if rows: break
        d -= dt.timedelta(days=1)
    if not rows:
        print('no F&O bhavcopy found'); sys.exit(1)
    print('file for', d, '-', len(rows), 'rows; columns:', ','.join(list(rows[0].keys())[:30]))
    S = build(rows)
    # index options / futures read the same way (PCR of the nearest expiry, call / put walls, futures build-up) - for the client page
    k = rows[0].keys(); TPc = 'FinInstrmTp' if 'FinInstrmTp' in k else 'INSTRUMENT'; SYc = 'TckrSymb' if 'TckrSymb' in k else 'SYMBOL'; XPc = 'XpryDt' if 'XpryDt' in k else 'EXPIRY_DT'
    MAPI = {'IDO': 'STO', 'OPTIDX': 'STO', 'IDF': 'STF', 'FUTIDX': 'STF'}
    IR = [dict(r, **{TPc: MAPI[r[TPc].strip()]}) for r in rows if r[TPc].strip() in MAPI and r[SYc].strip() in ('NIFTY', 'BANKNIFTY', 'FINNIFTY', 'MIDCPNIFTY', 'NIFTYNXT50')
          and r[XPc].strip()[:10] > d.isoformat()]   # on expiry day the expiring series is dead after the close: read the next one
    I = build(IR) if IR else {}
    res = {'date': d.isoformat(), 'made': now.isoformat(timespec='seconds'), 'src': 'NSE F&O bhavcopy (end of day)', 'stocks': S,
           'idx': {n: {x: v.get(x) for x in ('pcr', 'expiry', 'ce_wall', 'pe_wall', 'fut', 'label', 'u')} for n, v in I.items()}}
    print('index PCR:', {n: v.get('pcr') for n, v in I.items()})
    json.dump(res, open(os.environ.get('OUT', '/tmp/fno.json'), 'w'), separators=(',', ':'))
    from collections import Counter
    print('stocks:', len(S), dict(Counter(v['fut'] for v in S.values())))
    for k in list(S)[:5]:
        print(' ', k, S[k])


if __name__ == '__main__':
    main()
