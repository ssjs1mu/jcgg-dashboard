/* Joshi's Corner - client page 🔔 Live Alerts ticker (Joshi, 15 Dec 2026).
   Under the header, a slow scrolling ticker of what is happening now, each with its meaning:
   - the client's holdings hitting the day high / low, 1-month high / low, 52-week high / low; crossing the 50- or 200-day average;
     breaking above the daily R1 / below S1; RSI overbought (70+) / oversold (30-)
   - momentum stocks outside the holdings: ±4% or more on 2x+ the 20-day average volume
   - index trend changes: NIFTY 50, BANK NIFTY, SENSEX moving across their daily pivot / R1 / S1.
   Data: GitHub files only (heat.json prices with day / month / 52-week high-low and RSI; snapshot charts.json index bars) - no Apps Script quota.
   Needs from client.html: SNAP, HR (heat rows by symbol), ist(), esc(), fx(), pivotPop(), OPEN / paint(). */
(function(){
  const RAW='https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/';
  let AL=[], ST={}, IXB=null, IXAT=0, FIRST=true, BOX=null;
  const now=()=>{ const t=new Date(Date.now()+19800000); return t.toISOString().slice(11,16); };
  const mopen=()=>{ const t=new Date(Date.now()+19800000), d=t.getUTCDay(), m=t.getUTCHours()*60+t.getUTCMinutes(); return d>0&&d<6&&m>=555&&m<930; };
  function add(key,sym,txt,mood,mean,hold){ const day=new Date(Date.now()+19800000).toISOString().slice(0,10), k=day+'|'+key; if(ST[k]) return; ST[k]=1;
    AL.unshift({t:now(),sym,txt,mood,mean,hold:!!hold,k}); if(AL.length>60) AL.length=60; }
  async function ixLoad(){ if(Date.now()-IXAT<600000&&IXB) return; IXAT=Date.now(); try{ const j=await fetch(RAW+'snapshot/charts.json?x='+Math.floor(Date.now()/600000),{cache:'no-store'}).then(r=>r.json()); IXB=j.c||null; }catch(e){} }
  function scan(){ if(typeof SNAP==='undefined'||!SNAP||typeof HR==='undefined') return; const H=SNAP.hold||[], held=new Set(H.map(h=>h.s)), lv=SNAP.lv||{}, live=mopen();
    H.forEach(h=>{ const r=HR[h.s]; if(!r) return; const p=r[2], pc=r[3], dh=r[5], dl=r[6], mh=r[10], ml=r[11], wh=r[12], wl=r[13], rsi=r[14], v=lv[h.s]; if(!p) return;
      if(wh&&p>=wh*0.999) add(h.s+'wh',h.s,`${h.s} at 52-week high ${fx(wh)}`,'g','strong uptrend - fresh highs',1);
      else if(mh&&p>=mh*0.999) add(h.s+'mh',h.s,`${h.s} at 1-month high ${fx(mh)}`,'g','breakout - bullish trend',1);
      if(wl&&p<=wl*1.001) add(h.s+'wl',h.s,`${h.s} at 52-week low ${fx(wl)}`,'r','weak - downtrend',1);
      else if(ml&&p<=ml*1.001) add(h.s+'ml',h.s,`${h.s} at 1-month low ${fx(ml)}`,'r','breakdown - bearish trend',1);
      if(live&&dh&&p>=dh*0.9995&&p>pc) add(h.s+'dh',h.s,`${h.s} hits day high ${fx(dh)}`,'g','buyers in control - bullish',1);
      if(live&&dl&&p<=dl*1.0005&&p<pc) add(h.s+'dl',h.s,`${h.s} hits day low ${fx(dl)}`,'r','sellers in control - bearish',1);
      if(v&&v.d50){ if(pc<v.d50&&p>=v.d50) add(h.s+'u50',h.s,`${h.s} crossed above 50-DMA ${fx(v.d50)}`,'g','medium-term trend turning bullish',1); if(pc>v.d50&&p<=v.d50) add(h.s+'d50',h.s,`${h.s} slipped below 50-DMA ${fx(v.d50)}`,'r','medium-term trend turning bearish',1); }
      if(v&&v.d200){ if(pc<v.d200&&p>=v.d200) add(h.s+'u200',h.s,`${h.s} crossed above 200-DMA ${fx(v.d200)}`,'g','long-term trend turning bullish',1); if(pc>v.d200&&p<=v.d200) add(h.s+'d200',h.s,`${h.s} fell below 200-DMA ${fx(v.d200)}`,'r','long-term trend turning bearish',1); }
      if(v&&v.h&&live){ const P=(v.h+v.l+v.c)/3, R1=2*P-v.l, S1=2*P-v.h; if(p>R1) add(h.s+'r1',h.s,`${h.s} broke above R1 ${fx(R1)}`,'g','intraday strength - bullish',1); if(p<S1) add(h.s+'s1',h.s,`${h.s} broke below S1 ${fx(S1)}`,'r','intraday weakness - bearish',1); }
      if(rsi!=null){ if(rsi>=70) add(h.s+'ob',h.s,`${h.s} RSI ${Math.round(rsi)} overbought`,'a','strong momentum - pullback risk',1); if(rsi<=30) add(h.s+'os',h.s,`${h.s} RSI ${Math.round(rsi)} oversold`,'a','weak - bounce possible',1); } });
    /* momentum outside the holdings: ±4% on 2x volume, strongest first, 6 max */
    const M=Object.keys(HR).filter(s=>!held.has(s)).map(s=>{ const r=HR[s]; return {s,ch:r[3]?(r[2]/r[3]-1)*100:0,vx:r[8]?r[7]/r[8]:0}; }).filter(x=>Math.abs(x.ch)>=4&&x.vx>=2).sort((a,b)=>Math.abs(b.ch)-Math.abs(a.ch)).slice(0,6);
    M.forEach(x=>add(x.s+'mo'+(x.ch>0?'u':'d'),x.s,`⚡ ${x.s} ${x.ch>0?'+':''}${x.ch.toFixed(1)}% on ${x.vx.toFixed(1)}× volume`,x.ch>0?'g':'r',x.ch>0?'momentum buying':'heavy selling'));
    /* index trend vs its daily pivot (previous completed day from the snapshot bars) */
    const SN=(window.jcMkt&&jcMkt.sn)?jcMkt.sn():{};
    [['^NSEI','NIFTY 50'],['^NSEBANK','BANK NIFTY'],['^BSESN','SENSEX']].forEach(([y,n])=>{ const q=SN[y], b=IXB&&IXB[y]&&IXB[y].d; if(!q||!b||b.length<2) return;
      const td=new Date(Date.now()+19800000).toISOString().slice(0,10), lastD=new Date((b[b.length-1][0]+19800)*1000).toISOString().slice(0,10), P0=lastD===td?b[b.length-2]:b[b.length-1];
      const P=(P0[2]+P0[3]+P0[4])/3, R1=2*P-P0[3], S1=2*P-P0[2], p=q.p, st=p>R1?2:p>P?1:p<S1?-2:-1, prev=ST['ix'+y];
      if(prev!==st){ ST['ix'+y]=st; const L={2:['above R1 '+fx(R1),'strong bullish trend','g'],1:['above pivot '+fx(P),'bullish bias','g'],'-1':['below pivot '+fx(P),'bearish bias','r'],'-2':['below S1 '+fx(S1),'strong bearish trend','r']}[st];
        add('ix'+y+st+(prev==null?'0':''),n,`${n} ${prev==null?'trading':'turned'} ${L[0]}`,L[2],L[1]); } });
    FIRST=false; draw(); }
  function draw(){ const el=document.getElementById('tkr'); if(!el) return; if(!AL.length){ el.hidden=true; return; } el.hidden=false;
    const chip=a=>`<span class="tk ${a.mood}" data-tks="${esc(a.sym)}" data-h="${a.hold?1:0}" title="${esc(a.txt)} - ${esc(a.mean)} · ${a.t} IST"><b>${a.mood==='g'?'▲':a.mood==='r'?'▼':'◆'}</b> ${esc(a.txt)} <em>${esc(a.mean)}</em><small>${a.t}</small></span>`;
    const L=AL.slice(0,30), dur=Math.max(30,L.length*7);
    el.innerHTML=`<button type="button" class="tkb" id="tkAll" title="All alerts of today">🔔 Live Alerts <i>${AL.length}</i></button><div class="tkv"><div class="tkr" style="animation-duration:${dur}s">${L.map(chip).join('')}${L.map(chip).join('')}</div></div>`;
    el.querySelector('#tkAll').onclick=e=>{ e.stopPropagation(); list(); }; }
  function list(){ const o=document.getElementById('tkL'); if(o){ o.remove(); return; } const d=document.createElement('div'); d.id='tkL'; d.className='tkl';
    d.innerHTML=`<div class="tklh"><b>🔔 Today's Alerts</b><small>newest first · tap a row</small><button type="button" id="tkX">✕</button></div><table><thead><tr><th class="l">Time</th><th class="l">Scrip</th><th class="l">Alert</th><th class="l">Meaning</th></tr></thead><tbody>`
      +AL.map(a=>`<tr data-tks="${esc(a.sym)}" data-h="${a.hold?1:0}"><td class="l">${a.t}</td><td class="l"><b>${esc(a.sym)}</b>${a.hold?' <span class="tag">holding</span>':''}</td><td class="l ${a.mood==='g'?'up':a.mood==='r'?'dn':''}">${esc(a.txt)}</td><td class="l"><span class="mn ${a.mood}">${esc(a.mean)}</span></td></tr>`).join('')+'</tbody></table>';
    document.body.appendChild(d); d.querySelector('#tkX').onclick=()=>d.remove(); }
  document.addEventListener('click',e=>{ const t=e.target.closest('[data-tks]'); if(!t) return; const s=t.dataset.tks; const l=document.getElementById('tkL'); if(l&&t.closest('#tkL')) l.remove();
    if(t.dataset.h==='1'&&typeof paint==='function'){ OPEN=s; paint(); setTimeout(()=>{ const r=document.querySelector('tr.r[data-s="'+CSS.escape(s)+'"]'); if(r) r.scrollIntoView({behavior:'smooth',block:'start'}); },300); }
    else if(/^[A-Z0-9&-]+$/.test(s)&&typeof pivotPop==='function') pivotPop(s); });
  window.jcAlerts={ async run(){ await ixLoad(); scan(); }, reset(){ AL=[]; ST={}; FIRST=true; draw(); } };
  window.addEventListener('jcmkt',()=>{ if(window.jcAlerts) jcAlerts.run(); });
})();
