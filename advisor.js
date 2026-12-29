/* Joshi's Corner - 🧭 INSTANT ADVISOR (header badge, added by appbar.js; this file loads on the first tap of the badge).
   22 Dec 2026, asked by Joshi: type a scrip, submit, and get in one screen the volume footprint, the Call / Put (F&O OI) build-up, support and
   resistance, the expected direction (up / down / sideways) and a STAY / HOLD TIGHT / EXIT view with price levels - an instant help to decide
   whether to remain in or exit a call. It also answers the pending-order question ("a sell order filled in part at
   the day high and the price came back down - will it fill the rest, or modify?"), so the form also takes a pending order price and
   says whether it is likely to fill today / in 1-2 sessions, and where to modify it.
   Data (fetched ONLY on Scan, never on a timer - Apps Script quota): 2y daily (1y until 29 Dec 2026) + 5d 5-min bars from Yahoo through the backend (action=fetch),
   the live quote (action=liveq), the F&O end-of-day file (nextcalls/fno.json, GitHub, no quota) with the office-PC live OI reading over it
   (action=fno_live, market hours only), delivery % from the Stock Analyst stock_stats.json (GitHub). 4 backend calls per scan at most.
   Everything shown is computed from those; a block whose data is missing says so. Advice, not orders.
   23 Dec 2026 (Joshi): the Order Price box moved after Entry as "Desired Exit Price"; only the advisor badge changed - it now reads whether the
   desired exit looks reachable, the time frame, the trigger needed, the levels in the way, strong above / weak below with the next levels, and
   the market at the time of asking (Nifty and India VIX come in the same liveq call, so still 4 backend calls). Every table below it is unchanged.
   29 Dec 2026 (Joshi): "add predicted price and tenure, use X-Ray & Run Deep Scan to justify or disagree" - the 🎯 Predicted Price & Tenure box
   under the top row (xd / xdHtml below; Joshi's app only, not client links). Daily history is now 2 years (Deep Scan needs it). advisor.js v19. v23: one joint prediction. v24: next-3-month events and 63 sessions. v26: those events update themselves. */
(function(g){
  if(g.JCADV) return;
  const BE='https://script.google.com/macros/s/AKfycbzMp82oHzLzKpaE0LrnUqEGGot7jqSw9e9VA1QhJNOPV35vOIYcfIChFL5PCDuD2Ahi5Q/exec',
        GH='https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/', SA='https://raw.githubusercontent.com/ssjs1mu/jc-stock-analyst/main/data/';
  const num=v=>v!=null&&isFinite(v), esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fx=(v,d=2)=>num(v)?v.toLocaleString('en-IN',{minimumFractionDigits:d,maximumFractionDigits:d}):'–';
  const fv=v=>!num(v)?'–':v>=1e7?(v/1e7).toFixed(2)+' Cr':v>=1e5?(v/1e5).toFixed(2)+' L':fx(v,0);
  const pc=v=>num(v)?(v>=0?'+':'')+v.toFixed(2)+'%':'–', pct=(a,b)=>num(a)&&num(b)&&b?(a/b-1)*100:null, cl=v=>!num(v)?'':v>0?'up':v<0?'dn':'';
  const tk=x=>Math.round(x*20)/20;
  const ist=t=>new Date((t==null?Date.now():t)+19800000), isoI=t=>ist(t).toISOString().slice(0,10);
  const minsI=()=>{ const n=ist(); return n.getUTCHours()*60+n.getUTCMinutes(); };
  const tradingDay=()=>{ const d=ist().getUTCDay(); return d>0&&d<6; };
  const J=(u,ms)=>{ const c=new AbortController(), t=setTimeout(()=>c.abort(),ms||30000); return fetch(u,{signal:c.signal}).then(r=>r.ok?r.json():null).catch(()=>null).finally(()=>clearTimeout(t)); };
  const be=q=>J(BE+'?'+q,40000);
  const C={ss:null,sst:0,fno:null,fnot:0};

  /* ---------- data ---------- */
  function chart(j,intra){ const x=j&&j.chart&&j.chart.result&&j.chart.result[0]; if(!x||!x.indicators||!x.indicators.quote) return []; const q=x.indicators.quote[0], B=[];
    (x.timestamp||[]).forEach((t,i)=>{ const o=q.open[i],h=q.high[i],l=q.low[i],c=q.close[i]; if([o,h,l,c].some(v=>v==null)) return; const di=ist(t*1000);
      B.push(intra?{t,d:di.toISOString().slice(0,10),m:di.getUTCHours()*60+di.getUTCMinutes(),o,h,l,c,v:q.volume[i]||0}:{d:di.toISOString().slice(0,10),o,h,l,c,v:q.volume[i]||0}); });
    return B; }
  async function stats(){ if(C.ss&&Date.now()-C.sst<3600000) return C.ss; const j=await J(SA+'stock_stats.json?x='+Math.floor(Date.now()/3600000),30000); if(j&&j.stocks){ C.ss=j; C.sst=Date.now(); } return C.ss; }
  async function fnoEod(){ if(C.fno&&Date.now()-C.fnot<600000) return C.fno; const j=await J(GH+'nextcalls/fno.json?x='+Math.floor(Date.now()/600000),30000); if(j&&j.stocks){ C.fno=j; C.fnot=Date.now(); } return C.fno; }
  async function load(sym){
    const ys=sym+'.NS', yh=(r,i)=>'action=fetch&url='+encodeURIComponent('https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(ys)+'?range='+r+'&interval='+i+'&includePrePost=false');
    const m=minsI(), fnoHrs=tradingDay()&&m>=550&&m<=990;
    const [d,i5,lq,fe,fl,ss]=await Promise.all([be(yh('2y','1d')),be(yh('5d','5m')),be('action=liveq&symbols='+encodeURIComponent(ys+',^NSEI,^INDIAVIX')),fnoEod(),fnoHrs?be('action=fno_live'):Promise.resolve(null),stats()]);
    const B=chart(d,false), M=chart(i5,true), q=lq&&lq.q&&lq.q[ys];
    if(lq&&lq.q&&g.JCPCFIX) try{ g.JCPCFIX(lq.q); }catch(e){}   /* the header's previous-close check (the feed can give an older close) */
    const hq=g.JCQ&&g.JCQ['^NSEI']&&g.JCQ['^NSEI'][0]>0&&g.JCQ['^NSEI'][1]>0?g.JCQ:null, qn=(hq||(lq&&lq.q)||{})['^NSEI'], qv=((hq&&hq['^INDIAVIX'])||(lq&&lq.q&&lq.q['^INDIAVIX']));
    return {sym,B,M,Q:q&&q[0]>0?q:null,MK:{n:qn&&qn[0]>0?qn:null,vx:qv&&qv[0]>0?qv:null},FE:fe,FL:fl&&fl.at&&isoI(new Date(fl.at).getTime())===isoI()?fl:null,SS:ss&&ss.stocks&&ss.stocks[sym]||null,ssDate:ss&&ss.date};
  }

  /* long-tenure data for the growth model (29 Dec 2026): 10 years of monthly closes and the Yahoo fundamentals series (annual and quarterly
     EPS, profit, revenue); 2 backend calls, fetched only for a prediction of about 2 months or more, cached for an hour */
  const LDC={};
  async function longData(sym){ const c=LDC[sym]; if(c&&Date.now()-c.t<3600000) return c; const ys=sym+'.NS', f=u=>be('action=fetch&url='+encodeURIComponent(u));
    const p2=Math.floor(Date.now()/1000), p1=p2-12*366*86400;
    const [m,ts]=await Promise.all([f('https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(ys)+'?range=10y&interval=1mo&includePrePost=false'),
      f('https://query2.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries/'+encodeURIComponent(ys)+'?type=annualDilutedEPS,annualNetIncome,annualTotalRevenue,quarterlyDilutedEPS,quarterlyNetIncome,quarterlyTotalRevenue&period1='+p1+'&period2='+p2)]);
    const F={}; try{ ((ts&&ts.timeseries&&ts.timeseries.result)||[]).forEach(r=>{ const ty=r&&r.meta&&r.meta.type&&r.meta.type[0]; if(!ty||!Array.isArray(r[ty])) return;
      F[ty]=r[ty].filter(x=>x&&x.asOfDate&&x.reportedValue&&num(x.reportedValue.raw)).map(x=>({d:x.asOfDate,v:x.reportedValue.raw})).sort((u,v)=>u.d<v.d?-1:1); }); }catch(e){}
    const o={t:Date.now(),M:chart(m,false),F}; if(o.M.length) LDC[sym]=o; return o; }

  /* 📅 next-3-month trend drivers (29 Dec 2026, Joshi: "for predicting future price consider next 3 months upcoming important events, like budget,
     rbi policies, fed or other central bank policies, crude market predictions, geopolitical news... consider all to set the trend").
     branch events/macro.json = the policy / Budget / trade / geopolitics drivers, looked up and voted by pipeline/macro.py every hour (results,
     next dates, odds, headlines); live here:
     Brent (20 sessions), FII cash flow (10 sessions), Nifty against its 50-day average, India VIX, the scrip's own results date. 2 backend calls,
     cached 30 minutes; app only. */
  const MD={t:0,d:null};
  async function macroData(){ if(MD.d&&Date.now()-MD.t<1800000) return MD.d; const x='?x='+Math.floor(Date.now()/1800000), yh=(s,r)=>be('action=fetch&url='+encodeURIComponent('https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(s)+'?range='+r+'&interval=1d&includePrePost=false'));
    const [m,br,nf,fi,rs,nw]=await Promise.all([J(GH+'events/macro.json'+x).then(m=>m&&m.drivers?m:J(GH+'main/data/macro.json'+x)),yh('BZ=F','3mo'),yh('^NSEI','6mo'),J(SA+'fiidii.json'+x),J(SA+'results.json'+x),J(GH+'news/news.json'+x)]);
    if(!m||!m.drivers) return null; const d={m,br:chart(br,false),nf:chart(nf,false),fi:fi&&fi.daily||null,rs,nw:nw&&nw.news||[]}; if(d.br.length&&d.nf.length){ MD.d=d; MD.t=Date.now(); } return d; }
  function macroVotes(a,H,dates){ const M=a.MC; if(!M) return null; const R=[], today=isoI(), sy=a.sym, sg0=v=>v>0?'+':'', add=o=>R.push(o), xm=x=>x&&x[sy]!=null?x[sy]:1;
    const br=M.br, n=br.length; if(n>21){ const p=br[n-1].c, c=pct(p,br[n-21].c), k=xm(M.m.crude.x), v=(c<=-5?0.5:c>=5?-0.5:0)*k; add({w:'Live',n:'Crude Oil (Brent)',now:'$'+p.toFixed(2)+', '+pc(c)+' in 20 sessions. '+M.m.crude.now,eff:(Math.abs(c)<5?'No clear push':(c<0)?'Falling crude helps India':'Rising crude hurts India')+(k<0?'; this scrip gains from dearer oil':''),v}); }
    if(M.fi){ const D=Object.keys(M.fi).sort().slice(-10), f=D.reduce((s,k)=>s+(M.fi[k].fii_net||0),0), q=D.reduce((s,k)=>s+(M.fi[k].dii_net||0),0); if(D.length) add({w:'Live',n:'FII / DII Flow',now:'FII '+sg0(f)+fx(f,0)+' Cr, DII '+sg0(q)+fx(q,0)+' Cr in '+D.length+' sessions to '+dm(D[D.length-1]),eff:f<=-10000?'Foreign selling weighs':f>=10000?'Foreign buying supports':'No clear push',v:f<=-10000?-0.25:f>=10000?0.25:0}); }
    const nf=M.nf, k=nf.length; if(k>50){ const e=nf.slice(-50).reduce((s,b)=>s+b.c,0)/50, p=nf[k-1].c; add({w:'Live',n:'Nifty Trend',now:fx(p,0)+', '+(p>=e?'above':'below')+' its 50-day average '+fx(e,0),eff:p>=e?'Market trend helps':'Market trend weighs',v:p>=e?0.25:-0.25}); }
    const vx=a.MK&&num(a.MK.vx)?a.MK.vx:null; if(num(vx)) add({w:'Live',n:'India VIX',now:vx.toFixed(2),eff:vx>=20?'Fear is high':'Market calm, no push',v:vx>=20?-0.25:0});
    const ext=[];   /* event days with a wider move than a normal day: [date, extra days of variance] */
    M.m.drivers.forEach(d=>{ const old=d.until&&today>d.until, x=xm(d.x), v=old?0:Math.round(d.v*x*100)/100; if(d.vx&&!old) ext.push([d.date,d.vx]);
      add({w:d.date?dmx(d.date):'Open',d:d.date,n:d.name,now:old?'Date passed: result to be updated':d.now,eff:old?'Not counted':x<0&&d.xeff?d.xeff:x===0&&d.v?'Little direct effect on this scrip':d.eff,v,old,src:d.src}); });
    /* the scrip's own results: the announced date, else about the same day as last year; size = how it moved on its last results days */
    const rs=M.rs||{}, up=Array.isArray(rs.upcoming)?rs.upcoming.find(q=>(q.s||q.sym||q.symbol)===sy):rs.upcoming&&[].concat(rs.upcoming[sy]||[]).filter(q=>q&&(q.date||q)>=today)[0], hs=(rs.hist&&rs.hist[sy])||[]; let rd=up&&(up.date||up.d||(typeof up==='string'?up:null))||null, sure=!!rd;
    if(!rd&&hs.length){ const nx=hs.map(d=>new Date(Date.parse(d+'T00:00:00Z')+364*864e5).toISOString().slice(0,10)).filter(d=>d>=today).sort()[0]; if(nx) rd=nx; }
    if(rd){ const z=[]; hs.forEach(d=>{ const i=H.findIndex(b=>b.date>=d); if(i>21&&i+1<H.length){ let s2=0; for(let j=i-20;j<i;j++) s2+=Math.pow(Math.log(H[j].c/H[j-1].c),2); s2/=20; const r=j=>Math.pow(Math.log(H[j].c/H[j-1].c),2)/s2; z.push({e:r(i)+r(i+1),m:Math.abs(H[i+1].c/H[i-1].c-1)*100}); } });
      const mean=q=>z.reduce((s,o)=>s+o[q],0)/z.length, e=z.length>=2?Math.max(0,Math.min(12,mean('e')-2)):0; if(e) ext.push([rd,e]);
      add({w:(sure?'':'~')+dmx(rd),d:rd,n:'Quarterly Results · '+sy,now:sure?'Date announced':'Date not announced; same time as last year',eff:'Either way'+(z.length?': moved '+mean('m').toFixed(1)+'% on average over 2 days at its last '+z.length+' results':''),v:0}); }
    const cut=dates[62]||'9999', L=R.filter(r=>!r.d||r.d<=cut), tot=Math.max(-1,Math.min(1,L.reduce((s,r)=>s+r.v,0)));
    L.sort((p,q)=>(p.w==='Live'?0:p.d?1:2)-(q.w==='Live'?0:q.d?1:2)||(p.d||'').localeCompare(q.d||''));
    const kw=/iran|hormuz|israel|\bwar\b|ukraine|russia|opec|crude|\boil\b|tariff|trade deal|\brbi\b|repo|\bfed\b|budget|sanction/i, nw=M.nw.filter(q=>kw.test(q.title||'')).slice(0,4);
    return {L,tot,ext,nw,rev:M.m.rev,at:M.m.at,res:(M.m.results||[]).slice(0,5)}; }

  /* ---------- indicators ---------- */
  const ema=(a,n)=>{ const k=2/(n+1); let e=null; return a.map(v=>e=e==null?v:v*k+e*(1-k)); };
  function rsi(c,n){ n=n||14; if(c.length<n+1) return null; let G=0,L=0; for(let i=1;i<=n;i++){ const x=c[i]-c[i-1]; if(x>0) G+=x; else L-=x; } G/=n; L/=n;
    for(let i=n+1;i<c.length;i++){ const x=c[i]-c[i-1]; G=(G*(n-1)+Math.max(x,0))/n; L=(L*(n-1)+Math.max(-x,0))/n; } return L===0?100:100-100/(1+G/L); }
  const trs=B=>B.map((b,i)=>i?Math.max(b.h-b.l,Math.abs(b.h-B[i-1].c),Math.abs(b.l-B[i-1].c)):b.h-b.l);
  function atr(B,n){ n=n||14; const T=trs(B); if(T.length<n+1) return null; let a=T.slice(1,n+1).reduce((s,x)=>s+x,0)/n; for(let i=n+1;i<T.length;i++) a=(a*(n-1)+T[i])/n; return a; }
  function supertrend(B,n,f){ n=n||10; f=f||3; const T=trs(B); let a=null,fu=null,fl=null,dir=1,line=null;
    for(let i=0;i<B.length;i++){ a=i<n?(a==null?T[i]:(a*i+T[i])/(i+1)):(a*(n-1)+T[i])/n; const hl=(B[i].h+B[i].l)/2, bu=hl+f*a, bl=hl-f*a;
      if(i===0){ fu=bu; fl=bl; continue; } fu=(bu<fu||B[i-1].c>fu)?bu:fu; fl=(bl>fl||B[i-1].c<fl)?bl:fl;
      if(dir===1&&B[i].c<fl) dir=-1; else if(dir===-1&&B[i].c>fu) dir=1; line=dir===1?fl:fu; }
    return {dir,line}; }
  const piv=b=>{ const P=(b.h+b.l+b.c)/3, bc=(b.h+b.l)/2, tc=2*P-bc; return {P,R1:2*P-b.l,S1:2*P-b.h,R2:P+(b.h-b.l),S2:P-(b.h-b.l),R3:b.h+2*(P-b.l),S3:b.l-2*(b.h-P),TC:Math.max(bc,tc),BC:Math.min(bc,tc)}; };
  const monday=d=>{ const t=new Date(d+'T00:00:00Z'), w=(t.getUTCDay()+6)%7; return new Date(t.getTime()-w*864e5).toISOString().slice(0,10); };
  function niceStep(x){ const S=[0.05,0.1,0.2,0.25,0.5,1,2,2.5,5,10,20,25,50,100,200,250,500]; return S.find(s=>s>=x)||500; }
  /* volume profile: each 5-min bar's volume spread evenly over the price steps it traded */
  function profile(M,cmp){ if(!M.length) return null; const step=niceStep(cmp*0.0015), lo=Math.floor(Math.min(...M.map(b=>b.l))/step)*step, n=Math.round((Math.max(...M.map(b=>b.h))-lo)/step)+1;
    if(n<2||n>4000) return null; const V=new Array(n).fill(0);
    M.forEach(b=>{ const i0=Math.max(0,Math.round((b.l-lo)/step)), i1=Math.min(n-1,Math.round((b.h-lo)/step)), k=i1-i0+1; for(let i=i0;i<=i1;i++) V[i]+=b.v/k; });
    const tot=V.reduce((s,x)=>s+x,0); if(!tot) return null; let poc=0; V.forEach((x,i)=>{ if(x>V[poc]) poc=i; });
    let a=poc,b=poc,acc=V[poc]; while(acc<tot*0.7&&(a>0||b<n-1)){ const dn=a>0?V[a-1]:-1, up=b<n-1?V[b+1]:-1; if(up>=dn){ b++; acc+=V[b]; } else { a--; acc+=V[a]; } }
    const hv=[]; for(let i=2;i<n-2;i++){ if(Math.abs(i-poc)<4) continue; if(V[i]>=0.55*V[poc]&&V[i]>=V[i-1]&&V[i]>=V[i+1]&&V[i]>=V[i-2]&&V[i]>=V[i+2]) hv.push(i); }
    hv.sort((x,y)=>V[y]-V[x]);
    return {lo,step,V,poc:lo+poc*step,vah:lo+b*step,val:lo+a*step,hvn:hv.slice(0,3).map(i=>lo+i*step),tot}; }

  /* ---------- analysis ---------- */
  function analyse(R,side,ord,ent){
    const B=R.B.slice(); if(B.length<40) throw new Error('not enough price history for '+R.sym+' on NSE - check the NSE code (e.g. APOLLO, RELIANCE)');
    const Q=R.Q, now=Date.now(), today=isoI(), m=minsI();
    if(Q){ const qt=num(Q[7])?(Q[7]>1e12?Q[7]:Q[7]*1000):now, qd=isoI(qt), L=B[B.length-1];
      if(L.d===qd){ L.c=Q[0]; if(Q[3]>0) L.h=Math.max(L.h,Q[3]); if(Q[4]>0) L.l=Math.min(L.l,Q[4]); if(Q[2]>0) L.o=Q[2]; if(Q[5]>0) L.v=Math.max(L.v,Q[5]); }
      else if(qd>L.d&&Q[2]>0) B.push({d:qd,o:Q[2],h:Math.max(Q[3]||0,Q[0]),l:Math.min(Q[4]||Q[0],Q[0]),c:Q[0],v:Q[5]||0}); }
    const n=B.length, T=B[n-1], live=T.d===today&&tradingDay()&&m>=555&&m<930;
    const pb=live?B[n-2]:T, cmp=T.c, prevC=Q&&Q[1]>0&&T.d===today?Q[1]:B[n-2].c, dayPct=pct(cmp,prevC);
    const C=B.map(b=>b.c), e9=ema(C,9), e21=ema(C,21), e50=ema(C,50), e200=n>=200?ema(C,200):null, R14=rsi(C,14), A=atr(B,14), ST=supertrend(B);
    const mac=ema(C,12).map((v,i)=>v-ema(C,26)[i]), sig=ema(mac,9), hist=mac.map((v,i)=>v-sig[i]);
    const P=piv(pb);
    /* weekly pivots from the last completed week */
    const wk={}; B.forEach(b=>{ const k=monday(b.d); (wk[k]=wk[k]||[]).push(b); }); const wks=Object.keys(wk).sort();
    const doneW=(!live&&ist().getUTCDay()!==1&&new Date(T.d+'T00:00:00Z').getUTCDay()===5&&T.d===today)||(!live&&new Date(T.d+'T00:00:00Z').getUTCDay()===5&&T.d<today)?wks[wks.length-1]:wks[wks.length-2];
    const WB=doneW&&wk[doneW], WP=WB?piv({h:Math.max(...WB.map(b=>b.h)),l:Math.min(...WB.map(b=>b.l)),c:WB[WB.length-1].c}):null;
    /* 20-day box, swing points, 52-week */
    const L20=B.slice(n-21,n-1), hi20=Math.max(...L20.map(b=>b.h)), lo20=Math.min(...L20.map(b=>b.l));
    const sw=[]; for(let i=Math.max(3,n-80);i<n-3;i++){ const h=B[i].h, l=B[i].l, nb=[B[i-3],B[i-2],B[i-1],B[i+1],B[i+2],B[i+3]];
      if(nb.every(x=>x.h<h)) sw.push({p:h,k:'Swing high '+B[i].d.slice(8)+'-'+B[i].d.slice(5,7)}); if(nb.every(x=>x.l>l)) sw.push({p:l,k:'Swing low '+B[i].d.slice(8)+'-'+B[i].d.slice(5,7)}); }
    const y52=B.slice(-250), h52=Math.max(...y52.map(b=>b.h)), l52=Math.min(...y52.map(b=>b.l));
    /* ---- volume footprint ---- */
    const M=R.M, sess=M.filter(b=>b.d===T.d), days=[...new Set(M.map(b=>b.d))].slice(-5), M5=M.filter(b=>days.indexOf(b.d)>=0);
    const FP={ok:sess.length>=3};
    if(FP.ok){ let pv=0,vv=0,up=0,dn=0; sess.forEach(b=>{ const tp=(b.h+b.l+b.c)/3; pv+=tp*b.v; vv+=b.v; if(b.c>b.o) up+=b.v; else if(b.c<b.o) dn+=b.v; else { up+=b.v/2; dn+=b.v/2; } });
      FP.vwap=vv?pv/vv:null; FP.buy=up+dn?up/(up+dn)*100:null;
      const lastH=sess.slice(-12); let u2=0,d2=0; lastH.forEach(b=>{ if(b.c>b.o) u2+=b.v; else if(b.c<b.o) d2+=b.v; }); FP.buyHr=u2+d2?u2/(u2+d2)*100:null;
      let ih=0,il=0; sess.forEach((b,i)=>{ if(b.h>sess[ih].h) ih=i; if(b.l<sess[il].l) il=i; });
      const aft=(i)=>{ const S=sess.slice(i+1); let a=0,b2=0; S.forEach(x=>{ if(x.c>x.o) a+=x.v; else if(x.c<x.o) b2+=x.v; }); return {n:S.length,buy:a+b2?a/(a+b2)*100:null,vol:S.reduce((s,x)=>s+x.v,0)}; };
      const tm=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0');
      FP.hi={p:Math.max(T.h,sess[ih].h),t:tm(sess[ih].m),v:sess[ih].v,a:aft(ih)}; FP.lo={p:Math.min(T.l,sess[il].l),t:tm(sess[il].m),v:sess[il].v,a:aft(il)};
      FP.avgBar=vv/sess.length; FP.or={h:Math.max(...sess.slice(0,3).map(b=>b.h)),l:Math.min(...sess.slice(0,3).map(b=>b.l))}; }
    const avg20=(live||T.d===today?B.slice(n-21,n-1):B.slice(n-20)).reduce((s,b)=>s+b.v,0)/20, vol=Math.max(T.v||0,FP.ok?sess.reduce((s,b)=>s+b.v,0):0);
    const CUR=[[0,0],[15,.09],[30,.17],[60,.28],[120,.43],[180,.55],[240,.67],[300,.8],[345,.9],[375,1]];
    const share=x=>{ for(let i=1;i<CUR.length;i++) if(x<=CUR[i][0]){ const a=CUR[i-1],b=CUR[i]; return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]); } return 1; };
    FP.vol=vol; FP.avg20=avg20; FP.rel=avg20?vol/avg20:null; FP.pace=live&&avg20?vol/(avg20*Math.max(0.05,share(m-555))):FP.rel;
    let acc=0,dis=0; for(let i=n-10;i<n;i++){ const a20=B.slice(Math.max(0,i-20),i).reduce((s,b)=>s+b.v,0)/Math.min(20,i), ch=pct(B[i].c,B[i-1].c); if(B[i].v>a20*1.1){ if(ch>0.3) acc++; else if(ch<-0.3) dis++; } }
    FP.acc=acc; FP.dis=dis; FP.pf=profile(M5,cmp); FP.days=days.length; FP.dp=R.SS&&R.SS.dp;
    /* ---- F&O ---- */
    const E=R.FE&&R.FE.stocks&&R.FE.stocks[R.sym], LV=R.FL&&R.FL.stocks&&R.FL.stocks[R.sym];
    let F=null; if(E||LV){ F=Object.assign({},E||{}); if(LV) Object.keys(LV).forEach(k=>{ const v=LV[k]; if(v==null||v==='NO OPTIONS DATA'||v==='NO FUTURES DATA') return; F[k]=v; });
      if(LV&&LV.opt==='NO OPTIONS DATA'&&E){ F.opt=E.opt; F.opt_bias=E.opt_bias; F.pcr=E.pcr; F.ce_wall=E.ce_wall; F.pe_wall=E.pe_wall; F.optEOD=1; }
      F.src=LV?'live · office PC '+new Date(R.FL.at).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Kolkata'}):'end of day '+(R.FE&&R.FE.date||''); F.E=E; }
    /* ---- levels: every source votes for a price; prices within ~0.35% (or 0.15 ATR) merge into one level ---- */
    const Lv=[], add=(p,k,w)=>{ if(num(p)&&p>0&&Math.abs(p/cmp-1)<0.12) Lv.push({p,k,w}); };
    const sn=live?'':' (next session)';
    add(P.P,'Pivot'+sn,2); add(P.R1,'R1'+sn,2); add(P.S1,'S1'+sn,2); add(P.R2,'R2'+sn,1.5); add(P.S2,'S2'+sn,1.5); add(P.R3,'R3',1); add(P.S3,'S3',1); add(P.TC,'CPR top',1); add(P.BC,'CPR bottom',1);
    if(WP){ add(WP.P,'Weekly pivot',2); add(WP.R1,'Weekly R1',2); add(WP.S1,'Weekly S1',2); }
    add(pb.h,(live?'Prev day high':'Day high'),2); add(pb.l,(live?'Prev day low':'Day low'),2);
    if(live){ add(T.h,'Today high',1.5); add(T.l,'Today low',1.5); }
    if(FP.vwap) add(FP.vwap,live?'VWAP (today)':'VWAP (last session)',live?2:1.5);
    if(FP.pf){ add(FP.pf.poc,'Volume POC '+FP.days+'D',2.5); add(FP.pf.vah,'Value area high',1.5); add(FP.pf.val,'Value area low',1.5); FP.pf.hvn.forEach(p=>add(p,'High-volume node',1.5)); }
    add(hi20,'20-day high',1.5); add(lo20,'20-day low',1.5); add(e21[n-1],'EMA 21',1); add(e50[n-1],'EMA 50',1.5); if(e200) add(e200[n-1],'EMA 200',2);
    sw.forEach(s=>add(s.p,s.k,1.5)); add(h52,'52-week high',1.5); add(l52,'52-week low',1.5);
    if(F){ add(F.ce_wall,'Call wall (OI)',2.5); add(F.pe_wall,'Put wall (OI)',2.5); }
    Lv.sort((a,b)=>a.p-b.p); const tol=Math.max(cmp*0.0025,(A||0)*0.08), CL=[];   /* a level spans at most tol from its lowest price (no chaining across a wide band) */
    Lv.forEach(x=>{ const c=CL[CL.length-1]; if(c&&x.p-c.lo<=tol){ c.sw+=x.w; c.sp+=x.p*x.w; c.k.push(x.k); } else CL.push({sw:x.w,sp:x.p*x.w,lo:x.p,k:[x.k]}); });
    CL.forEach(c=>{ c.p=tk(c.sp/c.sw); c.k=[...new Set(c.k)]; c.st=c.sw>=5?3:c.sw>=3?2:1; });
    const gap=cmp*0.0015, RES=CL.filter(c=>c.p>cmp+gap).sort((a,b)=>a.p-b.p), SUP=CL.filter(c=>c.p<cmp-gap).sort((a,b)=>b.p-a.p);
    /* ---- direction: weighted votes ---- */
    const V=[], vote=(k,r,v,w)=>V.push({k,r,v,w});
    if(FP.vwap) vote(live?'Price Vs VWAP':'Close Vs Last VWAP',fx(cmp)+' vs '+fx(FP.vwap),Math.abs(pct(cmp,FP.vwap))<0.1?0:cmp>FP.vwap?1:-1,1.5);
    vote('Price Vs CPR'+sn,'CPR '+fx(P.BC)+' – '+fx(P.TC),live?(cmp>P.TC?1:cmp<P.BC?-1:0):(cmp>P.P?1:-1),1);
    vote('EMA 9 / 21',fx(e9[n-1])+' / '+fx(e21[n-1]),e9[n-1]>e21[n-1]?1:-1,1);
    vote('Price Vs EMA 50',fx(e50[n-1]),cmp>e50[n-1]?1:-1,1);
    if(e200) vote('Price Vs EMA 200',fx(e200[n-1]),cmp>e200[n-1]?1:-1,1);
    vote('Supertrend (10, 3)',(ST.dir>0?'up · stop ':'down · cap ')+fx(ST.line),ST.dir,1.5);
    if(num(R14)) vote('RSI 14',R14.toFixed(1),R14>55?1:R14<45?-1:0,1);
    vote('MACD Histogram',fx(hist[n-1])+(hist[n-1]>hist[n-2]?' rising':' falling'),hist[n-1]>0&&hist[n-1]>hist[n-2]?1:hist[n-1]<0&&hist[n-1]<hist[n-2]?-1:0,0.75);
    if(num(FP.buy)) vote('Buy / Sell Volume (5-min)',FP.buy.toFixed(0)+'% buying'+(num(FP.buyHr)?' · last hour '+FP.buyHr.toFixed(0)+'%':''),FP.buy>=58?1:FP.buy<=42?-1:0,1.5);
    if(num(FP.pace)&&num(dayPct)) vote('Volume Confirms Move',FP.pace.toFixed(2)+'× normal · day '+pc(dayPct),FP.pace>=1.3?(dayPct>0.5?1:dayPct<-0.5?-1:0):0,1);
    vote('Accumulation / Distribution Days (10D)',acc+' up on volume · '+dis+' down on volume',acc-dis>=2?1:dis-acc>=2?-1:0,1);
    if(FP.pf) vote('Price Vs '+FP.days+'-Day Value Area',fx(FP.pf.val)+' – '+fx(FP.pf.vah),cmp>FP.pf.vah?1:cmp<FP.pf.val?-1:0,1);
    if(F){ vote('Futures Build-Up',(F.fut||'–').toLowerCase()+(num(F.oi_chg_pct)?' · OI '+pc(F.oi_chg_pct):''),Math.sign(F.fut_bias||0),2); vote('Options Build-Up',(F.opt||'–').toLowerCase(),Math.sign(F.opt_bias||0),1); }
    const W=V.reduce((s,x)=>s+x.w,0), sc=W?Math.round(V.reduce((s,x)=>s+x.v*x.w,0)/W*100):0;
    const bias=sc>=35?['Strong Up','⬆⬆','g']:sc>=12?['Up','⬆','g']:sc<=-35?['Strong Down','⬇⬇','r']:sc<=-12?['Down','⬇','r']:['Sideways','↔','a'];
    /* ---- expected move ---- */
    const left=live?Math.max(0,(930-m)/375):1, tH=live?T.h:null, tL=live?T.l:null;
    const todayHi=live?cmp+Math.min(Math.max(0,tL+A-cmp),A*0.6*Math.sqrt(left)):null, todayLo=live?cmp-Math.min(Math.max(0,cmp-(tH-A)),A*0.6*Math.sqrt(left)):null;
    const k2=x=>x>=12?1.3:x>-12?0.8:0.45, nxtHi=cmp+A*k2(sc), nxtLo=cmp-A*k2(-sc);
    /* ---- stops and targets for each side ---- */
    function plan(dir){ const S=dir>0?SUP:RES, Rr=dir>0?RES:SUP; let s1=S[0], st=s1?s1.p-dir*0.15*A:cmp-dir*A, note='';
      if(s1&&Math.abs(cmp-st)<0.25*A&&S[1]){ st=S[1].p-dir*0.15*A; }
      if(Math.abs(cmp-st)>1.2*A){ st=cmp-dir*A; note='1 ATR stop (the next level is deeper)'; }
      let t=Rr.filter(c=>Math.abs(c.p/cmp-1)>=0.003); const T1=t[0]?t[0].p:cmp+dir*A, T2=t[1]?t[1].p:cmp+dir*1.8*A;
      return {st:tk(st),T1,T2,note,s1,r1:t[0]}; }
    const PL=plan(1), PS=plan(-1);
    /* ---- verdict ---- */
    const dirPos=side==='L'?1:side==='S'?-1:0, al=dirPos*sc, X={};
    const rTxt=(c)=>c?fx(c.p)+' ('+c.k.slice(0,2).join(', ')+')':'–';
    if(dirPos){ const Pp=dirPos>0?PL:PS, word=dirPos>0?['Sell','sell','rest of the holding']:['Buy back','buy back','rest of the short'];
      if(al<=-12){ const bounce=dirPos>0?(FP.vwap&&FP.vwap>cmp&&FP.vwap<cmp+0.6*A?FP.vwap:(RES[0]&&RES[0].p<cmp+0.6*A?RES[0].p:null)):(FP.vwap&&FP.vwap<cmp&&FP.vwap>cmp-0.6*A?FP.vwap:(SUP[0]&&SUP[0].p>cmp-0.6*A?SUP[0].p:null));
        X.v='EXIT'; X.c='r'; X.h=(al<=-35?word[0]+' the '+word[2]+' now at CMP '+fx(cmp):word[0]+' the '+word[2]+' at CMP '+fx(cmp)+(bounce?' or on a bounce to '+fx(tk(bounce)):''));
        X.s='The '+bias[0].toLowerCase()+' bias (score '+sc+') stands against your position. Next '+(dirPos>0?'support':'resistance')+' '+rTxt(dirPos>0?SUP[0]:RES[0])+(dirPos>0?SUP[1]:RES[1]?', then '+rTxt(dirPos>0?SUP[1]:RES[1]):'')+'. Re-enter only on a 15-min close '+(dirPos>0?'above ':'below ')+fx(dirPos>0?(RES[0]?RES[0].p:cmp+A/2):(SUP[0]?SUP[0].p:cmp-A/2))+'.'; }
      else if(al<12){ X.v='HOLD WITH TIGHT STOP'; X.c='a'; X.h='Stay only while '+(dirPos>0?'above ':'below ')+fx(Pp.st)+' (15-min close) · book 50% near '+fx(Pp.T1);
        X.s='No clear side (score '+sc+'). Range '+fx(SUP[0]?SUP[0].p:null)+' – '+fx(RES[0]?RES[0].p:null)+'; a break of '+fx(Pp.st)+' is the exit signal.'; }
      else { X.v='STAY'; X.c='g'; X.h='Stay · trail stop to '+fx(Pp.st)+' · T1 '+fx(Pp.T1)+' (today / 1-2 sessions) · T2 '+fx(Pp.T2)+' (2-5 sessions)';
        X.s='The '+bias[0].toLowerCase()+' bias (score '+sc+') is with you.'+((dirPos>0&&R14>=75)||(dirPos<0&&R14<=25)?' RSI '+R14.toFixed(0)+' is stretched: book part near '+fx(Pp.T1)+'.':''); }
      if(num(ent)&&ent>0){ const pnl=dirPos*pct(cmp,ent); X.pnl=pnl; if(pnl>=1&&X.v!=='EXIT'){ const cs=dirPos>0?Math.max(Pp.st,ent):Math.min(Pp.st,ent); if(cs!==Pp.st) X.h+=' · move stop to cost '+fx(ent); } } }
    else { if(sc>=12){ X.v='BUY ON DIP / ABOVE'; X.c='g'; X.h='Buy near '+fx(SUP[0]?SUP[0].p:cmp)+' or above '+fx(RES[0]?RES[0].p:cmp)+' · stop '+fx(PL.st)+' · T1 '+fx(PL.T1)+' · T2 '+fx(PL.T2); }
      else if(sc<=-12){ X.v='SELL ON RISE / BELOW'; X.c='r'; X.h='Sell near '+fx(RES[0]?RES[0].p:cmp)+' or below '+fx(SUP[0]?SUP[0].p:cmp)+' · stop '+fx(PS.st)+' · T1 '+fx(PS.T1)+' · T2 '+fx(PS.T2); }
      else { X.v='WAIT · NO CALL AT CMP'; X.c='a'; X.h='Buy only above '+fx(RES[0]?RES[0].p:cmp)+' · sell only below '+fx(SUP[0]?SUP[0].p:cmp); }
      X.s='Fresh view, no position (score '+sc+').'; }
    /* ---- pending order: will it fill? ---- */
    let O=null; if(num(ord)&&ord>0){ const up=ord>cmp, need=pct(ord,cmp), ali=up?sc:-sc;
      const reachT=live?(up?ord<=todayHi:ord>=todayLo):null, reachN=up?ord<=nxtHi:ord>=nxtLo;
      const lab=r=>r==null?'–':r&&ali>=12?'Likely':r&&ali>-12?'Possible':'Unlikely';
      const between=(up?RES.filter(c=>c.p<ord-gap):SUP.filter(c=>c.p>ord+gap)), best=between.length?between[between.length-1]:null;
      let alt=best?best.p:(FP.vwap&&(up?FP.vwap>cmp&&FP.vwap<ord:FP.vwap<cmp&&FP.vwap>ord)?tk(FP.vwap):null);
      const ab=Math.abs(ord/cmp-1)<0.0005, lt=lab(reachT), ln=lab(reachN);
      let act;
      if(ab) act='Order price is at CMP - it should fill now.';
      else if(live&&lt==='Unlikely'&&ln!=='Unlikely'&&ali>-12) act='Unlikely before 15:30, '+ln.toLowerCase()+' in the next 1-2 sessions: carry part of the order at '+fx(ord)+' and '+(up?'sell':'buy')+' the rest at '+(alt?fx(alt):'CMP '+fx(cmp))+(alt?'':' (no level left in between)')+'.';
      else if((live?lt:ln)==='Likely') act='Keep the order at '+fx(ord)+'.';
      else if((live?lt:ln)==='Possible') act='Keep part at '+fx(ord)+'; modify the rest to '+(alt?fx(alt):'CMP '+fx(cmp))+'.';
      else act=(ali<=-35?'Unlikely to come back: '+(up?'sell':'buy')+' the rest at CMP '+fx(cmp)+' now':'Modify the rest to '+(alt?fx(alt):'CMP '+fx(cmp)))+(alt&&ali>-35?' (nearest '+(up?'resistance':'support')+' it can still reach)':'')+'.';
      O={ord,up,need,lt,ln,alt,act,tH:live?(up?todayHi:todayLo):null,nH:up?nxtHi:nxtLo}; }
    /* ---- desired exit price (23 Dec 2026, Joshi: the Order Price box became "Desired Exit Price" after Entry; the advisor badge says
       whether it looks reachable, in what time frame, what trigger it needs, and the weak-below / strong-above levels with the market now) ---- */
    const MK={n:R.MK&&R.MK.n?{p:R.MK.n[0],c:pct(R.MK.n[0],R.MK.n[1])}:null,vx:R.MK&&R.MK.vx?R.MK.vx[0]:null};
    let DX=null; if(num(ord)&&ord>0){ const up=ord>cmp, k=A?Math.abs(ord-cmp)/A:null, ali=up?sc:-sc, ab=Math.abs(ord/cmp-1)<0.0005;
      const way=up?RES.filter(c=>c.p<ord-gap):SUP.filter(c=>c.p>ord+gap), big=way.filter(c=>c.st>=2);
      const wall=F&&(up?num(F.ce_wall)&&F.ce_wall>cmp&&F.ce_wall<ord:num(F.pe_wall)&&F.pe_wall<cmp&&F.pe_wall>ord)?(up?F.ce_wall:F.pe_wall):null;
      const reachT=live&&(up?ord<=todayHi:ord>=todayLo), reachN=up?ord<=nxtHi:ord>=nxtLo, beyond=up?ord>h52:ord<l52;
      const rate=ali>=35?0.7:ali>=12?0.55:ali>-12?0.35:0.2, ses=num(k)?Math.max(1,Math.ceil(k/rate)):null;   /* net ATR covered per session in the move's direction */
      const tf=ab?'Now - it is at CMP':reachT?'Today, till 15:30':reachN?'1-2 sessions':ses<=5?'2-5 sessions (short swing)':ses<=15?'1-3 weeks (swing)':'Over 3 weeks (positional)';
      const mAg=MK.n&&num(MK.n.c)&&(up?MK.n.c<=-0.5:MK.n.c>=0.5);
      let v; if(ab) v='At CMP'; else if(ali<=-35&&!reachT) v='Unlikely Now'; else if(reachT||reachN) v=ali>-12?'Reachable':'Stretch';
      else if(ali>=12&&k<=4&&big.length<=1&&!beyond) v='Reachable'; else if(ali>-12&&k<=6) v='Stretch'; else v='Unlikely Now';
      if(v==='Reachable'&&mAg&&!reachT) v='Stretch';
      const key=way.reduce((b,c)=>!b||c.st>b.st?c:b,null),   /* the strongest level in the way (nearest on a tie) */
         cw=up?'above ':'below ', TG=[];
      if(!ab){ TG.push(key?'15-min close '+cw+fx(key.p)+' ('+key.k.slice(0,2).join(' · ')+')':'No level in the way - momentum alone');
        if(ali<12) TG.push('bias turning '+(up?'up':'down')+' (score now '+sc+')');
        if(num(FP.pace)&&FP.pace<1.3) TG.push('volume ≥ 1.3× normal (now '+FP.pace.toFixed(2)+'×)');
        if(wall) TG.push((up?'call':'put')+' writers at '+fx(wall)+' giving way');
        if(beyond) TG.push('a new 52-week '+(up?'high (above ':'low (below ')+fx(up?h52:l52)+')');
        if(mAg) TG.push('Nifty steadying (now '+pc(MK.n.c)+')'); }
      DX={ord,up,k,need:pct(ord,cmp),v,tf,trig:TG,way,big,wall,ses,stop:side==='L'&&!up||side==='S'&&up}; }
    /* ---- cautions (never block, only warn) ---- */
    const N=[];
    if(num(FP.pace)&&FP.pace<0.7) N.push('Volume '+FP.pace.toFixed(2)+'× normal - the move lacks conviction; avoid adding.');
    if(num(FP.pace)&&FP.pace>=2) N.push('Volume '+FP.pace.toFixed(2)+'× normal - big hands are active today; respect the side of the move.');
    if(FP.ok&&live&&FP.hi&&FP.hi.a.n>=3&&FP.hi.a.buy!=null&&FP.hi.a.buy<45&&cmp<FP.hi.p*0.995) N.push('Rejected from the day high '+fx(FP.hi.p)+' at '+FP.hi.t+': '+(100-FP.hi.a.buy).toFixed(0)+'% of the volume since then was selling.');
    if(FP.ok&&live&&FP.lo&&FP.lo.a.n>=3&&FP.lo.a.buy!=null&&FP.lo.a.buy>55&&cmp>FP.lo.p*1.005) N.push('Bought from the day low '+fx(FP.lo.p)+' at '+FP.lo.t+': '+FP.lo.a.buy.toFixed(0)+'% of the volume since then was buying.');
    if(F&&F.ce_wall&&F.ce_wall>cmp&&F.ce_wall<cmp*1.015) N.push('Call writers sit at '+fx(F.ce_wall)+' - upside may stall there.');
    if(F&&F.pe_wall&&F.pe_wall<cmp&&F.pe_wall>cmp*0.985) N.push('Put writers defend '+fx(F.pe_wall)+' - a fall may stall there.');
    if(F&&dirPos>0&&F.ok_buy===false) N.push('F&O stands against a BUY ('+esc(F.label||F.fut)+').'); if(F&&dirPos<0&&F.ok_sell===false) N.push('F&O stands against a SELL ('+esc(F.label||F.fut)+').');
    if(num(R14)&&R14>=75) N.push('RSI '+R14.toFixed(0)+' - overbought; fresh buying is chasing.'); if(num(R14)&&R14<=25) N.push('RSI '+R14.toFixed(0)+' - oversold; fresh selling is chasing.');
    if(num(FP.dp)) N.push('Delivery '+FP.dp.toFixed(1)+'% on '+(R.ssDate||'the last session')+(FP.dp>=55?' - genuine holding interest.':FP.dp<30?' - mostly trading volume.':'.'));
    if(!FP.ok) N.push('5-minute data missing - intraday footprint (VWAP, buy / sell volume) not available.');
    if(!F) N.push('Not in F&O - cash segment only; no OI / Call-Put build-up.');
    if(!R.Q) N.push('Live quote not received - CMP is the last bar of the price history.');
    return {Bars:B,DX,MK,sym:R.sym,cmp,dayPct,prevC,T,live,P,WP,A,R14,ST,e9:e9[n-1],e21:e21[n-1],e50:e50[n-1],e200:e200?e200[n-1]:null,FP,F,RES,SUP,V,sc,bias,X,O,N,PL,PS,todayHi,todayLo,nxtHi,nxtLo,pb,side,ent,h52,l52,hi20,lo20,pv:B[n-2],ssDate:R.ssDate,qt:R.Q&&num(R.Q[7])?(R.Q[7]>1e12?R.Q[7]:R.Q[7]*1000):null}; }

  /* ---------- 🎯 Predicted Price & Tenure, checked by X-Ray and Deep Scan (29 Dec 2026, Joshi: "In the instant advisor add predicted price
     and tenure, use X-Ray & Run Deep Scan to justify or disagree with reasons the target price would achieve as per tenure or not").
     Joshi's own app only - not on client links until he says so.
     • Predicted price = the Advisor's own T1 / T2 in the direction of its bias (plus the Desired Exit Price when typed); tenure = ATR distance ÷
       the net ATR a session covers in that direction (0.7 strong bias, 0.55 bias, 0.35 flat, 0.2 against) - the same pace rule as the badge.
     • X-Ray = the Stock Analyst calls engine (calls_engine.js, JCE: confluence score + next-session day call) and the X-Ray trend reading
       (trendData below, copied from jc-stock-analyst xray.js: trend state, where the move can stall, the level that ends the view).
     • Deep Scan = jc-stock-analyst deep.js (JCDeep.analyse): walk-forward-tested 3-session close forecast with calibrated bands. Odds of a
       close beyond the target come from its own backtest residuals (scaled by √(n/3) past 3 sessions, no extra drift); touch odds ≈ 2 × close
       odds (reflection rule). Both engines load from the Stock Analyst site on the first scan and run on the same 2-year daily bars - no extra
       backend calls. */
  const EN='https://ssjs1mu.github.io/jc-stock-analyst/';
  let engP=null;
  function engines(){ if(g.JCE&&g.JCDeep) return Promise.resolve(true); if(engP) return engP;
    const one=f=>new Promise(r=>{ const s=document.createElement('script'); s.src=EN+f+'?d='+isoI(); s.onload=()=>r(true); s.onerror=()=>r(false); document.head.appendChild(s); });
    engP=Promise.all([g.JCE?true:one('calls_engine.js'),g.JCDeep?true:one('deep.js')]).then(()=>!!(g.JCE&&g.JCDeep)); engP.then(ok=>{ if(!ok) engP=null; }); return engP; }
  /* X-Ray trend reading - verbatim from jc-stock-analyst xray.js trendData (so the Advisor and the X-Ray never disagree) */
  const f2=(v,d)=>fx(v,d==null?2:d), sg=(v,d)=>num(v)?(v>=0?'+':'')+v.toFixed(d==null?2:d):'–';
  function trendData(d) {
    const H = d.hist, n = H.length, I = d.I || {}, x = d.x, cmp = d.cmp, atr = num(x.atr) ? x.atr : cmp * 0.015, e20 = x.e20, e50 = x.e50, e200 = x.e200;
    if (n < 40) return null;
    const K = 3, lo0 = Math.max(K, n - 140), sw = [];
    for (let i = lo0; i < n - K; i++) { let hi = true, lw = true; for (let j = 1; j <= K; j++) { if (H[i].h <= H[i - j].h || H[i].h <= H[i + j].h) hi = false; if (H[i].l >= H[i - j].l || H[i].l >= H[i + j].l) lw = false; } if (hi) sw.push({ i, t: 'H', p: H[i].h }); if (lw) sw.push({ i, t: 'L', p: H[i].l }); }
    const sH = sw.filter((s) => s.t === 'H'), sL = sw.filter((s) => s.t === 'L'), lastH = sH[sH.length - 1], prevH = sH[sH.length - 2], lastL = sL[sL.length - 1], prevL = sL[sL.length - 2];
    const up = cmp > e20 && e20 > e50, dn = cmp < e20 && e20 < e50, belowSlow = cmp < e50 && !(cmp > e20);
    const hh = !!(lastH && prevH && lastH.p > prevH.p), hl = !!(lastL && prevL && lastL.p > prevL.p), lh = !!(lastH && prevH && lastH.p < prevH.p), ll = !!(lastL && prevL && lastL.p < prevL.p);
    // volume: average on up days vs down days, last 20 sessions
    let uv = 0, dv = 0, un = 0, dnn = 0; for (let i = n - 20; i < n; i++) { const b = H[i], pc = H[i - 1].c, v = b.v || 0; if (b.c >= pc) { uv += v; un++; } else { dv += v; dnn++; } }
    const vr = un && dnn && dv ? (uv / un) / (dv / dnn) : null;
    const s20 = H.slice(-20), hi20 = Math.max(...s20.map((b) => b.h)), lo20 = Math.min(...s20.map((b) => b.l)), rangePct = (hi20 - lo20) / ((hi20 + lo20) / 2) * 100;
    const l10 = Math.min(...H.slice(-10).map((b) => b.l)), lp10 = Math.min(...H.slice(-20, -10).map((b) => b.l)), h10 = Math.max(...H.slice(-10).map((b) => b.h)), hp10 = Math.max(...H.slice(-20, -10).map((b) => b.h));
    const stretch = (cmp - e20) / atr, rsi = x.rsi, e20s = I.e20 ? I.e20[n - 1] - I.e20[n - 6] : 0;
    // last down-leg (for bounce size) and last up-leg (for pull-back size)
    const w60 = H.slice(-120), iH = w60.reduce((m, b, i) => (b.h >= w60[m].h ? i : m), 0), Hleg = w60[iH].h; let Lleg = Infinity, iL = -1; for (let i = iH; i < w60.length; i++) if (w60[i].l < Lleg) { Lleg = w60[i].l; iL = i; }
    const bounce = iL > iH && Hleg > Lleg && (Hleg - Lleg) / Hleg > 0.08 ? (cmp - Lleg) / (Hleg - Lleg) : null;
    const iL2 = w60.reduce((m, b, i) => (b.l <= w60[m].l ? i : m), 0), Lleg2 = w60[iL2].l; let Hleg2 = -Infinity, iH2 = -1; for (let i = iL2; i < w60.length; i++) if (w60[i].h > Hleg2) { Hleg2 = w60[i].h; iH2 = i; }
    const pull = iH2 > iL2 && Hleg2 > Lleg2 && (Hleg2 - Lleg2) / Lleg2 > 0.08 ? (Hleg2 - cmp) / (Hleg2 - Lleg2) : null;
    // RSI divergence on the last two swing points
    let div = null; if (I.rsi && lastH && prevH && lastH.p > prevH.p && num(I.rsi[lastH.i]) && num(I.rsi[prevH.i]) && I.rsi[lastH.i] < I.rsi[prevH.i] - 2) div = 'bear'; else if (I.rsi && lastL && prevL && lastL.p < prevL.p && num(I.rsi[lastL.i]) && num(I.rsi[prevL.i]) && I.rsi[lastL.i] > I.rsi[prevL.i] + 2) div = 'bull';
    const ev = [], T = { H, sw, lastH, prevH, lastL, prevL, vr, rangePct, stretch, bounce, pull, div, atr };
    let state, tone, kind; // kind: up | down | side
    // bigger picture: a bounce inside a larger fall (price under a falling 200-day average, last leg down not yet recovered) is still a down-trend until proven otherwise
    const bigDown = num(e200) && cmp < e200 && e50 < e200 && bounce != null && bounce < 0.62;
    const b0 = H.slice(-45, -8), b0hi = Math.max(...b0.map((b) => b.h)), b0lo = Math.min(...b0.map((b) => b.l)), baseW = (b0hi - b0lo) / ((b0hi + b0lo) / 2) * 100;
    const fresh = up && !bigDown && baseW < 16 && cmp > b0hi && vr != null && vr >= 1.1;
    if (dn || (belowSlow && lh) || bigDown) {
      kind = 'down';
      const dead = [vr != null && vr < 0.95, cmp < e20 || e20s < 0, num(rsi) && rsi < 50, lh || (bounce != null && bounce < 0.5)].filter(Boolean).length;
      const acc = [l10 > lp10, rangePct < 12, vr != null && vr > 1.1, cmp > e20, num(rsi) && rsi > 50, !ll].filter(Boolean).length;
      if (acc >= 4 && vr != null && vr > 1.1) { state = 'DOWNTREND → BASE / ACCUMULATION forming'; tone = 'a'; T.type = 'acc'; }
      else if (bounce != null && bounce > 0.12 && dead >= 2) { state = 'DOWNTREND — relief bounce in progress (dead-cat risk)'; tone = 'r'; T.type = 'dead'; }
      else { state = 'DOWNTREND — still falling, no base yet'; tone = 'r'; T.type = 'down'; }
      ev.push(`Lower highs ${lh ? 'yes' : 'no'}, lower lows ${ll ? 'yes' : 'no'}; price ${cmp < e20 ? 'below' : 'above'} a ${e20s < 0 ? 'falling' : 'rising'} 20-day average and ${cmp < e50 ? 'below' : 'above'} the 50-day.`);
      if (bounce != null) ev.push(`The bounce so far has retraced <b>${(bounce * 100).toFixed(0)}%</b> of the last fall (${f2(Hleg)} → ${f2(Lleg)}); dead-cat bounces usually stall below 38–50%.`);
      if (vr != null) ev.push(`Volume on up days is ${vr.toFixed(2)}× the volume on down days over 20 sessions — ${vr < 0.95 ? 'buyers are weaker than sellers (relief-bounce sign)' : vr > 1.1 ? 'buyers are stronger than sellers (accumulation sign)' : 'balanced'}.`);
      ev.push(`Base test: ${acc}/6 accumulation signs (higher 10-day low, tight range, up-volume, above 20-day, RSI>50, no new low) · dead-cat test: ${dead}/4 relief signs.`);
    } else if (up) {
      kind = 'up';
      const dist = [vr != null && vr < 0.9, div === 'bear', stretch > 2.5, num(rsi) && rsi > 72].filter(Boolean).length;
      if (fresh) { state = 'UPTREND — fresh breakout from a base (accumulation-zone breakout)'; tone = 'g'; T.type = 'brk'; }
      else if (dist >= 3) { state = 'UPTREND — topping / distribution risk'; tone = 'r'; T.type = 'top'; }
      else if (stretch > 2.5 || (num(rsi) && rsi > 72)) { state = 'UPTREND — extended (pause or pull-back likely)'; tone = 'a'; T.type = 'ext'; }
      else if (pull != null && pull > 0.12) { state = 'UPTREND — pull-back in progress'; tone = 'g'; T.type = 'pull'; }
      else { state = 'UPTREND — healthy'; tone = 'g'; T.type = 'up'; }
      ev.push(`Higher highs ${hh ? 'yes' : 'no'}, higher lows ${hl ? 'yes' : 'no'}; price ${stretch.toFixed(1)} ATR ${stretch >= 0 ? 'above' : 'below'} the 20-day average${stretch > 2.5 ? ' — stretched' : ''}.`);
      if (fresh) ev.push(`The ~35 sessions before this move were a base only <b>${baseW.toFixed(0)}%</b> wide (${f2(b0lo)} – ${f2(b0hi)}); price has now closed above it with up-day volume ${vr.toFixed(1)}× down-day volume — the signature of an accumulation-zone breakout. It fails if price closes back inside the base (below ${f2(b0hi)}).`);
      if (pull != null) ev.push(`Pull-back from the last high retraced <b>${(pull * 100).toFixed(0)}%</b> of the up-leg (${f2(Lleg2)} → ${f2(Hleg2)}); healthy pull-backs hold above 38–50%.`);
      if (vr != null) ev.push(`Volume on up days is ${vr.toFixed(2)}× the volume on down days — ${vr > 1.1 ? 'accumulation continues' : vr < 0.9 ? 'distribution creeping in' : 'balanced'}${div === 'bear' ? '; RSI is making lower highs while price makes higher highs (bearish divergence)' : ''}.`);
    } else {
      kind = 'side';
      const acc = [rangePct < 12, vr != null && vr > 1.15, cmp > (hi20 + lo20) / 2, l10 > lp10].filter(Boolean).length, dis = [vr != null && vr < 0.87, cmp < (hi20 + lo20) / 2, h10 < hp10].filter(Boolean).length;
      if (acc >= 3) { state = 'SIDEWAYS — accumulation bias (breakout candidate)'; tone = 'g'; T.type = 'acc'; }
      else if (dis >= 2) { state = 'SIDEWAYS — distribution bias (breakdown risk)'; tone = 'r'; T.type = 'dist'; }
      else { state = 'SIDEWAYS — no edge yet'; tone = 'a'; T.type = 'side'; }
      ev.push(`20-day range ${f2(lo20)} – ${f2(hi20)} (${rangePct.toFixed(1)}% wide); price ${cmp > (hi20 + lo20) / 2 ? 'in the upper' : 'in the lower'} half.`);
      if (vr != null) ev.push(`Volume on up days is ${vr.toFixed(2)}× the volume on down days — ${vr > 1.15 ? 'buyers are quietly stronger' : vr < 0.87 ? 'sellers are quietly stronger' : 'balanced'}.`);
    }
    // where this move can stop
    const stops = [];
    if (kind === 'up' || (kind === 'side' && T.type === 'acc')) {
      sH.filter((s) => s.p > cmp * 1.003).forEach((s) => stops.push([s.p, 'Earlier swing high (' + (H[s.i].date || '') + ')']));
      if (lastL && lastH && lastL.i > lastH.i) { const st = sL.filter((s) => s.i < lastH.i).pop(); if (st) { const tg = lastL.p + (lastH.p - st.p); if (tg > cmp) stops.push([tg, 'Measured move (equal to the last up-leg)']); } }
      if (d.hi52 > cmp * 1.003) stops.push([d.hi52, '52-week high']);
      stops.push([e20 + 3 * atr, 'Stretch zone (3 ATR above the 20-day average)']);
    } else if (kind === 'down') {
      sL.filter((s) => s.p < cmp * 0.997).forEach((s) => stops.push([s.p, 'Earlier swing low (' + (H[s.i].date || '') + ')']));
      if (lastH && lastL && lastH.i > lastL.i) { const st = sH.filter((s) => s.i < lastL.i).pop(); if (st) { const tg = lastH.p - (st.p - lastL.p); if (tg < cmp) stops.push([tg, 'Measured move (equal to the last down-leg)']); } }
      if (d.lo52 < cmp * 0.997) stops.push([d.lo52, '52-week low']);
      stops.push([e20 - 3 * atr, 'Stretch zone (3 ATR below the 20-day average)']);
    }
    const ordered = stops.filter((q) => num(q[0]) && q[0] > 0).sort((a, b) => (kind === 'down' ? b[0] - a[0] : a[0] - b[0])).filter((q, i, a) => !i || Math.abs(q[0] - a[i - 1][0]) > 0.35 * atr).slice(0, 4);
    // what a real reversal needs (live checklist)
    const chk = [];
    if (kind === 'down') {
      const rec = lastH ? lastH.p : e50; chk.push(['Closes above the 20-day average', cmp > e20], ['Closes above the last lower high ' + f2(rec), cmp > rec], ['Higher low formed', hl], ['Up-day volume ≥ 1.1× down-day volume', vr != null && vr >= 1.1], ['RSI above 50', num(rsi) && rsi > 50], ['Closes above the 50-day average ' + f2(e50), cmp > e50], ['Breakout-day volume ≥ 1.5× average', num(x.rv) && x.rv >= 1.5]);
      T.invalid = lastH ? lastH.p : e50; T.invalidTxt = 'A close above ' + f2(T.invalid) + ' (the last lower high) on rising volume would end the down-trend; until then rallies are for selling or lightening.';
    } else if (kind === 'up') {
      const hl2 = lastL ? lastL.p : e50; chk.push(['Closes below the 20-day average', cmp < e20], ['Closes below the last higher low ' + f2(hl2), cmp < hl2], ['Lower high formed', lh], ['Down-day volume ≥ 1.1× up-day volume', vr != null && vr > 0 && vr <= 0.9], ['RSI below 50', num(rsi) && rsi < 50], ['Closes below the 50-day average ' + f2(e50), cmp < e50], ['Breakdown-day volume ≥ 1.5× average', num(x.rv) && x.rv >= 1.5 && H[n - 1].c < H[n - 2].c]);
      T.invalid = fresh ? b0hi : hl2; T.invalidTxt = fresh ? 'Breakout fails on a close back below ' + f2(b0hi) + ' (the base high); the trend ends below the last higher low ' + f2(hl2) + '.' : 'A close below ' + f2(hl2) + ' (the last higher low) would break the up-trend; below the 50-day average (' + f2(e50) + ') the trend is clearly over.';
    } else {
      chk.push(['Closes above the range high ' + f2(hi20), cmp > hi20], ['Closes below the range low ' + f2(lo20), cmp < lo20], ['Up-day volume ≥ 1.15× down-day volume (accumulation)', vr != null && vr >= 1.15], ['Breakout-day volume ≥ 1.5× average', num(x.rv) && x.rv >= 1.5]);
      T.invalid = null; T.invalidTxt = 'Direction is decided by a close beyond ' + f2(hi20) + ' (up) or ' + f2(lo20) + ' (down), ideally on 1.5× volume.';
    }
    Object.assign(T, { state, tone, kind, ev, ordered, chk, hi20, lo20 });
    return T;
  }
  const PACE=ali=>ali>=35?0.7:ali>=12?0.55:ali>-12?0.35:0.2;   /* net ATR covered per session in the move's direction (same as the badge) */
  const dm=d=>d?d.slice(8)+'-'+d.slice(5,7):'';
  function tenTxt(n,dates){ const by=dates&&dates[n-1]?' · by '+dmx(dates[n-1]):''; return (n<=1?'1 session':n+' sessions')+(n>=20?' (~'+(n/21).toFixed(1)+' months)':'')+by; }
  const dmx=d=>d?(d.slice(0,4)!==isoI().slice(0,4)?d.slice(8)+'-'+d.slice(5,7)+'-'+d.slice(0,4):dm(d)):'';
  /* 📈 growth model for long tenures: base growth a year = 40% profit (EPS) CAGR + 20% revenue CAGR + 40% price CAGR (3y / 5y average), each
     capped −40% … +60% (results from the Yahoo fundamentals series; price only where they are missing); the log price drifts at ln(1 + base)
     a year with the stock's own 5-year monthly volatility; touch odds by the reflection rule for a drifting random walk. */
  function growthM(L,cmp,days,Phi){
    const M=L&&L.M?L.M.filter(b=>b.c>0):[]; if(M.length<13) return null;
    const cl=M.map(b=>b.c); cl[cl.length-1]=cmp; const nM=cl.length;
    const cg=y=>nM>12*y?Math.pow(cmp/cl[nM-1-12*y],1/y)-1:null, PC={1:cg(1),3:cg(3),5:cg(5),10:cg(10)}, yrs=(nM-1)/12, all=Math.pow(cmp/cl[0],1/yrs)-1;
    const lr=[], s5=cl.slice(-61); for(let i=1;i<s5.length;i++) lr.push(Math.log(s5[i]/s5[i-1]));
    const m0=lr.reduce((s,x)=>s+x,0)/lr.length, sdm=Math.sqrt(lr.reduce((s,x)=>s+(x-m0)*(x-m0),0)/Math.max(1,lr.length-1)), sig=Math.max(0.15,Math.min(0.8,sdm*Math.sqrt(12)));
    let up=0,tot=0; for(let i=Math.max(12,nM-60);i<nM;i++){ tot++; if(cl[i]>cl[i-12]) up++; }
    const F=(L&&L.F)||{}, an=k=>F['annual'+k]||[], qn=k=>F['quarterly'+k]||[];
    const cs=s=>{ if(!s||s.length<2) return null; const a0=s[0], a1=s[s.length-1], y=(Date.parse(a1.d)-Date.parse(a0.d))/(365.25*864e5); if(!(a0.v>0&&a1.v>0)||y<0.9) return null; return {g:Math.pow(a1.v/a0.v,1/y)-1,from:a0.d,to:a1.d,y}; };
    const ce=cs(an('DilutedEPS')), eps=ce||cs(an('NetIncome')), epsK=ce?'EPS':'profit', rev=cs(an('TotalRevenue'));
    const yoy=k=>{ const q=qn(k); if(q.length<5) return null; const l=q[q.length-1], p=q.find(x=>Math.abs((Date.parse(l.d)-Date.parse(x.d))/864e5-365)<25); return p&&p.v>0?{g:l.v/p.v-1,d:l.d}:null; };
    const qp=yoy('NetIncome'), qr=yoy('TotalRevenue'), qe=qn('DilutedEPS'), ae=an('DilutedEPS');
    const ttm=qe.length>=4&&(Date.parse(qe[qe.length-1].d)-Date.parse(qe[qe.length-4].d))/864e5<300?qe.slice(-4).reduce((s,x)=>s+x.v,0):ae.length?ae[ae.length-1].v:null, pe=ttm>0?cmp/ttm:null;
    const cp=v=>Math.max(-0.4,Math.min(0.6,v)), pg=num(PC[3])&&num(PC[5])?(PC[3]+PC[5])/2:num(PC[3])?PC[3]:num(PC[5])?PC[5]:all;
    const parts=[]; if(eps) parts.push([cp(eps.g),0.4,epsK]); if(rev) parts.push([cp(rev.g),0.2,'revenue']); if(num(pg)) parts.push([cp(pg),0.4,'price']);
    const ws=parts.reduce((s,x)=>s+x[1],0), mix=parts.map(x=>Math.round(x[1]/(ws||1)*100)+'% '+x[2]+' CAGR').join(' + '); if(!ws) return null; const gr=parts.reduce((s,x)=>s+x[0]*x[1],0)/ws, mu=Math.log(1+gr), T=days/365.25;
    const tch=(p,TT)=>{ TT=TT==null?T:TT; const b=Math.log(p/cmp), sT=sig*Math.sqrt(TT); if(Math.abs(b)<1e-9) return 0.99; const e=Math.exp(Math.max(-50,Math.min(50,2*mu*b/(sig*sig))));
      const r=b>0?Phi((mu*TT-b)/sT)+e*Phi((-b-mu*TT)/sT):Phi((b-mu*TT)/sT)+e*Phi((b+mu*TT)/sT); return Math.max(0,Math.min(0.99,r)); };
    const qx=z=>cmp*Math.exp(mu*T+z*sig*Math.sqrt(T));
    const f50=d=>{ let lo=cmp, hi=cmp*Math.exp(d>0?Math.max(0,mu*T)+4*sig*Math.sqrt(T):Math.min(0,mu*T)-4*sig*Math.sqrt(T)); for(let i=0;i<60;i++){ const m=(lo+hi)/2; if(tch(m)>=0.5) lo=m; else hi=m; } return (lo+hi)/2; };
    const need=p=>Math.pow(p/cmp,1/T)-1, mFor=p=>{ for(let m=1;m<=120;m++) if(tch(p,m/12)>=0.5) return m; return null; };
    return {PC,all,yrs,sig,up,tot,eps,epsK,rev,qp,qr,pe,ttm,gr,pg,mu,T,tch,qx,f50,need,mFor,res:!!eps,mix}; }
  function xd(a,U){
    const J=g.JCE, DP=g.JCDeep; if(!J||!DP) return {err:'The X-Ray and Deep Scan engines could not load from the Stock Analyst site - press Scan again to retry.'};
    const B=a.Bars, live=a.live, cmp=a.cmp, A=a.A, toT=d=>Math.floor(Date.parse(d+'T15:30:00+05:30')/1000);
    const bar=b=>({t:toT(b.d),date:b.d,o:b.o,h:b.h,l:b.l,c:b.c,v:b.v||0});
    const H=(live?B.slice(0,-1):B).map(bar); if(H.length<80) return {err:'Only '+H.length+' daily sessions - X-Ray and Deep Scan need 80 or more.'};
    /* X-Ray: the calls engine on the last completed session + the trend reading */
    const k=H.length-1, x=J.ctxAt(H,k), I=H._ind, cs=J.scoreDay(x,null); let dp=null; try{ dp=J.dayPlanFor(H,k,{}); }catch(e){}
    const yr=H.slice(-252), T=trendData({hist:H,I,x,cmp,hi52:Math.max(...yr.map(b=>b.h)),lo52:Math.min(...yr.map(b=>b.l))});
    const call=dp&&dp.sides&&dp.sides.length?dp.sides[0]:null;
    /* Deep Scan */
    let dr=null; try{ dr=DP.analyse({sym:a.sym,bars:B.map(bar),livePrice:live?cmp:null,now:new Date()}); }catch(e){ dr={ok:false,error:e.message||String(e)}; }
    const ok=dr&&dr.ok, fc=ok?dr.forecast:null, dates=[], today=isoI();
    { let d0=ok?dr.sessions[0]:(live?today:DP.nextTrading(today)); dates.push(d0); for(let i=1;i<1300;i++){ d0=DP.nextTrading(d0); dates.push(d0); } }   /* session 1 = today while the market is open */
    const ed=ok?fc.ev.C3:null, edge=ok&&ed.used!=='naive';
    const Phi=z=>{ const t=1/(1+0.2316419*Math.abs(z)), d=0.3989423*Math.exp(-z*z/2), p=d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274)))); return z>0?1-p:p; };
    /* odds from where the price is NOW. Deep Scan starts from the last completed close, so while the market is open its 2 / 3-session numbers
       leave out today's move (29 Dec 2026, BEL: 413.80 "likely" with the price already at 400.70). LA = live: N sessions left = (n − 1) + the
       part of today still to trade, and the start is the live price. */
    const LA=ok?fc.liveAdj:null, sgm=ok?fc.sigma1:null, base=ok?(LA?cmp:fc.base):cmp, MV=macroVotes(a,H,dates), XT=MV?MV.ext.map(([d,e])=>[dates.findIndex(q=>q>=d)+1,e]).filter(q=>q[0]>0):[], NN=n=>(LA?Math.max(0.05,n-1+LA.f):n)+XT.reduce((s,q)=>s+(q[0]<=n?q[1]:0),0);
    const qt=(a2,q)=>{ const s2=a2.slice().sort((u,v)=>u-v), i=(s2.length-1)*q, lo=Math.floor(i), hi=Math.ceil(i); return s2[lo]+(s2[hi]-s2[lo])*(i-lo); };
    const ZN={0.1:-1.2816,0.25:-0.6745,0.5:0,0.75:0.6745,0.9:1.2816};
    const zp=n=>{ const k3=Math.min(3,n), e=fc.ev['C'+k3], N=NN(n); return {e,rs:e.resid||[],z0:fc.R['C'+k3].z*Math.min(1,N/k3),f:Math.sqrt(N/k3)}; };
    function closeOdds(n,p,dir){ if(!ok) return null; const w=zp(n), zt=Math.log(p/base)/sgm;
      if(w.rs.length<30){ const s=(w.e.q.hi-w.e.q.lo)/2.5631*w.f; return dir>0?1-Phi((zt-w.z0)/s):Phi((zt-w.z0)/s); }
      return w.rs.filter(r=>dir>0?w.z0+r*w.f>=zt:w.z0+r*w.f<=zt).length/w.rs.length; }
    const closeQ=(n,q)=>{ if(!ok) return null; const w=zp(n), r=w.rs.length>=30?qt(w.rs,q):(w.e.q.hi-w.e.q.lo)/2.5631*ZN[q]; return base*Math.exp(sgm*(w.z0+w.f*r)); };
    /* what this scrip really did: from every past close of the 2 years, the furthest high / low of the next n sessions in units of its own
       20-day volatility at that time. Odds = how often a move of the asked size (in today's volatility) was touched. */
    const vol=[]; { const lr=H.map((b,i)=>i?Math.log(b.c/H[i-1].c):0); for(let i=0;i<H.length;i++){ if(i<20){ vol.push(null); continue; } const w=lr.slice(i-19,i+1), m=w.reduce((s,v)=>s+v,0)/20; vol.push(Math.max(0.004,Math.sqrt(w.reduce((s,v)=>s+(v-m)*(v-m),0)/19))); } }
    const vNow=vol[vol.length-1], EX={};
    const exc=n=>{ if(EX[n]) return EX[n]; const u=[], w=[]; for(let i=20;i+n<H.length;i++){ let hi=-1e9, lo=1e9; for(let j=i+1;j<=i+n;j++){ if(H[j].h>hi) hi=H[j].h; if(H[j].l<lo) lo=H[j].l; } u.push(Math.log(hi/H[i].c)/vol[i]); w.push(Math.log(H[i].c/lo)/vol[i]); } return EX[n]={u,w}; };
    const hist=(n,p,dir)=>{ if(H.length-20-n<60) return null; const E=exc(n)[dir>0?'u':'w'], m=dir*Math.log(p/cmp)/vNow*Math.sqrt(n/NN(n)); return m<=0?0.99:E.filter(x=>x>=m).length/E.length; };
    const touch=(n,p,dir)=>{ if(dir*(p-cmp)<=0) return 0.99; const c=closeOdds(n,p,dir), t=c==null?null:Math.min(0.97,2*c), h=hist(n,p,dir); return t==null?h:h==null?t:Math.min(0.97,(t+h)/2); };
    const needC={}, needN=(p,dir)=>{ const k9=p+'|'+dir; if(k9 in needC) return needC[k9]; for(let n=1;n<=125;n++){ const t=touch(n,p,dir); if(t!=null&&t>=0.5) return needC[k9]=n; } return needC[k9]=null; };
    /* the price with the given touch odds inside n sessions */
    const priceAt=(n,dir,o)=>{ let lo=0, hi=1.2; for(let i=0;i<44;i++){ const m=(lo+hi)/2, t=touch(n,cmp*Math.exp(dir*m),dir); if(t!=null&&t>=o) lo=m; else hi=m; } return cmp*Math.exp(dir*lo); };
    /* 🎯 the prediction (29 Dec 2026, Joshi: "here u set the target price and u urself in mixed, deep scan and verdict overrule that target...
       how can this be a prediction at all"). One prediction made by all engines together, never a target that they then reject:
       1. Direction = the votes below added up (≥ +1 up, ≤ −1 down, otherwise sideways).
       2. Price for 3 / 10 / 21 sessions = the furthest price in that direction with 60% touch odds from the live price; a ★★ level a little
          before it (60-100% of the way) is taken instead, because price stalls there. Sideways = the likely close and its 80% range.
       Tested on 269 past dates of 10 scrips: these prices were touched 58-63% of the time (stated 63%); the old ★★ / ATR targets 18%. The 3-session
       range uses the 7-93% quantiles because 10-90% held only 74% of closes. Up / down by itself was right about half the time, so the price
       with the same odds on the other side is shown too.
       3. Chart levels further out are listed apart with their odds, the date when the odds turn fair, and the trigger. */
    const vt0=[], add=(w,v,t)=>vt0.push({w,v,t});
    add('🧭 Advisor',a.sc>=35?1:a.sc>=12?0.5:a.sc<=-35?-1:a.sc<=-12?-0.5:0,'score '+(a.sc>0?'+':'')+a.sc);
    if(T) add('🩻 Trend',T.kind==='up'?(T.type==='top'?-0.25:T.type==='ext'?0.25:0.5):T.kind==='down'?-0.5:T.type==='acc'?0.25:T.type==='dist'?-0.25:0,T.state.toLowerCase());
    add('🩻 Confluence',cs.S>=3?0.5:cs.S<=-3?-0.5:0,sg(cs.S,1)); if(call) add('🩻 Day Call',call.dir*0.5,call.side);
    if(ok){ const u3=closeOdds(3,cmp,1); add('🔬 Deep Scan',!edge?0:u3>=0.55?0.5:u3<=0.45?-0.5:0,edge?'up-close odds '+(u3*100).toFixed(0)+'%':'no edge'); }
    const vs=vt0.reduce((s,q)=>s+q.v,0);
    /* chart votes fade and event votes grow with the tenure: 3 sessions 100% / 25%, 10: 100 / 50, 21: 75 / 100, 63: 50 / 100; a direction needs
       ±1 for 3 and 10 sessions, ±0.75 for 21 and 63 */
    const WT={3:[1,0.25,1],10:[1,0.5,1],21:[0.75,1,0.75],63:[0.5,1,0.75]}, viewAt=n=>{ const w=WT[n], t=vs*w[0]+(MV?MV.tot:0)*w[1]; return {t,d:t>=w[2]?1:t<=-w[2]?-1:0}; }, dir=viewAt(10).d;
    const PR=[3,10,21,63].map(n=>{ const V0=viewAt(n), dir=V0.d, o={n,k:n===3?'Near Term':n===10?'Swing':n===21?'One Month':'Three Months',dir,vt:V0.t,lo:closeQ(n,n<=3?0.07:0.1),hi:closeQ(n,n<=3?0.93:0.9),mid:closeQ(n,0.5),by:dates[n-1]};
      if(!dir){ o.p=o.mid==null?cmp:tk(o.mid); return o; }
      const far=priceAt(n,dir,0.6), D0=Math.abs(far-cmp), lv=(dir>0?a.RES:a.SUP).filter(c=>c.st>=2&&dir*(c.p-cmp)>=0.6*D0&&dir*(c.p-cmp)<=D0).pop();
      o.p=lv?lv.p:tk(dir>0?Math.floor(far*20)/20:Math.ceil(far*20)/20); o.src=lv?lv.k.slice(0,2).join(' · ')+' '+'★'.repeat(lv.st):'60% odds price'; o.odds=touch(n,o.p,dir); const oth=priceAt(n,-dir,0.6); o.alt=tk(oth); return o; });
    const LVX=[]; [1,-1].forEach(d=>{ const L=(d>0?a.RES:a.SUP).filter(c=>c.st>=2&&(dir!==d||d*(c.p-PR[1].p)>0)).slice(0,2), g1=(d>0?a.RES:a.SUP)[0];
      L.forEach(c=>LVX.push({k:d>0?'Resistance':'Support',p:c.p,d,src:c.k.slice(0,2).join(' · ')+' '+'★'.repeat(c.st),tr:'15-min close '+(d>0?'above ':'below ')+fx(g1&&g1.p!==c.p?g1.p:c.p)})); });
    LVX.sort((u,v)=>v.p-u.p);
    if(a.DX&&Math.abs(a.DX.ord/cmp-1)>=0.0005){ const d=a.DX.ord>cmp?1:-1, g1=(d>0?a.RES:a.SUP).find(c=>d*(a.DX.ord-c.p)>0); LVX.unshift({k:'Desired Exit',p:a.DX.ord,d,src:'your price',tr:g1?'15-min close '+(d>0?'above ':'below ')+fx(g1.p):'no level in the way',me:1}); }
    LVX.forEach(q=>{ q.o=[3,10,21,63].map(n=>touch(n,q.p,q.d)); q.nd=needN(q.p,q.d); });
    const kind=T?(T.kind==='up'?1:T.kind==='down'?-1:0):0, word=d=>d>0?'above':'below';
    const judge=(t,n)=>{ const d=t.d, p=t.p, xw=[], dw=[]; let xs=0, ds=0;
      /* X-Ray points */
      if(T){ const w=kind*d;
        if(w>0){ if(T.type==='ext'||T.type==='top'){ xw.push('✖ '+T.state.toLowerCase()); xs-=0.5; } else { xs+=T.type==='brk'?1.5:1; xw.push('✔ '+T.state.toLowerCase()); } }
        else if(w<0){ xs-=1.5; xw.push('✖ trend against: '+T.state.toLowerCase()); }
        else { const lean=(T.type==='acc'&&d>0)||(T.type==='dist'&&d<0); xs+=lean?0.5:0; xw.push((lean?'✔ ':'• ')+T.state.toLowerCase()); } }
      const S=cs.S*d; if(S>=3){ xs+=1; xw.push('✔ confluence '+sg(cs.S,1)); } else if(S<=-3){ xs-=1; xw.push('✖ confluence '+sg(cs.S,1)); } else xw.push('• confluence '+sg(cs.S,1)+' (no edge)');
      if(call){ if(call.dir===d){ xs+=1; xw.push('✔ day call '+call.side+' '+(dp.grade||'')+' · T1 '+fx(call.t1)); } else { xs-=1; xw.push('✖ day call is '+call.side); } }
      const st=T&&T.ordered?T.ordered.filter(q=>d>0?q[0]>cmp*1.002&&q[0]<p*0.998:q[0]<cmp*0.998&&q[0]>p*1.002):[];
      if(st.length){ xs-=Math.min(1,0.5*st.length); xw.push('✖ stall zone '+fx(st[0][0])+' ('+st[0][1].replace(/ \(.*\)$/,'').toLowerCase()+')'+(st.length>1?' +'+(st.length-1)+' more':'')); }
      if(num(x.adx)&&x.adx<18&&n>2){ xs-=0.5; xw.push('✖ ADX '+x.adx.toFixed(0)+' choppy'); }
      if(T&&num(T.invalid)&&(d>0?T.invalid<cmp:T.invalid>cmp)) xw.push('• view ends on a close '+word(-d)+' '+fx(T.invalid));
      const xv=xs>=1.5?['Supports','g']:xs<0?['Against','r']:['Mixed','a'];
      /* Deep Scan points */
      let to=null, nd=null, co=null; if(ok&&n){ to=touch(n,p,d); co=closeOdds(n,p,d); nd=needN(p,d);
        if(to>=0.6){ ds=1; dw.push('✔ touch odds '+(to*100).toFixed(0)+'% in '+n+(n>1?' sessions':' session')); } else if(to>=0.35){ dw.push('• touch odds '+(to*100).toFixed(0)+'% in '+n+(n>1?' sessions':' session')); } else { ds=to<0.15?-2:-1; dw.push('✖ touch odds only '+(to*100).toFixed(0)+'% in '+n+(n>1?' sessions':' session')); }
        dw.push('close '+word(d)+' '+fx(p)+': '+(co*100).toFixed(0)+'%');
        if(nd&&nd>n) dw.push((ds<0?'✖':'•')+' fair odds (50%) only by ~'+nd+' sessions'+(dates[nd-1]?' ('+dmx(dates[nd-1])+')':'')); else if(!nd) dw.push('✖ fair odds not within 125 sessions (~6 months)');
        const lv=(d>0?dr.levels.above:dr.levels.below).filter(q=>d>0?q.price<p*0.998:q.price>p*1.002).sort((u,v)=>v.score-u.score)[0];
        if(lv) dw.push('level in the way '+fx(lv.price)+' ('+lv.what.toLowerCase()+')');
        if(!edge) dw.push('• model shows no edge here - odds from volatility'); }
      const dv=!ok?['n/a','z']:ds>0?['Likely','g']:ds<0?['Unlikely','r']:['Possible','a'];
      const tot=(xv[0]==='Supports'?1:xv[0]==='Against'?-1:0)+(ok?ds:0), V=tot>=1?['AGREE','g']:tot<=-1?['DISAGREE','r']:['PARTLY','a'];
      const neg=xw.concat(dw).find(q=>q[0]==='✖'), by=n&&dates[n-1]?dmx(dates[n-1]):tenTxt(n||1,dates);
      let vt; if(V[0]==='AGREE') vt='Achievable by '+by+': X-Ray '+xv[0].toLowerCase()+', Deep Scan '+dv[0].toLowerCase()+'.'+(neg?' Watch: '+neg.slice(2)+'.':'');
      else if(V[0]==='DISAGREE') vt='Not likely by '+by+(nd&&nd>n?'; Deep Scan gives fair odds only by ~'+nd+' sessions'+(dates[nd-1]?' ('+dmx(dates[nd-1])+')':''):!nd&&ok?'; not in sight within 6 months':neg?'; '+neg.slice(2):'')+'.';
      else vt='Can be reached in '+tenTxt(n,dates)+' only on a trigger: '+(st.length?'15-min close '+word(d)+' '+fx(st[0][0]):'volume ≥ 1.3× with the bias turning '+(d>0?'up':'down'))+'.';
      return {k:t.k,src:t.src,p,d,n,tn:n?tenTxt(n,dates):'–',xw,xv,dw,dv,to,co,nd,V,vt,st}; };
    /* 📌 Joshi's own prediction (29 Dec 2026, Joshi: "i want an option to enter tenure and price which i predict and then the instant advisor
       should use the xray & deep scan or any other method u set to find if in that tenure the predicted price is achievable or not if not
       reasons and what can be fair price in that tenure % return and xirr"). Tenure in sessions, calendar days, weeks or months -> NSE
       sessions and an end date. Fair price for the tenure = Deep Scan's 50%-touch price (close odds 25%), the Advisor's ATR-pace reach,
       and the more conservative of the two. Return % and XIRR from CMP (one buy now, one sale on the end date). */
    let UP=null; if(U&&U.p>0&&U.tn>0){ const addD=(iso,k)=>new Date(new Date(iso+'T00:00:00Z').getTime()+k*864e5).toISOString().slice(0,10);
      let end, n; if(U.tu==='S'){ n=Math.max(1,Math.min(1300,Math.round(U.tn))); end=dates[n-1]; }
      else { if(U.tu==='M'||U.tu==='Y'){ const t0=new Date(today+'T00:00:00Z'), mm=Math.round(U.tu==='Y'?U.tn*12:U.tn); t0.setUTCMonth(t0.getUTCMonth()+Math.min(60,mm)); end=t0.toISOString().slice(0,10); } else end=addD(today,Math.round(U.tn*(U.tu==='W'?7:1)));
        n=Math.max(1,dates.filter(x=>x<=end).length); if(n===1&&dates[0]>end) end=dates[0]; }
      const days=Math.max(1,Math.round((Date.parse(end+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/864e5)), d=U.p>=cmp?1:-1;
      const J1=judge({k:'Your Prediction',p:U.p,d,src:'your price'},n);
      const fairD=ok||hist(n,cmp*1.01,1)!=null?priceAt(n,d,0.5):null, med=closeQ(n,0.5), lo=closeQ(n,0.1), hi=closeQ(n,0.9), pace=num(A)?cmp+d*Math.min(n,5)*PACE(d*a.sc)*A+d*Math.max(0,n-5)*0.25*PACE(d*a.sc)*A:null;
      const fair=num(fairD)&&num(pace)?(d>0?Math.min(fairD,pace):Math.max(fairD,pace)):num(fairD)?fairD:pace;
      const ret=px=>num(px)?(px/cmp-1)*100:null, xirr=px=>num(px)&&px>0?(Math.pow(px/cmp,365/days)-1)*100:null;
      /* 📈 growth & compounding (29 Dec 2026, Joshi: "for predicting any stock long term price past growth and cumulative growth should be
         accounted for predicting future prices. Not just simple accounting. in 24 months bel can easily touch 650 but ur result says not
         possible"). From 40 sessions on a growth model (growthM) joins X-Ray / Deep Scan; its weight grows with tenure: (n − 20) / 230, up to
         85% at about a year and more. Past ~4 months (weight ≥ 30%) the verdict follows the blended odds: ≥ 60% (or ≥ 45% with the base-growth path
         reaching your price) Achievable, ≥ 30% Possible
         if the growth holds, else Not Achievable; X-Ray then only says whether to enter now or on dips. */
      let w=n<40?0:Math.min(0.85,(n-20)/230), G=w>0?growthM(U.L,cmp,days,Phi):null; if(!G) w=0;
      const tD=ok?touch(n,U.p,d):null, tG=G?G.tch(U.p):null, tB=G?(num(tD)?w*tG+(1-w)*tD:tG):tD;
      const fairG=G?G.f50(d):null, fairB=G&&num(fairG)?(num(fair)?w*fairG+(1-w)*fair:fairG):fair;
      let GV=null, gw=[]; if(G){ const nd=G.need(U.p), mf=G.mFor(U.p), Y=v=>num(v)?(v>=0?'+':'')+(v*100).toFixed(1)+'%':'–', P0=v=>(v*100).toFixed(0)+'%';
        gw.push((nd<=G.gr?'✔ ':nd<=G.gr+0.05?'• ':'✖ ')+'needs '+Y(nd)+' a year · base growth '+Y(G.gr)+' a year');
        gw.push('price CAGR 1y '+Y(G.PC[1])+' · 3y '+Y(G.PC[3])+' · 5y '+Y(G.PC[5])+(num(G.PC[10])?' · 10y '+Y(G.PC[10]):''));
        if(G.eps) gw.push((G.eps.g>=0.15?'✔ ':G.eps.g<0?'✖ ':'• ')+G.epsK+' CAGR '+Y(G.eps.g)+' (FY'+G.eps.from.slice(2,4)+'→FY'+G.eps.to.slice(2,4)+')'); else gw.push('• company results not in the feed - price growth only');
        if(G.rev) gw.push((G.rev.g>=0.12?'✔ ':G.rev.g<0?'✖ ':'• ')+'revenue CAGR '+Y(G.rev.g)+' (FY'+G.rev.from.slice(2,4)+'→FY'+G.rev.to.slice(2,4)+')');
        if(G.qp) gw.push((G.qp.g>=0.1?'✔ ':G.qp.g<0?'✖ ':'• ')+'latest quarter profit '+Y(G.qp.g)+' YoY'+(G.qr?' · revenue '+Y(G.qr.g):'')+' ('+dm(G.qp.d)+'-'+G.qp.d.slice(2,4)+')');
        if(num(G.pe)) gw.push('• P/E '+G.pe.toFixed(1)+' on EPS '+G.ttm.toFixed(2));
        if(G.eps&&num(G.pg)&&G.pg-G.eps.g>0.15) gw.push('• price grew faster than '+G.epsK+' (P/E re-rating) - later gains tend to follow '+G.epsK);
        gw.push('up in '+G.up+' of '+G.tot+' rolling 12-month periods (5y) · volatility '+P0(G.sig)+' a year');
        gw.push('odds: growth '+P0(tG)+(num(tD)?' · Deep Scan '+P0(tD):'')+' · growth weight '+P0(w));
        if(w>=0.3){ const V=tB>=0.6||(nd<=G.gr&&tB>=0.45)?['AGREE','g']:tB>=0.3?['PARTLY','a']:['DISAGREE','r'], ten2=U.tn+' '+{S:'session',D:'day',W:'week',M:'month',Y:'year'}[U.tu]+(U.tn>1?'s':'');
          const tm=J1.xv[0]==='Against'?' Near term X-Ray is against, so a better entry comes on dips; that does not change the '+ten2+' view.':J1.xv[0]==='Supports'?' X-Ray supports the move now.':'';
          const vt=V[0]==='AGREE'?'Achievable by '+dmx(end)+': your price needs '+Y(nd)+' a year and '+a.sym+"'s base growth is "+Y(G.gr)+' a year (odds '+P0(tB)+').'+tm
            :V[0]==='PARTLY'?'Possible if the growth holds: your price needs '+Y(nd)+' a year against base growth '+Y(G.gr)+' (odds '+P0(tB)+(mf?'; fair odds by ~'+mf+' months':'')+').'+tm
            :'Not likely by '+dmx(end)+': your price needs '+Y(nd)+' a year against base growth '+Y(G.gr)+(mf?'; fair odds only by ~'+mf+' months':'')+'.';
          GV={V,vt,nd,mf}; } }
      UP={p:U.p,d,n,end,days,tu:U.tu,tn:U.tn,J:J1,fairD,pace,fair:fairB,fairT:fair,fairG,G,w,gw,GV,tB,tG,tD,med,lo,hi,ret,xirr,
        odds:px=>{ const a1=ok?touch(n,px,px>=cmp?1:-1):null, b1=G?G.tch(px):null; return G?(num(a1)?w*b1+(1-w)*a1:b1):a1; }}; }
    return {T,cs,dp,call,dr,ok,fc,edge,dates,dir,vs,votes:vt0,MV,PR,LVX,LA,up3:closeOdds(3,cmp,1),needN,x,UP,Upart:U&&!UP}; }
  /* the badge's Desired Exit reading follows the same odds as the prediction box, so the two never disagree (app only) */
  function fairExit(a){ const D=a.DX, Z=a.XD; if(!D||!Z||!Z.needN||D.v==='At CMP') return; const d=D.ord>a.cmp?1:-1, n=Z.needN(D.ord,d), ag=Z.dir===-d;
    D.v=n&&n<=10&&!ag?'Reachable':n&&n<=42?'Stretch':'Unlikely Now'; D.tf=n?'Even odds in '+tenTxt(n,Z.dates):'Even odds not within 6 months'; }
  function xdHtml(a){ const Z=a.XD; if(!Z) return '';
    const hd='<h4>🎯 Predicted Price &amp; Tenure</h4>';
    if(Z.err) return `<div class="bx xd">${hd}<div class="mu" style="padding:8px 10px">${esc(Z.err)}</div></div>`;
    const T=Z.T, cs=Z.cs, fc=Z.fc, R3=Z.ok?fc.R.C3:null, li=s=>s.map(q=>'<div>'+esc(q)+'</div>').join('');
    const sx=`<b>${esc(T?T.state:'Trend reading n/a')}</b> · confluence ${sg(cs.S,1)} (${cs.S>=3?'bullish':cs.S<=-3?'bearish':'no edge'}) · ADX ${num(Z.x.adx)?Z.x.adx.toFixed(0):'–'} · RSI ${num(Z.x.rsi)?Z.x.rsi.toFixed(0):'–'} · next-session day call ${Z.call?'<b>'+Z.call.side+'</b> '+esc(Z.dp.grade||'')+' (entry '+fx(Z.call.entry)+' · SL '+fx(Z.call.sl)+' · T1 '+fx(Z.call.t1)+')':'none ('+esc(((Z.dp&&Z.dp.reasons)||[])[0]||'no edge')+')'}`;
    const P=Z.PR, o0=v=>num(v)?(v*100).toFixed(0)+'%':'–', dN=n=>n?(n===1?'1 session':n+' sessions')+(Z.dates[n-1]?' · '+dmx(Z.dates[n-1]):''):'Not within 6 months';
    const sd=Z.ok?`3-session close <b>${fx(P[0].mid)}</b> (${pc(pct(P[0].mid,a.cmp))}) · 80% band ${fx(P[0].lo)} – ${fx(P[0].hi)} · by ${dm(P[0].by)} · ${Z.LA?'from the live price · ':''}model ${Z.edge?'<b>'+esc(Z.fc.ev.C3.used)+'</b> beat no-change by '+(Z.fc.ev.C3.edge*100).toFixed(1)+'% on unseen days':'shows no edge over no-change'} · up-close odds ${o0(Z.up3)}`:`Deep Scan not available: ${esc(Z.dr&&Z.dr.error||'no result')} - odds from past moves only`;
    const vwf=d=>d>0?['▲ Up','g']:d<0?['▼ Down','r']:['◆ Sideways','a'], v2=v=>(v>0?'+':'')+(+v.toFixed(2)), vc=v=>`<b class="${v>0?'up':v<0?'dn':''}">${v>0?'▲ ':v<0?'▼ ':'• '}${v2(v)}</b>`, MV=Z.MV;
    const vr=Z.votes.map(q=>`${esc(q.w)} <b class="${q.v>0?'up':q.v<0?'dn':''}">${q.v>0?'▲':q.v<0?'▼':'•'} ${q.v>0?'+':''}${q.v}</b> <small>(${esc(q.t)})</small>`).join(' · ');
    const pr0=P.map(r=>`<tr title="${r.dir?'Basis: '+esc(r.src):'Basis: likely close'}"><td class="nw"><b>${r.k}</b></td><td class="nw">${r.n} sessions<br><small>by ${dmx(r.by)}</small></td><td><span class="pl ${vwf(r.dir)[1]}">${vwf(r.dir)[0]}</span> <small>${v2(r.vt)}</small></td><td class="n"><b>${fx(r.p)}</b> <small class="${r.p>=a.cmp?'up':'dn'}">${pc(pct(r.p,a.cmp))}</small></td><td class="n">${num(r.alt)?fx(r.alt)+' <small class="'+(r.alt>=a.cmp?'up':'dn')+'">'+pc(pct(r.alt,a.cmp))+'</small>':'–'}</td><td class="n">${fx(r.lo)} – ${fx(r.hi)}</td><td>${r.dir?'<b>'+o0(r.odds)+'</b> <small>to touch</small>':'<b>80%</b> <small>in range</small>'}</td></tr>`).join('');
    const lx=Z.LVX.map(q=>`<tr${q.me?' class="fr"':''}><td><b>${q.k}</b><br><small>${esc(q.src)}</small></td><td class="n"><b>${fx(q.p)}</b> <small class="${q.d>0?'up':'dn'}">${pc(pct(q.p,a.cmp))}</small></td>${q.o.map(v=>`<td class="n">${o0(v)}</td>`).join('')}<td>${dN(q.nd)}</td><td><small>${esc(q.tr)}</small></td></tr>`).join('');
    const mt=MV?`<div class="xw"><table><thead><tr><th>📅 Next 3 Months</th><th>When</th><th>Now / Expected</th><th>Likely Effect</th><th class="n">Vote</th></tr></thead><tbody>${MV.L.map(r=>`<tr${r.src?' title="Source: '+esc(r.src)+'"':''}><td><b>${esc(r.n)}</b></td><td class="nw">${esc(r.w)}</td><td><small>${esc(r.now)}</small></td><td><small>${esc(r.eff)}</small></td><td class="n">${vc(r.v)}</td></tr>`).join('')}${MV.res.length?`<tr><td><b>Latest Results</b></td><td class="nw">Done</td><td colspan="3"><small>${MV.res.map(q=>esc(dmx(q.d)+' · '+q.n+': '+q.o)+(num(q.nifty)?' · Nifty <b class="'+(q.nifty>=0?'up':'dn')+'">'+pc(q.nifty)+'</b>':'')).join('<br>')}</small></td></tr>`:''}${MV.nw.length?`<tr><td><b>Latest Headlines</b></td><td class="nw">Live</td><td colspan="3"><small>${MV.nw.map(q=>/^https:\/\//.test(q.link||'')?`<a href="${esc(q.link)}" target="_blank" rel="noopener">${esc(q.title)}</a> (${esc(q.src||'')})`:esc(q.title)).join('<br>')}</small></td></tr>`:''}</tbody></table></div><div class="mu" style="padding:2px 9px 4px;font-size:10px">${MV.at?(Date.now()-Date.parse(MV.at)>6*36e5?'<b class="dn">Not updated since '+esc(dmx(MV.at.slice(0,10))+' '+MV.at.slice(11,16))+'.</b>':'Looked up by itself every hour, last at '+esc(MV.at.slice(11,16))+' IST: results from the central banks\' own pages, Fed odds from Kalshi, the rest from headlines.'):'Last reviewed '+dmx(MV.rev)+'.'} Budget and results days widen the ranges. The votes are judgement, not a proven edge.</div>`:'';
    let ub='';
    if(Z.UP){ const u=Z.UP, J1=u.J, VV=u.GV?u.GV.V:J1.V, VT=u.GV?u.GV.vt:J1.vt, ach=VV[0]==='AGREE'?['Achievable','g']:VV[0]==='DISAGREE'?['Not Achievable In This Tenure','r']:[u.GV?'Possible If The Growth Holds':'Possible Only On A Trigger','a'];
      const X=v=>!num(v)?'–':v>9999?'>9,999%':(v>=0?'+':'')+v.toLocaleString('en-IN',{maximumFractionDigits:v>=100||v<=-100?0:1})+'%';
      const od=px=>{ const o=u.odds(px); return num(o)?(o*100).toFixed(0)+'%':'–'; };
      const pr=(k,px,nt,b)=>`<tr${b?' class="fr"':''}><td>${k}</td><td class="n"><b>${fx(px)}</b></td><td class="n ${num(px)&&px>=a.cmp?'up':'dn'}">${pc(pct(px,a.cmp))}</td><td class="n">${X(u.ret(px))}</td><td class="n">${X(u.xirr(px))}</td><td class="n">${od(px)}</td><td><small>${nt||''}</small></td></tr>`;
      const unit={S:'session',D:'day',W:'week',M:'month',Y:'year'}[u.tu]+(u.tn>1?'s':''), G=u.G, P0=v=>(v*100).toFixed(1)+'%';
      ub=`<div class="up1"><div class="uh"><b>📌 Your Prediction · ${esc(a.sym)} ${fx(u.p)}</b> <small>(${pc(pct(u.p,a.cmp))} from CMP ${fx(a.cmp)}) in ${u.tn} ${unit} = ${u.n} session${u.n>1?'s':''} · by ${dmx(u.end)} (${u.days} day${u.days>1?'s':''})</small> <span class="pl ${ach[1]}">${ach[0]}</span><div class="uv">${esc(VT)}</div></div>
        <div class="xw"><table><thead><tr><th>Price Point</th><th class="n">Price</th><th class="n">From CMP</th><th class="n">Return %</th><th class="n">XIRR %</th><th class="n">Touch Odds</th><th>How</th></tr></thead><tbody>
        ${pr('Your Predicted Price',u.p,'your entry · '+(G?'needs '+P0(u.GV?u.GV.nd:G.need(u.p))+' a year · ':'')+(J1.nd?'Deep Scan fair odds by ~'+J1.nd+' sessions'+(Z.dates[J1.nd-1]?' ('+dmx(Z.dates[J1.nd-1])+')':''):'Deep Scan: fair odds not within ~6 months')+(G&&G.mFor(u.p)?' · growth model fair odds by ~'+G.mFor(u.p)+' months':''))}
        ${G?pr('Growth Path · Base Growth',G.qx(0),'compounding '+P0(G.gr)+' a year for '+(G.T).toFixed(1)+' years ('+G.mix+')'):''}
        ${G?pr('Fair Price · Growth Model',u.fairG,'price with 50% odds of being touched by '+dmx(u.end)+' at that growth and '+(G.sig*100).toFixed(0)+'% volatility'):''}
        ${pr('Fair Price · Deep Scan',u.fairD,'price with 50% odds of being touched by '+dmx(u.end)+(Z.edge?'':' (volatility only - no model edge)'))}
        ${u.n<=60?pr('Reach · Advisor ATR Pace',u.pace,'ATR '+fx(a.A)+' × pace for the bias (score '+a.sc+')'):''}
        ${pr('Fair Price In This Tenure',u.fair,G?'growth model '+(u.w*100).toFixed(0)+'% + technical '+((1-u.w)*100).toFixed(0)+'% (technical = '+(u.n<=60?'the more conservative of Deep Scan and ATR pace':'Deep Scan')+')':'the more conservative of the two above',1)}
        ${G?pr('Likely Range · Growth Model',G.qx(0),'80% band '+fx(G.qx(-1.2816))+' – '+fx(G.qx(1.2816))+' on '+dmx(u.end)):pr('Likely Close · Deep Scan',u.med,'median close on '+dm(u.end)+(num(u.lo)?' · 80% band '+fx(u.lo)+' – '+fx(u.hi):''))}
        </tbody></table></div>
        <div class="ur${G?' g3':''}">${G?`<div><b>📈 Growth &amp; Compounding</b> <span class="pl ${u.tG>=0.6?'g':u.tG>=0.35?'a':'r'}">${u.tG>=0.6?'Likely':u.tG>=0.35?'Possible':'Unlikely'}</span><small>${li(u.gw)}</small></div>`:''}<div><b>🩻 X-Ray${G&&u.GV?' · Entry Timing':''}</b> <span class="pl ${J1.xv[1]}">${J1.xv[0]}</span><small>${li(J1.xw)}</small></div><div><b>🔬 Deep Scan</b> <span class="pl ${J1.dv[1]}">${J1.dv[0]}</span><small>${li(J1.dw)}</small></div></div>
        <div class="mu" style="font-size:10px;padding:2px 2px 0">Return % and XIRR from CMP ${fx(a.cmp)} (buy now, sell on ${dmx(u.end)}; XIRR annualises the ${u.days}-day return${u.d<0?'; your price is below CMP, so a holder loses this much and a short gains it':''}). Touch odds as in the note below${G?'; from 40 sessions on they blend in the growth model ('+(u.w*100).toFixed(0)+'% weight here)':u.n>=40?'; the growth model could not load for this stock':''}.</div></div>`; }
    else ub=`<div class="mu" style="padding:6px 10px;font-size:11px">${Z.Upart?'⚠ Type both your Predicted Price and the Tenure to check them.':'📌 Type your Predicted Price and Tenure in the bar above and press Scan to check them with X-Ray and Deep Scan, with the fair price, % return and XIRR for that tenure.'}</div>`;
    return `<div class="bx xd">${hd}
      <div class="xw"><table><thead><tr><th>Prediction</th><th>Tenure</th><th>View</th><th class="n">Predicted Price</th><th class="n">Other Side*</th><th class="n">Close Range (80%)</th><th>Odds</th></tr></thead><tbody>${pr0}</tbody></table></div>
      <table class="xs"><tbody><tr><td>Chart Votes</td><td>${vr} · total ${vc(Z.vs)}</td></tr><tr><td>Event Votes</td><td>${MV?'total '+vc(MV.tot)+' from the table below · View = chart votes + event votes; events count 25% at 3 sessions, 50% at 10, full from 21, while chart votes fade to half at 3 months':'events could not load, chart votes only'}</td></tr><tr><td>🩻 X-Ray</td><td>${sx}</td></tr><tr><td>🔬 Deep Scan</td><td>${sd}</td></tr></tbody></table>
      ${lx?`<div class="xw"><table><thead><tr><th>Chart Level</th><th class="n">Price</th><th class="n">3 Sess.</th><th class="n">10 Sess.</th><th class="n">21 Sess.</th><th class="n">63 Sess.</th><th>Even Odds By</th><th>Trigger</th></tr></thead><tbody>${lx}</tbody></table></div>`:''}${mt}${ub}
      <div class="mu" style="padding:4px 9px 6px;font-size:10px">* Other Side = the price with the same odds if the view turns out wrong. Chart Level columns = odds of touching it within 3 / 10 / 21 / 63 sessions; these are levels, not predictions. Odds = the average of Deep Scan's tested forecast and how often ${esc(a.sym)} made a move of this size in the last 2 years (sized to today's volatility), both from the present price. Back-test (10 scrips, 269 dates): predicted prices were touched about 6 times in 10; the up / down view alone was right about 5 in 10, so keep the other side in mind. A technical reading, not a guarantee.</div></div>`; }

  /* ---------- UI ---------- */
  const CSS=`#jaOv{position:fixed;inset:0;z-index:9800;background:rgba(20,18,4,.55);display:flex;align-items:flex-start;justify-content:center;padding:14px 10px;overflow:auto}
#jaP{width:min(1200px,100%);background:#FFFDF6;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.45);border:1px solid #E8C96A;font:500 12.5px/1.4 Inter,system-ui,sans-serif;color:#1d1d12;overflow:hidden}
#jaP .hd{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:9px 12px;background:radial-gradient(120% 160% at 50% -30%,#7a7410,#4d4a06 50%,#2e2c04);color:#F3EFD6}
#jaP .hd h3{margin:0;font:900 15px Inter,sans-serif;letter-spacing:.3px;color:#FFE9A8;white-space:nowrap}
#jaP .hd label{font:800 10.5px Inter,sans-serif;color:#EDE8C8;display:flex;align-items:center;gap:4px}
#jaP .hd input,#jaP .hd select{font:700 12.5px Inter,sans-serif;padding:4px 7px;border-radius:7px;border:1px solid #C9A24A;background:#FFFDF4;color:#2B2200}
#jaP .hd input#jaS{width:150px;text-transform:uppercase}#jaP .hd input.sm{width:86px}
#jaP .hd button{border:1px solid #FFF1C4;border-radius:8px;padding:4px 14px;font:900 12px Inter,sans-serif;cursor:pointer}
#jaGo{background:linear-gradient(180deg,#39ff9b,#0fa968);color:#032b18;box-shadow:0 3px 0 #08643d}#jaGo:disabled{opacity:.6;cursor:wait}
#jaX{margin-left:auto;background:rgba(0,0,0,.35);color:#fff}
#jaP .rc{display:flex;gap:5px;flex-wrap:wrap;padding:5px 12px;background:#F3EDD3;border-bottom:1px solid #E8C96A}#jaP .rc button{border:1px solid #C9A24A;background:#fff;border-radius:999px;padding:1px 9px;font:800 10.5px Inter,sans-serif;color:#4d4a06;cursor:pointer}
#jaB{padding:10px 12px 12px}#jaB .mu{color:#6b6a50}
.ja .top{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,2fr);gap:10px;margin-bottom:10px}
.ja .id{border-radius:12px;padding:8px 12px;background:linear-gradient(135deg,#1F3F63,#12263d);color:#fff}.ja .id b.s{font:900 20px Inter,sans-serif;letter-spacing:.4px}.ja .id .px{font:900 24px ui-monospace,Consolas,monospace}.ja .id small{display:block;color:#cfe0ff;font:600 10.5px Inter,sans-serif}
.ja .vd{border-radius:12px;padding:8px 12px;color:#fff;box-shadow:0 6px 16px rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.25)}.ja .vd.g{background:linear-gradient(135deg,#0c7a4f,#0a5a3a)}.ja .vd.r{background:linear-gradient(135deg,#b3123e,#7a0c2a)}.ja .vd.a{background:linear-gradient(135deg,#b06d00,#7a4c00)}
.ja .vd .v{font:900 19px Inter,sans-serif;letter-spacing:.4px}.ja .vd .h{font:800 13px/1.35 Inter,sans-serif;margin-top:2px}.ja .vd .s{font:600 11.5px/1.35 Inter,sans-serif;opacity:.92;margin-top:3px}
.ja .bp{display:inline-block;margin-left:8px;padding:1px 9px;border-radius:999px;font:900 11px Inter,sans-serif;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.4)}
.ja .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.ja .bx{border:1px solid #E2D9B0;border-radius:12px;background:#fff;overflow:hidden}.ja .bx h4{margin:0;padding:5px 9px;font:900 11.5px Inter,sans-serif;letter-spacing:.3px;color:#FFE9A8;background:linear-gradient(180deg,#5f5b00,#3f3c00)}
.ja table{width:100%;border-collapse:collapse;font:600 11.5px Inter,sans-serif}.ja th{font:800 10px Inter,sans-serif;text-align:left;color:#4d4a06;background:#F6F1DA;padding:3px 7px;border-bottom:1px solid #E2D9B0}.ja td{padding:3px 7px;border-bottom:1px solid #F1ECD6;vertical-align:top}.ja td.n,.ja th.n{text-align:right;font-family:ui-monospace,Consolas,monospace;white-space:nowrap}
.ja tr.cmp td{background:#1F3F63;color:#fff;font-weight:900}.ja tr.r td:first-child{color:#b3123e;font-weight:800}.ja tr.s td:first-child{color:#0b7a4f;font-weight:800}.ja td small{color:#6b6a50;font-weight:600}
.ja .up{color:#0b7a4f}.ja .dn{color:#b3123e}.ja .am{color:#9a5b00}.ja tr.cmp td .up,.ja tr.cmp td .dn{color:#fff}
.ja .vt{font:900 11px Inter,sans-serif;padding:0 6px;border-radius:5px}.ja .vt.p{background:#DDF1E3;color:#0f6b36}.ja .vt.m{background:#F8DEDE;color:#9c1c1c}.ja .vt.z{background:#ECEADB;color:#5b5a3a}
.ja .ord{margin-bottom:10px;border-radius:12px;padding:7px 12px;background:#FFF4D6;border:1px solid #E8C96A}.ja .ord b{font-weight:900}.ja .lk{display:inline-block;padding:1px 8px;border-radius:999px;font:900 11px Inter,sans-serif;color:#fff}.ja .lk.Likely{background:#0c7a4f}.ja .lk.Possible{background:#b06d00}.ja .lk.Unlikely{background:#b3123e}
.ja ul.nt{margin:0;padding:6px 9px 6px 24px;font:600 11.5px/1.45 Inter,sans-serif}.ja .ft{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:10px;font:600 10.5px Inter,sans-serif;color:#6b6a50}.ja .ft a{font:900 11.5px Inter,sans-serif;color:#1d4ed8;text-decoration:none;border:1px solid #93c5fd;border-radius:8px;padding:3px 10px;background:#eff6ff}
.ja .ld{padding:30px;text-align:center;font:800 13px Inter,sans-serif;color:#4d4a06}.ja .er{padding:20px;color:#b3123e;font:800 13px Inter,sans-serif}
.ja svg text{font:700 9px Inter,sans-serif}
#jaP .tt{display:flex;align-items:center;gap:8px}#jaP .hd h3 small{display:block;font:700 9.5px Inter,sans-serif;color:#EDE8C8;letter-spacing:.4px}
.jaF{flex:0 0 auto;display:block;filter:drop-shadow(0 3px 6px rgba(0,0,0,.35))}.jaPh{border-radius:50%!important;border:0!important;object-fit:cover!important;background:#0b2447;box-sizing:border-box!important;max-width:none!important;padding:0!important}.jaF.think{animation:jaTh 1.6s ease-in-out infinite}@keyframes jaTh{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-4px) rotate(-3deg)}}
.ja .ld{display:flex;flex-direction:column;align-items:center;gap:10px}
.ja .vd{display:flex;gap:12px;align-items:center}.ja .vd .fw{display:flex;flex-direction:column;align-items:center;gap:2px}.ja .vd .fw small{font:800 9.5px Inter,sans-serif;letter-spacing:.4px;opacity:.9;white-space:nowrap}.ja .vd .vt2{min-width:0}
@media(prefers-reduced-motion:reduce){.jaF.think{animation:none}}
.ja .vd .vt2{flex:1}.ja .vd table.bt{margin-top:4px;font:600 11.5px/1.35 Inter,sans-serif}.ja .vd table.bt td{color:#fff;border-bottom:1px solid rgba(255,255,255,.16);padding:2px 6px}.ja .vd table.bt td:first-child{font:800 10.5px Inter,sans-serif;color:#FFE9A8;white-space:nowrap!important}.ja .vd table.bt td small{color:rgba(255,255,255,.85)}.ja .vd table.bt td b{color:#fff}
.ja .pl{display:inline-block;padding:0 8px;border-radius:999px;font:900 10.5px Inter,sans-serif;color:#fff;border:1px solid rgba(255,255,255,.55)}.ja .pl.g{background:#0c7a4f}.ja .pl.a{background:#b06d00}.ja .pl.r{background:#b3123e}
.ja table{table-layout:auto!important;width:100%!important}.ja th,.ja td{text-align:left!important;text-transform:none!important;width:auto!important;min-width:0!important;max-width:none!important;white-space:normal!important;letter-spacing:0!important;overflow:visible!important;text-overflow:clip!important}.ja td.n,.ja th.n{text-align:right!important;white-space:nowrap!important}.ja .bx{min-width:0}
#jaP.cl .hd label.adv{display:none!important}
.ja .kl{display:flex;gap:12px;align-items:flex-start;border-radius:12px;padding:8px 12px;background:linear-gradient(135deg,#123566,#0b2447);color:#fff}.ja .kl .kh{font:900 15px Inter,sans-serif;color:#FFD76A}.ja .kl ul{margin:4px 0 2px;padding-left:18px;font:600 12.5px/1.45 Inter,sans-serif}.ja .kl .kn{font:600 10.5px Inter,sans-serif;color:#b9c8e6}
.ja .disc{margin-top:10px;border:1px solid #E0B25A;background:#FFF4E0;border-radius:12px;padding:8px 12px;font:600 11.5px/1.5 Inter,sans-serif;color:#3a2a00}.ja .disc b{color:#8a5a00}.ja .grid.g2{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)}.ja .kl ul b{color:#FFE9A8}@media(max-width:700px){.ja .grid.g2{grid-template-columns:1fr}}

.ja tr{display:table-row!important}.ja tr.r,.ja tr.s{background:none!important;box-shadow:none!important;border:0!important}.ja td,.ja th{display:table-cell!important;position:static!important;float:none!important}.ja .bx td:not([class]),.ja .bx td.n:not(.up):not(.dn){color:#1d1d12!important}.ja .bx tr.r td:first-child{color:#b3123e!important}.ja .bx tr.s td:first-child{color:#0b7a4f!important}.ja .bx tr.cmp td,.ja .bx tr.cmp td.n:not(.up):not(.dn),.ja .bx tr.cmp td:not([class]){color:#fff!important}.ja .xd{margin-bottom:10px}.ja .xd td{color:#1d1d12!important}.ja .xd td a{color:#1d4ed8!important}.ja .xd td .up,.ja .xd td.up{color:#0b7a4f!important}.ja .xd td .dn,.ja .xd td.dn{color:#b3123e!important}.ja .xd td small{color:#6b6a50}.ja .xd td.nw,.ja .xd td .pl{white-space:nowrap!important}.ja .xd table.xs td small{display:inline!important}.ja .xd .up1{margin:6px 8px 8px;border:2px solid #E8C96A;border-radius:10px;background:#FFFBEA;padding:6px 8px}.ja .xd .uh{font:600 12px/1.45 Inter,sans-serif}.ja .xd .uh b{font:900 13px Inter,sans-serif;color:#3f3c00}.ja .xd .uv{font:700 11.5px Inter,sans-serif;color:#3a2a00;margin-top:2px}.ja .xd tr.fr td{background:#FFF1C4;font-weight:900}.ja .xd .ur{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px;font:600 11px Inter,sans-serif}.ja .xd .ur.g3{grid-template-columns:1.2fr 1fr 1fr}.ja .xd .ur small div{line-height:1.35}@media(max-width:700px){.ja .xd .ur{grid-template-columns:1fr}}#jaP .hd input.xs2{width:58px}#jaP .hd select#jaTu{padding:4px 3px}.ja .xd table.xs td{font:600 11.5px/1.4 Inter,sans-serif}.ja .xd table.xs td:first-child{font:900 11px Inter,sans-serif;color:#4d4a06;white-space:nowrap!important;width:1%!important}.ja .xd .xw{overflow-x:auto}.ja .xd .xw td small div{line-height:1.35}.ja .xd .xw td .pl{margin-bottom:2px}
@media(max-width:980px){.ja .grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:700px){.ja .top,.ja .grid{grid-template-columns:1fr}#jaP .hd input#jaS{width:120px}}`;
  function profileSvg(a){ const pf=a.FP.pf; if(!pf) return '<div class="mu" style="padding:8px">No 5-minute data for the volume profile.</div>';
    const rows=26, lo=pf.lo, hi=pf.lo+pf.step*(pf.V.length-1), st=(hi-lo)/rows||pf.step, R=new Array(rows).fill(0);
    pf.V.forEach((v,i)=>{ const p=lo+i*pf.step, k=Math.min(rows-1,Math.floor((p-lo)/st)); R[k]+=v; }); const mx=Math.max(...R)||1, W=330, Hh=rows*9+8, y=p=>Hh-4-(p-lo)/(hi-lo||1)*(Hh-8);
    let s='<svg viewBox="0 0 '+W+' '+Hh+'" width="100%" style="display:block;background:#FFFDF4">';
    s+='<rect x="0" y="'+y(pf.vah)+'" width="'+W+'" height="'+Math.max(1,y(pf.val)-y(pf.vah))+'" fill="#FFF0C2"/>';
    R.forEach((v,k)=>{ const p=lo+(k+0.5)*st, w=v/mx*(W-110), yy=y(lo+(k+1)*st); const poc=Math.abs(p-pf.poc)<=st/2+pf.step; s+='<rect x="60" y="'+yy+'" width="'+w.toFixed(1)+'" height="'+Math.max(2,(Hh-8)/rows-1.5).toFixed(1)+'" rx="2" fill="'+(poc?'#c2410c':p>a.cmp?'#e8798f':'#5cc79a')+'"/>'; });
    const ln=(p,c,t,dx)=>num(p)&&p>=lo&&p<=hi?'<line x1="56" x2="'+W+'" y1="'+y(p)+'" y2="'+y(p)+'" stroke="'+c+'" stroke-width="1.4" stroke-dasharray="'+(t==='CMP'?'':'4 3')+'"/><text x="'+(W-2-(dx||0))+'" y="'+(y(p)-2)+'" text-anchor="end" fill="'+c+'">'+t+' '+fx(p)+'</text>':'';
    s+=ln(a.cmp,'#1F3F63','CMP')+ln(a.FP.vwap,'#7c3aed','VWAP',180)+ln(pf.poc,'#c2410c','POC',90);
    [hi,(hi+lo)/2,lo].forEach(p=>{ s+='<text x="2" y="'+(y(p)+3)+'" fill="#6b6a50">'+fx(p)+'</text>'; });
    return s+'</svg><div class="mu" style="padding:3px 8px 6px;font-size:10px">Volume by price, last '+a.FP.days+' sessions (5-min bars) · shaded = 70% value area · green below CMP = support volume, pink above = overhead supply</div>'; }
  /* ---------- client links (23 Dec 2026, Joshi: not a SEBI-registered adviser, gives no calls; the client's first query is "kya lagta hai".
     His correction the same day: only the Advisor part changes, the client page stays as it was. The Advisor gives no buy, sell, avoid or exit
     advice - it explains the trend with technical levels: weak below X (next supports), strong above Y (next resistances), with a disclaimer that
     the levels are technical, for trend reading, not a call to trade or invest - for that, contact your advisor. No stop, target, likely range,
     Hold / Exit, bias score or order check in client mode. Joshi's own header badge keeps the full view. ---------- */
  function renderClient(a){
    const stamp=new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).replace(',','').replace(/\//g,'-');
    const qT=a.qt?new Date(a.qt).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false}):null, FP=a.FP;
    const rel=(v,base)=>num(v)&&num(base)&&base>0?Math.abs(pct(v,base)).toFixed(1)+'% '+(v>=base?'above':'below'):'';
    const S=a.SUP.slice(0,3), R=a.RES.slice(0,3), lv=c=>'<b>'+fx(c.p)+'</b>';
    const L=[];
    L.push(S.length?`🔻 <b>Weak below ${fx(S[0].p)}</b> (${esc(S[0].k.slice(0,2).join(' · '))})${S.length>1?' · next supports '+S.slice(1).map(lv).join(', '):''}`:'🔻 No support level within 12% below the price.');
    L.push(R.length?`🔺 <b>Strong above ${fx(R[0].p)}</b> (${esc(R[0].k.slice(0,2).join(' · '))})${R.length>1?' · next resistances '+R.slice(1).map(lv).join(', '):''}`:'🔺 No resistance level within 12% above the price.');
    if(S.length&&R.length) L.push(`Now ${fx(a.cmp)} (${pc(a.dayPct)}), between ${fx(S[0].p)} and ${fx(R[0].p)}.`);
    const ctx=[]; if(num(a.e50)) ctx.push(rel(a.cmp,a.e50)+' the 50-day average'); if(num(a.e200)) ctx.push(rel(a.cmp,a.e200)+' the 200-day average'); if(num(a.R14)) ctx.push('RSI 14 at '+a.R14.toFixed(1));
    if(ctx.length) L.push('Price is '+ctx.join(', ')+'.');
    const lr=(c,t,i)=>`<tr class="${t}"><td>${t==='r'?'Resistance '+i:'Support '+i}</td><td class="n"><b>${fx(c.p)}</b></td><td class="n ${t==='r'?'up':'dn'}">${pc(pct(c.p,a.cmp))}</td><td>${'★'.repeat(c.st)}<br><small>${esc(c.k.join(' · '))}</small></td></tr>`;
    const lad=`<table><thead><tr><th>Level</th><th class="n">Price</th><th class="n">From Now</th><th>Strength · Made Of</th></tr></thead><tbody>${R.map((c,i)=>lr(c,'r',i+1)).reverse().join('')}<tr class="cmp"><td>Now</td><td class="n">${fx(a.cmp)}</td><td class="n">${pc(a.dayPct)}</td><td>${a.live?'live':'last close'}</td></tr>${S.map((c,i)=>lr(c,'s',i+1)).join('')}</tbody></table>`;
    const fr=(k,v,s)=>`<tr><td>${k}</td><td class="n"><b>${v}</b></td><td><small>${s||''}</small></td></tr>`;
    const t1=`<table><tbody>${fr(a.live?'Last Price':'Close',fx(a.cmp),pc(a.dayPct)+' vs previous close '+fx(a.prevC))}${fr('Day Range',fx(a.T.l)+' – '+fx(a.T.h),'')}${fr('Volume',fv(FP.vol),num(FP.rel)?FP.rel.toFixed(2)+'× 20-day average '+fv(FP.avg20):'')}${num(FP.dp)?fr('Delivery',FP.dp.toFixed(1)+'%',a.ssDate?'on '+esc(String(a.ssDate).split('-').reverse().join('-')):'last session'):''}${num(FP.vwap)?fr(a.live?"Today's VWAP":'Last Session VWAP',fx(FP.vwap),'price '+rel(a.cmp,FP.vwap)):''}${fr('52-Week Range',fx(a.l52)+' – '+fx(a.h52),'')}</tbody></table>`;
    const F=a.F; let t3;
    if(!F) t3=`<div style="padding:10px 9px">${esc(a.sym)} is not in F&amp;O - cash segment only, so there is no futures or options open-interest data.</div>`;
    else { const E=F.E, f0=E&&E.futs&&E.futs[0];
      t3=`<table><tbody>${num(F.oi_chg_pct)?fr('Futures Open Interest',pc(F.oi_chg_pct),'change'):''}${f0?fr('Current Month Future',fx(f0[1]),'expiry '+esc(String(f0[0]).split('-').reverse().join('-'))):''}${num(F.pcr)?fr('Put-Call Ratio (OI)',F.pcr.toFixed(2),''):''}${num(F.ce_wall)?fr('Highest Call OI Strike',fx(F.ce_wall),''):''}${num(F.pe_wall)?fr('Highest Put OI Strike',fx(F.pe_wall),''):''}</tbody></table><div class="mu" style="padding:3px 8px 6px;font-size:10px">Source: ${esc(F.src)}</div>`; }
    return `<div class="ja jac"><div class="top"><div class="id"><b class="s">${esc(a.sym)}</b><div class="px">${fx(a.cmp)} <span style="font-size:14px">${pc(a.dayPct)}</span></div>
      <small>${a.live?'Live':'Last close'}${qT?' · quote '+qT+' IST':''} · Day H / L ${fx(a.T.h)} / ${fx(a.T.l)}</small><small>${esc(a.sym)} · AI - Analysis Insight · ${stamp} IST</small></div>
      <div class="kl"><div class="fw">${face(62)}</div><div><div class="kh">Kya Lagta Hai? The Technical Levels</div><ul>${L.map(x=>'<li>'+x+'</li>').join('')}</ul><div class="kn">Technical levels for reading the trend - not a call to trade or invest.</div></div></div></div>
      <div class="grid g2"><div class="bx"><h4>🧱 Support &amp; Resistance Levels</h4>${lad}</div><div class="bx"><h4>📋 Price &amp; Volume</h4>${t1}<h4 style="margin-top:8px">⚡ F&amp;O Open Interest</h4>${t3}</div></div>
      <div class="disc"><b>Disclaimer</b><br>The levels shown are technical levels worked out from past prices, volume and open interest. They are meant for reading the trend and are not a call or recommendation to buy, sell, hold, avoid or exit, or to trade or invest in any security. For that, please contact your advisor. Joshi's Corner is not registered with SEBI as an Investment Adviser or Research Analyst, and markets can move through any level.</div>
      <div class="ft"><span>Joshi's Corner AI - Analysis Insight · technical levels from NSE prices through the free Yahoo feed (5-min bars leave out the 09:15 auction; day high / low from the live quote) · read only when you press Scan.</span></div></div>`; }
  /* the advisor badge (23 Dec 2026, Joshi: "in advisor badge with levels explain the desire price is achievable or not and if yes then duration
     or any special trigger required. explain technically which below which levels stock becomes weak and above which becomes strong according
     to scrip price and market that time of asking"). A technical reading of levels, not a guarantee. The old pending-order strip is folded in here. */
  function badge(a){ const D=a.DX, X=a.X, M=a.MK, S=a.SUP, R=a.RES, made=c=>c.k.slice(0,2).join(' · ');
    const col=D?(D.v==='Reachable'||D.v==='At CMP'?'g':D.v==='Stretch'?'a':'r'):a.bias[2];
    const row=(k,v,s)=>`<tr><td>${k}</td><td>${v}</td>${s!=null?`<td><small>${s}</small></td>`:'<td></td>'}</tr>`;
    let t='';
    if(D) t+=row('Desired Exit',`<b>${fx(D.ord)}</b> <small>${pc(D.need)} · ${num(D.k)?D.k.toFixed(1)+' ATR':''}</small>`,`<span class="pl ${col}">${D.v}</span>${D.stop?' · below CMP for a holder: fills on a fall':D.up?' · price must rise':' · price must fall'}`);
    if(D) t+=row('Time Frame',`<b>${esc(D.tf)}</b>`,a.live&&num(D.up?a.todayHi:a.todayLo)?'likely '+(D.up?'high':'low')+' today '+fx(D.up?a.todayHi:a.todayLo)+' · 1-2 sessions '+fx(D.up?a.nxtHi:a.nxtLo):'reach in 1-2 sessions '+fx(D.up?a.nxtHi:a.nxtLo));
    if(D&&D.trig.length) t+=row('Trigger Needed',esc(D.trig[0]),D.trig.length>1?'and '+esc(D.trig.slice(1).join(' · ')):'');
    if(D&&D.way.length) t+=row('In The Way',D.way.slice(0,3).map(c=>fx(c.p)+' '+'★'.repeat(c.st)).join(' · '),D.way.length+' level'+(D.way.length>1?'s':'')+' before '+fx(D.ord));
    t+=row('🔺 Strong Above',R[0]?`<b>${fx(R[0].p)}</b>`:'–',R[0]?esc(made(R[0]))+(R[1]?' · next '+fx(R[1].p)+(R[2]?', '+fx(R[2].p):''):''):'no resistance within 12%');
    t+=row('🔻 Weak Below',S[0]?`<b>${fx(S[0].p)}</b>`:'–',S[0]?esc(made(S[0]))+(S[1]?' · next '+fx(S[1].p)+(S[2]?', '+fx(S[2].p):''):''):'no support within 12%');
    t+=row('Market Now',M&&M.n?`Nifty ${fx(M.n.p)} <small>${pc(M.n.c)}</small>`:'Nifty –',(M&&num(M.vx)?'India VIX '+M.vx.toFixed(2)+' · ':'')+'stock bias '+a.bias[1]+' '+a.bias[0]+' (score '+a.sc+')');
    if(!CLIENT) t+=row(a.side==='N'?'Fresh View':'Your Position',`<b>${esc(X.v)}</b>`,esc(X.h));   /* never on client links (Joshi, 23 Dec 2026) */
    const head=D?`Desired Exit ${fx(D.ord)} · ${D.v}`:`${a.bias[1]} ${a.bias[0]} · Score ${a.sc}`;
    return `<div class="vd ${col}"><div class="fw">${face(62)}<small>${CLIENT?'Analysis Insight':"Advisor's View"}</small></div><div class="vt2"><div class="v">${esc(head)}</div><table class="bt"><tbody>${t}</tbody></table>
      <div class="s">${D?'':'Type a Desired Exit Price to check if it is reachable, in what time and on what trigger. '}Technical reading of levels at ${new Date().toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false})} IST - not a guarantee; price can move through any level.</div></div></div>`; }
  function render(a){
    if(CLIENT&&!CLIENT_APP) return renderClient(a);
    const stamp=new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).replace(',','').replace(/\//g,'-');
    const qT=a.qt?new Date(a.qt).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false}):null;
    const sideTx=a.side==='L'?'You hold / long':a.side==='S'?'You are short':'No position';
    let h=`<div class="ja"><div class="top"><div class="id"><b class="s">${esc(a.sym)}</b> <span class="bp">${a.bias[1]} ${a.bias[0]} · score ${a.sc}</span><div class="px">${fx(a.cmp)} <span style="font-size:14px" class="${a.dayPct>=0?'':''}">${pc(a.dayPct)}</span></div>
      <small>${a.live?'Live':'Last close'}${qT?' · quote '+qT+' IST':''} · Day H / L ${fx(a.T.h)} / ${fx(a.T.l)} · ATR 14 ${fx(a.A)} (${pc(a.A/a.cmp*100).replace('+','')})</small><small>${esc(a.sym)} · ${CLIENT?'AI - Analysis Insight':'Instant Advisor'} · ${stamp} IST · ${sideTx}${num(a.ent)?' · entry '+fx(a.ent)+(num(a.X.pnl)?' ('+pc(a.X.pnl)+')':''):''}</small></div>
      ${badge(a)}</div>`;
    if(!CLIENT) h+=xdHtml(a);   /* 🎯 Predicted Price & Tenure check - Joshi's app only (29 Dec 2026) */
    /* the pending-order strip (a.O) is folded into the advisor badge as the Desired Exit Price reading (23 Dec 2026) */
    /* levels ladder */
    const lr=(c,t)=>`<tr class="${t}"><td>${t==='r'?'R':'S'}${c.i}</td><td class="n"><b>${fx(c.p)}</b></td><td class="n ${t==='r'?'up':'dn'}">${pc(pct(c.p,a.cmp))}</td><td>${'★'.repeat(c.st)}<br><small>${esc(c.k.join(' · '))}</small></td></tr>`;
    const R3=a.RES.slice(0,3).map((c,i)=>Object.assign({i:i+1},c)).reverse(), S3=a.SUP.slice(0,3).map((c,i)=>Object.assign({i:i+1},c));
    const lad=`<table><thead><tr><th>Level</th><th class="n">Price</th><th class="n">From CMP</th><th>Strength · Made Of</th></tr></thead><tbody>${R3.map(c=>lr(c,'r')).join('')}<tr class="cmp"><td>CMP</td><td class="n">${fx(a.cmp)}</td><td class="n">${pc(a.dayPct)}</td><td>${a.bias[1]} ${a.bias[0]}</td></tr>${S3.map(c=>lr(c,'s')).join('')}</tbody></table>`;
    /* action plan */
    const Pp=a.side==='S'?a.PS:a.PL, Px=a.side==='S'?a.PL:a.PS;
    const prow=(k,v,t,cx)=>`<tr><td>${k}</td><td class="n ${cx||''}"><b>${fx(v)}</b></td><td class="n">${pc(pct(v,a.cmp))}</td><td><small>${t}</small></td></tr>`;
    const tn=(p,d)=>{ const kk=a.A?Math.abs(p-a.cmp)/a.A:null; if(!num(kk)) return ''; if(!CLIENT&&a.XD&&a.XD.needN){ const m=a.XD.needN(p,d); return m?'even odds in '+tenTxt(m,a.XD.dates):'even odds not within 6 months'; } const n=Math.max(1,Math.ceil(kk/PACE(d*a.sc))); return '~'+n+(n>1?' sessions':' session')+' at ATR pace'; };   /* 29 Dec 2026: same tenure as the Predicted Price check */
    const longRows=prow('Stop (Long)',a.PL.st,'15-min close'+(a.PL.note?' · '+a.PL.note:''),'dn')+prow('T1 (Long)',a.PL.T1,tn(a.PL.T1,1),'up')+prow('T2 (Long)',a.PL.T2,tn(a.PL.T2,1),'up');
    const shortRows=prow('Stop (Short)',a.PS.st,'15-min close'+(a.PS.note?' · '+a.PS.note:''),'up')+prow('T1 (Short)',a.PS.T1,tn(a.PS.T1,-1),'dn')+prow('T2 (Short)',a.PS.T2,tn(a.PS.T2,-1),'dn');
    const rng=`${a.live?prow('Likely High Today',a.todayHi,'till 15:30 (ATR room left)','up')+prow('Likely Low Today',a.todayLo,'till 15:30 (ATR room left)','dn'):''}${prow('Reach Up · 1-2 Sessions',a.nxtHi,'bias-weighted ATR','up')}${prow('Reach Down · 1-2 Sessions',a.nxtLo,'bias-weighted ATR','dn')}`;
    const plan=`<table><thead><tr><th>Plan</th><th class="n">Price</th><th class="n">From CMP</th><th>Time Frame / Rule</th></tr></thead><tbody>${a.side==='S'?shortRows+longRows:longRows+shortRows}${rng}</tbody></table>`;
    /* footprint */
    const FP=a.FP, fr=(k,v,s)=>`<tr><td>${k}</td><td class="n">${v}</td><td><small>${s||''}</small></td></tr>`;
    const foot=`<table><thead><tr><th>Volume Footprint</th><th class="n">Reading</th><th>Means</th></tr></thead><tbody>
      ${fr('Volume Today',fv(FP.vol),'20-day average '+fv(FP.avg20)+(num(FP.rel)?' · '+FP.rel.toFixed(2)+'×':''))}
      ${a.live?fr('Pace For This Time',num(FP.pace)?`<b class="${FP.pace>=1.3?'up':FP.pace<0.7?'dn':''}">${FP.pace.toFixed(2)}×</b>`:'–',FP.pace>=1.3?'heavier than usual':FP.pace<0.7?'thin - weak conviction':'normal'):''}
      ${fr('Buy / Sell Volume',num(FP.buy)?`<b class="${FP.buy>=55?'up':FP.buy<=45?'dn':''}">${FP.buy.toFixed(0)}% / ${(100-FP.buy).toFixed(0)}%</b>`:'–','5-min bars closing up vs down'+(num(FP.buyHr)?' · last hour '+FP.buyHr.toFixed(0)+'% buy':''))}
      ${fr(a.live?'VWAP Today':'VWAP Last Session',fx(FP.vwap),num(FP.vwap)?(a.cmp>=FP.vwap?'<span class="up">price above - buyers in control</span>':'<span class="dn">price below - sellers in control</span>'):'')}
      ${FP.hi?fr('Day High · Since Then',fx(FP.hi.p)+' <small>'+FP.hi.t+'</small>',FP.hi.a.n?(num(FP.hi.a.buy)?(100-FP.hi.a.buy).toFixed(0)+'% selling since, '+pc(pct(a.cmp,FP.hi.p)):''):'at the last bar'):''}
      ${FP.lo?fr('Day Low · Since Then',fx(FP.lo.p)+' <small>'+FP.lo.t+'</small>',FP.lo.a.n?(num(FP.lo.a.buy)?FP.lo.a.buy.toFixed(0)+'% buying since, '+pc(pct(a.cmp,FP.lo.p)):''):'at the last bar'):''}
      ${FP.or?fr('Opening Range (15 min)',fx(FP.or.l)+' – '+fx(FP.or.h),a.cmp>FP.or.h?'<span class="up">above - bullish</span>':a.cmp<FP.or.l?'<span class="dn">below - bearish</span>':'inside'):''}
      ${FP.pf?fr('POC · Value Area ('+FP.days+'D)',fx(FP.pf.poc)+'<br><small>'+fx(FP.pf.val)+' – '+fx(FP.pf.vah)+'</small>',a.cmp>FP.pf.vah?'<span class="up">above value - acceptance higher</span>':a.cmp<FP.pf.val?'<span class="dn">below value - acceptance lower</span>':'inside value - balance'):''}
      ${fr('Accumulation / Distribution',`<span class="up">${FP.acc}</span> / <span class="dn">${FP.dis}</span>`,'last 10 days: up / down days on above-average volume')}
      ${num(FP.dp)?fr('Delivery %',FP.dp.toFixed(1)+'%','last session'):''}</tbody></table>`;
    /* F&O */
    const F=a.F; let fo;
    if(!F) fo=`<div style="padding:10px 9px"><b>Not in F&amp;O</b> - ${esc(a.sym)} trades in the cash segment only, so there is no futures / Call-Put OI build-up. The view rests on price, volume and levels.</div>`;
    else { const E=F.E, f0=E&&E.futs&&E.futs[0], prem=f0&&E.u?f0[1]-E.u:null, fb=F.fut_bias||0, ob=F.opt_bias||0;
      const pcrT=F.pcr==null?'':F.pcr>=1.3?'put writers heavy - strong floor':F.pcr>=1?'puts ≥ calls - supportive':F.pcr>=0.7?'balanced':'call writers heavy - upside capped';
      fo=`<table><thead><tr><th>F&amp;O</th><th class="n">Reading</th><th>Means</th></tr></thead><tbody>
      ${fr('Futures Build-Up',`<b class="${fb>0?'up':fb<0?'dn':''}">${esc((F.fut||'–').toLowerCase())}</b>`,num(F.oi_chg_pct)?'OI '+pc(F.oi_chg_pct)+(num(F.px_chg)?' · price '+pc(F.px_chg):''):'')}
      ${fr('Call / Put Build-Up',`<b class="${ob>0?'up':ob<0?'dn':''}">${esc((F.opt||'–').toLowerCase())}</b>`,(num(F.ce_chg_pct)?'CE OI '+pc(F.ce_chg_pct):'')+(num(F.pe_chg_pct)?' · PE OI '+pc(F.pe_chg_pct):'')+(F.optEOD?' (EOD)':''))}
      ${fr('PCR',num(F.pcr)?F.pcr.toFixed(2):'–',pcrT)}
      ${fr('Call Wall · Resistance',fx(F.ce_wall),num(F.ce_wall)?pc(pct(F.ce_wall,a.cmp))+' from CMP':'')}
      ${fr('Put Wall · Support',fx(F.pe_wall),num(F.pe_wall)?pc(pct(F.pe_wall,a.cmp))+' from CMP':'')}
      ${f0?fr('Current Month Future',fx(f0[1]),prem!=null?(prem>=0?'premium ':'discount ')+fx(Math.abs(prem))+' · expiry '+f0[0]:''):''}
      ${fr('F&amp;O Signal',esc(F.label||'–'),F.ok_buy===false?'<span class="dn">stands against a BUY</span>':F.ok_sell===false?'<span class="up">stands against a SELL</span>':'neutral to both sides')}
      </tbody></table><div class="mu" style="padding:3px 8px 6px;font-size:10px">F&amp;O source: ${esc(F.src)}</div>`; }
    /* why */
    const why=`<table><thead><tr><th>Factor</th><th>Reading</th><th class="n">Vote</th></tr></thead><tbody>${a.V.map(v=>`<tr><td>${esc(v.k)}</td><td><small>${esc(v.r)}</small></td><td class="n"><span class="vt ${v.v>0?'p':v.v<0?'m':'z'}">${v.v>0?'▲ Up':v.v<0?'▼ Down':'• Flat'}</span></td></tr>`).join('')}
      <tr><td><b>Score</b></td><td><small>weighted, −100 … +100 · Pivots ${a.live?'of today':'for the next session'}: P ${fx(a.P.P)} · R1 ${fx(a.P.R1)} · S1 ${fx(a.P.S1)}</small></td><td class="n"><b class="${a.sc>0?'up':a.sc<0?'dn':''}">${a.sc}</b></td></tr></tbody></table>`;
    h+=`<div class="grid"><div class="bx"><h4>🧱 Support / Resistance</h4>${lad}</div><div class="bx"><h4>🎯 Levels · Stops · Targets</h4>${plan}</div><div class="bx"><h4>🌊 Volume Footprint</h4>${foot}</div>
      <div class="bx"><h4>⚡ Call / Put Build-Up (F&amp;O)</h4>${fo}</div><div class="bx"><h4>📊 Volume Profile</h4>${profileSvg(a)}</div><div class="bx"><h4>🧭 Why This Bias</h4>${why}</div></div>`;
    if(a.N.length) h+=`<div class="bx" style="margin-top:10px"><h4>⚠ Caution Notes</h4><ul class="nt">${a.N.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul></div>`;
    if(CLIENT) h+=`<div class="disc"><b>Disclaimer</b><br>The levels shown are technical levels worked out from past prices, volume and open interest, and the reading of your desired exit price is a technical reading of those levels. They are meant for reading the trend and are not a call or recommendation to buy, sell, hold, avoid or exit, or to trade or invest in any security. For that, please contact your advisor. Joshi's Corner is not registered with SEBI as an Investment Adviser or Research Analyst, and markets can move through any level.</div>`;
    h+=`<div class="ft">${CLIENT?'':`<a href="calculator.html#${encodeURIComponent(a.sym)}:NS" target="_blank">📈 Full Pivot Report ↗</a><a href="https://ssjs1mu.github.io/jc-stock-analyst/?embed=1&sym=${encodeURIComponent(a.sym)}&go=seven&pdf=1" target="_blank" title="Opens the Seven-Point Advisory Review on the letterhead and the Save as PDF window (takes about a minute to build)">📄 7-Point Report PDF ↗</a>`}<span>${CLIENT?'Joshi\'s Corner AI - Analysis Insight · for information and guidance, not an order':'Advice, not orders'} · levels from NSE prices through the free Yahoo feed (5-min bars leave out the 09:15 auction; day high / low from the live quote) · scanned only when you press Scan.</span></div></div>`;
    return h; }

  /* the advisor's face (22 Dec 2026, Joshi: "give an intellectual face to the advisor") - an original Joshi's Corner illustration: a senior
     market mentor with silver hair, trimmed beard, gold-rimmed spectacles and a navy bandhgala with the gold tree pin */
  /* 22 Dec 2026, Joshi: the Advisor's face is a cartoon look-alike of him drawn from his photo (glasses, swept-back hair, navy suit, gold tie and tree pin) - icons/advisor-toon.svg; his real photo is not on the public pages.
     The drawn mentor (icons/advisor.svg) is only the fallback if the photo cannot load. */
  const AB=(function(){ try{ const s=document.currentScript&&document.currentScript.src; return s?s.replace(/advisor\.js.*$/,''):''; }catch(e){ return ''; } })();
  function face(sz,cls){ return `<img class="jaF jaPh ${cls||''}" src="${AB}icons/advisor-toon.svg?v=1" width="${sz}" height="${sz}" alt="${CLIENT?'AI - Analysis Insight':"Joshi's Corner Advisor"}" onerror="this.onerror=null;this.src='${AB}icons/advisor.svg'">`; }
  let busy=false, CLIENT=false;
  /* 23 Dec 2026 (Joshi): client links show the app's own advisor view - Entry, Desired Exit Price, the new badge and every table - with two
     differences: no "Your Position" line (stay / exit verdict) and no Full Pivot Report link. He is sending this to SSJ Finance compliance for
     confirmation. To switch back to the levels-only client view (renderClient, build 2026-12-23d), set CLIENT_APP=false. */
  const CLIENT_APP=true;
  function recent(){ try{ return JSON.parse(localStorage.getItem('jc_adv_rc')||'[]'); }catch(e){ return []; } }
  function remember(s){ const r=[s].concat(recent().filter(x=>x!==s)).slice(0,8); try{ localStorage.setItem('jc_adv_rc',JSON.stringify(r)); }catch(e){} paintRc(); }
  function paintRc(){ const el=document.getElementById('jaRc'); if(!el) return; const r=recent(); el.innerHTML=r.length?'<span class="mu" style="font:800 10px Inter;color:#6b6a50">Recent:</span>'+r.map(s=>'<button data-s="'+esc(s)+'">'+esc(s)+'</button>').join(''):''; el.style.display=r.length?'':'none'; }
  async function scan(){ if(busy) return; const s=(document.getElementById('jaS').value||'').trim().toUpperCase().replace(/\.(NS|BO)$/,'').replace(/\s+/g,''); if(!s) return;
    const side=document.getElementById('jaSd').value, ord=parseFloat(document.getElementById('jaO').value), ent=parseFloat(document.getElementById('jaE').value), out=document.getElementById('jaB'), go=document.getElementById('jaGo');
    busy=true; go.disabled=true; go.textContent='Scanning…'; out.innerHTML='<div class="ja"><div class="ld">'+face(78,'think')+'<div>'+(CLIENT?'AI - Analysis Insight is reading '+esc(s)+' - levels, volume and F&amp;O build-up…':'The Advisor is reading '+esc(s)+' - volume footprint, Call / Put build-up, levels…')+'</div></div></div>';
    try{ const [R]=await Promise.all([load(s),CLIENT?null:engines()]); const a=analyse(R,side,num(ord)?ord:null,num(ent)?ent:null);
      if(!CLIENT){ const pp=parseFloat(document.getElementById('jaPP').value), tn=parseFloat(document.getElementById('jaTn').value), U=(num(pp)&&pp>0)||(num(tn)&&tn>0)?{p:num(pp)?pp:0,tn:num(tn)?tn:0,tu:document.getElementById('jaTu').value}:null;
        if(U&&U.p>0&&U.tn*({S:1.45,D:1,W:7,M:30.4,Y:365}[U.tu]||1)>=55) U.L=await longData(s).catch(()=>null); a.MC=await macroData().catch(()=>null); try{ a.XD=xd(a,U); fairExit(a); }catch(e){ a.XD={err:'X-Ray / Deep Scan check failed: '+(e.message||e)}; } }
      out.innerHTML=render(a); remember(s); }
    catch(e){ out.innerHTML='<div class="ja"><div class="er">Could not scan '+esc(s)+': '+esc(e.message||e)+'</div></div>'; }
    finally{ busy=false; go.disabled=false; go.textContent='🔍 Scan'; } }
  function open(sym,opt){ opt=opt||{};
    if(!document.getElementById('jaCss')){ const st=document.createElement('style'); st.id='jaCss'; st.textContent=CSS; document.head.appendChild(st); }
    let ov=document.getElementById('jaOv');
    if(!ov){ ov=document.createElement('div'); ov.id='jaOv';
      ov.innerHTML=`<div id="jaP" role="dialog" aria-label="Instant Advisor"><div class="hd"><div class="tt">${face(40)}<h3 id="jaT">Instant Advisor<small>Joshi's Corner · Your Market Mentor</small></h3></div>
        <label>Scrip <input id="jaS" list="jaL" placeholder="e.g. APOLLO" autocomplete="off"><datalist id="jaL"></datalist></label>
        <label class="adv">Position <select id="jaSd"><option value="L">I Hold / Long</option><option value="S">I Am Short</option><option value="N">No Position</option></select></label>
        <label class="adv" title="Your buy (or short) price - optional, for P&amp;L and a stop to cost">Entry <input id="jaE" class="sm" type="number" step="0.05" placeholder="optional"></label>
        <label class="adv" title="The price you want to exit at - the Advisor reads whether it looks reachable, in what time frame and on what trigger">Desired Exit Price <input id="jaO" class="sm" type="number" step="0.05" placeholder="optional"></label>
        <label class="adv xdi" title="Your own predicted price - the Advisor checks it with X-Ray and Deep Scan for the tenure you give">Predicted Price <input id="jaPP" class="sm" type="number" step="0.05" placeholder="optional"></label>
        <label class="adv xdi" title="Time for your predicted price: sessions, calendar days, weeks, months or years from today (up to 5 years)">Tenure <input id="jaTn" class="xs2" type="number" min="1" step="1" placeholder="e.g. 30"><select id="jaTu"><option value="D">Days</option><option value="S">Sessions</option><option value="W">Weeks</option><option value="M">Months</option><option value="Y">Years</option></select></label>
        <button id="jaGo" type="button">🔍 Scan</button><button id="jaX" type="button" title="Close (Esc)">✕</button></div>
        <div class="rc" id="jaRc"></div><div id="jaB"><div class="ja"><div class="ld" id="jaW" style="font-weight:600">${face(78)}<div>Namaste! Type a scrip and press Scan - I'll read its volume, F&amp;O build-up and levels and tell you whether to stay or exit.</div></div></div></div></div>`;
      document.body.appendChild(ov);
      ov.addEventListener('click',e=>{ if(e.target===ov) close(); const b=e.target.closest&&e.target.closest('#jaRc button'); if(b){ document.getElementById('jaS').value=b.dataset.s; scan(); } });
      document.getElementById('jaX').onclick=close; document.getElementById('jaGo').onclick=scan;
      ['jaS','jaO','jaE','jaPP','jaTn'].forEach(id=>document.getElementById(id).addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); scan(); } }));
      document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&document.getElementById('jaOv')&&document.getElementById('jaOv').style.display!=='none') close(); });
      stats().then(ss=>{ if(!ss) return; const dl=document.getElementById('jaL'); if(dl&&!dl.options.length) dl.innerHTML=Object.keys(ss.stocks).sort().map(s=>'<option value="'+esc(s)+'">').join(''); }); }
    if(opt.client&&!CLIENT){ CLIENT=true; document.querySelectorAll('#jaP .xdi').forEach(e=>e.style.display='none');   /* your own prediction: Joshi's app only */ if(!CLIENT_APP) document.getElementById('jaP').classList.add('cl');
      document.getElementById('jaT').innerHTML="AI - Analysis Insight<small>Joshi's Corner · Technical Levels, Not A Call</small>"; document.getElementById('jaP').setAttribute('aria-label','AI - Analysis Insight'); document.querySelectorAll('#jaP .jaF').forEach(i=>i.alt='AI - Analysis Insight'); document.querySelectorAll('#jaP label[title]').forEach(l=>l.title=l.title.replace(/the Advisor/g,'AI - Analysis Insight')); const w=document.getElementById('jaW'); if(w) w.lastElementChild.textContent="Namaste! Type a scrip and press Scan - I'll read its technical levels: where it turns weak, where it turns strong, and the next supports and resistances.";
      if(CLIENT_APP&&w) w.lastElementChild.textContent="Namaste! Type a scrip, and if you like your entry and desired exit price, then press Scan - I'll read its levels, volume and F&O build-up, and whether your desired exit price looks reachable.";
      const sd=document.getElementById('jaSd'); sd.innerHTML=CLIENT_APP?'<option value="L">I Hold</option><option value="N">Not Holding</option>':'<option value="N">Not Holding</option>'; sd.value='N'; }
    if(CLIENT&&!CLIENT_APP){ opt.side='N'; opt.ent=null; }
    if(opt.side) document.getElementById('jaSd').value=opt.side; if(sym||opt.ent!=null){ document.getElementById('jaE').value=num(opt.ent)&&opt.ent>0?(+opt.ent).toFixed(2):''; document.getElementById('jaO').value=''; }
    ov.style.display='flex'; paintRc(); if(sym){ document.getElementById('jaS').value=sym; scan(); } setTimeout(()=>{ try{ document.getElementById('jaS').focus(); }catch(e){} },50); }
  function close(){ const ov=document.getElementById('jaOv'); if(ov) ov.style.display='none'; }
  g.JCADV={open,close,_analyse:analyse,_load:load,_xd:xd,_xdHtml:xdHtml,_gm:growthM,_long:longData,_macro:macroData};
})(window);
