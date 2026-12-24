/* ⭐ Recommendations book (Joshi, 23 Dec 2026): "stocks i recommended will be added with date script rate and the app should automatically feed cmp p&l % tenure,
   all corporate actions after buy date and with all combined the return % and xirr value ... shared as link for dummy as client link".
   One module for both pages: portfolio.html (⭐ Recommendations tab, editable, list kept in jc_pf_reco so it travels with the Drive copy)
   and client.html (view only, list comes in the link's snapshot as snap.reco = {t: title, l: [{d,s,r,xd,xr}]}).
   Feeds (no data in the repo):
     CMP   - the free GitHub price file (heat branch, Nifty 500, every minute in market hours); the backend live quote (action=liveq) only for scrips
             missing there, at most once a minute
     Corporate actions - data/corpact.json (NSE, ex-dates from 1 Apr 2022, numbers read from NSE's own text); a pick dated before that file starts
             also gets Yahoo's split / dividend events (a bonus shows as a split there), once a day per scrip
   Maths, per pick, on one original share bought at the recorded rate on the recorded date:
     an action counts when its ex-date is AFTER the buy date and on or before the exit date / today (buying on the ex-date does not get it)
     bonus a:b  -> shares x (a+b)/b      split FV from->to -> shares x from/to      dividend Rs x per share -> x times the shares held on the ex-date
     Adj Rate = rate / shares            Price P&L % = exit or CMP x shares / rate - 1      Total Return % = (value + dividends) / rate - 1
     XIRR = the yearly rate that makes the cash flows (buy, each dividend on its ex-date, value at exit / today) add to zero
   Combined: every pick weighted equally (Rs 1,00,000 notional each), all cash flows together -> Return % and XIRR. Under 30 days is not annualised.
   Rights, buy-backs and other actions are listed, not counted.
   High / Low After Buy: Yahoo daily highs / lows (split and bonus adjusted) from the day after the buy date to the exit / today, % against the Adj Rate. */
(function(g){
  const NOTION=100000, RAW='https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fx=(v,d)=>v==null||!isFinite(v)?'–':Number(v).toLocaleString('en-IN',{minimumFractionDigits:d==null?2:d,maximumFractionDigits:d==null?2:d});
  const pc=v=>v==null||!isFinite(v)?'–':(v>=0?'+':'')+v.toFixed(2)+'%', cl=v=>v==null||!isFinite(v)?'':v>=0?'rcU':'rcD';
  const ist=()=>new Date(Date.now()+19800000), today=()=>ist().toISOString().slice(0,10);
  const dmy=d=>d?String(d).slice(8,10)+'-'+String(d).slice(5,7)+'-'+String(d).slice(0,4):'–';
  const stamp=t=>{ const d=new Date((t||Date.now())+19800000); return dmy(d.toISOString().slice(0,10))+' '+d.toISOString().slice(11,16); };
  const mktOpen=()=>{ const n=ist(), d=n.getUTCDay(), m=n.getUTCHours()*60+n.getUTCMinutes(); return d>0&&d<6&&m>=555&&m<935; };
  const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
  const tenure=n=>{ if(n==null||n<0) return '–'; if(n<31) return n+' D'; const y=Math.floor(n/365.25), m=Math.floor((n-y*365.25)/30.44); return (y?y+'Y ':'')+(m||!y?m+'M':'').trim(); };
  let BE='', P={}, PAT=0, LQAT=0, CA=null, CAAT=0, YCA={}, BUSY=false, LAST=null;
  const lsG=(k,d)=>{ try{ const v=localStorage.getItem(k); return v?JSON.parse(v):d; }catch(e){ return d; } }, lsS=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };

  /* ---------- feeds ---------- */
  async function caLoad(){ if(CA&&Date.now()-CAAT<36e5) return CA; try{ const j=await fetch(RAW+'main/data/corpact.json?x='+Math.floor(Date.now()/36e5),{cache:'no-store'}).then(r=>r.json()); CA={from:j.from||'2022-04-01',asOf:j.asOf||'',by:{}}; (j.a||[]).forEach(a=>{ (CA.by[a.s]=CA.by[a.s]||[]).push(a); }); CAAT=Date.now(); }catch(e){ if(!CA) CA={from:'9999',asOf:'',by:{},err:1}; } return CA; }
  /* Yahoo split / dividend events for a pick older than the NSE file (once a day per scrip, kept on this device) */
  async function yca(sym,from){ const C=lsG('jc_reco_yca',{}), c=C[sym]; if(c&&Date.now()-c.at<864e5) return c.a; if(!BE) return [];
    try{ const p1=Math.floor(Date.parse(from)/1000)-864e3, u='https://query2.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(sym+'.NS')+'?period1='+p1+'&period2='+Math.floor(Date.now()/1000)+'&interval=1mo&events=split%7Cdiv';
      const j=await fetch(BE+'?action=fetch&url='+encodeURIComponent(u)).then(r=>r.json()), x=j&&j.chart&&j.chart.result&&j.chart.result[0], ev=(x&&x.events)||{}, out=[], d=t=>new Date((t+19800)*1000).toISOString().slice(0,10);
      Object.values(ev.splits||{}).forEach(e=>{ const n=+e.numerator, m=+e.denominator; if(n>0&&m>0&&n!==m) out.push({s:sym,ex:d(e.date),t:'ysplit',f:n/m,sub:'Bonus / split - '+m+' share'+(m>1?'s':'')+' became '+n,src:'Yahoo'}); });
      Object.values(ev.dividends||{}).forEach(e=>{ if(+e.amount>0) out.push({s:sym,ex:d(e.date),t:'div',amt:+e.amount,sub:'Dividend Rs '+(+e.amount)+' per share',src:'Yahoo'}); });
      C[sym]={at:Date.now(),a:out}; lsS('jc_reco_yca',C); return out; }catch(e){ return c?c.a:[]; } }
  /* highest high / lowest low after the buy date (day after it, to the exit date or today) from Yahoo daily bars, which are adjusted for
     splits and bonus issues - so they compare with the Adj Rate. Kept on this device: a closed pick for 30 days, an open one for 3 hours
     (today's live CMP is laid over it, so a new high / low today shows at once). Joshi, 23 Dec 2026: "low made after buy and life time high after purchase". */
  let HL=lsG('jc_reco_hl',{});
  const hlKey=x=>x.s+'|'+x.d+'|'+(x.xd&&x.xr>0?x.xd:'open'), nextDay=d=>{ const t=new Date(d+'T00:00:00Z'); t.setUTCDate(t.getUTCDate()+1); return t.toISOString().slice(0,10); };
  async function hiLo(x){ const k=hlKey(x), c=HL[k], closed=!!(x.xd&&x.xr>0); if(c&&Date.now()-c.at<(closed?30*864e5:3*36e5)) return c; if(!BE) return c||null;
    const from=nextDay(x.d), to=closed?x.xd:today(); if(from>to){ HL[k]={at:Date.now(),none:1}; return HL[k]; }
    try{ const p1=Math.floor(Date.parse(from+'T00:00:00+05:30')/1000), p2=Math.floor(Date.parse(nextDay(to)+'T00:00:00+05:30')/1000);
      const u='https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(x.s+'.NS')+'?period1='+p1+'&period2='+p2+'&interval=1d&includePrePost=false';
      const j=await fetch(BE+'?action=fetch&url='+encodeURIComponent(u)).then(r=>r.json()), r=j&&j.chart&&j.chart.result&&j.chart.result[0], q=r&&r.indicators&&r.indicators.quote&&r.indicators.quote[0];
      if(!r||!q||!r.timestamp) return c||null; let h=null, hd='', l=null, ld='';
      r.timestamp.forEach((t,i)=>{ const d=new Date((t+19800)*1000).toISOString().slice(0,10); if(d<from||d>to) return; const H=q.high[i], L=q.low[i]; if(H>0&&(h==null||H>h)){ h=H; hd=d; } if(L>0&&(l==null||L<l)){ l=L; ld=d; } });
      HL[k]=h==null?{at:Date.now(),none:1}:{at:Date.now(),h:Math.round(h*100)/100,hd,l:Math.round(l*100)/100,ld};
      const K=Object.keys(HL); if(K.length>300) K.sort((a,b)=>HL[a].at-HL[b].at).slice(0,K.length-300).forEach(z=>delete HL[z]); lsS('jc_reco_hl',HL); return HL[k]; }catch(e){ return c||null; } }
  async function prices(syms,force){ syms=[...new Set(syms)]; if(!syms.length) return;
    if(force||Date.now()-PAT>(mktOpen()?55000:6e5)){ try{ const j=await fetch(RAW+'heat/heat.json?x='+Math.floor(Date.now()/30000),{cache:'no-store'}).then(r=>r.json()), ts=Date.parse(j.ts)||Date.now();
        (j.rows||[]).forEach(r=>{ if(r[2]>0) P[r[0]]={p:r[2],pc:r[3],at:ts,src:'NSE'}; }); PAT=Date.now(); }catch(e){} }
    const need=syms.filter(s=>!P[s]||(mktOpen()&&Date.now()-P[s].at>180000)); if(!need.length||!BE||(!force&&Date.now()-LQAT<60000)) return; LQAT=Date.now();
    for(let i=0;i<need.length;i+=20){ const ys=need.slice(i,i+20).map(s=>s+'.NS');
      try{ const j=await fetch(BE+'?action=liveq&symbols='+encodeURIComponent(ys.join(','))).then(r=>r.json()); ys.forEach(y=>{ const q=j&&j.q&&j.q[y]; if(q&&q[0]>0) P[y.slice(0,-3)]={p:q[0],pc:q[1],at:Date.now(),src:'live'}; }); }catch(e){} } }

  /* ---------- maths ---------- */
  function xirr(F){ if(F.length<2) return null; const t0=Date.parse(F[0][0]), Y=F.map(f=>(Date.parse(f[0])-t0)/31557600000);
    if(!F.some(f=>f[1]>0)||!F.some(f=>f[1]<0)) return null;
    const npv=r=>F.reduce((a,f,i)=>a+f[1]/Math.pow(1+r,Y[i]),0);
    let lo=-0.9999, hi=1; while(npv(hi)>0&&hi<1e6) hi*=2; if(npv(lo)*npv(hi)>0) return null;
    for(let i=0;i<200;i++){ const m=(lo+hi)/2, v=npv(m); if(Math.abs(v)<1e-9) return m; if(v>0) lo=m; else hi=m; } return (lo+hi)/2; }
  function actsFor(x,end){ const A=((CA&&CA.by[x.s])||[]).slice(), old=CA&&x.d<CA.from;
    if(old) (YCA[x.s]||[]).forEach(a=>{ if(a.ex<CA.from) A.push(a); });   /* Yahoo only for the years before the NSE file starts */
    return A.filter(a=>a.ex>x.d&&!(x.xd&&x.xr>0&&a.ex>end)).sort((a,b)=>a.ex.localeCompare(b.ex)||(a.t==='div'?1:-1)).map(a=>Object.assign({},a,{up:a.ex>end})); }
  function postF(x,end){ let m=1; const A=((CA&&CA.by[x.s])||[]).concat((YCA[x.s]||[]).filter(a=>!CA||a.ex<CA.from));
    A.forEach(a=>{ if(!(a.ex>end)) return; if(a.t==='bonus'&&a.r&&a.r[1]>0) m*=(a.r[0]+a.r[1])/a.r[1]; else if(a.t==='split'&&a.fv&&a.fv[1]>0) m*=a.fv[0]/a.fv[1]; else if(a.t==='ysplit'&&a.f>0) m*=a.f; }); return m; }
  function row(x,i){ const td=today(), closed=!!(x.xd&&x.xr>0), end=closed?x.xd:td, q=P[x.s], px=closed?+x.xr:(q?q.p:null);
    const A=actsFor(x,end); let f=1, dv=0; const fl=[[x.d,-1]];
    A.forEach(a=>{ if(a.up) return; let e='';
      if(a.t==='bonus'&&a.r&&a.r[1]>0){ const m=(a.r[0]+a.r[1])/a.r[1]; f*=m; e='shares x'+fx(m,2); }
      else if(a.t==='split'&&a.fv&&a.fv[1]>0){ const m=a.fv[0]/a.fv[1]; f*=m; e='shares x'+fx(m,2); }
      else if(a.t==='ysplit'&&a.f>0){ f*=a.f; e='shares x'+fx(a.f,2); }
      else if(a.t==='div'&&a.amt>0){ const c=a.amt*f; dv+=c; fl.push([a.ex,c/x.r]); e='₹'+fx(c,2)+' on 1 share bought'; }
      a.eff=e; });
    const n=days(x.d,end), val=px!=null?px*f:null, adj=x.r/f, prPct=val!=null?(val/x.r-1)*100:null, totPct=val!=null?((val+dv)/x.r-1)*100:null;
    let hl=CA?HL[hlKey(x)]:null; hl=hl&&!hl.none?Object.assign({},hl):null;   /* wait for corporate actions so the % is never against an unadjusted rate */ const td2=today();
    if(hl&&closed){ const pf=postF(x,end); if(pf!==1){ hl.h*=pf; hl.l*=pf; } }   /* Yahoo history is adjusted for bonus/split after the exit: put it back in exit-day rupees */
    if(!closed&&q&&q.p>0&&x.d<td2){ if(hl){ if(q.p>hl.h){ hl.h=q.p; hl.hd=td2; } if(q.p<hl.l){ hl.l=q.p; hl.ld=td2; } }   /* history not loaded yet: show – rather than today's price */ }
    const hiPct=hl?(hl.h/adj-1)*100:null, loPct=hl?(hl.l/adj-1)*100:null;
    if(val!=null) fl.push([end,val/x.r]); const xi=val!=null&&n>=30?xirr(fl):null;
    return {x,i,hl,hiPct,loPct,closed,end,px,pc:!closed&&q?q.pc:null,src:closed?'exit':q?q.src:'',f,adj,dv,n,prPct,totPct,xi:xi!=null?xi*100:null,acts:A,flows:fl}; }
  function calc(list){ const R=(list||[]).map((x,i)=>[x,i]).filter(([x])=>x&&x.s&&x.d&&x.r>0).map(([x,i])=>row(x,i)), ok=R.filter(r=>r.totPct!=null);
    const inv=ok.length*NOTION, val=ok.reduce((a,r)=>a+NOTION*(r.px*r.f)/r.x.r,0), dvT=ok.reduce((a,r)=>a+NOTION*r.dv/r.x.r,0);
    const F=[]; ok.forEach(r=>r.flows.forEach(f=>F.push([f[0],f[1]*NOTION]))); F.sort((a,b)=>a[0].localeCompare(b[0]));
    const span=F.length?days(F[0][0],F[F.length-1][0]):0, xi=span>=30?xirr(F):null;
    return {rows:R,n:R.length,priced:ok.length,open:R.filter(r=>!r.closed).length,inv,val,dv:dvT,gain:val+dvT-inv,ret:inv?(val+dvT-inv)/inv*100:null,xi:xi!=null?xi*100:null,
      win:ok.filter(r=>r.totPct>0).length,avgN:ok.length?Math.round(ok.reduce((a,r)=>a+r.n,0)/ok.length):null,pAt:PAT}; }
  let INF=null;   /* one fetch at a time: a page that redraws while prices load waits for the same fetch and then draws */
  function refresh(list,force){ if(INF) return INF; INF=refresh0(list,force).finally(()=>{ INF=null; }); return INF; }
  async function refresh0(list,force){ list=(list||[]).filter(x=>x&&x.s); BUSY=true;
    try{ await Promise.all([caLoad(),prices(list.filter(x=>!(x.xd&&x.xr>0)).map(x=>x.s),force)]);
      const old=[...new Set(list.filter(x=>CA&&x.d<CA.from).map(x=>x.s))]; for(const s of old){ if(!YCA[s]) YCA[s]=await yca(s,list.filter(x=>x.s===s).map(x=>x.d).sort()[0]); }
      const need=list.filter(x=>x.d&&x.r>0), Q=need.slice(); await Promise.all([0,1,2,3].map(async()=>{ while(Q.length){ await hiLo(Q.shift()); } }));
      LAST=calc(list); return LAST; } finally{ BUSY=false; } }

  /* ---------- drawing ---------- */
  const CSS=`.rcW{font-variant-numeric:tabular-nums}.rcW .rcU{color:#0a7a32}.rcW .rcD{color:#c0262d}.rcT{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:6px;margin:6px 0 8px}
.rcT>div{border:1px solid #e3dcc0;border-radius:10px;padding:6px 9px;background:linear-gradient(135deg,#fffdf4,#f6f0dc)}.rcT b{display:block;font:800 10px Inter,Arial,sans-serif;text-transform:uppercase;letter-spacing:.04em;color:#5b5440}
.rcT i{display:block;font:900 17px Inter,Arial,sans-serif;font-style:normal;color:#12233f}.rcT small{font-size:10.5px;color:#6b7280}.rcW table th small{display:block;font-size:8.5px;opacity:.85;letter-spacing:0}.rcW table td small{display:block;font-size:10px;color:#6b7280;font-weight:600}
.rcW .rcCa{border:1px solid #d6c68e;background:#fff8e1;border-radius:999px;padding:1px 8px;font:800 11px Inter,Arial,sans-serif;cursor:pointer;color:#5b4300}.rcW .rcCa.z{opacity:.45;cursor:default}
.rcW .rcSt{font-size:10.5px;color:#6b7280;margin-top:4px}.rcW th[data-rs]{cursor:pointer}.rcW .rcX{font:800 10px Inter,Arial,sans-serif;border-radius:6px;padding:1px 6px;background:#e5e7eb;color:#374151}
.rcM{position:fixed;inset:0;background:rgba(10,15,30,.55);z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:10px}.rcM>div{background:#fff;border-radius:14px;max-width:760px;width:100%;max-height:88vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.4)}
.rcM h4{margin:0;padding:10px 14px;background:linear-gradient(90deg,#0b2447,#3b1a6e);color:#f1d58a;font:800 14px Inter,Arial,sans-serif;display:flex;justify-content:space-between;gap:8px;position:sticky;top:0}
.rcM h4 button{border:0;background:rgba(255,255,255,.15);color:#fff;border-radius:8px;padding:3px 10px;font:800 12px Inter;cursor:pointer}.rcM table{width:100%;border-collapse:collapse;font:600 12px Inter,Arial,sans-serif}
.rcM th{background:#12233f;color:#f1d58a;font:800 10.5px Inter;text-transform:uppercase;padding:6px 8px;text-align:left}.rcM td:first-child{white-space:nowrap}.rcM td{padding:5px 8px;border-bottom:1px solid #eee;text-align:left;vertical-align:top}.rcM .up td{color:#6b7280;font-style:italic}`;
  function css(){ if(document.getElementById('rcCss')) return; const s=document.createElement('style'); s.id='rcCss'; s.textContent=CSS; document.head.appendChild(s); }
  const TYP={div:'Dividend',bonus:'Bonus',split:'Split',ysplit:'Bonus / Split',rights:'Rights',other:'Other'};
  function caPop(r){ css(); const o=document.getElementById('rcM'); if(o) o.remove(); const m=document.createElement('div'); m.className='rcM'; m.id='rcM';
    m.innerHTML=`<div><h4><span>🎁 Corporate Actions · ${esc(r.x.s)} <small style="font-weight:600;color:#e2e8f0">after the buy date ${dmy(r.x.d)} · ${stamp()} IST</small></span><button type="button">✕ Close</button></h4>
      <table><thead><tr><th>Ex-Date</th><th>Type</th><th>Detail</th><th>Effect On 1 Share Bought</th></tr></thead><tbody>${r.acts.length?r.acts.map(a=>`<tr class="${a.up?'up':''}"><td>${dmy(a.ex)}${a.up?'<br><small>upcoming</small>':''}</td><td>${esc(TYP[a.t]||a.t)}</td><td>${esc(a.sub)}${a.src?' <small>('+esc(a.src)+')</small>':''}</td><td>${a.up?'not counted yet':a.eff?esc(a.eff):'listed only, not counted'}</td></tr>`).join(''):'<tr><td colspan="4">No corporate action after the buy date.</td></tr>'}</tbody></table>
      <div style="padding:8px 14px;font-size:11px;color:#6b7280">Shares now for 1 bought: <b>${fx(r.f,4)}</b> · dividends received: <b>₹${fx(r.dv,2)}</b> per share bought · adjusted buy rate <b>${fx(r.adj)}</b>. Source: NSE corporate actions${CA&&CA.asOf?' (file of '+esc(stamp(Date.parse(CA.asOf)))+' IST)':''}${CA&&r.x.d<CA.from?'; before '+dmy(CA.from)+' from Yahoo':''}.</div></div>`;
    document.body.appendChild(m); const close=()=>m.remove(); m.querySelector('h4 button').onclick=close; m.addEventListener('click',e=>{ if(e.target===m) close(); }); }
  let SORT={k:'d',dir:-1};
  const hlCell=(v,p,d)=>v!=null?`<td><b>${fx(v)}</b><small class="${cl(p)}">${pc(p)} · ${d?d.slice(8,10)+'-'+d.slice(5,7)+'-'+d.slice(2,4):''}</small></td>`:'<td>–</td>';
  const SK={hi:r=>r.hiPct,lo:r=>r.loPct,d:r=>r.x.d,s:r=>r.x.s,r:r=>r.x.r,p:r=>r.px,pp:r=>r.prPct,dv:r=>r.dv/r.x.r,ca:r=>r.acts.filter(a=>!a.up).length,t:r=>r.totPct,n:r=>r.n,xi:r=>r.xi};
  /* el: container; o: {list, editable, tableClass, title, onEdit(i), onDel(i), onChange} */
  function draw(el,o,R){ if(!el) return; css(); R=R||calc(o.list); const rows=R.rows.slice(), f=SK[SORT.k]||SK.d;
    rows.sort((a,b)=>{ const x=f(a), y=f(b); if(x==null&&y==null) return 0; if(x==null) return 1; if(y==null) return -1; return (x<y?-1:x>y?1:0)*SORT.dir; });
    const th=(k,lab,sub,l)=>`<th${l?' class="l"':''} data-rs="${k}">${lab}${SORT.k===k?(SORT.dir>0?' ▲':' ▼'):''}${sub?'<small>'+sub+'</small>':''}</th>`;
    const ti=(lab,v,sub,c)=>`<div><b>${lab}</b><i class="${c||''}">${v}</i>${sub?'<small>'+sub+'</small>':''}</div>`;
    el.innerHTML=`<div class="rcW">
      <div class="rcT">${ti('Picks',R.n,R.open+' open · '+(R.n-R.open)+' closed')}${ti('Invested',fx(R.inv,0),'₹1,00,000 each (equal)')}${ti('Value Now',fx(R.val,0),'at CMP / exit rate')}${ti('Dividends',fx(R.dv,0),'after the buy dates')}
        ${ti('Total Gain',(R.gain>=0?'+':'')+fx(R.gain,0),'value + dividends','rc'+(R.gain>=0?'U':'D'))}${ti('Return %',pc(R.ret),'combined, absolute',cl(R.ret))}${ti('XIRR %',pc(R.xi),'combined, yearly',cl(R.xi))}${ti('Winners',R.win+' / '+R.priced,'avg tenure '+tenure(R.avgN))}</div>
      <div style="overflow-x:auto"><table class="${o.tableClass||''}"><thead><tr>${th('d','Date','buy',1)}${th('s','Scrip','',1)}${th('r','Rate','adj. for bonus / split')}${th('p','CMP','or exit rate')}${th('pp','Price P&amp;L %','adjusted')}${th('hi','High After Buy','% vs adj rate · date')}${th('lo','Low After Buy','% vs adj rate · date')}${th('dv','Dividends','₹ per share bought')}${th('ca','Corp Actions','after buy date')}${th('t','Return %','price + dividends')}${th('n','Tenure','')}${th('xi','XIRR %','yearly')}${o.editable?'<th class="l">Edit</th>':''}</tr></thead><tbody>`+
      (rows.length?rows.map(r=>{ const na=r.acts.filter(a=>!a.up).length, nu=r.acts.length-na, dy=r.pc?(r.px/r.pc-1)*100:null;
        return `<tr><td class="l">${dmy(r.x.d)}</td><td class="l"><b>${esc(r.x.s)}</b>${r.closed?' <span class="rcX">Closed '+dmy(r.x.xd)+'</span>':''}</td><td>${fx(r.x.r)}${r.f!==1?'<small>adj '+fx(r.adj)+'</small>':''}</td>
          <td><b>${fx(r.px)}</b>${r.closed?'<small>exit</small>':dy!=null?'<small class="'+cl(dy)+'">'+pc(dy)+' today</small>':''}</td><td class="${cl(r.prPct)}"><b>${pc(r.prPct)}</b></td>${hlCell(r.hl&&r.hl.h,r.hiPct,r.hl&&r.hl.hd)}${hlCell(r.hl&&r.hl.l,r.loPct,r.hl&&r.hl.ld)}<td>${r.dv>0?fx(r.dv):'–'}</td>
          <td><button type="button" class="rcCa${r.acts.length?'':' z'}" data-rca="${r.i}"${r.acts.length?'':' disabled'}>🎁 ${na}${nu?' +'+nu+' upcoming':''}</button></td><td class="${cl(r.totPct)}"><b>${pc(r.totPct)}</b></td>
          <td title="${r.n} days">${tenure(r.n)}</td><td class="${cl(r.xi)}"${r.xi==null&&r.n<30?' title="under 30 days - not annualised"':''}><b>${r.xi!=null?pc(r.xi):r.n<30?'<span style="color:#9ca3af">&lt; 30 D</span>':'–'}</b></td>
          ${o.editable?`<td class="l" style="white-space:nowrap"><button type="button" class="btn lqtb" data-red="${r.i}" title="Edit this pick (exit date / rate closes it)">✎</button> <button type="button" class="btn lqtb" data-rdl="${r.i}" title="Remove this pick">🗑</button></td>`:''}</tr>`; }).join('')
        :`<tr><td class="l" colspan="${o.editable?13:12}">No picks yet${o.editable?' - add the first one above (date, scrip, rate)':''}.</td></tr>`)+
      (R.priced>1?`<tr class="tot"><td class="l" colspan="4">All ${R.priced} Picks · equal weight</td><td class="${cl(R.ret)}"></td><td></td><td></td><td>${fx(R.dv,0)}</td><td></td><td class="${cl(R.ret)}"><b>${pc(R.ret)}</b></td><td>${tenure(R.avgN)}<small>average</small></td><td class="${cl(R.xi)}"><b>${pc(R.xi)}</b></td>${o.editable?'<td></td>':''}</tr>`:'')+
      `</tbody></table></div><div class="rcSt">⟳ ${o.title?esc(o.title)+' · ':''}as on ${stamp()} IST · CMP ${mktOpen()?'live (every minute)':'at last close'}${R.pAt?' · prices '+stamp(R.pAt).slice(11)+' IST':''} · corporate actions: NSE${CA&&CA.asOf?' file '+esc(stamp(Date.parse(CA.asOf)))+' IST':''}${R.priced<R.n?' · '+(R.n-R.priced)+' pick'+(R.n-R.priced>1?'s':'')+' without a price left out of the totals':''}</div></div>`;
    el.querySelectorAll('[data-rca]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); const r=R.rows.find(z=>z.i===+b.dataset.rca); if(r) caPop(r); });
    el.querySelectorAll('th[data-rs]').forEach(h=>h.onclick=()=>{ const k=h.dataset.rs; SORT=SORT.k===k?{k,dir:-SORT.dir}:{k,dir:k==='s'?1:-1}; draw(el,o,R); });
    if(o.editable){ el.querySelectorAll('[data-red]').forEach(b=>b.onclick=()=>o.onEdit&&o.onEdit(+b.dataset.red)); el.querySelectorAll('[data-rdl]').forEach(b=>b.onclick=()=>o.onDel&&o.onDel(+b.dataset.rdl)); } }
  /* mount: draw at once from what is known, then fetch prices / actions and draw again; o.list is read each time */
  let MT=0;
  function mount(el,o){ draw(el,o); refresh(o.list).then(R=>{ if(R&&el.isConnected) draw(el,o,calc(o.list)); }).catch(()=>{});
    clearInterval(MT); MT=setInterval(()=>{ if(!el.isConnected){ clearInterval(MT); return; } if(document.hidden||!mktOpen()) return; refresh(o.list).then(()=>{ if(el.isConnected&&!document.getElementById('rcM')) draw(el,o,calc(o.list)); }); },300000);   /* every 5 minutes (Joshi, 24 Dec 2026: 1 minute was too fast) */ }
  async function quote(sym){ await prices([sym],true); return P[sym]||null; }
  g.JCReco={mount,refresh,calc,quote,xirr,setBE:b=>{ BE=b; },NOTION,_P:P};
})(window);
