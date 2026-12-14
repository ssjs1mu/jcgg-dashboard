/* buzzer-tabs.js — merge step 3 (2026-12-14) [Claude]
   The Stock Analyst call pages now open as tabs on the Buzzer:
   🔔 Live Calls (the Buzzer itself) · 🎯 Today's Calls · 📒 Our Recommendations · 📊 Radar P&L.
   The three call tabs show the Stock Analyst's own pages in a frame (?embed=1 hides its header),
   so the calls, their settlement and the record stay exactly where they are built today.
   Nothing here writes anything. buzzer.html with no hash still opens on Live Calls, so the
   NextCalls post link and every old link keep working. Deep links: buzzer.html#calls, #recs, #rpnl. */
(function () {
  'use strict';
  var SA = '../jc-stock-analyst/';
  var TABS = [
    { k: 'live', l: '🔔 Live Calls', t: 'Buzzer: genuine calls, alerts and Next-Day Calls' },
    { k: 'calls', l: "🎯 Today's Calls", id: 'pCalls', t: "Today's day-trading and investment calls (from the Stock Analyst)" },
    { k: 'recs', l: '📒 Our Recommendations', id: 'pRecs', t: 'Date-wise record of every settled call with % return (from the Stock Analyst)' },
    { k: 'rpnl', l: '📊 Radar P&L', id: 'pRpnl', t: 'Early-Mover Radar profit and loss by trigger (from the Stock Analyst)' }
  ];
  var wrap = document.querySelector('.wrap'); if (!wrap || document.getElementById('bzTabs')) return;
  var css = document.createElement('style');
  css.textContent =
    '#bzTabs{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 8px}' +
    '#bzTabs button{font:700 12px Inter,Arial,sans-serif;padding:5px 12px;border-radius:999px;border:1px solid #c9cfdc;background:#fff;color:#14213d;cursor:pointer}' +
    '#bzTabs button.on{background:#14306e;border-color:#14306e;color:#fff}' +
    '#bzTabs a{margin-left:auto;font:600 11px Inter,Arial,sans-serif;color:#52607f;text-decoration:none}#bzTabs a:hover{text-decoration:underline}' +
    '#bzFrame{display:none;width:100%;height:calc(100vh - 120px);min-height:560px;border:1px solid #dde3f0;border-radius:12px;background:#fff}' +
    '.wrap.bzx>*:not(#bzTabs):not(#bzFrame){display:none!important}.wrap.bzx #bzFrame{display:block}';
  document.head.appendChild(css);

  var bar = document.createElement('div'); bar.id = 'bzTabs';
  bar.innerHTML = TABS.map(function (t) { return '<button type="button" data-k="' + t.k + '" title="' + t.t + '">' + t.l + '</button>'; }).join('') +
    '<a id="bzFull" href="' + SA + '" target="_blank" rel="noopener" title="Open the full Stock Analyst page in a new tab" style="display:none">Open In Stock Analyst ↗</a>';
  wrap.insertBefore(bar, wrap.firstChild);
  var fr = document.createElement('iframe'); fr.id = 'bzFrame'; fr.title = 'Stock Analyst calls';
  wrap.insertBefore(fr, bar.nextSibling);

  var cur = null, want = null, hooked = false;
  function tabOf(k) { for (var i = 0; i < TABS.length; i++) if (TABS[i].k === k) return TABS[i]; return TABS[0]; }
  function mark(k) {
    [].forEach.call(bar.querySelectorAll('button'), function (b) { b.classList.toggle('on', b.getAttribute('data-k') === k); });
    var full = document.getElementById('bzFull'), t = tabOf(k);
    full.style.display = t.id ? '' : 'none'; if (t.id) full.href = SA + '#' + t.k;
  }
  /* inside the frame: open the wanted panel once the Analyst scripts are ready; follow its own links (e.g. "Our Recommendations ▸") */
  function drive() {
    var n = 0, iv = setInterval(function () {
      var w; try { w = fr.contentWindow; } catch (e) { clearInterval(iv); return; }
      if (w && typeof w.showTab === 'function' && w.document.getElementById(want)) {
        clearInterval(iv);
        if (!hooked) {
          hooked = true; var orig = w.showTab;
          w.showTab = function (id) { orig.apply(this, arguments); for (var i = 1; i < TABS.length; i++) if (TABS[i].id === id) { cur = TABS[i].k; mark(cur); setHash(cur); } };
        }
        if (w.__curTab !== want) w.showTab(want);
      } else if (++n > 80) clearInterval(iv);
    }, 250);
  }
  function setHash(k) { try { history.replaceState(null, '', location.pathname + location.search + (k === 'live' ? '' : '#' + k)); } catch (e) {} }
  function show(k) {
    var t = tabOf(k); cur = t.k; mark(cur); setHash(cur);
    if (!t.id) { wrap.classList.remove('bzx'); return; }
    wrap.classList.add('bzx'); want = t.id;
    if (!fr.getAttribute('src')) { fr.addEventListener('load', drive); fr.src = SA + '?embed=1#' + t.k; } else drive();
  }
  bar.addEventListener('click', function (e) { var b = e.target.closest('button[data-k]'); if (b) show(b.getAttribute('data-k')); });
  var h = (location.hash || '').slice(1); show(tabOf(h).k);
  window.addEventListener('hashchange', function () { var k = (location.hash || '').slice(1) || 'live'; if (k !== cur) show(k); });
})();
