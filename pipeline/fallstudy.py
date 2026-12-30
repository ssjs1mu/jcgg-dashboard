import collections, statistics as st, sys
sys.path.insert(0, 'pipeline')
from fallwatch import *
BD = bands(); print('bands', len(BD), 'TFCILTD', BD.get('TFCILTD'), 'CUPID', BD.get('CUPID', 'x'), flush=True)
syms = sorted(BD); T0 = time.time()
with ThreadPoolExecutor(16) as ex: R = dict(zip(syms, ex.map(lambda s: bars(s, '5d'), syms)))
print('fetch s', round(time.time() - T0), 'with bars', sum(1 for v in R.values() if v), flush=True)
day = lambda t: datetime.fromtimestamp(t, IST).strftime('%Y-%m-%d'); hm = lambda t: datetime.fromtimestamp(t, IST).strftime('%H:%M')
D = {}
for s, b in R.items():
    g = collections.OrderedDict()
    for x in b: g.setdefault(day(x[0]), []).append(x)
    if g: D[s] = g
days = sorted({d for g in D.values() for d in g})
def val(g): return sum(x[1] * x[4] for v in g.values() for x in v) / len(g) / 1e7
LIQ = {s for s, g in D.items() if val(g) >= 5 and next(reversed(g.values()))[-1][1] >= 20}
out = {'bands': len(BD), 'days': days, 'liquid': len(LIQ), 'secs': round(time.time() - T0), 'fast': [], 'weak': []}
def after(B, i):
    c = B[i][1]; a = [b for b in B[i + 1:] if b[0] <= B[i][0] + 3600]
    return a and [round((min(b[3] for b in a) / c - 1) * 100, 2), round((max(b[2] for b in a) / c - 1) * 100, 2), round((a[-1][1] / c - 1) * 100, 2)]
def summ(rule, A):
    n = collections.Counter(a[1] for a in A); k = max(len(A), 1)
    return {'rule': rule, 'n': len(A), 'perday': dict(sorted(n.items())), 'fell2more': round(100 * sum(a[-1][0] <= -2 for a in A) / k), 'rose2': round(100 * sum(a[-1][1] >= 2 for a in A) / k), 'med_low60': st.median([a[-1][0] for a in A]) if A else None, 'med_end60': st.median([a[-1][2] for a in A]) if A else None, 'focus': [a for a in A if a[0] in ('TFCILTD', 'CUPID')], 'worst': sorted(A, key=lambda a: a[-1][0])[:10]}
for X5, X10, VK in [(2, 3, 2), (2.5, 3.5, 3), (3, 4.5, 2), (3, 4.5, 3), (3, 4.5, 5), (4, 6, 3), (5, 7, 3)]:
    A = []
    for s in LIQ:
        for d, B in D[s].items():
            r = scan(B, X5, X10, VK); f = r and after(B, r[0])
            if f: A.append((s, d, hm(B[r[0]][0]), B[r[0]][1], *r[1:], f))
    out['fast'].append(summ([X5, X10, VK], A))
for X in (3, 4, 5, 6):
    A = []
    for s in LIQ:
        ds = list(D[s])
        for j in range(1, len(ds)):
            B = D[s][ds[j]]; oth = [sum(b[4] for b in D[s][x]) for x in ds[:j]]
            i = weak(B, D[s][ds[j - 1]][-1][1], X, sum(oth) / len(oth)); f = i is not None and after(B, i)
            if f: A.append((s, ds[j], hm(B[i][0]), B[i][1], f))
    out['weak'].append(summ([X], A))
# circuit-lock days: did the fast rule ring before the lower band was touched, and how many minutes earlier
L = []
for s in LIQ:
    ds = list(D[s])
    for j in range(1, len(ds)):
        if not BD.get(s): continue
        B = D[s][ds[j]]; lb = D[s][ds[j - 1]][-1][1] * (1 - BD[s] / 100); k = next((i for i, b in enumerate(B) if b[3] <= lb * 1.003), None)
        if k is not None: r = scan(B); L.append((s, ds[j], BD[s], hm(B[k][0]), hm(B[r[0]][0]) if r else None, round((B[k][0] - B[r[0]][0]) / 60) if r else None))
out['locks'] = L
out['focus_bars'] = {s: [[hm(b[0]), round(b[1], 2), round(b[3], 2), b[4]] for b in D.get(s, {}).get(days[-1], [])] for s in ('TFCILTD', 'CUPID')}
json.dump(out, open('/tmp/study.json', 'w')); print('done', len(LIQ), days)
