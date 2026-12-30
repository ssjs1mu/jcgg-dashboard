/* Joshi's Corner - reader of the minute feed on branch `moves` (30 Dec 2026, Joshi: "client call and client links are not refreshing prices").
   GitHub's raw server keeps a file for 5 minutes and ignores ?x=, so fall.json read by its own name could be 5 minutes old. The sweep (pipeline/fallwatch.py) starts on
   the minute and also saves its files under a name of that minute; a name never asked for before is never an old copy. No Apps Script quota, no GitHub API calls.
   JCFEED.get('f') all alerts · 'c' alerts for client links · 'p' price of every watched stock {q:{SYM:[price, prev close, open, high, low, volume, time]}} · returns the
   newest one of today, or null. A name is asked for from 35 s past its minute: a "not found" would be kept for 5 minutes too. */
(function(g){ if(g.JCFEED) return;
  const RAW='https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/moves/', L={}, NO={}, BZ={}, FB={}; const ist=()=>new Date(Date.now()+19800000), day=()=>ist().toISOString().slice(0,10), two=n=>String(n).padStart(2,'0');
  async function read(u){ const c=new AbortController(), t=setTimeout(()=>c.abort(),12000); try{ const r=await fetch(u,{signal:c.signal}); return r.ok?await r.json():r.status; } catch(e){ return 0; } finally{ clearTimeout(t); } }
  const good=j=>j&&typeof j==='object'&&j.date===day();
  async function look(k){ const n=ist(), m=n.getUTCHours()*60+n.getUTCMinutes(), wd=n.getUTCDay();
    if(wd>0&&wd<6&&m>=556&&m<=934) for(let i=n.getUTCSeconds()>=35?0:1;i<4;i++){ const x=m-i, f=k+two(Math.floor(x/60))+two(x%60); if(L[k]&&L[k].f===f&&good(L[k].j)) return L[k].j; if(NO[f]>Date.now()) continue; const j=await read(RAW+f+'.json'); if(good(j)){ L[k]={f,j}; return j; } NO[f]=Date.now()+(j===404?300000:15000); }
    if(Date.now()-(FB[k]||0)>60000){ FB[k]=Date.now(); const j=await read(RAW+(k==='p'?'px':'fall')+'.json?x='+Math.floor(Date.now()/60000)); if(good(j)&&!(L[k]&&good(L[k].j)&&L[k].j.ts>=j.ts)) L[k]={f:'',j}; }
    return L[k]&&good(L[k].j)?L[k].j:null; }
  g.JCFEED={get:k=>BZ[k]||(BZ[k]=look(k).finally(()=>{ BZ[k]=null; }))};
})(window);
