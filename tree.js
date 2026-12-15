/* Copied from jc-stock-analyst/treegrow.js (15 Dec 2026) for the Pivot Calculator, plus a heart-beat glow behind the tree over an original neon bar-chart background; each heart beat flashes green, the next one red.
   Tree-growth progress: the Joshi's Corner tree logo grows from its roots to the full canopy as a report is built, with the % on top.
   The logo itself is never altered - the real image is revealed bottom-up over a faint outline of the full tree.
   window.jcTree.set(pct, label)  real progress (auto-opens the overlay; 100 closes it)
   window.jcTree.start(label) / done(label) / fail()
   window.jcTree.inline(host, label) -> { set, done, fail }  same tree drawn inside a box (X-ray loading screen)
   Between real updates the bar creeps slowly (never past the next real step, never to 100) so the page never looks frozen. */
(function () {
  const here = (document.currentScript && document.currentScript.src) || location.href;
  const LOGO = new URL('icons/jc-logo-3d.png', here).href;
  const CSS = `.jtg-ov{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 40%,rgba(20,48,110,.92),rgba(5,12,32,.96));backdrop-filter:blur(2px)}
.jtg-ov.on{display:flex}.jtg-ov{overflow:hidden;background:radial-gradient(circle at 50% 40%,#0d2a66,#040b22 70%)}
.jtg-ov{background:#040a1e}.jtg-bg{position:absolute;z-index:-1;inset:-4%;background-size:cover;background-position:center;filter:saturate(1.15);opacity:.9;animation:jtgDrift 18s ease-in-out infinite alternate;pointer-events:none}.jtg-ov .jtg-vg{position:absolute;z-index:-1;inset:0;background:radial-gradient(ellipse at 50% 42%,rgba(4,10,30,.95) 0,rgba(4,10,30,.82) 20%,rgba(4,10,30,.35) 46%,rgba(4,10,30,.6) 100%);pointer-events:none}.jtg-ov::before,.jtg-ov::after{content:"";position:absolute;left:50%;top:42%;width:110vmax;height:110vmax;margin:-55vmax 0 0 -55vmax;border-radius:50%;pointer-events:none;opacity:0}.jtg-ov::before{background:radial-gradient(circle,rgba(52,240,160,.75) 0,rgba(16,185,129,.45) 14%,rgba(16,185,129,.12) 30%,rgba(16,185,129,0) 46%);animation:jtgG 1.3s ease-out infinite}.jtg-ov::after{background:radial-gradient(circle,rgba(255,80,120,.75) 0,rgba(225,29,72,.45) 14%,rgba(225,29,72,.12) 30%,rgba(225,29,72,0) 46%);animation:jtgR 1.3s ease-out infinite}@keyframes jtgG{0%{opacity:0;transform:scale(.85)}8%{opacity:1;transform:scale(1.04)}26%{opacity:0;transform:scale(1.12)}100%{opacity:0}}@keyframes jtgR{0%,30%{opacity:0;transform:scale(.85)}38%{opacity:1;transform:scale(1.06)}58%{opacity:0;transform:scale(1.14)}100%{opacity:0}}@keyframes jtgDrift{from{transform:scale(1.02) translateX(-1%)}to{transform:scale(1.08) translateX(1%)}}

.jtg-c{position:relative;z-index:1}.jtg-t{animation:jtgTree 1.1s ease-in-out infinite}@keyframes jtgTree{0%,60%,100%{transform:scale(1)}12%{transform:scale(1.035)}34%{transform:scale(1.05)}}
@media(prefers-reduced-motion:reduce){.jtg-ov::before,.jtg-ov::after,.jtg-bg,.jtg-t{animation:none}}.jtg-c{display:flex;flex-direction:column;align-items:center;gap:10px;padding:18px;max-width:92vw;text-align:center;color:#f6e7b8;font:600 14px system-ui,-apple-system,Segoe UI,sans-serif}
.jtg-t{position:relative;width:min(220px,46vw);aspect-ratio:450/680}.jtg-t img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;user-select:none;-webkit-user-drag:none}
.jtg-g{opacity:.13;filter:grayscale(1) brightness(1.6)}.jtg-r{clip-path:inset(100% 0 0 0);transition:clip-path .45s ease-out;filter:drop-shadow(0 0 10px rgba(212,175,55,.55))}
.jtg-p{font:800 34px/1 system-ui,sans-serif;color:#D4AF37;font-variant-numeric:tabular-nums;text-shadow:0 2px 12px rgba(212,175,55,.35)}
.jtg-b{width:min(320px,80vw);height:8px;border-radius:99px;background:rgba(255,255,255,.14);overflow:hidden}.jtg-b i{display:block;height:100%;width:0;background:linear-gradient(90deg,#8A6D1F,#D4AF37,#f6e7b8);transition:width .4s}
.jtg-l{max-width:min(420px,86vw);min-height:2.6em;color:#e9dcb0}.jtg-s{font-size:11.5px;font-weight:500;color:#b9b08f}
.jtg-in{background:linear-gradient(180deg,#14306e,#0a1838);border:2px solid #D4AF37;border-radius:14px;padding:12px;display:flex;justify-content:center}.jtg-in .jtg-t{width:min(150px,40vw)}.jtg-in .jtg-p{font-size:26px}`;

  /* neon market-chart background (original SVG, drawn once): cyan and pink bars on a grid with a trend line and soft light dots */
  let BG = null;
  function chartBg() { if (BG) return BG; let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const W = 1600, H = 800, n = 64, bw = W / n; let v = 0.45, out = '';
    out += '<defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ef3ff"/><stop offset="1" stop-color="#0ea5e9" stop-opacity=".15"/></linearGradient><linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4fa3"/><stop offset="1" stop-color="#c026d3" stop-opacity=".12"/></linearGradient><filter id="g"><feGaussianBlur stdDeviation="6"/></filter><filter id="b"><feGaussianBlur stdDeviation="14"/></filter></defs>';
    out += '<rect width="' + W + '" height="' + H + '" fill="#050b24"/>';
    for (let x = 0; x <= W; x += 40) out += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + H + '" stroke="#38bdf8" stroke-opacity=".07"/>';
    for (let y = 0; y <= H; y += 40) out += '<line x1="0" y1="' + y + '" x2="' + W + '" y2="' + y + '" stroke="#38bdf8" stroke-opacity=".07"/>';
    let bars = '', pts = [];
    for (let i = 0; i < n; i++) { v = Math.max(0.1, Math.min(0.82, v + (rnd() - 0.5) * 0.22 + (0.42 + 0.3 * i / n - v) * 0.12)); const h = v * H * 0.9, x = i * bw + bw * 0.14, pink = rnd() < 0.32;
      bars += '<rect x="' + x.toFixed(1) + '" y="' + (H - h).toFixed(1) + '" width="' + (bw * 0.72).toFixed(1) + '" height="' + h.toFixed(1) + '" fill="url(#' + (pink ? 'm' : 'c') + ')" opacity="' + (0.55 + rnd() * 0.4).toFixed(2) + '"/>';
      pts.push((i * bw + bw / 2).toFixed(1) + ',' + (H - h - 30 - rnd() * 60).toFixed(1)); }
    out += '<g filter="url(#g)" opacity=".7">' + bars + '</g>' + bars;
    out += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#ff5fae" stroke-width="3" opacity=".85"/><polyline points="' + pts.join(' ') + '" fill="none" stroke="#ff5fae" stroke-width="10" opacity=".25" filter="url(#g)"/>';
    for (let i = 0; i < 26; i++) out += '<circle cx="' + (rnd() * W).toFixed(0) + '" cy="' + (rnd() * H * 0.7).toFixed(0) + '" r="' + (6 + rnd() * 16).toFixed(0) + '" fill="' + (rnd() < 0.5 ? '#ff2d78' : '#2ee6ff') + '" opacity="' + (0.25 + rnd() * 0.4).toFixed(2) + '" filter="url(#b)"/>';
    BG = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice">' + out + '</svg>') + '")'; return BG; }
  let st = false;
  const style = () => { if (st) return; st = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); };
  const E = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const body = (label, sub) => `<div class="jtg-c"><div class="jtg-t"><img class="jtg-g" src="${LOGO}" alt=""><img class="jtg-r" src="${LOGO}" alt="Joshi's Corner"></div>
    <div class="jtg-p">0%</div><div class="jtg-b"><i></i></div><div class="jtg-l">${E(label || 'Preparing the report')}</div><div class="jtg-s">${E(sub || 'Growing your report from the roots up - please stay on this screen.')}</div></div>`;

  /* one meter = one drawn tree; real % from the caller, creep in between */
  function meterOn(root, free) {
    let real = 0, shown = 0, t = Date.now(), iv = null, over = false;
    const paint = () => {
      const r = root.querySelector('.jtg-r'), p = root.querySelector('.jtg-p'), b = root.querySelector('.jtg-b i'); if (!r) return;
      const v = Math.max(0, Math.min(100, shown));
      r.style.clipPath = `inset(${(100 - v).toFixed(1)}% 0 0 0)`; p.textContent = Math.round(v) + '%'; b.style.width = v + '%';
    };
    const tick = () => { if (over) return; const cap = free ? 92 : Math.min(97, real + Math.max(6, (100 - real) * 0.35)); const dt = (Date.now() - t) / 1000; const tgt = real + (cap - real) * (1 - Math.exp(-dt / 9)); if (tgt > shown) { shown = tgt; paint(); } };
    return {
      start() { real = 0; shown = 0; over = false; t = Date.now(); paint(); clearInterval(iv); iv = setInterval(tick, 300); },
      set(pct, label) { pct = Math.max(0, Math.min(100, +pct || 0)); if (pct > real) { real = pct; t = Date.now(); } if (real > shown) shown = real; paint(); if (label) { const l = root.querySelector('.jtg-l'); if (l) l.textContent = label; } },
      end() { over = true; clearInterval(iv); real = shown = 100; paint(); },
      stop() { over = true; clearInterval(iv); },
    };
  }

  let ov = null, M = null, hideT = null;
  const ensure = () => { style(); if (ov) return; ov = document.createElement('div'); ov.className = 'jtg-ov'; ov.setAttribute('role', 'progressbar'); ov.innerHTML = body(); document.body.appendChild(ov); M = meterOn(ov); };
  const open = (label) => { ensure(); clearTimeout(hideT); if (!ov.classList.contains('on')) { ov.innerHTML = '<i class="jtg-bg" style=\'background-image:' + chartBg().replace(/'/g, '%27') + '\'></i><i class="jtg-vg"></i>' + body(label); ov.classList.add('on'); M.start(); } else if (label) M.set(0, label); };
  const api = {
    start(label) { open(label); },
    set(pct, label) {
      if (pct >= 100) { api.done(label); return; }
      if (!ov || !ov.classList.contains('on')) open(label); M.set(pct, label);
    },
    done(label) { if (!ov || !ov.classList.contains('on')) return; M.set(100, label); M.end(); hideT = setTimeout(() => ov.classList.remove('on'), 650); },
    fail() { if (!ov) return; M.stop(); ov.classList.remove('on'); },
    free(label) { open(label); M.stop(); const m2 = meterOn(ov, true); M = m2; m2.start(); },
    inline(host, label) {
      style(); if (!host) return { set() {}, done() {}, fail() {} };
      host.innerHTML = '<div class="jtg-in">' + body(label, 'Building - please wait, this screen fills by itself.') + '</div>';
      const m = meterOn(host, true); m.start();
      return { set: (p, l) => m.set(p, l), done: () => { m.end(); }, fail: () => { m.stop(); } };
    },
  };
  window.jcTree = api;
})();
