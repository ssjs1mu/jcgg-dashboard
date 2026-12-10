/* Joshi's Corner - ⚡ Day-trade signal popups on every page of the app.
   Built from the Index movers 'How to build wealth' readings 1-4: (1) sector money flow -> (2) leaders in sectors with money flowing in
   (BUY) and laggards in sectors money is leaving (SELL), (3) heavyweights driving the Nifty, (4) quality bounce. Day-trade levels:
   stop beyond the day's structure, T1 = 1 x risk, T2 = next 1M/52W level (or 2 x risk) capped at 1.5 x today's range; risk ≤ 3%, R:R ≥ 1.5.
   Every new call pops up once per stock and side per day, in every open tab of the app. The tracker (hn_tracker.py) records the same calls.
   Signals 09:25-14:45 IST on trading days (no fresh day trades in the last 45 minutes).
   One tab does the work (the Watchlist if it is open, it already has live prices); the others just show the popups. */
(function(){
  if(window.top!==window||window.JCSIG) return;   // not inside frames
  const BACKEND='https://script.google.com/macros/s/AKfycbzMp82oHzLzKpaE0LrnUqEGGot7jqSw9e9VA1QhJNOPV35vOIYcfIChFL5PCDuD2Ahi5Q/exec';
  const ME=Math.random().toString(36).slice(2), IS_WL=/watchlist\.html/.test(location.pathname), IS_PRI=IS_WL||/buzzer\.html/.test(location.pathname);   /* the Watchlist or Buzzer does the scanning when open */
  const ist=()=>new Date(Date.now()+19800000), day=()=>ist().toISOString().slice(0,10), mins=()=>{ const n=ist(); return n.getUTCHours()*60+n.getUTCMinutes(); };
  const fx=v=>v==null||!isFinite(v)?'–':Number(v).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const ld=(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } }, sv=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  let HOL={}; fetch('https://raw.githubusercontent.com/ssjs1mu/jc-stock-analyst/main/data/festivals.json').then(r=>r.json()).then(j=>(j.days||[]).forEach(d=>{ if(d.trading_holiday) HOL[d.date]=1; })).catch(()=>{});
  const trading=()=>{ const d=ist().getUTCDay(); return d>0&&d<6&&!HOL[day()]; };
  const window_=()=>trading()&&mins()>=565&&mins()<=885;      // 09:25 - 14:45

  /* ---------- the High Net-worth Trade rules (same as the Watchlist page and the tracker) ---------- */
  const eq2=(a,b)=>a!=null&&b!=null&&Math.round(a*100)===Math.round(b*100);
  function pick(rows,frac){ const C=[];
    rows.forEach(r=>{ const [s,,p,pc,o,h,l,v,av,,mh,ml,wh,wl,rs]=r; if(!pc||!o||!h||!l||!p) return;
      const pace=av?v/(av*frac):null, rng=l?(h-l)/l*100:0, fo=(p/o-1)*100, H={};
      if(eq2(o,l)) H.OL=1; if(eq2(o,h)) H.OH=1;
      if(pace!=null&&rs!=null&&mh!=null&&p>=50&&v>=350000&&pace>=1.5&&rng>=1.5&&fo>=2&&rs>55&&p>mh) H.BF=1;
      if(rs!=null&&ml!=null&&p>=50&&v>=350000&&rng>=1.5&&fo<=-1.5&&rs<40&&p<ml) H.BS=1;
      if(mh!=null&&p>mh) H.MH=1; if(ml!=null&&p<ml) H.ML=1; if(wh!=null&&p>=wh) H.WH=1; if(wl!=null&&p<=wl) H.WL=1;
      if(pace!=null&&pace>=2&&p>pc&&((mh!=null&&p>mh)||p>=h)) H.VU=1; if(pace!=null&&pace>=2&&p<pc&&((ml!=null&&p<ml)||p<=l)) H.VD=1;
      const ls=[], ss=[]; if(H.BF) ls.push('Big Fish'); if(H.OL&&p>pc) ls.push('Open = Low'); if(H.VU) ls.push('Vol up breakout'); if(H.MH) ls.push('1-month high'); if(H.WH) ls.push('52-week high');
      if(H.BS) ss.push('Tail Fish'); if(H.OH&&p<pc) ss.push('Open = High'); if(H.VD) ss.push('Vol down breakout'); if(H.ML) ss.push('1-month low'); if(H.WL) ss.push('52-week low');
      [[1,ls],[-1,ss]].forEach(([d,src])=>{ if(!src.length||!src.some(x=>/Fish|Open|breakout/.test(x))||pace==null||pace<1.5||pace>=3) return;   /* pace >= 3x = chasing a spent move: 60%+ stopped out in the call book (Dec 2026 study) */
        const stop=d>0?Math.max(l,o<p?o:l)*0.998:Math.min(h,o>p?o:h)*1.002, risk=Math.abs(p-stop)/p*100; if(risk<=0.15||risk>3) return;
        const lv=d>0?[mh,wh].filter(x=>x&&x>p*1.003).sort((a,b)=>a-b):[ml,wl].filter(x=>x&&x<p*0.997).sort((a,b)=>b-a);
        let tg=lv.length?lv[0]:p+d*2*Math.abs(p-stop); const reach=1.5*(h-l); if(Math.abs(tg-p)>reach) tg=p+d*reach;
        const room=Math.abs(tg-p)/p*100, rr=room/risk; if(rr<1.5) return;
        C.push({s,d,p,stop,t1:p+d*Math.abs(p-stop),t2:tg,room,risk,rr,pace,ch:(p/pc-1)*100,src,score:Math.min(room,4)*(1+0.25*(src.length-1))*Math.min(pace,2.5)/2.5*Math.min(rr,2.5)/2.5}); }); });
    return C.sort((a,b)=>b.score-a.score); }

  /* ---------- day-trade calls from the index movers (same rules as pipeline/hn_tracker.py im_calls) ---------- */
  const BROAD=new Set(['NIFTY 50','NIFTY NEXT 50','NIFTY 100','NIFTY 200','NIFTY 500','NIFTY MIDCAP 50','NIFTY MIDCAP 100','NIFTY MIDCAP 150','NIFTY SMALLCAP 50','NIFTY SMALLCAP 100','NIFTY SMALLCAP 250','SENSEX']);
  const KIND={LEADER:'Sector leader',LAGGARD:'Sector laggard',HEAVY:'Index heavyweight',BOUNCE:'Quality bounce'}, KW={LEADER:1.2,HEAVY:1.1,LAGGARD:1,BOUNCE:0.9};
  let CONS=null, CONSat=0;
  async function cons(){ if(!CONS||Date.now()-CONSat>1800000){ CONS=await (await fetch('https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/idx/idx.json',{cache:'no-store'})).json(); CONSat=Date.now(); } return CONS; }
  function im(rows,frac,K){ const Q={}; rows.forEach(r=>{ if(r[3]&&r[4]&&r[5]&&r[6]) Q[r[0]]=r; }); const fl=K.floats||{}, C={};
    const pace=r=>r[8]?r[7]/(r[8]*frac):0, pct=r=>(r[2]/r[3]-1)*100;
    const calc=n=>{ const out=[]; let sp=0,sc=0; K.indices[n].rows.forEach(c=>{ const r=Q[c[0]], f=fl[c[0]]; if(r&&f){ out.push(r); sp+=f*r[2]; sc+=f*r[3]; } }); const W={}; out.forEach(r=>W[r[0]]=sp?fl[r[0]]*r[2]/sp*100:0); return [out,sc?(sp/sc-1)*100:0,W]; };
    const add=(r,d,kind)=>{ const [sy,,p,pc,o,h,l]=r, mh=r[10],ml=r[11],wh=r[12],wl=r[13];
      const stop=d>0?Math.max(l,o<p?o:l)*0.998:Math.min(h,o>p?o:h)*1.002, risk=Math.abs(p-stop)/p*100; if(risk<=0.15||risk>3) return;
      const R=Math.abs(p-stop), lv=d>0?[mh,wh].filter(x=>x&&x>p*1.003).sort((a,b)=>a-b):[ml,wl].filter(x=>x&&x<p*0.997).sort((a,b)=>b-a);
      let t2=lv.length?lv[0]:p+d*2*R; if(Math.abs(t2-p)>1.5*(h-l)) t2=p+d*1.5*(h-l);
      const room=Math.abs(t2-p)/p*100, rr=room/risk; if(rr<1.5) return; const k=sy+'|'+d;
      if(C[k]){ if(!C[k].kinds.includes(kind)) C[k].kinds.push(kind); return; }
      C[k]={s:sy,d,p,stop,t1:p+d*R,t2,room,risk,rr,pace:pace(r),ch:pct(r),kinds:[kind],score:room*Math.min(pace(r),4)/4*Math.min(rr,3)/3*KW[kind]}; };
    Object.keys(K.indices).forEach(n=>{ if(BROAD.has(n)) return; const [rs,ip]=calc(n); if(rs.length<8) return;
      const br=rs.filter(r=>r[2]>r[3]).length/rs.length*100, arv=rs.reduce((a,r)=>a+pace(r),0)/rs.length;
      if(ip>=0.5&&br>=60&&arv>=1) rs.forEach(r=>{ if(pct(r)>0&&pace(r)>=1.2&&((r[10]&&r[2]>=r[10])||(r[12]&&r[2]>=r[12]*0.97))&&(r[14]==null||r[14]<=75)) add(r,1,'LEADER'); });
      else if(ip<=-0.5&&br<=40) rs.forEach(r=>{ if(pct(r)<0&&pace(r)>=1.2&&((r[11]&&r[2]<=r[11])||(r[13]&&r[2]<=r[13]*1.03))&&(r[14]==null||r[14]>=25)) add(r,-1,'LAGGARD'); }); });
    if(K.indices['NIFTY 50']){ const [rs,ip,W]=calc('NIFTY 50'); rs.slice().sort((a,b)=>Math.abs((W[b[0]]||0)*pct(b))-Math.abs((W[a[0]]||0)*pct(a))).slice(0,6).forEach(r=>{ if(Math.abs(pct(r))>=1&&pace(r)>=1.2&&pct(r)*ip>0) add(r,pct(r)>0?1:-1,'HEAVY'); }); }
    if(K.indices['NIFTY 100']){ const [rs,,W]=calc('NIFTY 100'); rs.forEach(r=>{ if((W[r[0]]||0)>=1&&r[12]&&r[2]<=r[12]*0.85&&r[14]!=null&&r[14]<45&&pct(r)>=1&&r[2]>r[4]&&pace(r)>=1.2) add(r,1,'BOUNCE'); }); }
    return Object.values(C).map(c=>Object.assign(c,{src:c.kinds.map(k=>KIND[k])})).sort((a,b)=>b.score-a.score); }

  /* ---------- data: the Watchlist's live rows if this is the Watchlist, else the 5-minute snapshot + live quotes ---------- */
  let BASE=null, BASEat=0;
  async function rows(){
    if(IS_WL&&window.OLH&&OLH.rows&&OLH.rows.length>200&&Date.now()-OLH.at<150000)
      return OLH.rows.map(r=>[r.s,'',r.p,r.pc,r.o,r.h,r.l,r.v,r.av,'',r.mh,r.ml,r.wh,r.wl,r.rs!=null?r.rs:r.rsi]);
    if(!BASE||Date.now()-BASEat>300000){ const j=await (await fetch('https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/heat/heat.json?x='+Math.floor(Date.now()/60000),{cache:'no-store'})).json(); BASE=j.rows.filter(r=>r[9]===day()); BASEat=Date.now(); }
    if(!BASE.length) return [];
    const syms=BASE.map(r=>r[0]+'.NS'), parts=[]; for(let i=0;i<syms.length;i+=250) parts.push(syms.slice(i,i+250));
    const qs=await Promise.all(parts.map(p=>fetch(BACKEND+'?action=liveq&symbols='+encodeURIComponent(p.join(','))).then(r=>r.json()).catch(()=>null)));
    const Q={}; qs.forEach(j=>{ if(j&&j.q) Object.assign(Q,j.q); });
    return BASE.map(r=>{ const q=Q[r[0]+'.NS']; if(!q||!q[0]) return r; const x=r.slice(); x[2]=q[0]; if(q[1]) x[3]=q[1]; if(q[2]) x[4]=q[2]; if(q[3]) x[5]=q[3]; if(q[4]) x[6]=q[4]; if(q[5]) x[7]=q[5]; return x; }); }

  /* ---------- one tab works, all tabs show ---------- */
  const LK='jc_sig_lead', SK=()=>'jc_sig_'+day();
  function lead(){ const l=ld(LK,null), now=Date.now(); if((IS_PRI&&!(l&&l.wl&&!IS_WL&&now-l.ts<45000))||!l||l.id===ME||now-l.ts>45000){ sv(LK,{id:ME,ts:now,wl:IS_WL}); return true; } return false; }   // the Watchlist always takes over; otherwise the first tab, until it goes quiet
  /* F&O rule: for an F&O stock a call is shown only when the futures (price vs OI: long / short build-up, short covering, long unwinding)
     and the option Call / Put OI (writing / unwinding) do not stand against it. Live OI from the office PC (backend fno_live, under 20 min,
     read at most every 5 min) over the last end-of-day file (branch nextcalls, fno.json). */
  let FNO={t:0,lt:0,R:{}};
  async function fnoBook(){ const now=Date.now();
    try{ if(now-FNO.t>1800000){ const j=await (await fetch('https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/nextcalls/fno.json?x='+Math.floor(now/600000),{cache:'no-store'})).json(); const R={}; Object.keys(j.stocks||{}).forEach(k=>R[k]=Object.assign({src:'EOD'},j.stocks[k])); FNO.R=Object.assign(R,FNO.live||{}); FNO.t=now; } }catch(e){}
    try{ if(now-FNO.lt>300000){ FNO.lt=now; const j=await (await fetch(BACKEND+'?action=fno_live')).json(); if(j&&j.at&&now-new Date(j.at).getTime()<1200000&&j.stocks){ FNO.live={}; Object.keys(j.stocks).forEach(k=>FNO.live[k]=Object.assign({src:'live'},j.stocks[k])); Object.assign(FNO.R,FNO.live); } } }catch(e){}
    return FNO.R; }
  const fnoBad=(R,s,d)=>{ const r=R[s]; return r&&!(d>0?r.ok_buy:r.ok_sell); };
  async function scan(){ if(!window_()||document.hidden&&!IS_PRI) return; if(!lead()) return;
    try{ const R=await rows(); if(R.length<200) return; const frac=Math.max((mins()-555)/375,0.04), K0=await cons(), top=im(R,frac,K0).slice(0,15); try{ window.JCG&&JCG.load(K0); }catch(e){}
      const S=ld(SK(),{list:[],seen:{}}); let added=0; const FR=await fnoBook();
      top.forEach((c,i)=>{ const k=c.s+'|'+c.d; if(S.seen[k]) return; if(fnoBad(FR,c.s,c.d)){ S.seen[k]=1; return; }   /* F&O against: not shown */ const gr=window.JCG?JCG.grade('IM',c.pace,c.risk,mins(),c.s):null; if(gr&&gr.g==='N'&&gr.cap) return;   /* noise call (stop under 1% away or after 11:00): tracked, but no popup */
        S.seen[k]=1; added++;
        S.list.unshift({k,t:Date.now(),s:c.s,side:c.d>0?'BUY':'SELL',en:+c.p.toFixed(2),sl:+c.stop.toFixed(2),t1:+c.t1.toFixed(2),t2:+c.t2.toFixed(2),risk:+c.risk.toFixed(2),room:+c.room.toFixed(2),rr:+c.rr.toFixed(2),pace:+c.pace.toFixed(1),ch:+c.ch.toFixed(2),src:c.src,rank:i+1,grade:gr?gr.g:'',cap:gr?gr.cap:''}); });
      if(added){ S.list=S.list.slice(0,60); sv(SK(),S); showNew(S); try{ BC&&BC.postMessage('sig'); }catch(e){} }
    }catch(e){} }
  const BC=window.BroadcastChannel?new BroadcastChannel('jc-sig'):null; if(BC) BC.onmessage=()=>showNew(ld(SK(),{list:[]}));
  addEventListener('storage',e=>{ if(e.key===SK()) showNew(ld(SK(),{list:[]})); });

  /* ---------- the popups ---------- */
  const css=document.createElement('style'); css.textContent=`
  .lp{font-weight:900;transition:color .3s}.lp.lup{color:#0b9e5f;animation:lpU 1s}.lp.ldn{color:#d0143c;animation:lpD 1s}@keyframes lpU{0%{background:#35f0a8}}@keyframes lpD{0%{background:#ff6b9d}}
  .lpg{color:#0b9e5f;font-weight:800}.lpr{color:#d0143c;font-weight:800}.lpw{color:#9fb0c6}
  .jcs .lpbox{margin-top:5px;padding:4px 8px;border-radius:8px;background:rgba(255,255,255,.7);font:800 13px ui-monospace,Consolas,monospace;color:#1b2333}.jcs .lpbox .lp{font-size:15px}
  .jt .lpg{color:#35f0a8}.jt .lpr{color:#ff6b9d}.jt .lp.lup{color:#35f0a8}.jt .lp.ldn{color:#ff6b9d}
  #jcTiles{position:fixed;right:12px;bottom:60px;z-index:2147480990;width:208px;max-height:calc(100vh - 230px);overflow-y:auto;scrollbar-width:thin;display:flex;flex-direction:column;gap:5px;font-family:Inter,"Segoe UI",Arial,sans-serif}
  #jcTiles:empty{display:none}#jcTiles *{box-sizing:border-box}#jcTiles .jcth button,.jt .jx{all:unset;cursor:pointer;color:#9fb0c6;font-size:12px;line-height:1}#jcTiles .jcth{height:auto;white-space:nowrap;display:flex;align-items:center;gap:6px;background:#1a1408;border:1px solid #e0cd96;color:#e0cd96;border-radius:9px;padding:3px 8px;font:900 11px Inter,Arial;cursor:move;touch-action:none;user-select:none}
  #jcTiles .jcth span{color:#9fb0c6;font-weight:700}#jcTiles .jcth button{margin-left:auto}
  .jt{position:relative;border-radius:9px;padding:4px 8px 4px 9px;border:1.5px solid;color:#eef3fb;cursor:pointer;font:700 11px ui-monospace,Consolas,monospace;box-shadow:0 6px 16px rgba(0,0,0,.45);line-height:1.35}
  .jt.b{background:linear-gradient(135deg,#0c3a2c,#0f1d30);border-color:#35f0a8}.jt.s{background:linear-gradient(135deg,#45122a,#0f1d30);border-color:#ff6b9d}
  .jt b{font:900 12.5px Inter,Arial}.jt em{font:900 9.5px Inter,Arial;font-style:normal;margin-left:5px;padding:0 5px;border-radius:4px;color:#0b1220}.jt.b em{background:#35f0a8}.jt.s em{background:#ff6b9d}
  .jt i{font-style:normal;color:#9fb0c6;margin-left:6px;font-size:10px}.jt .jx{position:absolute;top:3px;right:5px}.jt>div{white-space:nowrap}
  .jt u{text-decoration:none;font-weight:900;margin-left:4px}.jt u.p{color:#35f0a8}.jt u.m{color:#ff6b9d}
  .jt.fl{animation:jtF .8s ease-in-out 10}@keyframes jtF{50%{box-shadow:0 0 0 3px #f2c14e,0 0 18px #f2c14e;border-color:#f2c14e}}
  @media(max-width:560px){#jcTiles{width:178px;right:6px;bottom:52px}#jcSig{right:8px}}
  #jcSig{position:fixed;right:230px;bottom:70px;z-index:2147481000;display:flex;flex-direction:column-reverse;gap:8px;width:min(360px,calc(100vw - 28px));pointer-events:none;font-family:Inter,"Segoe UI",Arial,sans-serif}
  .jcs{pointer-events:auto;border-radius:14px;padding:10px 12px 9px;color:#eef3fb;box-shadow:0 14px 34px rgba(0,0,0,.55);border:1px solid;animation:jcsIn .6s cubic-bezier(.2,.9,.2,1);position:relative}
  .jcs.b{background:linear-gradient(145deg,#0c3a2c,#0f1d30 70%);border-color:#35f0a8}.jcs.s{background:linear-gradient(145deg,#45122a,#0f1d30 70%);border-color:#ff6b9d}
  @keyframes jcsIn{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
  .jcs .h{display:flex;align-items:center;gap:7px;padding-right:18px;font-size:11px;font-weight:800;letter-spacing:.06em;color:#e0cd96}.jcs .h i{font-style:normal;margin-left:auto;color:#9fb0c6;font-weight:700;letter-spacing:0}
  .jcs .n{display:flex;align-items:baseline;gap:8px;margin:4px 0 2px}.jcs .n b{font-size:19px;font-weight:900}.jcs .n em{font-style:normal;font-size:12px;font-weight:900;padding:2px 9px;border-radius:6px;color:#0b1220}.jcs.b .n em{background:#35f0a8}.jcs.s .n em{background:#ff6b9d}.jcs .n span{font-size:11.5px;color:#9fb0c6}
  .jcs .w{font-size:11px;color:#c9d4e3;margin-bottom:6px}
  .jcs table{width:100%;border-collapse:collapse;font:800 12.5px ui-monospace,Consolas,monospace}.jcs th{font:800 9.5px Inter,Arial;letter-spacing:.06em;color:#9fb0c6;text-align:left;padding:1px 3px}.jcs td{padding:2px 3px}
  .jcs .en{color:#2fd0ff}.jcs .sl{color:#ff5c7a}.jcs .tg{color:#35f0a8}.jcs .m{font-size:10.5px;color:#9fb0c6;margin-top:5px}
  .jcs .a{display:flex;gap:6px;margin-top:7px}.jcs .a button,.jcs .a a{flex:1;text-align:center;border:1px solid #3a5476;background:#13213a;color:#fff;border-radius:8px;padding:4px 0;font:800 11.5px Inter,Arial;cursor:pointer;text-decoration:none}.jcs .a .c{background:#e0cd96;color:#1a1030;border-color:#e0cd96}
  .jcs .x{position:absolute;top:6px;right:8px;border:0;background:none;color:#9fb0c6;font-size:15px;cursor:pointer}
  .jcs table{table-layout:fixed!important;width:100%!important;min-width:0!important}#jcSigL table{table-layout:auto!important;width:100%!important;min-width:0!important}.jcs th,.jcs td,#jcSigL th,#jcSigL td{width:auto!important;overflow:visible!important;text-overflow:clip!important;height:auto!important;text-align:left!important;background:none}
  .jcs.k{color:#1b2333;border-width:2px;box-shadow:0 14px 34px rgba(0,0,0,.45)}
  .jcs.k .h{color:#1b2333}.jcs.k .h i{color:#4a5568}.jcs.k .n span,.jcs.k .w,.jcs.k .m{color:#3c4659}.jcs.k th{color:#5a6478}.jcs.k .x{color:#4a5568}
  .jcs.k .en{color:#0a5fa8}.jcs.k .sl{color:#c0143c}.jcs.k .tg{color:#0b7a4b}.jcs.k table{background:rgba(255,255,255,.55);border-radius:8px}
  .jcs.k .a button,.jcs.k .a a{background:#fff;color:#1b2333;border-color:rgba(0,0,0,.18)}.jcs.k .a .c{background:#1b2333;color:#fff;border-color:#1b2333}
  .jcs.k .n em{color:#fff}.jcs.k.b .n em{background:#0b7a4b}.jcs.k.s .n em{background:#c0143c}
  .jcs .tagk{font-size:10.5px;font-weight:900;letter-spacing:.05em;padding:2px 8px;border-radius:6px;background:rgba(0,0,0,.08)}
  .jcs.LEADER{background:linear-gradient(145deg,#dcfce7,#bbf7d0);border-color:#16a34a}
  .jcs.LAGGARD{background:linear-gradient(145deg,#ffe4e6,#fecdd3);border-color:#e11d48}
  .jcs.HEAVY{background:linear-gradient(145deg,#e0f2fe,#bae6fd);border-color:#0284c7}
  .jcs.BOUNCE{background:linear-gradient(145deg,#ede9fe,#ddd6fe);border-color:#7c3aed}
  .jcs.MIX{background:linear-gradient(145deg,#fef9c3,#fde68a);border-color:#ca8a04}
  #jcSigB{position:fixed;left:50%;transform:translateX(-50%);bottom:12px;z-index:2147481000;border:1px solid #e0cd96;background:#1a1408;color:#e0cd96;border-radius:999px;padding:6px 12px;font:800 12px Inter,Arial;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.5);display:none}
  #jcSigB.on{display:block}#jcSigB.nw{animation:jcsB 1s ease-in-out 6}@keyframes jcsB{50%{background:#e0cd96;color:#1a1030}}
  #jcSigL{position:fixed;left:50%;transform:translateX(-50%);bottom:52px;z-index:2147481001;width:min(820px,calc(100vw - 24px));max-height:70vh;overflow:auto;background:#0f1a2b;border:1px solid #e0cd96;border-radius:12px;box-shadow:0 18px 40px rgba(0,0,0,.6);padding:8px 10px;display:none;font:12px Inter,"Segoe UI",Arial,sans-serif;color:#eef3fb}
  #jcSigL.on{display:block}#jcSigL table{width:100%;border-collapse:collapse}#jcSigL th{font:800 10px Inter,Arial;color:#9fb0c6;text-align:left;padding:3px;border-bottom:1px solid #2d4260;position:sticky;top:-8px;background:#0f1a2b}#jcSigL td{padding:3px;border-bottom:1px solid #1d2c44;font:700 12px ui-monospace,Consolas,monospace;white-space:nowrap}
  #jcSigL .B{color:#35f0a8}#jcSigL .S{color:#ff6b9d}#jcSigL .hd{display:flex;justify-content:space-between;align-items:center;color:#e0cd96;font-weight:900;margin-bottom:6px}#jcSigL .hd button{border:0;background:none;color:#9fb0c6;font-size:15px;cursor:pointer}
  @media(prefers-reduced-motion:reduce){.jcs{animation:none}}`;
  document.head.appendChild(css);
  const box=document.createElement('div'); box.id='jcSig'; const bell=document.createElement('button'); bell.id='jcSigB'; bell.type='button'; bell.title="Today's day-trade signals"; const L=document.createElement('div'); L.id='jcSigL';
  const mount=()=>{ document.body.appendChild(box); document.body.appendChild(bell); document.body.appendChild(L); }; if(document.body) mount(); else addEventListener('DOMContentLoaded',mount);
  const shown=new Set(ld('jc_sig_shown_'+day(),[]));
  const tm=t=>new Date(t+19800000).toISOString().slice(11,16);
  const chartHref=s=>IS_WL?'#':/buzzer\.html/.test(location.pathname)?'#':'buzzer.html?open='+encodeURIComponent(s);
  const KC={'Sector leader':['LEADER','🟢 SECTOR LEADER'],'Sector laggard':['LAGGARD','🔴 SECTOR LAGGARD'],'Index heavyweight':['HEAVY','🏋 INDEX HEAVYWEIGHT'],'Quality bounce':['BOUNCE','💜 QUALITY BOUNCE']};
  function card(x){ setTimeout(lpPoll,300); const el=document.createElement('div'), ks=(x.src||[]).map(k=>KC[k]).filter(Boolean), cls=ks.length>1?'MIX':ks.length?ks[0][0]:'MIX'; el.className='jcs k '+cls+' '+(x.side==='BUY'?'b':'s'); el.dataset.k=x.k; el.dataset.s=x.s;
    el.innerHTML=`<button class="x" title="Dismiss">✕</button><div class="h"><span class="tagk">${ks.length?ks.map(k=>k[1]).join(" + "):"⚡ DAY-TRADE CALL"}</span>${x.grade&&x.grade!=="N"?`<span style="background:${x.grade==="A"?"#0b9e5f":x.grade==="B"?"#2b6fd6":"#c57b00"};color:#fff;border-radius:6px;padding:0 6px;margin-left:5px;font:900 10.5px Inter,Arial" title="Genuine call, grade ${x.grade} (${x.cap} cap). C = half size.">GENUINE ${x.grade} · ${x.cap}</span>`:""}<span class="bzn"></span><i>${tm(x.t)} IST</i></div>
     <div class="n"><b>${esc(x.s)}</b><em>${x.side}</em><span>${x.ch>=0?'+':''}${x.ch}% today · vol ${x.pace}x</span></div><div class="w">${x.src.map(esc).join(' · ')}</div>
     <table><tr><th>ENTRY</th><th>EXIT / SL</th><th>T1</th><th>T2</th></tr><tr><td class="en">${fx(x.en)}</td><td class="sl">${fx(x.sl)}</td><td class="tg">${fx(x.t1)}</td><td class="tg">${fx(x.t2)}</td></tr></table>
     <div class="lpbox">LIVE <span class="lpx">${lpHtml(x)}</span></div>
     <div class="m">Risk ${x.risk}% · reward ${x.room}% · R:R ${x.rr} : 1 · 🔒 levels frozen · T1 hit → SL trails to entry, T2 → SL to T1 + T3…T5 added · exit by 15:15 · rule-based, not advice</div><div class="m lvx"></div>
     <div class="a"><a class="c" href="${chartHref(x.s)}" data-ch="${esc(x.s)}">📈 Live chart</a><button type="button" class="ok">Got it</button></div>`;
    const kill=()=>{ el.style.transition='opacity .4s,transform .4s'; el.style.opacity=0; el.style.transform='translateX(30px)'; setTimeout(()=>el.remove(),420); };
    const slN=()=>{ const z=el.querySelector('.bzn'); if(!z||typeof window.bzSlNo!=='function') return; const L=window.bzSlNo(x.s); z.innerHTML=L.length?'<span class="sln" title="Sl No of this call in the Buzzer table - tap to find the row" style="margin:0 6px">#'+L.join(' #')+'</span>':''; };   /* Buzzer: the call\'s Sl No in its table */
    slN(); setTimeout(slN,3000); setTimeout(slN,12000);
    el.querySelector('.x').onclick=kill; el.querySelector('.ok').onclick=kill;
    el.style.cursor='pointer'; el.addEventListener('click',e=>{ if(e.target.closest('button,a')) return; const a=el.querySelector('[data-ch]'); a&&a.click(); });
    el.querySelector('[data-ch]').onclick=e=>{ if(IS_WL&&typeof window.chOpen==='function'){ e.preventDefault(); chOpen(x.s+'.NS',x.s); kill(); } else if(typeof window.bzChart==='function'){ e.preventDefault(); window.bzChart(x.s); kill(); } };
    const upd=()=>{ const c=window.CB&&window.CB.find(x.s).find(c=>c.src==='IM'&&c.side===x.side), v=el.querySelector('.lvx'); if(c&&v&&typeof window.ltpOf==='function'){ v.innerHTML=window.CB.stHtml(window.CB.track(c,window.ltpOf(x.s)),window.ltpOf(x.s)); } };
    upd(); const iv=(window.__rawSI||setInterval)(()=>{ if(!el.isConnected) clearInterval(iv); else upd(); },10000);
    let hover=false; el.onmouseenter=()=>hover=true; el.onmouseleave=()=>hover=false; setTimeout(function t(){ if(hover) setTimeout(t,5000); else kill(); },90000);
    return el; }
  const onScr=()=>{ try{ if(window.JCFRAME) return window.parent.JCVIS(window); if(window.JCVIS) return window.JCVIS(window); }catch(e){} return true; };   /* one-header app: only the page on screen beeps */
  function beep(){ if(!onScr()) return; try{ const c=new (window.AudioContext||window.webkitAudioContext)(), o=c.createOscillator(), g=c.createGain(); o.type='triangle'; o.frequency.value=988; g.gain.value=.07; o.connect(g); g.connect(c.destination); o.start(); o.frequency.setValueAtTime(1318,c.currentTime+.12); o.stop(c.currentTime+.28); }catch(e){} }
  /* ---------- live prices for the calls on screen (cards + tiles), every 10 s ---------- */
  const LP={}, LPprev={};
  function onScreen(){ const S=new Set(); document.querySelectorAll('#jcSig .jcs[data-s],#jcTiles .jt[data-s]').forEach(e=>S.add(e.dataset.s)); return [...S]; }
  async function lpPoll(){ if(document.hidden||navigator.webdriver) return; const L=onScreen(); if(!L.length) return;
    if(typeof window.ltpOf==='function'){ L.forEach(s=>{ const v=window.ltpOf(s); if(v) LP[s]=v; }); }
    const miss=L.filter(s=>typeof window.ltpOf!=='function'||!window.ltpOf(s));
    if(miss.length){ try{ const j=await (await fetch(BACKEND+'?action=liveq&symbols='+encodeURIComponent(miss.map(s=>s+'.NS').join(',')))).json(); if(j&&j.q) miss.forEach(s=>{ const q=j.q[s+'.NS']; if(q&&q[0]) LP[s]=q[0]; }); }catch(e){} }
    lpPaint(); }
  function lpHtml(x){ const p=LP[x.s]; if(!p) return '<span class="lpw">…</span>'; const d=x.side==='BUY'?1:-1, r=d*(p/x.en-1)*100, o=LPprev[x.s], fl=o&&o!==p?(p>o?' lup':' ldn'):'';
    const st=d*(p-x.sl)<=0?' · SL hit':d*(p-x.t2)>=0?' · T2 hit':d*(p-x.t1)>=0?' · T1 hit':'';
    return `<b class="lp${fl}">${fx(p)}</b> <span class="${r>=0?'lpg':'lpr'}">${(r>=0?'+':'')+r.toFixed(2)}%${st}</span>`; }
  /* 💰 profit-booking alert. Call-book study (Dec 2026, 638 HNT calls): booking at +1R turned -136 pts into -69 (and +25 into +35 on the calls we still send), better in both halves
     of the sample; fast calls (volume pace around 3x) fade soonest, so they book at +0.75R. Fires once per call, with a beep. */
  const BKD={};
  function bookCheck(el,x){ try{ const p=LP[x.s]; if(!p||!el) return; const R=Math.abs(x.en-x.sl); if(!R) return; const d=x.side==='BUY'?1:-1, r=d*(p-x.en)/R, thr=(x.pace>=2.5)?0.75:1;
    if(r<thr||d*(p-x.sl)<=0) return; el.classList.add('bkp'); if(!el.querySelector('.bkt')){ const t=document.createElement('span'); t.className='bkt'; t.textContent='💰 BOOK PROFIT'; t.title='+'+r.toFixed(1)+'R reached - bank it or trail the stop to cost'; t.style.cssText='background:#ffd54a;color:#4a3500;font-weight:800;border-radius:8px;padding:1px 7px;margin-left:6px;font-size:11px;animation:bkp 1s infinite alternate'; (el.querySelector('.h')||el).appendChild(t); }
    if(!BKD[x.k]){ BKD[x.k]=1; beep(); } }catch(e){} }
  if(!document.getElementById('bkpcss')){ const st=document.createElement('style'); st.id='bkpcss'; st.textContent='@keyframes bkp{from{opacity:.55}to{opacity:1}}.jcs.bkp{box-shadow:0 0 0 2px #ffd54a}'; document.head.appendChild(st); }
  function lpPaint(){ const S=ld(SK(),{list:[]}); document.querySelectorAll('#jcSig .jcs[data-k] .lpx,#jcTiles .jt[data-k] .lpx').forEach(el=>{ const k=el.closest('[data-k]').dataset.k, x=S.list.find(y=>y.k===k); if(x){ el.innerHTML=lpHtml(x); bookCheck(el.closest('[data-k]'),x); } });
    Object.keys(LP).forEach(s=>LPprev[s]=LP[s]); }
  (window.__rawSI||setInterval)(lpPoll,10000);

  /* small tiles: whichever page is opened shows today's calls of the last 60 minutes as small flashing tiles (each page keeps its own
     "seen" list, so a call already shown in another tab still flashes here); a tile opens the full card; ✕ hides it on this page */
  /* flashed = this page load only (every page you open flashes them again); hidden with ✕ = remembered for this page in this tab */
  const PSK='jc_sig_hide_'+day()+'|'+location.pathname, HID=(()=>{ try{ return JSON.parse(sessionStorage.getItem(PSK)||'{}'); }catch(e){ return {}; } })(), PS={};
  Object.keys(HID).forEach(k=>PS[k]={x:1}); const psv=()=>{ try{ const h={}; Object.keys(PS).forEach(k=>{ if(PS[k].x) h[k]=1; }); sessionStorage.setItem(PSK,JSON.stringify(h)); }catch(e){} };
  const tray=document.createElement('div'); tray.id='jcTiles'; const tmount=()=>document.body.appendChild(tray); if(document.body) tmount(); else addEventListener('DOMContentLoaded',tmount);
  function tileLive(x){ const C=window.CB&&window.CB.find(x.s).find(c=>c.src==='IM'&&c.side===x.side), L=C&&typeof window.ltpOf==='function'?window.ltpOf(x.s):null; if(!C||!L) return '';
    window.CB.track(C,L); const g=window.CB.prog(C,L); return `<u class="${g.ret>=0?'p':'m'}">${(g.ret>=0?'+':'')+g.ret.toFixed(2)}%${C.hit.length?' T'+C.hit.length+'✓':''}${C.status!=='OPEN'?' '+C.status:''}</u>`; }
  function paintTiles(S){ S=S||ld(SK(),{list:[]}); const now=Date.now(), L=S.list.filter(x=>now-x.t<60*60000&&!(PS[x.k]&&PS[x.k].x)), V=L.slice(0,6);
    tray.innerHTML=V.length?`<div class="jcth">⚡ Calls <span>${L.length}${L.length>V.length?' · +'+(L.length-V.length)+' more':''}</span><button type="button" title="Hide all on this page">✕</button></div>`+V.map(x=>`<div class="jt ${x.side==='BUY'?'b':'s'}${PS[x.k]&&PS[x.k].s?'':' fl'}" data-k="${esc(x.k)}" data-s="${esc(x.s)}" title="Click for the full call">
      <b>${esc(x.s)}</b><em>${x.side}</em><i>${tm(x.t)}</i><button type="button" class="jx" title="Hide">✕</button>
      <div>E ${fx(x.en)} · SL ${fx(x.sl)}</div><div>T1 ${fx(x.t1)} · T2 ${fx(x.t2)} ${tileLive(x)}</div><div>LTP <span class="lpx">${lpHtml(x)}</span></div></div>`).join(''):'';
    V.forEach(x=>{ PS[x.k]=Object.assign(PS[x.k]||{},{s:1}); }); psv(); setTimeout(lpPoll,300); }
  tray.addEventListener('click',e=>{ const S=ld(SK(),{list:[]});
    if(e.target.closest('.jcth button')){ S.list.forEach(x=>PS[x.k]=Object.assign(PS[x.k]||{},{x:1})); psv(); paintTiles(S); return; }
    const t=e.target.closest('.jt'); if(!t) return; const x=S.list.find(y=>y.k===t.dataset.k); if(!x) return;
    if(e.target.closest('.jx')){ PS[x.k]=Object.assign(PS[x.k]||{},{x:1}); psv(); paintTiles(S); return; }
    box.innerHTML=''; box.appendChild(card(x)); });
  (window.__rawSI||setInterval)(()=>{ if(!document.hidden) paintTiles(); },20000);
  function showNew(S){ if(!S||!S.list) return; let n=0;
    S.list.forEach(x=>{ if(!PS[x.k]&&Date.now()-x.t<60*60000) n++; shown.add(x.k); });
    sv('jc_sig_shown_'+day(),[...shown]); paintTiles(S);
    if(n){ beep(); bell.classList.remove('nw'); void bell.offsetWidth; bell.classList.add('nw'); } paintBell(S); }
  function paintBell(S){ S=S||ld(SK(),{list:[]});
    if(window.CB) S.list.forEach(x=>{ try{ window.CB.get('IM',x.s,x.side,{en:x.en,sl:x.sl,t1:x.t1,t2:x.t2}); }catch(e){} });   /* index-mover calls join the frozen call book */ const k=S.list.length; bell.classList.toggle('on',k>0); bell.textContent='⚡ Missed a popup? '+k+' call'+(k===1?'':'s')+' today';
    L.innerHTML=`<div class="hd">⚡ Today's day-trade signals <button type="button" title="Close">✕</button></div><table><tr><th>#</th><th>Time</th><th>Trigger</th><th>Stock</th><th>Side</th><th>Entry</th><th>Exit / SL</th><th>T1</th><th>T2</th><th>R:R</th></tr>${S.list.map((x,j)=>`<tr><td>${S.list.length-j}</td><td>${tm(x.t)}</td><td style="font-family:Inter,Arial">${(x.src||[]).map(k=>(KC[k]||[0,k])[1]).join(' + ')}</td><td><b>${esc(x.s)}</b></td><td class="${x.side[0]}">${x.side}</td><td>${fx(x.en)}</td><td>${fx(x.sl)}</td><td>${fx(x.t1)}</td><td>${fx(x.t2)}</td><td>${x.rr}</td></tr>`).join('')}</table><div style="color:#9fb0c6;margin-top:6px">Calls from the Index movers readings 1–4 (sector money flow → leaders / laggards, heavyweights driving the Nifty, quality bounce) as they appear, 09:25–14:45 IST. All are tracked in the 📒 HNT tracker on the Watchlist page. Rule-based ideas, not personal advice; exit day trades by 15:15.</div>`;
    L.querySelector('button').onclick=()=>L.classList.remove('on'); }
  bell.onclick=()=>{ paintBell(); L.classList.toggle('on'); };
  // every signal window (call cards and the day's list) can be dragged by its title bar
  (function(){ let D=null; const st=document.createElement('style'); st.textContent='.jcs .h,#jcSigL .hd{cursor:move;touch-action:none;user-select:none}'; document.head.appendChild(st);
    document.addEventListener('pointerdown',e=>{ const h=e.target.closest('.jcs .h,#jcSigL .hd,#jcTiles .jcth'); if(!h||e.target.closest('button,a')||e.button>0) return; const el=h.closest('.jcs,#jcSigL,#jcTiles');
      D={el,x:e.clientX,y:e.clientY,ox:+(el.dataset.dx||0),oy:+(el.dataset.dy||0)}; e.preventDefault(); });
    document.addEventListener('pointermove',e=>{ if(!D) return; const dx=D.ox+e.clientX-D.x, dy=D.oy+e.clientY-D.y; D.el.dataset.dx=dx; D.el.dataset.dy=dy; D.el.style.translate=dx+'px '+dy+'px'; });
    document.addEventListener('pointerup',()=>D=null); })();
  // a new day starts clean
  try{ Object.keys(localStorage).forEach(k=>{ if(/^jc_sig_(shown_)?\d{4}-/.test(k)&&k.indexOf(day())<0) localStorage.removeItem(k); }); }catch(e){}
  setTimeout(()=>{ showNew(ld(SK(),{list:[]})); },1500);
  setTimeout(scan,IS_PRI?8000:4000); (window.__rawSI||setInterval)(scan,IS_PRI?30000:60000);
  window.JCSIG={scan,pick,im,cons,test:x=>{ const S=ld(SK(),{list:[],seen:{}}); const k='TEST'+Date.now(); S.list.unshift(Object.assign({k,t:Date.now(),s:'TESTCO',side:'BUY',en:100,sl:98.5,t1:101.5,t2:103.2,risk:1.5,room:3.2,rr:2.13,pace:2.4,ch:2.1,src:['Big Fish','Vol up breakout'],rank:1},x||{})); sv(SK(),S); showNew(S); }};
})();
