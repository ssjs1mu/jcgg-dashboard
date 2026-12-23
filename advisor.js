/* Joshi's Corner - 🧭 INSTANT ADVISOR (header badge, added by appbar.js; this file loads on the first tap of the badge).
   22 Dec 2026, asked by Joshi: type a scrip, submit, and get in one screen the volume footprint, the Call / Put (F&O OI) build-up, support and
   resistance, the expected direction (up / down / sideways) and a STAY / HOLD TIGHT / EXIT view with price levels - an instant help to decide
   whether to remain in or exit a call. It also answers the pending-order question ("a sell order filled in part at
   the day high and the price came back down - will it fill the rest, or modify?"), so the form also takes a pending order price and
   says whether it is likely to fill today / in 1-2 sessions, and where to modify it.
   Data (fetched ONLY on Scan, never on a timer - Apps Script quota): 1y daily + 5d 5-min bars from Yahoo through the backend (action=fetch),
   the live quote (action=liveq), the F&O end-of-day file (nextcalls/fno.json, GitHub, no quota) with the office-PC live OI reading over it
   (action=fno_live, market hours only), delivery % from the Stock Analyst stock_stats.json (GitHub). 4 backend calls per scan at most.
   Everything shown is computed from those; a block whose data is missing says so. Advice, not orders. */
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
    const [d,i5,lq,fe,fl,ss]=await Promise.all([be(yh('1y','1d')),be(yh('5d','5m')),be('action=liveq&symbols='+encodeURIComponent(ys)),fnoEod(),fnoHrs?be('action=fno_live'):Promise.resolve(null),stats()]);
    const B=chart(d,false), M=chart(i5,true), q=lq&&lq.q&&lq.q[ys];
    return {sym,B,M,Q:q&&q[0]>0?q:null,FE:fe,FL:fl&&fl.at&&isoI(new Date(fl.at).getTime())===isoI()?fl:null,SS:ss&&ss.stocks&&ss.stocks[sym]||null,ssDate:ss&&ss.date};
  }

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
    return {sym:R.sym,cmp,dayPct,prevC,T,live,P,WP,A,R14,ST,e9:e9[n-1],e21:e21[n-1],e50:e50[n-1],e200:e200?e200[n-1]:null,FP,F,RES,SUP,V,sc,bias,X,O,N,PL,PS,todayHi,todayLo,nxtHi,nxtLo,pb,side,ent,h52,l52,hi20,lo20,pv:B[n-2],ssDate:R.ssDate,qt:R.Q&&num(R.Q[7])?(R.Q[7]>1e12?R.Q[7]:R.Q[7]*1000):null}; }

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
.ja table{table-layout:auto!important;width:100%!important}.ja th,.ja td{text-align:left!important;text-transform:none!important;width:auto!important;min-width:0!important;max-width:none!important;white-space:normal!important;letter-spacing:0!important;overflow:visible!important;text-overflow:clip!important}.ja td.n,.ja th.n{text-align:right!important;white-space:nowrap!important}.ja .bx{min-width:0}
#jaP.cl .hd label.adv{display:none!important}
.ja .kl{display:flex;gap:12px;align-items:flex-start;border-radius:12px;padding:8px 12px;background:linear-gradient(135deg,#123566,#0b2447);color:#fff}.ja .kl .kh{font:900 15px Inter,sans-serif;color:#FFD76A}.ja .kl ul{margin:4px 0 2px;padding-left:18px;font:600 12.5px/1.45 Inter,sans-serif}.ja .kl .kn{font:600 10.5px Inter,sans-serif;color:#b9c8e6}
.ja .disc{margin-top:10px;border:1px solid #E0B25A;background:#FFF4E0;border-radius:12px;padding:8px 12px;font:600 11.5px/1.5 Inter,sans-serif;color:#3a2a00}.ja .disc b{color:#8a5a00}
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
  /* ---------- client links (23 Dec 2026, Joshi: "I am not a SEBI-registered adviser and I don't believe in giving calls, but the client's first query
     is 'kya lagta hai' - redesign so it meets client queries and doesn't neglect SEBI regulations"). SEBI's RA FAQs (Jul 2025) treat buy / sell / hold
     or target views on a named stock - by any method, technical analysis included - as research; statistical summaries are exempt. So client mode
     shows only statistical facts about past prices: no verdict, no up / down bias, no stop, target, likely range, Hold / Exit or order check, and
     no support / resistance wording. Joshi's own header badge keeps the full view (his choice, 23 Dec 2026). ---------- */
  function renderClient(a){
    const stamp=new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).replace(',','').replace(/\//g,'-');
    const qT=a.qt?new Date(a.qt).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false}):null, FP=a.FP;
    const rel=(v,base)=>num(v)&&num(base)&&base>0?Math.abs(pct(v,base)).toFixed(1)+'% '+(v>=base?'above':'below'):'';
    const L=[];
    L.push((a.live?'Trading at ':'Closed at ')+fx(a.cmp)+' ('+pc(a.dayPct)+')'+(a.live?' so far today, ':' ')+'after a range of '+fx(a.T.l)+' to '+fx(a.T.h)+'.');
    const av=[]; if(num(a.e50)) av.push(rel(a.cmp,a.e50)+' its 50-day average'); if(num(a.e200)) av.push(rel(a.cmp,a.e200)+' its 200-day average'); if(av.length) L.push('Price is '+av.join(' and ')+'.');
    const vr=[]; if(num(FP.rel)) vr.push('Volume '+(a.live?'so far is ':'was ')+FP.rel.toFixed(2)+'× the 20-day average'); if(num(a.R14)) vr.push('RSI 14 is '+a.R14.toFixed(1)+' on its 0-100 scale'); if(vr.length) L.push(vr.join('; ')+'.');
    if(num(a.h52)&&num(a.l52)) L.push('Over 52 weeks it traded between '+fx(a.l52)+' and '+fx(a.h52)+'; today it is '+rel(a.cmp,a.l52)+' the low and '+rel(a.cmp,a.h52)+' the high.');
    const fr=(k,v,s)=>`<tr><td>${k}</td><td class="n"><b>${v}</b></td><td><small>${s||''}</small></td></tr>`;
    const t1=`<table><tbody>${fr(a.live?'Last Price':'Close',fx(a.cmp),pc(a.dayPct)+' vs previous close '+fx(a.prevC))}${fr('Day Range',fx(a.T.l)+' – '+fx(a.T.h),'')}${fr('Volume',fv(FP.vol),num(FP.rel)?FP.rel.toFixed(2)+'× 20-day average '+fv(FP.avg20):'')}${num(FP.dp)?fr('Delivery',FP.dp.toFixed(1)+'%',a.ssDate?'on '+esc(String(a.ssDate).split('-').reverse().join('-')):'last session'):''}${FP.pf?fr(FP.days+'-Day Busiest Price',fx(FP.pf.poc),'70% of volume traded '+fx(FP.pf.val)+' – '+fx(FP.pf.vah)):''}</tbody></table>`;
    const t2=`<table><tbody>${num(a.e50)?fr('50-Day Average',fx(a.e50),'price '+rel(a.cmp,a.e50)):''}${num(a.e200)?fr('200-Day Average',fx(a.e200),'price '+rel(a.cmp,a.e200)):''}${num(a.R14)?fr('RSI 14',a.R14.toFixed(1),'scale 0-100 · 30 low · 70 high'):''}${num(FP.vwap)?fr(a.live?"Today's VWAP":'Last Session VWAP',fx(FP.vwap),'price '+rel(a.cmp,FP.vwap)):''}${fr('20-Day Range',fx(a.lo20)+' – '+fx(a.hi20),'')}</tbody></table>`;
    const F=a.F; let t3;
    if(!F) t3=`<div style="padding:10px 9px">${esc(a.sym)} is not in F&amp;O - cash segment only, so there is no futures or options open-interest data.</div>`;
    else { const E=F.E, f0=E&&E.futs&&E.futs[0];
      t3=`<table><tbody>${num(F.oi_chg_pct)?fr('Futures Open Interest',pc(F.oi_chg_pct),'change'):''}${f0?fr('Current Month Future',fx(f0[1]),'expiry '+esc(String(f0[0]).split('-').reverse().join('-'))):''}${num(F.pcr)?fr('Put-Call Ratio (OI)',F.pcr.toFixed(2),''):''}${num(F.ce_chg_pct)?fr('Call OI Change',pc(F.ce_chg_pct),''):''}${num(F.pe_chg_pct)?fr('Put OI Change',pc(F.pe_chg_pct),''):''}${num(F.ce_wall)?fr('Highest Call OI Strike',fx(F.ce_wall),''):''}${num(F.pe_wall)?fr('Highest Put OI Strike',fx(F.pe_wall),''):''}</tbody></table><div class="mu" style="padding:3px 8px 6px;font-size:10px">Source: ${esc(F.src)}</div>`; }
    const hist=[]; if(FP.hi) hist.push([a.live?"Today's High":"Day's High",FP.hi.p,FP.hi.t]); else hist.push(["Day's High",a.T.h,'']); if(FP.lo) hist.push([a.live?"Today's Low":"Day's Low",FP.lo.p,FP.lo.t]); else hist.push(["Day's Low",a.T.l,'']);
    if(a.pv&&a.pv.d!==a.T.d){ hist.push(['Previous Session High',a.pv.h,a.pv.d.split('-').reverse().join('-')]); hist.push(['Previous Session Low',a.pv.l,a.pv.d.split('-').reverse().join('-')]); }
    hist.push(['20-Day High',a.hi20,'']); hist.push(['20-Day Low',a.lo20,'']); if(num(a.h52)) hist.push(['52-Week High',a.h52,'']); if(num(a.l52)) hist.push(['52-Week Low',a.l52,'']);
    const t4=`<table><thead><tr><th>Price Point</th><th class="n">Price</th><th class="n">From Now</th><th>When</th></tr></thead><tbody>${hist.map(r=>`<tr><td>${r[0]}</td><td class="n"><b>${fx(r[1])}</b></td><td class="n">${pc(pct(r[1],a.cmp))}</td><td><small>${esc(r[2]||'')}</small></td></tr>`).join('')}</tbody></table>`;
    return `<div class="ja jac"><div class="top"><div class="id"><b class="s">${esc(a.sym)}</b><div class="px">${fx(a.cmp)} <span style="font-size:14px">${pc(a.dayPct)}</span></div>
      <small>${a.live?'Live':'Last close'}${qT?' · quote '+qT+' IST':''} · Day H / L ${fx(a.T.h)} / ${fx(a.T.l)}</small><small>${esc(a.sym)} · Stock Snapshot · ${stamp} IST</small></div>
      <div class="kl"><div class="fw">${face(62)}</div><div><div class="kh">Kya Lagta Hai? What The Chart Shows Today</div><ul>${L.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul><div class="kn">These are facts about past prices. They do not say where the price will go.</div></div></div></div>
      <div class="grid"><div class="bx"><h4>📋 Price &amp; Volume Facts</h4>${t1}</div><div class="bx"><h4>📐 Averages &amp; Momentum (Facts)</h4>${t2}</div><div class="bx"><h4>⚡ F&amp;O Open Interest (Facts)</h4>${t3}</div></div>
      <div class="bx" style="margin-top:10px"><h4>🕰 Prices Traded Before (History, Not Targets)</h4>${t4}</div>
      <div class="disc"><b>Please Read</b><br>This is an educational snapshot of public price data. It is not investment advice, a research report or a recommendation to buy, sell or hold any security. Joshi's Corner is not registered with SEBI as an Investment Adviser or Research Analyst. Decide with your own judgement or a SEBI-registered adviser.<br><b>No price targets, stop-losses or Hold / Exit views are shown here.</b></div>
      <div class="ft"><span>Joshi's Corner Stock Snapshot · public NSE prices through the free Yahoo feed (5-min bars leave out the 09:15 auction; day high / low from the live quote) · read only when you press Scan.</span></div></div>`; }
  function render(a){
    if(CLIENT) return renderClient(a);
    const stamp=new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).replace(',','').replace(/\//g,'-');
    const qT=a.qt?new Date(a.qt).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false}):null;
    const sideTx=a.side==='L'?'You hold / long':a.side==='S'?'You are short':'No position';
    let h=`<div class="ja"><div class="top"><div class="id"><b class="s">${esc(a.sym)}</b> <span class="bp">${a.bias[1]} ${a.bias[0]} · score ${a.sc}</span><div class="px">${fx(a.cmp)} <span style="font-size:14px" class="${a.dayPct>=0?'':''}">${pc(a.dayPct)}</span></div>
      <small>${a.live?'Live':'Last close'}${qT?' · quote '+qT+' IST':''} · Day H / L ${fx(a.T.h)} / ${fx(a.T.l)} · ATR 14 ${fx(a.A)} (${pc(a.A/a.cmp*100).replace('+','')})</small><small>${esc(a.sym)} · Instant Advisor · ${stamp} IST · ${sideTx}${num(a.ent)?' · entry '+fx(a.ent)+(num(a.X.pnl)?' ('+pc(a.X.pnl)+')':''):''}</small></div>
      <div class="vd ${a.X.c}"><div class="fw">${face(62)}<small>Advisor's View</small></div><div class="vt2"><div class="v">${a.X.v}</div><div class="h">${esc(a.X.h)}</div><div class="s">${esc(a.X.s)}</div></div></div></div>`;
    if(a.O){ const o=a.O; h+=`<div class="ord">📝 <b>Pending ${o.up?'sell / target':'buy / stop'} order ${fx(o.ord)}</b> (${pc(o.need)} from CMP) · ${a.live?`Today till 15:30: <span class="lk ${o.lt}">${o.lt}</span> <small class="mu">(likely reach ${fx(o.tH)})</small> · `:''}Next 1-2 sessions: <span class="lk ${o.ln}">${o.ln}</span> <small class="mu">(reach ${fx(o.nH)})</small><br>👉 <b>${esc(o.act)}</b></div>`; }
    /* levels ladder */
    const lr=(c,t)=>`<tr class="${t}"><td>${t==='r'?'R':'S'}${c.i}</td><td class="n"><b>${fx(c.p)}</b></td><td class="n ${t==='r'?'up':'dn'}">${pc(pct(c.p,a.cmp))}</td><td>${'★'.repeat(c.st)}<br><small>${esc(c.k.join(' · '))}</small></td></tr>`;
    const R3=a.RES.slice(0,3).map((c,i)=>Object.assign({i:i+1},c)).reverse(), S3=a.SUP.slice(0,3).map((c,i)=>Object.assign({i:i+1},c));
    const lad=`<table><thead><tr><th>Level</th><th class="n">Price</th><th class="n">From CMP</th><th>Strength · Made Of</th></tr></thead><tbody>${R3.map(c=>lr(c,'r')).join('')}<tr class="cmp"><td>CMP</td><td class="n">${fx(a.cmp)}</td><td class="n">${pc(a.dayPct)}</td><td>${a.bias[1]} ${a.bias[0]}</td></tr>${S3.map(c=>lr(c,'s')).join('')}</tbody></table>`;
    /* action plan */
    const Pp=a.side==='S'?a.PS:a.PL, Px=a.side==='S'?a.PL:a.PS;
    const prow=(k,v,t,cx)=>`<tr><td>${k}</td><td class="n ${cx||''}"><b>${fx(v)}</b></td><td class="n">${pc(pct(v,a.cmp))}</td><td><small>${t}</small></td></tr>`;
    const longRows=prow('Stop (Long)',a.PL.st,'15-min close'+(a.PL.note?' · '+a.PL.note:''),'dn')+prow('T1 (Long)',a.PL.T1,'today / 1-2 sessions','up')+prow('T2 (Long)',a.PL.T2,'2-5 sessions','up');
    const shortRows=prow('Stop (Short)',a.PS.st,'15-min close'+(a.PS.note?' · '+a.PS.note:''),'up')+prow('T1 (Short)',a.PS.T1,'today / 1-2 sessions','dn')+prow('T2 (Short)',a.PS.T2,'2-5 sessions','dn');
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
    h+=`<div class="ft">${CLIENT?'':`<a href="calculator.html#${encodeURIComponent(a.sym)}:NS" target="_blank">📈 Full Pivot Report ↗</a>`}<span>${CLIENT?'Joshi\'s Corner Instant Advisor · for information and guidance, not an order':'Advice, not orders'} · levels from NSE prices through the free Yahoo feed (5-min bars leave out the 09:15 auction; day high / low from the live quote) · scanned only when you press Scan.</span></div></div>`;
    return h; }

  /* the advisor's face (22 Dec 2026, Joshi: "give an intellectual face to the advisor") - an original Joshi's Corner illustration: a senior
     market mentor with silver hair, trimmed beard, gold-rimmed spectacles and a navy bandhgala with the gold tree pin */
  /* 22 Dec 2026, Joshi: the Advisor's face is a cartoon look-alike of him drawn from his photo (glasses, swept-back hair, navy suit, gold tie and tree pin) - icons/advisor-toon.svg; his real photo is not on the public pages.
     The drawn mentor (icons/advisor.svg) is only the fallback if the photo cannot load. */
  const AB=(function(){ try{ const s=document.currentScript&&document.currentScript.src; return s?s.replace(/advisor\.js.*$/,''):''; }catch(e){ return ''; } })();
  function face(sz,cls){ return `<img class="jaF jaPh ${cls||''}" src="${AB}icons/advisor-toon.svg?v=1" width="${sz}" height="${sz}" alt="Joshi's Corner Advisor" onerror="this.onerror=null;this.src='${AB}icons/advisor.svg'">`; }
  let busy=false, CLIENT=false;
  function recent(){ try{ return JSON.parse(localStorage.getItem('jc_adv_rc')||'[]'); }catch(e){ return []; } }
  function remember(s){ const r=[s].concat(recent().filter(x=>x!==s)).slice(0,8); try{ localStorage.setItem('jc_adv_rc',JSON.stringify(r)); }catch(e){} paintRc(); }
  function paintRc(){ const el=document.getElementById('jaRc'); if(!el) return; const r=recent(); el.innerHTML=r.length?'<span class="mu" style="font:800 10px Inter;color:#6b6a50">Recent:</span>'+r.map(s=>'<button data-s="'+esc(s)+'">'+esc(s)+'</button>').join(''):''; el.style.display=r.length?'':'none'; }
  async function scan(){ if(busy) return; const s=(document.getElementById('jaS').value||'').trim().toUpperCase().replace(/\.(NS|BO)$/,'').replace(/\s+/g,''); if(!s) return;
    const side=document.getElementById('jaSd').value, ord=parseFloat(document.getElementById('jaO').value), ent=parseFloat(document.getElementById('jaE').value), out=document.getElementById('jaB'), go=document.getElementById('jaGo');
    busy=true; go.disabled=true; go.textContent='Scanning…'; out.innerHTML='<div class="ja"><div class="ld">'+face(78,'think')+'<div>'+(CLIENT?'Reading the price facts of '+esc(s)+'…':'The Advisor is reading '+esc(s)+' - volume footprint, Call / Put build-up, levels…')+'</div></div></div>';
    try{ const R=await load(s); const a=analyse(R,side,num(ord)?ord:null,num(ent)?ent:null); out.innerHTML=render(a); remember(s); }
    catch(e){ out.innerHTML='<div class="ja"><div class="er">Could not scan '+esc(s)+': '+esc(e.message||e)+'</div></div>'; }
    finally{ busy=false; go.disabled=false; go.textContent='🔍 Scan'; } }
  function open(sym,opt){ opt=opt||{};
    if(!document.getElementById('jaCss')){ const st=document.createElement('style'); st.id='jaCss'; st.textContent=CSS; document.head.appendChild(st); }
    let ov=document.getElementById('jaOv');
    if(!ov){ ov=document.createElement('div'); ov.id='jaOv';
      ov.innerHTML=`<div id="jaP" role="dialog" aria-label="Instant Advisor"><div class="hd"><div class="tt">${face(40)}<h3 id="jaT">Instant Advisor<small>Joshi's Corner · Your Market Mentor</small></h3></div>
        <label>Scrip <input id="jaS" list="jaL" placeholder="e.g. APOLLO" autocomplete="off"><datalist id="jaL"></datalist></label>
        <label class="adv">Position <select id="jaSd"><option value="L">I Hold / Long</option><option value="S">I Am Short</option><option value="N">No Position</option></select></label>
        <label class="adv" title="A pending order you want checked - will it fill today, or should it be modified?">Order Price <input id="jaO" class="sm" type="number" step="0.05" placeholder="optional"></label>
        <label class="adv" title="Your buy (or short) price - optional, for P&amp;L and a stop to cost">Entry <input id="jaE" class="sm" type="number" step="0.05" placeholder="optional"></label>
        <button id="jaGo" type="button">🔍 Scan</button><button id="jaX" type="button" title="Close (Esc)">✕</button></div>
        <div class="rc" id="jaRc"></div><div id="jaB"><div class="ja"><div class="ld" id="jaW" style="font-weight:600">${face(78)}<div>Namaste! Type a scrip and press Scan - I'll read its volume, F&amp;O build-up and levels and tell you whether to stay or exit.</div></div></div></div></div>`;
      document.body.appendChild(ov);
      ov.addEventListener('click',e=>{ if(e.target===ov) close(); const b=e.target.closest&&e.target.closest('#jaRc button'); if(b){ document.getElementById('jaS').value=b.dataset.s; scan(); } });
      document.getElementById('jaX').onclick=close; document.getElementById('jaGo').onclick=scan;
      ['jaS','jaO','jaE'].forEach(id=>document.getElementById(id).addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); scan(); } }));
      document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&document.getElementById('jaOv')&&document.getElementById('jaOv').style.display!=='none') close(); });
      stats().then(ss=>{ if(!ss) return; const dl=document.getElementById('jaL'); if(dl&&!dl.options.length) dl.innerHTML=Object.keys(ss.stocks).sort().map(s=>'<option value="'+esc(s)+'">').join(''); }); }
    if(opt.client&&!CLIENT){ CLIENT=true; document.getElementById('jaP').classList.add('cl'); document.getElementById('jaP').setAttribute('aria-label','Stock Snapshot');
      document.getElementById('jaT').innerHTML="Stock Snapshot<small>Joshi's Corner · Chart Facts, Not Advice</small>"; const w=document.getElementById('jaW'); if(w) w.lastElementChild.textContent="Namaste! Type a scrip and press Scan to see today's price facts - where it closed, volume, averages and past price points. Facts only, not advice.";
      const sd=document.getElementById('jaSd'); sd.innerHTML='<option value="N">Not Holding</option>'; sd.value='N'; }
    if(CLIENT){ opt.side='N'; opt.ent=null; }
    if(opt.side) document.getElementById('jaSd').value=opt.side; if(sym||opt.ent!=null){ document.getElementById('jaE').value=num(opt.ent)&&opt.ent>0?(+opt.ent).toFixed(2):''; document.getElementById('jaO').value=''; }
    ov.style.display='flex'; paintRc(); if(sym){ document.getElementById('jaS').value=sym; scan(); } setTimeout(()=>{ try{ document.getElementById('jaS').focus(); }catch(e){} },50); }
  function close(){ const ov=document.getElementById('jaOv'); if(ov) ov.style.display='none'; }
  g.JCADV={open,close,_analyse:analyse,_load:load};
})(window);
