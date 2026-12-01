"""Trading Call Standard - Python mirror of call-std.js (keep the two in step).

study(B)      B = [(date, o, h, l, c, v), ...] daily bars, oldest first
points(S)     structure points, + = bullish (HH-HL / LH-LL, O=H / O=L in context, volume breakout / weak move, EMA 9/21/50 stack)
badges(S, d)  short labels that meet the criteria, for side d (+1 BUY / -1 SELL)
plans(S, d)   A breakout / B dip (or breakdown / rise), cancel level, targets snapped to real levels
rank(...)     conviction + money-flow speed (volume x ATR %) + closeness to entry
Rules (from the APOLLO Nov-2026 study): O=H after a rally / at a high = top (bearish); O=H after a pullback into support = base
(the turn up follows) - so Open = High only counts for a SELL when it is a TOP. Big moves come on >= 2x volume; a rise on < 0.8x
volume is weak and needs volume to break resistance.
"""


def _ema(v, n):
    k = 2 / (n + 1); e = None; o = []
    for x in v:
        e = x if e is None else x * k + e * (1 - k); o.append(e)
    return o


def _rsi(c, n=14):
    if len(c) <= n:
        return None
    g = l = 0
    for i in range(1, n + 1):
        d = c[i] - c[i - 1]; g += max(d, 0); l += max(-d, 0)
    g /= n; l /= n
    for i in range(n + 1, len(c)):
        d = c[i] - c[i - 1]; g = (g * (n - 1) + max(d, 0)) / n; l = (l * (n - 1) + max(-d, 0)) / n
    return 100.0 if l == 0 else 100 - 100 / (1 + g / l)


def _atr(B, n=14):
    a = None
    for i in range(1, len(B)):
        t = max(B[i][2] - B[i][3], abs(B[i][2] - B[i - 1][4]), abs(B[i][3] - B[i - 1][4]))
        a = t if a is None else (a * (n - 1) + t) / n
    return a


def tick(x):
    return round(round(x * 20) / 20, 2)


def study(B):
    if not B or len(B) < 25:
        return None
    n = len(B); L = n - 1; o, h, l, c = (lambda b: (b[1], b[2], b[3], b[4]))(B[L])
    C = [b[4] for b in B]; e9 = _ema(C, 9); e21 = _ema(C, 21); e50 = _ema(C, 50); A = _atr(B)
    inside = h <= B[L - 1][2] and l >= B[L - 1][3]; E = L - 1 if inside else L
    hh = 0; i = E
    while i > 0 and B[i][2] > B[i - 1][2] and B[i][3] > B[i - 1][3]:
        hh += 1; i -= 1
    ll = 0; i = E
    while i > 0 and B[i][2] < B[i - 1][2] and B[i][3] < B[i - 1][3]:
        ll += 1; i -= 1
    V = [b[5] or 0 for b in B]; vv = [x for x in V[-21:-1] if x > 0]; v20 = sum(vv) / len(vv) if len(vv) >= 15 else None
    vr = (lambda j: V[j] / v20 if v20 else None)
    vrmax = max(vr(L) or 0, vr(L - 1) or 0) if v20 else None
    eq = lambda a, x: abs(a - x) <= max(0.05, a * 0.0005)
    oh = ol = None
    for i in range(L, max(L - 5, 6), -1):
        x = B[i]; hi5 = max(b[2] for b in B[i - 5:i]); lo5 = min(b[3] for b in B[i - 5:i])
        dn2 = B[i - 1][4] < B[i - 2][4] < B[i - 3][4]; up2 = B[i - 1][4] > B[i - 2][4] > B[i - 3][4]
        if oh is None and eq(x[1], x[2]):
            ctx = 'top' if (x[2] >= hi5 * 0.99 or up2) else 'base' if (dn2 or x[3] <= lo5 * 1.01) else 'mid'
            oh = {'ago': L - i, 'ctx': ctx, 'conf': any(y[4] > x[2] for y in B[i + 1:])}
        if ol is None and eq(x[1], x[3]):
            ctx = 'base' if (x[3] <= lo5 * 1.01 or dn2) else 'top' if (up2 or x[2] >= hi5 * 0.99) else 'mid'
            ol = {'ago': L - i, 'ctx': ctx, 'conf': any(y[4] < x[3] for y in B[i + 1:])}
    bo = 0
    for i in range(L, max(L - 10, 0), -1):
        r = vr(i); ch = (B[i][4] / B[i - 1][4] - 1) * 100
        if r is not None and r >= 2 and abs(ch) >= 3:
            bo = 1 if ch > 0 else -1; break
    up = dn = 0; i = E
    while i > 0 and B[i][4] > B[i - 1][4]:
        up += 1; i -= 1
    i = E
    while i > 0 and B[i][4] < B[i - 1][4]:
        dn += 1; i -= 1
    m = max(up, dn)
    weak = bool(v20) and m >= 2 and all((vr(j) or 0) < 0.8 for j in range(E - m + 1, E + 1))
    stack = 1 if e9[L] > e21[L] > e50[L] else -1 if e9[L] < e21[L] < e50[L] else 0
    W = B[-60:]
    piv_h = [W[i][2] for i in range(2, len(W) - 2) if W[i][2] >= max(W[i - 1][2], W[i - 2][2], W[i + 1][2], W[i + 2][2])]
    piv_l = [W[i][3] for i in range(2, len(W) - 2) if W[i][3] <= min(W[i - 1][3], W[i - 2][3], W[i + 1][3], W[i + 2][3])]
    atrp = A / c * 100 if A and c else None
    return {'ltp': c, 'o': o, 'h': h, 'l': l, 'e9': e9[L], 'e21': e21[L], 'e50': e50[L], 'rsi': _rsi(C), 'atr': A, 'atrp': atrp,
            'hh': hh, 'll': ll, 'inside': inside, 'oh': oh, 'ol': ol, 'bo': bo, 'up': up, 'dn': dn, 'weak': weak, 'stack': stack,
            'vrmax': vrmax, 'flow': vrmax * atrp if vrmax is not None and atrp else None,
            'R1': max(b[2] for b in B[-3:]), 'S1': min(b[3] for b in B[-3:]), 'R2': max(b[2] for b in B[-10:]), 'S2': min(b[3] for b in B[-10:]),
            'H20': max(b[2] for b in B[-20:]), 'L20': min(b[3] for b in B[-20:]), 'H60': max(b[2] for b in W), 'L60': min(b[3] for b in W),
            'pivH': piv_h, 'pivL': piv_l}


def points(S):
    if not S:
        return 0
    p = 0
    if S['hh'] >= 2: p += min(3, S['hh'] - 1) * 8
    if S['ll'] >= 2: p -= min(3, S['ll'] - 1) * 8
    if S['oh']:
        if S['oh']['ctx'] == 'top': p -= 10
        elif S['oh']['ctx'] == 'base' and (S['oh']['conf'] or S['hh'] >= 1): p += 8
    if S['ol']:
        if S['ol']['ctx'] in ('base', 'mid'): p += 8
        elif S['ol']['ctx'] == 'top' and (S['ol']['conf'] or S['ll'] >= 1): p -= 8
    p += S['bo'] * 10
    if S['weak']: p += -6 if S['up'] >= 2 else 6
    p += S['stack'] * 8
    return p


def badges(S, d):
    if not S:
        return []
    o = []
    if S['hh'] >= 2: o.append('HH-HL x%d' % S['hh'])
    if S['ll'] >= 2: o.append('LH-LL x%d' % S['ll'])
    if S['oh']: o.append({'top': 'O=H top', 'base': 'O=H base'}.get(S['oh']['ctx'], 'O=H'))
    if S['ol']: o.append('O=L top' if S['ol']['ctx'] == 'top' else 'O=L')
    if S['bo']: o.append('Vol breakout' if S['bo'] > 0 else 'Vol breakdown')
    if S['weak']: o.append('Low-vol rise' if S['up'] >= 2 else 'Low-vol fall')
    elif S['vrmax'] and S['vrmax'] >= 1.3: o.append('Vol %.1fx' % S['vrmax'])
    if S['stack']: o.append('9>21>50' if S['stack'] > 0 else '9<21<50')
    r = S['rsi']
    if r is not None:
        if r > 75: o.append('RSI %.0f hot' % r)
        elif r < 25: o.append('RSI %.0f cold' % r)
        elif (45 <= r <= 65) if d > 0 else (35 <= r <= 55): o.append('RSI %.0f room' % r)
    if S['inside']: o.append('Inside bar')
    if d > 0 and S['ltp'] >= S['H60'] * 0.97: o.append('Near 60D high')
    if d < 0 and S['ltp'] <= S['L60'] * 1.03: o.append('Near 60D low')
    if S['flow'] is not None and S['flow'] >= 4: o.append('Fast money')
    return o


def snap_targets(S, d, en, R):
    lv = (S['pivH'] + [S['R1'], S['R2'], S['H20'], S['H60']]) if d > 0 else (S['pivL'] + [S['S1'], S['S2'], S['L20'], S['L60']])
    out = []
    for m in (1, 2, 3):
        x = en + d * m * R
        near = sorted((y for y in lv if abs(y - x) <= 0.35 * R and d * (y - x) > -0.35 * R), key=lambda y: abs(y - x))
        t = near[0] if near else x
        if d * (t - en) <= 0: t = x
        out.append(tick(t))
    return out


def rank(conv, S, exec_pct):
    f = min(S['flow'], 8) / 8 * 30 if S and S['flow'] is not None else 0
    x = max(0, 1 - exec_pct / 3) * 20 if exec_pct is not None else 0
    return round(conv * 0.5 + f + x, 1)
