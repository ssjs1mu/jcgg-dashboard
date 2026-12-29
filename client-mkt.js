/* Joshi's Corner - client page market panel (right 1/4; below the holdings on a phone). Joshi, 15 Dec 2026.
   Market Mood meter + India heat map (as on jc-stock-analyst), then folding tabs with a summary on each tab:
   Indian Indices · Top 5 Sectors ▲ (stocks pulling them up) · Bottom 5 Sectors ▼ (stocks dragging them down) · Index Draggers
   (NIFTY 50 / BANK NIFTY / SENSEX points) · Global · Commodities · Currency · Bonds.
   Data: GitHub files only (no Apps Script quota) - snapshot.json (indices, world, commodities, currency, bonds), heat.json (live prices of the
   ~500 stocks), idx.json (index constituents, sector, free float). Sector / index moves are free-float-weighted from the constituents
   (NIFTY 50, BANK NIFTY and SENSEX use their actual index values). Refreshes every minute while the market is open; each tab shows its last refresh time. */
(function(){
  const RAW='https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/';
  const $=id=>document.getElementById(id), esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fx=(v,d)=>v==null||!isFinite(v)?'–':Number(v).toLocaleString('en-IN',{minimumFractionDigits:d==null?2:d,maximumFractionDigits:d==null?2:d});
  const pc=v=>v==null||!isFinite(v)?'–':(v>=0?'+':'')+v.toFixed(2)+'%', cl=v=>v==null?'mu':v>0.0001?'up':v<-0.0001?'dn':'mu';
  const ist=()=>new Date(Date.now()+19800000), open=()=>{ const n=ist(), d=n.getUTCDay(), m=n.getUTCHours()*60+n.getUTCMinutes(); return d>0&&d<6&&m>=555&&m<=940; };
  let IDX=null, SN={}, SNts='', HTS=0, CHK=0, PX={}, TMR=null, OPENS=new Set(['mood']), PICK=null;
  /* GitHub's raw server keeps a branch file for 5 minutes (the ?x= is ignored), which made the heat map / prices look slow. So the newest
     commit of each feed branch is looked up (ONE small GitHub API call, at most every 75 s, shared by the whole page) and the file is read
     by that commit id - never a cached old copy. The API allows 60 calls an hour per internet connection: under 12 left (or on an error)
     the page falls back to the branch path (up to 5 min old) until the limit resets. (16 Dec 2026) */
  let REFS=null, REFAT=0, REFP=null, RLOW=0;
  function refs(){ if(Date.now()<RLOW) return Promise.resolve(null); if(REFS&&Date.now()-REFAT<75000) return Promise.resolve(REFS); if(REFP) return REFP;
    REFP=(async()=>{ try{ const r=await fetch('https://api.github.com/repos/ssjs1mu/jcgg-dashboard/git/matching-refs/heads/',{cache:'no-cache'}), left=+(r.headers.get('x-ratelimit-remaining')||99), rs=+(r.headers.get('x-ratelimit-reset')||0);
        if(r.ok){ const m={}; (await r.json()).forEach(x=>{ m[x.ref.replace('refs/heads/','')]=x.object.sha; }); REFS=m; REFAT=Date.now(); }
        if(left<12&&rs) RLOW=rs*1000; else if(!r.ok) RLOW=Date.now()+600000; }catch(e){ RLOW=Date.now()+300000; } finally{ REFP=null; } return Date.now()<RLOW?null:REFS; })();
    return REFP; }
  window.jcFresh=async(br,f)=>{ const m=await refs(), sha=m&&m[br]; return RAW+(sha||br)+'/'+f; };
  const J=u=>fetch(u+(u.includes('?')?'&':'?')+'x='+Math.floor(Date.now()/60000),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
  async function load(){ const fp=Promise.all([fnoLoad(),hubLoad()]); const [us,uh]=await Promise.all([jcFresh('snapshot','snapshot.json'),jcFresh('heat','heat.json')]);
    const [s,h,i]=await Promise.all([J(us),J(uh),IDX?Promise.resolve(IDX):J(RAW+'idx/idx.json')]);
    await fp; if(i) IDX=i; if(s&&s.rows){ SN={}; s.rows.forEach(r=>{ if(r.p&&r.pc) SN[r.s]={p:r.p,pc:r.pc,t:r.t||0,hi:r.hi,lo:r.lo}; }); SNts=s.ts||''; }
    if(h&&h.rows){ PX={}; h.rows.forEach(r=>{ if(r[2]&&r[3]) PX[r[0]]={p:r[2],pc:r[3]}; }); HTS=Date.parse(h.ts)||HTS; } if(s||h) CHK=Date.now(); }
  let HUB=null, HUBAT=0; async function hubLoad(){ if(Date.now()-HUBAT<600000) return; HUBAT=Date.now(); const j=await J(await jcFresh('hub','hub.json')); if(j&&j.flow) HUB=j; }
  const sp=s=>{ const q=SN[s]; return q?(q.p/q.pc-1)*100:null; };
  /* free-float weighted move of an index from its constituents: %, and each stock's share of it (percentage points) */
  let FNO=null, FNOAT=0;
  async function fnoLoad(){ if(Date.now()-FNOAT<1800000) return; FNOAT=Date.now(); const f=await J(RAW+'nextcalls/fno.json'); if(f&&f.idx) FNO=f; }
  const PCRN={NIFTY:'NIFTY 50',BANKNIFTY:'BANK NIFTY',FINNIFTY:'FIN NIFTY',MIDCPNIFTY:'MIDCAP NIFTY'};
  const pcrM=v=>v==null?'':v>=1.3?'Heavy put writing - support strong (can turn overbought)':v>=1?'Put writers ahead - bullish tilt':v>=0.8?'Balanced':v>=0.6?'Call writers ahead - bearish tilt':'Heavy call writing - resistance strong (can turn oversold)';
  function pcrT(){ if(!FNO||!FNO.idx) return ''; const I=FNO.idx, K=Object.keys(PCRN).filter(k=>I[k]&&I[k].pcr!=null); if(!K.length) return '';
    const dd=String(FNO.date||'').split('-').reverse().join('-');
    return `<table class="mk pcr"><thead><tr><th class="l">PCR (${esc(dd)} close)</th><th>PCR</th><th title="biggest Put OI strike / biggest Call OI strike">Supp / Res</th></tr></thead><tbody>${K.map(k=>{ const v=I[k]; return `<tr title="${esc(pcrM(v.pcr))} · expiry ${esc(v.expiry||'')}"><td class="l">${PCRN[k]}<small class="mu">${esc(pcrM(v.pcr))}</small></td><td class="${v.pcr>=1?'up':v.pcr<0.8?'dn':'mu'}"><b>${v.pcr.toFixed(2)}</b></td><td>${fx(v.pe_wall,0)}<small class="mu">${fx(v.ce_wall,0)}</small></td></tr>`; }).join('')}</tbody></table>`; }
  function calc(name){ const L=(IDX&&IDX.indices[name]&&IDX.indices[name].rows)||[], F=(IDX&&IDX.floats)||{}; let W=0; const M=[];
    L.forEach(([s,n])=>{ const q=PX[s], f=F[s]; if(!q||!f) return; const w=f*q.pc; W+=w; M.push({s,n,w,r:(q.p/q.pc-1)*100,p:q.p}); });
    if(!W||M.length<Math.max(3,L.length*0.6)) return null; M.forEach(m=>m.c=m.w/W*m.r); return {r:M.reduce((a,m)=>a+m.c,0),M,cov:M.length,n:L.length}; }
  const REAL={'NIFTY 50':'^NSEI','NIFTY BANK':'^NSEBANK','SENSEX':'^BSESN'};
  const BROAD=/^(NIFTY (50|NEXT 50|100|200|500|MIDCAP|SMALLCAP)|SENSEX)/;
  const short=n=>n.replace(/^NIFTY /,'').replace('CONSUMER DURABLES','CONS DURABLES').replace('FIN SERVICE','FIN SERVICES');
  function indices(){ if(!IDX) return []; return Object.keys(IDX.indices).map(n=>{ const c=calc(n); const real=REAL[n]&&sp(REAL[n]); return c||real!=null?{n,r:real!=null?real:c.r,c,lvl:REAL[n]&&SN[REAL[n]]?SN[REAL[n]].p:null}:null; }).filter(Boolean); }
  /* market mood 0-100, same parts and weights as the jc-stock-analyst dashboard */
  function mood(IX){ const parts=[], add=(name,v,w,txt)=>{ if(v!=null&&isFinite(v)) parts.push({name,v:Math.max(-1,Math.min(1,v)),w,txt}); };
    const nf=sp('^NSEI'); add('Nifty 50',nf==null?null:nf/1.2,3,pc(nf));
    const st=Object.values(PX), up=st.filter(q=>q.p>q.pc).length; if(st.length>50) add('Breadth',2*up/st.length-1,2,up+' / '+st.length+' stocks up');
    const vq=SN['^INDIAVIX']; if(vq){ const vp=(vq.p/vq.pc-1)*100; add('India VIX',-vp/8+(vq.p<13?.3:vq.p>20?-.5:0),1.8,fx(vq.p,1)+(vp>=0?' ▲':' ▼')); }
    const gl=['^N225','^HSI','^FTSE','^GDAXI','^DJI','^GSPC','^IXIC'].map(sp).filter(x=>x!=null); if(gl.length>=3){ const a=gl.reduce((x,y)=>x+y,0)/gl.length; add('Global',a/0.9,2,pc(a)+' avg'); }
    const r=sp('USDINR=X'); add('Rupee',r==null?null:-r/0.4,1,r==null?'':r>0?'weaker':'firmer');
    const b=sp('BZ=F'); add('Crude',b==null?null:-b/2.5,.8,pc(b));
    const t=SN['^TNX']; if(t) add('US yields',-((t.p-t.pc)*100)/8,.7,((t.p-t.pc)*100>=0?'+':'')+((t.p-t.pc)*100).toFixed(1)+' bp');
    const W=parts.reduce((a,p)=>a+p.w,0); if(!W||parts.length<3) return null; const sum=parts.reduce((a,p)=>a+p.w*p.v,0)/W;
    return {score:Math.round(50+50*sum),top:parts.slice().sort((a,b)=>Math.abs(b.w*b.v)-Math.abs(a.w*a.v)).slice(0,3)}; }
  const LAB=s=>s>=80?['VERY BULLISH','#0b7a3f']:s>=60?['BULLISH','#2ea05f']:s>=40?['NEUTRAL','#c79a1b']:s>=20?['BEARISH','#e0643a']:['VERY BEARISH','#b3162f'];
  function heatCol(p,mx){ if(p==null) return ['#e9edf5','#7b88a6']; if(Math.abs(p)<0.03) return ['#eef1f7','#4a5878']; const t=Math.pow(Math.min(1,Math.abs(p)/mx),.7);
    return p>0?[`rgb(${Math.round(226-t*196)},${Math.round(244-t*90)},${Math.round(234-t*150)})`,t>.55?'#fff':'#0b5a31']:[`rgb(${Math.round(253-t*60)},${Math.round(228-t*190)},${Math.round(232-t*180)})`,t>.55?'#fff':'#8f1228']; }
  /* is that market trading now? (exchange hours in its own time zone; exchange holidays not known here) */
  const zt=(tz)=>{ const p=new Intl.DateTimeFormat('en-US',{timeZone:tz,weekday:'short',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date()), g=k=>(p.find(x=>x.type===k)||{}).value; return {d:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(g('weekday')),m:(+g('hour')%24)*60+(+g('minute'))}; };
  const inW=(tz,W)=>{ const t=zt(tz); return t.d>0&&t.d<6&&W.some(([a,b])=>t.m>=a&&t.m<b); };
  const cme=()=>{ const t=zt('America/Chicago'); if(t.d===6) return false; if(t.d===0) return t.m>=1020; if(t.d===5) return t.m<960; return !(t.m>=960&&t.m<1020); };   /* Globex: Sun 17:00 - Fri 16:00 CT, 1-hour break daily */
  const fxo=()=>{ const n=new Date(), d=n.getUTCDay(), m=n.getUTCHours()*60+n.getUTCMinutes(); return !(d===6||(d===5&&m>=1320)||(d===0&&m<1320)); };   /* forex: Sun 22:00 - Fri 22:00 UTC */
  const SESS={'^NSEI':'IN','^NSEBANK':'IN','^BSESN':'IN','^CNXIT':'IN','^NSMIDCP':'IN','^INDIAVIX':'IN','^N225':'JP','^HSI':'HK','^TWII':'TW','XIN9.FGI':'CN','^GDAXI':'DE','^STOXX50E':'DE','^FTSE':'UK','^DJI':'US','^GSPC':'US','^IXIC':'US','USDINR=X':'FX','^TNX':'CME','DX-Y.NYB':'CME'};
  const OPEN_={IN:()=>inW('Asia/Kolkata',[[555,930]]),JP:()=>inW('Asia/Tokyo',[[540,690],[750,930]]),HK:()=>inW('Asia/Hong_Kong',[[570,720],[780,960]]),TW:()=>inW('Asia/Taipei',[[540,810]]),CN:()=>inW('Asia/Shanghai',[[570,690],[780,900]]),
    DE:()=>inW('Europe/Berlin',[[540,1050]]),UK:()=>inW('Europe/London',[[480,990]]),US:()=>inW('America/New_York',[[570,960]]),FX:fxo,CME:cme};
  const isOpen=s=>(OPEN_[SESS[s]||(/=F$/.test(s)?'CME':'FX')]||cme)();
  /* country flag + open / closed light on every row (Joshi, 16 Dec 2026): small built-in flags (Windows shows no flag emoji), the light pulses green while that market trades and blinks red while it is shut */
  const CC={IN:'in',JP:'jp',HK:'hk',TW:'tw',CN:'cn',DE:'de',UK:'gb',US:'us'}, CNAME={in:'India',jp:'Japan',hk:'Hong Kong',tw:'Taiwan',cn:'China',de:'Germany',gb:'UK',us:'US',eu:'Euro area'};
  const FLAG={   /* tiny built-in flags (3:2), so no outside image host is needed */
    us:'<rect width="30" height="20" fill="#b22234"/><path d="M0 3h30M0 6h30M0 9h30M0 12h30M0 15h30M0 18h30" stroke="#fff" stroke-width="1.5"/><rect width="13" height="10.5" fill="#3c3b6e"/>',
    jp:'<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>',
    hk:'<rect width="30" height="20" fill="#de2910"/><circle cx="15" cy="10" r="5" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 2.2"/>',
    cn:'<rect width="30" height="20" fill="#de2910"/><path d="M6 2.5l1.2 3.6h3.8l-3.1 2.2 1.2 3.6-3.1-2.2-3.1 2.2 1.2-3.6-3.1-2.2h3.8z" fill="#ffde00"/><circle cx="12" cy="3" r=".9" fill="#ffde00"/><circle cx="14" cy="5.5" r=".9" fill="#ffde00"/><circle cx="14" cy="8.5" r=".9" fill="#ffde00"/><circle cx="12" cy="11" r=".9" fill="#ffde00"/>',
    de:'<rect width="30" height="20" fill="#ffce00"/><rect width="30" height="13.4" fill="#dd0000"/><rect width="30" height="6.7" fill="#000"/>',
    eu:'<rect width="30" height="20" fill="#003399"/><circle cx="15" cy="10" r="5.5" fill="none" stroke="#ffcc00" stroke-width="1.6" stroke-dasharray="1.2 1.68"/>',
    gb:'<rect width="30" height="20" fill="#012169"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.5"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6"/><path d="M15 0v20M0 10h30" stroke="#c8102e" stroke-width="3.5"/>',
    in:'<rect width="30" height="20" fill="#138808"/><rect width="30" height="13.4" fill="#fff"/><rect width="30" height="6.7" fill="#ff9933"/><circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" stroke-width=".9"/>',
    tw:'<rect width="30" height="20" fill="#fe0000"/><rect width="15" height="10" fill="#000095"/><circle cx="7.5" cy="5" r="2.6" fill="#fff"/>'};
  const flag=cc=>FLAG[cc]?`<svg class="flg" viewBox="0 0 30 20" role="img" aria-label="${CNAME[cc]||cc}"><title>${CNAME[cc]||''}</title>${FLAG[cc]}</svg>`:'';
  const light=(on,what)=>`<i class="mdot ${on?'on':''}" title="${esc(what)} ${on?'open':'closed'}"></i>`;
  const tAt=s=>{ const q=SN[s]; if(!q||!q.t) return ''; const d=new Date(q.t*1000+19800000), td=new Date(Date.now()+19800000).toISOString().slice(0,10), ds=d.toISOString(); return (ds.slice(0,10)===td?'':ds.slice(8,10)+'-'+ds.slice(5,7)+' ')+ds.slice(11,16); };
  const DLY=s=>/=F$/.test(s)?'10 min delayed':/^\^(GDAXI|FTSE|STOXX50E|TNX)$/.test(s)?'15 min delayed':'';
  const row=(n,p,c,d,s)=>`<tr><td class="l">${s?flag(CC[SESS[s]])+light(isOpen(s),'market'):''}${esc(n)}</td><td>${p==null?'–':fx(p,d)}${s&&tAt(s)?`<small class="mu">${tAt(s)}${DLY(s)?' · '+DLY(s):''}</small>`:''}</td><td class="${cl(c)}">${pc(c)}</td></tr>`;
  const tbl=(rows,h)=>`<table class="mk"><thead><tr><th class="l">${h||'Name'}</th><th>Last</th><th>Chg</th></tr></thead><tbody>${rows}</tbody></table>`;
  const _x=0, sq=(s,n,d)=>{ const q=SN[s]; return row(n,q?q.p:null,sp(s),d,s); };
  /* last-refresh stamp on every tab (IST): heat-map file for the stock-based tabs, quote snapshot for the index / world tabs; "checked" = when this page last fetched */
  const hms=ms=>ms?new Date(ms+19800000).toISOString().slice(11,19):'–', SRC={heat:'h',up5:'h',dn5:'h',drg:'h',mood:'b'};
  const stamp=id=>{ const st=Date.parse(SNts)||0, d=SRC[id]==='h'?HTS:SRC[id]==='b'?Math.min(HTS||st,st||HTS):id==='mf'&&HUB?Date.parse(HUB.at):st; return `<div class="rtl"><span class="rt" title="last refresh, IST">⟳ data ${hms(d)} · checked ${hms(CHK)}${open()?' (every 1 min)':''}</span></div>`; };
  const sec=(id,title,sum,body)=>{ SECS.push([id,title,sum,body+stamp(id)]); return ''; };   /* collected, then put() fills the tabs that already exist */
  const mv=m=>`<li><b>${esc(m.s)}</b> <span class="${cl(m.r)}">${pc(m.r)}</span><em class="${cl(m.c)}" title="share of the sector / index move, in percentage points">${(m.c>=0?'+':'')+m.c.toFixed(2)} pp</em></li>`;
  /* ⚡ Live prices inside the Global / Commodities / Currency / Bonds tabs: TradingView's free market-quotes widget (real-time CFD / FX,
     like investing.com). Codes checked live in the widget on 15 Dec 2026. The widget has no NSE / GIFT Nifty / India VIX / India bond feed
     (blank or error for every code tried; BSE only end-of-day). Nikkei / DAX use CFDs: the index codes are end-of-day in the widget, so India stays on the NSE feed. The tabs are built once and only their
     tables re-render, so a widget keeps streaming without reloading. A widget loads the first time its tab is opened. */
  /* Each live row: TradingView code, the name shown under it (says plainly what the price is: these are CFDs / spot prices, not exchange
     futures - the free widget shows no CME futures: YM1!, ES1!, NQ1!, CL1!, GC1! all error, checked 16 Dec 2026), flag, and the market
     whose hours decide the light (index CFDs: that country's exchange hours; commodities / bonds: US futures hours; currencies: forex week). */
  const TS=(n,d,cc,x)=>({s:n,d,cc,x});
  const TVG={gl:[TS('FOREXCOM:DJI','Dow Jones · CFD','us','^DJI'),TS('FOREXCOM:SPXUSD','S&P 500 · CFD','us','^GSPC'),TS('FOREXCOM:NSXUSD','Nasdaq 100 · CFD','us','^IXIC'),TS('CAPITALCOM:J225','Nikkei 225 · CFD','jp','^N225'),TS('CAPITALCOM:HK50','Hang Seng · CFD','hk','^HSI'),TS('CAPITALCOM:CN50','China A50 · CFD','cn','XIN9.FGI'),TS('CAPITALCOM:DE40','DAX · CFD','de','^GDAXI'),TS('CAPITALCOM:EU50','Euro Stoxx 50 · CFD','eu','^STOXX50E'),TS('FOREXCOM:UKXGBP','FTSE 100 · CFD','gb','^FTSE')],
    cmd:[TS('TVC:UKOIL','Brent Crude · CFD','gb','BZ=F'),TS('TVC:USOIL','WTI Crude · CFD','us','CL=F'),TS('TVC:GOLD','Gold · spot','us','GC=F'),TS('TVC:SILVER','Silver · spot','us','SI=F'),TS('CAPITALCOM:COPPER','Copper · CFD','us','HG=F'),TS('CAPITALCOM:NATURALGAS','Natural Gas · CFD','us','NG=F')],
    fx:[TS('FX_IDC:USDINR','USD / INR · spot','in','USDINR=X'),TS('CAPITALCOM:DXY','Dollar Index · CFD','us','DX-Y.NYB'),TS('FX:EURUSD','EUR / USD · spot','eu','USDINR=X'),TS('FX:USDJPY','USD / JPY · spot','jp','USDINR=X')],
    bd:[TS('OANDA:USB10YUSD','US 10Y T-Note · CFD','us','^TNX'),TS('OANDA:USB02YUSD','US 2Y T-Note · CFD','us','^TNX')]};
  const RH=60;   /* the widget draws each symbol row 60 px high (measured 16 Dec 2026); the flag column below uses the same row height */
  const lights=()=>document.querySelectorAll('#mkt .tvf').forEach(f=>{ const o=isOpen(f.dataset.x), d=f.querySelector('.mdot'); d.classList.toggle('on',o); d.title=(CNAME[f.dataset.cc]||'')+' market '+(o?'open':'closed'); });
  function tvMount(el,syms){ el.innerHTML='<div class="tvw"><div class="tvg">'+syms.map(y=>`<div class="tvf" data-x="${esc(y.x)}" data-cc="${y.cc}" style="height:${RH}px">${flag(y.cc)}${light(isOpen(y.x),CNAME[y.cc]+' market')}</div>`).join('')+'</div><div class="tradingview-widget-container"><div class="tradingview-widget-container__widget"></div></div></div>';
    const sc=document.createElement('script'); sc.src='https://s3.tradingview.com/external-embedding/embed-widget-market-overview.js'; sc.async=true;   /* compact list: price, change, % in one row - fits the narrow panel */
    sc.textContent=JSON.stringify({colorTheme:'light',dateRange:'1D',showChart:false,locale:'en',isTransparent:true,showSymbolLogo:true,showFloatingTooltip:false,width:'100%',height:16+RH*syms.length,tabs:[{title:'⚡ Live · real-time',symbols:syms.map(y=>({s:y.s,d:y.d}))}]});
    el.querySelector('.tradingview-widget-container').appendChild(sc); }
  let SECS=[];
  function put(){ const box=$('mktBody'); SECS.forEach(([id,title,sum,body],i)=>{ let d=box.querySelector(`details[data-k="${id}"]`);
      if(!d){ d=document.createElement('details'); d.dataset.k=id; d.innerHTML=`<summary><b></b><span class="sm"></span></summary><div class="bd">${TVG[id]?'<div class="tvl"></div>':''}<div class="dyn"></div></div>`;
        const live=()=>{ const t=d.querySelector('.tvl'); if(d.open&&t&&!t.dataset.on){ t.dataset.on='1'; tvMount(t,TVG[id]); } };
        d.addEventListener('toggle',()=>{ d.open?OPENS.add(id):OPENS.delete(id); live(); }); if(OPENS.has(id)){ d.open=true; live(); } }
      if(box.children[i]!==d) box.insertBefore(d,box.children[i]||null);
      d.querySelector('summary b').innerHTML=title.replace(/^[^A-Za-z]+/,''); d.querySelector('summary .sm').innerHTML=sum; d.querySelector('.dyn').innerHTML=body; }); }
  function shell(){ const box=$('mkt'); if(!box) return null; if(!$('mktBody')){ box.innerHTML='<div class="mkh" id="mktH"></div><div id="mktBody"></div><div class="mu nt" id="mktF"></div>'; } return box; }
  function paint(){ const box=shell(); if(!box) return; if(!IDX||!Object.keys(SN).length){ $('mktH').innerHTML='<b>Market Pulse</b><small>Loading market data…</small>'; return; } SECS=[];
    const IX=indices(), md=mood(IX), H=IX.slice().sort((a,b)=>b.r-a.r), mx=Math.max(1.5,...H.map(i=>Math.abs(i.r)));
    const SEC=H.filter(i=>!BROAD.test(i.n)&&i.c), top=SEC.slice(0,5), bot=SEC.slice(-5).reverse();
    const adv=H.filter(i=>i.r>0.03).length, dec=H.filter(i=>i.r<-0.03).length;
    const tm=SNts?new Date(Date.parse(SNts)+19800000).toISOString().slice(11,16)+' IST':'';
    /* mood */
    let h='';
    if(md){ const [lab,col]=LAB(md.score); h+=sec('mood','🧭 Market Mood',`<i style="color:${col}">${lab} ${md.score}</i>`,
      `<div class="mood"><div class="ms" style="color:${col}">${md.score}<small>${lab}</small></div><div class="mbar"><div class="mtrack"></div><div class="mneedle" style="left:${md.score}%"></div></div><div class="mscale"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div>
       <div class="mdr">${md.top.map(p=>`<span class="${p.v>=0?'g':'r'}">${esc(p.name)} ${esc(p.txt)}</span>`).join('')}</div></div>`); }
    /* where money is moving: market hub (pipeline/hub.py, every 15 minutes) */
    if(HUB&&HUB.flow&&HUB.flow.fii){ const f=HUB.flow, cr=v=>(v>=0?'+':'')+fx(v,0), S=f.sector||[]; h+=sec('mf','Where Money Is Moving',`FII <i class="${cl(f.fii.d5)}">${cr(f.fii.d5)} Cr</i> in 5 days`,
      `<table class="mk"><thead><tr><th class="l">Net Buying, ₹ Cr</th><th>1 Day</th><th>5 Days</th><th>20 Days</th></tr></thead><tbody>${[['Foreign (FII)',f.fii],['Local Funds (DII)',f.dii]].map(([n,q])=>`<tr><td class="l">${n}</td>${[q.d1,q.d5,q.d20].map(v=>`<td class="${cl(v)}">${cr(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>
       <table class="mk" style="margin-top:8px"><thead><tr><th class="l">Sector Against Nifty</th><th>5 Days</th><th>20 Days</th></tr></thead><tbody>${S.slice(0,3).concat(S.slice(-3)).map(r=>`<tr><td class="l">${esc(r.n)}</td><td class="${cl(r.rel5)}">${pc(r.rel5)}</td><td class="${cl(r.rel20)}">${pc(r.rel20)}</td></tr>`).join('')}</tbody></table><div class="mu nt">FII / DII as on ${esc(f.fii.to.split('-').reverse().join('-'))} · three strongest and three weakest sectors, their move minus the Nifty's</div>`); }
    /* India heat map */
    h+=sec('heat','🗺 India Heat Map',`<i class="up">${adv} ▲</i> · <i class="dn">${dec} ▼</i>`,
      `<div class="hm">${H.map(i=>{ const c=heatCol(i.r,mx); return `<div class="hmt${REAL[i.n]?' big':''}${PICK===i.n?' on':''}" data-ix="${esc(i.n)}" style="background:${c[0]};color:${c[1]}" title="${esc(i.n)} - click for the stocks moving it"><b>${esc(short(i.n))}</b><span>${pc(i.r)}</span></div>`; }).join('')}</div>`
      +(PICK?(()=>{ const i=IX.find(x=>x.n===PICK), c=i&&i.c; if(!c) return ''; const M=c.M.slice().sort((a,b)=>b.c-a.c); return `<div class="pk"><b>${esc(PICK)}</b> ${pc(i.r)}<div class="two"><div><h5 class="up">▲ Pulling up</h5><ul class="mv">${M.filter(m=>m.c>0).slice(0,5).map(mv).join('')||'<li class="mu">none</li>'}</ul></div><div><h5 class="dn">▼ Dragging down</h5><ul class="mv">${M.filter(m=>m.c<0).slice(-5).reverse().map(mv).join('')||'<li class="mu">none</li>'}</ul></div></div></div>`; })():'')
      +`<div class="mu nt">Sector moves weighted by free float from their stocks · pp = a stock's share of the move · tap a tile for its movers</div>`);
    /* Indian indices */
    const nf=sp('^NSEI');
    h+=sec('ind','🇮🇳 Indian Indices',`NIFTY <i class="${cl(nf)}">${pc(nf)}</i>`,tbl([['^NSEI','NIFTY 50'],['^NSEBANK','BANK NIFTY'],['^BSESN','SENSEX'],['^CNXIT','NIFTY IT'],['^NSMIDCP','NIFTY NEXT 50'],['^INDIAVIX','INDIA VIX']].filter(([s])=>SN[s]&&SN[s].p).map(([s,n])=>sq(s,n)).join(''),'Index')   /* only indices with a last rate (Joshi, 16 Dec 2026); the other broad indices' % moves are on the heat map */+pcrT()+'<div class="mu nt">NSE feed - refreshed about every minute in market hours. TradingView\'s free widget carries no NSE data (BSE only end-of-day, checked 16 Dec 2026), so India cannot stream tick by tick here.</div>');
    /* sectors */
    const secB=L=>L.map(i=>{ const M=i.c.M.slice().sort((a,b)=>b.c-a.c), S=i.r>=0?M.filter(m=>m.c>0).slice(0,3):M.filter(m=>m.c<0).slice(-3).reverse(); return `<div class="sx"><div class="sh"><b>${esc(short(i.n))}</b><span class="${cl(i.r)}">${pc(i.r)}</span></div><ul class="mv">${S.map(mv).join('')}</ul></div>`; }).join('');
    h+=sec('up5','🚀 Top 5 Sectors',top[0]?`${esc(short(top[0].n))} <i class="${cl(top[0].r)}">${pc(top[0].r)}</i>`:'',`<div class="mu nt">Stocks pulling each sector up</div>${secB(top)}`);
    h+=sec('dn5','🧊 Bottom 5 Sectors',bot[0]?`${esc(short(bot[0].n))} <i class="${cl(bot[0].r)}">${pc(bot[0].r)}</i>`:'',`<div class="mu nt">Stocks dragging each sector down</div>${secB(bot)}`);
    /* index draggers in points */
    const pts=(n,y)=>{ const c=calc(n), lv=SN[y]&&SN[y].pc; if(!c||!lv) return ''; const M=c.M.map(m=>Object.assign({},m,{pt:lv*m.c/100})).sort((a,b)=>b.pt-a.pt), li=m=>`<li><b>${esc(m.s)}</b> <span class="${cl(m.r)}">${pc(m.r)}</span><em class="${cl(m.pt)}">${(m.pt>=0?'+':'')+m.pt.toFixed(1)} pts</em></li>`;
      return `<div class="sx"><div class="sh"><b>${esc(n==='NIFTY BANK'?'BANK NIFTY':n)}</b><span class="${cl(sp(y))}">${pc(sp(y))} · ${SN[y]?((SN[y].p-SN[y].pc)>=0?'+':'')+(SN[y].p-SN[y].pc).toFixed(1)+' pts':''}</span></div><div class="two"><div><h5 class="up">▲ Up</h5><ul class="mv">${M.filter(m=>m.pt>0).slice(0,5).map(li).join('')}</ul></div><div><h5 class="dn">▼ Down</h5><ul class="mv">${M.filter(m=>m.pt<0).slice(-5).reverse().map(li).join('')}</ul></div></div></div>`; };
    const nd=SN['^NSEI']?SN['^NSEI'].p-SN['^NSEI'].pc:null;
    h+=sec('drg','⚖ Index Draggers',nd==null?'':`NIFTY <i class="${cl(nd)}">${(nd>=0?'+':'')+nd.toFixed(1)} pts</i>`,pts('NIFTY 50','^NSEI')+pts('NIFTY BANK','^NSEBANK')+pts('SENSEX','^BSESN')+'<div class="mu nt">Points ≈ index level × the stock\'s free-float weight × its move</div>');
    /* world */
    const gl=['^DJI','^GSPC','^IXIC','^N225','^HSI','^GDAXI','^FTSE'].map(sp).filter(x=>x!=null), ga=gl.length?gl.reduce((a,b)=>a+b,0)/gl.length:null;
    h+=sec('gl','🌍 Global Markets',ga==null?'':`${ga>0.3?'Risk-on':ga<-0.3?'Risk-off':'Mixed'} <i class="${cl(ga)}">${pc(ga)}</i>`,
      '<div class="mu nt">CFD = a broker price that follows the index around the clock · light = that country\'s exchange open (green) or shut (red)</div>');
    const br=sp('BZ=F'), g=sp('GC=F');
    h+=sec('cmd','🛢 Commodities',`Brent <i class="${cl(br)}">${pc(br)}</i> · Gold <i class="${cl(g)}">${pc(g)}</i>`,'<div class="mu nt">Prices in US$ · light = US futures market open (green) or shut (red)</div>');
    const u=SN['USDINR=X'];
    h+=sec('fx','💱 Currency',u?`USD/INR <i>${fx(u.p,2)}</i> <i class="${cl(-sp('USDINR=X'))}">${pc(sp('USDINR=X'))}</i>`:'','<div class="mu nt">Light = forex market open (green, Mon-Fri) or shut (red)</div>');
    const t=SN['^TNX'];
    h+=sec('bd','📉 Bond Market',t?`US 10Y <i>${fx(t.p,3)}%</i> <i class="${cl(-(t.p-t.pc))}">${((t.p-t.pc)*100>=0?'+':'')+((t.p-t.pc)*100).toFixed(1)} bp</i>`:'','<div class="mu nt">T-Note prices (they fall when yields rise) · the 10Y yield is in the line above</div>');
    $('mktH').innerHTML=`<b>Market Pulse</b><small><i class="mdot ${open()?'on':''}"></i>${open()?'India open':'India closed'}${tm?' · data '+tm:''}</small>`; put();
    $('mktF').textContent='⚡ Global, commodity, currency and bond rows stream real-time CFD / spot prices (TradingView). Indian indices: NSE feed, about 1 min. For information only.'; lights();
    box.querySelectorAll('[data-ix]').forEach(t=>t.onclick=()=>{ PICK=PICK===t.dataset.ix?null:t.dataset.ix; paint(); }); }
  let LAST=0; async function tick(){ LAST=Date.now(); await load(); paint(); try{ window.dispatchEvent(new Event('jcmkt')); }catch(e){} }
  window.jcMkt={ start(){ const b=$('mkt'); if(!b) return; b.hidden=false; paint(); tick(); clearInterval(TMR); TMR=setInterval(()=>{ if(document.hidden) return; if(open()||Date.now()-LAST>300000) tick(); },60000); },
    sn:()=>SN, refresh:()=>tick(),
    stop(){ clearInterval(TMR); const b=$('mkt'); if(b){ b.hidden=true; b.innerHTML=''; } } };
})();
