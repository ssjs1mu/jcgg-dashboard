/* Joshi's Corner - chart add-ons shared by EVERY price chart in the dashboard (JCChart on Buzzer / Calls, the Dashboard market chart,
   Calculator, Trading Lab, Trail Lab - desktop and the Android app, which shows the same pages):
   1) VOLUME FOOTPRINT - each candle split into price rows with buy x sell volume, delta (buy - sell), the point of control (POC, busiest row)
      and diagonal imbalances (buy at a row >= 3x the sell one row below = buyers in control; sell at a row >= 3x the buy one row above = sellers).
      ESTIMATED from OHLCV: the data feeds give one volume per bar, not bid / ask ticks, so each bar's volume is spread along the likely
      price path (green bar O->L->H->C, red bar O->H->L->C): rows crossed while price rose count as buying, while it fell as selling.
      Drawn as a lightweight-charts series primitive, so it follows zoom and pan: thin profile bars when candles are narrow (phones),
      numbers in each row when you zoom in. Candles turn hollow while it is on, so the rows read through them.
   2) MANUAL ATR - Auto (Wilder ATR, period you choose) or Manual (a Rs value per symbol, or a % of price for all symbols) with a multiplier.
      Used by every ATR-based line on the charts: Supertrend, MACD-signal stops / targets (JCChart), the ATR band (close +/- mult x ATR),
      and the Calculator's ATR read-outs. A change redraws every open chart at once (this tab and other open tabs).
   Settings live in localStorage 'jc_chart_x' - kept across reloads, symbols and timeframes.
   API: JCX.get() / set(patch) / on(fn) · atrSeries(B,sym,autoPeriod) · atrNow(B,sym) · attach(chart,series,bars,{sym,up,down,dark}) ·
        band(chart,bars,times,sym,{dark}) · button(host,{sym,dark}) - bars = [{o,h,l,c,v}] in the series' order. */
(function(g){
  if(g.JCX) return;
  const KEY='jc_chart_x', DEF={fp:1,band:0,atr:{mode:'auto',period:14,mult:1.5,unit:'rs',pct:1.5,val:{}}};
  const rd=()=>{ try{ const o=JSON.parse(localStorage.getItem(KEY)||'{}'); return Object.assign({},DEF,o,{atr:Object.assign({},DEF.atr,o.atr||{},{val:Object.assign({},(o.atr||{}).val||{})})}); }catch(e){ return JSON.parse(JSON.stringify(DEF)); } };
  let S=rd(); const subs=new Set();
  const fire=()=>subs.forEach(f=>{ try{ f(S); }catch(e){ console.warn('jcx',e); } });
  function set(p){ S=Object.assign({},S,p,{atr:Object.assign({},S.atr,(p&&p.atr)||{})}); try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} fire(); }
  g.addEventListener&&g.addEventListener('storage',e=>{ if(e.key===KEY){ S=rd(); fire(); } });
  const on=f=>{ subs.add(f); return ()=>subs.delete(f); };
  const N=b=>b&&b.c!=null?b:{o:b.open,h:b.high,l:b.low,c:b.close,v:b.v!=null?b.v:b.volume};

  /* ---------- ATR ---------- */
  const symK=s=>String(s||'').toUpperCase().replace(/\.(NS|BO)$/,'');
  const manualVal=sym=>{ const A=S.atr; return A.mode==='manual'&&A.unit==='rs'?+(A.val[symK(sym)]||0):0; };
  function wilder(B,n){ const o=[]; let a=null; B.forEach((b,i)=>{ const p=i?B[i-1]:null, tr=p?Math.max(b.h-b.l,Math.abs(b.h-p.c),Math.abs(b.l-p.c)):b.h-b.l; a=a==null?tr:(a*(n-1)+tr)/n; o.push(i>=Math.min(n-1,B.length-1)?a:null); }); return o; }
  /* ATR per bar: Manual Rs -> that value on every bar; Manual % -> close x %; Auto -> Wilder ATR (autoPeriod = the indicator's own standard, else the setting) */
  function atrSeries(B0,sym,autoPeriod){ const B=B0.map(N), A=S.atr;
    if(A.mode==='manual'){ if(A.unit==='pct'&&A.pct>0) return B.map(b=>b.c*A.pct/100); const v=manualVal(sym); if(v>0) return B.map(()=>v); }
    return wilder(B,Math.max(1,Math.round(autoPeriod||A.period||14))); }
  const atrNow=(B,sym,p)=>{ const a=atrSeries(B,sym,p); return a.length?a[a.length-1]:null; };
  /* a value worked out by a page (e.g. its own ATR 14) -> the manual one when Manual ATR is set for this symbol */
  function atrFix(sym,auto,price){ const A=S.atr; if(A.mode!=='manual') return auto; if(A.unit==='pct'&&A.pct>0&&price) return price*A.pct/100; const v=manualVal(sym); return v>0?v:auto; }
  const atrLabel=sym=>{ const A=S.atr; return A.mode!=='manual'?'Auto ATR '+A.period:A.unit==='pct'?'Manual ATR '+A.pct+'%':manualVal(sym)>0?'Manual ATR ₹'+manualVal(sym):'Manual ATR (no value for '+symK(sym)+' - auto used)'; };

  /* ---------- footprint data ---------- */
  const nice=x=>{ if(!(x>0)) return 0.05; const p=Math.pow(10,Math.floor(Math.log10(x))), m=x/p; return (m<1.5?1:m<3.5?2:m<7.5?5:10)*p; };
  function fpBuild(B0){ const B=B0.map(N), R=B.map(b=>b.h-b.l).filter(x=>x>0).sort((a,b)=>a-b).slice(-400), med=R.length?R[Math.floor(R.length/2)]:0;
    const step=Math.max(nice(med/8),0.05), out=[];
    B.forEach(b=>{ const v=+b.v||0; if(!(v>0)||b.h==null){ out.push(null); return; }
      const k0=Math.floor(b.l/step+1e-9), k1=Math.max(k0,Math.floor(b.h/step-1e-9)), nR=k1-k0+1, buy=new Float64Array(nR), sell=new Float64Array(nR);
      const legs=b.c>=b.o?[[b.o,b.l],[b.l,b.h],[b.h,b.c]]:[[b.o,b.h],[b.h,b.l],[b.l,b.c]], P=legs.reduce((a,[x,y])=>a+Math.abs(y-x),0);
      if(!(P>0)){ const r=Math.min(nR-1,Math.max(0,Math.floor(b.c/step)-k0)); buy[r]+=v/2; sell[r]+=v/2; }
      else legs.forEach(([x,y])=>{ const up=y>x, lo=Math.min(x,y), hi=Math.max(x,y); if(hi<=lo) return;
        for(let r=0;r<nR;r++){ const a=Math.max(lo,(k0+r)*step), z=Math.min(hi,(k0+r+1)*step); if(z>a) (up?buy:sell)[r]+=v*(z-a)/P; } });
      let poc=0, mx=-1; for(let r=0;r<nR;r++){ const t=buy[r]+sell[r]; if(t>mx){ mx=t; poc=r; } }
      out.push({k0,buy,sell,v,d:buy.reduce((a,x)=>a+x,0)-sell.reduce((a,x)=>a+x,0),poc}); });
    return {step,rows:out}; }
  const fv=x=>{ x=Math.abs(x); return x>=1e7?(x/1e7).toFixed(x>=1e8?0:1)+'Cr':x>=1e5?(x/1e5).toFixed(x>=1e6?0:1)+'L':x>=1e3?(x/1e3).toFixed(x>=1e4?0:1)+'k':String(Math.round(x)); };

  /* ---------- footprint primitive (lightweight-charts 4.1+ and 5) ---------- */
  const FP=new WeakMap();
  function attach(chart,series,bars,o){ o=o||{}; let h=FP.get(series);
    if(!h){ h=mkFP(chart,series,o); FP.set(series,h); }
    h.setData(bars,o); return h; }
  function mkFP(chart,series,o){ let D={step:1,rows:[]}, req=null, opt=o, hollow=null;
    const ts=()=>chart.timeScale();
    function view(top){ return {zOrder:()=>top?'top':'bottom',renderer:()=>({draw:t=>{ if(!S.fp||!D.rows.length) return; t.useMediaCoordinateSpace(({context:x,mediaSize:M})=>paint(x,M,top)); }})}; }
    function paint(x,M,top){ const rg=ts().getVisibleLogicalRange(); if(!rg) return; const i0=Math.max(0,Math.floor(rg.from)), i1=Math.min(D.rows.length-1,Math.ceil(rg.to)); if(i1<i0) return;
      const xa=ts().logicalToCoordinate(i0), xb=ts().logicalToCoordinate(Math.min(i0+1,D.rows.length-1)), sp=i0+1<=i1&&xa!=null&&xb!=null?Math.abs(xb-xa):(ts().options().barSpacing||6);
      if(sp<4) return;   /* too dense to read - nothing drawn (zoom in) */
      const st=D.step, y0=series.priceToCoordinate(1000*st), y1=series.priceToCoordinate(1001*st); if(y0==null||y1==null) return;
      const rowPx=Math.abs(y0-y1), wide=sp>=46, m=Math.max(1,Math.ceil((wide?13:3)/Math.max(rowPx,1e-6))), mPx=rowPx*m, half=sp*0.46, text=wide&&mPx>=10, dark=!!opt.dark;   /* wide bars: rows merged to >= 13 px so every row carries its numbers */
      if(top&&!text&&!(sp>=26)) return;
      const fs=Math.min(11,Math.max(8,Math.floor(mPx-2)));
      for(let i=i0;i<=i1;i++){ const F=D.rows[i]; if(!F) continue; const cx=ts().logicalToCoordinate(i); if(cx==null||cx<-sp||cx>M.width+sp) continue;
        /* merge m fine rows into one drawn row (grid-aligned, so a row never jumps when zooming) */
        const g0=Math.floor(F.k0/m), g1=Math.floor((F.k0+F.buy.length-1)/m), RB=[], RS=[]; for(let gk=g0;gk<=g1;gk++){ let bu=0,se=0; for(let k=gk*m;k<(gk+1)*m;k++){ const r=k-F.k0; if(r>=0&&r<F.buy.length){ bu+=F.buy[r]; se+=F.sell[r]; } } RB.push(bu); RS.push(se); }
        let mx=0, pc=0; RB.forEach((bu,j)=>{ const t=bu+RS[j]; if(t>mx){ mx=t; pc=j; } }); if(!(mx>0)) continue;
        for(let j=0;j<RB.length;j++){ const pLo=(g0+j)*m*st, ya=series.priceToCoordinate(pLo+m*st), yb=series.priceToCoordinate(pLo); if(ya==null||yb==null) continue;
          const yt=Math.min(ya,yb)+0.5, hh=Math.max(1,Math.abs(yb-ya)-1), bu=RB[j], se=RS[j];
          const ib=j>0&&bu>=3*RS[j-1]&&bu>0.04*F.v, is=j<RB.length-1&&se>=3*RB[j+1]&&se>0.04*F.v;   /* diagonal imbalances */
          if(!top){
            if(text){ x.fillStyle=`rgba(192,52,95,${0.08+0.32*se/mx})`; x.fillRect(cx-half,yt,half,hh); x.fillStyle=`rgba(15,154,114,${0.08+0.32*bu/mx})`; x.fillRect(cx,yt,half,hh); }
            else { const lb=half*bu/mx, ls=half*se/mx; x.fillStyle=is?'rgba(214,40,80,.85)':'rgba(214,60,95,.42)'; x.fillRect(cx-ls,yt,ls,hh); x.fillStyle=ib?'rgba(10,170,110,.9)':'rgba(20,160,115,.42)'; x.fillRect(cx,yt,lb,hh); }
            if(j===pc&&sp>=8){ x.strokeStyle=dark?'rgba(255,214,90,.95)':'rgba(170,120,0,.95)'; x.lineWidth=1; x.strokeRect(cx-half+0.5,yt,half*2-1,hh); } }
          else if(text){ x.font=`${ib||is?800:600} ${fs}px Inter,Arial,sans-serif`; x.textBaseline='middle'; const ym=yt+hh/2;
            x.textAlign='right'; x.fillStyle=is?(dark?'#ff7d9a':'#B0103A'):(dark?'#e4c9d2':'#6b2a3c'); x.fillText(fv(se),cx-3,ym);
            x.textAlign='left'; x.fillStyle=ib?(dark?'#3dffb4':'#047a50'):(dark?'#c9e8dc':'#22533f'); x.fillText(fv(bu),cx+3,ym); } }
        if(top&&sp>=26){ const yl=series.priceToCoordinate((g0*m)*st); if(yl!=null){ x.font=`800 ${sp>=46?10:9}px Inter,Arial,sans-serif`; x.textAlign='center'; x.textBaseline='top'; x.fillStyle=F.d>=0?(dark?'#3dffb4':'#0F7A55'):(dark?'#ff7d9a':'#B0103A'); x.fillText((F.d>=0?'Δ+':'Δ−')+fv(F.d),cx,yl+3); } } } }
    const P={paneViews:()=>[view(false),view(true)],updateAllViews(){},attached(p){ req=p.requestUpdate; },detached(){ req=null; }};
    try{ series.attachPrimitive(P); }catch(e){ console.warn('footprint: chart library too old',e); }
    /* hover read-out: buy / sell / delta / POC of the bar under the cursor */
    let tip=null; const host=o.host||(chart.chartElement&&chart.chartElement().parentElement);
    if(host){ tip=document.createElement('div'); tip.className='jcx-tip'; tip.style.cssText='position:absolute;right:62px;top:6px;z-index:7;pointer-events:none;font:700 10.5px Inter,Arial,sans-serif;padding:2px 7px;border-radius:6px;display:none;white-space:nowrap;'+(o.dark?'background:rgba(14,22,33,.88);color:#dbe6f5;border:1px solid #2a3b52':'background:rgba(255,255,255,.94);color:#2E2C14;border:1px solid #CFC9A3');
      if(getComputedStyle(host).position==='static') host.style.position='relative'; host.appendChild(tip);
      chart.subscribeCrosshairMove(pm=>{ if(S.fp&&D.none){ tip.textContent='Footprint: no volume in this data feed (index) - nothing to split'; tip.style.display=''; return; } if(!S.fp||!pm||pm.logical==null&&!pm.time){ tip.style.display='none'; return; } let i=pm.logical!=null?Math.round(pm.logical):-1; const F=D.rows[i]; if(!F){ tip.style.display='none'; return; }
        const bu=F.buy.reduce((a,x)=>a+x,0), pl=(F.k0+F.poc+0.5)*D.step; tip.innerHTML=`Footprint (est.) · Buy <b style="color:${o.dark?'#3dffb4':'#0F7A55'}">${fv(bu)}</b> · Sell <b style="color:${o.dark?'#ff7d9a':'#B0103A'}">${fv(F.v-bu)}</b> · Δ <b>${F.d>=0?'+':'−'}${fv(F.d)}</b> · POC ${pl.toFixed(D.step<1?2:0)}`; tip.style.display=''; }); }
    function hollowSet(){ if(!opt.up) return; const want=!!S.fp; if(hollow===want) return; hollow=want;
      try{ series.applyOptions(want?{upColor:'rgba(0,0,0,0)',downColor:'rgba(0,0,0,0)',borderVisible:true,borderUpColor:opt.up,borderDownColor:opt.down}:{upColor:opt.up,downColor:opt.down,borderVisible:opt.border!=null?opt.border:false,borderUpColor:opt.up,borderDownColor:opt.down}); }catch(e){} }
    const off=on(()=>{ hollowSet(); if(!S.fp&&tip) tip.style.display='none'; req&&req(); });
    return {setData(b,o2){ if(o2) opt=Object.assign({},opt,o2); D=fpBuild(b||[]); D.none=!D.rows.some(Boolean)&&D.rows.length>0; if(tip){ if(S.fp&&D.none){ tip.textContent='Footprint: no volume in this data feed (index) - nothing to split'; tip.style.display=''; } else tip.style.display='none'; } hollow=null; hollowSet(); req&&req(); }, remove(){ off(); try{ series.detachPrimitive(P); }catch(e){} tip&&tip.remove(); FP.delete(series); }, data:()=>D}; }

  /* ---------- ATR band: close +/- mult x ATR (stepped lines) ---------- */
  const BND=new WeakMap();
  function band(chart,bars,times,sym,o){ o=o||{}; let h=BND.get(chart); const L=g.LightweightCharts;
    const mk=col=>{ const op={color:col,lineWidth:1,lineStyle:2,lineType:1,priceLineVisible:false,lastValueVisible:true,crosshairMarkerVisible:false,title:''}; return L&&L.LineSeries&&chart.addSeries?chart.addSeries(L.LineSeries,op):chart.addLineSeries(op); };
    if(!h){ h={u:null,d:null}; BND.set(chart,h); }
    if(!S.band){ [h.u,h.d].forEach(s=>{ if(s) try{ chart.removeSeries(s); }catch(e){} }); h.u=h.d=null; return; }
    if(!h.u){ h.u=mk(o.dark?'rgba(255,170,90,.9)':'rgba(200,110,0,.9)'); h.d=mk(o.dark?'rgba(110,200,255,.9)':'rgba(30,110,200,.9)'); }
    const B=bars.map(N), a=atrSeries(B,sym), m=+S.atr.mult||1.5, up=[], dn=[];
    B.forEach((b,i)=>{ if(a[i]==null) return; up.push({time:times[i],value:b.c+m*a[i]}); dn.push({time:times[i],value:b.c-m*a[i]}); });
    h.u.applyOptions({title:'+'+m+'×ATR'}); h.d.applyOptions({title:'−'+m+'×ATR'}); h.u.setData(up); h.d.setData(dn); }
  function bandOff(chart){ const h=BND.get(chart); if(h){ [h.u,h.d].forEach(s=>{ if(s) try{ chart.removeSeries(s); }catch(e){} }); BND.delete(chart); } }

  /* ---------- ⚙ settings button + panel ---------- */
  function css(){ if(document.getElementById('jcxCss')) return; const s=document.createElement('style'); s.id='jcxCss';
    s.textContent='.jcx-b{border:1px solid #CFC9A3;background:#fff;color:#3f3c00;border-radius:6px;padding:2px 8px;font:800 11px Inter,Arial,sans-serif;cursor:pointer;white-space:nowrap}.jcx-b.dk{background:#16212f;color:#ffd35c;border-color:#2a3b52}'+
     '.jcx-p{position:fixed;z-index:2147483000;width:min(300px,92vw);background:#FFFDF4;color:#2E2C14;border:2px solid #A7A15D;border-radius:12px;box-shadow:0 12px 36px rgba(0,0,0,.3);padding:10px 12px;font:600 12px Inter,Arial,sans-serif}'+
     '.jcx-p h5{margin:0 0 6px;font:900 13px Inter;color:#3f3c00;display:flex;justify-content:space-between}.jcx-p h5 button{border:0;background:none;font:900 14px Inter;cursor:pointer}'+
     '.jcx-p .r{display:grid;grid-template-columns:118px 1fr;gap:6px;align-items:center;padding:5px 2px;border-top:1px solid #EEEAD5;text-align:left}.jcx-p .r>span:first-child{font-weight:800;white-space:nowrap}.jcx-p .r>span:last-child{display:flex;flex-wrap:wrap;gap:5px;align-items:center;min-width:0}'+
     '.jcx-p,.jcx-p *{box-sizing:border-box;font-family:Inter,Arial,sans-serif;letter-spacing:normal;text-transform:none}.jcx-p label{display:inline-flex;gap:4px;align-items:center;cursor:pointer;margin:0}.jcx-p input[type=checkbox]{width:auto;margin:0}'+
     '.jcx-p input[type=number]{width:74px;padding:3px 5px;border:1px solid #CFC9A3;border-radius:6px;font:700 12px Inter}.jcx-p select{padding:3px;border:1px solid #CFC9A3;border-radius:6px;font:700 12px Inter}'+
     '.jcx-p .sg button{border:1px solid #CFC9A3;background:#fff;padding:2px 10px;font:800 11px Inter;cursor:pointer}.jcx-p .sg button:first-child{border-radius:6px 0 0 6px}.jcx-p .sg button:last-child{border-radius:0 6px 6px 0;border-left:0}.jcx-p .sg button.on{background:#3f3c00;color:#fff;border-color:#3f3c00}'+
     '.jcx-p .nt{font:600 10.5px Inter;color:#6E6A45;margin-top:6px;line-height:1.35}.jcx-p .now{font:800 11.5px Inter;color:#3f3c00}';
    document.head.appendChild(s); }
  let PANEL=null;
  function openPanel(btn,o){ css(); if(PANEL){ PANEL.remove(); PANEL=null; } const p=PANEL=document.createElement('div'); p.className='jcx-p';
    const draw=()=>{ const A=S.atr, sk=symK(o.sym()), man=A.mode==='manual', bars=o.bars&&o.bars(), now=bars&&bars.length?atrNow(bars,o.sym()):null;
      p.innerHTML=`<h5>Chart Settings <button type="button" data-x title="Close">✕</button></h5><div>
        <div class="r"><span>Volume Footprint</span><span><label><input type="checkbox" data-k="fp" ${S.fp?'checked':''}> Show</label></span></div>
        <div class="r"><span>ATR Band</span><span><label><input type="checkbox" data-k="band" ${S.band?'checked':''}> Close ± Mult × ATR</label></span></div>
        <div class="r"><span>ATR</span><span><span class="sg"><button type="button" data-m="auto" class="${man?'':'on'}">Auto</button><button type="button" data-m="manual" class="${man?'on':''}">Manual</button></span></span></div>
        ${man?`<div class="r"><span>Manual ATR</span><span><select data-k="unit"><option value="rs" ${A.unit==='rs'?'selected':''}>₹ (${sk||'symbol'})</option><option value="pct" ${A.unit==='pct'?'selected':''}>% of price</option></select>
          ${A.unit==='pct'?`<input type="number" step="0.05" min="0" data-k="pct" value="${A.pct||''}">`:`<input type="number" step="0.05" min="0" data-k="val" value="${A.val[sk]||''}" placeholder="₹">`}</span></div>`:''}
        <div class="r"><span>Auto Period</span><span><input type="number" min="2" max="100" step="1" data-k="period" value="${A.period}"> bars</span></div>
        <div class="r"><span>Multiplier</span><span><input type="number" min="0.1" max="10" step="0.1" data-k="mult" value="${A.mult}"> × ATR</span></div>
        <div class="r"><span>ATR Now</span><span class="now">${now!=null?'₹'+now.toFixed(2)+(bars&&bars.length?' ('+(now/N(bars[bars.length-1]).c*100).toFixed(2)+'%)':''):'–'} · ${atrLabel(o.sym())}</span></div></div>
        <div class="nt">Footprint is estimated from each bar's OHLC and volume (no bid / ask tick feed): rows crossed while price rose = buy, while it fell = sell. Δ = buy − sell, gold box = POC, bold = 3× diagonal imbalance. Zoom in for the numbers. Manual ₹ is kept per symbol, % applies to all; every ATR line (Supertrend, signal stops, ATR band) uses it.</div>`;
      const pos=()=>{ const r=btn.getBoundingClientRect(), w=p.offsetWidth||300; p.style.left=Math.max(6,Math.min(innerWidth-w-6,r.right-w))+'px'; p.style.top=Math.min(innerHeight-p.offsetHeight-6,r.bottom+4)+'px'; }; pos();
      p.querySelector('[data-x]').onclick=()=>{ p.remove(); PANEL=null; };
      p.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{ set({atr:{mode:b.dataset.m}}); draw(); });
      p.querySelectorAll('input[type=checkbox]').forEach(c=>c.onchange=()=>{ set({[c.dataset.k]:c.checked?1:0}); });
      p.querySelectorAll('select[data-k]').forEach(c=>c.onchange=()=>{ set({atr:{unit:c.value}}); draw(); });
      p.querySelectorAll('input[type=number]').forEach(c=>c.onchange=()=>{ const v=parseFloat(c.value), k=c.dataset.k;
        if(k==='val'){ const V=Object.assign({},S.atr.val); if(v>0) V[sk]=v; else delete V[sk]; set({atr:{val:V}}); }
        else if(k==='period'){ if(v>=2) set({atr:{period:Math.round(v)}}); } else if(k==='mult'){ if(v>0) set({atr:{mult:v}}); } else if(k==='pct'){ if(v>0) set({atr:{pct:v}}); }
        draw(); }); };
    document.body.appendChild(p); draw();
    setTimeout(()=>{ const out=e=>{ if(!PANEL) return document.removeEventListener('mousedown',out,true); if(!p.contains(e.target)&&e.target!==btn){ p.remove(); PANEL=null; document.removeEventListener('mousedown',out,true); } }; document.addEventListener('mousedown',out,true); },0); }
  /* host = toolbar element to append the button to; o.sym = string or ()=>string; o.bars = ()=>bars (for the ATR Now read-out) */
  function button(host,o){ if(!host) return null; css(); o=o||{}; const old=host.querySelector(':scope > .jcx-b'); if(old) old.remove();
    const b=document.createElement('button'); b.type='button'; b.className='jcx-b'+(o.dark?' dk':''); b.title='Chart Settings: Volume Footprint, ATR (Auto / Manual), ATR Band';
    const lab=()=>{ b.textContent='⚙ '+(S.fp?'Footprint · ':'')+(S.atr.mode==='manual'?'Manual ATR':'ATR'); }; lab(); on(lab);
    b.onclick=e=>{ e.preventDefault(); e.stopPropagation(); if(PANEL){ PANEL.remove(); PANEL=null; return; } openPanel(b,{sym:typeof o.sym==='function'?o.sym:()=>o.sym,bars:o.bars}); };
    host.appendChild(b); return b; }

  g.JCX={get:()=>S,set,on,atrSeries,atrNow,atrFix,atrLabel,attach,band,bandOff,button,fpBuild,norm:N};
})(window);
