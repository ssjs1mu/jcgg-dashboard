/* Joshi's Corner - GENUINE CALL structure (shared by Buzzer, popups and the tracker; mirrored in pipeline/hn_tracker.py).
   Built from the call book, 12 Nov - 8 Dec 2026 (1,052 closed calls): the noise is chasing (volume pace >= 3x), tight stops (< 1% away) and late entries (after 11:00).
   Genuine = IM call with a stop >= 1% away, or HNT call at pace 1.5-3x with a stop 1-2.5% away, entered before 11:00.
   Back-test of that filter: 273 calls (about 16 a day), 30% stopped, +112 pts (+125 with the trail to cost) against -110 for the whole book; positive in both halves.
   Grade follows market cap: A large (stopped 13%), B mid (34%), C small (51% - half size). Trail: +1R stop to cost, +2R stop to +1R. */
(function(){
  const CAPS={}; let KEY=null;
  function load(K){ if(!K||!K.indices||KEY===K) return; KEY=K; const mk=n=>new Set(((K.indices[n]||{}).rows||[]).map(r=>r[0])); CAPS.L=mk('NIFTY 100'); CAPS.M=mk('NIFTY MIDCAP 150'); }
  const cap=s=>!CAPS.L?null:CAPS.L.has(s)?'Large':CAPS.M.has(s)?'Mid':'Small';
  /* kind: 'IM' | 'HNT' | other; mins: entry time in IST minutes; returns {g:'A'|'B'|'C'|'N', cap, why} */
  function grade(kind,pace,risk,mins,sym){ const c=cap(sym); let why='';
    if(kind!=='IM'&&kind!=='HNT') why='not a day-trade call'; else if(mins>=660) why='after 11:00 - little room left'; else if(!(risk>=1)) why='stop under 1% away - noise stops it'; else if(kind==='HNT'&&pace>=3) why='volume pace 3x+ - chasing a spent move';
    else if(kind==='HNT'&&risk>2.5) why='stop too wide'; 
    if(why||!c) return {g:'N',cap:c,why:why||'cap list loading'};
    return {g:c==='Large'?'A':c==='Mid'?'B':'C',cap:c,why:''}; }
  const R=t=>Math.abs(t.entry-t.stop)/t.entry*100;
  const mfe=t=>{ const r=R(t); return r?Math.abs((t.best==null?t.entry:t.best)-t.entry)/t.entry*100/r:0; };
  /* a stopped call that had run +1R first ends at cost with the trail */
  const trailRet=t=>t.status==='STOP'&&mfe(t)>=1?0:t.ret;
  window.JCG={load,cap,grade,mfe,trailRet,R};
})();
