/* Joshi's Corner - ONE header for every page, the same as the Watchlist's:
   indices top left · title + animated market mood in the centre · Market Barometer top right · page tabs in one line of 3D fluorescent tiles.
   The barometer reading comes from the Watchlist (it alone reads ~500 live prices; saved to jc_baro); when that is older than 15 min a lighter
   reading from India VIX + Nifty / Bank Nifty / Sensex moves is shown instead. The page's own status lines are kept, under the indices. */
(function(){
  if(window.top!==window||window.JCHDR) return; window.JCHDR=1;
  if(document.getElementById('wlNav')) return;   /* the Watchlist builds this header itself */
  var old=document.querySelector('body > .top, body > header, .top, header'); if(!old||!old.querySelector('h1')) return;
  var PG=[['./','MACRO DASHBOARD'],['indices.html','INDEX MOVERS'],['buzzer.html','🔔 BUZZER'],['watchlist.html','WATCHLIST'],['plan.html',"TOMORROW'S CALLS"],['calculator.html','PIVOT CALCULATOR'],['review.html','PORTFOLIO AUDIT'],['portfolio.html','PORTFOLIO'],['reports.html','REPORTS'],['compliance.html','AP COMPLIANCE']];
  var here=(location.pathname.split('/').pop()||'index.html'); if(here==='index.html') here='./';
  if(!PG.some(function(g){ return g[0]===here; })) return;   /* only the 8 main pages; trading screens and TV keep their own */
  var MO=[['💎','Extreme fear','Fear is on sale - quality gets cheap, buy in small steps 🙏'],['🌥','Fearful','Clouds pass - protect capital, pick your spots calmly'],['⚖️','Balanced','Calm market - let the stocks tell their own story'],['🌤','Cheerful','Markets are smiling - ride the trend, trail your stops 🌿'],['☀️','Euphoric','Sunshine everywhere - book some profits, stay humble ✨']];
  var css=document.createElement('style'); css.dataset.ssj='1';
  css.textContent=
   '#jcH{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);grid-template-rows:auto auto;column-gap:14px;align-items:center;gap:4px 14px;margin:6px 6px 8px;padding:6px 10px 6px 14px;border-radius:14px;background:radial-gradient(120% 140% at 50% -20%,#7a7410 0%,#4d4a06 45%,#2e2c04 100%);border:1px solid rgba(232,201,106,.55);color:#F3EFD6;box-shadow:0 6px 18px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,241,168,.25);font-family:Inter,system-ui,sans-serif;position:relative;z-index:5}'+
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
   '#jcR2{grid-column:1/3;grid-row:2;display:flex;align-items:center;gap:10px;min-width:0}#jcMenu{flex:0 0 auto;position:relative;z-index:30}#jcMenu>button{display:flex;align-items:center;gap:6px;border:1px solid rgba(255,241,168,.55);border-radius:8px;padding:3px 12px;background:linear-gradient(180deg,#F3DC9A,#C9A24A);color:#2B2200;font:900 11.5px Inter,sans-serif;letter-spacing:.3px;cursor:pointer;box-shadow:0 3px 0 #7A5C12,0 3px 8px rgba(0,0,0,.35)}'+'#jcNav{display:none;position:absolute;left:0;top:calc(100% + 6px);flex-direction:column;gap:6px;padding:8px;border-radius:10px;background:#2E2C14;border:1px solid rgba(255,241,168,.4);box-shadow:0 12px 30px rgba(0,0,0,.45);min-width:220px}#jcMenu.open #jcNav,#jcMenu:hover #jcNav{display:flex}#jcNav a{text-align:left}'+
   '#jcNav a{flex:0 0 auto;border-radius:5px;padding:4px 11px;font:700 10.5px/1.2 "Segoe UI",Inter,sans-serif;letter-spacing:.4px;color:#FFFFFF!important;text-decoration:none!important;white-space:nowrap;border:1px solid rgba(255,255,255,.14);background:linear-gradient(180deg,var(--n1),var(--n2));box-shadow:0 3px 0 var(--n3),0 3px 6px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.22);text-shadow:0 1px 1px rgba(0,0,0,.35);transition:transform .12s,box-shadow .12s,filter .12s}'+
   '#jcNav a:hover{transform:translateY(-1px);filter:brightness(1.15);box-shadow:0 4px 0 var(--n3),0 5px 9px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.25)}#jcNav a:active{transform:translateY(3px);box-shadow:0 0 0 var(--n3),0 1px 3px rgba(0,0,0,.4)}'+
   '#jcNav a.on{background:linear-gradient(180deg,#F3DC9A,#C9A24A);color:#2B2200!important;text-shadow:none;border-color:#FFF1C4;box-shadow:0 3px 0 #7A5C12,0 3px 8px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.6);transform:translateY(1px);pointer-events:none}'+
   '#jcNav a:nth-child(1){--n1:#2F5D8C;--n2:#1F3F63;--n3:#12263d}#jcNav a:nth-child(2){--n1:#1F7A7A;--n2:#145656;--n3:#0a3333}#jcNav a:nth-child(3){--n1:#3E5C76;--n2:#2B4257;--n3:#1a2836}#jcNav a:nth-child(4){--n1:#7A2E3A;--n2:#5A1F29;--n3:#341118}#jcNav a:nth-child(5){--n1:#4B5563;--n2:#343B46;--n3:#1f242b}#jcNav a:nth-child(6){--n1:#2E6B4F;--n2:#1F4D38;--n3:#112b1f}#jcNav a:nth-child(7){--n1:#5B3F72;--n2:#412C53;--n3:#251831}#jcNav a:nth-child(8){--n1:#8A5A2B;--n2:#66411D;--n3:#3b250f}#jcNav a:nth-child(9){--n1:#5A6B2E;--n2:#41501F;--n3:#252e10}#jcNav a:nth-child(10){--n1:#C0345F;--n2:#8e2346;--n3:#5a1530}'+
   '@media(max-width:1200px){#jcH{grid-template-columns:minmax(0,1fr) auto auto}}@media(max-width:920px){#jcTV{--tvw:200px!important}#jcH #jcMood{display:none}#jcH #tk,#jcH #jcTk{grid-template-columns:repeat(2,auto)!important}#jcH .hl{overflow:hidden}#jcH .hbr{grid-row:1}}'+'@media(max-width:1100px){#jcH{gap:4px 8px}#jcH h1{font-size:32px!important}#jcH #jcMood{font-size:10.5px;padding:2px 9px;white-space:normal;text-align:center;max-width:260px}#jcH .hl{padding:4px 7px}}'+
   '@media(max-width:700px){#jcH{grid-template-columns:1fr}#jcH .hbr,#jcH .hl,#jcH .hr,#jcR2{grid-column:1/2;grid-row:auto}#jcH .hr{align-items:flex-start}#jcH h1{font-size:34px!important}#jcH #jcMood{white-space:normal;text-align:center}}'+
   '@media(prefers-reduced-motion:reduce){#jcMood,#jcMood::after,#jcMood.mdIn{animation:none!important}}';
  document.head.appendChild(css);
  var H=document.createElement('div'); H.id='jcH'; H.className='jch';
  H.innerHTML='<div class="hl"></div><div class="hbr"><h1>Joshi\'s Corner</h1><span id="jcMood">🌤 reading the market mood…</span></div><div class="hr"><div id="jcTVs"></div><div class="bmw" id="jcBm" style="display:none"></div></div>'+
    '<div id="jcR2"><div id="jcMenu"><button type="button" title="All pages">☰ '+((PG.find(function(g){ return g[0]===here; })||['',''])[1])+' ▾</button><nav id="jcNav">'+PG.map(function(g){ return '<a href="'+g[0]+'"'+(g[0]===here?' class="on"':'')+'>'+g[1]+'</a>'; }).join('')+'</nav></div><div id="jcBelt"></div></div>';
  var hl=H.querySelector('.hl'), hr=H.querySelector('.hr');
  var tk=old.querySelector('#tk'); if(tk){ hl.appendChild(tk); } else { tk=document.createElement('div'); tk.id='tk'; hl.appendChild(tk); }
  /* keep the page's own live bits (status line, update notes, Macro dashboard's trend / live / clock / timer) - their ids stay the same */
  ['#st','#upd','#global-trend-badge'].forEach(function(q){ var e=old.querySelector(q); if(e){ e.classList.add('jcx'); hl.appendChild(e); } });
  var sys=old.querySelector('.system-status'); if(sys){ sys.classList.add('jcsys'); hl.appendChild(sys); }
  old.parentNode.insertBefore(H,old); old.style.display='none';
  /* pages menu: hover or tap opens it; a tap outside closes it */
  var mn=H.querySelector('#jcMenu'); mn.querySelector('button').onclick=function(e){ e.stopPropagation(); mn.classList.toggle('open'); }; document.addEventListener('click',function(e){ if(!mn.contains(e.target)) mn.classList.remove('open'); });
  /* live TV in the header, right side (jc-tv.js) - not inside the Android app, which has its own docked TV */
  if(!/JoshisCornerApp/.test(navigator.userAgent)){ var tv=H.querySelector('#jcTVs'), sc=document.createElement('script'); sc.src='jc-tv.js?v=2'; sc.onload=function(){ if(window.JCTV) JCTV.mount(tv); }; document.head.appendChild(sc); }
  /* mood + barometer */
  var mood=H.querySelector('#jcMood'), bm=H.querySelector('#jcBm');
  function setMood(z,fg,src){ window.JCMZ=z; try{ dispatchEvent(new Event('jcmood')); }catch(e){} var m=MO[z], t=m[0]+' Market mood: '+m[1]+(fg!=null?' ('+Math.round(fg)+')':'')+' · '+m[2];
    if(mood.textContent!==t){ mood.textContent=t; mood.dataset.z=z; mood.classList.remove('mdIn'); void mood.offsetWidth; mood.classList.add('mdIn'); }
    mood.title='From the Market barometer ('+src+')'; }
  function lite(q){ var c=[], v=q['^INDIAVIX']; if(v&&v[0]>0) c.push(['India VIX '+v[0].toFixed(1),Math.max(0,Math.min(100,(25-v[0])/15*100))]);
    [['^NSEI','Nifty'],['^NSEBANK','Bank Nifty'],['^BSESN','Sensex']].forEach(function(s){ var x=q[s[0]]; if(x&&x[0]>0&&x[1]>0){ var ch=(x[0]/x[1]-1)*100; c.push([s[1]+' '+ch.toFixed(2)+'%',Math.max(0,Math.min(100,50+ch*25))]); } });
    if(!c.length) return; var fg=c.reduce(function(a,b){return a+b[1];},0)/c.length, z=fg<25?0:fg<45?1:fg<55?2:fg<75?3:4, lab=['EXTREME FEAR','FEAR','NEUTRAL','GREED','EXTREME GREED'][z],
      wx=fg>=75?['🔥','Overheated · avoid chasing']:fg>=55?['⚠️','Getting risky · tighten stops']:fg>=45?['⚖️','Balanced · stock-specific']:fg>=25?['🛒','Opportunity building · stagger buys']:['💎','Opportunity · accumulate in stages'];
    bm.innerHTML='<div class="bmf z'+z+'" title="Quick reading from: '+c.map(function(x){return x[0];}).join(' · ')+'&#10;Open the Watchlist for the full reading (breadth of ~500 stocks)"><span class="bmi">'+wx[0]+'</span><span class="bms"><small>FEAR &amp; GREED</small><b>'+fg.toFixed(0)+'</b></span><span class="bml"><em>'+lab+'</em><small>'+wx[1]+'</small></span></div><span class="jcsrc">index-based</span>';
    setMood(z,fg,'quick reading from India VIX and the index moves'); }
  function paint(){ var b=null; try{ b=JSON.parse(localStorage.getItem('jc_baro')||'null'); }catch(e){}
    if(b&&b.html&&Date.now()-b.t<15*60000){ bm.innerHTML=b.html; if(b.z!=null) setMood(b.z,b.fg,'Watchlist · Fear & Greed of ~500 stocks'); return true; } 
    if(window.JCQ) lite(window.JCQ); return false; }
  paint(); setInterval(paint,20000); addEventListener('storage',function(e){ if(e.key==='jc_baro') paint(); }); addEventListener('jcq',paint);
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
  function pull(){ if(!el||document.hidden) return; last=Date.now();
    fetch(BK+'?action=liveq&symbols='+encodeURIComponent(TK.map(function(t){return t[0];}).concat(['^INDIAVIX']).join(','))).then(function(r){ return r.json(); }).then(function(j){ var q=(j&&j.q)||{}; window.JCQ=q; try{ dispatchEvent(new Event('jcq')); }catch(e){}
      el.innerHTML=TK.map(function(t){ var x=q[t[0]]; if(!x||!(x[0]>0)) return '<span><i>'+t[1]+'</i>–</span>'; var ch=x[1]>0?(x[0]/x[1]-1)*100:null;
        return '<span><i>'+t[1]+'</i>'+f(x[0],x[0]<200?2:0)+(ch!=null?' <b class="'+(ch>=0?'u':'d')+'">'+(ch>=0?'▲':'▼')+Math.abs(ch).toFixed(2)+'%</b>':'')+'</span>'; }).join('')+(open()?'<span class="lv" title="live - every 20 seconds">● LIVE</span>':''); }).catch(function(){}); }
  if(document.readyState==='loading') addEventListener('DOMContentLoaded',mount); else mount();
  setInterval(function(){ if(Date.now()-last>=(open()?20000:120000)) pull(); },5000);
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
  setInterval(function(){ if(document.hidden) return; ver().then(function(v){ if(v&&B0&&v!==B0){ b.classList.add('new'); b.querySelector('i').textContent='Update'; b.title='A newer version ('+v+') is out - tap to load it'; } }); },300000);
  b.addEventListener('click',function(){ b.classList.add('spin');
    var done=function(){ var u=new URL(location.href); u.searchParams.set('_r',Date.now()); if(!u.searchParams.has('app')) u.searchParams.set('app','1'); location.replace(u.toString()); };
    try{ (window.caches?caches.keys().then(function(k){ return Promise.all(k.map(function(x){ return caches.delete(x); })); }):Promise.resolve()).then(done,done); }catch(e){ done(); } });
})();
/* Joshi's Corner - 🐂 / 🐻 market-mood belt along the bottom of the header (every page with the shared header).
   The belt is the Nifty price scale: today's S2 (left) to R2 (right) from yesterday's classic pivots, widened to today's range.
   Bullish mood (Market barometer zone 3-4, else Nifty up): a bull walks in from the left to where Nifty trades now and today's Nifty chart
   shows in green behind it, over the ground it covered. Bearish mood (zone 0-1, else Nifty down): a bear walks in from the right and the
   chart shows in red over its ground. Dashed lines = live levels (S1 / Pivot / R1 and today's low / high): above the price they are where a
   rally can TRAP BULLS, below the price where a fall can TRAP BEARS. Data: the header's live quote (JCQ) + Nifty 5-minute and daily bars. */
(function(){
  if(window.top!==window||window.JCBELT) return; window.JCBELT=1;
  var BK='https://script.google.com/macros/s/AKfycbzMp82oHzLzKpaE0LrnUqEGGot7jqSw9e9VA1QhJNOPV35vOIYcfIChFL5PCDuD2Ahi5Q/exec';
  var css=document.createElement('style'); css.dataset.ssj='1';
  css.textContent='#jcBelt{flex:1 1 auto;min-width:0;position:relative;height:38px;margin:0;border-radius:9px;overflow:hidden;background:linear-gradient(180deg,rgba(0,0,0,.42),rgba(0,0,0,.25));border:1px solid rgba(232,201,106,.35);cursor:help}'+
    '#jcBelt svg.bg{position:absolute;inset:0;width:100%;height:100%}#jcBelt .lb{position:absolute;top:1px;font:800 8.5px Inter,Arial,sans-serif;color:#F3EFD6;white-space:nowrap;transform:translateX(-50%);text-shadow:0 1px 2px #000;pointer-events:none}'+
    '#jcBelt .lb.tb{color:#ffb3c6}#jcBelt .lb.tr{color:#9ff0c8}#jcBelt .ed{position:absolute;bottom:1px;font:800 8.5px Inter,Arial,sans-serif;color:#E8C96A;text-shadow:0 1px 2px #000}'+
    '#jcBelt .an{position:absolute;bottom:0;width:64px;height:38px;z-index:2;transition:left 3.2s cubic-bezier(.35,.05,.35,1);filter:drop-shadow(0 1px 2px rgba(0,0,0,.7))}#jcBelt .an svg{width:100%;height:100%;overflow:visible}'+
    '#jcBelt .an .lg{transform-box:fill-box;transform-origin:50% 0}#jcBelt .an.walk .lg.a{animation:jcLeg .5s ease-in-out infinite alternate}#jcBelt .an.walk .lg.b{animation:jcLeg .5s ease-in-out infinite alternate-reverse}'+
    '#jcBelt .an.walk .bd{animation:jcBob .5s ease-in-out infinite alternate}#jcBelt .an:not(.walk) .bd{animation:jcBreathe 2.4s ease-in-out infinite}'+
    '@keyframes jcLeg{from{transform:rotate(-22deg)}to{transform:rotate(22deg)}}@keyframes jcBob{from{transform:translateY(0)}to{transform:translateY(-1.5px)}}@keyframes jcBreathe{50%{transform:translateY(-.8px)}}'+
    '#jcBelt .px{position:absolute;bottom:1px;font:900 9px Inter,Arial,sans-serif;color:#fff;background:rgba(0,0,0,.55);border-radius:4px;padding:0 4px;transform:translateX(-50%);white-space:nowrap;transition:left 3.2s cubic-bezier(.35,.05,.35,1)}'+
    '@media(prefers-reduced-motion:reduce){#jcBelt .an,#jcBelt .px{transition:none}#jcBelt .an *{animation:none!important}}';
  /* simple original silhouettes, drawn facing the way they walk */
  /* lifelike silhouettes (original drawings): a charging bull - heavy shoulders, head low, horns forward - and a walking bear with its shoulder
     hump; shaded bodies with a light rim so they stand out on the dark belt; the four legs swing in a walking gait */
  var LG=function(x,y,h,w,c,cls){ return '<path class="lg '+cls+'" d="M'+x+' '+y+' l'+w+' 0 l'+(-w*0.15)+' '+h+' l'+(w*0.35)+' 0 l0 3 l'+(-w*1.3)+' 0 l0 -3 l'+(w*0.25)+' 0 Z" fill="'+c+'"/>'; };
  var BULL='<svg viewBox="0 0 100 60"><defs><linearGradient id="jcBg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4424"/><stop offset=".55" stop-color="#3a2212"/><stop offset="1" stop-color="#1c1008"/></linearGradient></defs>'+
    LG(20,36,17,6,'#24150a','b')+LG(64,36,17,6.5,'#24150a','a')+
    '<g class="bd"><path d="M10 26 C6 31 4 38 5 45 M5 45 l-2 4 l4 -1 Z" stroke="#e9d6a8" stroke-width="1.4" fill="#e9d6a8"/>'+
    '<path d="M9 24 C14 18 28 17 40 16 C48 9 60 8 67 14 C73 17 79 20 84 24 C89 27 94 30 97 35 C98 39 93 41 88 39 C84 38 80 36 76 36 C72 39 67 41 61 41 L27 41 C18 41 12 36 9 30 Z" fill="url(#jcBg1)" stroke="#f3dca0" stroke-width=".9"/>'+
    '<path d="M60 14 C64 22 64 32 60 40" stroke="#8a5a30" stroke-width="1" fill="none" opacity=".6"/>'+
    '<path d="M80 22 C82 14 88 9 95 10" stroke="#f6ecd2" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M78 21 C79 15 83 11 88 11" stroke="#cdbf9c" stroke-width="1.8" fill="none" stroke-linecap="round"/>'+
    '<circle cx="88.5" cy="28.5" r="1.3" fill="#fff"/><circle cx="96" cy="35.5" r="1.1" fill="#000"/></g>'+
    LG(28,36,17,6,'#3a2212','a')+LG(72,36,17,6.5,'#3a2212','b')+'</svg>';
  var BEAR='<svg viewBox="0 0 100 60"><defs><linearGradient id="jcBg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6446"/><stop offset=".5" stop-color="#5a3c26"/><stop offset="1" stop-color="#2e1d12"/></linearGradient></defs>'+
    LG(72,36,16,8,'#2a1a10','a')+LG(26,36,16,8,'#2a1a10','b')+
    '<g class="bd"><path d="M94 30 C94 22 88 15 78 14 C70 10 61 9 53 11 C45 9 37 11 31 15 C25 16 19 19 15 23 C11 24 7 26 5 29 C3 32 6 35 10 34 C14 34 17 36 19 39 L82 41 C90 41 94 36 94 30 Z" fill="url(#jcBg2)" stroke="#f3dca0" stroke-width=".9"/>'+
    '<circle cx="23" cy="15.5" r="2.6" fill="#5a3c26" stroke="#f3dca0" stroke-width=".7"/><circle cx="18" cy="17.5" r="2.2" fill="#5a3c26" stroke="#f3dca0" stroke-width=".7"/>'+
    '<path d="M5 29 C7 27 10 27 12 29" fill="#c8a27a"/><circle cx="4.6" cy="30" r="1.4" fill="#000"/><circle cx="14" cy="24.5" r="1.1" fill="#fff"/><path d="M53 11 C57 18 57 28 52 38" stroke="#3a2416" stroke-width="1" fill="none" opacity=".6"/></g>'+
    LG(34,36,16,8,'#4a3020','a')+LG(80,36,16,8,'#4a3020','b')+'</svg>';
  var el=null, D=null, M=null, side=null, an=null, px=null, lastPos=null;
  function f(v){ return Math.round(v).toLocaleString('en-IN'); }
  function getJ(u){ return fetch(BK+'?action=fetch&url='+encodeURIComponent(u),{cache:'no-store'}).then(function(r){ return r.json(); }); }
  function bars(range,iv){ var u='https://query1.finance.yahoo.com/v8/finance/chart/%5ENSEI?range='+range+'&interval='+iv+'&includePrePost=false';
    return fetch(u,{cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).catch(function(){ return getJ(u); }).then(function(j){ var x=j.chart.result[0], q=x.indicators.quote[0];
      return (x.timestamp||[]).map(function(t,i){ return {t:t,d:new Date((t+19800)*1000).toISOString().slice(0,10),h:q.high[i],l:q.low[i],c:q.close[i]}; }).filter(function(b){ return b.c!=null; }); }); }
  function loadDaily(){ return bars('10d','1d').then(function(B){ D=B; }).catch(function(){}); }
  function loadIntra(){ return bars('1d','5m').then(function(B){ M=B; }).catch(function(){}); }
  function today(){ return new Date(Date.now()+19800000).toISOString().slice(0,10); }
  function draw(){ if(!el||!D||D.length<2) return; var q=(window.JCQ||{})['^NSEI'], td=today(), k=D[D.length-1].d===td?D.length-2:D.length-1, p0=D[k];
    var P=(p0.h+p0.l+p0.c)/3, R1=2*P-p0.l, S1=2*P-p0.h, R2=P+(p0.h-p0.l), S2=P-(p0.h-p0.l);
    var ltp=q&&q[0]>0?q[0]:(M&&M.length?M[M.length-1].c:D[D.length-1].c), pc=q&&q[1]>0?q[1]:p0.c, dh=q&&q[3]>0?q[3]:null, dl=q&&q[4]>0?q[4]:null;
    var lo=Math.min(S2,dl||S2,ltp)*0.999, hi=Math.max(R2,dh||R2,ltp)*1.001, W=el.clientWidth||600, H=38, X=function(v){ return (v-lo)/(hi-lo)*W; };
    var z=window.JCMZ, bull=z!=null&&z!==2?z>=3:ltp>=pc, ch=(ltp/pc-1)*100, xp=Math.max(140,Math.min(W-140,X(ltp)));
    /* today's Nifty chart (time across the belt), shown only over the ground the animal covered */
    var pts=(M||[]).filter(function(b){ return b.d===td; }), path='';
    if(pts.length>1){ var mn=Math.min.apply(null,pts.map(function(b){ return b.l; })), mx=Math.max.apply(null,pts.map(function(b){ return b.h; })), sp=(mx-mn)||1;
      path=pts.map(function(b,i){ return (i?'L':'M')+(i/(pts.length-1)*W).toFixed(1)+' '+(H-3-(b.c-mn)/sp*(H-8)).toFixed(1); }).join(' '); }
    var col=bull?'#18c98f':'#ff4d6d', clip=bull?'<rect x="0" y="0" width="'+xp+'" height="'+H+'"/>':'<rect x="'+xp+'" y="0" width="'+(W-xp)+'" height="'+H+'"/>';
    var svg='<svg class="bg" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none"><defs><clipPath id="jcCov">'+clip+'</clipPath><linearGradient id="jcGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+col+'" stop-opacity=".75"/><stop offset="1" stop-color="'+col+'" stop-opacity=".12"/></linearGradient></defs>'+
      '<g clip-path="url(#jcCov)"><rect x="0" y="0" width="'+W+'" height="'+H+'" fill="'+col+'" opacity=".16"/>'+(path?'<path d="'+path+' L'+W+' '+H+' L0 '+H+' Z" fill="url(#jcGr)"/><path d="'+path+'" fill="none" stroke="'+col+'" stroke-width="1.4"/>':'')+'</g>';
    var L=[]; if(dh) L.push(['Day high',dh]); if(dl) L.push(['Day low',dl]); L.push(['Pivot',P],['R1',R1],['S1',S1]);
    var lbl='', used=[xp];
    L.forEach(function(a){ var x=X(a[1]); if(x<60||x>W-60) return; if(used.some(function(u){ return Math.abs(u-x)<90; })) return; used.push(x); var up=a[1]>ltp; svg+='<line x1="'+x.toFixed(1)+'" y1="0" x2="'+x.toFixed(1)+'" y2="'+H+'" stroke="'+(up?'#ff8aa8':'#7dffc4')+'" stroke-width="1" stroke-dasharray="3 3" opacity=".85"/>';
      lbl+='<span class="lb '+(up?'tb':'tr')+'" style="left:'+x.toFixed(0)+'px" title="'+a[0]+' '+f(a[1])+(up?' - resistance above the price: a rally that fails here traps bulls':' - support below the price: a fall that fails here traps bears')+'">'+a[0]+' '+f(a[1])+(up?' · bull trap':' · bear trap')+'</span>'; });
    svg+='</svg>';
    var key=bull?'B':'S';
    if(side!==key){ side=key; el.innerHTML=''; an=document.createElement('div'); an.className='an walk'; an.innerHTML=bull?BULL:BEAR; px=document.createElement('span'); px.className='px'; lastPos=null; }
    var bg=el.querySelector('svg.bg'), lbs=el.querySelectorAll('.lb,.ed'); if(bg) bg.remove(); for(var i=0;i<lbs.length;i++) lbs[i].remove();
    el.insertAdjacentHTML('afterbegin',svg+lbl+'<span class="ed" style="left:4px">S2 '+f(S2)+'</span><span class="ed" style="right:4px">R2 '+f(R2)+'</span>');
    if(!an.parentNode){ el.appendChild(an); el.appendChild(px); an.style.left=(bull?-64:W)+'px'; px.style.left=(bull?-60:W+60)+'px'; void an.offsetWidth; }
    px.innerHTML='Nifty '+f(ltp)+' <b style="color:'+(ch>=0?'#7dffc4':'#ff8aa8')+'">'+(ch>=0?'+':'')+ch.toFixed(2)+'%</b>';
    var tgt=(xp-32).toFixed(0)+'px'; if(lastPos!==tgt){ lastPos=tgt; an.classList.add('walk'); an.style.left=tgt; px.style.left=(xp+(bull?-82:82)).toFixed(0)+'px'; clearTimeout(an._t); an._t=setTimeout(function(){ an.classList.remove('walk'); },3300); }
    el.title=(bull?'🐂 Bullish mood':'🐻 Bearish mood')+' · Nifty '+f(ltp)+' ('+(ch>=0?'+':'')+ch.toFixed(2)+'%) between S2 '+f(S2)+' and R2 '+f(R2)+' · pivot '+f(P)+' · dashed lines = live levels (bull trap above, bear trap below)'; }
  function open(){ var n=new Date(Date.now()+19800000), d=n.getUTCDay(), m=n.getUTCHours()*60+n.getUTCMinutes(); return d>0&&d<6&&m>=555&&m<=930; }
  function start(){ el=document.getElementById('jcBelt'); if(!el) return; document.head.appendChild(css);
    Promise.all([loadDaily(),loadIntra()]).then(draw);
    addEventListener('jcq',draw); addEventListener('jcmood',draw); addEventListener('resize',function(){ lastPos=null; draw(); });
    setInterval(function(){ if(document.hidden) return; if(open()) loadIntra().then(draw); },120000);
    setInterval(function(){ if(!document.hidden) loadDaily().then(draw); },3600000); }
  if(document.readyState==='loading') addEventListener('DOMContentLoaded',start); else setTimeout(start,0);
})();
