/* Joshi's Corner - data-backend quota meter: counts this browser's calls to the Apps Script backend (all frames share localStorage jc_q) and notices
   Google's "invoked too many times" answer; the header shows % used and the next refresh (the daily quota renews at midnight Pacific time). */
(function(){ if(window.__jcq) return; window.__jcq=1; var K='jc_q', F=window.fetch; if(!F) return;
  function day(){ try{ return new Date().toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'}); }catch(e){ return new Date().toISOString().slice(0,10); } }
  function ld(){ try{ var o=JSON.parse(localStorage.getItem(K)||'{}'); if(o.day!==day()) o={day:day(),n:0,out:0}; return o; }catch(e){ return {day:day(),n:0,out:0}; } }
  function sv(o){ try{ localStorage.setItem(K,JSON.stringify(o)); }catch(e){} }
  var BAD=/service invoked too many times|too many times for one day|urlfetch[^"]{0,40}quota|quota[^"]{0,40}urlfetch/i;
  window.fetch=function(u){ var url=typeof u==='string'?u:(u&&u.url)||''; if(url.indexOf('script.google.com/macros')<0) return F.apply(this,arguments);
    var o=ld(); o.n++; sv(o);
    return F.apply(this,arguments).then(function(r){ try{ var cl=+r.headers.get('content-length')||0;
      if(cl>50000){ var q=ld(); if(q.out&&r.ok){ q.out=0; sv(q); } }
      else r.clone().text().then(function(t){ var q=ld(); if(BAD.test(t.slice(0,800))){ q.out=Date.now(); sv(q); } else if(q.out&&r.ok){ q.out=0; sv(q); } }).catch(function(){}); }catch(e){} return r; }); };
})();
/* Joshi's Corner - inside the one-header frame (see "ONE header for the whole visit" below): the page's own header is hidden and links to
   other app pages switch the frame instead of reloading the header */
(function(){
  var P=null; try{ if(window.top!==window&&window.parent.JCNAV) P=window.parent; }catch(e){} if(!P) return; window.JCFRAME=1;
  var st=document.createElement('style'); st.textContent='body>.top,body>header,body>#wlHdr{display:none!important}body{padding-top:0!important}'; (document.head||document.documentElement).appendChild(st);
  document.addEventListener('click',function(e){ if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey) return; var a=e.target.closest&&e.target.closest('a[href]'); if(!a||(a.target&&a.target!=='_self')||a.hasAttribute('download')) return;
    var h=a.getAttribute('href'); if(/^#/.test(h)) return; try{ if(P.JCNAV(a.href)) e.preventDefault(); }catch(x){} },true);
})();
/* Joshi's Corner - ONE header for every page, the same as the Watchlist's:
   indices top left · title + animated market mood in the centre · Market Barometer top right · page tabs in one line of 3D fluorescent tiles.
   The barometer reading comes from the Watchlist (it alone reads ~500 live prices; saved to jc_baro); when that is older than 15 min a lighter
   reading from India VIX + Nifty / Bank Nifty / Sensex moves is shown instead. The page's own status lines are kept, under the indices. */
(function(){
  if(window.top!==window||window.JCHDR) return; window.JCHDR=1;
  if(document.getElementById('wlNav')) return;   /* the Watchlist builds this header itself */
  var old=document.querySelector('body > .top, body > header, .top, header'); if(!old||!old.querySelector('h1')) return;
  var PG=[['./','MACRO DASHBOARD'],['indices.html','INDEX MOVERS'],['moneyflow.html','🌊 MONEY FLOW'],['buzzer.html','🔔 BUZZER'],['calculator.html','PIVOT CALCULATOR'],['review.html','PORTFOLIO AUDIT'],['clientdesk.html','📞 CLIENT CALL'],['portfolio.html','PORTFOLIO'],['reports.html','REPORTS'],['compliance.html','AP COMPLIANCE'],['schedules.html','SCHEDULES'],['qr.html','QR CODES']];
  /* 2026-12-14 merge step 1: the ☰ menu shows 6 entries; pages that belong together sit in a group (hover / tap opens its pages) and a small
     tab strip beside the menu switches between the pages of the group on screen. Every page keeps its own file and address (links in Telegram,
     mails, the Android app keep working); Portfolio data and the schedules are not touched. */
  var GR=[['MARKETS',['./','indices.html','moneyflow.html']],['buzzer.html'],['calculator.html'],['PORTFOLIO',['clientdesk.html','portfolio.html','review.html']],['reports.html'],['DESK',['compliance.html','schedules.html','qr.html']]];
  var NC=[['#2F5D8C','#1F3F63','#12263d'],['#1F7A7A','#145656','#0a3333'],['#3E5C76','#2B4257','#1a2836'],['#7A2E3A','#5A1F29','#341118'],['#4B5563','#343B46','#1f242b'],['#2E6B4F','#1F4D38','#112b1f']];
  var pgOf=function(k){ return PG.find(function(g){ return g[0]===k; }); }, nv=function(i){ var c=NC[i%NC.length]; return '--n1:'+c[0]+';--n2:'+c[1]+';--n3:'+c[2]; };
  var lnk=function(k,i){ return '<a href="'+k+'" style="'+nv(i)+'"'+(k===here?' class="on"':'')+'>'+pgOf(k)[1]+'</a>'; };
  var grpOf=function(k){ return GR.find(function(g){ return g[1]&&g[1].indexOf(k)>=0; }); };
  var navHTML=GR.map(function(g,i){ if(!g[1]) return lnk(g[0],i); return '<div class="jcG'+(g[1].indexOf(here)>=0?' on':'')+'" style="'+nv(i)+'"><span class="gh" tabindex="0">'+g[0]+' ▸</span><div class="gs">'+g[1].map(function(k){ return lnk(k,i); }).join('')+'</div></div>'; }).join('');
  var subHTML=function(k){ var g=grpOf(k); if(!g) return ''; return g[1].map(function(x){ return '<a href="'+x+'"'+(x===k?' class="on"':'')+'>'+pgOf(x)[1]+'</a>'; }).join(''); };
  var here=(location.pathname.split('/').pop()||'index.html'); if(here==='index.html') here='./';
  if(!PG.some(function(g){ return g[0]===here; })) return;   /* Watchlist / Tomorrow's Calls: hidden from the menu (trial of Buzzer) but still open by direct link */   /* only the 8 main pages; trading screens and TV keep their own */
  var MO=[['💎','Extreme fear','Fear is on sale - quality gets cheap, buy in small steps 🙏'],['🌥','Fearful','Clouds pass - protect capital, pick your spots calmly'],['⚖️','Balanced','Calm market - let the stocks tell their own story'],['🌤','Cheerful','Markets are smiling - ride the trend, trail your stops 🌿'],['☀️','Euphoric','Sunshine everywhere - book some profits, stay humble ✨']];
  var css=document.createElement('style'); css.dataset.ssj='1';
  css.textContent=
   '#jcH{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:auto auto;column-gap:14px;align-items:center;gap:4px 14px;margin:6px 6px 8px;padding:6px 10px 6px 14px;border-radius:14px;background:radial-gradient(120% 140% at 50% -20%,#7a7410 0%,#4d4a06 45%,#2e2c04 100%);border:1px solid rgba(232,201,106,.55);color:#F3EFD6;box-shadow:0 6px 18px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,241,168,.25);font-family:Inter,system-ui,sans-serif;position:relative;z-index:8500}'+
   '#jcH .hl{grid-column:1;grid-row:1;background:rgba(0,0,0,.22);border:1px solid rgba(255,241,168,.18);border-radius:10px;padding:5px 9px;justify-self:start;display:flex;flex-direction:column;gap:3px;min-width:0;align-self:center}#jcH .hl .st,#jcH .hl .upd,#jcH .hl .jcx{font:600 10.5px Inter,sans-serif!important;color:#EDE8C8!important;background:none!important;margin:0!important;padding:0!important;border:0!important}'+
   '#jcH .hbr{grid-column:2;grid-row:1;display:flex;flex-direction:column;align-items:center;gap:3px}'+
   '#jcH h1{font:400 40px/1 "Brush Script MT","Segoe Script",cursive!important;letter-spacing:0!important;color:#e0c27a!important;text-shadow:0 2px 8px rgba(0,0,0,.35)!important;margin:0!important;padding:0!important;white-space:nowrap;text-align:center;background:none!important;-webkit-text-fill-color:#e0c27a!important}'+
   '#jcH .hr{grid-column:3;grid-row:1/3;justify-self:end;display:flex;flex-direction:column;align-items:flex-end;gap:4px;min-width:0}'+
   '#jcH #jcMood{position:relative;overflow:hidden;font:700 11.5px Inter,Arial,sans-serif;white-space:nowrap;border-radius:999px;padding:2px 12px;color:#FFF6B8;background:linear-gradient(90deg,rgba(0,0,0,.35),rgba(0,0,0,.18),rgba(0,0,0,.35));border:1px solid var(--mc,#ffe066);animation:jcGlow 2.6s ease-in-out infinite}'+
   '#jcMood::after{content:"";position:absolute;top:0;bottom:0;left:-40%;width:35%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.45),transparent);transform:skewX(-18deg);animation:jcSweep 3.8s ease-in-out infinite;pointer-events:none}'+
   '#jcMood.mdIn{animation:jcIn .7s ease-out,jcGlow 2.6s ease-in-out .7s infinite}'+
   '#jcMood[data-z="0"]{--mc:#ff3b3b}#jcMood[data-z="1"]{--mc:#ff9b2f}#jcMood[data-z="2"]{--mc:#ffe066}#jcMood[data-z="3"]{--mc:#7dff5a}#jcMood[data-z="4"]{--mc:#39ff14}'+
   '@keyframes jcGlow{0%,100%{box-shadow:0 0 0 0 transparent}50%{box-shadow:0 0 10px 1px var(--mc,#ffe066)}}@keyframes jcSweep{0%{left:-40%}55%,100%{left:120%}}@keyframes jcIn{0%{opacity:0;transform:translateY(6px) scale(.96)}100%{opacity:1;transform:none}}'+
   /* barometer - same look as the Watchlist */
   '#jcH .bmw{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end;min-width:0}#jcH .bmz{font:800 11px Inter,Arial,sans-serif;color:#EDE8C8;display:flex;gap:6px;align-items:center}#jcH .bmz .mu{color:#EDE8C8;font-weight:600}'+
   '#jcH .bmf{display:flex;align-items:center;gap:7px;padding:3px 10px;border-radius:11px;border:1px solid rgba(255,241,168,.45);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 0 10px var(--gl);cursor:help}'+
   '#jcH .bmi{font-size:20px}#jcH .bms{display:flex;flex-direction:column;line-height:1}#jcH .bms small{font:800 8.5px Inter,Arial,sans-serif;letter-spacing:.1em;color:#fff}#jcH .bms b{font:900 22px ui-monospace,Consolas,monospace;color:var(--nc);text-shadow:0 0 8px var(--nc)}'+
   '#jcH .bml{display:flex;flex-direction:column;line-height:1.1}#jcH .bml em{font:900 11px Inter,Arial,sans-serif;font-style:normal;letter-spacing:.06em;color:var(--nc);text-shadow:0 1px 3px rgba(0,0,0,.6)}#jcH .bml small{font:700 9.5px Inter,Arial,sans-serif;color:#F3EFD6}'+
   '#jcH .bmf.z0{--nc:#ff4fa3;--gl:rgba(255,60,150,.45);background:linear-gradient(135deg,#5a0f2e,#a3125a 60%,#6a1040)}#jcH .bmf.z1{--nc:#ffa03c;--gl:rgba(255,150,40,.45);background:linear-gradient(135deg,#5a2a0f,#a8501a 60%,#703010)}#jcH .bmf.z2{--nc:#fff04d;--gl:rgba(255,235,60,.4);background:linear-gradient(135deg,#3a3a12,#6b6a1c 60%,#4a4a14)}#jcH .bmf.z3{--nc:#3dffb4;--gl:rgba(40,255,180,.45);background:linear-gradient(135deg,#0e4a3a,#12805f 60%,#0b5a45)}#jcH .bmf.z4{--nc:#1dffe6;--gl:rgba(30,255,230,.5);background:linear-gradient(135deg,#0b3f4a,#0f7f86 60%,#0a5560)}'+
   '#jcH .bmt{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}#jcH .bmc{display:flex;flex-direction:column;align-items:center;line-height:1.05;padding:2px 6px;border-radius:7px;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.15)}#jcH .bmc i{font:700 8px Inter,sans-serif;font-style:normal;color:#EDE8C8}#jcH .bmc b{font:800 11px ui-monospace,Consolas,monospace}#jcH .bmc.g b{color:#9BE58A}#jcH .bmc.r b{color:#FF9C8E}'+
   '#jcH .jcsys{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;gap:5px!important;margin:0!important;padding:0!important}#jcH .jcsys>*{font-size:9.5px!important;padding:1px 6px!important;margin:0!important;line-height:1.4!important;min-width:0!important;white-space:nowrap}#jcH #global-trend-badge{align-self:flex-start;font-size:10px!important;padding:1px 8px!important;margin:0!important}#jcH #global-trend-badge *{font-size:10px!important}'+'#jcH .jcsrc{font:600 9px Inter,sans-serif;color:#D9D3A6}'+
   /* neon tabs, one line */
   '#jcBack{flex:0 0 auto;border:1px solid rgba(255,241,168,.55);border-radius:8px;padding:3px 10px;background:linear-gradient(180deg,#3a3a1c,#26260f);color:#FFF1C4;font:800 11px Inter,Arial,sans-serif;cursor:pointer;white-space:nowrap}#jcBack:hover{filter:brightness(1.25)}'+
   '#jcR2{grid-column:1/3;grid-row:2;display:flex;align-items:center;gap:10px;min-width:0}#jcMenu{flex:0 0 auto;position:relative;z-index:30}#jcMenu>button{display:flex;align-items:center;gap:6px;border:1px solid rgba(255,241,168,.55);border-radius:8px;padding:3px 12px;background:linear-gradient(180deg,#F3DC9A,#C9A24A);color:#2B2200;font:900 11.5px Inter,sans-serif;letter-spacing:.3px;cursor:pointer;box-shadow:0 3px 0 #7A5C12,0 3px 8px rgba(0,0,0,.35)}'+'#jcNav{display:none;position:absolute;left:0;top:calc(100% + 6px);flex-direction:column;gap:6px;padding:8px;border-radius:10px;background:#2E2C14;border:1px solid rgba(255,241,168,.4);box-shadow:0 12px 30px rgba(0,0,0,.45);min-width:220px}#jcMenu.open #jcNav{display:flex}@media (hover:hover) and (pointer:fine){#jcMenu:not(.shut):hover #jcNav{display:flex}}#jcMenu.shut:not(.open) #jcNav{display:none!important}#jcNav a{text-align:left}'+
   '#jcNav a{flex:0 0 auto;border-radius:5px;padding:4px 11px;font:700 10.5px/1.2 "Segoe UI",Inter,sans-serif;letter-spacing:.4px;color:#FFFFFF!important;text-decoration:none!important;white-space:nowrap;border:1px solid rgba(255,255,255,.14);background:linear-gradient(180deg,var(--n1),var(--n2));box-shadow:0 3px 0 var(--n3),0 3px 6px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.22);text-shadow:0 1px 1px rgba(0,0,0,.35);transition:transform .12s,box-shadow .12s,filter .12s}'+
   '#jcNav a:hover{transform:translateY(-1px);filter:brightness(1.15);box-shadow:0 4px 0 var(--n3),0 5px 9px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.25)}#jcNav a:active{transform:translateY(3px);box-shadow:0 0 0 var(--n3),0 1px 3px rgba(0,0,0,.4)}'+
   '#jcNav a.on{background:linear-gradient(180deg,#F3DC9A,#C9A24A);color:#2B2200!important;text-shadow:none;border-color:#FFF1C4;box-shadow:0 3px 0 #7A5C12,0 3px 8px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.6);transform:translateY(1px);pointer-events:none}'+
   '#jcNav a:nth-child(1){--n1:#2F5D8C;--n2:#1F3F63;--n3:#12263d}#jcNav a:nth-child(2){--n1:#1F7A7A;--n2:#145656;--n3:#0a3333}#jcNav a:nth-child(3){--n1:#3E5C76;--n2:#2B4257;--n3:#1a2836}#jcNav a:nth-child(4){--n1:#7A2E3A;--n2:#5A1F29;--n3:#341118}#jcNav a:nth-child(5){--n1:#4B5563;--n2:#343B46;--n3:#1f242b}#jcNav a:nth-child(6){--n1:#2E6B4F;--n2:#1F4D38;--n3:#112b1f}#jcNav a:nth-child(7){--n1:#5B3F72;--n2:#412C53;--n3:#251831}#jcNav a:nth-child(8){--n1:#8A5A2B;--n2:#66411D;--n3:#3b250f}#jcNav a:nth-child(9){--n1:#5A6B2E;--n2:#41501F;--n3:#252e10}#jcNav a:nth-child(10){--n1:#C0345F;--n2:#8e2346;--n3:#5a1530}'+
   '#jcNav .jcG{position:relative;display:flex;flex-direction:column}#jcNav .gh{display:block;border-radius:5px;padding:4px 11px;font:700 10.5px/1.2 "Segoe UI",Inter,sans-serif;letter-spacing:.4px;color:#fff;white-space:nowrap;cursor:pointer;border:1px solid rgba(255,255,255,.14);background:linear-gradient(180deg,var(--n1),var(--n2));box-shadow:0 3px 0 var(--n3),0 3px 6px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.22);text-shadow:0 1px 1px rgba(0,0,0,.35)}'+
   '#jcNav .jcG.on>.gh{outline:2px solid #F3DC9A;outline-offset:1px}#jcNav .gs{display:none;position:absolute;left:calc(100% + 8px);top:-8px;flex-direction:column;gap:6px;padding:8px;border-radius:10px;background:#2E2C14;border:1px solid rgba(255,241,168,.4);box-shadow:0 12px 30px rgba(0,0,0,.45);min-width:180px}'+
   '#jcNav .jcG.op>.gs{display:flex}@media (hover:hover) and (pointer:fine){#jcNav .jcG:hover>.gs{display:flex}}@media(max-width:700px){#jcNav .gs{position:static;margin:6px 0 0 12px;padding:4px;box-shadow:none}}'+
   '@media(max-width:700px){#jcH #jcR2{flex-wrap:wrap;grid-column:1/-1}}'+
   '#jcAdv img{width:22px;height:22px;border-radius:50%;border:0;object-fit:cover;margin-left:-8px;display:block}'+
   '#jcAdv{flex:0 0 auto;display:flex;align-items:center;gap:5px;border:1px solid #FFF1C4;border-radius:999px;padding:3px 12px;cursor:pointer;font:900 11px Inter,Arial,sans-serif;letter-spacing:.3px;color:#032b18;white-space:nowrap;background:linear-gradient(135deg,#39ff9b,#00e5ff 55%,#b6ff3b);box-shadow:0 3px 0 #0a6b5a,0 0 12px rgba(57,255,155,.55);animation:jcAdvG 2.4s ease-in-out infinite}#jcAdv:hover{filter:brightness(1.12)}#jcAdv:active{transform:translateY(2px);box-shadow:0 1px 0 #0a6b5a}@keyframes jcAdvG{0%,100%{box-shadow:0 3px 0 #0a6b5a,0 0 6px rgba(57,255,155,.35)}50%{box-shadow:0 3px 0 #0a6b5a,0 0 16px rgba(0,229,255,.8)}}@media(max-width:700px){#jcAdv span{display:none}}@media(prefers-reduced-motion:reduce){#jcAdv{animation:none}}'+
   '#jcSub{flex:0 0 auto;display:flex;gap:4px}#jcSub:empty{display:none}#jcSub a{border-radius:7px;padding:3px 10px;font:800 10.5px Inter,sans-serif;letter-spacing:.3px;white-space:nowrap;text-decoration:none!important;color:#F3EFD6!important;background:rgba(0,0,0,.28);border:1px solid rgba(255,241,168,.35)}#jcSub a.on{background:linear-gradient(180deg,#F3DC9A,#C9A24A);color:#2B2200!important;border-color:#FFF1C4;pointer-events:none}'+
   '@media(max-width:700px){#jcSub a{padding:3px 7px;font-size:9.5px}}'+
   '@media(max-width:920px){#jcTV{--tvw:200px!important}#jcH #jcMood{display:none}#jcH #tk,#jcH #jcTk{grid-template-columns:repeat(2,auto)!important}#jcH .hl{overflow:hidden}#jcH .hbr{grid-row:1}}'+'@media(max-width:1100px){#jcH{gap:4px 8px}#jcH h1{font-size:32px!important}#jcH #jcMood{font-size:10.5px;padding:2px 9px;white-space:normal;text-align:center;max-width:260px}#jcH .hl{padding:4px 7px}}'+
   '@media(max-width:700px){#jcH{grid-template-columns:1fr}#jcH .hbr,#jcH .hl,#jcH .hr,#jcR2{grid-column:1/2;grid-row:auto}#jcH .hr{align-items:flex-start}#jcH h1{font-size:34px!important}#jcH #jcMood{white-space:normal;text-align:center}}'+
   '@media(prefers-reduced-motion:reduce){#jcMood,#jcMood::after,#jcMood.mdIn{animation:none!important}}';
  document.head.appendChild(css);
  var H=document.createElement('div'); H.id='jcH'; H.className='jch';
  H.innerHTML='<div class="hl"></div><div class="hbr"><h1>Joshi\'s Corner</h1><span id="jcMood">🌤 reading the market mood…</span></div><div class="hr"><div id="jcTVs"></div><div class="bmw" id="jcBm" style="display:none"></div></div>'+
    '<div id="jcR2"><button type="button" id="jcBack" title="Back to the previous screen">◀ Back</button><div id="jcMenu"><button type="button" title="All pages">☰ '+((PG.find(function(g){ return g[0]===here; })||['',''])[1])+' ▾</button><nav id="jcNav">'+navHTML+'</nav></div><div id="jcSub">'+subHTML(here)+'</div><div id="jcBelt"></div></div>';
  var hl=H.querySelector('.hl'), hr=H.querySelector('.hr');
  /* 🧭 Instant Advisor badge (22 Dec 2026, Joshi): type a scrip -> volume footprint, Call / Put build-up, support / resistance, up / down bias and a
     stay / hold-tight / exit view, plus a pending-order check. advisor.js loads on the first tap; nothing is fetched until a scrip is scanned. */
  (function(){ var b=document.createElement('button'); b.type='button'; b.id='jcAdv'; b.title='Instant Advisor - type a scrip: volume footprint, Call / Put build-up, support / resistance, expected move and a stay / modify / exit view'; b.innerHTML='<img src="icons/advisor-toon.svg?v=1" alt="" onerror="this.replaceWith(\'🧭\')"> <span>Instant Advisor</span>';
    H.querySelector('#jcR2').insertBefore(b,H.querySelector('#jcBelt'));
    b.onclick=function(){ if(window.JCADV){ JCADV.open(); return; } b.disabled=true; var s=document.createElement('script'); s.src='advisor.js?v=29'; s.onload=function(){ b.disabled=false; JCADV.open(); }; s.onerror=function(){ b.disabled=false; b.innerHTML='🧭 <span>Advisor: no connection - tap again</span>'; }; document.head.appendChild(s); }; })();
  (function(){ var Q=document.createElement('div'); Q.id='jcQ'; Q.style.cssText='font:800 10.5px Inter,Arial,sans-serif;border-radius:999px;padding:2px 10px;white-space:nowrap;cursor:help;border:1px solid rgba(255,255,255,.25)'; hr.insertBefore(Q,hr.firstChild);
    function paintQ(){ var o={}; try{ o=JSON.parse(localStorage.getItem('jc_q')||'{}'); }catch(e){}
      var pd=new Date().toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'}); if(o.day!==pd) o={day:pd,n:0,out:0};
      var lim=+localStorage.getItem('jc_quota_lim')||20000, pct=o.out?100:Math.min(100,Math.round((o.n||0)/lim*100));
      var la=new Date(new Date().toLocaleString('en-US',{timeZone:'America/Los_Angeles'})), left=86400000-((la.getHours()*60+la.getMinutes())*60+la.getSeconds())*1000, at=new Date(Date.now()+left),
          hh=at.toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false}), m=Math.round(left/60000), inn=Math.floor(m/60)+'h '+('0'+m%60).slice(-2)+'m';
      var c=pct>=100?['#7a1020','#ffd3da']:pct>=70?['#7a5200','#ffe9b0']:['#0d5a3c','#c9ffe6'];
      Q.style.background=c[0]; Q.style.color=c[1];
      Q.innerHTML='⛽ Data quota '+pct+'%'+(o.out?' · exhausted':'')+' · refresh '+hh+' IST <small style="opacity:.8">(in '+inn+')</small>';
      Q.title='Apps Script data backend (live quotes, news, Yahoo history through the proxy) - daily limit.\n'+(o.out?'Google said the day\'s limit is used up; pages now run on the published feeds.\n':'')+'Used so far: '+(o.n||0)+' calls counted from this browser of about '+lim.toLocaleString('en-IN')+' (other devices and robots are not counted; the bar jumps to 100% when Google refuses).\nRenews at midnight Pacific time = '+hh+' IST. Change the limit: localStorage jc_quota_lim.'; }
    paintQ(); setInterval(paintQ,20000); addEventListener('storage',function(e){ if(e.key==='jc_q') paintQ(); }); })();
  var tk=old.querySelector('#tk'); if(tk){ hl.appendChild(tk); } else { tk=document.createElement('div'); tk.id='tk'; hl.appendChild(tk); }
  /* keep the page's own live bits (status line, update notes, Macro dashboard's trend / live / clock / timer) - their ids stay the same */
  ['#st','#upd','#global-trend-badge'].forEach(function(q){ var e=old.querySelector(q); if(e){ e.classList.add('jcx'); hl.appendChild(e); } });
  var sys=old.querySelector('.system-status'); if(sys){ sys.classList.add('jcsys'); hl.appendChild(sys); }
  old.parentNode.insertBefore(H,old); old.style.display='none';
  /* pages menu: hover or tap opens it; a tap outside closes it */
  /* 2026-12-13 fix: on phones / the Android app the menu used to open on :hover too - a touch screen keeps :hover on the last tapped element,
     and pages now open in a frame UNDER this header (no reload), so after picking a page the dropdown stayed stuck over it and taps inside
     the frame never reached this page's 'tap outside' check. Now: hover opens it only with a real mouse; picking a page, tapping anywhere
     else (also inside the page frame), Esc or the Android Back button closes it; after a pick it stays shut until the mouse leaves. */
  var mn=H.querySelector('#jcMenu'), mb=mn.querySelector('button');
  function mClose(){ mn.classList.remove('open'); mn.classList.add('shut'); mn.querySelectorAll('.jcG').forEach(function(x){ x.classList.remove('op'); }); try{ var a=document.activeElement; if(a&&mn.contains(a)) a.blur(); }catch(e){} }
  window.JCMENU={close:mClose,open:function(){ return mn.classList.contains('open'); }};
  window.JCBACK=function(){ if(mn.classList.contains('open')){ mClose(); return true; } return false; };   /* Android Back: closes the menu first */
  mb.onclick=function(e){ e.preventDefault(); e.stopPropagation(); var o=!mn.classList.contains('open'); mn.classList.toggle('open',o); mn.classList.toggle('shut',!o); };
  mn.addEventListener('mouseleave',function(){ if(!mn.classList.contains('open')) mn.classList.remove('shut'); });
  mn.querySelector('#jcNav').addEventListener('click',function(e){ var gh=e.target.closest&&e.target.closest('.gh'); if(gh){ e.preventDefault(); e.stopPropagation(); var g=gh.parentNode, o=!g.classList.contains('op'); mn.querySelectorAll('.jcG').forEach(function(x){ x.classList.remove('op'); }); g.classList.toggle('op',o); return; } mClose(); },true);
  document.addEventListener('pointerdown',function(e){ if(!mn.contains(e.target)) mClose(); },true);
  document.addEventListener('click',function(e){ if(!mn.contains(e.target)) mClose(); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') mClose(); });
  addEventListener('blur',function(){ setTimeout(function(){ var a=document.activeElement; if(a&&a.tagName==='IFRAME') mClose(); },0); });   /* a tap inside a page frame */
  addEventListener('pagehide',mClose); document.addEventListener('visibilitychange',function(){ if(document.hidden) mClose(); });
  /* live TV in the header, right side (jc-tv.js) - not inside the Android app, which has its own docked TV */
  if(!/JoshisCornerApp/.test(navigator.userAgent)){ var tv=H.querySelector('#jcTVs'), sc=document.createElement('script'); sc.src='jc-tv.js?v=3'; sc.onload=function(){ if(window.JCTV) JCTV.mount(tv); }; document.head.appendChild(sc); }
  /* mood + barometer */
  var mood=H.querySelector('#jcMood'), bm=H.querySelector('#jcBm');
  function setMood(z,fg,src){ window.JCMZ=z; try{ dispatchEvent(new Event('jcmood')); }catch(e){} var m=MO[z], t=m[0]+' Market mood: '+m[1]+(fg!=null?' ('+Math.round(fg)+')':'')+' · '+m[2];
    if(mood.textContent!==t){ mood.textContent=t; mood.dataset.z=z; mood.classList.remove('mdIn'); void mood.offsetWidth; mood.classList.add('mdIn'); }
    mood.title='From the Market barometer ('+src+')'; }
  function lite(q){ var c=[], v=q['^INDIAVIX']; if(v&&v[0]>0) c.push(['India VIX '+v[0].toFixed(1),Math.max(0,Math.min(100,(25-v[0])/15*100))]);
    [['^NSEI','Nifty'],['^NSEBANK','Bank Nifty'],['^BSESN','Sensex']].forEach(function(s){ var x=q[s[0]]; if(x&&x[0]>0&&x[1]>0){ var ch=(x[0]/x[1]-1)*100; c.push([s[1]+' '+ch.toFixed(2)+'%',Math.max(0,Math.min(100,50+ch*25))]); } });
    if(!c.length) return; var fg=c.reduce(function(a,b){return a+b[1];},0)/c.length, z=fg<25?0:fg<45?1:fg<55?2:fg<75?3:4, lab=['EXTREME FEAR','FEAR','NEUTRAL','GREED','EXTREME GREED'][z],
      wx=fg>=75?['🔥','Overheated · avoid chasing']:fg>=55?['⚠️','Getting risky · tighten stops']:fg>=45?['⚖️','Balanced · stock-specific']:fg>=25?['🛒','Opportunity building · stagger buys']:['💎','Opportunity · accumulate in stages'];
    bm.innerHTML='<div class="bmf z'+z+'" title="Quick reading from: '+c.map(function(x){return x[0];}).join(' · ')+'&#10;Buzzer page keeps the full reading (breadth of ~500 stocks) - open it once"><span class="bmi">'+wx[0]+'</span><span class="bms"><small>FEAR &amp; GREED</small><b>'+fg.toFixed(0)+'</b></span><span class="bml"><em>'+lab+'</em><small>'+wx[1]+'</small></span></div><span class="jcsrc">index-based</span>';
    setMood(z,fg,'quick reading from India VIX and the index moves'); }
  function paint(){ var b=null; try{ b=JSON.parse(localStorage.getItem('jc_baro')||'null'); }catch(e){}
    if(b&&b.html&&Date.now()-b.t<15*60000){ bm.innerHTML=b.html; if(b.z!=null) setMood(b.z,b.fg,'Buzzer · Fear & Greed of ~500 stocks'); return true; } 
    if(window.JCQ) lite(window.JCQ); return false; }
  paint(); (window.__rawSI||setInterval)(paint,20000); addEventListener('storage',function(e){ if(e.key==='jc_baro') paint(); }); addEventListener('jcq',paint);
  /* ---------- ONE header for the whole visit (Dec 2026): after the first page, every page opens in a frame BELOW this header, so the header -
     TV, mood belt, indices - never reloads and the TV keeps playing. Buzzer keeps running in its own frame on weekdays 09:00-15:35 IST
     whichever page is on screen, so no call is missed. Back / Forward and the address bar follow the page on screen. ---------- */
  (function(){
    var KEYS=PG.map(function(g){ return g[0]; }).concat([]), home=here, cur=here, FR={};
    var key=function(u){ try{ var x=new URL(u,location.href); if(x.origin!==location.origin) return null; var p=x.pathname.split('/').pop(); p=(!p||p==='index.html')?'./':p; return KEYS.indexOf(p)>=0?p:null; }catch(e){ return null; } };
    if(H.parentNode!==document.body) document.body.insertBefore(H,document.body.firstChild);
    var cs=document.createElement('style'); cs.textContent='body.jcSh>*:not(#jcH):not(.jcFr):not(#jcRef):not(script):not(style):not(link){display:none!important}body.jcSh{overflow:hidden!important}'+
      '.jcFr{position:fixed;left:0;width:100%;bottom:0;border:0;background:#fff;z-index:1}.jcFr.off{visibility:hidden;pointer-events:none;left:-300vw}';
    document.head.appendChild(cs);
    function place(){ var t=Math.max(0,H.getBoundingClientRect().bottom+4); Object.keys(FR).forEach(function(k){ FR[k].style.top=t+'px'; FR[k].style.height='calc(100vh - '+t+'px)'; }); }
    function frame(k,h){ var f=FR[k]; if(f) return f; f=document.createElement('iframe'); f.className='jcFr off'; var bq='&b='+(typeof BUILD!=='undefined'?BUILD:''); f.src=(k==='./'?'./?fr=1'+bq:k+'?fr=1'+bq)+(h||''); f.addEventListener('load',function(){ try{ f.contentDocument.addEventListener('pointerdown',mClose,true); f.contentDocument.addEventListener('touchstart',mClose,{capture:true,passive:true}); }catch(e){} });  /* build in the frame URL: a new release is never served from a cached copy */ f.title=k; document.body.appendChild(f); FR[k]=f; place(); return f; }
    function mark(k){ var g=PG.find(function(x){ return x[0]===k; }); H.querySelectorAll('#jcNav a').forEach(function(a){ a.classList.toggle('on',key(a.href)===k); }); H.querySelectorAll('#jcNav .jcG').forEach(function(g){ g.classList.toggle('on',!!g.querySelector('a.on')); }); var sb=H.querySelector('#jcSub'); if(sb) sb.innerHTML=subHTML(k); var b=mn.querySelector('button'); if(g) b.textContent='☰ '+g[1]+' ▾'; mClose(); }
    function show(k,push,h){ if(k&&h&&FR[k]) try{ FR[k].contentWindow.location.hash=h; }catch(e){}   /* clientdesk.html#CODE: the client picked in a link or pop-up reaches the page inside the frame */ if(!k||k===cur) return; scrollTo(0,0);
      Object.keys(FR).forEach(function(x){ if(x!==k&&x!=='buzzer.html'&&x!=='portfolio.html'&&x!==home){ FR[x].remove(); delete FR[x]; } });   /* only Buzzer + the page on screen stay loaded */
      if(k===home){ document.body.classList.remove('jcSh'); Object.keys(FR).forEach(function(x){ FR[x].classList.add('off'); }); document.title=window.JCT0||document.title; try{ dispatchEvent(new Event('resize')); }catch(e){} }
      else { if(!window.JCT0) window.JCT0=document.title; document.body.classList.add('jcSh'); var f=frame(k,h); Object.keys(FR).forEach(function(x){ FR[x].classList.toggle('off',x!==k); });
        try{ f.contentWindow.dispatchEvent(new Event('resize')); if(f.contentDocument&&f.contentDocument.title) document.title=f.contentDocument.title; }catch(e){} f.onload=function(){ try{ if(!f.classList.contains('off')) document.title=f.contentDocument.title; }catch(e){} }; }
      cur=k; mark(k); if(push!==false) try{ history.pushState({jc:k},'',k); }catch(e){} }
    window.JCNAV=function(u){ var k=key(u); if(!k) return false; show(k,true,new URL(u,location.href).hash); return true; };
    /* ◀ Back: the previous screen of this visit (pages shown below the header are in the history too); a page opened fresh (no history) goes to the Buzzer */
    (function(){ var bk=H.querySelector('#jcBack'); if(!bk) return; bk.onclick=function(){ mClose(); if(history.length>1) history.back(); else location.href='buzzer.html'; }; })();
    window.JCVIS=function(w){ try{ if(w===window) return cur===home; for(var x in FR) if(FR[x].contentWindow===w) return x===cur; }catch(e){} return true; };
    document.addEventListener('click',function(e){ if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey) return; var a=e.target.closest&&e.target.closest('a[href]'); if(!a||(a.target&&a.target!=='_self')||a.hasAttribute('download')) return;
      var k=key(a.href); if(!k||/#./.test(a.getAttribute('href'))) return; e.preventDefault(); show(k); },true);
    try{ history.replaceState({jc:home},'',location.href); }catch(e){}
    addEventListener('popstate',function(e){ mClose(); var k=(e.state&&e.state.jc)||key(location.href); if(k) show(k,false); });
    if(window.ResizeObserver) new ResizeObserver(place).observe(H); addEventListener('resize',place);
    function keep(){ var n=new Date(Date.now()+19800000), d=n.getUTCDay(), m=n.getUTCHours()*60+n.getUTCMinutes(); if(d>0&&d<6&&m>=540&&m<935){ if(home!=='buzzer.html'&&!FR['buzzer.html']) frame('buzzer.html'); if(home!=='portfolio.html'&&!FR['portfolio.html']) frame('portfolio.html'); } }
    setTimeout(keep,6000); (window.__rawSI||setInterval)(keep,60000);
  })();
})();
/* Joshi's Corner - live index strip on every page (header, top left): Nifty, Bank Nifty, Crude, USD/INR, Dollar Index.
   Every 20 s while the market is open (Mon-Fri 9:15-15:30 IST), every 2 min otherwise (crude / dollar keep moving); paused when the tab is hidden.
   Uses #tk if the page has it (Portfolio), else adds its own strip in the header's left cell, above any status line. */
(function(){
  if(window.top!==window||window.JCTICK) return; window.JCTICK=1;
  var BK='https://script.google.com/macros/s/AKfycbzMp82oHzLzKpaE0LrnUqEGGot7jqSw9e9VA1QhJNOPV35vOIYcfIChFL5PCDuD2Ahi5Q/exec';
  var TK=[['^NSEI','Nifty'],['^NSEBANK','Bank Nifty'],['^BSESN','Sensex'],['CL=F','Crude $'],['INR=X','USDINR'],['DX-Y.NYB','DXY']], el=null, last=0;   /* line 1: Nifty · Bank Nifty · Sensex · line 2: Crude · USDINR · DXY */
  var css=document.createElement('style'); css.dataset.ssj='1';   /* the Watchlist theme re-colours page styles - not this one */
  css.textContent='#jcTk,#tk{display:grid;grid-template-columns:repeat(3,auto);gap:1px 10px;justify-content:start;font:700 11px Inter,system-ui,sans-serif;color:#EDE8C8;line-height:1.35}'+
    'html body #jcTk:not(.lt),html body #tk:not(.lt),html body #jcTk:not(.lt) span,html body #tk:not(.lt) span{color:#F6F1D8!important;font-size:11.5px}'+
    'html body #jcTk.lt span,html body #tk.lt span{color:#2E2C14!important;font-size:11.5px}'+
    /* light header background: dark text */
    '#jcTk.lt,#tk.lt{color:#2E2C14!important}html #jcTk.lt i,html #tk.lt i{color:#6b6a4a!important}html #jcTk.lt b.u,html #tk.lt b.u{color:#0a7a2f!important}html #jcTk.lt b.d,html #tk.lt b.d{color:#c0201a!important}#jcTk.lt .lv,#tk.lt .lv{color:#0a7a2f!important}'+
    '.jcL{grid-column:1;grid-row:1;display:flex;flex-direction:column;gap:3px;align-self:center;min-width:0}#jcTk span,#tk span{white-space:nowrap}html #jcTk i,html #tk i{font-style:normal;color:#D9D3A6!important;font-weight:600;margin-right:3px}'+
    'html #jcTk b.u,html #tk b.u{color:#9BE58A!important}html #jcTk b.d,html #tk b.d{color:#FF9C8E!important}#jcTk .lv,#tk .lv{color:#9BE58A!important;font-size:9px;letter-spacing:.05em}'+
    '';
  function open(){ var n=new Date(Date.now()+19800000), d=n.getUTCDay(), m=n.getUTCHours()*60+n.getUTCMinutes(); return d>0&&d<6&&m>=555&&m<=930; }
  /* placement never moves the page's own header items: #tk if the page has a slot (Portfolio, Watchlist); else in the cell of the top-left status line (#st), stacked above it;
     a plain flex header (Index Movers) gets it as its first item; pages with their own header layout (trading screens) are left alone */
  function mount(){ document.head.appendChild(css); el=document.getElementById('tk');
    if(!el){ var top=document.querySelector('.top'); if(!top) return; var st=top.querySelector(':scope > #st');
      if(st){ var w=document.createElement('div'); w.className='jcL'; top.insertBefore(w,st); el=document.createElement('div'); el.id='jcTk'; w.appendChild(el); w.appendChild(st); }
      else if(getComputedStyle(top).display==='flex'&&top.querySelector(':scope > h1')){ el=document.createElement('div'); el.id='jcTk'; el.style.marginRight='10px'; top.insertBefore(el,top.firstChild); }
      else return; }
    /* colours follow what is actually behind the strip */
    try{ var n=el, bg=null; while(n&&n.nodeType===1){ var c=getComputedStyle(n), b=c.backgroundColor, im=c.backgroundImage; if(im&&im!=='none'){ var m=im.match(/rgba?\(([^)]+)\)/); if(m){ bg=m[1]; break; } } if(b&&!/rgba\(0, 0, 0, 0\)|transparent/.test(b)){ bg=b.replace(/rgba?\(|\)/g,''); break; } n=n.parentElement; }
      if(bg){ var p=bg.split(',').map(parseFloat), L=(0.299*p[0]+0.587*p[1]+0.114*p[2])/255; if(L>0.55) el.classList.add('lt'); } }catch(e){}
    pull(); }
  function f(v,dg){ return v.toLocaleString('en-IN',{minimumFractionDigits:dg,maximumFractionDigits:dg}); }
  /* previous close check (2 Dec 2026: the quote feed gave Nifty's close of two sessions ago, so Nifty showed -2.10% instead of -1.13%):
     for the indices the previous close is taken from the daily bars - the last completed session before the quote's own day */
  var PCF={}, PCT=0, idt=function(t){ return new Date(t*1000+19800000).toISOString().slice(0,10); };
  function pcLoad(){ if(Date.now()-PCT<20*60000) return; PCT=Date.now(); ['^NSEI','^NSEBANK','^BSESN'].forEach(function(y){
    var u='https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(y)+'?range=10d&interval=1d&includePrePost=false';
    fetch(BK+'?action=fetch&url='+encodeURIComponent(u)).then(function(r){ return r.json(); }).then(function(j){ var x=j.chart.result[0], t=x.timestamp||[], c=x.indicators.quote[0].close||[], B=[]; t.forEach(function(tt,i){ if(c[i]>0) B.push([idt(tt),c[i]]); }); PCF[y]=B; if(window.JCQ){ pcFix(window.JCQ); try{ dispatchEvent(new Event('jcq')); }catch(e){} } }).catch(function(){}); }); }
  function pcFix(q){ Object.keys(PCF).forEach(function(k){ var x=q[k], B=PCF[k]; if(!x||!(x[0]>0)||!B||!B.length) return; var qd=x[7]?idt(x[7]):null; if(!qd) return; var prev=null; B.forEach(function(b){ if(b[0]<qd) prev=b[1]; }); if(prev&&(!(x[1]>0)||Math.abs(x[1]/prev-1)>0.0015)) x[1]=prev; }); return q; }
  window.JCPCFIX=function(q){ return pcFix(q||{}); };
  function pull(){ if(!el||document.hidden) return; last=Date.now(); pcLoad();
    fetch(BK+'?action=liveq&symbols='+encodeURIComponent(TK.map(function(t){return t[0];}).concat(['^INDIAVIX']).join(','))).then(function(r){ return r.json(); }).then(function(j){ var q=pcFix((j&&j.q)||{}); window.JCQ=q; try{ dispatchEvent(new Event('jcq')); }catch(e){}
      el.innerHTML=TK.map(function(t){ var x=q[t[0]]; if(!x||!(x[0]>0)) return '<span><i>'+t[1]+'</i>–</span>'; var ch=x[1]>0?(x[0]/x[1]-1)*100:null;
        return '<span><i>'+t[1]+'</i>'+f(x[0],x[0]<200?2:0)+(ch!=null?' <b class="'+(ch>=0?'u':'d')+'">'+(ch>=0?'▲':'▼')+Math.abs(ch).toFixed(2)+'%</b>':'')+'</span>'; }).join('')+(open()?'<span class="lv" title="live - every 20 seconds">● LIVE</span>':''); }).catch(function(){}); }
  if(document.readyState==='loading') addEventListener('DOMContentLoaded',mount); else mount();
  (window.__rawSI||setInterval)(function(){ if(Date.now()-last>=(open()?20000:120000)) pull(); },5000);
  document.addEventListener('visibilitychange',function(){ if(!document.hidden&&Date.now()-last>15000) pull(); });
})();
/* Joshi's Corner - ⟳ app refresh button (Android app only, every page).
   The app shows the LIVE site, so a refresh is all it takes to get the latest version - no reinstall.
   Top-right corner; glows "Update" when a newer build has been published since this page opened (version.json, checked every 5 min).
   Click = clear this page's cached copies and reload it fresh. */
(function(){
  if(window.top!==window||window.JCAPPBAR) return; window.JCAPPBAR=1;
  var inApp=/JoshisCornerApp/.test(navigator.userAgent)||/[?&]app=1/.test(location.search); if(!inApp) return;
  var B0=null, b=document.createElement('button'); b.type='button'; b.id='jcRef'; b.title='Refresh - load the latest version of the app'; b.innerHTML='<span>⟳</span><i>Refresh</i>';
  var st=document.createElement('style'); st.textContent='#jcRef{all:unset;box-sizing:border-box;position:fixed;top:6px;right:6px;z-index:2147483000;display:flex;align-items:center;gap:5px;height:30px;padding:0 10px;border-radius:15px;background:#1a1408;border:1.5px solid #e0cd96;color:#e0cd96;font:800 12px Inter,Arial,sans-serif;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.45);-webkit-tap-highlight-color:transparent}#jcRef span{font-size:16px;line-height:1}#jcRef i{font-style:normal}#jcRef.spin span{animation:jcR .7s linear infinite}@keyframes jcR{to{transform:rotate(360deg)}}#jcRef.new{background:#f2c14e;color:#1a1030;border-color:#fff;animation:jcRn 1s ease-in-out infinite}@keyframes jcRn{50%{box-shadow:0 0 0 4px rgba(242,193,78,.45),0 0 18px #f2c14e}}@media(max-width:560px){#jcRef i{display:none}#jcRef{padding:0 8px}}';
  function mount(){ document.head.appendChild(st); document.body.appendChild(b); }
  if(document.body) mount(); else addEventListener('DOMContentLoaded',mount);
  function ver(){ return fetch('version.json?x='+Date.now(),{cache:'no-store'}).then(function(r){ return r.json(); }).then(function(j){ return j.build; }).catch(function(){ return null; }); }
  ver().then(function(v){ B0=v; });
  (window.__rawSI||setInterval)(function(){ if(document.hidden) return; ver().then(function(v){ if(v&&B0&&v!==B0){ b.classList.add('new'); b.querySelector('i').textContent='Update'; b.title='A newer version ('+v+') is out - tap to load it'; } }); },300000);
  b.addEventListener('click',function(){ b.classList.add('spin');
    var done=function(){ var u=new URL(location.href); u.searchParams.set('_r',Date.now()); if(!u.searchParams.has('app')) u.searchParams.set('app','1'); location.replace(u.toString()); };
    try{ (window.caches?caches.keys().then(function(k){ return Promise.all(k.map(function(x){ return caches.delete(x); })); }):Promise.resolve()).then(done,done); }catch(e){ done(); } });
})();
/* Joshi's Corner - 🐂 / 🐻 market-mood belt (header, between the ☰ menu and the TV, every page with the shared header).
   The belt is the Nifty map for today: MAJOR SUPPORT (S2) · SUPPORT (S1) · TRENDLINE (the day trend decider = pivot) · RESISTANCE (R1) · MAJOR RESISTANCE (R2),
   from yesterday's classic pivots and the daily closes; Nifty's live price sits on it.
   BEARISH mood: the bull stands at SUPPORT pawing the grass; the bear comes running in from the right to where Nifty trades. If support is
   BROKEN the bear hits the bull, the bull falls on the ground and the bear runs on towards major support. BULLISH mood: the mirror - the bear
   waits at RESISTANCE, the bull charges in from the left; if resistance is BROKEN the bull knocks the bear down and runs on towards major
   resistance. Today's Nifty chart shows (green / red) over the ground the runner covered. Pictures: the Morning Sunrise / Evening Breeze
   bull and bear photos (jc-stock-analyst branding/mood), cut out. Data: the header's live quote (JCQ) + Nifty 5-minute and daily bars. */
(function(){
  if(window.top!==window||window.JCBELT) return; window.JCBELT=1;
  var BK='https://script.google.com/macros/s/AKfycbzMp82oHzLzKpaE0LrnUqEGGot7jqSw9e9VA1QhJNOPV35vOIYcfIChFL5PCDuD2Ahi5Q/exec', IMG='icons/mood/', IV='?v=1';
  var css=document.createElement('style'); css.dataset.ssj='1';
  css.textContent='#jcBelt{flex:1 1 auto;min-width:0;position:relative;height:46px;border-radius:9px;overflow:hidden;background:linear-gradient(180deg,#FFFDF4,#F3EDD3);border:1px solid #E8C96A;box-shadow:inset 0 1px 3px rgba(0,0,0,.12);cursor:help}'+
    '#jcBelt svg.bg{position:absolute;inset:0;width:100%;height:100%}#jcBelt .lb{position:absolute;top:1px;font:900 8.5px Inter,Arial,sans-serif;white-space:nowrap;transform:translateX(-50%);text-shadow:0 0 2px #fff,0 0 2px #fff;pointer-events:none;letter-spacing:.02em}'+
    '#jcBelt .lb.s{color:#0b7a4f}#jcBelt .lb.r{color:#b3123e}#jcBelt .lb.t{color:#8a5a00}'+
    '#jcBelt .sp{position:absolute;bottom:1px;height:40px;transition:left var(--mv,3s) linear;z-index:3;transform-origin:50% 100%;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))}#jcBelt .sp img{height:100%;width:auto;display:block;transform-origin:50% 100%}'+
    '#jcBelt .sp.run img{animation:jcGal .28s ease-in-out infinite alternate}#jcBelt .sp.paw img{animation:jcPaw 1.6s ease-in-out infinite}#jcBelt .sp.idle img{animation:jcBr 2.6s ease-in-out infinite}'+
    '#jcBelt .sp.fall{transition:transform .5s cubic-bezier(.5,0,.75,0),left .5s;transform:rotate(var(--fr,-90deg)) translateY(8px)}#jcBelt .sp.hit img{animation:jcHit .35s ease-out 2}'+
    '#jcBelt .du{position:absolute;bottom:0;width:26px;height:10px;border-radius:50%;background:radial-gradient(ellipse,rgba(214,186,130,.75),rgba(214,186,130,0) 70%);z-index:2;opacity:0;pointer-events:none}#jcBelt .du.on{animation:jcDust 1.6s ease-out infinite}'+
    '#jcBelt .bang{position:absolute;bottom:14px;font:900 15px Inter;z-index:4;opacity:0;pointer-events:none}#jcBelt .bang.on{animation:jcBang .9s ease-out 1}'+
    '#jcBelt .px{position:absolute;bottom:1px;font:900 9px Inter,Arial,sans-serif;color:#fff;background:rgba(0,0,0,.6);border-radius:4px;padding:0 4px;transform:translateX(-50%);white-space:nowrap;z-index:4}'+
    '@keyframes jcGal{from{transform:translateY(0) rotate(-3deg)}to{transform:translateY(-3px) rotate(3deg)}}@keyframes jcPaw{0%,55%,100%{transform:rotate(0)}62%{transform:rotate(-4deg) translateX(-1px)}70%{transform:rotate(3deg)}78%{transform:rotate(-3deg)}86%{transform:rotate(0)}}'+
    '@keyframes jcBr{50%{transform:scaleY(1.025)}}@keyframes jcHit{0%{transform:translateX(0)}30%{transform:translateX(-4px)}60%{transform:translateX(3px)}100%{transform:translateX(0)}}'+
    '@keyframes jcDust{0%,50%{opacity:0;transform:scale(.4)}65%{opacity:1}100%{opacity:0;transform:scale(1.6) translateY(-3px)}}@keyframes jcBang{0%{opacity:0;transform:scale(.3)}25%{opacity:1;transform:scale(1.3)}100%{opacity:0;transform:scale(1.8) translateY(-6px)}}'+
    '@media(prefers-reduced-motion:reduce){#jcBelt .sp{transition:none}#jcBelt *{animation:none!important}}';
  var el=null, D=null, M=null, S=null;
  function f(v){ return Math.round(v).toLocaleString('en-IN'); }
  function getJ(u){ return fetch(BK+'?action=fetch&url='+encodeURIComponent(u),{cache:'no-store'}).then(function(r){ return r.json(); }); }
  function bars(range,iv){ var u='https://query1.finance.yahoo.com/v8/finance/chart/%5ENSEI?range='+range+'&interval='+iv+'&includePrePost=false';
    return fetch(u,{cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).catch(function(){ return getJ(u); }).then(function(j){ var x=j.chart.result[0], q=x.indicators.quote[0];
      return (x.timestamp||[]).map(function(t,i){ return {t:t,d:new Date((t+19800)*1000).toISOString().slice(0,10),h:q.high[i],l:q.low[i],c:q.close[i]}; }).filter(function(b){ return b.c!=null; }); }); }
  function loadDaily(){ return bars('3mo','1d').then(function(B){ D=B; }).catch(function(){}); }
  function loadIntra(){ return bars('1d','5m').then(function(B){ M=B; }).catch(function(){}); }
  function today(){ return new Date(Date.now()+19800000).toISOString().slice(0,10); }
  function sprite(name,cls,flip){ var d=document.createElement('div'); d.className='sp '+(cls||''); d.innerHTML='<img src="'+IMG+name+'.png'+IV+'" alt="" draggable="false"'+(flip?' style="transform:scaleX(-1)"':'')+'>'; el.appendChild(d); return d; }
  function put(sp,x,secs){ sp.style.setProperty('--mv',(secs||0)+'s'); sp.style.left=(x-sp.offsetWidth/2).toFixed(0)+'px'; }
  function setImg(sp,name){ sp.querySelector('img').src=IMG+name+'.png'+IV; }
  /* the levels and positions for now */
  function read(){ if(!D||D.length<22) return null; var q=(window.JCQ||{})['^NSEI'], td=today(), k=D[D.length-1].d===td?D.length-2:D.length-1, p0=D[k];
    var P=(p0.h+p0.l+p0.c)/3, R1=2*P-p0.l, S1=2*P-p0.h, R2=P+(p0.h-p0.l), S2=P-(p0.h-p0.l), e=P;   /* trendline = the day's trend decider (pivot): above it the day leans up, below it down */
    var ltp=q&&q[0]>0?q[0]:(M&&M.length?M[M.length-1].c:D[D.length-1].c), pc=q&&q[1]>0?q[1]:p0.c, z=window.JCMZ, bull=z!=null&&z!==2?z>=3:ltp>=pc;
    var lo=Math.min(S2,ltp)*0.9985, hi=Math.max(R2,ltp)*1.0015;
    return {P:P,R1:R1,S1:S1,R2:R2,S2:S2,TL:e,ltp:ltp,pc:pc,ch:(ltp/pc-1)*100,bull:bull,broke:bull?ltp>R1:ltp<S1,lo:lo,hi:hi}; }
  function bg(r,W,H,X,run){ var td=today(), pts=(M||[]).filter(function(b){ return b.d===td; }), path='';
    if(pts.length>1){ var mn=Math.min.apply(null,pts.map(function(b){ return b.l; })), mx=Math.max.apply(null,pts.map(function(b){ return b.h; })), sp=(mx-mn)||1;
      path=pts.map(function(b,i){ return (i?'L':'M')+(i/(pts.length-1)*W).toFixed(1)+' '+(H-3-(b.c-mn)/sp*(H-14)).toFixed(1); }).join(' '); }
    var col=r.bull?'#0a9a5c':'#d81b45', clip=r.bull?'<rect x="0" y="0" width="'+run+'" height="'+H+'"/>':'<rect x="'+run+'" y="0" width="'+(W-run)+'" height="'+H+'"/>';
    var s='<svg class="bg" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none"><defs><clipPath id="jcCov">'+clip+'</clipPath><linearGradient id="jcGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+col+'" stop-opacity=".55"/><stop offset="1" stop-color="'+col+'" stop-opacity=".12"/></linearGradient></defs>'+
      '<g clip-path="url(#jcCov)"><rect x="0" y="0" width="'+W+'" height="'+H+'" fill="'+col+'" opacity=".07"/>'+(path?'<path d="'+path+' L'+W+' '+H+' L0 '+H+' Z" fill="url(#jcGr)"/><path d="'+path+'" fill="none" stroke="'+col+'" stroke-width="1.8"/>':'')+'</g>', lb='';
    var LV=[['MAJOR SUPPORT','MS',r.S2,'s','Major support (S2) - the broader range low'],['SUPPORT','S',r.S1,'s','Support (S1) - the day range low'],['TRENDLINE','TL',r.TL,'t','Trendline - the day trend decider (pivot): above it the day leans up, below it down'],['RESISTANCE','R',r.R1,'r','Resistance (R1) - the day range high'],['MAJOR RESISTANCE','MR',r.R2,'r','Major resistance (R2) - the broader range high']];
    var pos=LV.map(function(a){ return X(a[2]); }), cw=5.6;
    LV.forEach(function(a,i){ var x=pos[i]; s+='<line x1="'+x.toFixed(1)+'" y1="11" x2="'+x.toFixed(1)+'" y2="'+H+'" stroke="'+(a[3]==='s'?'#0b7a4f':a[3]==='r'?'#b3123e':'#b07800')+'" stroke-width="'+(a[3]==='t'?1.6:1)+'" stroke-dasharray="'+(a[3]==='t'?'5 3':'3 3')+'" opacity=".85"/>';
      var gap=Math.min(i?x-pos[i-1]:x*2,i<LV.length-1?pos[i+1]-x:(W-x)*2), full=a[0]+' '+f(a[2]), txt=full.length*cw<gap-6?full:(a[1]+' '+f(a[2])).length*cw<gap-4?a[1]+' '+f(a[2]):a[1];
      lb+='<span class="lb '+a[3]+'" style="left:'+Math.max(txt.length*cw/2+2,Math.min(W-txt.length*cw/2-2,x)).toFixed(0)+'px" title="'+a[4]+': '+f(a[2])+'">'+txt+'</span>'; });
    return s+'</svg>'+lb; }
  /* the scene: re-staged only when the side (bull / bear) or the break changes; otherwise the runner just trots to the new price */
  function draw(){ el=el||document.getElementById('jcBelt'); if(!el) return; var r=read(); if(!r) return; var W=el.clientWidth||600, H=46, X=function(v){ return Math.max(24,Math.min(W-24,(v-r.lo)/(r.hi-r.lo)*W)); };
    var key=(r.bull?'U':'D')+(r.broke?'X':'')+W, xp=X(r.ltp), xs=X(r.bull?r.R1:r.S1);
    el.title=(r.bull?'🐂 Bullish mood':'🐻 Bearish mood')+' · Nifty '+f(r.ltp)+' ('+(r.ch>=0?'+':'')+r.ch.toFixed(2)+'%)'+'\nMajor support '+f(r.S2)+' · Support '+f(r.S1)+' · Trendline (day trend decider) '+f(r.TL)+' · Resistance '+f(r.R1)+' · Major resistance '+f(r.R2)+
      (r.bull?(r.broke?'\nResistance BROKEN - the bull has knocked the bear over and runs on to major resistance':'\nThe bear guards resistance; the bull charges up from below'):(r.broke?'\nSupport BROKEN - the bear has knocked the bull over and runs on to major support':'\nThe bull holds support, pawing the grass; the bear comes down from above'));
    if(!S||S.key!==key){ stage(r,W,H,X,xp,xs,key); return; }
    var lay=el.querySelectorAll('svg.bg,.lb'); for(var i=0;i<lay.length;i++) lay[i].remove(); el.insertAdjacentHTML('afterbegin',bg(r,W,H,X,r.broke?xp:(r.bull?Math.min(xp,xs-50):Math.max(xp,xs+50))));
    var tg=r.broke?xp:(r.bull?Math.min(xp,xs-50):Math.max(xp,xs+50)); xp=tg;
    if(S.ready&&Math.abs((parseFloat(S.run.style.left)||0)+S.run.offsetWidth/2-tg)>3){ S.run.classList.add('run'); S.run.classList.remove('idle'); setImg(S.run,r.bull?'bull_run':'bear_run'); put(S.run,tg,1.6); clearTimeout(S.t); S.t=setTimeout(function(){ setImg(S.run,r.bull?'bull_stand':'bear_stand'); S.run.classList.remove('run'); S.run.classList.add('idle'); },1650); }
    S.px.innerHTML=tag(r); S.px.style.left=(xp+(r.bull?-70:70)).toFixed(0)+'px'; }
  function tag(r){ return 'Nifty '+f(r.ltp)+' <b style="color:'+(r.ch>=0?'#7dffc4':'#ff8aa8')+'">'+(r.ch>=0?'+':'')+r.ch.toFixed(2)+'%</b>'; }
  function stage(r,W,H,X,xp,xs,key){ if(S&&S.ts) S.ts.forEach(clearTimeout); el.innerHTML=bg(r,W,H,X,xp); S={key:key,ts:[],ready:false};
    var later=function(fn,ms){ S.ts.push(setTimeout(fn,ms)); };
    /* the defender: bull at support (bearish) / bear at resistance (bullish), facing the runner */
    var def=r.bull?sprite('bear_stand','idle'):sprite('bull_stand','paw'), du=document.createElement('div'); du.className='du'+(r.bull?'':' on'); el.appendChild(du);
    put(def,xs,0); du.style.left=(xs+(r.bull?-14:4)).toFixed(0)+'px';
    var run=r.bull?sprite('bull_run','run'):sprite('bear_run','run'), bang=document.createElement('div'); bang.className='bang'; bang.textContent='💥'; el.appendChild(bang);
    var px=document.createElement('span'); px.className='px'; px.innerHTML=tag(r); el.appendChild(px); px.style.opacity='0'; S.run=run; S.px=px;
    var start=r.bull?-60:W+60, from=function(){ run.style.setProperty('--mv','0s'); run.style.left=(start-run.offsetWidth/2)+'px'; void run.offsetWidth; };
    from(); var dist=function(a,b){ return Math.abs(a-b)/Math.max(160,W)*4.5; };
    if(r.broke){ var hitX=xs+(r.bull?-30:30), t1=dist(start,hitX);
      later(function(){ put(run,hitX,t1); },60);
      later(function(){ bang.style.left=(xs-8)+'px'; bang.classList.add('on'); def.classList.add('hit'); du.classList.remove('on'); },60+t1*1000);
      later(function(){ def.style.setProperty('--fr',r.bull?'90deg':'-90deg'); def.classList.remove('paw','idle'); def.classList.add('fall'); },60+t1*1000+300);
      var t2=Math.max(.8,dist(hitX,xp)); later(function(){ put(run,xp,t2); },60+t1*1000+500);
      later(function(){ setImg(run,r.bull?'bull_stand':'bear_stand'); run.classList.remove('run'); run.classList.add('idle'); px.style.left=(xp+(r.bull?-70:70)).toFixed(0)+'px'; px.style.opacity='1'; S.ready=true; },60+(t1+t2)*1000+600); }
    else { var stop=r.bull?Math.min(xp,xs-50):Math.max(xp,xs+50), t=dist(start,stop);
      later(function(){ put(run,stop,t); },60);
      later(function(){ setImg(run,r.bull?'bull_stand':'bear_stand'); run.classList.remove('run'); run.classList.add('idle'); px.style.left=(stop+(r.bull?-70:70)).toFixed(0)+'px'; px.style.opacity='1'; S.ready=true; },60+t*1000+150); } }
  function open(){ var n=new Date(Date.now()+19800000), d=n.getUTCDay(), m=n.getUTCHours()*60+n.getUTCMinutes(); return d>0&&d<6&&m>=555&&m<=930; }
  function start(){ el=document.getElementById('jcBelt'); if(!el) return; document.head.appendChild(css);
    Promise.all([loadDaily(),loadIntra()]).then(draw);
    addEventListener('jcq',draw); addEventListener('jcmood',draw); var rt=null; addEventListener('resize',function(){ clearTimeout(rt); rt=setTimeout(function(){ S=null; draw(); },300); });
    (window.__rawSI||setInterval)(function(){ if(document.hidden) return; if(open()) loadIntra().then(draw); },120000);
    (window.__rawSI||setInterval)(function(){ if(!document.hidden) loadDaily().then(draw); },3600000); }
  if(document.readyState==='loading') addEventListener('DOMContentLoaded',start); else setTimeout(start,0);
})();
/* Joshi's Corner - 🚨 Fall Watch / 🚀 Rise Watch: big pop-up for sudden moves on every page of the app (fallwatch.js; never on client links, which do not load this header) */
(function(){ if(window.top!==window||window.JCFALL||window.JCFWL) return; window.JCFWL=1; var s=document.createElement('script'); s.src='fallwatch.js?v=4'; s.async=true; (document.head||document.documentElement).appendChild(s); })();
