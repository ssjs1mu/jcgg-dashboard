/* Joshi's Corner - per-holding reading for the Client Call page (30 Dec 2026): trend, trading call, investment view, short action with the price to act at,
   money flow and the loss-recovery plan. Same action rules as the Pivot Calculator's Client scan (client-scan.js act()) - change both together.
   Pure functions, no DOM: B = daily bars [{d,o,h,l,c,v}] oldest first, q = live quote {p,pc,o,h,l,v}. Works on live prices (CMP), never the previous close. */
(function(g){
  const f=v=>v==null||!isFinite(v)?'–':Number(v).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2}), sma=(a,n)=>a.length>=n?a.slice(-n).reduce((x,y)=>x+y,0)/n:null;
  /* completed bars + today's live bar */
  function live(B,q,td){ const D=(B||[]).filter(b=>b.d<td&&b.c>0), T=(B||[]).find(b=>b.d===td); if(q&&q.p>0&&(q.d===td||T)) D.push({d:td,o:q.o||(T&&T.o)||q.p,h:Math.max(q.h||0,q.p),l:Math.min(q.l||q.p,q.p),c:q.p,v:q.v||(T&&T.v)||0,live:1}); else if(T&&T.c>0) D.push(T); return D; }
  /* where the close sits in the day's range x traded value = estimated money in (+) / out (-), in rupees; an estimate from prices, not the order book */
  const mf=b=>b.h>b.l&&b.v?((2*b.c-b.h-b.l)/(b.h-b.l))*b.v*(b.h+b.l+b.c)/3:0, tv=b=>(b.v||0)*(b.h+b.l+b.c)/3;
  const flow=(L,n)=>{ const x=L.slice(-n), t=x.reduce((a,b)=>a+tv(b),0); return t?x.reduce((a,b)=>a+mf(b),0)/t:null; };
  function study(g0,B,q,td){ const L=live(B,q,td), o={sym:g0.sym}; if(L.length<25||!q||!(q.p>0)) return Object.assign(o,{act:'No price history',actR:'',ar:0}); const p=q.p, P0=L[L.length-1].d===td?L[L.length-2]:L[L.length-1], P=(P0.h+P0.l+P0.c)/3, c=L.map(b=>b.c);
    o.P=P; o.R1=2*P-P0.l; o.S1=2*P-P0.h; o.R2=P+P0.h-P0.l; o.S2=P-P0.h+P0.l; o.tr=p>o.R1?2:p>P?1:p<o.S1?-2:p<P?-1:0; o.d50=sma(c,50); o.d200=sma(c,200);
    try{ o.sig=g.PF&&PF.wlSig(L,p); }catch(e){ o.sig=null; } o.rsi=o.sig?o.sig.rsi:null; o.atr=o.sig?o.sig.atr:null; o.call=o.sig?(o.sig.call==='AVOID'?'NO TRADE':o.sig.call):null; o.lv=o.sig?o.sig.lv:null;
    o.f1=L[L.length-1].d===td?flow(L,1):null; o.f5=flow(L,5); o.f20=flow(L,20); o.val20=L.slice(-20).reduce((a,b)=>a+tv(b),0)/20; o.fl=o.f5>0.05&&o.f20>0?2:o.f5>0.05?1:o.f5<-0.05&&o.f20<0?-2:o.f5<-0.05?-1:0; if(o.f1!=null&&o.f1<-0.6&&o.fl>-1) o.fl=-1;   /* a day of near-total selling is never shown as balanced */
    const n=L.length, back=k=>n>k?L[n-1-k].c:null; o.c5=back(5); o.c21=back(21); o.hi=Math.max(...L.slice(-250).map(b=>b.h)); o.lo=Math.min(...L.slice(-250).map(b=>b.l));
    o.above=o.d200!=null?p>=o.d200:null; o.inv=o.d200==null?'–':o.above?(o.d50!=null&&p>=o.d50?'▲ Above 50 & 200-DMA':'▲ Above 200-DMA'):(o.d50!=null&&p>=o.d50?'◆ Below 200, Above 50-DMA':'▼ Below 50 & 200-DMA');
    act(o,p,g0.avg); return o; }
  function act(o,p,avg){ const k=o.sig&&o.sig.call, L=o.lv, above=o.above, pl=avg?(p/avg-1)*100:null, hot=o.rsi!=null&&o.rsi>=70, up=[o.R1,o.d50,o.d200].filter(v=>v!=null&&v>p).sort((x,y)=>x-y)[0], dn=[o.S1,o.d50,o.d200].filter(v=>v!=null&&v<p).sort((x,y)=>y-x)[0]||(o.S2<p?o.S2:p*0.97); let a='Hold', r='', t=0;
    if(k==='SELL'){ if(above===false){ a='Exit On Rise / Reduce'; r='Sell near '+f(up||o.R1)+(L?' · below '+f(L.t1)+' weaker':''); t=3; } else if(pl!=null&&pl>0){ a='Book Part Profit'; r='Book near '+f(Math.max(p,o.R1||p))+' · trail SL '+f(dn); t=2; } else { a='Hold · Strict SL'; r='Exit below '+f(dn)+(up?' · reduce near '+f(up):''); t=2; } }
    else if(k==='BUY'){ if(above===false){ a='Trading Buy Only · No Averaging'; r=L?'Above '+f(L.en)+' · SL '+f(L.sl)+' · T1 '+f(L.t1):''; t=1; } else if(hot&&pl!=null&&pl>15){ a='Hold · Book Part At T1'; r=L?'Book '+f(L.t1)+' · trail SL '+f(L.sl):''; } else { a='Hold / Add'; r=L?'Add above '+f(L.en)+' · SL '+f(L.sl)+' · T1 '+f(L.t1):''; } }
    else if(hot&&pl!=null&&pl>20){ a='Book Part Profit'; r='Book near '+f(Math.max(p,o.R1||p))+' · trail SL '+f(dn); t=2; } else if(above===false){ a=pl!=null&&pl<-15?'Hold · No Averaging':'Hold · Wait'; r='Review above 200-DMA '+f(o.d200)+' · support '+f(dn); t=1; } else { a='Hold'; r='SL '+f(dn)+(up?' · next '+f(up):''); }
    o.act=a; o.actR=r; o.ar=t; o.dn=dn; o.up=up; }
  /* loss-recovery plan of one scrip. x = {bal, q, avg, p, st (study), keep (share of the sale value kept after charges), w (client portfolio value), qf(need,entry,target) -> qty} */
  function recover(x){ const p=x.p, s=x.st||{}, L=s.lv, o={bal:x.bal}; if(!(p>0)) return Object.assign(o,{k:0,plan:'No live price',how:''});
    if(x.q>0&&x.avg){ o.rp=(x.avg+x.bal/x.q)/(x.keep||0.997); o.gap=(o.rp/p-1)*100; const now=x.q*(p*(x.keep||0.997)-x.avg), days=s.atr?Math.max(0,(o.rp-p)/(s.atr*0.35)):null; o.now=now; o.days=days;
      if(o.gap<=0) Object.assign(o,{k:3,plan:'Recovered At CMP: Book Now',how:'Sell '+f(p)+' books ₹'+Math.round(now).toLocaleString('en-IN')+' and clears the loss. Strong trend: sell enough to clear, trail the rest at '+f(s.dn)});
      else if(o.gap<=5) Object.assign(o,{k:3,plan:'Close: Sell At Recovery Price',how:'Place sell at '+f(o.rp)+' · protect at '+f(s.dn)});
      else if(s.call==='SELL') Object.assign(o,{k:1,plan:'Do Not Wait: Reduce On Rise',how:'Trend is down. Reduce near '+f(s.up||s.R1)+' and re-enter after it turns'});
      else if(o.gap<=15) Object.assign(o,{k:2,plan:'Hold For Recovery',how:'Target '+f(o.rp)+' · first resistance '+f(s.up||s.R1)+' · SL '+f(s.dn)});
      else Object.assign(o,{k:1,plan:'Recover In Parts',how:'Book part near '+f(s.up||s.R1)+', buy back near '+f(s.S1)+'. Each round cuts the '+o.gap.toFixed(0)+'% gap'});
      if(s.call==='BUY'&&L&&s.above&&o.gap>5&&x.qf&&L.t2>x.avg){ const n=x.qf(Math.max(0,x.bal-x.q*(L.t2-x.avg)),L.en,L.t2); if(n&&n*L.en<=x.w*0.2) o.how+=' · or add '+n.toLocaleString('en-IN')+' above '+f(L.en)+', T2 '+f(L.t2)+', SL '+f(L.sl); } }
    else { if(s.call==='BUY'&&L){ const n=x.qf&&x.qf(x.bal,L.en,L.t2), v=n?n*L.en:null; if(n&&v<=x.w*0.25) Object.assign(o,{k:3,plan:'Re-Enter Now',how:'Buy '+n.toLocaleString('en-IN')+' above '+f(L.en)+' (₹'+Math.round(v).toLocaleString('en-IN')+') · SL '+f(L.sl)+' · T2 '+f(L.t2)+' recovers all · if the SL hits, loss grows by ₹'+Math.round(n*(L.en-L.sl)).toLocaleString('en-IN'),n,v}); else { const n3=x.w>0?Math.floor(x.w*0.1/L.en):0, gain=n3*(L.t2-L.en); Object.assign(o,n3>0?{k:2,plan:'Re-Enter Small: Recover In Steps',how:'Buy '+n3.toLocaleString('en-IN')+' above '+f(L.en)+' · SL '+f(L.sl)+' · T2 '+f(L.t2)+' recovers '+Math.min(100,gain/x.bal*100).toFixed(0)+'% · if the SL hits, loss grows by ₹'+Math.round(n3*(L.en-L.sl)).toLocaleString('en-IN'),n:n3}:{k:1,plan:'Signal Is Buy: Size By Funds',how:'Above '+f(L.en)+' · SL '+f(L.sl)+' · T2 '+f(L.t2)}); } }
      else Object.assign(o,{k:0,plan:'Wait For A Buy Signal',how:s.R1?'Turns better above '+f(Math.max(s.R1,s.above===false&&s.d50>p?s.d50:0))+'. Do not chase the loss':''}); }
    return o; }
  g.HADV={study,recover,flow,live,mf,tv};
})(typeof window!=='undefined'?window:globalThis);
