#!/usr/bin/env python3
"""Contra-index study -> contra.json (branch `plan`, next to plans.json).

Which Nifty 500 stocks move AGAINST the market:
  * RISERS ON WEAK DAYS (index supporters / defenders): on days Nifty falls 0.4%+, how often the stock still closes up 0.3%+,
    and its average move on those days (e.g. APOLLO).
  * FALLERS ON STRONG DAYS (index killers / laggards): on days Nifty rises 0.4%+, how often the stock still closes down 0.3%+.
Over the last ~120 sessions (6 months of daily closes), with beta and correlation to Nifty.
Buzzer reads it live: when Nifty is weak it watches the risers for a BUY, when Nifty is strong it watches the fallers for a SELL.
Usage: OUT=/tmp/contra.json python pipeline/contra_study.py
"""
import concurrent.futures as cf, datetime as dt, json, math, os
import hn_tracker as H
from next_day import daily

IST = H.IST


def nifty():
    x = H.getj('https://query1.finance.yahoo.com/v8/finance/chart/%5ENSEI?range=6mo&interval=1d', 20)['chart']['result'][0]; q = x['indicators']['quote'][0]
    return {dt.datetime.fromtimestamp(t, IST).strftime('%Y-%m-%d'): c for t, c in zip(x['timestamp'], q['close']) if c}


def stats(B, N, dn=-0.4, up=0.4, mv=0.3):
    C = {d: c for d, _, _, _, c, _ in B}; ds = [d for d in sorted(C) if d in N]
    R = []
    for a, b in zip(ds, ds[1:]):
        R.append(((N[b] / N[a] - 1) * 100, (C[b] / C[a] - 1) * 100))
    R = R[-120:]
    if len(R) < 60:
        return None
    V = [b[5] or 0 for b in B[-20:]]
    if sum(V) / len(V) < 100000:   # thin stocks left out
        return None
    D = [s for n, s in R if n <= dn]; U = [s for n, s in R if n >= up]
    n_ = [n for n, _ in R]; s_ = [s for _, s in R]; mn, ms = sum(n_) / len(n_), sum(s_) / len(s_)
    cov = sum((a - mn) * (b - ms) for a, b in R) / len(R); vn = sum((a - mn) ** 2 for a in n_) / len(n_); vs = sum((b - ms) ** 2 for b in s_) / len(s_)
    return {'n': len(R), 'nd': len(D), 'nu': len(U),
            'upd': round(100 * sum(1 for s in D if s >= mv) / len(D), 1) if D else 0, 'avgd': round(sum(D) / len(D), 2) if D else 0,
            'dnu': round(100 * sum(1 for s in U if s <= -mv) / len(U), 1) if U else 0, 'avgu': round(sum(U) / len(U), 2) if U else 0,
            'beta': round(cov / vn, 2) if vn else None, 'corr': round(cov / math.sqrt(vn * vs), 2) if vn and vs else None,
            'last': round(B[-1][4], 2)}


def main():
    now = dt.datetime.now(IST); today = now.strftime('%Y-%m-%d')
    heat = H.getj('https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/heat/heat.json?x=%d' % now.timestamp(), 40)
    syms = {r[0] for r in heat['rows'] if r[2] and r[2] >= 50 and (r[8] or 0) >= 200000}
    try:   # beyond the Nifty 500: every NSE stock in the daily stock stats (e.g. APOLLO), liquidity checked on its own bars
        ss = H.getj('https://raw.githubusercontent.com/ssjs1mu/jc-stock-analyst/main/data/stock_stats.json', 60)['stocks']
        syms |= {k for k, v in ss.items() if (v.get('c') or 0) >= 50 and k.replace('-', '').replace('&', '').isalnum()}
    except Exception as e:
        print('stock stats not read:', e)
    syms = sorted(syms)
    N = nifty()
    out = {}
    with cf.ThreadPoolExecutor(16) as ex:
        for s, B in zip(syms, ex.map(daily, syms)):
            if B:
                st = stats(B, N)
                if st:
                    out[s] = st
    import re
    out = {k: v for k, v in out.items() if not re.search(r'(BEES|ETF|IETF|50|100|NIFTY|SENSEX|GOLD|SILVER|LIQUID|NEXT|MIDCAP|SMALLCAP|MOMENTUM|QUAL|VAL|ALPHA)\d*$|^MON|^MO[A-Z]|^SETF|^LIQ|^MAFANG|^MAHKTECH|^MASPTOP|^HNGSNGBEES|^NASDAQ', k)}   # leave ETFs / index funds out
    risers = sorted((dict(s=k, **v) for k, v in out.items() if v['nd'] >= 12 and v['upd'] >= 35 and v['avgd'] > 0.15),
                    key=lambda x: -(x['upd'] * max(x['avgd'], 0.01)))[:60]
    fallers = sorted((dict(s=k, **v) for k, v in out.items() if v['nu'] >= 12 and v['dnu'] >= 30 and v['avgu'] < -0.1),
                     key=lambda x: -(x['dnu'] * max(-x['avgu'], 0.01)))[:60]
    J = {'made': now.isoformat(timespec='seconds'), 'from': today, 'sessions': 120, 'rule': {'nifty_down': -0.4, 'nifty_up': 0.4, 'stock_move': 0.3},
         'risers': risers, 'fallers': fallers, 'all': {k: [v['upd'], v['avgd'], v['dnu'], v['avgu'], v['beta'], v['corr']] for k, v in out.items()}}
    json.dump(J, open(os.environ.get('OUT', '/tmp/contra.json'), 'w'), separators=(',', ':'))
    print('contra study: %d stocks, %d risers on weak days, %d fallers on strong days' % (len(out), len(risers), len(fallers)))
    for x in risers[:15]:
        print('  RISER  %-12s up on %5.1f%% of %d weak days, avg %+.2f%%  beta %s' % (x['s'], x['upd'], x['nd'], x['avgd'], x['beta']))
    for x in fallers[:10]:
        print('  FALLER %-12s down on %5.1f%% of %d strong days, avg %+.2f%%  beta %s' % (x['s'], x['dnu'], x['nu'], x['avgu'], x['beta']))
    a = out.get('APOLLO')
    if a:
        print('  APOLLO', a)


if __name__ == '__main__':
    main()
