/* Joshi's Corner - TRADING CALL STANDARD (JCC) · one format for every call in the app
   (Watchlist, Portfolio live calls, Pivot Calculator, Tomorrow's Calls mirror it in pipeline/call_std.py).

   Built from the price-structure study (APOLLO, Nov-2026):
   * Open = High is NOT bearish by itself: after a rally / at a fresh high it marks the top (O=H TOP), after a pullback into support
     it marks the base and the next sessions turn up (O=H BASE). Same, mirrored, for Open = Low.
   * Higher highs + higher lows (HH-HL) in a row = a fresh up-leg; lower highs + lower lows (LH-LL) = a pullback / down-leg.
   * Big moves come on volume >= 2x the 20-day average; a rise on < 0.8x volume is weak (needs volume to break resistance).
   * EMA 9 > 21 > 50 stacked = trend up; RSI 45-65 = room to run, > 75 = hot.
   Every call has TWO plans with fixed rules:
     A  BREAKOUT  entry just above R1 (3-bar high) · SL below the last bar's low / EMA 9 · trigger = close above R1 on >= 1.3x volume
     B  DIP       entry at S1 (3-bar low) +0.5%   · SL below S2 (10-bar swing low)   · trigger = holds S1 with a green / O=L candle
     NOW       enter at the live price · SL just beyond S1 (BUY) / R1 (SELL) · this is what the call books track
     CANCEL       a close below S1 (BUY) / above R1 (SELL)
     Targets      T1 = 1R, T2 = 2R, T3 = 3R, each snapped to a real level (swing high / R1 / 20- or 60-bar high) within 0.35R
   Rank (sort, highest first) = conviction + money-flow speed (volume x day range) + how close the price is to the trigger.
   Thresholds can be changed from the master sheet (jc-params.js keys STD_*). */
(function(g){
  if(g.JCC) return;
  const q=(k,d)=>{ const P=(g.JCP&&g.JCP.P)||{}; return P[k]!=null?+P[k]:d; };
  const avg=a=>{ a=a.filter(x=>x!=null&&isFinite(x)); return a.length?a.reduce((x,y)=>x+y,0)/a.length:null; };
  function ema(a,n){ const k=2/(n+1), o=[]; let e=null; a.forEach(x=>{ e=e==null?x:x*k+e*(1-k); o.push(e); }); return o; }
  function rsi(c,n){ if(c.length<=n) return null; let G=0,L=0; for(let i=1;i<=n;i++){ const d=c[i]-c[i-1]; if(d>=0) G+=d; else L-=d; } G/=n; L/=n;
    for(let i=n+1;i<c.length;i++){ const d=c[i]-c[i-1]; G=(G*(n-1)+(d>0?d:0))/n; L=(L*(n-1)+(d<0?-d:0))/n; } return L===0?100:100-100/(1+G/L); }
  function atr(B,n){ let a=null; for(let i=1;i<B.length;i++){ const t=Math.max(B[i].h-B[i].l,Math.abs(B[i].h-B[i-1].c),Math.abs(B[i].l-B[i-1].c)); a=a==null?t:(a*(n-1)+t)/n; } return a; }
  /* bars: [{o,h,l,c,v}] or {o:[],h:[],l:[],c:[],v:[]} */
  function norm(D){ if(!D) return []; if(Array.isArray(D)) return D.filter(b=>b&&b.c!=null&&isFinite(b.c)).map(b=>({o:b.o!=null?+b.o:+b.c,h:b.h!=null?+b.h:+b.c,l:b.l!=null?+b.l:+b.c,c:+b.c,v:+b.v||0}));
    const o=[]; for(let i=0;i<(D.c||[]).length;i++) if(D.c[i]!=null) o.push({o:D.o?D.o[i]:D.c[i],h:D.h?D.h[i]:D.c[i],l:D.l?D.l[i]:D.c[i],c:D.c[i],v:D.v?(D.v[i]||0):0}); return o; }
  const tick=x=>x==null?null:Math.round(x*20)/20;

  /* ---------- the study: structure, O=H / O=L context, volume, trend, levels ---------- */
  function study(D,ltp){ const B=norm(D); if(B.length<25) return null; if(ltp>0){ const z=B[B.length-1]=Object.assign({},B[B.length-1]); z.c=ltp; z.h=Math.max(z.h,ltp); z.l=Math.min(z.l,ltp); }
    const n=B.length, L=n-1, b=B[L], c=B.map(x=>x.c), e9=ema(c,9), e21=ema(c,21), e50=ema(c,50), R=rsi(c,14), A=atr(B,14);
    const inside=b.h<=B[L-1].h&&b.l>=B[L-1].l, E=inside?L-1:L;   /* an inside bar pauses the count, it does not break it */
    let hh=0; for(let i=E;i>0&&B[i].h>B[i-1].h&&B[i].l>B[i-1].l;i--) hh++;
    let ll=0; for(let i=E;i>0&&B[i].h<B[i-1].h&&B[i].l<B[i-1].l;i--) ll++;
    /* today's bar may still be forming: also keep the run that ended on the previous bar */
    let hhP=0, llP=0; if(!hh) for(let i=L-1;i>0&&B[i].h>B[i-1].h&&B[i].l>B[i-1].l;i--) hhP++; if(!ll) for(let i=L-1;i>0&&B[i].h<B[i-1].h&&B[i].l<B[i-1].l;i--) llP++;
    const V=B.map(x=>x.v), hasV=V.slice(-21).filter(v=>v>0).length>=15, v20=hasV?avg(V.slice(-21,-1)):null, vr=x=>v20?V[x]/v20:null;
    const vrMax=hasV?Math.max(vr(L)||0,vr(L-1)||0):null;
    /* O=H / O=L in the last 3 bars, read in context */
    const eq=(a,x)=>Math.abs(a-x)<=Math.max(0.05,a*0.0005); let oh=null, ol=null;
    for(let i=L;i>=L-4&&i>6;i--){ const x=B[i], hi5=Math.max(...B.slice(i-5,i).map(y=>y.h)), lo5=Math.min(...B.slice(i-5,i).map(y=>y.l)), dn2=B[i-1].c<B[i-2].c&&B[i-2].c<B[i-3].c, up2=B[i-1].c>B[i-2].c&&B[i-2].c>B[i-3].c;
      const conf=dir=>B.slice(i+1).some(y=>dir>0?y.c>x.h:y.c<x.l);   /* a later close beyond that bar = the turn is confirmed */
      if(!oh&&eq(x.o,x.h)) oh={ago:L-i,ctx:(x.h>=hi5*0.99||up2)?'top':(dn2||x.l<=lo5*1.01)?'base':'mid',conf:conf(1)};
      if(!ol&&eq(x.o,x.l)) ol={ago:L-i,ctx:(x.l<=lo5*1.01||dn2)?'base':(up2||x.h>=hi5*0.99)?'top':'mid',conf:conf(-1)}; }
    /* volume: breakout bar in the last 10 (>= 2x with a 3% move), weak rise / fall (last 2+ bars one way on < 0.8x) */
    let bo=0; for(let i=L;i>L-10&&i>0;i--){ const r=vr(i), ch=(B[i].c/B[i-1].c-1)*100; if(r!=null&&r>=q('STD_VOL_BO',2)&&Math.abs(ch)>=3){ bo=ch>0?1:-1; break; } }
    let up=0, dn=0; for(let i=E;i>0&&B[i].c>B[i-1].c;i--) up++; for(let i=E;i>0&&B[i].c<B[i-1].c;i--) dn++;
    const weak=hasV&&(up>=2||dn>=2)&&B.slice(E-Math.max(up,dn)+1,E+1).every((x,j)=>(vr(E-Math.max(up,dn)+1+j)||0)<q('STD_VOL_WEAK',0.8));
    const stack=e9[L]>e21[L]&&e21[L]>e50[L]?1:e9[L]<e21[L]&&e21[L]<e50[L]?-1:0;
    const R1=Math.max(...B.slice(-3).map(x=>x.h)), S1=Math.min(...B.slice(-3).map(x=>x.l)), R2=Math.max(...B.slice(-10).map(x=>x.h)), S2=Math.min(...B.slice(-10).map(x=>x.l));
    const H20=Math.max(...B.slice(-20).map(x=>x.h)), L20=Math.min(...B.slice(-20).map(x=>x.l)), W=B.slice(-60), H60=Math.max(...W.map(x=>x.h)), L60=Math.min(...W.map(x=>x.l));
    const pivH=[], pivL=[]; for(let i=2;i<W.length-2;i++){ const x=W[i]; if(x.h>=Math.max(W[i-1].h,W[i-2].h,W[i+1].h,W[i+2].h)) pivH.push(x.h); if(x.l<=Math.min(W[i-1].l,W[i-2].l,W[i+1].l,W[i+2].l)) pivL.push(x.l); }
    const atrPct=A&&b.c?A/b.c*100:null, flow=vrMax!=null&&atrPct!=null?vrMax*atrPct:null;
    return {B,hhP,llP,ltp:b.c,o:b.o,h:b.h,l:b.l,prevH:B[L-1].h,prevL:B[L-1].l,e9:e9[L],e21:e21[L],e50:e50[L],rsi:R,atr:A,atrPct,hh,ll,inside,oh,ol,bo,up,dn,weak,stack,vrMax,v20,flow,
      turnover:v20?v20*b.c:null,R1,S1,R2,S2,H20,L20,H60,L60,pivH,pivL}; }

  /* ---------- structure points (added to any page's conviction score, -100..100 scale), + = bullish ---------- */
  function points(S){ if(!S) return 0; let p=0; const w=q('STD_W_HHHL',8);
    if(S.hh>=2) p+=Math.min(3,S.hh-1)*w; else if(S.hhP>=2) p+=Math.min(3,S.hhP-1)*w/2;
    if(S.ll>=2) p-=Math.min(3,S.ll-1)*w; else if(S.llP>=2) p-=Math.min(3,S.llP-1)*w/2;
    if(S.oh){ if(S.oh.ctx==='top') p-=q('STD_W_OH',10); else if(S.oh.ctx==='base'&&(S.oh.conf||S.hh>=1)) p+=q('STD_W_REV',8); }
    if(S.ol){ if(S.ol.ctx==='base'||S.ol.ctx==='mid') p+=q('STD_W_OL',8); else if(S.ol.ctx==='top'&&(S.ol.conf||S.ll>=1)) p-=q('STD_W_REV',8); }
    p+=S.bo*q('STD_W_VOLBO',10); if(S.weak) p+=S.up>=2?-q('STD_W_WEAK',6):q('STD_W_WEAK',6);
    p+=S.stack*q('STD_W_STACK',8); return p; }

  /* ---------- the two plans, snapped targets, cancel level ---------- */
  function plans(S,side){ if(!S||!(side==='BUY'||side==='SELL')) return null; const d=side==='BUY'?1:-1, lv=d>0?[...S.pivH,S.R1,S.R2,S.H20,S.H60]:[...S.pivL,S.S1,S.S2,S.L20,S.L60];
    const snap=(x,R)=>{ const near=lv.filter(y=>Math.abs(y-x)<=0.35*R&&d*(y-x)>-0.35*R).sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))[0]; return near!=null?near:x; };
    const mk=(k,en,sl,trig)=>{ en=tick(en); sl=tick(sl); let R=Math.abs(en-sl); const minR=(S.atr||en*0.01)*q('STD_SL_MIN_ATR',0.6); if(R<minR){ R=minR; sl=tick(en-d*R); }
      const T=[1,2,3].map(m=>tick(snap(en+d*m*R,R))).map((t,i,a)=>d*(t-en)<=0?tick(en+d*(i+1)*R):t);
      return {k,en,sl,t1:T[0],t2:T[1],t3:T[2],risk:R/en*100,rr:Math.abs(T[1]-en)/R,trig,exec:Math.abs(S.ltp-en)/S.ltp*100}; };
    const A=d>0?mk('BREAKOUT',Math.max(S.R1*1.001,S.ltp),Math.min(S.l,S.e9)*0.998,'close above '+fx(S.R1)+' on ≥ 1.3x volume')
                :mk('BREAKDOWN',Math.min(S.S1*0.999,S.ltp),Math.max(S.h,S.e9)*1.002,'close below '+fx(S.S1)+' on ≥ 1.3x volume');
    const Bp=d>0?mk('DIP',S.S1*1.005,S.S2*0.998,'holds '+fx(S.S1)+' with a green / O=L candle')
                 :mk('RISE',S.R1*0.995,S.R2*1.002,'fails at '+fx(S.R1)+' with a red / O=H candle');
    /* NOW: enter at the live price, stop just beyond the cancel level (S1 / R1), kept between STD_SL_MIN_ATR and WL_SL_MAX_ATR x ATR -
       this is the one the call books track, because it is filled the moment the call appears */
    const At=S.atr||S.ltp*0.02; let nr=Math.abs(S.ltp-(d>0?S.S1*0.998:S.R1*1.002)); nr=Math.min(q('WL_SL_MAX_ATR',3)*At,Math.max(q('STD_SL_MIN_ATR',0.6)*At,nr));
    const N=mk('NOW',S.ltp,S.ltp-d*nr,'enter at the live price');
    const nearA=d>0?S.ltp>=S.R1*(1-q('STD_NEAR_PCT',1.5)/100):S.ltp<=S.S1*(1+q('STD_NEAR_PCT',1.5)/100);
    const P=nearA||A.exec<=Bp.exec?A:Bp;   /* the plan the price is closer to is the one to act on */
    return {side,A,B:Bp,N,P,cancel:d>0?S.S1:S.R1,cancelTxt:(d>0?'close below ':'close above ')+fx(d>0?S.S1:S.R1)}; }

  /* ---------- badges that meet the criteria (only the ones that matter for this side, plus warnings) ---------- */
  function badges(S,side,pl){ if(!S) return []; const d=side==='SELL'?-1:1, o=[]; const add=(k,t,c,tip)=>o.push({k,t,c,tip});
    if(S.hh>=2) add('HH',`HH-HL ×${S.hh}`,d>0?'up':'warn','higher highs and higher lows '+S.hh+' bars in a row - fresh up-leg');
    if(!S.hh&&S.hhP>=2) add('HH',`HH-HL ×${S.hhP} till prev`,d>0?'up':'warn','higher highs and higher lows '+S.hhP+' bars in a row up to the previous bar - today is testing it');
    if(!S.ll&&S.llP>=2) add('LL',`LH-LL ×${S.llP} till prev`,d<0?'dn':'warn','lower highs and lower lows '+S.llP+' bars in a row up to the previous bar');
    if(S.ll>=2) add('LL',`LH-LL ×${S.ll}`,d<0?'dn':'warn','lower highs and lower lows '+S.ll+' bars in a row - pullback / down-leg');
    if(S.oh) add('OH',S.oh.ctx==='top'?'O=H top':S.oh.ctx==='base'?'O=H base':'O=H',S.oh.ctx==='top'?'dn':S.oh.ctx==='base'?'up':'neu',(S.oh.ago?S.oh.ago+' bar(s) ago · ':'today · ')+(S.oh.ctx==='top'?'open = high after a rally: the top is in':S.oh.ctx==='base'?'open = high after a pullback into support: base for a turn up'+(S.oh.conf?' (confirmed)':''):'open = high mid-range'));
    if(S.ol) add('OL',S.ol.ctx==='top'?'O=L top':'O=L',S.ol.ctx==='top'?'warn':'up',(S.ol.ago?S.ol.ago+' bar(s) ago · ':'today · ')+'open = low - buyers from the first tick');
    if(S.bo) add('BO',S.bo>0?'Vol breakout':'Vol breakdown',S.bo>0?'up':'dn','a bar in the last 10 moved 3%+ on 2x+ the 20-day volume');
    if(S.weak) add('WK',S.up>=2?'Low-vol rise':'Low-vol fall','warn','the last '+Math.max(S.up,S.dn)+' bars moved on < 0.8x volume - needs volume to continue');
    else if(S.vrMax!=null&&S.vrMax>=q('STD_VOL_HI',1.3)) add('VOL','Vol '+S.vrMax.toFixed(1)+'x','flow','volume '+S.vrMax.toFixed(1)+'x the 20-day average');
    if(S.stack) add('EMA',S.stack>0?'9>21>50':'9<21<50',S.stack===d?(d>0?'up':'dn'):'warn','EMA 9 / 21 / 50 stacked '+(S.stack>0?'up':'down'));
    if(S.rsi!=null){ if(S.rsi>q('WL_RSI_HOT',75)) add('RSI','RSI '+S.rsi.toFixed(0)+' hot','warn','overbought - book part profit / tighten SL'); else if(S.rsi<q('WL_RSI_COLD',25)) add('RSI','RSI '+S.rsi.toFixed(0)+' cold','warn','oversold');
      else if(d>0?S.rsi>=45&&S.rsi<=65:S.rsi>=35&&S.rsi<=55) add('RSI','RSI '+S.rsi.toFixed(0)+' room','neu','RSI in the band with room to run'); }
    if(S.inside) add('IN','Inside bar','neu','today stays inside yesterday\'s range - coiling, wait for the break');
    if(d>0&&S.ltp>=S.H60*0.97) add('HI','Near 60D high','up','within 3% of the 60-day high'); if(d<0&&S.ltp<=S.L60*1.03) add('LO','Near 60D low','dn','within 3% of the 60-day low');
    if(pl&&pl.P&&pl.P.exec<=q('STD_EXEC_PCT',1)) add('EX','≤1% to entry','fast','price is within '+pl.P.exec.toFixed(1)+'% of the '+pl.P.k.toLowerCase()+' entry - can execute now');
    if(S.flow!=null&&S.flow>=q('STD_FLOW_FAST',4)) add('FL','Fast money','fast','money-flow speed '+S.flow.toFixed(1)+' (volume x day range %)');
    return o; }

  /* ---------- rank: conviction + money-flow speed + closeness to entry; AVOID sinks ---------- */
  function rank(conv,S,pl,call){ if(call&&call!=='BUY'&&call!=='SELL') return (conv||0)*0.2-100;
    const f=S&&S.flow!=null?Math.min(S.flow,8)/8*30:0, x=pl&&pl.P?Math.max(0,1-pl.P.exec/3)*20:0; return Math.round(((conv||0)*0.5+f+x)*10)/10; }

  /* one call in the standard shape */
  function make(D,opt){ opt=opt||{}; const S=study(D,opt.ltp); if(!S) return null; const side=opt.side||null, pl=side?plans(S,side):null;
    return {S,side,pl,badges:badges(S,side||'BUY',pl),pts:points(S),rank:rank(opt.conv,S,pl,side||'AVOID')}; }

  const fx=v=>v==null||!isFinite(v)?'–':Number(v).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function css(){ if(document.getElementById('jccCss')) return; const s=document.createElement('style'); s.id='jccCss';
    s.textContent='.jb{display:inline-block;margin:1px 2px 1px 0;padding:1px 6px;border-radius:999px;font:800 10px/1.5 Inter,"Segoe UI",sans-serif;color:#fff;white-space:nowrap;cursor:help}'+
      '.jb.up{background:#0F9A72}.jb.dn{background:#C0345F}.jb.warn{background:#D98A00}.jb.flow{background:#2F6FD0}.jb.fast{background:linear-gradient(90deg,#7b2ff7,#f107a3)}.jb.neu{background:#6b7a90}'+
      'table.jcc{border-collapse:collapse;width:100%;font:600 12px Inter,"Segoe UI",sans-serif}table.jcc th{background:#3f3c00;color:#fff;font:800 10.5px Inter;text-transform:uppercase;letter-spacing:.03em;padding:5px 6px;text-align:right;white-space:nowrap}'+
      'table.jcc th.l,table.jcc td.l{text-align:left}table.jcc td{padding:4px 6px;text-align:right;border-bottom:1px solid rgba(128,128,128,.25);white-space:nowrap}table.jcc td.bd{white-space:normal;text-align:left;min-width:160px}'+
      'table.jcc .B{color:#0F9A72;font-weight:900}table.jcc .S{color:#C0345F;font-weight:900}table.jcc .pk{font:900 10px Inter;padding:1px 5px;border-radius:5px;background:rgba(128,128,128,.18)}table.jcc .sm{font-size:10.5px;opacity:.8}';
    document.head.appendChild(s); }
  function badgeHtml(L){ css(); return (L||[]).map(b=>`<span class="jb ${b.c}" title="${esc(b.tip)}">${esc(b.t)}</span>`).join(''); }
  /* the standard table: rows [{sym, sub, call, conv, ltp, chg, j:make(...)}] sorted by rank */
  function table(rows,opt){ css(); opt=opt||{}; const R=rows.filter(r=>r&&r.j).sort((a,b)=>b.j.rank-a.j.rank);
    if(!R.length) return '<div class="mu" style="padding:6px">No call.</div>';
    return `<div style="overflow:auto"><table class="jcc"><thead><tr><th class="l">#</th><th class="l">${opt.first||'Stock'}</th><th>LTP</th><th class="l">Call</th><th class="l">Badges</th><th class="l">Plan</th><th>Entry</th><th>SL</th><th>T1</th><th>T2</th><th>T3</th><th>R:R</th><th class="l">Trigger · Cancel</th><th>Flow</th><th>Rank</th></tr></thead><tbody>`+
      R.map((r,i)=>{ const j=r.j, P=j.pl&&j.pl.P, sd=r.call==='BUY'?'B':r.call==='SELL'?'S':'';
        return `<tr><td class="l">${i+1}</td><td class="l"><b>${esc(r.sym)}</b>${r.sub?'<div class="sm">'+esc(r.sub)+'</div>':''}</td><td>${fx(r.ltp!=null?r.ltp:j.S.ltp)}${r.chg!=null?'<div class="sm '+(r.chg>=0?'B':'S')+'">'+(r.chg>=0?'+':'')+r.chg.toFixed(2)+'%</div>':''}</td>
          <td class="l"><span class="${sd}">${esc(r.call||'–')}</span>${r.conv!=null?' <span class="sm">'+r.conv+'</span>':''}</td><td class="bd">${badgeHtml(j.badges)}</td>
          <td class="l">${P?`<span class="pk">${P.k}</span>`+(j.pl.A!==P?'<div class="sm">or A '+fx(j.pl.A.en)+'</div>':'<div class="sm">or B '+fx(j.pl.B.en)+'</div>'):'–'}</td>
          <td>${P?fx(P.en):'–'}</td><td class="S">${P?fx(P.sl):'–'}</td><td class="B">${P?fx(P.t1):'–'}</td><td class="B">${P?fx(P.t2):'–'}</td><td class="B">${P?fx(P.t3):'–'}</td><td>${P?P.rr.toFixed(1):'–'}</td>
          <td class="l sm">${P?esc(P.trig)+'<br>✖ '+esc(j.pl.cancelTxt):'–'}</td><td>${j.S.flow!=null?j.S.flow.toFixed(1):'–'}</td><td><b>${j.rank}</b></td></tr>`; }).join('')+`</tbody></table></div>`; }
  g.JCC={study,points,plans,badges,rank,make,table,badgeHtml,css,tick};
})(window);
