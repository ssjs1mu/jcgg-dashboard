/* AP Compliance › Broker Filings (compliance.html §13)
   - Personal details (AP name, PAN, registration nos, addresses, phone, bank / demat a/c, broker name / address / e-mail, client names)
     are NEVER in this public page or its code. They live in an AES-GCM encrypted vault (PBKDF2-SHA256, password known only to the
     owner, never stored) kept on this device (jc_ap_vault) and in Drive as AP_vault.jcvault. Public view shows "🔒 in vault".
   - The four broker formats are filled automatically: AP Audit Report, List of CTCL, Undertaking / Declaration, Order / Trade
     Confirmations (built from the portfolio trades of the period, client codes; names only from the vault).
   - Schedule: each document has an interval and a send day; the backend e-mails the OWNER a reminder when one is due.
   - Nothing goes to the broker until the owner unlocks, sees the whole mail and every attachment filled in, and presses Approve & send. */
(function(){
const BE='https://script.google.com/macros/s/AKfycbzMp82oHzLzKpaE0LrnUqEGGot7jqSw9e9VA1QhJNOPV35vOIYcfIChFL5PCDuD2Ahi5Q/exec';
const $=id=>document.getElementById(id), esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ist=()=>new Date(Date.now()+19800000), todayS=()=>ist().toISOString().slice(0,10), dmy=s=>s?s.slice(8,10)+'-'+s.slice(5,7)+'-'+s.slice(0,4):'';
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DOCS=[{k:'audit',n:'AP Audit Report',f:'doc',e:'H',d:7},{k:'ctcl',n:'List of CTCL (NSE / BSE / MCX)',f:'xls',e:'H',d:7},{k:'und',n:'Undertaking / Declaration from AP',f:'doc',e:'Y',d:7},{k:'tc',n:'Order / Trade Confirmations',f:'xls',e:'M',d:5}];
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
    if(st>lt){ C=Object.assign(CFG0(),sc); try{ localStorage.setItem('jc_ap_cfg',JSON.stringify(C)); if(j.vault) localStorage.setItem('jc_ap_vault',j.vault); }catch(e){} }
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
const FA=[['name','AP name (as registered)'],['pan','PAN'],['nseReg','NSE AP registration no.'],['nseDt','NSE registration date','date'],['bseReg','BSE AP registration no.'],['bseDt','BSE registration date','date'],['mcxReg','MCX AP registration no.'],['mcxDt','MCX registration date','date'],['addr','Address of AP office','ta'],['pic','Person-in-charge'],['phone','Contact no. of person-in-charge'],['place','Place (for signature)']];
const FB=[['name','Broker (Trading Member) name'],['city','Broker city (for the undertaking)'],['addr','Broker address (audit report header)','ta'],['to','Compliance e-mail - To'],['cc','CC (optional, comma separated)']];
const GR={ctcl:{n:5,c:[['uid','User ID'],['seg','Segment'],['user','User name'],['loc','CTCL operating location address'],['res','Residential address'],['off','Office address'],['op','Actual CTCL operating person']]},
  bank:{n:6,c:[['bank','Bank name'],['br','Branch'],['ac','Account no.'],['rem','Remark']]},demat:{n:4,c:[['dp','DP name'],['dpid','DP ID'],['cid','Client ID'],['rem','Remark']]}};
function edit(){ if(!V) return unlock().then(ok=>ok&&edit());
  const inp=(g,f)=>{ const v=esc((V[g]||{})[f[0]]||''); return '<label class="apF"><span>'+f[1]+'</span>'+(f[2]==='ta'?'<textarea data-g="'+g+'" data-f="'+f[0]+'" rows="2">'+v+'</textarea>':'<input data-g="'+g+'" data-f="'+f[0]+'" type="'+(f[2]||'text')+'" value="'+v+'">')+'</label>'; };
  const grid=g=>{ const G=GR[g], R=V[g]||[]; let h='<div class="sx"><table class="apG"><tr>'+G.c.map(c=>'<th>'+c[1]+'</th>').join('')+'</tr>'; for(let i=0;i<G.n;i++) h+='<tr>'+G.c.map(c=>'<td><input data-r="'+g+'" data-i="'+i+'" data-f="'+c[0]+'" value="'+esc((R[i]||{})[c[0]]||'')+'"></td>').join('')+'</tr>'; return h+'</table></div>'; };
  const body='<div class="apNote">Kept only inside the encrypted vault. The public page never shows these.</div><h4>Authorised Person</h4><div class="apFs">'+FA.map(f=>inp('ap',f)).join('')+'</div>'+
    '<h4>Broker (Trading Member) &amp; compliance mail</h4><div class="apFs">'+FB.map(f=>inp('br',f)).join('')+'</div>'+
    '<h4>List of CTCL</h4>'+grid('ctcl')+'<h4>Bank accounts (undertaking)</h4>'+grid('bank')+'<h4>Demat accounts (undertaking)</h4>'+grid('demat')+
    '<h4>Client names for trade confirmations (optional)</h4><textarea data-names rows="3" placeholder="one per line:  CLIENTCODE = Name">'+esc(V.names||'')+'</textarea>';
  modal('🔐 AP vault - personal details',body,[['Cancel',c=>c()],['💾 Save (encrypted)',async(c,w)=>{
    w.querySelectorAll('[data-g]').forEach(i=>{ (V[i.dataset.g]=V[i.dataset.g]||{})[i.dataset.f]=i.value.trim(); });
    Object.keys(GR).forEach(g=>{ const R=[]; w.querySelectorAll('[data-r="'+g+'"]').forEach(i=>{ (R[+i.dataset.i]=R[+i.dataset.i]||{})[i.dataset.f]=i.value.trim(); }); V[g]=R.filter(r=>r&&Object.values(r).some(Boolean)); });
    V.names=w.querySelector('[data-names]').value; await store(); c(); toast('AP vault saved (encrypted)'); },'pri']]); }

/* ---------- documents ---------- */
const MK='<span class="apMk">🔒 in vault</span>';
const val=(show,v)=>show?esc(v||''):MK, valH=(show,v)=>show?esc(v||'').replace(/\n/g,'<br>'):MK;
const nm=(V,c)=>{ const m=String((V&&V.names)||'').split(/\n/).map(l=>l.split('=')).find(a=>a[0]&&a[0].trim().toUpperCase()===c); return m?m.slice(1).join('=').trim():''; };
function trades(p){ let T=[]; try{ T=(window.PF&&PF.tb?PF.tb().trades:[])||[]; }catch(e){}
  return T.filter(x=>x.d>=p.from&&x.d<=p.to&&!x.src&&!/^(DPO|TIN|TOUT|IPO)$/.test(x.tag||'')&&x.by!=='SELF'&&(x.side==='B'||x.side==='S')&&x.q>0); }
function build(k,show,p){ const A=(V&&V.ap)||{}, B=(V&&V.br)||{}, S=show;
  if(k==='audit') return '<p style="text-align:center;font-weight:bold;font-size:13pt;margin:0">'+val(S,B.name)+' - AP AUDIT REPORT</p><p style="text-align:center;margin:2px 0 10px">'+valH(S,B.addr)+'</p>'+
    '<table class="t"><tr><th style="width:40px">Sr. No.</th><th>PARTICULARS</th><th>REMARKS</th></tr>'+
    '<tr><td>1</td><td>AP Name / PAN NO.</td><td>'+val(S,A.name)+' - '+val(S,A.pan)+'</td></tr>'+
    '<tr><td>2.</td><td>AP Registration No. &amp; Date of Registration</td><td>NSE- '+val(S,A.nseReg)+' &nbsp; Date '+(S?dmy(A.nseDt):MK)+'<br>BSE- '+val(S,A.bseReg)+' &nbsp; Date '+(S?dmy(A.bseDt):MK)+'<br>MCX- '+val(S,A.mcxReg)+' &nbsp; Date '+(S?dmy(A.mcxDt):MK)+'</td></tr>'+
    '<tr><td>3.</td><td>Address of Authorized Person</td><td>'+valH(S,A.addr)+'</td></tr><tr><td>4.</td><td>Name of Person-in-charge</td><td>'+val(S,A.pic)+'</td></tr>'+
    '<tr><td>5.</td><td>Contact Number of Person- in- charge</td><td>'+val(S,A.phone)+'</td></tr><tr><td>6.</td><td>Audit Period</td><td>'+dmy(p.from)+' To '+dmy(p.to)+'</td></tr></table>'+
    '<p>Following points are verified as part of audit supervision and we confirm that information provided is true to the best of our knowledge</p>'+
    '<table class="t"><tr><th style="width:40px">Sr No</th><th>Particulars of Document</th><th style="width:110px">Complied / non-complied</th><th style="width:150px">Remarks (if any)</th></tr>'+
    PTS.map((t,i)=>'<tr><td>'+(i+1)+'</td><td>'+t+'</td><td>'+esc(C.ans[i]||'')+'</td><td>'+esc(C.rmk[i]||'')+'</td></tr>').join('')+'</table>'+
    '<p><br><br>Signature of Authorized Person</p><p>Name of Authorized Person :- '+val(S,A.name)+'</p><p>Place: '+val(S,A.place)+' &nbsp; &nbsp; Date: '+dmy(todayS())+'</p>';
  if(k==='ctcl'){ const R=(V&&V.ctcl)||[]; const rows=S?R:[{}];
    return '<table class="t"><tr><th colspan="8" style="text-align:center">LIST OF CTCL (NSE/BSE/MCX)</th></tr><tr><th>Sr. No.</th><th>USER ID</th><th>Segment</th><th>USER NAME</th><th>CTCL operating Location Address</th><th>Residentional Address</th><th>Officer Address</th><th>Actual CTCL Operating Person</th></tr>'+
      rows.map((r,i)=>'<tr><td>'+(i+1)+'</td>'+['uid','seg','user','loc','res','off','op'].map(f=>'<td>'+val(S,r[f])+'</td>').join('')+'</tr>').join('')+'</table>'+(S?'':'<p class="apNote">'+(R.length?'':'No terminal rows yet. ')+'Rows are filled from the vault.</p>'); }
  if(k==='und'){ const bn=S?esc(B.name||''):MK, tb=(rows,cols,h)=>'<table class="t"><tr>'+h.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+(S&&rows.length?rows:[{}]).map(r=>'<tr>'+cols.map(c=>'<td>'+val(S,r[c])+'</td>').join('')+'</tr>').join('')+'</table>';
    return '<p style="text-align:center;font-weight:bold;font-size:13pt">UNDERTAKING / DECLARATION</p><p>To,<br>'+bn+'<br>'+val(S,B.city)+'</p><p>Dear Sir,</p><p>I/ We hereby confirm following: -</p><ol>'+UND.map(t=>'<li style="margin-bottom:4px">'+esc(t).replace(/\{B\}/g,bn)+'</li>').join('')+'</ol>'+
      '<p><b>Bank Accounts</b></p>'+tb((V&&V.bank)||[],['bank','br','ac','rem'],['Bank Name','Branch','Account No.','Remark'])+'<p><b>Demat Accounts</b></p>'+tb((V&&V.demat)||[],['dp','dpid','cid','rem'],['DP Name','DP ID','Client ID','Remark'])+
      '<p><br>Yours sincerely,</p><p><br>Signature/s: ________________________________</p><p>Name/s: '+val(S,A.name)+'</p><p>(Name &amp; Signature of authorized person)<br>To be signed with Rubber Stamp in case of Proprietorship, Partnership, Corporate.</p><p>Date: '+dmy(todayS())+'</p>'; }
  if(k==='tc'){ const T=trades(p), G={}; T.forEach(x=>{ (G[x.c+'|'+x.d]=G[x.c+'|'+x.d]||[]).push(x); }); const keys=Object.keys(G).sort((a,b)=>a.split('|')[1].localeCompare(b.split('|')[1])||a.localeCompare(b));
    if(!keys.length) return '<p class="apNote">No client orders in the portfolio trades for '+esc(p.lab)+'.</p>';
    const list=S?keys:keys.slice(0,2);
    return list.map(g=>{ const [c,d]=g.split('|'), R=G[g];
      return '<table class="t" style="margin-bottom:14px"><tr><th colspan="12" style="text-align:left">'+val(S,B.name)+'</th></tr><tr><td colspan="12">Client Name :- '+(S?esc(nm(V,c)):MK)+' &nbsp; &nbsp; Client Code :- <b>'+esc(c)+'</b> &nbsp; &nbsp; Date :- '+dmy(d)+'</td></tr>'+
      '<tr><td colspan="12"><b>ORDER / TRADE CONFIRMATION</b><br>Dear Sir,<br>Kindly Place the following order in my above mentioned Code</td></tr>'+
      '<tr><th>Sr. No.</th><th>Script Details</th><th>Exchange</th><th>Segment</th><th>Expiry Date</th><th>Strike Price</th><th>Option Type</th><th>Quantity</th><th>Tentative Rate</th><th>Buy/Sell</th><th>Limit / Market</th><th>Order Time</th></tr>'+
      R.map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(x.sym)+'</td><td>'+(/^B/i.test(x.ex||'')?'BSE':'NSE')+'</td><td>CM</td><td>-</td><td>-</td><td>-</td><td style="text-align:right">'+x.q+'</td><td style="text-align:right">'+(+x.r).toFixed(2)+'</td><td>'+(x.side==='B'?'Buy':'Sell')+'</td><td>'+esc(C.lm)+'</td><td></td></tr>').join('')+
      '<tr><td colspan="12">I Undertake to honour all the obligations arising out the aforesaid transactions and shall be solely responsible for any losses incurred consequent to the same.<br><br>Signature of the Client</td></tr></table>'; }).join('')+
      (S?'':'<p class="apNote">Public view: first 2 of '+keys.length+' confirmations ('+T.length+' orders). All are filled when unlocked.</p>'); }
  return ''; }
const WORD=(t,b)=>'<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>'+t+'</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]--><style>@page{size:A4;margin:1.8cm}body{font:10.5pt Arial}table.t{border-collapse:collapse;width:100%}table.t td,table.t th{border:1px solid #000;padding:4px 6px;vertical-align:top;text-align:left}</style></head><body>'+b+'</body></html>';
const XLS=(t,b)=>'<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>'+t+'</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--><style>table.t{border-collapse:collapse}table.t td,table.t th{border:.5pt solid #000;padding:3px 6px;vertical-align:top;font:10pt Arial;mso-number-format:"\\@"}</style></head><body>'+b+'</body></html>';
function file(k,p){ const d=DOCS.find(x=>x.k===k), tag=p.st===1?MON[p.e%12]+'-'+Math.floor(p.e/12):p.from.slice(0,7)+'_to_'+p.to.slice(0,7), b=build(k,true,p);
  const base={audit:'AP_Audit_Report',ctcl:'List_of_CTCL',und:'Undertaking_Declaration_from_AP',tc:'Trade_Confirmation'}[k]+'_'+tag;
  return d.f==='doc'?{name:base+'.doc',mime:'application/msword',data:WORD(d.n,b)}:{name:base+'.xls',mime:'application/vnd.ms-excel',data:XLS('Sheet1',b)}; }

/* ---------- checks before sending ---------- */
function gaps(ks){ const o=[], A=(V&&V.ap)||{}, B=(V&&V.br)||{};
  if(!B.to) o.push('Broker compliance e-mail (To) is empty'); if(!B.name) o.push('Broker name is empty'); if(!A.name) o.push('AP name is empty');
  if(ks.includes('audit')){ if(!A.pan) o.push('PAN is empty'); if(!A.nseReg&&!A.bseReg) o.push('No AP registration number'); C.ans.forEach((a,i)=>{ if(!a) o.push('Audit point '+(i+1)+' has no answer'); }); }
  if(ks.includes('ctcl')&&!((V&&V.ctcl)||[]).length) o.push('List of CTCL has no rows');
  if(ks.includes('und')&&!((V&&V.bank)||[]).length) o.push('Undertaking has no bank account');
  return o; }

/* ---------- review → approve → send ---------- */
async function review(){ const ks=[...document.querySelectorAll('.apPick:checked')].map(i=>i.value); if(!ks.length) return toast('Tick at least one document',true);
  if(!(await unlock())) return; const P=Object.fromEntries(ks.map(k=>[k,current(k)])), A=V.ap||{}, B=V.br||{};
  const g=gaps(ks), files=ks.map(k=>file(k,P[k])), per=[...new Set(ks.map(k=>P[k].lab))].join(' / ');
  const subject='AP Compliance - '+(A.name||'')+(A.nseReg?' ('+A.nseReg+')':'')+' - '+ks.map(k=>DOCS.find(d=>d.k===k).n).join(', ')+' - '+per;
  const html='<p>Dear Sir / Madam,</p><p>Please find attached the following AP compliance documents:</p><table style="border-collapse:collapse;font:13px Arial">'+ks.map((k,i)=>'<tr><td style="border:1px solid #ccd;padding:4px 10px">'+(i+1)+'</td><td style="border:1px solid #ccd;padding:4px 10px">'+DOCS.find(d=>d.k===k).n+'</td><td style="border:1px solid #ccd;padding:4px 10px">'+esc(P[k].lab)+'</td><td style="border:1px solid #ccd;padding:4px 10px">'+esc(files[i].name)+'</td></tr>').join('')+'</table>'+
    '<p>Authorised Person: '+esc(A.name||'')+(A.nseReg?'<br>NSE AP Reg. No.: '+esc(A.nseReg):'')+(A.bseReg?'<br>BSE AP Reg. No.: '+esc(A.bseReg):'')+'</p><p>Regards,<br>'+esc(A.name||'')+'<br>'+esc(A.phone||'')+'</p>';
  const body='<table class="apKV"><tr><th>From</th><td>your Google account (a copy comes to you)</td></tr><tr><th>To</th><td>'+esc(B.to||'-')+'</td></tr><tr><th>CC</th><td>'+esc(B.cc||'-')+'</td></tr><tr><th>Subject</th><td>'+esc(subject)+'</td></tr><tr><th>Attachments</th><td>'+files.map(f=>esc(f.name)+' <small>('+Math.ceil(f.data.length/1024)+' KB)</small>').join('<br>')+'</td></tr></table>'+
    (g.length?'<div class="apErr"><b>Fix before sending:</b><ul>'+g.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>':'')+
    '<h4>Mail body</h4><div class="apDoc">'+html+'</div>'+ks.map((k,i)=>'<h4>📎 '+esc(files[i].name)+'</h4><div class="apDoc">'+build(k,true,P[k])+'</div>').join('');
  modal('📨 Review before sending - every detail as the broker will see it',body,[['Cancel',c=>c()],['✎ Edit details',c=>{ c(); edit(); }],['✓ Approve & send',async(c,w)=>{
    if(g.length) return toast('Fix the items in red first',true);
    const k=await key(); if(!k) return toast('Admin passcode needed to send',true);
    const bt=w.querySelector('.apMf .pri'); bt.disabled=true; bt.textContent='Sending…';
    try{ const j=await post({action:'ap_mail',key:k,approved:true,to:B.to,cc:B.cc||'',subject,html,files,from:A.name||''});
      const t=Date.now(), dom=String(B.to).split('@')[1]||''; ks.forEach(x=>C.sent.push({k:x,e:P[x].e,lab:P[x].lab,t}));
      C.log.unshift({t,docs:ks,per,to:'@'+dom,ok:true}); C.log=C.log.slice(0,60); await push(false); c(); toast('Sent to the broker - a copy is in your mailbox'); }
    catch(e){ bt.disabled=false; bt.textContent='✓ Approve & send'; C.log.unshift({t:Date.now(),docs:ks,per,ok:false,err:e.message}); saveLocal(); paint();
      toast(/send_mail|permission|authoriz/i.test(e.message)?'Mail permission not granted yet in Apps Script - see note on the page':'Not sent: '+e.message,true); } },'pri']]); }
function preview(k){ const p=current(k); if(!p) return toast('This document is switched off',true); const S=!!V;
  modal('👁 '+DOCS.find(d=>d.k===k).n+' · '+p.lab+(S?'':' · public view'),'<div class="apDoc">'+build(k,S,p)+'</div>',[['Close',c=>c()]].concat(S?[]:[['🔓 Unlock to see all',async c=>{ c(); if(await unlock()) preview(k); },'pri']])); }
async function markSent(k){ const p=current(k); if(!p||p.next) return; const ok=await ask('Record "'+DOCS.find(d=>d.k===k).n+'" for '+p.lab+' as already sent to the broker (outside the app)?  Type YES:',{title:'Mark as sent',ok:'Record'});
  if(String(ok||'').trim().toUpperCase()!=='YES') return; C.sent.push({k,e:p.e,lab:p.lab,t:Date.now(),manual:true}); C.log.unshift({t:Date.now(),docs:[k],per:p.lab,ok:true,manual:true}); push(false); }

/* ---------- vault file download / import ---------- */
function dl(){ const s=vaultStr(); if(!s) return toast('No vault yet',true); const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([s],{type:'text/plain'})); a.download='AP_vault.jcvault'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); }
function imp(){ const i=document.createElement('input'); i.type='file'; i.accept='.jcvault,.txt'; i.onchange=async()=>{ const s=(await i.files[0].text()).trim(); if(!/^JCV1\./.test(s)) return toast('Not an AP vault file',true);
  const p=await ask('Password of this vault file:',{title:'🔐 Import AP vault',pw:true,ok:'Import'}); if(!p) return; try{ V=await unseal(s,p); PW=p; localStorage.setItem('jc_ap_vault',s); relock(); push(true); toast('Vault imported'); }catch(e){ toast('Wrong password for this file',true); } }; i.click(); }

/* ---------- page ---------- */
function paint(){ const box=$('apBox'); if(!box) return; const has=!!vaultStr(), td=todayS();
  const st=has?(V?'<b style="color:#1f8a5b">🔓 Unlocked</b> <small>(locks after 15 min)</small>':'<b style="color:#9a6a00">🔒 Locked</b>'):'<b style="color:#c0392b">Not set up</b>';
  const rows=DOCS.map(d=>{ const s=C.sch[d.k], p=current(d.k), last=C.sent.filter(x=>x.k===d.k).sort((a,b)=>b.t-a.t)[0];
    const stat=!p?'<span class="b n">Off</span>':p.next?'<span class="b g">Sent</span> <small>next due '+dmy(p.due)+'</small>':p.due<=td?'<span class="b r">Due '+dmy(p.due)+'</span>':'<span class="b a">Upcoming '+dmy(p.due)+'</span>';
    return '<tr><td><input type="checkbox" class="apPick" value="'+d.k+'"'+(p&&!p.next&&p.due<=td?' checked':'')+(p?'':' disabled')+'></td><td><b>'+d.n+'</b> <small>.'+d.f+'</small></td>'+
      '<td><select data-e="'+d.k+'">'+Object.keys(EVN).map(e=>'<option value="'+e+'"'+(s.e===e?' selected':'')+'>'+EVN[e]+'</option>').join('')+'</select></td>'+
      '<td><input data-d="'+d.k+'" type="number" min="1" max="28" value="'+(+s.d||1)+'" style="width:52px"> <small>of next month</small></td>'+
      '<td>'+(p?esc(p.lab):'-')+'</td><td>'+stat+'</td><td>'+(last?dmy(new Date(last.t+19800000).toISOString().slice(0,10))+(last.manual?' <small>(marked)</small>':''):'-')+'</td>'+
      '<td style="white-space:nowrap"><button data-pv="'+d.k+'">👁 Preview</button>'+(p&&!p.next?' <button data-ms="'+d.k+'" title="Record as already sent outside the app">✓ Mark sent</button>':'')+'</td></tr>'; }).join('');
  const ans=PTS.map((t,i)=>'<tr><td class="n">'+(i+1)+'</td><td>'+t+'</td><td><select data-a="'+i+'"'+(C.ans[i]?'':' class="apNeed"')+'>'+['','Complied','Non-complied','N.A.'].map(o=>'<option'+(C.ans[i]===o?' selected':'')+'>'+o+'</option>').join('')+'</select></td><td><input data-rm="'+i+'" value="'+esc(C.rmk[i]||'')+'" placeholder="remarks"></td></tr>').join('');
  const log=C.log.length?C.log.slice(0,12).map(l=>'<tr><td>'+new Date(l.t).toLocaleString('en-IN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})+'</td><td>'+l.docs.map(k=>(DOCS.find(d=>d.k===k)||{n:k}).n).join(', ')+'</td><td>'+esc(l.per||'')+'</td><td>'+(l.manual?'marked sent':esc(l.to||''))+'</td><td>'+(l.ok?'<span class="b g">OK</span>':'<span class="b r">Failed</span> <small>'+esc(l.err||'')+'</small>')+'</td></tr>').join(''):'<tr><td colspan="5" style="color:#677489">Nothing sent yet.</td></tr>';
  box.innerHTML='<div class="bar">Vault: '+st+'<button data-act="unlock">'+(V?'🔒 Lock':'🔓 Unlock')+'</button><button data-act="edit">✎ Personal details</button><button data-act="dl" title="Encrypted file - useless without the password">⬇ Vault file</button><button data-act="imp">⬆ Import file</button><span id="apSync" style="margin-left:auto;font-size:11px;color:'+(SYNC[1]?'#c0392b':'#677489')+'">'+esc(SYNC[0]||(akey()?'':'☁ Drive copy needs the admin passcode'))+'</span></div>'+
    '<div class="sx"><table><tr><th></th><th>Document (broker format)</th><th>Interval</th><th>Send on day</th><th>Period</th><th>Status</th><th>Last sent</th><th></th></tr>'+rows+'</table></div>'+
    '<div class="bar">Mail to broker compliance: '+(V?'<b>'+esc((V.br||{}).to||'not set')+'</b>':MK)+' · Order type in confirmations <select data-lm>'+['Limit','Market'].map(o=>'<option'+(C.lm===o?' selected':'')+'>'+o+'</option>').join('')+'</select><button data-act="send" class="apGo" style="margin-left:auto">📨 Review &amp; send ticked</button></div>'+
    '<details class="pad"><summary><b>Audit report - 30 points</b> <small>('+C.ans.filter(Boolean).length+' / 30 answered · '+C.ans.filter(a=>a==='Non-complied').length+' non-complied)</small></summary><div class="sx"><table><tr><th>#</th><th>Point (broker\'s wording)</th><th>Complied / non-complied</th><th>Remarks</th></tr>'+ans+'</table></div></details>'+
    '<div class="sx"><table><tr><th>Sent on</th><th>Documents</th><th>Period</th><th>To</th><th>Result</th></tr>'+log+'</table></div>';
}
function wire(){ const box=$('apBox'); if(!box) return;
  box.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const a=b.dataset.act;
    if(a==='unlock') return V?lock():unlock(); if(a==='edit') return edit(); if(a==='dl') return dl(); if(a==='imp') return imp(); if(a==='send') return review();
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
