"""RISE study (30 Dec 2026): what happened in the 60 minutes after a fast rise / near upper circuit / locked, last 5 sessions."""
import collections, statistics as st, sys
sys.path.insert(0, 'pipeline')
from fallwatch import *
BD = bands(); syms = sorted(BD)
with ThreadPoolExecutor(16) as ex: R = dict(zip(syms, ex.map(lambda s: bars(s, '5d')[0], syms)))
D = {}
for s, b in R.items():
    g = collections.OrderedDict()
    for x in b: g.setdefault(day(x[0]), []).append(x)
    if g: D[s] = g
days = sorted({d for g in D.values() for d in g})
def val(g): return sum(x[1] * x[4] for v in g.values() for x in v) / len(g) / 1e7
V = {s: val(g) for s, g in D.items()}; LIQ = {s for s in D if V[s] >= 2 and next(reversed(D[s].values()))[-1][1] >= 10}
def up(B, i):
    t, c, h, l, v = B[i]; w5 = [b for b in B[max(0, i - 10):i] if b[0] >= t - 300]; w10 = [b for b in B[max(0, i - 20):i] if b[0] >= t - 600]
    if not w5: return 0, 0, 0
    v5 = v + sum(b[4] for b in w5); n = len(w5) + 1; base = (sum(b[4] for b in B[:i + 1]) - v5) / max(i + 1 - n, 1)
    return (c / min(b[1] for b in w5) - 1) * 100, (c / min(b[1] for b in w10) - 1) * 100, (v5 / n / base if base > 0 else 0)
def after(B, i):
    c = B[i][1]; a = [b for b in B[i + 1:] if b[0] <= B[i][0] + 3600]
    return a and [round((min(b[3] for b in a) / c - 1) * 100, 2), round((max(b[2] for b in a) / c - 1) * 100, 2), round((a[-1][1] / c - 1) * 100, 2), round((B[-1][1] / c - 1) * 100, 2)]
def summ(rule, A):
    n = collections.Counter(a[1] for a in A); k = max(len(A), 1); F = [a[-1] for a in A]
    return {'rule': rule, 'n': len(A), 'perday': dict(sorted(n.items())), 'rose2more': round(100 * sum(f[1] >= 2 for f in F) / k), 'fell2': round(100 * sum(f[0] <= -2 for f in F) / k), 'fell2_first_end': round(100 * sum(f[3] < 0 for f in F) / k), 'med_hi60': st.median([f[1] for f in F]) if F else None, 'med_end60': st.median([f[2] for f in F]) if F else None, 'med_close': st.median([f[3] for f in F]) if F else None, 'eg': [a for a in A if a[1] == days[-1]][:12]}
out = {'days': days, 'liquid': len(LIQ), 'fast': [], 'near': None, 'lock': None}
for X5, X10, VK, CR in [(3, 4.5, 2, 2), (3, 4.5, 3, 2), (3, 4.5, 2, 5), (4, 6, 3, 2), (5, 7, 3, 2), (5, 7, 3, 25), (3, 4.5, 2, 100)]:
    A = []
    for s in LIQ:
        if V[s] < CR: continue
        for d, B in D[s].items():
            for i in range(6, len(B)):
                if mins(B[i][0]) < 560: continue
                a, b, x = up(B, i)
                if (a >= X5 or b >= X10) and x >= VK:
                    f = after(B, i)
                    if f: A.append((s, d, hm(B[i][0]), B[i][1], round(a, 1), round(x, 1), f))
                    break
    out['fast'].append(summ([X5, X10, VK, CR], A))
N, K, NX = [], [], []
for s in LIQ:
    ds = list(D[s])
    for j in range(1, len(ds)):
        if not BD.get(s): continue
        B = D[s][ds[j]]; ub = D[s][ds[j - 1]][-1][1] * (1 + BD[s] / 100); m = 0.01 if BD[s] <= 5 else 0.03
        if abs(B[0][1] / D[s][ds[j - 1]][-1][1] - 1) > .25: continue
        i = next((i for i, b in enumerate(B) if mins(b[0]) >= 556 and b[1] >= ub * (1 - m) and b[2] < ub * .998), None); k = next((i for i, b in enumerate(B) if b[2] >= ub * .998), None)
        if i is not None and (k is None or i < k):
            f = after(B, i)
            if f: N.append((s, ds[j], hm(B[i][0]), B[i][1], k is not None, f))
        if k is not None:
            c = B[-1][1] >= ub * .995; K.append((s, ds[j], hm(B[k][0]), c))
            if c and j + 1 < len(ds): n = D[s][ds[j + 1]]; NX.append([round((n[0][1] / B[-1][1] - 1) * 100, 2), round((n[-1][1] / B[-1][1] - 1) * 100, 2)])
out['near'] = summ('near', N); out['near']['then_locked'] = round(100 * sum(a[4] for a in N) / max(len(N), 1))
out['lock'] = {'n': len(K), 'closed_locked': round(100 * sum(k[3] for k in K) / max(len(K), 1)), 'next_n': len(NX), 'next_open_up': round(100 * sum(x[0] > 0 for x in NX) / max(len(NX), 1)), 'next_close_up': round(100 * sum(x[1] > 0 for x in NX) / max(len(NX), 1)), 'med_next_close': st.median([x[1] for x in NX]) if NX else None}
json.dump(out, open('/tmp/study.json', 'w')); print('done', len(LIQ), days)
