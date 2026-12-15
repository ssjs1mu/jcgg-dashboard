/* Joshi's Corner - Pivot Calculator: 👥 Client scan (Joshi, 15 Dec 2026)
   Two searches on the Pivot Calculator: a Client dropdown and the single Script search. Picking a client scans every stock the client holds
   (same holdings as the Portfolio page: trade book + DP start positions, via pf-core.js) and builds a live quick summary report:
   holding, CMP / day, value, P&L, daily pivot trend with S1 / R1, RSI, the trading call (Watchlist engine: entry / SL / T1),
   the investment view (50 / 200-day averages) and a short action - sell-signal stocks first. Quotes refresh every minute while the
   market is open. 🟢 WhatsApp / ✈ Telegram / 🖨 PDF send it as an A4 PDF (same PDF maker as the stock report).
   Rule-based research for information; not a personal recommendation. Needs calculator.html globals: $, fx, esc, be, daily, S, todayS,
   mktOpen, ldJs, pdfFrom, jcTree. */
(function(){
  const CQ=window.CQ={c:'',rows:[],at:0,timer:null,busy:false};
  let E=null, ELoad=null;
  const LSg=(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } };
  /* Portfolio holdings, computed once per page visit (pf-core.js loaded on demand) */
  function holdings(){ if(ELoad) return ELoad; ELoad=(async()=>{ await ldJs('pf-core.js?v=2026-12-15q','PF');
      const r=await PF.loadTrades(), STAT=Object.assign({},PF.STAT0,LSg('jc_pf_stat',{})), RATES=LSg('jc_pf_rates',{_def:{bd:0,bi:0,dp:0}}), rateOf=c=>PF.rateOfFrom(RATES)(c);
      E=PF.fundAdj(PF.compute(PF.caAdjust(r.trades.concat(r.open||[])),STAT,rateOf)); return E; })().catch(e=>{ ELoad=null; throw e; }); return ELoad; }
  async function fill(){ const sel=$('cli'); if(!sel) return; try{ const E=await holdings(), n={}; E.hold.filter(h=>h.q>0).forEach(h=>{ (n[h.c]=n[h.c]||new Set()).add(h.sym); });
      const cs=Object.keys(n).sort(); sel.innerHTML='<option value="">👥 Client ('+cs.length+')</option>'+cs.map(c=>'<option value="'+esc(c)+'">'+esc(c)+' · '+n[c].size+' stocks</option>').join('');
      if(CQ.c) sel.value=CQ.c; }catch(e){ sel.innerHTML='<option value="">👥 Client (Portfolio data not found)</option>'; } }
  const MK=()=>LSg('jc_pf_mark',{});
  function agg(c){ const G={}; E.hold.filter(h=>h.c===c&&h.q>0).forEach(h=>{ const g=G[h.sym]=G[h.sym]||{sym:h.sym,q:0,cq:0,cost:0,last:''}; g.q+=h.q; if(h.cost!=null){ g.cq+=h.q; g.cost+=h.q*h.cost; } if((h.d||'')>g.last) g.last=h.d||''; });
    const mk=MK(); return Object.values(G).map(g=>Object.assign(g,{avg:g.cq?g.cost/g.cq:null,mk:(PF.markOf?PF.markOf(mk,c,g.sym):null)||'T'})); }
  const sma=(a,n)=>a.length>=n?a.slice(-n).reduce((x,y)=>x+y,0)/n:null;
  function study(g){ const B=g.B; if(!B||B.length<30) return; const p=g.p||B[B.length-1].c, c=B.map(b=>b.c), td=todayS();
    const n=new Date(Date.now()+19800000), wd=n.getUTCDay(), mm=n.getUTCHours()*60+n.getUTCMinutes(), open=B[B.length-1].d===td&&wd>0&&wd<6&&mm<930;   /* today's bar is a completed session only after 15:30 */
    const P0=open?B[B.length-2]:B[B.length-1], P=(P0.h+P0.l+P0.c)/3; g.P=P; g.R1=2*P-P0.l; g.S1=2*P-P0.h; g.tr=p>g.R1?2:p>P?1:p<g.S1?-2:p<P?-1:0;
    const cc=c.slice(); if(p&&B[B.length-1].d===td) cc[cc.length-1]=p; else if(p&&mktOpen()) cc.push(p); g.d50=sma(cc,50); g.d200=sma(cc,200);
    try{ g.sig=PF.wlSig(B,p); }catch(e){ g.sig=null; } g.rsi=g.sig?g.sig.rsi:null; act(g); }
  /* short action: trading call + investment view + where the holding stands (advisor reading; caution notes, nothing withheld) */
  /* short action with the price to act at: trading call levels (entry / SL / T1), daily pivot S1 / R1 and the 50 / 200-day averages
     (advisor reading; caution notes, nothing withheld) */
  function act(g){ const k=g.sig&&g.sig.call, L=g.sig&&g.sig.lv, p=g.p, above=g.d200!=null?p>=g.d200:null, plp=g.avg?(p/g.avg-1)*100:null, hot=g.rsi!=null&&g.rsi>=70, f=v=>fx(v);
    const up=[g.R1,g.d50,g.d200].filter(v=>v!=null&&v>p).sort((x,y)=>x-y)[0], dn=[g.S1,g.d50,g.d200].filter(v=>v!=null&&v<p).sort((x,y)=>y-x)[0];   /* nearest level above / below the price */
    let a='Hold', r='', t=0;
    if(k==='SELL'){ if(above===false){ a='Exit on rise / reduce'; r='Sell near '+f(up||g.R1)+(L?' · below '+f(L.t1)+' weaker':''); t=3; }
      else if(plp!=null&&plp>0){ a='Book part profit'; r='Book near '+f(Math.max(p,g.R1||p))+' · trail SL '+f(dn||g.S1); t=2; }
      else { a='Hold · strict SL'; r='Exit below '+f(dn||g.S1)+(up?' · reduce near '+f(up):''); t=2; } }
    else if(k==='BUY'){ if(above===false){ a='Trading buy only · no averaging'; r=L?'Above '+f(L.en)+' · SL '+f(L.sl)+' · T1 '+f(L.t1):''; t=1; }
      else if(hot&&plp!=null&&plp>15){ a='Hold · book part at T1'; r=L?'Book '+f(L.t1)+' · trail SL '+f(L.sl):''; t=0; }
      else { a='Hold / add'; r=L?'Add above '+f(L.en)+' · SL '+f(L.sl)+' · T1 '+f(L.t1):''; t=0; } }
    else { if(hot&&plp!=null&&plp>20){ a='Book part profit'; r='Book near '+f(Math.max(p,g.R1||p))+' · trail SL '+f(dn||g.S1); t=2; }
      else if(above===false){ a=plp!=null&&plp<-15?'Hold · no averaging':'Hold · wait'; r='Review above 200-DMA '+f(g.d200)+(dn?' · support '+f(dn):''); t=1; }
      else { a='Hold'; r='SL '+f(dn||g.S1)+(up?' · next '+f(up):''); t=0; } }
    g.inv=g.d200==null?'–':above?(g.d50!=null&&p>=g.d50?'▲ Above 50 & 200-DMA':'▲ Above 200-DMA'):(g.d50!=null&&p>=g.d50?'◆ Below 200 · above 50-DMA':'▼ Below 50 & 200-DMA');
    g.invR=(g.d50!=null?'50-DMA '+f(g.d50):'')+(g.d200!=null?' · 200-DMA '+f(g.d200):'');
    g.act=a; g.actR=r; g.ar=t; g.plp=plp; }
  function arm(c){ clearInterval(CQ.timer); CQ.timer=setInterval(async()=>{ if(document.hidden||!mktOpen()||CQ.c!==c||!document.getElementById('cq')) return; await quotes(CQ.rows); CQ.rows.forEach(study); CQ.at=Date.now(); paint(); },60000); }
  async function quotes(rows){ for(let i=0;i<rows.length;i+=20){ const b=rows.slice(i,i+20), ys=b.map(g=>g.ys);
      try{ const j=await be('action=liveq&symbols='+encodeURIComponent(ys.join(','))); b.forEach(g=>{ const q=j&&j.q&&j.q[g.ys]; if(q&&q[0]){ g.p=q[0]; g.pc=q[1]||g.pc; } }); }catch(e){} } }
  async function scan(c){ CQ.c=c; CQ.busy=true; clearInterval(S.timer); S.sym=null; try{ if(window.CW&&CW.on&&window.cwClose) cwClose(); }catch(e){} $('sym').value=''; location.hash='client='+encodeURIComponent(c);
    $('out').innerHTML='<div class="empty">Scanning '+esc(c)+'\'s holdings …</div>'; $('st').textContent='scanning '+c+'…';
    try{ window.jcTree&&jcTree.start('Scanning '+c+'\'s holdings'); }catch(e){}
    try{ await holdings(); const R=agg(c); if(!R.length) throw new Error('no holdings for this client');
      R.forEach(g=>g.ys=g.sym+'.NS'); let n=0;
      for(let i=0;i<R.length;i+=8){ if(CQ.c!==c) return; await Promise.all(R.slice(i,i+8).map(async g=>{ try{ const d=await daily(g.ys); g.B=d.B; g.pc=d.meta&&d.meta.chartPreviousClose; if(d.B.length<30) throw 0; }catch(e){ try{ g.ys=g.sym+'.BO'; const d=await daily(g.ys); g.B=d.B; }catch(_){ g.B=null; } } n++; }));
        try{ window.jcTree&&jcTree.set(Math.min(90,Math.round(n/R.length*85)),'Scanned '+n+' of '+R.length+' stocks'); }catch(e){} }
      await quotes(R); R.forEach(g=>{ if(!g.p&&g.B&&g.B.length) g.p=g.B[g.B.length-1].c; if(!g.pc&&g.B&&g.B.length>1) g.pc=g.B[g.B.length-2].c; study(g); });
      if(CQ.c!==c) return; CQ.rows=R; CQ.at=Date.now(); paint(); try{ window.jcTree&&jcTree.done(); }catch(e){}
      arm(c); }
    catch(e){ try{ window.jcTree&&jcTree.fail(); }catch(_){ } $('out').innerHTML='<div class="empty">Could not scan <b>'+esc(c)+'</b>: '+esc(e.message||e)+'. Open the Portfolio page once so its data is on this browser.</div>'; }
    finally{ CQ.busy=false; } }
  const cl=v=>v==null?'':v>=0?'up':'dn', sg=(v,d)=>v==null||!isFinite(v)?'–':(v>=0?'+':'')+fx(v,d==null?0:d), pc=v=>v==null||!isFinite(v)?'–':(v>=0?'+':'')+v.toFixed(1)+'%';
  const stamp=()=>{ const d=new Date(Date.now()+19800000); return String(d.getUTCDate()).padStart(2,'0')+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+d.getUTCFullYear()+' '+String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0'); };
  const TRW=['▼▼ Strong bear','▼ Bearish','◆ Neutral','▲ Bullish','▲▲ Strong bull'];
  function body(){ const c=CQ.c, NP=CQ.rows.filter(g=>!g.p), R=CQ.rows.filter(g=>g.p).slice().sort((a,b)=>b.ar-a.ar||((b.sig&&b.sig.call==='SELL')-(a.sig&&a.sig.call==='SELL'))||(b.q*(b.p||0))-(a.q*(a.p||0)));
    const T=R.reduce((o,g)=>{ const v=g.p?g.q*g.p:0, k=g.avg?g.q*g.avg:0; o.v+=v; o.k+=g.avg?k:0; o.kv+=g.avg?v:0; o.d+=g.p&&g.pc?g.q*(g.p-g.pc):0; return o; },{v:0,k:0,kv:0,d:0});
    const pl=T.kv-T.k, n=k=>R.filter(g=>g.sig&&g.sig.call===k).length, a2=R.filter(g=>g.d200!=null&&g.p>=g.d200).length, b2=R.filter(g=>g.d200!=null&&g.p<g.d200).length, act3=R.filter(g=>g.ar>=2).length;
    const top=R.filter(g=>g.plp!=null).sort((a,b)=>b.plp-a.plp), best=top.slice(0,3), worst=top.slice(-3).reverse();
    const tile=(l,v,s,cls)=>'<div class="cqT '+(cls||'')+'"><b>'+l+'</b><i>'+v+'</i>'+(s?'<small>'+s+'</small>':'')+'</div>';
    const call=g=>{ const s=g.sig; if(!s) return '<span class="mu">–</span>'; const k=s.call; return '<span class="cqC '+k+'">'+(k==='AVOID'?'NO TRADE':k)+'</span>'+(s.lv?'<small>SL '+fx(s.lv.sl)+' · T1 '+fx(s.lv.t1)+'</small>':''); };
    return '<div class="cqH"><div><span class="cqS">👥 '+esc(c)+'</span><span class="cqN">Holdings Quick Report</span></div><div class="cqR"><b>Client Summary</b><small>'+stamp()+' IST · '+R.length+' stocks · live prices'+(mktOpen()?' (refresh 1 min)':' (market closed)')+'</small></div></div>'
     +'<div class="cqTs">'+tile('Holding Value','₹'+fx(T.v,0),'cost ₹'+fx(T.k,0))+tile('Unrealised P&amp;L','<span class="'+cl(pl)+'">'+sg(pl)+'</span>',T.k?pc(pl/T.k*100):'',pl>=0?'g':'r')+tile('Today','<span class="'+cl(T.d)+'">'+sg(T.d)+'</span>',T.v?pc(T.d/(T.v-T.d)*100):'',T.d>=0?'g':'r')
       +tile('Trading Calls','<span class="up">'+n('BUY')+' BUY</span> · <span class="dn">'+n('SELL')+' SELL</span>',(R.length-n('BUY')-n('SELL'))+' no trade')+tile('200-DMA','<span class="up">'+a2+' above</span> · <span class="dn">'+b2+' below</span>','long-term trend')+tile('Act Now',String(act3),'exit / book / strict SL',act3?'r':'g')+'</div>'
     +'<div class="cqBW"><div><b class="up">▲ Best</b> '+best.map(g=>esc(g.sym)+' <span class="up">'+pc(g.plp)+'</span>').join(' · ')+'</div><div><b class="dn">▼ Weakest</b> '+worst.map(g=>esc(g.sym)+' <span class="dn">'+pc(g.plp)+'</span>').join(' · ')+'</div></div>'
     +'<table class="cqX"><thead><tr><th>#</th><th class="l">Script<small>Qty × Avg Cost</small></th><th>CMP<small>Day %</small></th><th>Value<small>P&amp;L · %</small></th><th class="l">Trend<small>S1 · R1 · RSI</small></th><th class="l">Trading Call<small>SL · T1</small></th><th class="l">Investment View<small>50 / 200-DMA</small></th><th class="l">Action<small>at price</small></th></tr></thead><tbody>'
     +R.map((g,i)=>{ const v=g.p?g.q*g.p:null, p=g.avg&&g.p?g.q*(g.p-g.avg):null, dy=g.p&&g.pc?(g.p/g.pc-1)*100:null;
        return '<tr data-cqs="'+esc(g.sym)+'" title="Open the full '+esc(g.sym)+' report"><td>'+(i+1)+'</td><td class="l"><b>'+esc(g.sym)+'</b>'+(g.mk==='I'?' <em>Inv</em>':'')+'<small>'+fx(g.q,0)+' × '+(g.avg?fx(g.avg):'–')+'</small></td>'
         +'<td><b>'+(g.p?fx(g.p):'–')+'</b><small class="'+cl(dy)+'">'+pc(dy)+'</small></td><td>'+(v!=null?fx(v,0):'–')+'<small class="'+cl(p)+'">'+sg(p)+' · '+pc(g.plp)+'</small></td>'
         +'<td class="l '+(g.tr>0?'up':g.tr<0?'dn':'mu')+'">'+(g.tr!=null?TRW[g.tr+2]:'–')+'<small>'+(g.S1?fx(g.S1):'–')+' · '+(g.R1?fx(g.R1):'–')+' · RSI <span class="'+(g.rsi>=70?'dn':g.rsi<=30?'up':'')+'">'+(g.rsi!=null?g.rsi.toFixed(0):'–')+'</span></small></td>'
         +'<td class="l">'+call(g)+'</td><td class="l">'+esc(g.inv||'–')+'<small>'+esc(g.invR||'')+'</small></td><td class="l"><span class="cqA a'+g.ar+'">'+esc(g.act||'–')+'</span><small>'+esc(g.actR||'')+'</small></td></tr>'; }).join('')
     +'</tbody></table>'+(NP.length?'<div class="cqNp">Not priced (no live quote / unlisted code): '+NP.map(g=>esc(g.sym)+' ('+fx(g.q,0)+')').join(' · ')+'</div>':'')+'<div class="cqF"><span>Joshi\'s Corner · '+esc(c)+' · '+stamp()+' IST</span><span>Trend: live price vs the last completed session\'s classic pivot · Trading call: Watchlist engine (entry / SL / T1) · Investment view: 50 / 200-day averages · Action: stocks to act on first, with the price to act at (trading call entry / SL / T1, pivot S1 / R1, 50 / 200-DMA). Rule-based research for information; not a personal recommendation.</span></div>'; }
  const CSS='.cqH{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #b8892b;padding-bottom:6px;margin-bottom:8px}.cqS{font:900 22px Inter,Arial,sans-serif;color:#0b2447;margin-right:10px}.cqN{font:800 14px Inter,Arial,sans-serif;color:#1d3557}.cqR{text-align:right}.cqR b{display:block;font:900 12px Inter,Arial,sans-serif;color:#b8892b;letter-spacing:.06em;text-transform:uppercase}.cqR small{font:600 11px Inter,Arial,sans-serif;color:#555}'
   +'.cqTs{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-bottom:8px}.cqT{border-radius:12px;padding:8px 10px;background:linear-gradient(160deg,#fff,#f3f6fb);border:1px solid #d7deea;box-shadow:0 4px 0 #c9d3e3,0 6px 14px rgba(18,35,63,.08)}.cqT.g{background:linear-gradient(160deg,#fff,#e6f6ec);box-shadow:0 4px 0 #9fd3b4}.cqT.r{background:linear-gradient(160deg,#fff,#fbe9e7);box-shadow:0 4px 0 #e5a9a2}.cqT b{display:block;font:800 10px Inter,Arial,sans-serif;color:#677489;text-transform:uppercase;letter-spacing:.04em}.cqT i{display:block;font:900 16px Inter,Arial,sans-serif;font-style:normal;color:#0b2447;margin:2px 0}.cqT small{font:600 10.5px Inter,Arial,sans-serif;color:#677489}'
   +'.cqBW{display:flex;gap:16px;flex-wrap:wrap;font:700 12px Inter,Arial,sans-serif;margin:4px 0 8px}'
   +'.cqX{width:100%;border-collapse:collapse;font:600 12px Inter,Arial,sans-serif}.cqX th{background:#0b2447;color:#f1d58a;font:800 10px Inter,Arial,sans-serif;text-transform:uppercase;padding:4px 5px;text-align:right;white-space:nowrap;position:sticky;top:0;vertical-align:bottom}.cqX th small{display:block;font:600 8.5px Inter,Arial,sans-serif;color:#c9d3e3;text-transform:none}.cqX td em{font:700 9px Inter,Arial,sans-serif;font-style:normal;color:#7a5a12;background:#f6ecd2;border-radius:4px;padding:0 3px}.cqX th.l,.cqX td.l{text-align:left}.cqX td{padding:3px 5px;border-bottom:1px solid #e3e7ee;text-align:right;white-space:nowrap;vertical-align:top}.cqX tr:nth-child(even) td{background:#f8fafd}.cqX tbody tr{cursor:pointer}.cqX tbody tr:hover td{background:#fff6dc}.cqX td small{display:block;font:600 10px Inter,Arial,sans-serif;color:#677489}'
   +'.cqC{display:inline-block;border-radius:5px;padding:1px 6px;font:900 10.5px Inter,Arial,sans-serif;color:#fff;background:#8a8f99}.cqC.BUY{background:#1f8a5b}.cqC.SELL{background:#c0392b}'
   +'.cqA{display:inline-block;border-radius:6px;padding:1px 7px;font:800 11px Inter,Arial,sans-serif}.cqA.a0{background:#e3f1df;color:#1c5c0d}.cqA.a1{background:#fff3c4;color:#6b5200}.cqA.a2{background:#ffe0c2;color:#8a3c00}.cqA.a3{background:#fbe3e1;color:#9b1c1c}'
   +'.cqF{display:flex;justify-content:space-between;gap:12px;border-top:2px solid #b8892b;margin-top:8px;padding-top:4px;font:600 10px Inter,Arial,sans-serif;color:#677489}.cqF span:first-child{font-weight:800;color:#0b2447;white-space:nowrap}'
   +'.cqNp{font:600 10.5px Inter,Arial,sans-serif;color:#677489;margin-top:4px}'
   +'.up{color:#146c43}.dn{color:#b3261e}.mu{color:#677489}'
   +'.cqBar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px}.cqBar button{padding:7px 12px;border-radius:10px;font:800 13px Inter,Arial,sans-serif;cursor:pointer;border:1px solid #c5cedb;background:#fff;color:#12233f;box-shadow:0 3px 0 #c5cedb}'
   +'@media (max-width:900px){.cqTs{grid-template-columns:repeat(3,1fr)}#cq .cqW{overflow-x:auto}}';
  function paint(){ if(!CQ.rows.length) return; if(!document.getElementById('cqCss')){ const s=document.createElement('style'); s.id='cqCss'; s.textContent=CSS; document.head.appendChild(s); }
    $('out').innerHTML='<div id="cq"><div class="cqBar"><button type="button" data-cqsend="wa" style="box-shadow:0 3px 0 #22c55e;border-color:#22c55e">🟢 WhatsApp</button><button type="button" data-cqsend="tg" style="box-shadow:0 3px 0 #38bdf8;border-color:#38bdf8">✈ Telegram</button><button type="button" data-cqsend="pr" style="box-shadow:0 3px 0 #b8892b;border-color:#b8892b">🖨 PDF</button><button type="button" data-cqre title="Scan again">⟳ Rescan</button><span class="mu" style="font:600 12px Inter,Arial,sans-serif">Click a row for that stock\'s full report · ◀ Back returns here</span></div><div class="cqW">'+body()+'</div></div>';
    $('st').textContent=CQ.c+' · '+CQ.rows.length+' stocks · '+stamp().slice(11); }
  /* PDF: the same report in an off-screen 1000 px page -> pdfFrom (html2canvas + jsPDF), then share / download */
  async function pdf(){ const f=document.createElement('iframe'); f.style.cssText='position:fixed;left:-12000px;top:0;width:1000px;height:1400px;border:0'; document.body.appendChild(f); const d=f.contentDocument;
    d.open(); d.write('<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#fff;font-family:Inter,Arial,sans-serif}.pg{width:1000px;padding:14px 16px;box-sizing:border-box}.cqX{table-layout:auto;width:100%}.cqX td small{white-space:normal;max-width:230px}.cqX td.l{white-space:normal}.cqF{flex-direction:column}'+CSS+'.cqX tbody tr{cursor:default}.cqX th{position:static}</style></head><body><div class="pg">'+body().replace(/<tr data-cqs/g,'<tr class="r" data-x')+'</div></body></html>'); d.close();
    await new Promise(r=>setTimeout(r,350)); try{ const name=CQ.c+'_Holdings_Report_'+stamp().replace(/[: ]/g,'-'); const blob=await pdfFrom(d,name); return {blob,name}; } finally{ f.remove(); } }
  function msg(lg){ const R=CQ.rows, sell=R.filter(g=>g.ar>=2).map(g=>g.sym+' ('+g.act+')').slice(0,6);
    if(lg==='hi') return '📊 '+CQ.c+' · होल्डिंग्स रिपोर्ट · '+stamp()+' IST\n'+R.length+' शेयर · लाइव भाव\n'+(sell.length?'⚠ पहले ध्यान दें: '+sell.join(', '):'✅ अभी कोई तुरंत कार्रवाई नहीं')+"\n— Joshi's Corner";
    if(lg==='bn') return '📊 '+CQ.c+' · হোল্ডিংস রিপোর্ট · '+stamp()+' IST\n'+R.length+'টি শেয়ার · লাইভ দাম\n'+(sell.length?'⚠ আগে দেখুন: '+sell.join(', '):'✅ এখন জরুরি কিছু নেই')+"\n— Joshi's Corner";
    return '📊 '+CQ.c+' · Holdings Quick Report · '+stamp()+' IST\n'+R.length+' stocks · live prices\n'+(sell.length?'⚠ Act first: '+sell.join(', '):'✅ Nothing urgent right now')+"\n— Joshi's Corner"; }
  async function send(via){ let m=document.getElementById('sendBox'); if(m) m.remove(); m=document.createElement('div'); m.id='sendBox'; m.style.cssText='position:fixed;inset:0;z-index:99995;background:rgba(10,20,38,.55);display:flex;align-items:center;justify-content:center;padding:14px';
    m.innerHTML='<div style="background:#fff;border-radius:16px;width:min(520px,100%);padding:16px 18px;box-shadow:0 20px 50px rgba(0,0,0,.35);font:600 13px Inter,Arial,sans-serif;color:#12233f"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font:900 17px Inter,Arial,sans-serif">👥 '+esc(CQ.c)+' · Holdings Report</b><button type="button" data-x style="border:0;background:none;font-size:20px;cursor:pointer">✕</button></div>'
      +'<label style="display:flex;gap:8px;align-items:center;margin:8px 0">Message language <select id="cqLang" style="font:700 13px Inter,Arial,sans-serif;border:1px solid #c5cedb;border-radius:8px;padding:4px 8px"><option value="en">English</option><option value="hi">हिंदी</option><option value="bn">বাংলা</option></select></label><div id="cqSt">⏳ Making the PDF… (a few seconds)</div></div>';
    document.body.appendChild(m); const st=h=>{ const e=m.querySelector('#cqSt'); if(e) e.innerHTML=h; };
    m.addEventListener('click',e=>{ if(e.target===m||e.target.closest('[data-x]')) m.remove(); });
    let P; try{ P=await pdf(); }catch(err){ st('⚠ Could not make the PDF ('+esc(err.message||err)+').'); return; }
    const dl=()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(P.blob); a.download=P.name+'.pdf'; document.body.appendChild(a); a.click(); a.remove(); };
    if(via==='pr'){ dl(); st('✔ <b>'+esc(P.name)+'.pdf</b> saved to your Downloads folder.'); return; }
    const kb=Math.round(P.blob.size/1024); st('✔ PDF ready ('+kb+' KB).<div style="margin-top:8px"><button type="button" data-go style="padding:10px 14px;border-radius:12px;border:1px solid '+(via==='wa'?'#22c55e':'#38bdf8')+';background:#fff;font:800 14px Inter,Arial,sans-serif;cursor:pointer">'+(via==='wa'?'🟢 Send on WhatsApp':'✈ Send on Telegram')+'</button></div>');
    m.querySelector('[data-go]').onclick=async()=>{ const text=msg(m.querySelector('#cqLang').value), file=new File([P.blob],P.name+'.pdf',{type:'application/pdf'});
      if(navigator.canShare&&navigator.canShare({files:[file]})){ try{ await navigator.share({files:[file],title:P.name,text}); m.remove(); return; }catch(err){ if(err&&err.name==='AbortError') return; } }
      dl(); const note='\n\n📎 '+P.name+'.pdf'; window.open(via==='wa'?'https://wa.me/?text='+encodeURIComponent(text+note):'https://t.me/share/url?url='+encodeURIComponent('📎 '+P.name+'.pdf')+'&text='+encodeURIComponent(text),'_blank','noopener');
      st('✔ PDF saved to Downloads. '+(via==='wa'?'WhatsApp':'Telegram')+' opened with the message — pick the chat and attach <b>'+esc(P.name)+'.pdf</b> (📎).'); }; }
  CQ.send=send; CQ.scan=scan; CQ.pdfDoc=pdf; CQ.leave=()=>{ CQ.c=''; clearInterval(CQ.timer); const s=$('cli'); if(s) s.value=''; };
  /* wiring */
  document.addEventListener('click',e=>{ const s=e.target.closest('[data-cqsend]'); if(s){ send(s.dataset.cqsend); return; } if(e.target.closest('[data-cqre]')){ scan(CQ.c); return; }
    const b=e.target.closest('#cqBack'); if(b){ b.remove(); if(CQ.rows.length&&CQ.c){ clearInterval(S.timer); S.sym=null; $('sym').value=''; const s=$('cli'); if(s) s.value=CQ.c; location.hash='client='+encodeURIComponent(CQ.c); paint(); arm(CQ.c); } return; }
    const r=e.target.closest('tr[data-cqs]'); if(r&&document.getElementById('cq')){ const c=CQ.c; $('sym').value=r.dataset.cqs; $('ex').value='NS'; go(); CQ.c=c; clearInterval(CQ.timer); const s=$('cli'); if(s) s.value='';
      let bk=document.getElementById('cqBack'); if(!bk){ bk=document.createElement('button'); bk.id='cqBack'; bk.type='button'; bk.style.cssText='background:#fff;color:#12233f;border:1px solid #b8892b'; $('go').after(bk); } bk.textContent='◀ Back to '+c; } });
  document.addEventListener('change',e=>{ if(e.target.id==='cli'){ const v=e.target.value; const bk=document.getElementById('cqBack'); if(bk) bk.remove(); if(v) scan(v); else CQ.leave(); } });
  const startFill=()=>fill();
  if(document.readyState==='complete') setTimeout(startFill,600); else addEventListener('load',()=>setTimeout(startFill,600));
  /* a client in the address (#client=S1MU003) opens straight on its scan */
  const h=decodeURIComponent(location.hash.slice(1)); if(/^client=/.test(h)){ const c=h.slice(7); setTimeout(()=>{ holdings().then(()=>{ fill(); scan(c); }).catch(()=>0); },300); }
})();
