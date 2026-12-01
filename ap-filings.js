/* AP Compliance › Broker Filings (compliance.html §13)
   - Personal details (AP name, PAN, registration nos, addresses, phone, bank / demat a/c, broker name / address / e-mail, client names)
     are NEVER in this public page or its code. They live in an AES-GCM encrypted vault (PBKDF2-SHA256, password known only to the
     owner, never stored) kept on this device (jc_ap_vault) and in Drive as AP_vault.jcvault. Public view shows "🔒 in vault".
   - The four broker formats are the broker's OWN files (templates/ap/*.docx|xlsx, personal data removed, {{FIELDS}} in their place),
     filled in the browser: AP Audit Report, List of CTCL, Undertaking / Declaration, Order / Trade Confirmations (from the portfolio
     trades of the period, one Excel tab per client per day; names only from the vault). Every value is editable in Preview / Review.
   - Schedule: each document has an interval and a send day; the backend e-mails the OWNER a reminder when one is due.
   - Nothing goes to the broker until the owner unlocks, sees the whole mail and every attachment filled in, and presses Approve & send. */
(function(){
const BE='https://script.google.com/macros/s/AKfycbzMp82oHzLzKpaE0LrnUqEGGot7jqSw9e9VA1QhJNOPV35vOIYcfIChFL5PCDuD2Ahi5Q/exec';
const $=id=>document.getElementById(id), esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ist=()=>new Date(Date.now()+19800000), todayS=()=>ist().toISOString().slice(0,10), dmy=s=>s?s.slice(8,10)+'-'+s.slice(5,7)+'-'+s.slice(0,4):'';
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DOCS=[{k:'audit',n:'AP Audit Report',f:'docx',e:'H',d:7},{k:'ctcl',n:'List of CTCL (NSE / BSE / MCX)',f:'xlsx',e:'H',d:7},{k:'und',n:'Undertaking / Declaration from AP',f:'docx',e:'Y',d:7},{k:'tc',n:'Order / Trade Confirmations',f:'xlsx',e:'M',d:5},{k:'visit',n:'Visitor Register',f:'docx',e:'M',d:7,reg:1},{k:'compl',n:'Investor Complaint Register',f:'docx',e:'M',d:7,reg:1},
  {k:'sig',n:'Signed scans of Audit Report, CTCL, Undertaking',up:1,e:'H',d:10},{k:'bank',n:'Bank statements (all accounts)',up:1,e:'H',d:7},{k:'demat',n:'Demat statement / passbook copy',up:1,e:'Y',d:7},
  {k:'voice',n:'Voice / call recordings',up:1,e:'M',d:7},{k:'tcs',n:'Signed order confirmations (walkthrough clients)',up:1,e:'M',d:7},{k:'photo',n:'Photos / video - notice board & office',up:1,e:'H',d:7}];
const isUp=k=>!!(DOCS.find(d=>d.k===k)||{}).up, FORMS=k=>!isUp(k), isReg=k=>!!(DOCS.find(d=>d.k===k)||{}).reg, FIRSTUP=DOCS.findIndex(d=>d.up);
const STEP={M:1,Q:3,H:6,Y:12}, EVN={M:'Monthly',Q:'Quarterly',H:'Half-yearly',Y:'Yearly',off:'Off'};
const PTS=['Notice board of the Trading Member containing all details/information prescribed from time to time, are displayed at the AP/s location.',
'AP is operating from registered address as reported to the exchange','Branch/AP records/data are properly maintained with confidentially in a secure manner including sufficient backup.',
'Proper segregation and demarcation are maintained at AP office.','Clients are registered directly with Trading Member only.',
'The AP\'s mobile number, and email address are not mapped to any of its client in UCC uploading to Exchange.','The AP does not offer any incentives to clients for opening trading accounts.',
'There is no movement of Funds and securities between the clients and AP.','Trading Terminals are being operated by approved and certified users only.',
'All allotted terminal are active (Operative) and as per the information reported to the Exchange',
'Any changes in the AP\'s contact details, such as a registered / communication address, email address, mobile number or any changes in the Director/ Partner of AP, are not reported/ incorrectly reported on the members.',
'There are no fixed payments at regular intervals to the client mapped to AP.',
'SEBI registration certificates of Trading Members and registration letter issued by the Exchange and information about the grievance redressal mechanism available to investors is prominently displayed at the location.',
'Advertisements soliciting business are not issued by the AP in newspapers / pamphlets / journals / magazines email including social media like Facebook, Instagram, Telegram channels etc. without appropriate approvals from the Exchange, through the Trading Member. This includes not publishing performance returns etc.',
'There is no unapproved marketing material or any website used by the APs','Complaints received by AP are handled appropriately and proper records are maintained.',
'AP has sought any authorization to trade on behalf of its clients.','There are no cash dealing done with clients by AP.',
'The AP is not involved in any fund-based activities / collecting deposits from investors/dabba/illegal/paper trading / unauthorized trading /chit funds or any other such schemes.',
'The AP has not dealt with / or associated with any other trading member / AP on behalf of its client\'s /self on the same Stock Exchange.',
'The AP has not dealt with any unregistered intermediary on behalf of its clients / self.','The AP is not involved in accepting deposits from the public and giving assured returns to their clients.',
'Complaints received against AP pertaining to Assured Returns / Unauthorized Trading / Dabba Trading /associated with unregistered intermediary.',
'The AP has the necessary infrastructure like adequate office space, equipment and manpower to effectively discharge the activities on behalf of the trading member.',
'Adequate systems, including voice recording, have been put in place, with a view to ensure recording of order placement from clients. Trading Member must ensure that APs who do not have trading terminals assigned to them, cannot place trades on behalf of the Trading Member\'s clients.',
'Whether Funds or commodities/securities of the client are transferred to members account only not transferred /deposited/ credited into account of Authorized Person/Branch Manager.',
'Documents like contract notes, statement of funds, daily margin statement are not generated and issued by the AP. However, AP may provide administrative assistance in procurement of documents and maintaining proper records of the same.',
'Trading activities/Turnover of AP/Clients mapped with the AP are monitored and necessary actions/investigations are undertaken on a timely basis. In case of inactive AP location member shall, wherever required, de-activate all trading terminals extended to AP location which are inactive for more than 6 months & update Exchange records. Appropriate due diligence to be undertaken in case of re-activation of such terminals.',
'In case of change/shifting of location of AP/Branch, the following is ensured: -<br>A) All clients mapped to the AP/Branch have been notified at least thirty days before the change.<br>B) Notice Board and applicable SEBI registration certificates should be immediately be put up at the new location.<br>C) The new location, including details of terminals if any, has been duly reported to the Exchange and the old location including terminals at the old location if deactivated.<br>D) At the new location, adequate systems including voice recording, display of notice board and SEBI Registration certificates, and terminals etc. have been promptly installed to ensure the smooth functioning of business operations and the recording of order placements from clients.',
'Whether Trades of clients has not been carried out without registering the clients and uploading UCC of such clients on Exchange Platform.'];
const UND=['I/We assure not to give any kind of fix return or give guarantee to any client on his/her investment by any means i.e. SMS, email, writing, verbal or by other means.',
'I/We ensure that all receipts and payments are made from Account Payee Cheque or through direct bank credit/debit and there shall be no cash dealings with client.',
'I/We shall not indulge in illegal/Dabba trading activities by executing transactions outside the trading platform provided by the exchange.',
'I/We and /or my/ our employees should not indulge in any kind of unfair trade practices or unauthorized trading activities and should not trade on behalf of the client unless and until the orders are placed by the client only.',
'I/We as per SEBI/exchange(s) circular, can do the proprietary trading through {B} only, I/we understand that I/we cannot open Trading/Demat account with another Trading member.',
'I/We is/are allowed to operate trading terminals only from the registered address and by the registered user with the SEBI/Exchange. I/we need to take prior approval from {B} by providing supporting documents if there is any change in approved location and/or in approved user details registered with the Regulator.',
'I/We declare that we do not deal with or are associated with any other Trading Member / Authorized Person on behalf of our clients / self on the same Stock Exchange.',
'I/We confirm that following are my/our all-bank account accounts. Further I/we am/are providing my/our all bank and demat accounts details and its statements/passbook copy.'];

/* ---------- settings (not secret) ---------- */
const CFG0=()=>({t:0,ans:PTS.map((_,i)=>i===3?'':'Complied'),rmk:PTS.map(()=>''),sch:Object.fromEntries(DOCS.map(d=>[d.k,{e:d.e,d:d.d}])),lm:'Limit',sent:[],log:[]});
let C; try{ C=Object.assign(CFG0(),JSON.parse(localStorage.getItem('jc_ap_cfg')||'{}')); }catch(e){ C=CFG0(); }
const norm=()=>{ DOCS.forEach(d=>{ if(!C.sch[d.k]) C.sch[d.k]={e:d.e,d:d.d}; }); C.evn=C.evn||{}; }; norm();
const vaultStr=()=>{ try{ return localStorage.getItem('jc_ap_vault')||''; }catch(e){ return ''; } };
let V=null, PW=null, LOCKT=0;   // unlocked vault + password: memory only
const akey=()=>{ try{ return localStorage.getItem('jc_admin_key')||''; }catch(e){ return ''; } };
const ask=(m,o)=>window.PF&&PF.ask?PF.ask(m,o):Promise.resolve(prompt(m));
const toast=(m,bad)=>{ if(window.PF&&PF.toast) return PF.toast(m,bad); const t=document.createElement('div'); t.textContent=m; t.style.cssText='position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:2147483600;background:'+(bad?'#b42318':'#1F3F63')+';color:#fff;padding:8px 14px;border-radius:8px;font:700 12.5px Inter,sans-serif'; document.body.appendChild(t); setTimeout(()=>t.remove(),3500); };

/* ---------- periods: FY-aligned (April start). Month index = y*12+m0 ---------- */
const mi=d=>d.getUTCFullYear()*12+d.getUTCMonth(), fmOf=e=>((e%12)-3+12)%12+1;
const ldom=e=>new Date(Date.UTC(Math.floor(e/12),e%12+1,0)).getUTCDate();
const isoM=(e,day)=>Math.floor(e/12)+'-'+String(e%12+1).padStart(2,'0')+'-'+String(day).padStart(2,'0');
function perOf(k,e){ const s=C.sch[k], st=STEP[s.e]||6, b=e-st+1, dd=Math.min(+s.d||1,ldom(e+1));
  return {k,e,b,st,from:isoM(b,1),to:isoM(e,ldom(e)),due:isoM(e+1,dd),lab:st===1?MON[e%12]+' '+Math.floor(e/12):dmy(isoM(b,1))+' to '+dmy(isoM(e,ldom(e)))}; }
function lastEnded(k){ const s=C.sch[k], st=STEP[s.e]; if(!st) return null; let e=mi(ist())-1; while(fmOf(e)%st) e--; return e; }
const sentOf=(k,e)=>C.sent.find(x=>x.k===k&&x.e===e);
function current(k){ const e=lastEnded(k); if(e==null) return null; const p=perOf(k,e); if(!sentOf(k,e)) return p; return Object.assign(perOf(k,e+p.st),{next:true}); }
function dueList(){ const o=[]; DOCS.forEach(d=>{ const e0=lastEnded(d.k); if(e0==null) return; const st=STEP[C.sch[d.k].e]; for(let i=0;i<6;i++){ const e=e0+i*st; if(!sentOf(d.k,e)){ const p=perOf(d.k,e); o.push({k:d.k,doc:d.n,period:p.lab,due:p.due}); } } }); return o; }

/* ---------- crypto ---------- */
const b64=u=>{ let s=''; for(let i=0;i<u.length;i++) s+=String.fromCharCode(u[i]); return btoa(s); }, unb=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function kdf(pw,salt,n){ const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']); return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:n,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']); }
async function seal(o,pw){ const s=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12)), n=310000, k=await kdf(pw,s,n);
  const c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(o)))); return 'JCV1.'+btoa(JSON.stringify({v:1,n,s:b64(s),i:b64(iv),c:b64(c)})); }
async function unseal(str,pw){ const j=JSON.parse(atob(str.slice(5))), k=await kdf(pw,unb(j.s),j.n); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb(j.i)},k,unb(j.c)))); }

/* ---------- Drive sync (admin passcode) ---------- */
async function post(body){ const r=await fetch(BE,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)}); const j=await r.json(); if(j.error){ if(/bad passcode/.test(j.error)) try{ localStorage.removeItem('jc_admin_key'); }catch(e){} throw new Error(j.error); } return j; }
async function key(){ return window.PF&&PF.askKey?PF.askKey('Admin passcode (to save the AP vault and settings to Drive and to send mail):'):akey(); }
function saveLocal(){ C.t=Date.now(); C.due=dueList(); try{ localStorage.setItem('jc_ap_cfg',JSON.stringify(C)); }catch(e){} }
async function push(withVault){ saveLocal(); const k=akey(); if(!k){ paint(); return; } try{ await post({action:'ap_save',key:k,cfg:JSON.stringify(C),vault:withVault?vaultStr():undefined}); setSync('☁ saved to Drive '+new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})); }catch(e){ setSync('☁ not saved: '+e.message,true); } paint(); }
async function pull(){ const k=akey(); if(!k) return; try{ const j=await post({action:'ap_load',key:k}); let sc={}; try{ sc=JSON.parse(j.cfg||'{}'); }catch(e){}
    const st=sc.t||0, lt=C.t||0;
    if(st>lt){ C=Object.assign(CFG0(),sc); norm(); try{ localStorage.setItem('jc_ap_cfg',JSON.stringify(C)); if(j.vault) localStorage.setItem('jc_ap_vault',j.vault); }catch(e){} }
    else if(st<lt||(!j.vault&&vaultStr())){ await push(true); return; }
    else if(j.vault&&!vaultStr()) try{ localStorage.setItem('jc_ap_vault',j.vault); }catch(e){}
    setSync('☁ in step with Drive'); paint(); }catch(e){ setSync('☁ '+e.message,true); } }
let SYNC=['',false];
function setSync(m,bad){ SYNC=[m,bad]; const s=$('apSync'); if(s){ s.textContent=m; s.style.color=bad?'#c0392b':'#677489'; } }

/* ---------- vault lock / unlock ---------- */
function relock(){ clearTimeout(LOCKT); LOCKT=setTimeout(lock,15*60000); }
function lock(){ V=null; PW=null; clearTimeout(LOCKT); paint(); }
async function unlock(){ if(V){ relock(); return true; }
  const s=vaultStr();
  if(!s){ const p1=await ask('No AP vault yet. Choose a vault password (at least 8 characters). It is never stored anywhere - if it is lost, the details must be typed again.',{title:'🔐 New AP vault',pw:true,ok:'Next'}); if(!p1) return false;
    if(p1.length<8){ toast('Password too short (min 8)',true); return false; }
    const p2=await ask('Type the vault password again:',{title:'🔐 New AP vault',pw:true,ok:'Create'}); if(p2!==p1){ toast('Passwords do not match',true); return false; }
    V={ap:{},br:{},ctcl:[],bank:[],demat:[],names:''}; PW=p1; relock(); paint(); edit(); return true; }
  const p=await ask('Vault password:',{title:'🔐 Unlock AP vault',pw:true,ok:'Unlock'}); if(!p) return false;
  try{ V=await unseal(s,p); PW=p; relock(); paint(); return true; }catch(e){ toast('Wrong vault password',true); return false; } }
async function store(){ if(!V||!PW) return; V.t=Date.now(); const s=await seal(V,PW); try{ localStorage.setItem('jc_ap_vault',s); }catch(e){} await push(true); }

/* ---------- modal ---------- */
function modal(title,body,btns){ const w=document.createElement('div'); w.className='apM'; w.innerHTML='<div class="apMb"><div class="apMh"><b>'+title+'</b><button data-x>✕</button></div><div class="apMc">'+body+'</div><div class="apMf"></div></div>';
  const f=w.querySelector('.apMf'), close=()=>w.remove(); w.querySelector('[data-x]').onclick=close;
  (btns||[]).forEach(b=>{ const x=document.createElement('button'); x.textContent=b[0]; if(b[2]) x.className=b[2]; x.onclick=()=>b[1](close,w); f.appendChild(x); });
  w.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); }); document.body.appendChild(w); return w; }

/* ---------- vault editor ---------- */
const FA=[['name','AP name (as registered)'],['pan','PAN'],['nseReg','NSE AP registration no.'],['nseDt','NSE registration date','date'],['bseReg','BSE AP registration no.'],['bseDt','BSE registration date','date'],['mcxReg','MCX AP registration no.'],['mcxDt','MCX registration date','date'],['addr','Address of AP office','ta'],['pic','Person-in-charge'],['phone','Contact no. of person-in-charge']];
const FB=[['name','Broker (Trading Member) name'],['city','Broker city (for the undertaking)'],['addr','Broker address (audit report header)','ta'],['to','1 · Compliance e-mail - To'],['cc','Compliance CC (optional, comma separated)'],['rm','2 · Relationship Manager e-mail'],['rmName','Relationship Manager name (optional)'],['prn','3 · Printout e-mail (where print copies go)'],['from','Send mails from (Gmail "Send mail as" address; blank = backend account)']];
const GR={ctcl:{n:3,c:[['uid','User ID'],['seg','Segment'],['user','User name'],['loc','CTCL operating location address'],['res','Residential address'],['off','Office address'],['op','Actual CTCL operating person']]},
  bank:{n:5,c:[['bank','Bank name'],['br','Branch'],['ac','Account no.'],['rem','Remark']]},demat:{n:5,c:[['dp','DP name'],['dpid','DP ID'],['cid','Client ID'],['rem','Remark']]}};
const nmMap=()=>{ const o={}; String((V&&V.names)||'').split(/\n/).forEach(l=>{ const i=l.indexOf('='); if(i>0){ const c=l.slice(0,i).trim().toUpperCase(); if(c) o[c]=l.slice(i+1).trim(); } }); return o; };
const nmSet=(c,n)=>{ const m=nmMap(); if(n) m[c]=n; else delete m[c]; V.names=Object.keys(m).sort().map(k=>k+' = '+m[k]).join('\n'); };
function edit(){ if(!V) return unlock().then(ok=>ok&&edit());
  const inp=(g,f)=>{ const v=esc((V[g]||{})[f[0]]||''); return '<label class="apF"><span>'+f[1]+'</span>'+(f[2]==='ta'?'<textarea data-g="'+g+'" data-f="'+f[0]+'" rows="2">'+v+'</textarea>':'<input data-g="'+g+'" data-f="'+f[0]+'" type="'+(f[2]||'text')+'" value="'+v+'">')+'</label>'; };
  const grid=g=>{ const G=GR[g], R=V[g]||[]; let h='<div class="sx"><table class="apG"><tr>'+G.c.map(c=>'<th>'+c[1]+'</th>').join('')+'</tr>'; for(let i=0;i<G.n;i++) h+='<tr>'+G.c.map(c=>'<td><input data-r="'+g+'" data-i="'+i+'" data-f="'+c[0]+'" value="'+esc((R[i]||{})[c[0]]||'')+'"></td>').join('')+'</tr>'; return h+'</table></div>'; };
  const body='<div class="apNote">Kept only inside the encrypted vault. The public page never shows these. Everything here can also be changed directly on each document in 👁 Preview / Review.</div><h4>Authorised Person</h4><div class="apFs">'+FA.map(f=>inp('ap',f)).join('')+'</div>'+
    '<h4>Broker (Trading Member) &amp; compliance mail</h4><div class="apFs">'+FB.map(f=>inp('br',f)).join('')+'</div>'+
    '<h4>List of CTCL (3 rows, as in the broker format)</h4>'+grid('ctcl')+'<h4>Bank accounts (undertaking, up to 5)</h4>'+grid('bank')+'<h4>Demat accounts (undertaking, up to 5)</h4>'+grid('demat')+
    '<h4>Client names for trade confirmations (optional)</h4><textarea data-names rows="3" placeholder="one per line:  CLIENTCODE = Name">'+esc(V.names||'')+'</textarea>';
  modal('🔐 AP vault - personal details',body,[['Cancel',c=>c()],['💾 Save (encrypted)',async(c,w)=>{
    w.querySelectorAll('[data-g]').forEach(i=>{ (V[i.dataset.g]=V[i.dataset.g]||{})[i.dataset.f]=i.value.trim(); });
    Object.keys(GR).forEach(g=>{ const R=[]; w.querySelectorAll('[data-r="'+g+'"]').forEach(i=>{ (R[+i.dataset.i]=R[+i.dataset.i]||{})[i.dataset.f]=i.value.trim(); }); V[g]=R.map(r=>r||{}); });
    V.names=w.querySelector('[data-names]').value; await store(); c(); paint(); toast('AP vault saved (encrypted)'); },'pri']]); }

/* ---------- values: one place, used by the on-screen form AND the filled Word / Excel files ---------- */
const MF=['January','February','March','April','May','June','July','August','Sept','October','November','December'];
const ordn=n=>n+((n%10===1&&n!==11)?'st':(n%10===2&&n!==12)?'nd':(n%10===3&&n!==13)?'rd':'th');
const longD=s=>s?ordn(+s.slice(8,10))+' '+MF[+s.slice(5,7)-1]+' '+s.slice(0,4):'';
const ovOf=(k,e)=>((C.ov=C.ov||{})[k+'|'+e]=C.ov[k+'|'+e]||{});
const perText=p=>(C.ov&&C.ov[p.k+'|'+p.e]&&C.ov[p.k+'|'+p.e].period)||longD(p.from)+' To '+longD(p.to);
const rowsOf=g=>{ const R=((V&&V[g])||[]).slice(0,GR[g].n); while(R.length<GR[g].n) R.push({}); return R.map(r=>r||{}); };
function blocksOf(p){ const o=C.ov&&C.ov['tc|'+p.e]; if(o&&o.blocks) return o.blocks;
  const G={}; trades(p).forEach(x=>{ (G[x.c+'|'+x.d]=G[x.c+'|'+x.d]||[]).push(x); }); const out=[];
  Object.keys(G).sort((a,b)=>a.split('|')[1].localeCompare(b.split('|')[1])||a.localeCompare(b)).forEach(g=>{ const [c,d]=g.split('|'), R=G[g].map(x=>({sym:x.sym,ex:/^B/i.test(x.ex||'')?'BSE':'NSE',seg:'CM',exp:'',strike:'',opt:'',q:x.q,r:(+x.r).toFixed(2),bs:x.side==='B'?'Buy':'Sell',lm:C.lm,time:''}));
    for(let i=0;i<R.length;i+=30) out.push({c,d,rows:R.slice(i,i+30)}); });
  return out; }
function trades(p){ let T=[]; try{ T=(window.PF&&PF.tb?PF.tb().trades:[])||[]; }catch(e){}
  return T.filter(x=>x.d>=p.from&&x.d<=p.to&&!x.src&&!/^(DPO|TIN|TOUT|IPO)$/.test(x.tag||'')&&x.by!=='SELF'&&(x.side==='B'||x.side==='S')&&x.q>0); }
function mapOf(k,p){ const A=(V&&V.ap)||{}, B=(V&&V.br)||{}, m={B_NAME:B.name||'',B_ADDR:B.addr||'',B_CITY:B.city||'',AP_NAME:A.name||'',PAN:A.pan||'',NSE_REG:A.nseReg||'',NSE_DT:dmy(A.nseDt||''),BSE_REG:A.bseReg||'',BSE_DT:dmy(A.bseDt||''),MCX_REG:A.mcxReg||'',MCX_DT:dmy(A.mcxDt||''),ADDR:A.addr||'',PIC:A.pic||'',PHONE:A.phone||'',PERIOD:perText(p)};
  PTS.forEach((_,i)=>{ m['A'+(i+1)]=C.ans[i]||''; m['R'+(i+1)]=C.rmk[i]||''; });
  rowsOf('bank').forEach((r,i)=>{ const n=i+1; m['BK'+n+'_N']=r.bank||''; m['BK'+n+'_B']=r.br||''; m['BK'+n+'_A']=r.ac||''; m['BK'+n+'_R']=r.rem||''; });
  rowsOf('demat').forEach((r,i)=>{ const n=i+1; m['DM'+n+'_N']=r.dp||''; m['DM'+n+'_I']=r.dpid||''; m['DM'+n+'_C']=r.cid||''; m['DM'+n+'_R']=r.rem||''; });
  rowsOf('ctcl').forEach((r,i)=>{ const n=i+1; m['C'+n+'_UID']=r.uid||''; m['C'+n+'_SEG']=r.seg||''; m['C'+n+'_USER']=r.user||''; m['C'+n+'_LOC']=r.loc||''; m['C'+n+'_RES']=r.res||''; m['C'+n+'_OFF']=r.off||''; m['C'+n+'_OP']=r.op||''; });
  return m; }
function tcMap(b){ const m={B_NAME:((V&&V.br)||{}).name||'',CNAME:nmMap()[b.c]||'',CCODE:b.c,CDATE:dmy(b.d)}, R=b.rows.filter(r=>r&&String(r.sym||'').trim());
  for(let i=1;i<=30;i++){ const r=R[i-1], f=(c,v)=>{ m['T'+i+'_'+c]=v; };
    if(!r){ 'ABCDEFGHIJKL'.split('').forEach(c=>f(c,'')); continue; }
    f('A',i); f('B',r.sym); f('C',r.ex||''); f('D',r.seg||''); f('E',r.exp||''); f('F',r.strike||''); f('G',r.opt||''); f('H',isFinite(+r.q)&&String(r.q).trim()?+r.q:r.q); f('I',isFinite(+r.r)&&String(r.r).trim()?+r.r:r.r); f('J',r.bs||''); f('K',r.lm||''); f('L',r.time||''); }
  return m; }

/* ---------- registers (visitor / complaint): broker's format, two months per page; a month with no entries is marked NIL ---------- */
const RG={visit:{X:'V',cap:[9,9],cols:['Sr.No','Date','Client Name','Mobile No','Regarding','In time','Out time','Signature'],nil:m=>['1','—','NIL','—','No client visited during '+m,'—','—',''],what:'client visited'},
  compl:{X:'C',cap:[8,11],cols:['Date of receipt of complaint','Client code','Client name','Nature of complaint','Date of resolution',"Remark's",'Sign'],nil:m=>['—','—','NIL','No complaint received during '+m,'—','NIL',''],what:'complaint received'}};
const MFULL=['January','February','March','April','May','June','July','August','September','October','November','December'];
const ymOf=e=>Math.floor(e/12)+'-'+String(e%12+1).padStart(2,'0'), monLab=ym=>MFULL[+ym.slice(5,7)-1]+' '+ym.slice(0,4), eOfYm=ym=>(+ym.slice(0,4))*12+(+ym.slice(5,7))-1;
function regMonths(k,p){ const f=C.ov&&C.ov[k+'|'+p.e]&&C.ov[k+'|'+p.e].from, b=f?Math.min(eOfYm(f),p.b):p.b, o=[]; for(let e=b;e<=p.e;e++) o.push(ymOf(e)); return o; }
const regRec=(k,m)=>(((V&&V.reg)||{})[k]||{})[m]||{};
const regNil=(k,m)=>regRec(k,m).nil!==false;
function regRows(k,m){ if(regNil(k,m)) return [RG[k].nil(monLab(m))]; const R=(regRec(k,m).rows||[]).filter(r=>r&&r.some(x=>String(x||'').trim())).map(r=>RG[k].cols.map((_,i)=>String(r[i]||'')));
  if(k==='visit') R.forEach((r,i)=>{ if(!r[0]) r[0]=String(i+1); }); return R.length?R:[RG[k].nil(monLab(m))]; }
function regHtml(k,p){ const G=RG[k], ms=regMonths(k,p), E=MODE==='edit', head='<tr>'+G.cols.map(c=>'<th>'+c+'</th>').join('')+'</tr>';
  let h=E?'<div class="apNote">Months: from <select class="apIn" data-p="o:'+k+'|'+p.e+'.from" data-rr="1">'+Array.from({length:12},(_,i)=>ymOf(p.b-11+i)).map(m=>'<option value="'+m+'"'+(m===ms[0]?' selected':'')+'>'+monLab(m)+'</option>').join('')+'</select> to <b>'+monLab(ymOf(p.e))+'</b> &nbsp;·&nbsp; two months per page, as in the broker\'s format. Earlier months = catch-up.</div>':'';
  ms.forEach((m,mi)=>{ const nil=regNil(k,m), cap=G.cap[mi%2], rec=regRec(k,m).rows||[];
    h+='<table class="t" style="margin-bottom:10px"><tr><th colspan="'+G.cols.length+'" style="text-align:left">Month-Year : '+monLab(m)+(E?' &nbsp; <label style="font-weight:600"><input type="checkbox" class="apIn" data-p="g:'+k+'.'+m+'.nil" data-rr="1"'+(nil?' checked':'')+'> Nil - no '+G.what+' this month</label>':'')+'</th></tr>'+head;
    if(nil) h+='<tr>'+G.nil(monLab(m)).map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>';
    else if(E) for(let r=0;r<cap;r++) h+='<tr>'+G.cols.map((_,c)=>'<td><input class="apIn" data-p="g:'+k+'.'+m+'.rows.'+r+'.'+c+'" value="'+esc((rec[r]||[])[c]||'')+'" style="width:100%"></td>').join('')+'</tr>';
    else h+=regRows(k,m).map(r=>'<tr>'+r.map((x,c)=>'<td>'+(MODE==='pub'&&(c===2||c===3)&&x!=='NIL'?MK:esc(x))+'</td>').join('')+'</tr>').join('');
    h+='</table>'; });
  return h; }
function regFill(k,xml,p){ const G=RG[k], X=G.X, ms=regMonths(k,p), m=xml.match(/<w:tbl>[\s\S]*<\/w:tbl>/); if(!m) return xml; const pages=[];
  for(let i=0;i<ms.length;i+=2){ const map={}; [ms[i],ms[i+1]].forEach((mm,bi)=>{ const b=bi+1, rows=mm?regRows(k,mm):[]; map[X+'M'+b]=mm?monLab(mm):'';
      for(let r=1;r<=G.cap[bi];r++) for(let c=1;c<=G.cols.length;c++) map[X+b+'_'+r+'_'+c]=rows[r-1]?rows[r-1][c-1]||'':''; });
    pages.push(m[0].replace(/\{\{([A-Z0-9_]+)\}\}/g,(q,n)=>xe(map[n]==null?'':map[n]))); }
  return xml.replace(m[0],pages.join('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')); }

/* ---------- on-screen documents: pub (masked) | edit (every value is a field) ---------- */
const MK='<span class="apMk">🔒 in vault</span>';
let MODE='pub';
const fv=(path,v,w)=>MODE==='edit'?'<input class="apIn" data-p="'+path+'" value="'+esc(v)+'"'+(w?' style="width:'+w+'"':'')+'>':MODE==='show'?esc(v):MK;
const fa=(path,v)=>MODE==='edit'?'<textarea class="apIn" data-p="'+path+'" rows="2">'+esc(v)+'</textarea>':MODE==='show'?esc(v).replace(/\n/g,'<br>'):MK;
const fc=(path,v,w)=>MODE==='edit'?'<input class="apIn" data-p="'+path+'" value="'+esc(v)+'"'+(w?' style="width:'+w+'"':'')+'>':esc(v);   // not personal: shown in public too
function build(k,mode,p){ MODE=mode; const A=(V&&V.ap)||{}, B=(V&&V.br)||{}, E=MODE==='edit';
  if(isReg(k)) return regHtml(k,p);
  if(k==='audit') return '<p class="dc" style="font-weight:bold;font-size:13pt;margin:0">'+fv('v:br.name',B.name||'','60%')+' - AP AUDIT REPORT</p><p class="dc">'+fa('v:br.addr',B.addr||'')+'</p>'+
    '<table class="t"><tr><th style="width:40px">Sr. No.</th><th>PARTICULARS</th><th>REMARKS</th></tr>'+
    '<tr><td>1</td><td>AP Name / PAN NO.</td><td>'+fv('v:ap.name',A.name||'','55%')+' – '+fv('v:ap.pan',A.pan||'','35%')+'</td></tr>'+
    '<tr><td>2.</td><td>AP Registration No. &amp; Date of Registration</td><td>'+['nse','bse','mcx'].map(x=>x.toUpperCase()+'- '+fv('v:ap.'+x+'Reg',A[x+'Reg']||'','45%')+' &nbsp; Date '+(E?'<input class="apIn" type="date" data-p="v:ap.'+x+'Dt" value="'+esc(A[x+'Dt']||'')+'">':MODE==='show'?dmy(A[x+'Dt']||''):MK)).join('<br>')+'</td></tr>'+
    '<tr><td>3.</td><td>Address of Authorized Person</td><td>'+fa('v:ap.addr',A.addr||'')+'</td></tr><tr><td>4.</td><td>Name of Person-in-charge</td><td>'+fv('v:ap.pic',A.pic||'')+'</td></tr>'+
    '<tr><td>5.</td><td>Contact Number of Person- in- charge</td><td>'+fv('v:ap.phone',A.phone||'')+'</td></tr><tr><td>6.</td><td>Audit Period</td><td>'+fc('o:audit|'+p.e+'.period',perText(p),'100%')+'</td></tr></table>'+
    '<p>Following points are verified as part of audit supervision and we confirm that information provided is true to the best of our knowledge</p>'+
    '<table class="t"><tr><th style="width:40px">Sr No</th><th>Particulars of Document</th><th style="width:118px">Complied / non-complied</th><th style="width:160px">Remarks (if any)</th></tr>'+
    PTS.map((t,i)=>'<tr><td>'+(i+1)+'</td><td>'+t+'</td><td>'+(E?'<select class="apIn" data-p="c:ans.'+i+'">'+['','Complied','Non-complied','N.A.'].map(o=>'<option'+(C.ans[i]===o?' selected':'')+'>'+o+'</option>').join('')+'</select>':esc(C.ans[i]||''))+'</td><td>'+fc('c:rmk.'+i,C.rmk[i]||'','100%')+'</td></tr>').join('')+'</table>'+
    '<p><br>Signature of Authorized Person</p><p>Name of Authorized Person :- '+fv('v:ap.name',A.name||'','50%')+'</p>';
  if(k==='ctcl') return '<table class="t"><tr><th colspan="8" style="text-align:center">LIST OF CTCL (NSE/BSE/MCX)</th></tr><tr><th>Sr. No.</th><th>USER ID</th><th>Segment</th><th>USER NAME</th><th>CTCL operating Location Address</th><th>Residentional Address</th><th>Officer Address</th><th>Actual CTCL Operating Person</th></tr>'+
    rowsOf('ctcl').map((r,i)=>'<tr><td>'+(i+1)+'</td>'+['uid','seg','user','loc','res','off','op'].map(f=>'<td>'+fv('v:ctcl.'+i+'.'+f,r[f]||'','100%')+'</td>').join('')+'</tr>').join('')+'</table>';
  if(k==='und'){ const bn=fv('v:br.name',B.name||'','40%'), tb=(g,cols,h)=>'<table class="t"><tr>'+h.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+rowsOf(g).map((r,i)=>'<tr>'+cols.map(c=>'<td>'+fv('v:'+g+'.'+i+'.'+c,r[c]||'','100%')+'</td>').join('')+'</tr>').join('')+'</table>';
    return '<p class="dc" style="font-weight:bold;font-size:13pt">UNDERTAKING / DECLARATION</p><p>To,<br>'+bn+'<br>'+fv('v:br.city',B.city||'','30%')+'</p><p>Dear Sir,</p><p>I/ We hereby confirm following: -</p><ol>'+UND.map(t=>'<li>'+esc(t).replace(/\{B\}/g,MODE==='edit'?'<b>'+esc(B.name||'(broker name)')+'</b>':MODE==='show'?esc(B.name||''):MK)+'</li>').join('')+'</ol>'+
      '<p><b>Bank Accounts</b></p>'+tb('bank',['bank','br','ac','rem'],['Bank Name','Branch','Account No.','Remark'])+'<p><b>Demat Accounts</b></p>'+tb('demat',['dp','dpid','cid','rem'],['DP Name','DP ID','Client ID','Remark'])+
      '<p><br>Yours sincerely,</p><p>Signature/s: ________________________________</p><p>Name/s: _________'+fv('v:ap.name',A.name||'','40%')+'_______</p><p>(Name &amp; Signature of authorized person)<br>To be signed with Rubber Stamp in case of Proprietorship, Partnership, Corporate.</p>'; }
  if(k==='tc'){ const BL=blocksOf(p); if(!BL.length) return '<p class="apNote">No client orders in the portfolio trades for '+esc(p.lab)+'.</p>';
    const list=MODE==='pub'?BL.slice(0,2):BL, NM=nmMap(), T='o:tc|'+p.e+'.blocks.';
    return (E?'<div class="apNote">'+BL.length+' confirmation sheets (one per client per day, one Excel tab each). Edit any cell; clear the script to drop a row; the 2 blank rows add new orders. <button type="button" data-tcreset="'+p.e+'">↺ Rebuild from trades</button></div>':'')+
      list.map((b,bi)=>{ const R=E?b.rows.concat([{},{}]):b.rows, cf=(ri,f,v,w)=>E?'<input class="apIn" data-p="'+T+bi+'.rows.'+ri+'.'+f+'" value="'+esc(v==null?'':v)+'"'+(w?' style="width:'+w+'"':'')+'>':esc(v==null?'':v);
      return '<table class="t" style="margin-bottom:14px"><tr><th colspan="12" style="text-align:center">'+fv('v:br.name',B.name||'','50%')+'</th></tr><tr><td colspan="12">Client Name :- '+(E?'<input class="apIn" data-p="n:'+esc(b.c)+'" value="'+esc(NM[b.c]||'')+'" style="width:40%">':MODE==='show'?esc(NM[b.c]||''):MK)+'</td></tr><tr><td colspan="12">Client Code :- <b>'+esc(b.c)+'</b></td></tr><tr><td colspan="12">Date :- '+dmy(b.d)+'</td></tr>'+
      '<tr><td colspan="12" style="text-align:center"><b>ORDER / TRADE CONFIRMATION</b></td></tr><tr><td colspan="12">Dear Sir,</td></tr><tr><td colspan="12">Kindly Place the follwing order in my above mentioned Code</td></tr>'+
      '<tr><th>Sr. No.</th><th>Script Details</th><th>Exchange</th><th>Segment</th><th>Expiry Date</th><th>Strike Price</th><th>Option Type</th><th>Quantity</th><th>Tentative Rate</th><th>Buy/Sell</th><th>Limit / Market</th><th>Order Time</th></tr>'+
      R.map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+cf(i,'sym',x.sym,'110px')+'</td><td>'+cf(i,'ex',x.ex,'48px')+'</td><td>'+cf(i,'seg',x.seg,'40px')+'</td><td>'+cf(i,'exp',x.exp,'70px')+'</td><td>'+cf(i,'strike',x.strike,'54px')+'</td><td>'+cf(i,'opt',x.opt,'40px')+'</td><td>'+cf(i,'q',x.q,'60px')+'</td><td>'+cf(i,'r',x.r,'70px')+'</td><td>'+cf(i,'bs',x.bs,'44px')+'</td><td>'+cf(i,'lm',x.lm,'54px')+'</td><td>'+cf(i,'time',x.time,'60px')+'</td></tr>').join('')+
      '<tr><td colspan="12">I Undertake to honour all the obligations arising out the aforesaid transactions and shall be solely responsible for any losses incurred consequent to the same.</td></tr><tr><td colspan="12" style="height:40px;vertical-align:bottom">Signature of the Client</td></tr></table>'; }).join('')+
      (MODE!=='pub'?'':'<p class="apNote">Public view: first 2 of '+BL.length+' confirmation sheets. All are shown and editable when unlocked.</p>'); }
  return ''; }

/* path setter for the editable fields: v: vault · c: settings · o: per-period overrides (settings) · n: client name (vault) */
function setPath(path,val){ const ns=path[0], rest=path.slice(2);
  if(ns==='n'){ nmSet(rest,val.trim()); return 'v'; }
  if(ns==='g'){ let o=(V.reg=V.reg||{}); const parts=rest.split('.'); for(let i=0;i<parts.length-1;i++){ const k=parts[i], nx=parts[i+1]; if(o[k]==null) o[k]=/^\d+$/.test(nx)?[]:{}; o=o[k]; } o[parts[parts.length-1]]=val; return 'v'; }
  if(ns==='o'&&/^tc\|/.test(rest)){ const e=rest.split('.')[0].split('|')[1], key='tc|'+e; if(!(C.ov&&C.ov[key]&&C.ov[key].blocks)){ const p=perOf('tc',+e); ovOf('tc',e).blocks=JSON.parse(JSON.stringify(blocksOf(p))); } }
  let o=ns==='v'?V:ns==='c'?C:(C.ov=C.ov||{}); const parts=rest.split('.');
  for(let i=0;i<parts.length-1;i++){ const k=parts[i], nx=parts[i+1]; if(o[k]==null) o[k]=/^\d+$/.test(nx)?[]:{}; o=o[k]; }
  o[parts[parts.length-1]]=val; return ns==='v'?'v':'c'; }
function bindEdits(w,dirty){ w.addEventListener('input',e=>{ const t=e.target; if(!t.classList||!t.classList.contains('apIn')||t.type==='checkbox'||t.tagName==='SELECT') return; const v=t.value, wh=setPath(t.dataset.p,t.tagName==='TEXTAREA'?v:v); dirty[wh]=true;
    w.querySelectorAll('.apIn[data-p="'+CSS.escape(t.dataset.p)+'"]').forEach(x=>{ if(x!==t) x.value=v; }); relock(); });
  w.addEventListener('change',e=>{ const t=e.target; if(!t.classList||!t.classList.contains('apIn')) return;
    if(t.type==='checkbox'){ dirty[setPath(t.dataset.p,t.checked)]=true; } else if(t.tagName==='SELECT'){ dirty[setPath(t.dataset.p,t.value)]=true; }
    if(t.dataset.rr){ const box=t.closest('[data-rk]'); if(box){ const k=box.dataset.rk, p=perOf(k,+box.dataset.re); box.innerHTML=build(k,'edit',p); } } }); }
async function saveDirty(d){ if(d.v){ await store(); d.v=false; d.c=false; } else if(d.c){ await push(false); d.c=false; } paint(); }

/* ---------- the broker's own Word / Excel files, filled ---------- */
let JZ=null;
const jszip=()=>JZ||(JZ=new Promise((res,rej)=>{ if(window.JSZip) return res(window.JSZip); const s=document.createElement('script'); s.src='lib/jszip.min.js'; s.onload=()=>res(window.JSZip); s.onerror=()=>{ JZ=null; rej(new Error('zip library did not load')); }; document.head.appendChild(s); }));
const TPL={audit:'AP_Audit_Report.docx',ctcl:'List_of_CTCL.xlsx',und:'Undertaking_Declaration_from_AP.docx',tc:'Trade_Confirmation.xlsx',visit:'Visitor_Register.docx',compl:'Complaint_Register.docx'};
async function tpl(k){ const Z=await jszip(), r=await fetch('templates/ap/'+TPL[k]+'?v=5'); if(!r.ok) throw new Error('template '+TPL[k]+' missing'); return Z.loadAsync(await r.arrayBuffer()); }
const xe=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function fillSheet(x,map){ return x.replace(/<c r="([A-Z]+\d+)"([^>]*?) t="inlineStr"><is><t>([^<]*)<\/t><\/is><\/c>/g,(m,r,a,t)=>{ if(t.indexOf('{{')<0) return m;
  const one=t.match(/^\{\{([A-Z0-9_]+)\}\}$/); if(one){ const v=map[one[1]]; if(v===''||v==null) return '<c r="'+r+'"'+a+'/>'; if(typeof v==='number') return '<c r="'+r+'"'+a+' t="n"><v>'+v+'</v></c>'; }
  const s=t.replace(/\{\{([A-Z0-9_]+)\}\}/g,(q,k)=>xe(map[k]).replace(/\n/g,'&#10;')); return '<c r="'+r+'"'+a+' t="inlineStr"><is><t xml:space="preserve">'+s+'</t></is></c>'; }); }
const MIME={docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
async function file(k,p){ const tag=p.st===1?MON[p.e%12]+'-'+Math.floor(p.e/12):p.from.slice(0,7)+'_to_'+p.to.slice(0,7), base=TPL[k].replace(/\.(docx|xlsx)$/,''), ext=TPL[k].split('.').pop(), z=await tpl(k);
  if(ext==='docx'&&isReg(k)){ let x=await z.file('word/document.xml').async('string'); z.file('word/document.xml',regFill(k,x,p)); }
  else if(ext==='docx'){ const m=mapOf(k,p); let x=await z.file('word/document.xml').async('string');
    x=x.replace(/<w:tr[ >](?:(?!<\/w:tr>)[\s\S])*?<\/w:tr>/g,tr=>{ const ph=tr.match(/\{\{((?:BK|DM)\d+_[A-Z])\}\}/g); return ph&&ph.every(q=>!String(m[q.slice(2,-2)]||'').trim())?'':tr; });   // undertaking: drop empty bank / DP rows so it fits one page
    x=x.replace(/\{\{([A-Z0-9_]+)\}\}/g,(q,n)=>xe(m[n]).split('\n').join('</w:t><w:br/><w:t xml:space="preserve">')); z.file('word/document.xml',x); }
  else if(k==='ctcl'){ const x=await z.file('xl/worksheets/sheet1.xml').async('string'); z.file('xl/worksheets/sheet1.xml',fillSheet(x,mapOf(k,p))); }
  else { const BL=blocksOf(p).filter(b=>b.rows.some(r=>r&&String(r.sym||'').trim())); if(!BL.length) throw new Error('no trade confirmations for '+p.lab);
    const sh=await z.file('xl/worksheets/sheet1.xml').async('string'); let wb=await z.file('xl/workbook.xml').async('string'), rl=await z.file('xl/_rels/workbook.xml.rels').async('string'), ct=await z.file('[Content_Types].xml').async('string'), add='', used={};
    BL.forEach((b,i)=>{ const n=i+1; let nm=(b.c+' '+dmy(b.d)).slice(0,28), j=2; while(used[nm]) nm=(b.c+' '+dmy(b.d)).slice(0,24)+' ('+(j++)+')'; used[nm]=1;
      let x=fillSheet(sh,tcMap(b)); if(i) x=x.replace('tabSelected="1"','tabSelected="0"'); z.file('xl/worksheets/sheet'+n+'.xml',x);
      if(!i){ wb=wb.replace('name="Sheet1"','name="'+xe(nm)+'"'); return; }
      rl=rl.replace('</Relationships>','<Relationship Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="/xl/worksheets/sheet'+n+'.xml" Id="rIdAP'+n+'"/></Relationships>');
      ct=ct.replace('</Types>','<Override PartName="/xl/worksheets/sheet'+n+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
      add+='<sheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" name="'+xe(nm)+'" sheetId="'+n+'" state="visible" r:id="rIdAP'+n+'"/>'; });
    z.file('xl/workbook.xml',wb.replace('</sheets>',add+'</sheets>')); z.file('xl/_rels/workbook.xml.rels',rl); z.file('[Content_Types].xml',ct); }
  const b64=await z.generateAsync({type:'base64',compression:'DEFLATE'}); return {name:base+'_'+tag+'.'+ext,mime:MIME[ext],b64,pdf:ext==='docx'?'doc':'sheet',land:k==='ctcl'}; }
/* attachment type: pdf (Google-converted, page-aligned A4) | both | office */
const attOf=f=>{ const a=C.att||'pdf'; return a==='office'?Object.assign({},f,{pdf:undefined}):Object.assign({},f,{keep:a==='both'}); };
async function pdfPreview(k,p){ const kk=await key(); if(!kk) throw new Error('admin passcode needed'); const j=await post({action:'ap_pdf',key:kk,files:[Object.assign({},await file(k,p),{keep:false})]}); save64(j.files[0]); }
function save64(f){ const a=document.createElement('a'), u=Uint8Array.from(atob(f.b64),c=>c.charCodeAt(0)); a.href=URL.createObjectURL(new Blob([u],{type:f.mime})); a.download=f.name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); }

/* ---------- checks before sending ---------- */
function gaps(ks,S){ const o=[], A=(V&&V.ap)||{}, B=(V&&V.br)||{}, em=x=>/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(String(x||'').trim()); S=S||{comp:true};
  if(S.comp&&!String(B.to||'').split(/[,;\s]+/).filter(Boolean).every(em)||S.comp&&!String(B.to||'').trim()) o.push('Compliance e-mail (To) is empty or not valid'); if(S.comp&&B.cc&&!String(B.cc).split(/[,;\s]+/).filter(Boolean).every(em)) o.push('Compliance CC has an invalid address'); const ems=x=>{ const L=String(x||'').split(/[,;\s]+/).filter(Boolean); return L.length>0&&L.every(em); };
  if(S.rm&&!ems(B.rm)) o.push('Relationship Manager e-mail is empty or not valid'); if(S.prn&&!ems(B.prn)) o.push('Printout e-mail is empty or not valid (separate more than one with a comma)'); if(!B.name) o.push('Broker name is empty'); if(String(B.from||'').trim()&&!em(B.from)) o.push('Send-from address is not valid'); if(!A.name) o.push('AP name is empty');
  if(ks.includes('audit')){ if(!A.pan) o.push('PAN is empty'); if(!A.nseReg&&!A.bseReg) o.push('No AP registration number'); C.ans.forEach((a,i)=>{ if(!a) o.push('Audit point '+(i+1)+' has no answer'); }); }
  if(ks.includes('ctcl')&&!rowsOf('ctcl').some(r=>r.uid||r.user)) o.push('List of CTCL has no rows');
  if(ks.includes('und')&&!rowsOf('bank').some(r=>r.bank||r.ac)) o.push('Undertaking has no bank account');
  return o; }

/* ---------- review (every value editable) → approve → send ---------- */
function evList(k,p){ const L=evOf(k,p.e), O=evOf(k).filter(x=>x.e!==p.e);
  const row=(x,on)=>'<label style="display:flex;gap:8px;align-items:center;padding:2px 0"><input type="checkbox" data-evsel="'+k+'" value="'+x.id+'"'+(on?' checked':'')+'> '+esc(x.name)+' <small style="color:#677489">'+KB(x.size)+' · '+esc(x.lab)+(x.size>MAXF?' · too large to mail':'')+'</small></label>';
  return (L.length?L.map(x=>row(x,true)).join(''):'<p class="apNote">No file uploaded for this period yet.</p>')+(O.length?'<details><summary class="apNote">files from other periods ('+O.length+')</summary>'+O.map(x=>row(x,false)).join('')+'</details>':''); }
/* step 1: whom to send - 1 Compliance (To + CC) · 2 Relationship Manager · 3 Printout; remembered as the next default */
function pickTo(){ const B=(V&&V.br)||{}, d=C.dest||{comp:true}, row=(k,t,s)=>'<label class="apPk"><input type="checkbox" data-dest="'+k+'"'+(d[k]?' checked':'')+'><span><b>'+t+'</b><small>'+s+'</small></span></label>';
  return new Promise(res=>{ const w=modal('📨 Send to - choose first',
    row('comp','1 · Compliance (with CC)','To: '+esc(B.to||'not saved yet')+(B.cc?' · CC: '+esc(B.cc):''))+row('rm','2 · Relationship Manager',esc(B.rm||'not saved yet')+(B.rmName?' ('+esc(B.rmName)+')':''))+row('prn','3 · Printout','mail to '+esc(B.prn||'not saved yet - add it on the next screen'))+'<label class="apPk" style="margin-left:28px"><input type="checkbox" data-dest="loc"'+(d.loc?' checked':'')+'><span><b>also print on this device</b><small>optional</small></span></label>'+
    '<div class="apNote">Addresses come from the saved details (✎ Personal details); they can still be changed on the next screen.</div>',
    [['Cancel',c=>{ c(); res(null); }],['Next ›',(c,w)=>{ const s={}; w.querySelectorAll('[data-dest]').forEach(i=>{ if(i.checked) s[i.dataset.dest]=true; }); if(!s.comp&&!s.rm&&!s.prn&&!s.loc) return toast('Choose at least one',true); C.dest=s; c(); res(s); },'pri']]);
    w.querySelector('[data-x]').onclick=()=>{ w.remove(); res(null); }; }); }
function printDocs(ks,P){ const f=document.createElement('iframe'); f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  const css='@page{size:A4;margin:14mm}body{font:10.5pt Arial,sans-serif;color:#000}table.t{border-collapse:collapse;width:100%;margin:6px 0}table.t td,table.t th{border:1px solid #000;padding:3px 6px;vertical-align:top;text-align:left;font-size:9.5pt}.dc{text-align:center}p{margin:0 0 7px}ol{margin:4px 0 8px 22px}.pg{page-break-after:always}.pg:last-child{page-break-after:auto}.tcb table.t{page-break-after:always}.tcb table.t:last-child{page-break-after:auto}';
  const html=ks.map(k=>'<div class="pg'+(k==='tc'?' tcb':'')+'">'+build(k,'show',P[k])+'</div>').join('');
  f.contentDocument.open(); f.contentDocument.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>AP compliance documents</title><style>'+css+'</style></head><body>'+html+'</body></html>'); f.contentDocument.close();
  setTimeout(()=>{ f.contentWindow.focus(); f.contentWindow.print(); setTimeout(()=>f.remove(),60000); },400); }
async function review(){ const ks=[...document.querySelectorAll('.apPick:checked')].map(i=>i.value); if(!ks.length) return toast('Tick at least one document',true);
  if(!(await unlock())) return; const S=await pickTo(); if(!S) return;
  const P=Object.fromEntries(ks.map(k=>[k,current(k)])), A=V.ap||{}, B=V.br||{}, dirty={}, mail=S.comp||S.rm||S.prn;
  const per=[...new Set(ks.map(k=>P[k].lab))].join(' / '), nm=k=>DOCS.find(d=>d.k===k).n;
  const subj0='AP Compliance - '+(A.name||'')+(A.nseReg?' ('+A.nseReg+')':'')+' - '+ks.map(nm).join(', ')+' - '+per;
  const body0='<p>Dear Sir / Madam,</p><p>Please find attached the following AP compliance documents and records:</p><ol>'+ks.map(k=>'<li>'+nm(k)+' - '+esc(P[k].lab)+'</li>').join('')+'</ol>'+
    '<p>Authorised Person: '+esc(A.name||'')+(A.nseReg?'<br>NSE AP Reg. No.: '+esc(A.nseReg):'')+(A.bseReg?'<br>BSE AP Reg. No.: '+esc(A.bseReg):'')+'</p><p>Regards,<br>'+esc(A.name||'')+'<br>'+esc(A.phone||'')+'</p>';
  const inp=(p,v)=>'<input class="apIn" data-p="'+p+'" value="'+esc(v||'')+'" style="width:100%">';
  const body='<table class="apKV"><tr><th>Send to</th><td>'+[S.comp?'<b>1 · Compliance</b> (with CC)':'',S.rm?'<b>2 · Relationship Manager</b>':'',S.prn?'<b>3 · Printout</b> (mail)':'',S.loc?'<b>print here</b>':''].filter(Boolean).join(' &nbsp;+&nbsp; ')+' <button type="button" data-redest>change</button></td></tr>'+
    (S.comp?'<tr><th>Compliance To</th><td>'+inp('v:br.to',B.to)+'</td></tr><tr><th>CC</th><td>'+inp('v:br.cc',B.cc)+'</td></tr>':'')+
    (S.rm?'<tr><th>Relationship Manager</th><td>'+inp('v:br.rm',B.rm)+'</td></tr>':'')+
    (S.prn?'<tr><th>Printout e-mail</th><td>'+inp('v:br.prn',B.prn)+' <small>saved for next time</small></td></tr>':'')+
    (mail?'<tr><th>From</th><td>'+inp('v:br.from',B.from)+'<small>must be a verified "Send mail as" address of the backend\'s Gmail; blank = the backend account itself. Sender name = AP name. Replies and a copy go to this address.</small></td></tr><tr><th>Subject</th><td><input id="apSubj" value="'+esc(subj0)+'" style="width:100%"></td></tr>':'')+
    '<tr><th>Attach as</th><td><select id="apAtt">'+[['pdf','PDF (page-aligned A4) - recommended'],['both','PDF + Word / Excel'],['office','Word / Excel only']].map(o=>'<option value="'+o[0]+'"'+((C.att||'pdf')===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></td></tr>'+
    '<tr><th>Check files</th><td>'+ks.filter(FORMS).map(k=>'<span style="white-space:nowrap"><button type="button" data-pdf="'+k+'">⬇ PDF</button><button type="button" data-dl="'+k+'">⬇ '+esc(TPL[k].split('.').pop())+'</button> '+esc(DOCS.find(d=>d.k===k).n)+'</span>').join(' &nbsp; ')+'<br><small>The broker\'s own formats, filled. ⬇ PDF shows exactly what is attached (made by Google, A4, rows never split).</small></td></tr></table>'+
    '<div id="apGaps"></div>'+(mail?'<h4>Mail body <small>(click to edit)</small></h4><div class="apDoc" id="apBody" contenteditable="true">'+body0+'</div>':'')+
    ks.map(k=>isUp(k)?'<h4>📎 '+esc(nm(k))+' · '+esc(P[k].lab)+' <small>(uploaded files - untick to leave out)</small> <button type="button" data-up="'+k+'">⬆ add files</button></h4><div class="apDoc" data-evbox="'+k+'">'+evList(k,P[k])+'</div>'
      :'<h4>📎 '+esc(nm(k))+' · '+esc(P[k].lab)+' <small>(every value can be edited)</small></h4><div class="apDoc" data-rk="'+k+'" data-re="'+P[k].e+'">'+build(k,'edit',P[k])+'</div>').join('');
  const showGaps=()=>{ const g=gaps(ks,S).concat(ks.filter(isUp).filter(k=>!w||!w.querySelector('[data-evsel="'+k+'"]:checked')).map(k=>'No file ticked for '+nm(k)+' ('+P[k].lab+') - upload or untick it in the list')); $('apGaps').innerHTML=g.length?'<div class="apErr"><b>Fix before sending:</b><ul>'+g.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>':''; return g; };
  const lbl='✓ Approve & '+[mail?'send':'',S.loc?'print':''].filter(Boolean).join(' + ');
  let w=null; w=modal('📨 Review - check and edit every detail',body,[['Close',async c=>{ c(); await saveDirty(dirty); }],[lbl,async(c,w)=>{
    if(showGaps().length) return toast('Fix the items in red first',true);
    const bt=w.querySelector('.apMf .pri'); bt.disabled=true; bt.textContent='Preparing…'; const done=[], t=Date.now();
    try{ await saveDirty(dirty);
      if(mail){ const forms=[]; for(const k of ks.filter(FORMS)) forms.push(attOf(await file(k,P[k])));
        const evSel=[...w.querySelectorAll('[data-evsel]:checked')].map(i=>(V.ev||[]).find(x=>x.id===i.value)).filter(Boolean), parts=[]; let cur=[], sz=0;
        evSel.forEach(x=>{ if(sz+x.size>MAXF&&(cur.length||parts.length===0&&forms.length)){ parts.push(cur); cur=[]; sz=0; } cur.push(x); sz+=x.size; }); parts.push(cur);
        const kk=await key(); if(!kk) throw new Error('admin passcode needed to send');
        const subject=$('apSubj').value, html=$('apBody').innerHTML, N=parts.length;
        const sendTo=async(lbl,to,cc,subj)=>{ let pdfs=null;
          for(let i=0;i<N;i++){ bt.textContent=lbl+(N>1?' · part '+(i+1)+' of '+N:'')+'…'; const att=(i===0?forms:[]).slice();
            for(const x of parts[i]){ const u=await getDec(x.id); att.push({name:x.name,mime:x.mime,b64:await toB64(u)}); }
            const j=await post({action:'ap_mail',key:kk,approved:true,ret:i===0&&!pdfs,subject:subj+(N>1?' (part '+(i+1)+' of '+N+')':''),html:i===0?html:'<p>Part '+(i+1)+' of '+N+' - continued from the earlier mail with the same subject.</p>',files:att,from:V.ap.name||'',sender:String(V.br.from||'').trim(),to,cc});
            if(i===0) pdfs=j.pdfs||[]; }
          await keepRecord(lbl,ks,P,per,pdfs,evSel.map(x=>x.id),html); };
        if(S.comp){ await sendTo('Compliance',V.br.to,V.br.cc||'',subject); done.push('Compliance');
          ks.forEach(x=>C.sent.push({k:x,e:P[x].e,lab:P[x].lab,t})); C.log.unshift({t,docs:ks,per,to:'Compliance @'+(String(V.br.to).split('@')[1]||'')+(V.br.cc?' + CC':'')+(N>1?' · '+N+' mails':''),ok:true}); }
        if(S.rm){ await sendTo('Relationship Manager',V.br.rm,'',subject); done.push('Relationship Manager'); C.log.unshift({t,docs:ks,per,to:'RM @'+(String(V.br.rm).split('@')[1]||'')+(N>1?' · '+N+' mails':''),ok:true}); }
        if(S.prn){ await sendTo('Printout',V.br.prn,'','PRINT - '+subject); done.push('Printout mail'); C.log.unshift({t,docs:ks,per,to:'Printout @'+(String(V.br.prn).split('@')[1]||'')+(N>1?' · '+N+' mails':''),ok:true}); }
        await store(); }
      if(S.loc){ printDocs(ks.filter(FORMS),P); done.push('Printed here'); C.log.unshift({t,docs:ks,per,to:'Printed on device',ok:true}); }
      C.log=C.log.slice(0,60); await push(false); c(); toast('Done: '+done.join(' + ')+(mail?' - a copy of each mail is in your mailbox':'')); }
    catch(e){ bt.disabled=false; bt.textContent=lbl; C.log.unshift({t:Date.now(),docs:ks,per,ok:false,to:done.length?'after '+done.join(' + '):'',err:e.message}); saveLocal(); paint();
      toast((done.length?'Done: '+done.join(' + ')+'. ':'')+'Stopped: '+e.message,true); } },'pri']]);
  bindEdits(w,dirty); showGaps(); w.addEventListener('input',()=>{ clearTimeout(w._g); w._g=setTimeout(showGaps,400); }); w.addEventListener('change',e=>{ if(e.target.dataset.evsel!=null) showGaps(); });
  $('apAtt').onchange=e=>{ C.att=e.target.value; dirty.c=true; };
  w.addEventListener('click',async e=>{ const b=e.target.closest('[data-dl],[data-pdf],[data-tcreset],[data-redest],[data-up]'); if(!b) return;
    if(b.dataset.up){ const k=b.dataset.up; upload(k,P[k].e,()=>{ w.querySelector('[data-evbox="'+k+'"]').innerHTML=evList(k,P[k]); showGaps(); }); return; }
    if(b.dataset.pdf){ const t0=b.textContent; try{ b.disabled=true; b.textContent='making PDF…'; await pdfPreview(b.dataset.pdf,P[b.dataset.pdf]); }catch(x){ toast(x.message,true); } b.disabled=false; b.textContent=t0; return; }
    if(b.dataset.redest!=null){ w.remove(); await saveDirty(dirty); return review(); }
    if(b.dataset.dl){ try{ b.disabled=true; save64(await file(b.dataset.dl,P[b.dataset.dl])); }catch(x){ toast(x.message,true); } b.disabled=false; }
    else if(b.dataset.tcreset){ if(C.ov) delete C.ov['tc|'+b.dataset.tcreset]; dirty.c=true; const box=b.closest('.apDoc'); box.innerHTML=build('tc','edit',P.tc); } }); }
function preview(k){ if(isUp(k)) return files(k); const p=current(k); if(!p) return toast('This document is switched off',true); const S=!!V, dirty={};
  const w=modal('👁 '+DOCS.find(d=>d.k===k).n+' · '+p.lab+(S?' · edit any value':' · public view'),'<div class="apDoc" data-rk="'+k+'" data-re="'+p.e+'">'+build(k,S?'edit':'pub',p)+'</div>',
    S?[['⬇ Download '+TPL[k].split('.').pop(),async()=>{ try{ save64(await file(k,p)); }catch(x){ toast(x.message,true); } }],['💾 Save & close',async c=>{ c(); await saveDirty(dirty); toast('Saved'); },'pri']]
     :[['Close',c=>c()],['🔓 Unlock to see and edit',async c=>{ c(); if(await unlock()) preview(k); },'pri']]);
  if(S){ bindEdits(w,dirty); w.querySelector('[data-x]').onclick=async()=>{ w.remove(); await saveDirty(dirty); };
    w.addEventListener('click',e=>{ const b=e.target.closest('[data-tcreset]'); if(!b) return; if(C.ov) delete C.ov['tc|'+b.dataset.tcreset]; dirty.c=true; b.closest('.apDoc').innerHTML=build('tc','edit',p); }); } }
async function markSent(k){ const p=current(k); if(!p||p.next) return; const ok=await ask('Record "'+DOCS.find(d=>d.k===k).n+'" for '+p.lab+' as already sent to the broker (outside the app)?  Type YES:',{title:'Mark as sent',ok:'Record'});
  if(String(ok||'').trim().toUpperCase()!=='YES') return; C.sent.push({k,e:p.e,lab:p.lab,t:Date.now(),manual:true}); C.log.unshift({t:Date.now(),docs:[k],per:p.lab,ok:true,manual:true}); push(false); }

/* ---------- evidence & submission files: encrypted in this browser with the vault password, stored in Drive
   (AP Compliance › Evidence/<item>/<period> and › Submissions/<date>), index kept inside the encrypted vault ---------- */
const MAXF=18*1024*1024;
const toB64=buf=>new Promise(r=>{ const fr=new FileReader(); fr.onload=()=>r(String(fr.result).split(',')[1]||''); fr.readAsDataURL(new Blob([buf])); });
const fromB64=async b=>new Uint8Array(await (await fetch('data:application/octet-stream;base64,'+b)).arrayBuffer());
async function sealBytes(buf){ const s=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12)), n=200000, k=await kdf(PW,s,n);
  const c=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,buf); return 'JCF1.'+btoa(JSON.stringify({v:1,n,s:b64(s),i:b64(iv)}))+'.'+await toB64(c); }
async function openBytes(str){ const q=str.split('.'), j=JSON.parse(atob(q[1])), k=await kdf(PW,unb(j.s),j.n); return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb(j.i)},k,await fromB64(q[2]))); }
const KB=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const safeLab=p=>p.st===1?p.from.slice(0,7):p.from.slice(0,7)+'_to_'+p.to.slice(0,7);
const evOf=(k,e)=>((V&&V.ev)||[]).filter(x=>x.k===k&&(e==null||x.e===e));
async function putEnc(folder,name,bytes){ const kk=await key(); if(!kk) throw new Error('admin passcode needed'); const data=await sealBytes(bytes); return post({action:'ap_ev_put',key:kk,folder,name,data}); }
async function getDec(id){ const kk=await key(); if(!kk) throw new Error('admin passcode needed'); const j=await post({action:'ap_ev_get',key:kk,id}); return openBytes(j.data); }
function periodsFor(k){ const e0=lastEnded(k); if(e0==null) return []; const st=STEP[C.sch[k].e]; const o=[]; for(let i=1;i>=-5;i--) o.push(Object.assign(perOf(k,e0+i*st),{run:i===1})); return o; }
async function upload(k,pe,done){ if(!(await unlock())) return; const d=DOCS.find(x=>x.k===k), PS=periodsFor(k); if(!PS.length) return toast('Interval is Off for this item',true);
  const cur=current(k), def=pe!=null?pe:(cur?cur.e:PS[1].e);
  const w=modal('⬆ Upload · '+d.n,'<div class="apNote">Files are encrypted here with your vault password, then saved in Drive › AP Compliance › Evidence. Max '+KB(MAXF)+' per file (mail limit); larger recordings: split or compress first.</div>'+
    '<table class="apKV"><tr><th>Period</th><td><select id="apUpP">'+PS.map(p=>'<option value="'+p.e+'"'+(p.e===def?' selected':'')+'>'+esc(p.lab)+(p.run?' (running)':'')+'</option>').join('')+'</select></td></tr>'+
    '<tr><th>Files</th><td><input type="file" id="apUpF" multiple></td></tr></table><div id="apUpS" class="apNote"></div>',
    [['Close',c=>c()],['⬆ Encrypt & upload',async(c,w)=>{ const fs=[...w.querySelector('#apUpF').files], e=+w.querySelector('#apUpP').value, p=perOf(k,e), st=w.querySelector('#apUpS'), bt=w.querySelector('.apMf .pri');
      if(!fs.length) return toast('Choose files first',true); bt.disabled=true; let n=0, skip=[];
      for(const f of fs){ if(f.size>MAXF){ skip.push(f.name+' ('+KB(f.size)+')'); continue; }
        st.textContent='Encrypting + uploading '+f.name+' ('+KB(f.size)+')…';
        try{ const j=await putEnc('Evidence/'+k+'/'+safeLab(p),f.name,await f.arrayBuffer()); (V.ev=V.ev||[]).push({id:j.id,k,e,lab:p.lab,name:f.name,mime:f.type||'application/octet-stream',size:f.size,t:Date.now()}); n++; }
        catch(x){ skip.push(f.name+': '+x.message); } }
      C.evn[k+'|'+e]=evOf(k,e).length; await store(); bt.disabled=false;
      st.innerHTML=n+' file(s) saved encrypted.'+(skip.length?'<br><b style="color:#c0392b">Not uploaded:</b> '+skip.map(esc).join('; '):''); w.querySelector('#apUpF').value=''; paint(); if(done&&n) done(); },'pri']]); }
async function files(k){ if(!(await unlock())) return; const d=DOCS.find(x=>x.k===k), L=evOf(k).sort((a,b)=>b.e-a.e||b.t-a.t);
  const w=modal('📂 '+d.n,L.length?'<div class="sx"><table><tr><th>Period</th><th>File</th><th>Size</th><th>Uploaded</th><th></th></tr>'+L.map(x=>'<tr><td>'+esc(x.lab)+'</td><td>'+esc(x.name)+'</td><td>'+KB(x.size)+'</td><td>'+new Date(x.t).toLocaleDateString('en-IN')+'</td><td style="white-space:nowrap"><button type="button" data-get="'+x.id+'">⬇ Open</button> <button type="button" data-del="'+x.id+'">🗑</button></td></tr>').join('')+'</table></div>':'<p class="apNote">No files yet.</p>',
    [['Close',c=>c()],['⬆ Upload',c=>{ c(); upload(k); },'pri']]);
  w.addEventListener('click',async e=>{ const b=e.target.closest('[data-get],[data-del]'); if(!b) return; const x=V.ev.find(y=>y.id===(b.dataset.get||b.dataset.del)); if(!x) return;
    if(b.dataset.get){ b.disabled=true; try{ const u=await getDec(x.id), a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([u],{type:x.mime})); a.download=x.name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); }catch(er){ toast(er.message,true); } b.disabled=false; }
    else { const ok=await ask('Move "'+x.name+'" to the Drive bin and remove it from the list?  Type YES:',{title:'Remove file',ok:'Remove'}); if(String(ok||'').trim().toUpperCase()!=='YES') return;
      try{ await post({action:'ap_ev_del',key:await key(),id:x.id}); }catch(er){ toast(er.message,true); return; }
      V.ev=V.ev.filter(y=>y.id!==x.id); C.evn[x.k+'|'+x.e]=evOf(x.k,x.e).length; await store(); b.closest('tr').remove(); paint(); } }); }
/* submission register: every approved send is kept datewise in Drive (encrypted copies) + Submission_register.csv (no personal data) */
async function keepRecord(dest,ks,P,per,pdfs,evIds,html){ const day=todayS(), folder='Submissions/'+day, out=[];
  for(const f of pdfs||[]){ try{ const j=await putEnc(folder,f.name,await fromB64(f.b64)); out.push({id:j.id,name:f.name,size:Math.round(f.b64.length*0.75)}); }catch(e){} }
  try{ const j=await putEnc(folder,'mail_'+dest.replace(/\W+/g,'_')+'.html',new TextEncoder().encode(html||'')); out.push({id:j.id,name:'mail_'+dest+'.html',size:(html||'').length}); }catch(e){}
  (V.subs=V.subs||[]).unshift({t:Date.now(),dest,docs:ks,per,files:out,ev:evIds}); V.subs=V.subs.slice(0,200);
  const evSize=evIds.reduce((a,id)=>a+(((V.ev||[]).find(x=>x.id===id)||{}).size||0),0);
  try{ await post({action:'ap_reg',key:await key(),row:[dmy(day),new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}),dest,ks.map(k=>DOCS.find(d=>d.k===k).n).join('; '),per,out.length+evIds.length,Math.round((out.reduce((a,x)=>a+x.size,0)+evSize)/1024),'AP Compliance/'+folder]}); }catch(e){} }
async function register(){ if(!(await unlock())) return; const L=V.subs||[];
  const w=modal('📁 Submission register (datewise)','<div class="apNote">Drive › Joshi\'s Corner - Client Uploads › AP Compliance › <b>Submissions/&lt;date&gt;</b> (encrypted copies of exactly what was sent) and <b>Submission_register.csv</b> (date, sent to, documents, periods - no personal data).</div>'+
    (L.length?'<div class="sx"><table><tr><th>Date</th><th>Sent to</th><th>Documents</th><th>Periods</th><th>Files</th></tr>'+L.map(r=>'<tr><td>'+new Date(r.t).toLocaleString('en-IN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})+'</td><td>'+esc(r.dest)+'</td><td>'+r.docs.map(k=>esc((DOCS.find(d=>d.k===k)||{n:k}).n)).join('<br>')+'</td><td>'+esc(r.per)+'</td><td>'+
      r.files.map(f=>'<button type="button" data-get="'+f.id+'" data-n="'+esc(f.name)+'">⬇ '+esc(f.name)+'</button>').join(' ')+(r.ev&&r.ev.length?' <small>+ '+r.ev.length+' evidence file(s)</small>':'')+'</td></tr>').join('')+'</table></div>':'<p class="apNote">No submissions recorded yet.</p>'),[['Close',c=>c()]]);
  w.addEventListener('click',async e=>{ const b=e.target.closest('[data-get]'); if(!b) return; b.disabled=true; try{ const u=await getDec(b.dataset.get), n=b.dataset.n, a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([u],{type:/\.pdf$/i.test(n)?'application/pdf':/\.html$/i.test(n)?'text/html':'application/octet-stream'})); a.download=n; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); }catch(er){ toast(er.message,true); } b.disabled=false; }); }

/* ---------- vault file download / import ---------- */
function dl(){ const s=vaultStr(); if(!s) return toast('No vault yet',true); const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([s],{type:'text/plain'})); a.download='AP_vault.jcvault'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); }
function imp(){ const i=document.createElement('input'); i.type='file'; i.accept='.jcvault,.txt'; i.onchange=async()=>{ const s=(await i.files[0].text()).trim(); if(!/^JCV1\./.test(s)) return toast('Not an AP vault file',true);
  const p=await ask('Password of this vault file:',{title:'🔐 Import AP vault',pw:true,ok:'Import'}); if(!p) return; try{ V=await unseal(s,p); PW=p; localStorage.setItem('jc_ap_vault',s); relock(); push(true); toast('Vault imported'); }catch(e){ toast('Wrong password for this file',true); } }; i.click(); }

/* ---------- page ---------- */
function paint(){ const box=$('apBox'); if(!box) return; const has=!!vaultStr(), td=todayS();
  const st=has?(V?'<b style="color:#1f8a5b">🔓 Unlocked</b> <small>(locks after 15 min)</small>':'<b style="color:#9a6a00">🔒 Locked</b>'):'<b style="color:#c0392b">Not set up</b>';
  const rows=DOCS.map((d,ix)=>{ const s=C.sch[d.k], p=current(d.k), last=C.sent.filter(x=>x.k===d.k).sort((a,b)=>b.t-a.t)[0], nf=p?(C.evn[d.k+'|'+p.e]||0):0;
    const grp=ix===0?'<tr><th colspan="9" style="background:#e8eef7">A · Broker forms - auto-filled, mailed as PDF</th></tr>':ix===FIRSTUP?'<tr><th colspan="9" style="background:#e8eef7">B · Records &amp; evidence the broker asked for - upload here (encrypted in Drive), sent as attachments</th></tr>':'';
    const stat=!p?'<span class="b n">Off</span>':p.next?'<span class="b g">Sent</span> <small>next due '+dmy(p.due)+'</small>':p.due<=td?'<span class="b r">Due '+dmy(p.due)+'</span>':'<span class="b a">Upcoming '+dmy(p.due)+'</span>';
    return grp+'<tr><td><input type="checkbox" class="apPick" value="'+d.k+'"'+(p&&!p.next&&p.due<=td&&(!d.up||nf)?' checked':'')+(p?'':' disabled')+'></td><td><b>'+d.n+'</b> <small>'+(d.up?'upload':'.'+d.f)+'</small></td><td>'+(d.up?(p?(nf?'<span class="b g">'+nf+' file'+(nf>1?'s':'')+'</span>':'<span class="b a">none yet</span>'):'-'):'<small>auto</small>')+'</td>'+
      '<td><select data-e="'+d.k+'">'+Object.keys(EVN).map(e=>'<option value="'+e+'"'+(s.e===e?' selected':'')+'>'+EVN[e]+'</option>').join('')+'</select></td>'+
      '<td><input data-d="'+d.k+'" type="number" min="1" max="28" value="'+(+s.d||1)+'" style="width:52px"> <small>of next month</small></td>'+
      '<td>'+(p?esc(p.lab):'-')+'</td><td>'+stat+'</td><td>'+(last?dmy(new Date(last.t+19800000).toISOString().slice(0,10))+(last.manual?' <small>(marked)</small>':''):'-')+'</td>'+
      '<td style="white-space:nowrap">'+(d.up?'<button data-up="'+d.k+'">⬆ Upload</button> <button data-pv="'+d.k+'">📂 Files</button>':'<button data-pv="'+d.k+'">👁 Preview</button>')+(p&&!p.next?' <button data-ms="'+d.k+'" title="Record as already sent outside the app">✓ Mark sent</button>':'')+'</td></tr>'; }).join('');
  const ans=PTS.map((t,i)=>'<tr><td class="n">'+(i+1)+'</td><td>'+t+'</td><td><select data-a="'+i+'"'+(C.ans[i]?'':' class="apNeed"')+'>'+['','Complied','Non-complied','N.A.'].map(o=>'<option'+(C.ans[i]===o?' selected':'')+'>'+o+'</option>').join('')+'</select></td><td><input data-rm="'+i+'" value="'+esc(C.rmk[i]||'')+'" placeholder="remarks"></td></tr>').join('');
  const log=C.log.length?C.log.slice(0,12).map(l=>'<tr><td>'+new Date(l.t).toLocaleString('en-IN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})+'</td><td>'+l.docs.map(k=>(DOCS.find(d=>d.k===k)||{n:k}).n).join(', ')+'</td><td>'+esc(l.per||'')+'</td><td>'+(l.manual?'marked sent':esc(l.to||''))+'</td><td>'+(l.ok?'<span class="b g">OK</span>':'<span class="b r">Failed</span> <small>'+esc(l.err||'')+'</small>')+'</td></tr>').join(''):'<tr><td colspan="5" style="color:#677489">Nothing sent yet.</td></tr>';
  box.innerHTML='<div class="bar">Vault: '+st+'<button data-act="unlock">'+(V?'🔒 Lock':'🔓 Unlock')+'</button><button data-act="edit">✎ Personal details</button><button data-act="dl" title="Encrypted file - useless without the password">⬇ Vault file</button><button data-act="imp">⬆ Import file</button><span id="apSync" style="margin-left:auto;font-size:11px;color:'+(SYNC[1]?'#c0392b':'#677489')+'">'+esc(SYNC[0]||(akey()?'':'☁ Drive copy needs the admin passcode'))+'</span></div>'+
    '<div class="sx"><table><tr><th></th><th>Requirement</th><th>Files</th><th>Interval</th><th>Send on day</th><th>Period</th><th>Status</th><th>Last sent</th><th></th></tr>'+rows+'</table></div>'+
    '<div class="bar">Send to: 1 Compliance '+(V?'<b>'+esc((V.br||{}).to||'not set')+'</b>'+((V.br||{}).cc?' + CC':''):MK)+' · 2 RM '+(V?'<b>'+esc((V.br||{}).rm||'not set')+'</b>':MK)+' · 3 Printout '+(V?'<b>'+esc((V.br||{}).prn||'not set')+'</b>':MK)+' · Order type in confirmations <select data-lm>'+['Limit','Market'].map(o=>'<option'+(C.lm===o?' selected':'')+'>'+o+'</option>').join('')+'</select><button data-act="reg">📁 Submission register</button><button data-act="send" class="apGo" style="margin-left:auto">📨 Send / print ticked</button></div>'+
    '<details class="pad"><summary><b>Audit report - 30 points</b> <small>('+C.ans.filter(Boolean).length+' / 30 answered · '+C.ans.filter(a=>a==='Non-complied').length+' non-complied)</small></summary><div class="sx"><table><tr><th>#</th><th>Point (broker\'s wording)</th><th>Complied / non-complied</th><th>Remarks</th></tr>'+ans+'</table></div></details>'+
    '<div class="sx"><table><tr><th>Sent on</th><th>Documents</th><th>Period</th><th>To</th><th>Result</th></tr>'+log+'</table></div>';
  const SH={audit:'Audit',ctcl:'CTCL',und:'Undertaking',tc:'Form',tcs:'Signed',sig:'Signed',bank:'Bank',demat:'Demat',voice:'Voice',visit:'Visitors',compl:'Complaints',photo:'Photos'};
  document.querySelectorAll('[data-rq]').forEach(c=>{ const ks=c.dataset.rq.split(','); c.innerHTML=ks.map(k=>{ const p=current(k), lb=ks.length>1?'<small>'+SH[k]+'</small> ':''; if(!p) return lb+'<span class="b n">Off</span>';
    const nf=C.evn[k+'|'+p.e]||0; return lb+(p.next?'<span class="b g">Sent</span>':(isUp(k)&&!nf?'<span class="b a">no file</span> ':'')+(p.due<=td?'<span class="b r">Due '+dmy(p.due)+'</span>':'<span class="b a">by '+dmy(p.due)+'</span>')); }).join('<br>'); });
}
function wire(){ const box=$('apBox'); if(!box) return;
  box.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const a=b.dataset.act;
    if(a==='unlock') return V?lock():unlock(); if(a==='edit') return edit(); if(a==='dl') return dl(); if(a==='imp') return imp(); if(a==='send') return review();
    if(a==='reg') return register(); if(b.dataset.up) return upload(b.dataset.up);
    if(b.dataset.pv) return preview(b.dataset.pv); if(b.dataset.ms) return markSent(b.dataset.ms); });
  box.addEventListener('change',e=>{ const t=e.target;
    if(t.dataset.e){ C.sch[t.dataset.e].e=t.value; push(false); } else if(t.dataset.d){ C.sch[t.dataset.d].d=Math.min(28,Math.max(1,+t.value||1)); push(false); }
    else if(t.dataset.a!=null){ C.ans[+t.dataset.a]=t.value; push(false); } else if(t.dataset.rm!=null){ C.rmk[+t.dataset.rm]=t.value.trim(); push(false); }
    else if(t.hasAttribute('data-lm')){ C.lm=t.value; push(false); } });
  ['click','keydown'].forEach(ev=>document.addEventListener(ev,()=>{ if(V) relock(); },{passive:true}));
  paint(); pull(); if(location.hash==='#s13') setTimeout(()=>$('s13').scrollIntoView(),300); }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',wire); else wire();
window.APF={current,dueList,lock};
})();
