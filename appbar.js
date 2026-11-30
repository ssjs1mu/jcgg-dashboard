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
    fetch(BK+'?action=liveq&symbols='+encodeURIComponent(TK.map(function(t){return t[0];}).join(','))).then(function(r){ return r.json(); }).then(function(j){ var q=(j&&j.q)||{};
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
