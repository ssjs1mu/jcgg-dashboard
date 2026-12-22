/* Joshi's Corner - shared interactive chart (JCChart) for every page.
   Candles + volume with selectable indicators: EMA 9 / 21 / 50, Bollinger (20,2), Supertrend (10,3), VWAP (intraday), previous-bar
   pivots, the frozen call (entry / SL / T1 / T2) and RSI 14 / MACD (12,26,9) panes. Timeframes: 15 m, 1 h, Day (loader supplied by the page).
   JCChart.mount(el, {sym, load:async tf=>bars, call:{side,en,sl,t1,t2}, tf:'D', live:JCChart.liveq(backend,'SYM.NS')})   bars = [{t (unix s) , o,h,l,c,v}] or daily {d:'YYYY-MM-DD',...} */
(function(g){
  if(g.JCChart) return;
  const LWC='https://cdn.jsdelivr.net/npm/lightweight-charts@5.0.8/dist/lightweight-charts.standalone.production.js';
  const js=(src,ok0)=>ok0?Promise.resolve():new Promise((ok,no)=>{ const e=document.createElement('script'); e.src=src; e.onload=ok; e.onerror=()=>no(new Error('chart library blocked')); document.head.appendChild(e); });
  /* jc-fp.js = Volume Footprint + Manual ATR (shared by every chart); a page that has not loaded it gets it here */
  const lib=()=>Promise.all([js(LWC,g.LightweightCharts),js('jc-fp.js?v=5',g.JCX).catch(()=>0)]);
  const IND=[['e9','EMA 9','#f2a900'],['e21','EMA 21','#2f6fd0'],['e50','EMA 50','#8e44ad'],['bb','Bollinger','#7d8ea8'],['st','Supertrend','#0F9A72'],['vw','VWAP','#e84393'],['pv','Pivots','#6d7f99'],['vol','Volume','#9aa9c0'],['rsi','RSI 14','#d98a00'],['macd','MACD + histogram','#2f6fd0'],['sg','Buy / sell signals','#0F9A72'],['call','Call levels','#12233f']];
  const KEY='jc_chart_ind2', on=()=>{ try{ return Object.assign({e9:1,e21:1,e50:0,bb:0,st:1,vw:1,pv:0,vol:1,rsi:1,macd:1,sg:1,call:1},JSON.parse(localStorage.getItem(KEY)||'{}')); }catch(e){ return {e9:1,e21:1,st:1,vw:1,vol:1,rsi:1,call:1}; } };
  function ema(a,n){ const k=2/(n+1), o=[]; let e=null; a.forEach(x=>{ e=x==null?e:e==null?x:x*k+e*(1-k); o.push(e); }); return o; }
  function css(){ if(document.getElementById('jchCss')) return; const s=document.createElement('style'); s.id='jchCss';
    s.textContent='.jch{border:1px solid #CFC9A3;border-radius:10px;background:#fff;overflow:hidden}.jch .bar{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;padding:6px 8px;background:#F7F4E6;border-bottom:1px solid #E5DFC0;font:700 11.5px Inter,Segoe UI,sans-serif;color:#2E2C14}'+
      '.jch .bar b{font:900 13px Inter}.jch .tf button{border:1px solid #CFC9A3;background:#fff;border-radius:6px;padding:2px 9px;font:800 11px Inter;cursor:pointer;margin-right:3px}.jch .tf button.on{background:#3f3c00;color:#fff;border-color:#3f3c00}'+
      '.jch label{display:inline-flex;align-items:center;gap:3px;cursor:pointer;white-space:nowrap}.jch label i{display:inline-block;width:10px;height:3px;border-radius:2px}.jch .box{height:430px}.jch .ft{padding:4px 8px;font:600 11px Inter;color:#5b5a48;background:#FBFAF3;border-top:1px solid #E5DFC0}';
    document.head.appendChild(s); }
  /* today's candle from the live quote (Joshi, 22 Dec 2026: Apollo high 419.15, chart 418.30). Yahoo's 5 / 15 / 60-minute bars miss the 09:15 opening-auction
     trade (the first bar opens at the previous close) and a cached daily bar keeps the high / low of the moment it loaded. q = {o,h,l,c,v,t (unix s)} from action=liveq:
     daily - today's bar takes the exchange open / high / low / LTP (or is added); intraday - first bar of today opens at the real open, last bar closes at the LTP,
     a day high / low missing from the bars goes on the first bar when nearer the open (auction spike), else on the last bar (latest move not in the bars yet) */
  const dOf=b=>b.d||new Date((b.t+19800)*1000).toISOString().slice(0,10);
  function liveDay(B,q,daily){ if(!B||!B.length||!q||!(q.c>0)) return B; const td=new Date(((q.t||Date.now()/1000)+19800)*1000).toISOString().slice(0,10), R=B.map(b=>Object.assign({},b));
    if(daily){ const L=R[R.length-1];
      if(dOf(L)===td){ if(q.o>0) L.o=q.o; if(q.h>0) L.h=Math.max(L.h,q.h); if(q.l>0) L.l=Math.min(L.l,q.l); L.c=q.c; L.h=Math.max(L.h,L.c,L.o); L.l=Math.min(L.l,L.c,L.o); }
      else if(dOf(L)<td&&q.o>0) R.push({d:td,o:q.o,h:Math.max(q.h||0,q.c,q.o),l:Math.min(q.l>0?q.l:q.c,q.c,q.o),c:q.c,v:q.v||0}); return R; }
    const ix=[]; R.forEach((b,i)=>{ if(b.t!=null&&dOf(b)===td) ix.push(i); }); if(!ix.length) return R; const F=R[ix[0]], L=R[ix[ix.length-1]];
    if(q.o>0){ F.o=q.o; F.h=Math.max(F.h,q.o); F.l=Math.min(F.l,q.o); } L.c=q.c; L.h=Math.max(L.h,q.c); L.l=Math.min(L.l,q.c);
    let mh=-Infinity, ml=Infinity; ix.forEach(i=>{ mh=Math.max(mh,R[i].h); ml=Math.min(ml,R[i].l); }); const at=v=>q.o>0&&Math.abs(v-q.o)<=Math.abs(v-q.c)?F:L;
    if(q.h>mh) at(q.h).h=q.h; if(q.l>0&&q.l<ml) at(q.l).l=q.l; return R; }
  /* live-quote reader for a chart: JCChart.liveq(backend, 'APOLLO.NS') -> async () => {o,h,l,c,v,t} (liveq row = [ltp, prev close, open, high, low, volume, avg vol, time, 52wH, 52wL]) */
  const liveq=(be,y)=>async()=>{ const j=await fetch(be+'?action=liveq&symbols='+encodeURIComponent(y)).then(r=>r.json()), q=j&&j.q&&j.q[y]; return q&&q[0]>0?{c:q[0],o:q[2],h:q[3],l:q[4],v:q[5],t:q[7]}:null; };
  const mktOn=()=>{ const n=new Date(Date.now()+19800000), d=n.getUTCDay(), m=n.getUTCHours()*60+n.getUTCMinutes(); return d>0&&d<6&&m>=555&&m<=935; };
  async function mount(el,o){ css(); const ST={tf:o.tf||'D',on:on(),bars:null,chart:null}, NS=!!o.noSignals; if(NS){ ST.on.sg=0; ST.on.call=0; }   /* noSignals (client page): indicators only - no buy / sell arrows, signal table, MACD signal marks or call levels */
    el.innerHTML=`<div class="jch"><div class="bar"><b>${o.sym}</b><span class="tf">${(o.has5?[['5','5 m']]:[]).concat([['15','15 m'],['60','1 h'],['D','Day']]).map(([k,l])=>`<button type="button" data-tf="${k}" class="${k===ST.tf?'on':''}">${l}</button>`).join('')}</span>`+
      IND.filter(([k])=>!NS||(k!=='sg'&&k!=='call')).map(([k,l,c])=>`<label title="Show / hide ${l}"><input type="checkbox" data-ind="${k}" ${ST.on[k]?'checked':''}><i style="background:${c}"></i>${l}</label>`).join('')+`</div><div class="box"></div><div class="ft">loading…</div></div>`;
    const box=el.querySelector('.box'), ft=el.querySelector('.ft');
    const xsig=()=>g.JCX?JSON.stringify([JCX.get().band,JCX.get().atr]):''; let XS=null, xoff=null;
    const xinit=()=>{ if(!g.JCX||xoff) return; JCX.button(el.querySelector('.bar'),{sym:o.sym,bars:()=>ST.bars}); XS=xsig(); xoff=JCX.on(()=>{ const k=xsig(); if(k!==XS){ XS=k; draw(); } }); };   /* ATR / band change -> redraw; footprint on/off repaints by itself */
    el.querySelectorAll('[data-tf]').forEach(b=>b.onclick=async()=>{ ST.tf=b.dataset.tf; el.querySelectorAll('[data-tf]').forEach(x=>x.classList.toggle('on',x===b)); await load(); });
    el.querySelectorAll('[data-ind]').forEach(c=>c.onchange=()=>{ ST.on[c.dataset.ind]=c.checked?1:0; try{ const sv=Object.assign({},ST.on); if(NS){ const o0=on(); sv.sg=o0.sg; sv.call=o0.call; } localStorage.setItem(KEY,JSON.stringify(sv)); }catch(e){} draw(); });   /* the client page never switches the Buzzer's signals off */
    async function load(){ ft.textContent='loading '+(ST.tf==='D'?'daily':ST.tf+'-minute')+' bars…'; try{ await lib(); xinit(); ST.raw=await o.load(ST.tf); ST.bars=ST.raw; await live(); draw(); }catch(e){ ft.textContent='Chart could not load: '+(e.message||e); } }
    async function live(){ if(!o.live) return false; try{ const q=await o.live(); if(!q) return false; const k=[q.o,q.h,q.l,q.c].join(), ch=k!==ST.qk; ST.qk=k; ST.bars=liveDay(ST.raw,q,ST.tf==='D'); return ch; }catch(e){ return false; } }
    const tick=o.live?setInterval(async()=>{ if(!el.isConnected){ clearInterval(tick); return; } if(document.hidden||!mktOn()||!ST.raw) return; if(await live()) draw(); },60000):0;   /* today's candle follows the live quote every minute in market hours */
    function draw(){ const L=g.LightweightCharts, B=(ST.bars||[]).filter(b=>b&&b.c!=null); if(!L||B.length<3){ ft.textContent='No bars for this timeframe right now.'; return; }
      const daily=ST.tf==='D', T=B.map(b=>daily?(b.d||new Date((b.t+19800)*1000).toISOString().slice(0,10)):b.t+19800), n=B.length, c=B.map(b=>b.c), on=ST.on;
      let keep=null; try{ if(ST.chart&&ST.n===B.length&&ST.ktf===ST.tf) keep=ST.chart.timeScale().getVisibleLogicalRange(); }catch(e){} ST.n=B.length; ST.ktf=ST.tf;   /* a settings change keeps the zoom / pan */
      try{ ST.fp&&ST.fp.remove(); }catch(e){} ST.fp=null; try{ ST.chart&&ST.chart.remove(); }catch(e){}
      const X=g.JCX, AX=X?X.atrSeries(B,o.sym):null, MU=X?(+X.get().atr.mult||1.5):1.5, ST10=X?X.atrSeries(B,o.sym,10):null;   /* Manual ATR (jc-fp.js) or auto */
      const C=ST.chart=L.createChart(box,{autoSize:true,layout:{background:{color:'#ffffff'},textColor:'#2E2C14',fontFamily:'Inter,Arial,sans-serif',fontSize:11,panes:{separatorColor:'#E5DFC0'}},grid:{vertLines:{color:'#F1EEDF'},horzLines:{color:'#F1EEDF'}},
        crosshair:{mode:L.CrosshairMode.Normal},rightPriceScale:{borderColor:'#E5DFC0'},timeScale:{borderColor:'#E5DFC0',timeVisible:!daily,secondsVisible:false,rightOffset:5}});
      const cs=C.addSeries(L.CandlestickSeries,{upColor:'#0F9A72',downColor:'#C0345F',borderVisible:false,wickUpColor:'#0F9A72',wickDownColor:'#C0345F'});
      cs.setData(B.map((b,i)=>({time:T[i],open:b.o,high:b.h,low:b.l,close:b.c})));
      if(X){ try{ ST.fp=X.attach(C,cs,B,{sym:o.sym,up:'#0F9A72',down:'#C0345F',host:box}); X.band(C,B,T,o.sym); }catch(e){ console.warn('footprint',e); } }
      const ser=a=>a.map((v,i)=>v==null?{time:T[i]}:{time:T[i],value:v}), line=(a,col,w,title,st,pane)=>{ const s=C.addSeries(L.LineSeries,{color:col,lineWidth:w||1.5,lineStyle:st||0,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false,title:title||''},pane||0); s.setData(ser(a)); return s; };
      if(on.vol&&B.some(b=>b.v>0)){ const vs=C.addSeries(L.HistogramSeries,{priceFormat:{type:'volume'},priceScaleId:'vol',lastValueVisible:false,priceLineVisible:false}); vs.priceScale().applyOptions({scaleMargins:{top:0.82,bottom:0}}); vs.setData(B.map((b,i)=>({time:T[i],value:b.v||0,color:b.c>=b.o?'rgba(15,154,114,.35)':'rgba(192,52,95,.35)'}))); }
      if(on.e9) line(ema(c,9),'#f2a900',1.5,'EMA9'); if(on.e21) line(ema(c,21),'#2f6fd0',1.5,'EMA21'); if(on.e50) line(ema(c,50),'#8e44ad',1.5,'EMA50');
      if(on.bb){ const U=[],M=[],D=[]; for(let i=0;i<n;i++){ if(i<19){ U.push(null);M.push(null);D.push(null); continue; } const s=c.slice(i-19,i+1), m=s.reduce((a,x)=>a+x,0)/20, sd=Math.sqrt(s.reduce((a,x)=>a+(x-m)*(x-m),0)/20); U.push(m+2*sd); M.push(m); D.push(m-2*sd); } line(U,'#7d8ea8',1,'',1); line(M,'#9aa9c0',1,'',2); line(D,'#7d8ea8',1,'',1); }
      if(on.st){ const st=Array(n).fill(null), dir=Array(n).fill(1); let a=null,fu=null,fl=null; for(let i=0;i<n;i++){ const b=B[i], tr=i?Math.max(b.h-b.l,Math.abs(b.h-B[i-1].c),Math.abs(b.l-B[i-1].c)):b.h-b.l; a=ST10&&ST10[i]!=null?ST10[i]:(a==null?tr:(a*9+tr)/10); if(i<10) continue;
          const m=(b.h+b.l)/2, bu=m+3*a, bl=m-3*a; fu=(fu==null||bu<fu||B[i-1].c>fu)?bu:fu; fl=(fl==null||bl>fl||B[i-1].c<fl)?bl:fl; let d=dir[i-1]; if(d===1&&b.c<fl) d=-1; else if(d===-1&&b.c>fu) d=1; dir[i]=d; st[i]=d===1?fl:fu; }
        line(st.map((v,i)=>dir[i]===1?v:null),'#0F9A72',2,'ST'); line(st.map((v,i)=>dir[i]===-1?v:null),'#C0345F',2,''); }
      if(on.vw&&!daily){ const vw=[]; let d0=null,pv=0,vv=0; B.forEach(b=>{ const d=new Date((b.t+19800)*1000).toISOString().slice(0,10); if(d!==d0){ d0=d; pv=0; vv=0; } pv+=(b.h+b.l+b.c)/3*(b.v||0); vv+=b.v||0; vw.push(vv?pv/vv:null); }); line(vw,'#e84393',2,'VWAP',2); }
      const PL=(p,col,t,st,w)=>p!=null&&cs.createPriceLine({price:p,color:col,lineWidth:w||1,lineStyle:st==null?2:st,axisLabelVisible:true,title:t});
      if(on.pv&&n>1){ const p=B[n-2], P=(p.h+p.l+p.c)/3; [['R2',P+(p.h-p.l)],['R1',2*P-p.l],['P',P],['S1',2*P-p.h],['S2',P-(p.h-p.l)]].forEach(([k,v])=>PL(v,'#6d7f99',k,1)); }
      const K=o.call; if(on.call&&K&&K.en){ PL(K.en,'#12233f','🔒 ENTRY '+(K.side||''),0,2); if(K.sl0!=null&&K.sl0!==K.sl) PL(K.sl0,'#C0345F','first SL',2,1); PL(K.sl,K.sl0!=null&&K.sl0!==K.sl?'#D98A00':'#C0345F',K.sl0!=null&&K.sl0!==K.sl?'TRAIL SL':'SL',0,2); (K.t||[K.t1,K.t2]).forEach((v,i)=>v!=null&&PL(v,'#0F9A72','T'+(i+1),i<2?0:2,i<2?2:1)); }
      let pane=1;
      if(on.rsi){ const r=Array(n).fill(null); let G=0,Lo=0; for(let i=1;i<n;i++){ const d=c[i]-c[i-1]; if(i<=14){ G+=Math.max(d,0); Lo+=Math.max(-d,0); if(i===14){ G/=14; Lo/=14; r[i]=Lo?100-100/(1+G/Lo):100; } } else { G=(G*13+Math.max(d,0))/14; Lo=(Lo*13+Math.max(-d,0))/14; r[i]=Lo?100-100/(1+G/Lo):100; } }
        const s=line(r,'#d98a00',1.5,'RSI 14',0,pane); s.createPriceLine({price:70,color:'#C0345F',lineWidth:1,lineStyle:2,axisLabelVisible:false}); s.createPriceLine({price:30,color:'#0F9A72',lineWidth:1,lineStyle:2,axisLabelVisible:false}); pane++; }
      let macdSer=null;
      if(on.macd){ const e12=ema(c,12), e26=ema(c,26), m=c.map((x,i)=>e12[i]-e26[i]), sg=ema(m,9); const h=C.addSeries(L.HistogramSeries,{priceLineVisible:false,lastValueVisible:false},pane); h.setData(m.map((v,i)=>({time:T[i],value:v-sg[i],color:v-sg[i]>=0?'rgba(15,154,114,.6)':'rgba(192,52,95,.6)'})));
        macdSer=line(m,'#2f6fd0',1.5,'MACD',0,pane); line(sg,'#f2a900',1.2,'Signal',0,pane); pane++; }
      /* MACD histogram crossovers = the signals. Every MACD / signal-line crossover is one BUY (bull) or SELL (bear): the same bar carries the arrow on the price chart and on the MACD pane at the bottom, so they always match.
         Each signal shows its stop (1.5 x ATR 14) and profit-booking levels T1 +1R (book part, stop to cost) and T2 +2R as % from entry; T✔ = the trend also agrees (EMA 9 vs 21 and close vs EMA 50), T✘ = against the trend (reversal attempt, size down). */
      delete ft.dataset.sig; if(on.macd||on.sg){ try{ const e12=ema(c,12), e26=ema(c,26), mm=c.map((x,i)=>e12[i]-e26[i]), sg2=ema(mm,9), e9=ema(c,9), e21=ema(c,21), e50=ema(c,50), atr=[]; let a14=null;
        B.forEach((b,i)=>{ const tr=i?Math.max(b.h-b.l,Math.abs(b.h-B[i-1].c),Math.abs(b.l-B[i-1].c)):b.h-b.l; a14=a14==null?tr:(a14*13+tr)/14; atr.push(a14); });
        const pm=[], mkM=[], sigs=[], f=v=>(v>=0?'+':'')+v.toFixed(1)+'%';
        for(let i=30;i<n;i++){ const up=mm[i]>sg2[i]&&mm[i-1]<=sg2[i-1], dn=mm[i]<sg2[i]&&mm[i-1]>=sg2[i-1]; if(!up&&!dn) continue; const d=up?1:-1, trend=(e9[i]>e21[i])===(d>0)&&(c[i]>e50[i])===(d>0), R=MU*(AX&&AX[i]!=null?AX[i]:atr[i]), q={i,d,trend,en:c[i],sl:c[i]-d*R,t1:c[i]+d*R,t2:c[i]+d*2*R}; q.slp=(q.sl/q.en-1)*100; q.t1p=(q.t1/q.en-1)*100; q.t2p=(q.t2/q.en-1)*100; sigs.push(q);
          pm.push({time:T[i],position:d>0?'belowBar':'aboveBar',color:d>0?'#0F9A72':'#C0345F',shape:d>0?'arrowUp':'arrowDown',text:(d>0?'BUY':'SELL')+(trend?' ✔':' ✘'),size:2});
          mkM.push({time:T[i],position:d>0?'belowBar':'aboveBar',color:d>0?'#0F9A72':'#C0345F',shape:d>0?'arrowUp':'arrowDown',text:d>0?'BUY':'SELL',size:2}); }
        const srt=a=>a.sort((x,y)=>x.time<y.time?-1:x.time>y.time?1:0);
        if(L.createSeriesMarkers){ if(on.sg) L.createSeriesMarkers(cs,srt(pm)); if(on.macd&&macdSer&&!NS) L.createSeriesMarkers(macdSer,srt(mkM)); }
        if(on.sg) sigs.slice(-2).forEach((q,k,arr)=>{ const last=k===arr.length-1, end=Math.min(n-1,q.i+(last?n:24)); const seg=(v,col,st,ttl)=>{ const ln=C.addSeries(L.LineSeries,{color:col,lineWidth:1.2,lineStyle:st,priceLineVisible:false,lastValueVisible:last,title:last?ttl:'',crosshairMarkerVisible:false}); const dd=[]; for(let j=q.i;j<=end;j++) dd.push({time:T[j],value:v}); ln.setData(dd); };
          seg(q.sl,'#C0345F',2,'SL '+f(q.slp)); seg(q.t1,'#0F9A72',2,'T1 '+f(q.t1p)); seg(q.t2,'#0b7a5a',2,'T2 '+f(q.t2p)); });
        try{ const old=box.querySelector('.sgbox'); if(old) old.remove(); if(on.sg&&sigs.length){ box.style.position='relative'; const tm=i=>daily?String(T[i]).slice(5):new Date(T[i]*1000).toISOString().slice(5,16).replace('T',' '), rows=sigs.slice(-5).reverse().map(q=>`<tr><td>${tm(q.i)}</td><td style="color:${q.d>0?'#0F9A72':'#C0345F'}">${q.d>0?'BUY':'SELL'}</td><td>${q.en.toFixed(2)}</td><td>${f(q.slp)}</td><td>${f(q.t1p)}</td><td>${f(q.t2p)}</td><td style="color:${q.trend?'#0F9A72':'#C0345F'}">${q.trend?'✔':'✘'}</td></tr>`).join('');
          const d=document.createElement('div'); d.className='sgbox'; d.style.cssText='position:absolute;left:8px;top:6px;z-index:6;background:rgba(255,255,255,.93);border:1px solid #CFC9A3;border-radius:7px;font:700 10px ui-monospace,Consolas,monospace;padding:3px 5px;box-shadow:0 2px 8px rgba(0,0,0,.15);pointer-events:auto';
          d.innerHTML=`<div style="display:flex;justify-content:space-between;gap:10px;font:900 10px Inter,Arial;color:#3f3c00;cursor:pointer" title="Click to fold / unfold">MACD signals <span>▾</span></div><table style="border-collapse:collapse;margin-top:2px"><thead><tr style="color:#6d6a4f;font:800 9px Inter,Arial"><td>Time</td><td>Side</td><td>Entry</td><td>SL</td><td>T1</td><td>T2</td><td>Trend</td></tr></thead><tbody>${rows}</tbody></table>`;
          d.querySelectorAll('td').forEach(td=>{ td.style.padding='1px 5px'; td.style.textAlign=td.cellIndex===0?'left':'right'; td.style.whiteSpace='nowrap'; });
          d.firstChild.onclick=()=>{ const t=d.querySelector('table'); const h=t.style.display==='none'; t.style.display=h?'':'none'; d.firstChild.lastChild.textContent=h?'▾':'▸'; }; box.appendChild(d); } }catch(e){}
        if(sigs.length&&!NS){ const q=sigs[sigs.length-1]; ft.dataset.sig='Last signal: '+(q.d>0?'BUY':'SELL')+' '+q.en.toFixed(2)+(q.trend?' (with the trend)':' (against the trend - size down)')+' · SL '+q.sl.toFixed(2)+' ('+f(q.slp)+') · T1 '+q.t1.toFixed(2)+' ('+f(q.t1p)+') · T2 '+q.t2.toFixed(2)+' ('+f(q.t2p)+')'; }
      }catch(e){ console.warn('signals',e); } }
      try{ const P=C.panes(); P.forEach((p,i)=>{ if(i) p.setHeight(90); }); }catch(e){}
      if(keep) C.timeScale().setVisibleLogicalRange(keep); else C.timeScale().fitContent(); const last=B[n-1]; ft.innerHTML=`${daily?'Daily':ST.tf+'-minute'} · ${n} bars · last ${daily?(last.d||''):new Date((last.t+19800)*1000).toISOString().slice(0,16).replace('T',' ')} · O ${last.o.toFixed(2)} H ${last.h.toFixed(2)} L ${last.l.toFixed(2)} C ${last.c.toFixed(2)} · ${X?X.atrLabel(o.sym)+' × '+MU+' · ':''}drag to pan, scroll to zoom${ft.dataset.sig?' · '+ft.dataset.sig:''}`; }
    await load(); return {reload:load,chart:()=>ST.chart,destroy:()=>{ try{ clearInterval(tick); xoff&&xoff(); ST.fp&&ST.fp.remove(); ST.chart&&ST.chart.remove(); }catch(e){} }}; }
  g.JCChart={mount,liveDay,liveq};
})(window);
