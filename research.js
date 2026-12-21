/* Joshi's Corner - THE STOCK RESEARCH REPORT (single place for every stock report; the Stock Analyst's report buttons open this page).
   v3 (15 Dec 2026): "Kya Lagta Hai?" house view on top = four client cards (Day Trader, Swing Trader 1-4 weeks, Short-Term Investor 1-3 months,
   Long-Term Investor 1-3 years) with action, buy zone, stop, two targets with % and time, confidence and what would change the view; share as a
   Trader / Investor / Full A4 PDF or a WhatsApp message in English / Hindi / Bengali. Sections below give the reasoning for each card.
   Rules added: no chasing (after a big move near the day's extreme only a dip zone or a breakout trigger), no intraday call while the 5-minute data is
   missing, intraday targets capped near 1.2 ATR, long term as a 3-part accumulation with a weekly-close floor, NSE-filed quarterly results first,
   promoter only from the NSE filing.
   Earlier notes:
   Four tables, top to bottom:
     ① INTRADAY   live call (pivots, CPR, VWAP, 15-min opening range, O=H / O=L, 5-min EMA / RSI, volume pace, prev-day H / L, NIFTY, first call, F&O)
                  + F&O block: in F&O or not, lot, current / next month futures, premium / discount to cash, OI and change, rollover, PCR, call / put walls
     ② COMPANY    business, management, key fundamentals, shareholding (promoter / FII / DII / MF / retail, QoQ), pledge, quarterly results, peers
     ③ SHORT TERM Trading Call Standard on daily bars, EMA 20 / 50, MACD, RSI, Supertrend, 20-day breakout, delivery, F&O build-up, sector flow, weekly pivots, accumulation signals with back-tested edge
     ④ LONG TERM  Trading Call Standard on weekly bars, 200-DMA, 50 / 200 cross, monthly pivots, last quarters' results, growth, quality, promoter / pledge, institutions, analyst target, 52-week position
   Noise filter: every strategy votes +1 / -1 / 0 with a weight (stronger, back-tested rules weigh more). The weighted consensus decides the side.
   Shown = strategies that AGREE with the consensus (best first) + strong ones that stand AGAINST it (as a warning). Weak disagreeing and silent
   strategies are counted as filtered noise. No consensus = no call at CMP, only conditional levels. F&O against = no call (Buzzer rule, 10 Dec 2026).
   Data: same free feeds as the rest of the page (Yahoo through the Apps Script backend, NSE files collected by GitHub Actions). Nothing is invented:
   a block whose data is missing says so. */
(function(g){
  if(g.JRR) return;
  const GH='https://raw.githubusercontent.com/ssjs1mu/jcgg-dashboard/', SA='https://raw.githubusercontent.com/ssjs1mu/jc-stock-analyst/main/data/';
  const D={}, SH={t:0};
  const J=u=>fetch(u).then(r=>r.ok?r.json():null).catch(()=>null);
  const num=v=>v!=null&&isFinite(v);
  const cls=v=>v>0?'up':v<0?'dn':'';
  const pctS=v=>num(v)?(v>=0?'+':'')+v.toFixed(2)+'%':'–';
  const tick=x=>Math.round(x*20)/20;

  /* ---------- shared files (cached; fno every 10 min, the rest hourly) ---------- */
  async function shared(){ const now=Date.now(); if(SH.t&&now-SH.t<600000) return SH; SH.t=now; const h=Math.floor(now/3600000), m=Math.floor(now/600000);
    const [fno,acc,wts,ss,con]=await Promise.all([J(GH+'nextcalls/fno.json?x='+m),SH.acc&&now-SH.at<3600000?SH.acc:J(SA+'accum.json?x='+h),SH.wts?SH.wts:J(SA+'weights.json?x='+h),J(SA+'stock_stats.json?x='+h),SH.con?SH.con:J(SA+'constituents.json?x='+h)]);
    Object.assign(SH,{fno:fno||SH.fno,acc:acc||SH.acc,wts:wts||SH.wts,ss:ss||SH.ss,con:con||SH.con,at:now});
    if(mktOpen()&&(!SH.lt||now-SH.lt>300000)){ SH.lt=now; try{ const j=await (await fetch(BACKEND+'?action=fno_live')).json(); SH.live=j&&j.at&&now-new Date(j.at).getTime()<1200000?j:null; }catch(e){} }
    return SH; }

  /* ---------- per stock: 5-minute bars (live), peers, NIFTY ---------- */
  const NIF={t:0,B:null};
  const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
  const rowsOf=x=>Array.isArray(x)?x:x&&Array.isArray(x.data)?x.data:[], pickF=(r,...ks)=>{ for(const k of ks) if(r[k]!=null&&r[k]!==''&&r[k]!=='-') return r[k]; return null; }, numOf=v=>{ const x=parseFloat(String(v==null?'':v).replace(/,/g,'')); return isFinite(x)?x:null; };
  function isoOf(v){ if(!v) return null; const t=String(v).trim(); let m=t.match(/^(\d{4})-(\d{2})-(\d{2})/); if(m) return m[1]+'-'+m[2]+'-'+m[3]; m=t.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/); if(m) return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
    m=t.match(/^(\d{1,2})[-\s]([A-Za-z]{3})[A-Za-z]*[-\s](\d{4})/); return m&&MON[m[2].toLowerCase()]?m[3]+'-'+String(MON[m[2].toLowerCase()]).padStart(2,'0')+'-'+m[1].padStart(2,'0'):null; }
  /* NSE bundle from the backend (action=nse): filed quarterly results (₹ lakh -> ₹), board meetings for results, promoter holding */
  function parseNse(j){ if(!j) return null; const by={};
    rowsOf(j.resQ).forEach(r=>{ const to=isoOf(pickF(r,'toDate','re_to_dt','to_date')), fr=isoOf(pickF(r,'fromDate','re_from_dt','from_date')); if(!to||!fr) return; if((Date.parse(to)-Date.parse(fr))/864e5>110) return;
      const ct=String(pickF(r,'consolidated','re_consolidated')||''), cons=/consolidated/i.test(ct)&&!/non/i.test(ct), x={to,cons,rev:numOf(pickF(r,'income','re_net_sale','re_total_inc','totalIncome')),pat:numOf(pickF(r,'proLossAftTax','reProLossAftTax','re_pro_loss_aft_tax','netProfit'))};
      const c=by[to]; if(!c||(x.cons&&!c.cons)) by[to]=x; });
    const q=Object.values(by).filter(x=>num(x.rev)||num(x.pat)).sort((a,b)=>a.to<b.to?-1:1).map(x=>({to:x.to,rev:num(x.rev)?x.rev*1e5:null,pat:num(x.pat)?x.pat*1e5:null,cons:x.cons}));
    const td=todayS(), meet=rowsOf(j.meetings).map(r=>{ const d=isoOf(pickF(r,'bm_date','date','meetingDate')), t=(pickF(r,'bm_purpose','purpose')||'')+' '+(pickF(r,'bm_desc','desc')||''); return d&&/result/i.test(t)?d:null; }).filter(d=>d&&d>=td).sort();
    return {q,meet}; }
  g.JRR={ load, html, D, ready:(sym,ys)=>{ const X=D[sym+'|'+(ys||S.ys)]; return !!(X&&X.full); }, last:null };
  async function load(sym,ys){ const k=sym+'|'+ys, X=D[k]=D[k]||{sym,ys}, now=Date.now(), live=mktOpen();
    if(X.busy) return; const need5=!X.t5||(live&&now-X.t5>180000)||(!live&&now-X.t5>1800000)||(live&&!(X.m5&&X.m5.length>=3)&&now-X.t5>30000), needP=!X.tp||now-X.tp>(live?600000:3600000);
    const needN=/\.NS$/.test(ys)&&!X.nseT, needI=!NIF.B||now-NIF.t>3600000;
    if(!need5&&!needP&&!needN&&!needI&&SH.t&&now-SH.t<600000) return; X.busy=1;
    try{
      const jobs=[shared()];
      if(needN){ X.nseT=now; const nj=be('action=nse&symbol='+encodeURIComponent(sym)).then(j=>{ X.nse=parseNse(j); if(S.sym===sym&&X.full) paint(); }).catch(()=>{});
        jobs.push(Promise.race([nj,new Promise(r=>setTimeout(r,12000))])); }   /* NSE can be slow: the report does not wait more than 12 s; late results repaint */
      if(needI) jobs.push(daily('^NSEI').then(d=>{ if(d&&d.B&&d.B.length) NIF.B=d.B; NIF.t=now; }).catch(()=>{ NIF.t=now; }));
      if(need5) jobs.push(be('action=fetch&url='+encodeURIComponent('https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(ys)+'?range=1d&interval=5m&includePrePost=false')).then(j=>{ const x=j&&j.chart&&j.chart.result&&j.chart.result[0], q=x&&x.indicators&&x.indicators.quote&&x.indicators.quote[0]; X.t5=now;
        X.m5=x&&q?(x.timestamp||[]).map((t,i)=>({t,o:q.open[i],h:q.high[i],l:q.low[i],c:q.close[i],v:q.volume[i]||0})).filter(b=>b.c>0&&b.h>0):null; }).catch(()=>{ X.t5=now; }));
      if(needP) jobs.push((async()=>{ X.tp=now;
        if(!X.recs){ try{ const j=await be('action=fetch&url='+encodeURIComponent('https://query1.finance.yahoo.com/v6/finance/recommendationsbysymbol/'+encodeURIComponent(ys)));
          const suf=ys.slice(ys.lastIndexOf('.')); X.recs=(((j&&j.finance&&j.finance.result&&j.finance.result[0])||{}).recommendedSymbols||[]).map(r=>r.symbol).filter(s=>s&&s.endsWith(suf)&&s!==ys).slice(0,6); }catch(e){ X.recs=[]; } }
        await shared(); X.peers=peerSet(sym,X.recs||[]);
        const syms=X.peers.map(p=>p+'.NS').concat(['^NSEI']).join(',');
        const [lq,qs]=await Promise.all([be('action=liveq&symbols='+encodeURIComponent(syms)).catch(()=>null),X.qst?Promise.resolve(null):be('action=qstat&symbols='+encodeURIComponent([sym].concat(X.peers).map(p=>p+'.NS').join(','))).catch(()=>null)]);
        X.pq=(lq&&lq.q)||X.pq||{}; if(qs&&qs.q) X.qst=qs.q; })());
      const tot=jobs.length; let dn=0; const tr=()=>{ dn++; if(!X.full&&S.sym===sym&&g.jcTree) try{ g.jcTree.set(55+dn/tot*43,'Collecting live data · '+dn+' of '+tot); }catch(e){} };
      jobs.forEach(j=>Promise.resolve(j).then(tr,tr));
      await Promise.all(jobs.map(j=>Promise.resolve(j).catch(()=>{})));
    }finally{ X.busy=0; }
    const was=X.full; X.full=1;
    if(S.sym===sym){ paint(); if(!was&&g.jcTree) try{ g.jcTree.done('Report ready'); }catch(e){} } }

  /* peers: Yahoo's similar names on NSE first, topped up from the same NSE sector (nearest free-float size) */
  /* peers: members of the most specific NSE sector index the stock belongs to (nearest in free-float size), then Yahoo's similar names on NSE */
  const SECIX=[['NIFTY_PVT_BANK.NS','Private banks'],['^CNXPSUBANK','PSU banks'],['^NSEBANK','Banks'],['^CNXIT','IT'],['^CNXPHARMA','Pharma'],['^CNXAUTO','Auto'],['^CNXFMCG','FMCG'],['^CNXMETAL','Metals'],['^CNXREALTY','Realty'],['^CNXMEDIA','Media'],['NIFTY_OIL_AND_GAS.NS','Oil & gas'],['NIFTY_HEALTHCARE.NS','Healthcare'],['NIFTY_CONSR_DURBL.NS','Consumer durables'],['NIFTY_IND_DEFENCE.NS','Defence'],['^CNXENERGY','Energy'],['^CNXFIN','Financial services'],['NIFTY_IND_DIGITAL.NS','Digital'],['^CNXINFRA','Infrastructure'],['^CNXCMDT','Commodities'],['^CNXCONSUM','Consumption'],['^CNXSERVICE','Services'],['^CNXPSE','PSE'],['^CNXMNC','MNC']];
  function peerSet(sym,recs){ const W=(SH.wts&&SH.wts.w)||{}, I=(SH.con&&SH.con.idx)||{}, w0=W[sym]||0, out=[];
    const ix=SECIX.find(x=>(I[x[0]]||[]).includes(sym)); SH.pbas=SH.pbas||{};
    if(ix) (I[ix[0]]||[]).filter(s=>s!==sym).sort((a,b)=>Math.abs(Math.log((W[a]||1)/(w0||1)))-Math.abs(Math.log((W[b]||1)/(w0||1)))).slice(0,5).forEach(s=>out.push(s));
    if(out.length<3) recs.map(s=>s.replace(/\.(NS|BO)$/,'')).filter(s=>s!==sym&&!out.includes(s)).forEach(s=>out.push(s));
    SH.pbas[sym]=ix?'Nifty '+ix[1]+' index peers, nearest in size':'similar names on NSE (stock not in a sector index)';
    return out.slice(0,6); }

  /* ---------- indicators ---------- */
  const emaA=(a,n)=>{ const k=2/(n+1), o=[]; let e=null; a.forEach(x=>{ e=e==null?x:x*k+e*(1-k); o.push(e); }); return o; };
  function rsiA(c,n){ n=n||14; if(c.length<n+2) return null; let G=0,L=0; for(let i=1;i<=n;i++){ const d=c[i]-c[i-1]; if(d>0) G+=d; else L-=d; } G/=n; L/=n;
    for(let i=n+1;i<c.length;i++){ const d=c[i]-c[i-1]; G=(G*(n-1)+Math.max(d,0))/n; L=(L*(n-1)+Math.max(-d,0))/n; } return L===0?100:100-100/(1+G/L); }
  function atrA(B,n){ let a=null; for(let i=1;i<B.length;i++){ const t=Math.max(B[i].h-B[i].l,Math.abs(B[i].h-B[i-1].c),Math.abs(B[i].l-B[i-1].c)); a=a==null?t:(a*(n-1)+t)/n; } return a; }
  function superT(B,n,m){ if(B.length<n+5) return null; let up=null,dn=null,dir=1,a=null;
    for(let i=1;i<B.length;i++){ const t=Math.max(B[i].h-B[i].l,Math.abs(B[i].h-B[i-1].c),Math.abs(B[i].l-B[i-1].c)); a=a==null?t:(a*(n-1)+t)/n; const mid=(B[i].h+B[i].l)/2, u=mid-m*a, d=mid+m*a;
      up=up==null||B[i-1].c<up?u:Math.max(u,up); dn=dn==null||B[i-1].c>dn?d:Math.min(d,dn); if(B[i].c>dn) dir=1; else if(B[i].c<up) dir=-1; }
    return {dir,line:dir>0?up:dn}; }

  /* ---------- strategy votes -> consensus, kept / against / noise ---------- */
  const V=(name,v,w,val,read)=>({name,v:v>0?1:v<0?-1:0,w,val:val==null?'–':val,read:read||''});
  function consensus(L){ const act=L.filter(x=>x.ok!==false&&x.val!=='–'||x.v); let sw=0,s=0; act.forEach(x=>{ sw+=x.w; s+=x.w*x.v; }); const c=sw?s/sw:0, sd=c>0?1:c<0?-1:0;
    const kept=L.filter(x=>x.v&&x.v===sd).sort((a,b)=>b.w-a.w), against=L.filter(x=>x.v&&x.v!==sd&&x.w>=1.5).sort((a,b)=>b.w-a.w), noise=L.filter(x=>!kept.includes(x)&&!against.includes(x));
    return {c,sd,kept,against,noise,n:L.length}; }
  const sideOf=(c,th)=>c>=th?'BUY':c<=-th?'SELL':'WAIT';

  /* ---------- "Kya Lagta Hai?" cards: one structure, shown on screen, printed and sent on WhatsApp in three languages ---------- */
  const TX={
    en:{name:'English',k:{day:'Day trader · today',swing:'Swing trader · 1–4 weeks',pos:'Short-term investor · 1–3 months',long:'Long-term investor · 1–3 years'},
      v:{buy:'Buy',dip:'Buy on dip',brk:'Buy on breakout',chase:"Don't chase · buy on dip",wait:'Wait for trigger',sell:'Sell / short',exit:'Avoid · exit longs',avoid:'Avoid fresh buying',acc3:'Accumulate in 3 parts',hold:'Hold · add on dips',data:'Data loading · no call yet'},
      z:{at:'Buy at',zone:'Buy zone',above:'Buy above',below:'Sell below',parts:'Buy in parts at',reenter:'Re-enter above',none:'—'},
      stop:'Stop',ex:'Exit below',fl:'Floor',tg:'Targets',time:'Time',conf:'Confidence',chg:'View changes if',cl:{m5:'5-min close',d:'daily close',w:'weekly close'},cf:{H:'High',M:'Medium',L:'Low'},
      u:{d:'exit by 15:15',w:'weeks',m:'months',y:'year'},cw:(d,x)=>'a close '+(d>0?'above ':'below ')+x,disc:'Rule-based research for information; not a personal recommendation. Markets carry risk.',hd:'Kya lagta hai?'},
    hi:{name:'हिंदी',k:{day:'इंट्राडे ट्रेडर · आज',swing:'स्विंग ट्रेडर · 1–4 हफ्ते',pos:'शॉर्ट-टर्म निवेशक · 1–3 महीने',long:'लॉन्ग-टर्म निवेशक · 1–3 साल'},
      v:{buy:'खरीदें',dip:'गिरावट पर खरीदें',brk:'ब्रेकआउट पर खरीदें',chase:'ऊपर पीछा न करें · गिरावट पर खरीदें',wait:'ट्रिगर का इंतज़ार करें',sell:'बेचें / शॉर्ट',exit:'बचें · लॉन्ग से निकलें',avoid:'नई खरीद से बचें',acc3:'3 हिस्सों में जमा करें',hold:'होल्ड करें · गिरावट पर जोड़ें',data:'डेटा आ रहा है · अभी कॉल नहीं'},
      z:{at:'खरीद भाव',zone:'खरीद ज़ोन',above:'इसके ऊपर खरीदें',below:'इसके नीचे बेचें',parts:'हिस्सों में खरीदें',reenter:'फिर से खरीदें ऊपर',none:'—'},
      stop:'स्टॉप लॉस',ex:'इसके नीचे निकलें',fl:'फ्लोर',tg:'टारगेट',time:'समय',conf:'भरोसा',chg:'राय बदलेगी अगर',cl:{m5:'5-मिनट क्लोज़',d:'दैनिक क्लोज़',w:'साप्ताहिक क्लोज़'},cf:{H:'ऊँचा',M:'मध्यम',L:'कम'},
      u:{d:'15:15 तक निकलें',w:'हफ्ते',m:'महीने',y:'साल'},cw:(d,x)=>x+(d>0?' के ऊपर':' के नीचे')+' बंद हो',disc:'नियम-आधारित रिसर्च, केवल जानकारी हेतु; व्यक्तिगत सलाह नहीं। बाज़ार जोखिम के अधीन है।',hd:'क्या लगता है?'},
    bn:{name:'বাংলা',k:{day:'ইন্ট্রাডে ট্রেডার · আজ',swing:'সুইং ট্রেডার · ১–৪ সপ্তাহ',pos:'স্বল্পমেয়াদি বিনিয়োগকারী · ১–৩ মাস',long:'দীর্ঘমেয়াদি বিনিয়োগকারী · ১–৩ বছর'},
      v:{buy:'কিনুন',dip:'পতনে কিনুন',brk:'ব্রেকআউটে কিনুন',chase:'পিছু ধাওয়া নয় · পতনে কিনুন',wait:'ট্রিগারের অপেক্ষা করুন',sell:'বিক্রি / শর্ট',exit:'এড়িয়ে চলুন · লং থেকে বেরোন',avoid:'নতুন কেনা এড়িয়ে চলুন',acc3:'৩ ভাগে জমান',hold:'ধরে রাখুন · পতনে যোগ করুন',data:'ডেটা আসছে · এখনই কল নয়'},
      z:{at:'কেনার দাম',zone:'কেনার জোন',above:'এর উপরে কিনুন',below:'এর নিচে বিক্রি',parts:'ভাগে কিনুন',reenter:'আবার কিনুন উপরে',none:'—'},
      stop:'স্টপ লস',ex:'এর নিচে বেরোন',fl:'ফ্লোর',tg:'টার্গেট',time:'সময়',conf:'আস্থা',chg:'মত বদলাবে যদি',cl:{m5:'৫-মিনিট ক্লোজ',d:'দৈনিক ক্লোজ',w:'সাপ্তাহিক ক্লোজ'},cf:{H:'উচ্চ',M:'মাঝারি',L:'কম'},
      u:{d:'১৫:১৫-এর মধ্যে বেরোন',w:'সপ্তাহ',m:'মাস',y:'বছর'},cw:(d,x)=>x+(d>0?'-এর উপরে':'-এর নিচে')+' বন্ধ হলে',disc:'নিয়মভিত্তিক গবেষণা, শুধু তথ্যের জন্য; ব্যক্তিগত পরামর্শ নয়। বাজারে ঝুঁকি আছে।',hd:'কী মনে হয়?'}};
  const AUD={day:'t',swing:'t',pos:'i',long:'i'}, ICO={day:'⚡',swing:'🌊',pos:'📈',long:'🏛'};
  const vCls=c=>/^(buy|dip|brk|chase|acc3)$/.test(c)?'B':/^(sell|exit|avoid)$/.test(c)?'S':'W';
  const sLab=(c,L)=>/^(exit|avoid)$/.test(c.code)?L.ex:c.k==='long'?L.fl:L.stop;
  const tTxt=(t,L)=>t?(t.u==='d'?L.u.d:t.n+' '+L.u[t.u]):'';
  function cardHtml(c){ const L=TX.en; return `<div class="jKc ${vCls(c.code)}" data-aud="${AUD[c.k]}"><div class="jKt"><span>${ICO[c.k]} ${L.k[c.k]}</span><em>${L.conf} ${L.cf[c.conf]||'–'}</em></div>
    <b class="jKv">${L.v[c.code]||c.code}</b>
    <table class="jKg"><tr><td>${L.z[c.zl]||''}</td><td>${esc(c.zone||'–')}${c.zc?' <small>'+L.cl[c.zc]+'</small>':''}</td></tr><tr><td>${sLab(c,L)}</td><td>${num(c.stop)?fx(c.stop)+' <small>'+L.cl[c.sn]+' · '+pctS(pct(c.stop,c.ref||S.cmp))+'</small>':'–'}</td></tr>
     <tr><td>${L.tg}</td><td>${(c.t||[]).filter(num).map(x=>fx(x)+' <small>'+pctS(pct(x,c.ref||S.cmp))+'</small>').join(' · ')||'–'}</td></tr><tr><td>${L.time}</td><td>${tTxt(c.time,L)||'–'}</td></tr></table>
    <div class="jKw">${L.chg}: ${c.chgL!=null?L.cw(c.chgDir,fx(c.chgL)):'–'}</div></div>`; }
  function shareText(aud,lang){ const J=g.JRR.last; if(!J) return ''; const L=TX[lang]||TX.en, C=J.cards.filter(c=>aud==='a'||AUD[c.k]===aud);
    const ln=['*Joshi\'s Corner · '+J.sym+'*  ('+J.name+')','CMP ₹'+fx(J.cmp)+(num(J.chg)?' ('+pctS(J.chg)+')':'')+' · '+J.stamp+' IST','*'+L.hd+'*',''];
    C.forEach(c=>{ ln.push(ICO[c.k]+' *'+L.k[c.k]+'* — '+(L.v[c.code]||c.code)); if(c.zone&&c.zone!=='–') ln.push('   '+(L.z[c.zl]||'')+': '+c.zone+(c.zc?' ('+L.cl[c.zc]+')':''));
      if(num(c.stop)) ln.push('   '+sLab(c,L)+': '+fx(c.stop)+' ('+L.cl[c.sn]+')'); const tt=(c.t||[]).filter(num); if(tt.length) ln.push('   '+L.tg+': '+tt.map(x=>fx(x)+' ('+pctS(pct(x,c.ref||J.cmp))+')').join(' · '));
      if(c.time) ln.push('   '+L.time+': '+tTxt(c.time,L)+' · '+L.conf+': '+(L.cf[c.conf]||'–')); if(c.chgL!=null) ln.push('   '+L.chg+': '+L.cw(c.chgDir,fx(c.chgL))); ln.push(''); });
    ln.push('_'+L.disc+'_'); return ln.join('\n'); }
  g.JRR.share=shareText;
  document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-wa]'); if(!b) return; const lang=(document.getElementById('jLang')||{}).value||'en', t=shareText(b.dataset.wa,lang); if(!t) return;
    if(b.dataset.copy){ (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>{ b.textContent='✔ Copied'; setTimeout(()=>{ b.textContent=b.dataset.lab; },1500); },()=>{ prompt('Copy the message:',t); }); return; }
    window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank','noopener'); });

  /* ---------- small graphics ---------- */
  function gauge(c,lab){ const p=Math.round(Math.abs(c)*100), col=c>0.05?'#10b981':c<-0.05?'#f43f5e':'#f59e0b', deg=Math.min(100,p)*3.6;
    return `<div class="jgA" title="weighted agreement of the strategies"><div class="jgR" style="background:conic-gradient(${col} ${deg}deg,#e7ebf3 0)"><div><b style="color:${col}">${c>0.05?'▲':c<-0.05?'▼':'◆'} ${p}%</b><small>${lab}</small></div></div></div>`; }
  function ladder(cl,cmp){ if(!cl||!num(cl.en)||!num(cl.sl)||!cl.t||!num(cl.t[2])) return ''; const d=cl.side.startsWith('SELL')?-1:1, pts=[['SL',cl.sl,'#f43f5e'],['Entry',cl.en,'#3b82f6'],['T1',cl.t[0],'#34d399'],['T2',cl.t[1],'#10b981'],['T3',cl.t[2],'#047857']];
    const vs=pts.map(p=>p[1]).concat(num(cmp)?[cmp]:[]), lo=Math.min(...vs), hi=Math.max(...vs), rg=hi-lo||1, X=v=>((d>0?v-lo:hi-v)/rg*92+4).toFixed(1);
    return `<div class="jLd"><i class="jLt"></i>${pts.map(p=>`<span class="jLm" style="left:${X(p[1])}%;--c:${p[2]}"><em>${p[0]}</em><b>${fx(p[1])}</b></span>`).join('')}${num(cmp)?`<span class="jLc" style="left:${X(cmp)}%"><em>CMP</em></span>`:''}</div>`; }
  function bars(rows,keys){ /* quarterly revenue / profit: 3D mini columns */ if(!rows||!rows.length) return '<div class="jNo">Quarterly results not available in the free feed for this stock.</div>';
    const mx={}; keys.forEach(k=>mx[k[0]]=Math.max(...rows.map(r=>Math.abs(r[k[0]]||0)))||1);
    return `<div class="jQb">${rows.map(r=>`<div class="jQc">${keys.map(k=>`<div class="jQx"><i style="height:${Math.max(4,Math.abs(r[k[0]]||0)/mx[k[0]]*58)}px;--c:${(r[k[0]]||0)<0?'#f43f5e':k[2]}" title="${esc(k[1])} ₹${fx((r[k[0]]||0)/1e7,0)} Cr"></i></div>`).join('')}<small>${esc(r.q)}</small></div>`).join('')}</div>
      <div class="jLg">${keys.map(k=>`<span><i style="background:${k[2]}"></i>${k[1]}</span>`).join('')}</div>`; }
  function donut(parts){ let a=0; const seg=parts.filter(p=>num(p[1])&&p[1]>0).map(p=>{ const s=a; a+=p[1]*3.6; return `${p[2]} ${s.toFixed(1)}deg ${a.toFixed(1)}deg`; });
    return `<div class="jDn" style="background:conic-gradient(${seg.join(',')}${a<360?',#e7ebf3 '+a.toFixed(1)+'deg 360deg':''})"><div></div></div>`; }
  const pill=s=>`<span class="jS ${/^(BUY|ACCUMULATE)/.test(s)?'B':/^(SELL|AVOID)/.test(s)?'S':'W'}">${esc(s)}</span>`;
  function stratTable(C,lab){ const row=(x,k)=>`<tr class="${k}"><td>${k==='ag'?'⚠ ':''}${esc(x.name)}</td><td class="n">${x.val}</td><td>${esc(x.read)}</td><td class="c"><b class="${cls(x.v)}">${x.v>0?'▲ Bull':x.v<0?'▼ Bear':'◆'}</b></td><td><span class="jW"><i style="width:${Math.min(100,x.w/3*100)}%"></i></span></td></tr>`;
    const top=`<div class="jCs">${gauge(C.c,'agreement')}<div><b>${C.c>=0.2?'▲ Bullish consensus':C.c<=-0.2?'▼ Bearish consensus':'◆ No consensus'}</b><span>${C.kept.length} kept · ${C.against.length} against · ${C.noise.length} filtered as noise · of ${C.n} strategies${lab?' · '+esc(lab):''}</span><span class="jBr"><i class="b" style="width:${(C.kept.filter(x=>x.v>0).length+C.against.filter(x=>x.v>0).length)/C.n*100}%"></i><i class="s" style="width:${(C.kept.filter(x=>x.v<0).length+C.against.filter(x=>x.v<0).length)/C.n*100}%"></i></span></div></div>`;
    return top+`<table class="jT"><thead><tr><th>Strategy (kept)</th><th>Value</th><th>Reading</th><th>Vote</th><th>Weight</th></tr></thead><tbody>${C.kept.map(x=>row(x,'kp')).join('')||'<tr><td colspan="5" class="mu">No strategy agrees firmly — no edge.</td></tr>'}${C.against.map(x=>row(x,'ag')).join('')}</tbody></table>
      <div class="jNz">🧹 Filtered as noise (${C.noise.length} of ${C.n}): ${C.noise.map(x=>esc(x.name)+(x.v?' ('+(x.v>0?'▲':'▼')+', weak)':'')).join(' · ')||'none'}</div>`; }
  function callCard(cl,cmp,dur,extra){ const firm=cl&&/^(BUY|SELL)$/.test(cl.side), d=cl&&cl.side.startsWith('SELL')?-1:1;
    const tg=cl&&cl.t?cl.t.map((t,i)=>num(t)&&num(cl.en)?`<div class="jTg"><small>T${i+1}</small><b>${fx(t)}</b><em class="${d*(t-cl.en)>=0?'up':'dn'}">${pctS(pct(t,cl.en))}</em></div>`:'').join(''):'';
    return `<div class="jCd ${firm?(d>0?'B':'S'):'W'}"><div class="jCh">${pill(cl?cl.side:'WAIT')}<span>${esc(dur||'')}</span></div>
      ${num(cl&&cl.en)?`<div class="jCg"><div class="jTg e"><small>Entry</small><b>${fx(cl.en)}</b><em>${num(cmp)?pctS(pct(cl.en,cmp))+' from CMP':''}</em></div><div class="jTg s"><small>Stop</small><b>${fx(cl.sl)}</b><em class="dn">${pctS(pct(cl.sl,cl.en))}</em></div>${tg}</div>${ladder(cl,cmp)}`:''}
      <div class="jCt">${extra||''}${cl&&cl.trig?esc(cl.trig):''}</div></div>`; }

  /* ---------- F&O block ---------- */
  /* live reading over the end-of-day one: a live field that is empty (option chain not read this round, OI not given) keeps the EOD value, so PCR and the walls never drop to '–' */
  function fnoMerge(E,L){ if(!L) return E||null; const R=Object.assign({},E||{}); Object.keys(L).forEach(k=>{ const v=L[k]; if(v==null||v==='NO OPTIONS DATA'||v==='NO FUTURES DATA') return; R[k]=v; });
    if(L.opt==='NO OPTIONS DATA'&&E){ R.opt=E.opt; R.opt_bias=E.opt_bias; R.pcr=E.pcr; R.ce_wall=E.ce_wall; R.pe_wall=E.pe_wall; R.optEOD=1; } return R; }
  function fnoBlock(sym,cmp){ const E=SH.fno&&SH.fno.stocks&&SH.fno.stocks[sym], L=SH.live&&SH.live.stocks&&SH.live.stocks[sym], R=fnoMerge(E,L);
    if(!SH.fno) return {html:'<div class="jNo">Loading F&amp;O file…</div>',r:null};
    if(!R) return {html:`<div class="jFo no"><b>Not in F&amp;O</b><span>${esc(sym)} has no futures / options on NSE (cash segment only) — no OI or PCR.</span></div>`,r:null};
    const f=(E&&E.futs)||[], u=E&&E.u, dt=SH.fno.date, src=L?'live · office PC '+new Date(SH.live.at).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Kolkata'}):'end of day '+dt;
    const mo=x=>new Date(x+'T00:00:00Z').toLocaleDateString('en-IN',{day:'2-digit',month:'short',timeZone:'UTC'});
    const fr=(x,lab)=>{ if(!x) return `<tr><td>${lab}</td><td colspan="4" class="mu">${f.length?'not listed':'appears from tonight\'s F&amp;O file'}</td></tr>`; const prem=u?x[1]-u:null, pp=u?prem/u*100:null, oc=x[3]-x[4]>0?x[4]/(x[3]-x[4])*100:null;
      return `<tr><td><b>${lab}</b><small> ${mo(x[0])}</small></td><td class="n"><b>${fx(x[1])}</b><br><small class="${cls(x[1]-x[2])}">${x[2]?pctS(pct(x[1],x[2])):''}</small></td><td class="n ${prem>=0?'up':'dn'}">${prem==null?'–':(prem>=0?'+':'')+fx(prem)}<br><small>${pp==null?'':(pp>=0?'premium ':'discount ')+Math.abs(pp).toFixed(2)+'%'}</small></td><td class="n">${fx(x[3],0)}</td><td class="n ${cls(x[4])}">${(x[4]>=0?'+':'')+fx(x[4],0)}<br><small>${oc==null?'':pctS(oc)}</small></td></tr>`; };
    const pcr=R.pcr, pr=pcr==null?'':pcr>=1.3?'put writers heavy — strong floor (over-hedged above 1.6)':pcr>=1?'put writing ≥ calls — supportive':pcr>=0.7?'balanced':'call writers heavy — upside capped';
    const lab=R.label||'–', fb=R.fut_bias||0, ob=R.opt_bias||0;
    const tile=(k,v,s,c)=>`<div class="jFt ${c||''}"><small>${k}</small><b>${v}</b>${s?`<em>${s}</em>`:''}</div>`;
    const html=`<div class="jFo"><div class="jFg">
      ${tile('In F&amp;O','✔ Yes',E&&E.lot?'lot '+fx(E.lot,0):'','g')}
      ${tile('Build-up',esc(lab),esc((R.fut||'').toLowerCase())+(R.oi_chg_pct!=null?' · OI '+pctS(R.oi_chg_pct):''),fb>0?'g':fb<0?'r':'a')}
      ${tile('Options'+(R.optEOD?' (EOD)':''),esc((R.opt||'–').toLowerCase()),(R.ce_chg_pct!=null?'CE OI '+pctS(R.ce_chg_pct):'')+(R.pe_chg_pct!=null?' · PE OI '+pctS(R.pe_chg_pct):''),ob>0?'g':ob<0?'r':'a')}
      ${tile('PCR',pcr!=null?pcr.toFixed(2):'–',pr,pcr>=1?'g':pcr!=null&&pcr<0.7?'r':'a')}
      ${tile('Call wall · resistance',R.ce_wall?fx(R.ce_wall):'–',R.ce_wall&&cmp?pctS(pct(R.ce_wall,cmp))+' from CMP':'','r')}
      ${tile('Put wall · support',R.pe_wall?fx(R.pe_wall):'–',R.pe_wall&&cmp?pctS(pct(R.pe_wall,cmp))+' from CMP':'','g')}
      ${tile('Rollover',E&&E.roll!=null?E.roll.toFixed(1)+'%':'–','next months\' share of futures OI','v')}
      ${tile('Cash close (same file)',u?fx(u):'–','basis for premium / discount','v')}</div>
      <table class="jT"><thead><tr><th>Futures</th><th>Price</th><th>Premium / discount to cash</th><th>Open interest</th><th>OI change</th></tr></thead><tbody>${fr(f[0],'Current month')}${fr(f[1],'Next month')}</tbody></table>
      <div class="jNt">F&amp;O: ${esc(src)} · NSE F&amp;O bhavcopy (futures, all-strike option OI, nearest expiry) · premium = futures − underlying close of the same day · ${R.ok_buy===false?'<b class="dn">F&amp;O stands against a BUY</b>':R.ok_sell===false?'<b class="up">F&amp;O stands against a SELL</b>':'F&amp;O neutral to both sides'}</div></div>`;
    return {html,r:R}; }

  /* ---------- the report ---------- */
  function html(X){ const sym=S.sym, ys=S.ys, R=RRC[sym+'|'+ys]||{}, q=R.qs||{}, ap=q.assetProfile||{}, ks=q.defaultKeyStatistics||{}, fd=q.financialData||{}, sd=q.summaryDetail||{}, pr=q.price||{};
    const P=D[sym+'|'+ys]||{}; if(!P.busy&&(!P.t5||Date.now()-P.t5>(mktOpen()?180000:1800000))) setTimeout(()=>load(sym,ys),0);
    const {cmp,pc,o,h,l,v,av,W52,MJ,e20,e50,e200}=X, B=S.bars, cl=B.map(b=>b.c), live=mktOpen();
    const stamp=new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
    const name=pr.longName||(S.meta&&(S.meta.longName||S.meta.shortName))||sym, ss=(SH.ss&&SH.ss.stocks&&SH.ss.stocks[sym])||(R.sh&&R.sh.ss&&R.sh.ss.stocks&&R.sh.ss.stocks[sym])||null;
    const chg=pc?pct(cmp,pc):null, atrD=atrA(B.slice(-60),14)||cmp*0.02, Lc=methods(X.P.D)[0].L, cpr=methods(X.P.D)[5];
    const RC=rrCalls(X), resUp=(()=>{ const nm=P.nse&&P.nse.meet&&P.nse.meet[0]; if(nm) return {d:nm,days:Math.ceil((Date.parse(nm)-Date.now())/864e5),src:'NSE board meeting'}; const r=R.sh&&R.sh.res, u=r&&r.upcoming&&r.upcoming[sym]; if(u&&u[0]&&u[0].date){ const dd=(Date.parse(u[0].date)-Date.now())/864e5; return {d:u[0].date,days:Math.ceil(dd)}; } return null; })();

    /* ===== ① INTRADAY ===== */
    const m5=P.m5&&P.m5.length?P.m5:null; let vw=null,orbH=null,orbL=null,r5=null,e9=null,e21=null;
    if(m5){ let pv=0,vv=0; m5.forEach(b=>{ const tp=(b.h+b.l+b.c)/3; pv+=tp*b.v; vv+=b.v; }); vw=vv?pv/vv:null; const o3=m5.slice(0,3); orbH=Math.max(...o3.map(b=>b.h)); orbL=Math.min(...o3.map(b=>b.l));
      const c5=m5.map(b=>b.c); r5=rsiA(c5,14); const a9=emaA(c5,9), a21=emaA(c5,21); e9=a9[a9.length-1]; e21=a21[a21.length-1]; }
    const el=Math.max(5,Math.min(375,mins()-555)), pace=live&&av&&v?v/(av*el/375):av&&v?v/av:null;
    const eqp=(a,b)=>num(a)&&num(b)&&Math.abs(a-b)<=Math.max(0.05,a*0.0006);
    const nq=P.pq&&P.pq['^NSEI'], nch=nq&&nq[0]&&nq[1]?pct(nq[0],nq[1]):null;
    const td=todayS(), fc=R.fc&&R.fc.T?R.fc.T.filter(t=>t.s===sym&&t.date===td).sort((a,b)=>(a.time||'').localeCompare(b.time||''))[0]:null;
    const FO=fnoBlock(sym,cmp), fr=FO.r, fv=fr?(fr.fut_bias||0)+(fr.opt_bias||0):0;
    const IV=[
      V('Pivot & CPR (daily)',X.dT==='B'?1:X.dT==='S'?-1:0,1.5,'P '+fx(Lc.P),cmp>cpr.TC?'above CPR top '+fx(cpr.TC):cmp<cpr.BC?'below CPR bottom '+fx(cpr.BC):'inside CPR — undecided'),
      V('VWAP',num(vw)?(cmp>vw*1.001?1:cmp<vw*0.999?-1:0):0,2,num(vw)?fx(vw):'–',num(vw)?(cmp>vw?'price above VWAP — buyers in control':'price below VWAP — sellers in control'):'5-min bars loading'),
      V('15-min opening range',num(orbH)?(cmp>orbH?1:cmp<orbL?-1:0):0,1.5,num(orbH)?fx(orbL)+' – '+fx(orbH):'–',num(orbH)?(cmp>orbH?'broke above the opening range':cmp<orbL?'broke below the opening range':'inside the opening range'):''),
      V('Open = Low / Open = High',eqp(o,l)?1:eqp(o,h)?-1:0,1.5,'O '+fx(o),eqp(o,l)?'Open = Low — buyers from the open':eqp(o,h)?'Open = High — sellers from the open':'neither'),
      V('5-min EMA 9 / 21',num(e9)?(e9>e21&&cmp>e9?1:e9<e21&&cmp<e9?-1:0):0,1,num(e9)?fx(e9)+' / '+fx(e21):'–',num(e9)?(e9>e21?'fast above slow':'fast below slow'):''),
      V('5-min RSI (14)',num(r5)?(r5>=60&&r5<80?1:r5<=40&&r5>20?-1:0):0,0.5,num(r5)?r5.toFixed(1):'–',num(r5)?(r5>=80?'stretched up':r5<=20?'stretched down':r5>=60?'momentum up':r5<=40?'momentum down':'neutral'):''),
      V('Volume pace',num(pace)&&pace>=1.2&&num(chg)?(chg>0?1:-1):0,1,num(pace)?pace.toFixed(2)+'x':'–',num(pace)?(pace>=1.2?'heavy volume behind the move':pace<0.7?'thin volume':'normal volume'):''),
      V('Previous-day high / low',cmp>X.P.D.h?1:cmp<X.P.D.l?-1:0,1,fx(X.P.D.h)+' / '+fx(X.P.D.l),cmp>X.P.D.h?'trading above yesterday\'s high':cmp<X.P.D.l?'trading below yesterday\'s low':'inside yesterday\'s range'),
      V('NIFTY 50 direction',num(nch)?(nch>=0.3?1:nch<=-0.3?-1:0):0,1,num(nch)?pctS(nch):'–',num(nch)?(Math.abs(nch)<0.3?'flat market':nch>0?'market supports longs':'market supports shorts'):''),
      V('First call of the day (Buzzer)',fc&&!/SL|STOP/i.test(fc.status||'')?(fc.side==='BUY'?1:-1):0,1.5,fc?fc.side+' '+fx(fc.entry):'none',fc?(fc.time||'')+' · '+(fc.status||'open'):'no Buzzer call on this stock today'),
      V('F&O build-up'+(fr&&SH.live&&SH.live.stocks&&SH.live.stocks[sym]?' (live)':' (EOD)'),fr?fv:0,2,fr?esc(fr.label||'–'):'not in F&O',fr?((fr.fut||'').toLowerCase()+(fr.pcr!=null?' · PCR '+fr.pcr:'')):'')];
    const IC=consensus(IV); let iSide=sideOf(IC.c,0.25), iWhy='';
    const pos=h>l?(cmp-l)/(h-l)*100:50, incomplete=live&&!(m5&&m5.length>=3);
    if(incomplete){ iSide='WAIT'; iWhy='Live 5-minute data (VWAP, opening range) has not loaded yet — no intraday call until it does; retrying every 30 s. '; }
    if(fr&&iSide==='BUY'&&fr.ok_buy===false){ iSide='WAIT'; iWhy='F&O stands against a BUY — call dropped. '; } if(fr&&iSide==='SELL'&&fr.ok_sell===false){ iSide='WAIT'; iWhy='F&O stands against a SELL — call dropped. '; }
    const lvAll=[Lc.S3,Lc.S2,Lc.S1,Lc.P,Lc.R1,Lc.R2,Lc.R3,cpr.TC,cpr.BC,X.P.D.h,X.P.D.l,vw,orbH,orbL].filter(num).sort((a,b)=>a-b);
    /* no chasing: after a ≥2.5% move with the price in the top (bottom) 15% of the day's range, only a dip (bounce) zone or a breakout trigger */
    const chase=side=>side==='BUY'?(num(chg)&&chg>=2.5&&pos>=85):(num(chg)&&chg<=-2.5&&pos<=15);
    const iPlan=side=>{ const d=side==='BUY'?1:-1; let mode=null, en0=null;
      if(chase(side)){ const sup=(d>0?[vw,orbH,Lc.P,cpr.TC,e9,X.P.D.h]:[vw,orbL,Lc.P,cpr.BC,e9,X.P.D.l]).filter(x=>num(x)&&(d>0?x<cmp*0.998&&x>cmp-1.3*atrD:x>cmp*1.002&&x<cmp+1.3*atrD)).sort((a,b)=>d>0?b-a:a-b);
        if(sup.length){ const a=tick(sup[0]), b=tick(sup[1]!=null?sup[1]:sup[0]-d*0.2*atrD); en0=a; mode={kind:'dip',zone:fx(Math.min(a,b))+' – '+fx(Math.max(a,b)),brk:d>0?h:l,trig:"Don't chase at "+fx(cmp)+' ('+pctS(chg)+', near the day\'s '+(d>0?'high':'low')+'). '+(d>0?'Buy on a dip to ':'Sell on a bounce to ')+fx(Math.min(a,b))+' – '+fx(Math.max(a,b))+' or on a 5-min close '+(d>0?'above the day high ':'below the day low ')+fx(d>0?h:l)+' with volume'}; }
        else { en0=tick(d>0?h*1.001:l*0.999); mode={kind:'brk',zone:(d>0?'above ':'below ')+fx(en0),brk:en0,trig:"Don't chase at "+fx(cmp)+'. Enter only on a 5-min close '+(d>0?'above ':'below ')+fx(en0)+' with volume'}; } }
      const base=en0!=null?en0:(d>0?Math.max(cmp,...[Lc.P,vw,orbH].filter(x=>num(x)&&x<cmp*1.006)):Math.min(cmp,...[Lc.P,vw,orbL].filter(x=>num(x)&&x>cmp*0.994))), en=tick(base);
      const cap=0.55*atrD, sup=d>0?lvAll.filter(x=>x<en*0.997).pop():lvAll.find(x=>x>en*1.003), sl=tick(sup!=null&&Math.abs(en-sup)<=cap?sup-d*en*0.0008:en-d*Math.min(cap,Math.max(en*0.004,0.4*atrD))), Rk=Math.abs(en-sl);
      const nxt=(d>0?lvAll.filter(x=>x>=en+0.6*Rk):lvAll.filter(x=>x<=en-0.6*Rk).reverse()), t0=[0,1,2].map(i=>tick(nxt[i]!=null?nxt[i]:en+d*(i+1)*Rk)).map((x,i,a)=>i&&d*(x-a[i-1])<=0?tick(a[i-1]+d*Rk):x);
      /* intraday targets stay within reach: T1 ≤ 0.5, T2 ≤ 0.85, T3 ≤ 1.2 daily ATR from entry */
      const t=t0.map((x,i)=>tick(d>0?Math.min(x,en+[0.5,0.85,1.2][i]*atrD):Math.max(x,en-[0.5,0.85,1.2][i]*atrD))).map((x,i,a)=>i&&d*(x-a[i-1])<=0?tick(a[i-1]+d*Math.max(0.15*atrD,en*0.002)):x);
      if(mode) return {side,en,sl,t,mode:mode.kind,zone:mode.zone,brk:mode.brk,trig:mode.trig+' · stop is a 5-min close beyond '+fx(sl)+' · book 50% at T1, trail the rest to entry · square off by 15:15'};
      return {side,en,sl,t,trig:(Math.abs(en-cmp)/cmp<0.0005?'act at CMP':'enter on a 5-min close '+(d>0?'above ':'below ')+fx(en))+' · stop is a 5-min close beyond '+fx(sl)+' · book 50% at T1, trail the rest to entry · square off by 15:15'}; };
    const iCall=iSide==='WAIT'?{side:'WAIT',t:[],trig:iWhy+'No intraday edge at '+fx(cmp)+'. BUY only above '+fx(Math.max(...[Lc.R1,orbH,vw].filter(num)))+' · SELL only below '+fx(Math.min(...[Lc.S1,orbL,vw].filter(num)))+' (with volume).'}:iPlan(iSide);
    const news=(()=>{ const N=R.news||[]; return N.filter(x=>Date.now()-x.t<3*864e5).slice(0,3).map(x=>`<li><a href="${esc(x.link)}" target="_blank" rel="noopener">${esc(x.title.replace(/ - [^-]+$/,'').slice(0,105))}</a> <small>${esc(x.src||'')} · ${new Date(x.t).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hour12:false})}</small></li>`).join(''); })();
    const T=(k,val,sub,c)=>`<div class="jK ${c||''}"><small>${k}</small><b>${val}</b>${sub?`<em>${sub}</em>`:''}</div>`;
    const snap=[T('LTP',fx(cmp),pctS(chg),chg>=0?'pg':'pr'),T('Open',fx(o),eqp(o,l)?'O = L':eqp(o,h)?'O = H':''),T('High',fx(h),'','th'),T('Low',fx(l),'','tl'),T('Prev close',fx(pc)),T('VWAP',fx(vw),num(vw)?pctS(pct(cmp,vw)):''),T('Opening range',num(orbH)?fx(orbL)+' – '+fx(orbH):'–'),T('Volume',fx(v,0),num(pace)?pace.toFixed(2)+'x pace':''),T('Day range',pos.toFixed(0)+'%','<span class="jRg"><i style="left:'+Math.max(0,Math.min(100,pos)).toFixed(0)+'%"></i></span>'),T('ATR (daily)',fx(atrD),(atrD/cmp*100).toFixed(1)+'%')].join('');

    /* ===== ③ SHORT TERM ===== */
    const md=(()=>{ const a=emaA(cl,12), b=emaA(cl,26), m=a.map((x,i)=>x-b[i]), s=emaA(m.slice(-80),9); return {m:m[m.length-1],s:s[s.length-1],mp:m[m.length-2],sp:s[s.length-2]}; })();
    const rsi=rsiA(cl.slice(-150)), st=superT(B.slice(-120),10,3), prior=B.slice(-21,-1), H20=Math.max(...prior.map(b=>b.h)), L20=Math.min(...prior.map(b=>b.l));
    let jS=null; try{ jS=window.JCC?JCC.study(B,cmp):null; }catch(e){} const pt=jS?JCC.points(jS):null;
    const acc=SH.acc&&(SH.acc.watch||[]).concat(SH.acc.picks||[]).find(x=>x.sym===sym), accSt=(SH.acc&&SH.acc.stats)||{}, edge=acc?(acc.sigs||[]).filter(s=>accSt[s]&&/edge/.test(accSt[s].evidence||'')&&!/no edge/.test(accSt[s].evidence||'')):[];
    const SV=[
      V('Trading Call Standard (daily)',pt==null?0:pt>=15?1:pt<=-15?-1:0,3,pt==null?'–':'score '+pt,pt==null?'':Math.abs(pt)>=15?'firm trend structure':'not yet ±15 — trend unconfirmed'),
      V('EMA 20 / 50 alignment',cmp>e20&&e20>e50?1:cmp<e20&&e20<e50?-1:0,1.5,fx(e20)+' / '+fx(e50),cmp>e20&&e20>e50?'price > 20 > 50':cmp<e20&&e20<e50?'price < 20 < 50':'mixed'),
      V('Supertrend (10, 3)',st?st.dir:0,1.5,st?fx(st.line):'–',st?(st.dir>0?'in an up-trend, line is support':'in a down-trend, line is resistance'):''),
      V('MACD (12, 26, 9)',md.m>md.s&&md.m-md.s>=md.mp-md.sp?1:md.m<md.s&&md.m-md.s<=md.mp-md.sp?-1:0,1,fx(md.m)+' / '+fx(md.s),md.m>md.s?'above signal'+(md.m-md.s>=md.mp-md.sp?', widening':', narrowing'):'below signal'+(md.m-md.s<=md.mp-md.sp?', widening':', narrowing')),
      V('RSI (14)',num(rsi)?(rsi>=55&&rsi<=72?1:rsi<=45&&rsi>=28?-1:0):0,1,num(rsi)?rsi.toFixed(1):'–',num(rsi)?(rsi>72?'hot — late to buy':rsi<28?'oversold — late to sell':rsi>=55?'room to run up':rsi<=45?'weak momentum':'neutral'):''),
      V('20-day breakout / breakdown',cmp>H20?1:cmp<L20?-1:0,1,fx(L20)+' – '+fx(H20),cmp>H20?'closed above the 20-day high':cmp<L20?'below the 20-day low':'inside the 20-day range'),
      V('Delivery %',ss&&num(ss.dp)&&ss.dp>=50&&num(ss.pct)?(ss.pct>0?1:ss.pct<0?-1:0):0,1.5,ss&&num(ss.dp)?ss.dp+'%':'–',ss&&num(ss.dp)?(ss.dp>=50?(ss.pct>0?'high delivery on an up day — accumulation':ss.pct<0?'high delivery on a down day — distribution':'high delivery'):ss.dp<25?'mostly trading volume':'average'):'(last session)'),
      V('F&O build-up (EOD)',fr?fv:0,2,fr?esc(fr.label||'–'):'not in F&O',fr?(fr.fut||'').toLowerCase():''),
      V('Sector money flow',ss&&ss.flow==='IN'?1:ss&&ss.flow==='OUT'?-1:0,1,ss&&ss.sec?esc(ss.sec):'–',ss&&ss.flow?(ss.flow==='IN'?'money flowing in':ss.flow==='OUT'?'money flowing out':esc(ss.flow)):''),
      V('Weekly pivots',X.wT==='B'?1:X.wT==='S'?-1:0,1,esc(X.vote.W||'–'),''),
      V('Accumulation signals (back-tested)',edge.length?1:0,edge.length?1.5:0.5,acc?esc((acc.sigs||[]).join(', ')):'none',edge.length?'signal with a measured edge: '+edge.map(s=>s+' '+accSt[s].win20+'% wins / 20 d').join(', '):acc?'signals here have no measured edge — ignored':'no accumulation signal')];
    const SC=consensus(SV); let sC=RC[1]||{side:'–',t:[]}; const sDir=sC.side&&sC.side.startsWith('BUY')?1:sC.side&&sC.side.startsWith('SELL')?-1:0, sCon=sideOf(SC.c,0.2);
    let sNote=''; if(sCon==='WAIT'){ sC=Object.assign({},sC,{side:'WAIT'}); sNote='Strategies split — no position at CMP; act only on the trigger below. '; }
    else if((sCon==='BUY'?1:-1)!==sDir){ sC=Object.assign({},sC,{side:'WAIT'}); sNote='Consensus '+sCon+' but price structure says '+(sC.side||'–')+' — wait for them to agree. '; }
    else if(fr&&((sCon==='BUY'&&fr.ok_buy===false)||(sCon==='SELL'&&fr.ok_sell===false))){ sC=Object.assign({},sC,{side:'WAIT'}); sNote='F&O stands against the '+sCon+' — call dropped. '; }
    if(resUp&&resUp.days>=0&&resUp.days<=7) sNote+='⚠ Results on '+resUp.d+' ('+resUp.days+' d) — half size, gap risk through a closing stop. ';

    /* ===== ④ LONG TERM ===== */
    const e200p=cl.length>=220?ema(cl.slice(0,-20),200):null, ea=emaA(cl,50), e50p=ea[ea.length-21];
    const qMo=t=>new Date(t+'T00:00:00Z').toLocaleDateString('en-IN',{month:'short',year:'2-digit',timeZone:'UTC'}).replace(' ','-');
    const qSrc=P.nse&&P.nse.q&&P.nse.q.length>=3?'NSE filings'+(P.nse.q[P.nse.q.length-1].cons?' (consolidated)':' (standalone)'):null;
    const qt=(()=>{ if(qSrc) return P.nse.q.slice(-5).map(x=>({q:qMo(x.to),to:x.to,rev:x.rev,pat:x.pat}));
      const E=q.earnings&&q.earnings.financialsChart&&q.earnings.financialsChart.quarterly; if(!E||!E.length) return null; const m=String(E[E.length-1].date||'').match(/(\d{4})$/);
      if(!m||+m[1]<new Date().getFullYear()-1) return null; return E.map(x=>({q:x.date,rev:rv(x.revenue),pat:rv(x.earnings)})); })();
    const qYoY=qt&&qt.length>=5&&num(qt[4].pat)&&num(qt[0].pat)&&qt[0].pat>0?(qt[4].pat/qt[0].pat-1)*100:null, qRYoY=qt&&qt.length>=5&&num(qt[4].rev)&&num(qt[0].rev)&&qt[0].rev>0?(qt[4].rev/qt[0].rev-1)*100:null;
    const qv=(()=>{ if(!qt||qt.length<3) return {v:0,t:'–',r:'fewer than 3 quarters in the feed'}; const p=qt.map(x=>x.pat), r=qt.map(x=>x.rev), n=p.length, up=(a,i)=>a[i]>a[i-1];
      const pu=[n-1,n-2].filter(i=>up(p,i)).length, ru=[n-1,n-2].filter(i=>up(r,i)).length, sc=pu+ru;
      return {v:sc>=3?1:sc<=1&&p[n-1]<p[n-3]?-1:0,t:'PAT '+(p[n-1]/1e7).toFixed(0)+' Cr',r:'profit up '+pu+' of last 2 qtrs · revenue up '+ru+' of 2'+(p[n-1]<0?' · loss in the latest quarter':'')}; })();
    const rg=rv(fd.revenueGrowth), eg=rv(fd.earningsGrowth)??rv(ks.earningsQuarterlyGrowth), roe=rv(fd.returnOnEquity), de=rv(fd.debtToEquity), tgt=rv(fd.targetMeanPrice);
    const H=R.sh&&R.sh.hd&&R.sh.hd.stocks&&R.sh.hd.stocks[sym], c0=H&&H.cur, c1=H&&H.prev, pl=H&&H.pledge, dP=c0&&c1&&num(c0.pr)&&num(c1.pr)?c0.pr-c1.pr:null, dI=c0&&c1?((c0.fii||0)+(c0.dii||0))-((c1.fii||0)+(c1.dii||0)):null;
    let jW=null; try{ const W=[]; B.forEach(b=>{ const k=wkKey(b.d), x=W[W.length-1]; if(x&&x.k===k){ x.h=Math.max(x.h,b.h); x.l=Math.min(x.l,b.l); x.c=b.c; x.v+=b.v||0; } else W.push({k,o:b.o,h:b.h,l:b.l,c:b.c,v:b.v||0}); }); jW=window.JCC?JCC.study(W,cmp):null; }catch(e){} const ptW=jW?JCC.points(jW):null;
    const p52=W52.h>W52.l?(cmp-W52.l)/(W52.h-W52.l)*100:null, mT=/▲/.test(X.vote.M||'')?1:/▼/.test(X.vote.M||'')?-1:0;
    const LV=[
      V('Trading Call Standard (weekly)',ptW==null?0:ptW>=15?1:ptW<=-15?-1:0,2.5,ptW==null?'–':'score '+ptW,ptW==null?'':Math.abs(ptW)>=15?'firm weekly structure':'weekly trend unconfirmed'),
      V('Quarterly results trend',qv.v,2.5,qv.t,qv.r),
      V('200-DMA',num(e200)?(cmp>e200&&(!e200p||e200>=e200p)?1:cmp<e200&&(!e200p||e200<=e200p)?-1:0):0,2,num(e200)?fx(e200):'–',num(e200)?(cmp>e200?'above':'below')+' the 200-DMA'+(e200p?(e200>=e200p?', rising':', falling'):''):'under 200 sessions of history'),
      V('50 / 200 cross',num(e200)?(e50>e200?1:-1):0,1,num(e200)?fx(e50)+' / '+fx(e200):'–',num(e200)?(e50>e200?'golden-cross side':'death-cross side')+(num(e50p)&&num(e200p)&&(e50p>e200p)!==(e50>e200)?' — crossed in the last month':''):''),
      V('Monthly pivots',mT,1,esc(X.vote.M||'–'),''),
      V('Growth (YoY revenue · profit)',num(rg)&&num(eg)?(rg>=0.1&&eg>=0.1?1:rg<0&&eg<0?-1:0):0,1,pc1(rg)+' · '+pc1(eg),num(rg)?(rg>=0.1&&eg>=0.1?'growing':rg<0&&eg<0?'shrinking':'mixed'):''),
      V('Quality (ROE · debt / equity)',num(roe)?(roe>=0.15&&(!num(de)||de<100)?1:roe<0.08||(num(de)&&de>200)?-1:0):0,1.5,pc1(roe)+' · '+(num(de)?(de/100).toFixed(2):'–'),num(roe)?(roe>=0.15?'high return on equity':roe<0.08?'low return on equity':'average')+(num(de)&&de>200?' · heavy debt':''):''),
      V('Promoter holding & pledge',pl&&pl.pct>=20?-1:num(dP)?(dP>=0.25?1:dP<=-0.5?-1:0):0,1.5,c0&&num(c0.pr)?c0.pr.toFixed(2)+'%':'–',(num(dP)?'QoQ '+(dP>=0?'+':'')+dP.toFixed(2):'')+(pl&&num(pl.pct)?' · pledge '+pl.pct.toFixed(1)+'%':'')),
      V('FII + DII change',num(dI)?(dI>=0.5?1:dI<=-0.5?-1:0):0,1,num(dI)?(dI>=0?'+':'')+dI.toFixed(2)+' pts':'–',num(dI)?(dI>=0.5?'institutions adding':dI<=-0.5?'institutions selling':'steady'):''),
      V('Analyst mean target',num(tgt)?(tgt>cmp*1.1?1:tgt<cmp*0.95?-1:0):0,0.5,num(tgt)?fx(tgt):'–',num(tgt)?pctS(pct(tgt,cmp))+' from CMP':''),
      V('52-week position',num(p52)?(p52>=80&&cmp>e50?1:p52<=20&&cmp<e50?-1:0):0,0.5,num(p52)?p52.toFixed(0)+'%':'–',num(p52)?(p52>=80?'near the 52-week high':p52<=20?'near the 52-week low':'mid-range'):'')];
    const LC=consensus(LV); let lC=RC[2]||{side:'–',t:[]}; const lDir=lC.side&&lC.side.startsWith('BUY')?1:lC.side&&lC.side.startsWith('SELL')?-1:0, lCon=sideOf(LC.c,0.2); let lNote='';
    if(lCon==='WAIT'){ lC=Object.assign({},lC,{side:'WAIT'}); lNote='No long-term consensus — accumulate only on the trigger below. '; }
    else if((lCon==='BUY'?1:-1)!==lDir){ lC=Object.assign({},lC,{side:'WAIT'}); lNote='Results / fundamentals say '+lCon+' but the weekly structure says '+(RC[2]&&RC[2].side||'–')+' — wait for the chart to confirm. '; }

    /* ===== RETURNS VS NIFTY ===== */
    const NB=NIF.B, retOf=(A,n)=>A&&A.length>n?(A[A.length-1].c/A[A.length-1-n].c-1)*100:null;
    const RT=[['1 week',5],['1 month',21],['3 months',63],['6 months',126],['1 year',Math.min(245,B.length-1)]].map(([k,n])=>{ const a=retOf(B.slice(0,-1).concat([{c:cmp}]),n), b=NB?retOf(NB,n):null; return {k,a,b,x:num(a)&&num(b)?a-b:null}; });
    const rs3=RT[2].x;

    /* ===== one plan builder for every horizon, with a sanity check (15 Dec 2026, APOLLO: a "buy above" card carried a sell plan's stop above entry and targets below) =====
       d = +1 buy / -1 sell · stop = nearest real level beyond the entry, at least 0.6 and at most rMul daily ATRs away · targets = the next two real levels at
       least 1R away, else 1.5R / 2.5R · valid only if stop < entry < T1 < T2 for a buy (mirrored for a sell) and the price has not already gone through the stop */
    const lvU=[...MJ.res.map(z=>z.v),H20,W52.h,...MJ.sup.map(z=>z.v),L20,W52.l].filter(num);
    const mkPlan=(d,en0,rMul,label)=>{ const en=tick(en0), lo=0.6*atrD, hi=rMul*atrD;
      const st=lvU.filter(x=>d>0?(en-x>=lo&&en-x<=hi):(x-en>=lo&&x-en<=hi)).sort((a,b)=>d>0?b-a:a-b)[0];
      const sl=tick(st!=null?st-d*Math.max(0.05,en*0.002):en-d*Math.min(hi,Math.max(lo,1.2*atrD))), Rk=Math.abs(en-sl);
      const tg=lvU.filter(x=>d>0?x>=en+Rk:x<=en-Rk).sort((a,b)=>d>0?a-b:b-a), t1=tick(tg[0]!=null?tg[0]:en+d*1.5*Rk), t2=tick(tg.find(x=>d*(x-t1)>=0.5*Rk)!=null?tg.find(x=>d*(x-t1)>=0.5*Rk):t1+d*Rk);
      return {side:label||(d>0?'BUY':'SELL'),en,sl,t:[t1,t2,tick(t2+d*Rk)],d}; };
    const okPlan=(P0,d)=>P0&&num(P0.en)&&num(P0.sl)&&P0.t&&num(P0.t[0])&&(d>0?(P0.sl<P0.en&&P0.en<P0.t[0]&&(!num(P0.t[1])||P0.t[0]<P0.t[1])&&cmp>P0.sl):(P0.sl>P0.en&&P0.en>P0.t[0]&&(!num(P0.t[1])||P0.t[0]>P0.t[1])&&cmp<P0.sl));

    /* ===== SWING (1-4 weeks): firm call only if its plan passes the check; otherwise a trigger plan in the consensus direction ===== */
    const swDir=sC.side&&sC.side.startsWith('SELL')?-1:1, swFirm=(sC.side==='BUY'||sC.side==='SELL')&&okPlan(sC,swDir), lean=SC.c>=0?1:-1;
    let swP;
    if(swFirm) swP=Object.assign({},sC,{d:swDir});
    else if(lean>0||fr){ const trg=lean>0?Math.max(cmp*1.004,jS&&num(jS.R1)?jS.R1:h||cmp):Math.min(cmp*0.996,jS&&num(jS.S1)?jS.S1:l||cmp); swP=mkPlan(lean,trg,2,lean>0?'BUY ON TRIGGER':'SELL ON TRIGGER');
      swP.trig=(sC.side!=='WAIT'&&!swFirm&&/^(BUY|SELL)$/.test(sC.side)?'The earlier '+sC.side+' plan no longer fits the price ('+fx(cmp)+') — replaced. ':'')+(lean>0?'Buy':'Sell')+' only on a daily close '+(lean>0?'above ':'below ')+fx(swP.en)+' · stop on a daily close beyond '+fx(swP.sl)+' · targets '+fx(swP.t[0])+' / '+fx(swP.t[1]); }
    else { const ex=tick(Math.min(cmp*0.995,jS&&num(jS.S1)?jS.S1:L20)), re=tick(Math.max(cmp*1.01,jS&&num(jS.R1)?jS.R1:H20)); swP={side:'AVOID',en:null,t:[],ex,re,d:-1,trig:'Cash-only stock leaning down: no fresh swing buy. Holders exit on a daily close below '+fx(ex)+' · re-enter on a daily close above '+fx(re)+'.'}; }
    if(swFirm) swP.trig=sC.trig;

    /* ===== SHORT-TERM INVESTOR (1-3 months) ===== */
    const PV=[
      V('Trading Call Standard (weekly)',ptW==null?0:ptW>=15?1:ptW<=-15?-1:0,2,ptW==null?'–':'score '+ptW,ptW==null?'':Math.abs(ptW)>=15?'firm weekly structure':'weekly trend unconfirmed'),
      V('Price vs 50-DMA',num(e50p)?(cmp>e50&&e50>=e50p?1:cmp<e50&&e50<=e50p?-1:0):0,2,fx(e50),(cmp>e50?'above':'below')+' the 50-DMA'+(num(e50p)?(e50>=e50p?', rising':', falling'):'')),
      V('Relative strength vs NIFTY (3 months)',num(rs3)?(rs3>=3?1:rs3<=-3?-1:0):0,1.5,num(rs3)?(rs3>=0?'+':'')+rs3.toFixed(1)+' pts':'–',num(rs3)?(rs3>=3?'beating the market':rs3<=-3?'lagging the market':'in line'):'NIFTY history loading'),
      V('Weekly pivots',X.wT==='B'?1:X.wT==='S'?-1:0,1.5,esc(X.vote.W||'–'),''),
      V('Monthly pivots',mT,1,esc(X.vote.M||'–'),''),
      V('Quarterly results trend',qv.v,1.5,qv.t,qv.r),
      V('MACD (12, 26, 9)',md.m>md.s?1:-1,1,fx(md.m)+' / '+fx(md.s),md.m>md.s?'above signal':'below signal'),
      V('Delivery %',ss&&num(ss.dp)&&ss.dp>=50&&num(ss.pct)?(ss.pct>0?1:ss.pct<0?-1:0):0,1,ss&&num(ss.dp)?ss.dp+'%':'–',ss&&num(ss.dp)&&ss.dp>=50?(ss.pct>0?'accumulation':'distribution'):''),
      V('F&O build-up (EOD)',fr?fv:0,1,fr?esc(fr.label||'–'):'not in F&O','')];
    const PC=consensus(PV), pSide=sideOf(PC.c,0.2), Bm=B.slice(-60), hi60=Math.max(...Bm.map(b=>b.h)), lo60=Math.min(...Bm.map(b=>b.l)), swL=Math.min(...B.slice(-40).map(b=>b.l));
    const wL=X.P.W?methods(X.P.W)[0].L:null, ext=hi60+0.272*(hi60-lo60);
    const wkT=(a,b)=>{ const s1=Math.max(1,Math.round(Math.abs(a-b)/(atrD*0.45)/5)); return {n:s1+'–'+(s1+Math.max(1,Math.round(s1*0.8))),u:'w'}; };
    let pPlan;
    if(pSide==='BUY'){ const hiZ=cmp-e20<=atrD*1.2?cmp:e20, loZ=Math.max(e50,hiZ-1.5*atrD), zH=tick(Math.max(hiZ,loZ)), zL=tick(Math.min(hiZ,loZ)), en=tick((zH+zL)/2);
      let sl=Math.min(e50,swL)-0.5*atrD; if((en-sl)/en>0.12) sl=en*0.88; sl=tick(sl); const Rk=en-sl;
      const ups=[W52.h,hi60,wL&&wL.R1,wL&&wL.R2,ext].filter(x=>num(x)&&x>en+0.8*Rk).sort((a,b)=>a-b), t1=tick(ups[0]||en+1.5*Rk), t2=tick(ups.find(x=>x>t1*1.025)||Math.max(t1+Rk,en+3*Rk));
      pPlan={side:'BUY',en,sl,t:[t1,t2,tick(Math.max(t2+Rk,ext>t2?ext:t2+Rk))],zone:fx(zL)+' – '+fx(zH),time:wkT(t1,en),trig:'Buy in the zone '+fx(zL)+' – '+fx(zH)+' (20 / 50-DMA area) · exit on a daily close below '+fx(sl)+' · review after each result'}; }
    else if(pSide==='SELL'){ const ex=tick(Math.max(Math.min(e50,swL),cmp-2*atrD,cmp*0.93)), re=tick(Math.max(e20,wL?wL.P:e20,cmp*1.03)); pPlan={side:'SELL',en:null,sl:null,t:[],exit:ex,re,trig:'No fresh buying. Holders: exit on a daily close below '+fx(ex)+' · re-enter only on a weekly close above '+fx(re)}; }
    else { const trg=tick(cmp>Math.max(e20,wL?wL.P:0)?Math.max(H20,cmp*1.01):Math.max(e20,wL?wL.P:e20)), wp=mkPlan(1,trg,3,'BUY ON TRIGGER');
      pPlan=Object.assign(wp,{trg,time:wkT(wp.t[0],trg),trig:'Strategies split — buy only on a daily close above '+fx(trg)+' · stop '+fx(wp.sl)+' · targets '+fx(wp.t[0])+' / '+fx(wp.t[1])+'. Until then hold existing positions; no averaging down.'}); }
    if(pPlan.side==='BUY'&&!okPlan(pPlan,1)){ const wp=mkPlan(1,pPlan.en,3,'BUY'); pPlan=Object.assign(pPlan,{sl:wp.sl,t:wp.t}); }

    /* ===== LONG-TERM INVESTOR: three-part accumulation, weekly-close floor, 1-year scenarios ===== */
    const lSide=LC.c>=0.25?'BUY':LC.c<=-0.25?'SELL':'WAIT', fY=k=>W52.h-k*(W52.h-W52.l), wA=atrD*Math.sqrt(5);
    const snapL=x=>{ const c=[e50,e200,fY(0.382),fY(0.5),fY(0.618),...MJ.sup.map(z=>z.v)].filter(v=>num(v)&&v<cmp&&Math.abs(v-x)<=x*0.025).sort((a,b)=>Math.abs(a-x)-Math.abs(b-x)); return c[0]!=null?c[0]:x; };
    const deep=lSide==='BUY'?0.88:0.90, tr=[tick(lSide==='BUY'?cmp:Math.min(cmp*0.985,snapL(cmp-0.6*wA)))];
    [1,2].forEach(()=>{ const prev=tr[tr.length-1]; let x=snapL(prev-Math.max(0.75*wA,prev*0.03)); if(x>prev*0.975) x=prev*0.97; tr.push(tick(Math.max(x,cmp*deep))); });
    if(tr[1]>=tr[0]) tr[1]=tick(tr[0]*0.975); if(tr[2]>=tr[1]) tr[2]=tick(tr[1]*0.975);
    const floor=tick(Math.max(tr[2]-0.6*wA,cmp*(deep-0.06)));
    const gg=Math.max(0.06,Math.min(0.18,num(eg)?eg:num(rg)?rg:0.10)), avgC=(tr[0]+tr[1]+tr[2])/3, base1=tick(cmp*(1+gg)), bull1=tick(Math.max(num(tgt)&&tgt>cmp?Math.min(tgt,cmp*1.4):0,cmp*(1+gg*1.5)));

    /* ===== the four cards (house view) ===== */
    const cf=c=>Math.abs(c)>=0.5?'H':Math.abs(c)>=0.25?'M':'L';
    const sesW=t=>{ t=String(t||''); let m=t.match(/(\d+)[–-](\d+)\s*weeks/); if(m) return {n:m[1]+'–'+m[2],u:'w'}; m=t.match(/(\d+)[–-](\d+)\s*sessions/); const up=t.match(/up to (\d+) sessions/);
      if(m){ const a=Math.max(1,Math.ceil(+m[1]/5)), b=Math.max(a+1,Math.ceil((up?+up[1]:+m[2])/5)); return {n:a+'–'+b,u:'w'}; } return {n:'1–4',u:'w'}; };
    const cDay=(()=>{ if(incomplete) return {k:'day',code:'data',zl:'none',zone:'–',t:[],time:{u:'d'},conf:'L'};
      if(iCall.side==='WAIT') return {k:'day',code:'wait',zl:'above',zone:fx(Math.max(...[Lc.R1,orbH,vw].filter(num)))+' · sell below '+fx(Math.min(...[Lc.S1,orbL,vw].filter(num))),t:[],time:{u:'d'},conf:'L'};
      const d=iCall.side==='BUY'?1:-1, code=iCall.mode?(iCall.mode==='brk'?'brk':'chase'):(d>0?'buy':'sell');
      return {k:'day',code:d<0&&iCall.mode?'sell':code,zl:d>0?(iCall.mode?(iCall.mode==='brk'?'above':'zone'):'at'):'below',zone:iCall.zone||fx(iCall.en),stop:iCall.sl,sn:'m5',t:iCall.t.slice(0,2),ref:iCall.en,time:{u:'d'},conf:cf(IC.c),chgL:iCall.sl,chgDir:-d}; })();
    const cSwing=swP.side==='AVOID'?{k:'swing',code:'exit',zl:'reenter',zone:fx(swP.re),zc:'d',stop:swP.ex,sn:'d',t:[],time:{n:'1–4',u:'w'},conf:cf(SC.c),chgL:swP.re,chgDir:1}
      :{k:'swing',code:swFirm?(swP.d>0?'buy':'sell'):'wait',zl:swP.d>0?(swFirm?'zone':'above'):'below',zone:fx(swP.en),zc:swFirm?null:'d',stop:swP.sl,sn:'d',t:swP.t.slice(0,2),ref:swP.en,time:swFirm?sesW(sC.dur):{n:'1–4',u:'w'},conf:cf(SC.c),chgL:swP.sl,chgDir:-swP.d};
    const cPos=pPlan.side==='BUY'?{k:'pos',code:cmp>pPlan.en*1.01?'dip':'buy',zl:'zone',zone:pPlan.zone,stop:pPlan.sl,sn:'d',t:pPlan.t.slice(0,2),ref:pPlan.en,time:pPlan.time,conf:cf(PC.c),chgL:pPlan.sl,chgDir:-1}
      :pPlan.side==='SELL'?{k:'pos',code:'avoid',zl:'reenter',zone:fx(pPlan.re),zc:'w',stop:pPlan.exit,sn:'d',t:[],time:{n:'1–3',u:'m'},conf:cf(PC.c),chgL:pPlan.re,chgDir:1}
      :{k:'pos',code:'wait',zl:'above',zone:fx(pPlan.trg),zc:'d',stop:pPlan.sl,sn:'d',t:pPlan.t.slice(0,2),ref:pPlan.trg,time:pPlan.time||{n:'1–3',u:'m'},conf:'L',chgL:pPlan.sl,chgDir:-1};
    const cLong=lSide==='SELL'?{k:'long',code:'avoid',zl:'reenter',zone:fx(tick(Math.max(e200||cmp,cmp*1.05))),zc:'w',stop:floor,sn:'w',t:[],time:{n:'1',u:'y'},conf:cf(LC.c),chgL:tick(Math.max(e200||cmp,cmp*1.05)),chgDir:1}
      :{k:'long',code:lSide==='BUY'?'acc3':'hold',zl:'parts',zone:tr.map(x=>fx(x)).join(' · '),stop:floor,sn:'w',t:[base1,bull1],ref:cmp,time:{n:'1',u:'y'},conf:cf(LC.c),chgL:floor,chgDir:-1};
    const CARDS=[cDay,cSwing,cPos,cLong];
    g.JRR.last={sym,name,cmp,chg,stamp,cards:CARDS};

    /* ===== sizing and risk (investor) ===== */
    const atrP=atrD/cmp*100, cut=(lSide==='BUY'?0:lSide==='WAIT'?2:4)+(atrP>4?1:0), sz=(a,b)=>Math.max(0,a-cut)+'–'+Math.max(1,b-cut)+'%';
    const SZ=[['Conservative',sz(4,5),'Three equal parts at '+tr.map(x=>fx(x)).join(' / '),'Exit on a weekly close below '+fx(floor),'3–5 years'],
      ['Balanced',sz(6,8),'Half in '+(pPlan.zone||fx(tr[0]))+', a quarter on a retest, a quarter on a breakout above '+fx(Math.max(H20,cmp*1.01)),'Daily-close stop '+fx(pPlan.sl||floor),'1–3 years'],
      ['Tactical',sz(8,10),'Two parts on the swing plan'+(num(sC.en)?' near '+fx(sC.en):''),'Hard daily-close stop '+fx(sC.sl||pPlan.sl||floor)+'; no averaging down','2–8 weeks']];
    const pes=(P.peers||[]).map(s=>(P.qst&&P.qst[s+'.NS']||[])[3]).filter(x=>num(x)&&x>0).sort((a,b)=>a-b), pMed=pes.length?pes[Math.floor(pes.length/2)]:null, peV=rv(sd.trailingPE);
    const RK=[];
    if(num(peV)&&num(pMed)&&peV>pMed*1.5) RK.push([3,'Valuation','P/E '+peV.toFixed(1)+' vs peer median '+pMed.toFixed(1)+' — de-rating risk if growth slows']);
    else if(num(peV)&&peV>60) RK.push([2,'Valuation','P/E '+peV.toFixed(1)+' — priced for growth']);
    if(num(de)&&de>150) RK.push([2,'Leverage','debt / equity '+(de/100).toFixed(2)+' — track interest cover']);
    if(num(e200)&&cmp<e200) RK.push([3,'Trend','price below the 200-DMA '+fx(e200)+' — long-term trend not yet repaired']);
    if(resUp&&resUp.days>=0&&resUp.days<=10) RK.push([3,'Results gap','results on '+resUp.d+' — a gap can jump past a closing stop; half size']);
    if(pl&&pl.pct>=20) RK.push([3,'Pledge','promoter pledge '+pl.pct.toFixed(1)+'%']);
    if(atrP>4) RK.push([2,'Volatility','daily range '+atrP.toFixed(1)+'% — size smaller']);
    if(av&&av*cmp<5e7) RK.push([2,'Liquidity','about ₹'+fx(av*cmp/1e7,1)+' Cr traded a day — use limit orders']);
    if(fr&&fv<0) RK.push([2,'F&O','futures / options lean bearish ('+esc(fr.label||'')+')']);
    if(num(p52)&&p52>=90) RK.push([1,'Extended','within 10% of the 52-week high — buy dips, not spikes']);
    RK.sort((a,b)=>b[0]-a[0]);

    /* ===== ② COMPANY ===== */
    const biz=ap.longBusinessSummary||'', bz=biz.length>420?biz.slice(0,biz.lastIndexOf('.',420)+1||420):biz;
    const off=(ap.companyOfficers||[]).slice(0,5).map(x=>`<tr><td><b>${esc(x.name||'')}</b></td><td>${esc(x.title||'')}</td></tr>`).join('');
    const mcap=rv(sd.marketCap)||rv(pr.marketCap)||((P.qst&&P.qst[sym+'.NS']||[])[1])||null, pe=rv(sd.trailingPE), pb=rv(ks.priceToBook);
    const fT=[T('Market cap',crore(mcap),(()=>{ const m=(mcap||0)/1e7; return m>=100000?'Large cap':m>=30000?'Mid cap':m>0?'Small cap':''; })(),'xv'),T('P/E · P/B',(pe?pe.toFixed(1):'–')+' · '+(pb?pb.toFixed(1):'–'),num(pMed)?'peer median '+pMed.toFixed(1):pe>60?'expensive':pe&&pe<15?'cheap':'','xb'),T('ROE',pc1(roe),roe>=0.18?'high':roe<0.1?'low':'','xg'),T('Debt / equity',num(de)?(de/100).toFixed(2):'–',de>150?'high debt':de<30?'low debt':'','xo'),T('Op · net margin',pc1(rv(fd.operatingMargins))+' · '+pc1(rv(fd.profitMargins)),'','xv'),T('Dividend yield',pc1(rv(sd.dividendYield),2),(()=>{ const xd=rv(q.calendarEvents&&q.calendarEvents.exDividendDate); return xd&&xd*1000>Date.now()-90*864e5?'ex-div '+new Date(xd*1000).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'2-digit'}):'beta '+(num(rv(sd.beta))?rv(sd.beta).toFixed(2):'–'); })(),'xb'),T('Next results',resUp?resUp.d:'–',resUp?(resUp.days>=0?'in '+resUp.days+' d':''):'','xo'),T('Analyst target',num(tgt)?fx(tgt):'–',num(tgt)?pctS(pct(tgt,cmp)):'','xg')].join('');
    const HP=c0?[['Promoter','pr','#7c3aed'],['FII / FPI','fii','#0ea5e9'],['DII','dii','#10b981'],['Retail','ret','#f59e0b'],['Others','oth','#94a3b8']]:[];
    const dl=k=>c0&&c1&&num(c0[k])&&num(c1[k])?((c0[k]-c1[k])>=0.005?'<span class="up">▲ '+(c0[k]-c1[k]).toFixed(2)+'</span>':(c0[k]-c1[k])<=-0.005?'<span class="dn">▼ '+(c1[k]-c0[k]).toFixed(2)+'</span>':'<span class="mu">–</span>'):'';
    const holdT=c0?`<div class="jHd">${donut(HP.map(x=>[x[0],c0[x[1]],x[2]]))}<table class="jT"><thead><tr><th>Holder</th><th>%</th><th>QoQ</th></tr></thead><tbody>${HP.map(x=>`<tr><td><i class="jDot" style="background:${x[2]}"></i>${x[0]}</td><td class="n"><b>${num(c0[x[1]])?c0[x[1]].toFixed(2):'–'}</b></td><td class="n">${dl(x[1])}</td></tr>`).join('')}<tr><td><i class="jDot" style="background:#34d399"></i>of which MF</td><td class="n">${num(c0.mf)?c0.mf.toFixed(2):'–'}</td><td class="n">${dl('mf')}</td></tr>
      <tr class="${pl&&pl.pct>=20?'bad':''}"><td>🔒 Promoter pledge</td><td class="n"><b class="${pl&&pl.pct>=20?'dn':''}">${pl&&num(pl.pct)?pl.pct.toFixed(2)+'%':'–'}</b></td><td>${pl&&num(pl.pct)?(pl.pct>=50?'⚠ very high':pl.pct>=20?'⚠ high':pl.pct>0?'low':'nil'):''}</td></tr></tbody></table></div><div class="jNt">Quarter ${esc(c0.q)}${c1?' vs '+esc(c1.q):''} · NSE shareholding &amp; pledge filings</div>`:'<div class="jNo">Shareholding for this stock is still being collected from NSE (all listed stocks are added over the next runs).</div>';
    const pq=P.pq||{}, qs=P.qst||{}, sst=(SH.ss&&SH.ss.stocks)||{}, W=(SH.wts&&SH.wts.w)||{}, row=(s,me)=>{ const z=pq[s+'.NS'], y=qs[s+'.NS']||[], st2=sst[s]||{}, c=me?cmp:z&&z[0]||y[0], ch=me?chg:z&&z[0]&&z[1]?pct(z[0],z[1]):null, hi=me?W52.h:(z&&z[8])||y[8], lo=me?W52.l:(z&&z[9])||y[9], pp=num(c)&&hi>lo?(c-lo)/(hi-lo)*100:null;
      const fo=SH.fno&&SH.fno.stocks&&SH.fno.stocks[s], fl=fo?String(fo.label||'').replace(/^Options (bullish|bearish) \((.*)\)$/,(m,a,b)=>(a==='bullish'?'▲ ':'▼ ')+b).replace(/^No clear F&O signal$/,'◆ no clear signal'):'', pe2=me?rv(sd.trailingPE):y[3], mc=me?mcap:y[1];
      return `<tr class="${me?'me':''}"><td><b>${esc(s)}</b></td><td class="n">${fx(c)}</td><td class="n ${cls(ch)}">${pctS(ch)}</td><td class="n">${num(pe2)?pe2.toFixed(1):'–'}</td><td class="n">${mc?crore(mc):W[s]?crore(W[s]):'–'}</td><td>${num(pp)?`<span class="jRg"><i style="left:${Math.max(0,Math.min(100,pp)).toFixed(0)}%"></i></span>`:'–'}</td><td class="n">${num(st2.rsi)?st2.rsi.toFixed(0):'–'}</td><td class="n">${num(st2.dp)?st2.dp+'%':'–'}</td><td class="${fo&&fo.fut_bias+fo.opt_bias>0?'up':fo&&fo.fut_bias+fo.opt_bias<0?'dn':''}">${fo?esc(fl):'<span class="mu">cash only</span>'}</td></tr>`; };
    const peers=P.peers?(P.peers.length?`<table class="jT"><thead><tr><th>Peer</th><th>CMP</th><th>Today</th><th>P/E</th><th>Mcap</th><th>52-wk position</th><th>RSI</th><th>Delivery</th><th>F&amp;O (EOD)</th></tr></thead><tbody>${row(sym,1)}${P.peers.map(s=>row(s,0)).join('')}</tbody></table><div class="jNt">${esc((SH.pbas||{})[sym]||'')}</div>`:'<div class="jNo">No listed peer found for this stock.</div>'):'<div class="jNo">Loading peers…</div>';
    const qRows=qt?qt.slice(-5).map(x=>({q:x.q,rev:x.rev,pat:x.pat})):null;

    /* ===== layout ===== */
    const sec=(n,ic,t,cl2,aud,body,c)=>`<section class="jSec ${cl2}" data-aud="${aud}"><header><span class="jN">${n}</span><b>${ic} ${t}</b>${c!=null?`<span class="jHc">${pill(c)}</span>`:''}</header><div class="jB">${body}</div></section>`;
    const qTbl=qt&&qt.length?`<table class="jT"><thead><tr><th>₹ Cr</th>${qt.slice(-5).map(x=>`<th>${esc(x.q)}</th>`).join('')}</tr></thead><tbody>
      <tr><td>Revenue</td>${qt.slice(-5).map(x=>`<td class="n">${num(x.rev)?fx(x.rev/1e7,0):'–'}</td>`).join('')}</tr><tr><td>Net profit</td>${qt.slice(-5).map(x=>`<td class="n ${x.pat<0?'dn':''}">${num(x.pat)?fx(x.pat/1e7,0):'–'}</td>`).join('')}</tr></tbody></table>
      <div class="jNt">${esc(qSrc||'Yahoo financial summary')}${num(qYoY)?' · latest quarter profit '+pctS(qYoY)+' YoY':''}${num(qRYoY)?', revenue '+pctS(qRYoY)+' YoY':''}</div>`:'';
    const lCard=`<div class="jCd ${lSide==='BUY'?'B':lSide==='SELL'?'S':'W'}"><div class="jCh">${pill(lSide==='BUY'?'ACCUMULATE':lSide==='SELL'?'AVOID':'HOLD')}<span>1–3 years · review every result</span></div>
      <table class="jT jTr"><thead><tr><th>Part</th><th>Buy at</th><th>From CMP</th><th>Size</th></tr></thead><tbody>${tr.map((x,i)=>`<tr><td>${['1st','2nd','3rd'][i]}</td><td class="n"><b>${fx(x)}</b></td><td class="n">${pctS(pct(x,cmp))}</td><td class="n">⅓</td></tr>`).join('')}
       <tr class="bad"><td>Floor</td><td class="n"><b>${fx(floor)}</b></td><td class="n dn">${pctS(pct(floor,cmp))}</td><td>weekly close</td></tr>
       <tr><td>1-yr base</td><td class="n up"><b>${fx(base1)}</b></td><td class="n up">${pctS(pct(base1,cmp))}</td><td><small>growth ${(gg*100).toFixed(0)}%</small></td></tr>
       <tr><td>1-yr bull</td><td class="n up"><b>${fx(bull1)}</b></td><td class="n up">${pctS(pct(bull1,cmp))}</td><td><small>${num(tgt)&&bull1===tick(tgt)?'analyst mean':'growth ×1.5'}</small></td></tr></tbody></table>
      <div class="jCt">${lSide==='SELL'?'Fundamentals and the long-term chart point down — no fresh buying; holders exit on a weekly close below '+fx(floor)+'.':'Average cost if all three parts fill ≈ '+fx(avgC)+'. Exit only on a weekly close below the floor, or on two straight quarters of falling revenue and profit. Scenarios, not forecasts.'}</div></div>`;
    const szT=`<table class="jT"><thead><tr><th>Client profile</th><th>Size (% of equity)</th><th>How to deploy</th><th>Risk control</th><th>Horizon</th></tr></thead><tbody>${SZ.map(r=>`<tr><td><b>${r[0]}</b></td><td class="c"><b>${r[1]}</b></td><td>${esc(r[2])}</td><td>${esc(r[3])}</td><td class="c">${r[4]}</td></tr>`).join('')}</tbody></table><div class="jNt">Caps, not targets${cut?' · reduced '+cut+' pts for '+(lSide!=='BUY'?'a weak long-term view':'')+(atrP>4?(lSide!=='BUY'?' and ':'')+'high volatility':''):''}.</div>`;
    const rkT=RK.length?`<ul class="jRk">${RK.slice(0,4).map(r=>`<li class="r${r[0]}"><b>${r[1]}</b> ${esc(r[2])}</li>`).join('')}</ul>`:'<div class="jNo">No major risk flag from the data.</div>';
    const rtT=`<table class="jT"><thead><tr><th>Period</th><th>${esc(sym)}</th><th>NIFTY 50</th><th>Beat by</th></tr></thead><tbody>${RT.map(r=>`<tr><td>${r.k}</td><td class="n ${cls(r.a)}">${pctS(r.a)}</td><td class="n ${cls(r.b)}">${pctS(r.b)}</td><td class="n ${cls(r.x)}"><b>${num(r.x)?(r.x>=0?'+':'')+r.x.toFixed(1)+' pts':'–'}</b></td></tr>`).join('')}</tbody></table>`;
    const klh=`<div class="jKl"><div class="jKh"><b>🗣 Kya Lagta Hai?</b><span>house view for each kind of client · ${esc(stamp)} IST</span></div><div class="jKcs">${CARDS.map(cardHtml).join('')}</div>
      <div class="jSh"><span>Send / print:</span><button type="button" class="chb" data-pdf="t">📈 Trader Report</button><button type="button" class="chb" data-pdf="i">🏛 Investor Report</button><button type="button" class="chb" data-pdf="a">📑 Full Report</button>
       <span class="jSp"></span><select id="jLang" title="Message language">${Object.keys(TX).map(k=>`<option value="${k}">${TX[k].name}</option>`).join('')}</select>
       <button type="button" class="chb wa" data-wa="t" title="Send the trader view as a WhatsApp text message">🟢 WhatsApp · Trader</button><button type="button" class="chb wa" data-wa="i" title="Send the investor view as a WhatsApp text message">🟢 WhatsApp · Investor</button><button type="button" class="chb" data-wa="a" data-copy="1" data-lab="📋 Copy text">📋 Copy text</button></div></div>`;
    return `<div class="rr jr" id="rr"><style>${CSS}</style>
     <div class="jHead"><div class="jId"><span class="jSy">${esc(sym)}</span><span class="jNm">${esc(name)}</span><div class="rrTags">${ap.sector?'<i>'+esc(ap.sectorDisp||ap.sector)+'</i>':''}${ap.industry?'<i>'+esc(ap.industryDisp||ap.industry)+'</i>':''}<i>${S.ex==='BO'?'BSE':'NSE'}</i><i>${fr?'F&amp;O ✔':'Cash only'}</i>${c0&&num(c0.pr)?'<i>Promoter '+c0.pr.toFixed(1)+'%</i>':''}</div></div>
      <div class="jPx ${chg>=0?'B':'S'}"><small>LTP ${live?'● live':'last'}</small><b>${fx(cmp)}</b><em>${chg==null?'':(chg>=0?'▲ ':'▼ ')+fx(Math.abs(cmp-pc))+' ('+pctS(chg)+')'}</em></div>
      <div class="jSt"><b>📑 Stock Research Report</b><small>${esc(sym)} · ${esc(stamp)} IST</small><button type="button" class="chb" id="rrPrint" title="Print or save as PDF: trader, investor or full report">🖨 Print / PDF ▾</button></div></div>
     ${klh}
     ${sec('①','⚡','Day Trader · Intraday','s1','t',`<div class="jKs">${snap}</div>
      <div class="j3"><div>${callCard(iCall,cmp,live?'same day · exit by 15:15':'plan for the next session')}</div><div>${stratTable(IC)}</div></div>
      <h5>📊 Futures &amp; Options</h5>${FO.html}
      ${news?`<h5>📰 What is moving it <small>last 3 days</small></h5><ul class="jNw">${news}</ul>`:''}`,iCall.side)}
     ${sec('②','🌊','Swing Trader · 1–4 Weeks','s3','t',`<div class="j3"><div>${callCard(swP,cmp,swFirm?(sC.dur||''):'act on the trigger · 1–4 weeks',sNote)}</div><div>${stratTable(SC)}</div></div>
      <div class="jLv"><span><b class="dn">Resistance</b> ${MJ.res.slice(0,3).map(z=>fx(z.v)+' <small>'+pctS(pct(z.v,cmp))+'</small>').join(' · ')||'–'}</span><span><b class="up">Support</b> ${MJ.sup.slice(0,3).map(z=>fx(z.v)+' <small>'+pctS(pct(z.v,cmp))+'</small>').join(' · ')||'–'}</span></div>`,swP.side)}
     ${sec('③','🏛','Company · Management · Holdings · Peers','s2','i',`<div class="j2"><div><h5>🏭 Business &amp; Products</h5><div class="jBz">${bz?esc(bz):'<span class="mu">Loading company profile…</span>'}${ap.website?' <a href="'+esc(ap.website)+'" target="_blank" rel="noopener">'+esc(ap.website.replace(/^https?:\/\//,''))+'</a>':''}${ap.fullTimeEmployees?' · '+fx(ap.fullTimeEmployees,0)+' employees':''}</div>
        <h5>👔 Management</h5>${off?`<table class="jT"><thead><tr><th>Name</th><th>Role</th></tr></thead><tbody>${off}</tbody></table>`:'<div class="jNo">Management list not in the free feed.</div>'}</div>
       <div><h5>💎 Key Fundamentals</h5><div class="jKs f">${fT}</div><h5>🧾 Quarterly Results <small>₹ Cr</small></h5>${bars(qRows,[['rev','Revenue','#6366f1'],['pat','Net profit','#10b981']])}${qTbl}</div></div>
      <div class="j2 hp"><div><h5>👥 Shareholding &amp; Pledge</h5>${holdT}</div><div><h5>🤝 Peers</h5>${peers}</div></div>`)}
     ${sec('④','📈','Short-Term Investor · 1–3 Months','s5','i',`<div class="j3"><div>${callCard(pPlan.side==='SELL'?Object.assign({},pPlan,{side:'AVOID'}):pPlan,cmp,pPlan.time?pPlan.time.n+' weeks to T1':'1–3 months')}</div><div>${stratTable(PC)}</div></div>`,pPlan.side==='SELL'?'AVOID':pPlan.side)}
     ${sec('⑤','🏔','Long-Term Investor · 1–3 Years','s4','i',`<div class="j3"><div>${lCard}</div><div>${stratTable(LC)}</div></div>
      <div class="j2"><div><h5>⚖ Position Size By Client Type</h5>${szT}</div><div><h5>⚠ Key Risks</h5>${rkT}<h5>📊 Returns Vs NIFTY 50</h5>${rtT}</div></div>`,lSide==='BUY'?'ACCUMULATE':lSide==='SELL'?'AVOID':'HOLD')}
     <div class="jNt" data-aud="a">How to read: each horizon's strategies vote; weights favour the rules that held up in the call-book studies (structure, VWAP, F&amp;O, results). Only agreeing strategies are listed, strong dissent is flagged ⚠, the rest is filtered as noise. No chasing after big moves; no intraday call while live data is missing; intraday targets within 1.2 ATR. Sources: live exchange quote and 5-min bars, NSE F&amp;O bhavcopy, NSE results / shareholding / pledge filings, company profile, Google News. Rule-based research, not a personal recommendation.</div></div>
     <h3 class="sec" style="margin-top:18px">🧮 Pivot Calculator Workings <small>advisory, trade view, pivot tables and zones behind the report</small></h3>`; }

  const CSS=`.jr{border:0;border-top:0;padding:0;background:transparent;box-shadow:none}
.jr .jHead{display:grid;grid-template-columns:minmax(0,1.6fr) auto minmax(0,1fr);gap:10px;align-items:center;padding:12px 14px;border-radius:16px;background:linear-gradient(135deg,#0b1f3f 0%,#1e3a8a 45%,#6d28d9 100%);color:#fff;box-shadow:0 10px 24px rgba(30,58,138,.28),inset 0 1px 0 rgba(255,255,255,.18),inset 0 -4px 0 rgba(0,0,0,.25)}
.jr .jSy{font:900 26px Inter,sans-serif;letter-spacing:.02em;margin-right:10px;text-shadow:0 2px 0 rgba(0,0,0,.35)}.jr .jNm{font:700 14px Inter,sans-serif;color:#dbe4ff}
.jr .rrTags i{background:rgba(255,255,255,.14);color:#fde68a;border-color:rgba(255,255,255,.28)}
.jr .jPx{text-align:center;padding:8px 18px;border-radius:14px;min-width:170px;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -4px 0 rgba(0,0,0,.25),0 6px 14px rgba(0,0,0,.3)}.jr .jPx.B{background:linear-gradient(160deg,#34d399,#047857)}.jr .jPx.S{background:linear-gradient(160deg,#fb7185,#be123c)}
.jr .jPx small{display:block;font:800 10px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;opacity:.9}.jr .jPx b{display:block;font:900 26px ui-monospace,Consolas,monospace;text-shadow:0 2px 0 rgba(0,0,0,.3)}.jr .jPx em{font:800 12px Inter,sans-serif;font-style:normal}
.jr .jSt{text-align:right}.jr .jSt b{display:block;font:900 13px Inter,sans-serif;color:#fde68a;letter-spacing:.06em;text-transform:uppercase}.jr .jSt small{display:block;font:600 11px Inter,sans-serif;color:#c7d2fe;margin:2px 0 5px}
.jr .jSum{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:10px 0}
.jr .jSm{border-radius:14px;padding:8px 12px;color:#fff;transform:perspective(600px) rotateX(6deg);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -5px 0 rgba(0,0,0,.22),0 8px 16px rgba(15,23,42,.18);transition:transform .2s}.jr .jSm:hover{transform:perspective(600px) rotateX(0) translateY(-2px)}
.jr .jSm small{display:block;font:800 10.5px Inter,sans-serif;text-transform:uppercase;letter-spacing:.07em;opacity:.92}.jr .jSm b{display:block;font:900 19px Inter,sans-serif;text-shadow:0 2px 0 rgba(0,0,0,.25)}.jr .jSm em{font:700 11px Inter,sans-serif;font-style:normal;opacity:.95}
.jr .jSm.B{background:linear-gradient(150deg,#10b981,#065f46)}.jr .jSm.S{background:linear-gradient(150deg,#f43f5e,#9f1239)}.jr .jSm.W{background:linear-gradient(150deg,#f59e0b,#b45309)}.jr .jSm.I{background:linear-gradient(150deg,#8b5cf6,#4c1d95)}
.jr .jSec{margin:12px 0;border-radius:16px;background:#fff;overflow:hidden;box-shadow:0 10px 26px rgba(15,23,42,.1),0 2px 0 rgba(15,23,42,.05)}
.jr .jSec>header{display:flex;align-items:center;gap:10px;padding:8px 14px;color:#fff;box-shadow:inset 0 -4px 0 rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.25)}.jr .jSec>header b{font:900 15.5px Inter,sans-serif;letter-spacing:.02em;text-shadow:0 2px 0 rgba(0,0,0,.25)}
.jr .jN{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.22);font:900 16px Inter,sans-serif;box-shadow:inset 0 -3px 0 rgba(0,0,0,.2),0 2px 6px rgba(0,0,0,.2)}.jr .jHc{margin-left:auto}
.jr .s5>header{background:linear-gradient(90deg,#3730a3,#6366f1 55%,#06b6d4)}.jr .s5{border:1.5px solid #c7d2fe}.jr .s5 .jT th{background:#3730a3}
.jr .jKl{margin:10px 0;padding:10px 12px;border-radius:16px;background:linear-gradient(135deg,#fffbeb,#fdf4ff 55%,#ecfeff);border:1.5px solid #e9d5a1;box-shadow:0 10px 24px rgba(15,23,42,.1)}
.jr .jKh{display:flex;align-items:baseline;gap:10px;margin-bottom:8px}.jr .jKh b{font:900 18px Inter,sans-serif;color:#7a5a12;text-shadow:0 1px 0 #fff}.jr .jKh span{font:600 11px Inter,sans-serif;color:#64748b}
.jr .jKcs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
.jr .jKc{border-radius:14px;padding:8px 10px;background:#fff;border:1px solid #e2e8f0;border-top:6px solid;box-shadow:0 1px 0 #fff inset,0 4px 0 #dfe5ee,0 10px 18px rgba(15,23,42,.1);transform:perspective(700px) rotateX(3deg);transition:transform .2s}.jr .jKc:hover{transform:perspective(700px) rotateX(0) translateY(-2px)}
.jr .jKc.B{border-top-color:#10b981}.jr .jKc.S{border-top-color:#f43f5e}.jr .jKc.W{border-top-color:#f59e0b}
.jr .jKt{display:flex;justify-content:space-between;gap:6px;font:800 10.5px Inter,sans-serif;color:#475569;text-transform:uppercase;letter-spacing:.03em}.jr .jKt em{font-style:normal;color:#7a5a12;white-space:nowrap}
.jr .jKv{display:block;font:900 16px Inter,sans-serif;margin:4px 0 5px}.jr .jKc.B .jKv{color:#047857}.jr .jKc.S .jKv{color:#be123c}.jr .jKc.W .jKv{color:#b45309}
.jr table.jKg{width:100%;border-collapse:collapse;font:600 11.5px Inter,sans-serif}.jr .jKg td{padding:2px 0;border-bottom:1px dashed #edf1f6;vertical-align:top}.jr .jKg td:first-child{color:#64748b;width:30%;font-weight:700}.jr .jKg td:last-child{font-family:ui-monospace,Consolas,monospace;font-weight:700;color:#0f172a}.jr .jKg small{font-family:Inter,sans-serif;color:#64748b;font-size:10px}
.jr .jKw{margin-top:5px;font:700 10.5px Inter,sans-serif;color:#7c2d12;background:#fff7ed;border-radius:7px;padding:3px 6px}
.jr .jSh{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:9px;font:800 11px Inter,sans-serif;color:#475569}.jr .jSp{flex:1}.jr .jSh select{font:700 11.5px Inter,sans-serif;border:1px solid #cbd5e1;border-radius:8px;padding:3px 6px}.jr .chb.wa{background:#dcfce7;border-color:#22c55e;color:#14532d}
.jr .jRk{list-style:none;margin:0;padding:0;display:grid;gap:5px}.jr .jRk li{padding:5px 9px;border-radius:9px;font:600 11.5px/1.35 Inter,sans-serif;background:#f8fafc;border-left:5px solid #94a3b8}.jr .jRk li b{margin-right:5px}.jr .jRk li.r3{background:#fff1f2;border-color:#e11d48}.jr .jRk li.r2{background:#fff7ed;border-color:#f97316}.jr .jRk li.r1{background:#fefce8;border-color:#eab308}
.jr .jTr td{font-size:11.5px}.jr tr.mu td{color:#94a3b8}
@media(max-width:1100px){.jr .jKcs{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.jr .jKcs{grid-template-columns:1fr}}
.jr .s1>header{background:linear-gradient(90deg,#0369a1,#0ea5e9 60%,#22d3ee)}.jr .s2>header{background:linear-gradient(90deg,#6d28d9,#a855f7 60%,#d946ef)}.jr .s3>header{background:linear-gradient(90deg,#047857,#10b981 60%,#84cc16)}.jr .s4>header{background:linear-gradient(90deg,#c2410c,#f97316 55%,#ec4899)}
.jr .s1{border:1.5px solid #bae6fd}.jr .s2{border:1.5px solid #e9d5ff}.jr .s3{border:1.5px solid #bbf7d0}.jr .s4{border:1.5px solid #fed7aa}
.jr .jB{padding:10px 12px}.jr h5{font:800 12.5px Inter,sans-serif;color:#0f172a;margin:10px 0 5px}.jr h5 small{font:600 10.5px Inter,sans-serif;color:#64748b}
.jr .jKs{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:6px}.jr .jKs.f{grid-template-columns:repeat(4,minmax(0,1fr))}
.jr .jK{border-radius:10px;padding:5px 8px;background:linear-gradient(180deg,#fff,#eef2f8);border:1px solid #dbe2ee;box-shadow:inset 0 1px 0 #fff,0 3px 0 #d3dae6,0 5px 10px rgba(15,23,42,.06);min-width:0}
.jr .jK small{display:block;font:800 9.5px Inter,sans-serif;color:#64748b;text-transform:uppercase;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jr .jK b{display:block;font:800 13.5px ui-monospace,Consolas,monospace;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jr .jK em{display:block;font:700 10.5px Inter,sans-serif;font-style:normal;color:#475569}
.jr .jK.pg{background:linear-gradient(160deg,#34d399,#059669);border-color:#047857;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 3px 0 #065f46}.jr .jK.pr{background:linear-gradient(160deg,#fb7185,#e11d48);border-color:#be123c;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 3px 0 #9f1239}
.jr .jK.pg *,.jr .jK.pr *{color:#fff!important}.jr .jK.th b{color:#047857}.jr .jK.tl b{color:#be123c}
.jr .jK.xv{border-left:4px solid #8b5cf6}.jr .jK.xb{border-left:4px solid #0ea5e9}.jr .jK.xo{border-left:4px solid #f97316}.jr .jK.xg{border-left:4px solid #10b981}
.jr .jRg{display:block;position:relative;height:7px;margin-top:4px;border-radius:5px;background:linear-gradient(90deg,#fb7185,#fde68a 50%,#34d399);box-shadow:inset 0 1px 2px rgba(0,0,0,.25)}.jr .jRg i{position:absolute;top:-3px;width:5px;height:13px;margin-left:-2px;border-radius:3px;background:#0f172a;box-shadow:0 1px 3px rgba(0,0,0,.4)}
.jr td .jRg{width:90px;display:inline-block;vertical-align:middle;margin:0}
.jr .j3{display:grid;grid-template-columns:minmax(280px,.95fr) minmax(0,1.6fr);gap:12px;margin-top:10px;align-items:start}.jr .j3>div:first-child{display:flex;flex-direction:column;gap:8px}
.jr .j2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}.jr .j2>div,.jr .j3>div{min-width:0}
.jr .jCd{border-radius:14px;padding:9px 11px;border:1px solid;box-shadow:0 8px 18px rgba(15,23,42,.12),inset 0 1px 0 #fff}.jr .jCd.B{background:linear-gradient(160deg,#ecfdf5,#d1fae5);border-color:#6ee7b7}.jr .jCd.S{background:linear-gradient(160deg,#fff1f2,#ffe4e6);border-color:#fda4af}.jr .jCd.W{background:linear-gradient(160deg,#fffbeb,#fef3c7);border-color:#fcd34d}
.jr .jCh{display:flex;justify-content:space-between;align-items:center;gap:8px}.jr .jCh span:last-child{font:700 11px Inter,sans-serif;color:#334155;text-align:right}
.jr .jS{display:inline-block;padding:4px 14px;border-radius:999px;font:900 13px Inter,sans-serif;color:#fff;letter-spacing:.04em;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -3px 0 rgba(0,0,0,.25),0 3px 8px rgba(0,0,0,.18)}.jr .jS.B{background:linear-gradient(180deg,#22c55e,#15803d)}.jr .jS.S{background:linear-gradient(180deg,#f43f5e,#be123c)}.jr .jS.W{background:linear-gradient(180deg,#fbbf24,#d97706)}
.jr .jCg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;margin:8px 0 4px}.jr .jTg{background:#fff;border-radius:9px;padding:4px 6px;border:1px solid #e2e8f0;box-shadow:0 2px 0 #d8dee9;text-align:center;min-width:0}
.jr .jTg small{display:block;font:800 9.5px Inter,sans-serif;color:#64748b;text-transform:uppercase}.jr .jTg b{display:block;font:800 12.5px ui-monospace,Consolas,monospace;color:#0f172a}.jr .jTg em{display:block;font:700 10px Inter,sans-serif;font-style:normal}.jr .jTg.e{border-color:#93c5fd;background:#eff6ff}.jr .jTg.s{border-color:#fda4af;background:#fff1f2}
.jr .jCt{font:600 11.5px/1.45 Inter,sans-serif;color:#1e293b;margin-top:4px}
.jr .jLd{position:relative;height:42px;margin:6px 2px 0}.jr .jLt{position:absolute;left:0;right:0;top:20px;height:8px;border-radius:6px;background:linear-gradient(90deg,#f43f5e,#3b82f6 30%,#34d399 60%,#047857);box-shadow:inset 0 2px 3px rgba(0,0,0,.25),0 2px 0 rgba(255,255,255,.8)}
.jr .jLm{position:absolute;top:0;transform:translateX(-50%);text-align:center;white-space:nowrap}.jr .jLm em{display:block;font:800 9px Inter,sans-serif;font-style:normal;color:var(--c)}.jr .jLm b{position:absolute;top:30px;left:50%;transform:translateX(-50%);font:700 9px ui-monospace,monospace;color:#334155}
.jr .jLm::after{content:"";position:absolute;left:50%;top:17px;width:10px;height:14px;margin-left:-5px;border-radius:3px;background:var(--c);box-shadow:0 2px 4px rgba(0,0,0,.35)}.jr .jLm b{display:none}
.jr .jLc{position:absolute;top:14px;transform:translateX(-50%);width:0;height:22px;border-left:2px dashed #0f172a}.jr .jLc em{position:absolute;top:22px;left:-12px;font:900 9px Inter,sans-serif;font-style:normal;color:#0f172a;background:#fde68a;border-radius:4px;padding:0 3px}
.jr .jCs{display:flex;gap:12px;align-items:center;margin-bottom:6px}.jr .jCs>div:last-child{flex:1;min-width:0}.jr .jCs b{display:block;font:900 14px Inter,sans-serif;color:#0f172a}.jr .jCs span{display:block;font:600 11px Inter,sans-serif;color:#64748b;margin-top:2px}
.jr .jBr{display:flex!important;height:10px;border-radius:6px;overflow:hidden;background:#e2e8f0;margin-top:6px;box-shadow:inset 0 1px 2px rgba(0,0,0,.25)}.jr .jBr i{display:block;height:100%}.jr .jBr i.b{background:linear-gradient(180deg,#4ade80,#16a34a)}.jr .jBr i.s{background:linear-gradient(180deg,#fb7185,#e11d48);margin-left:auto}
.jr .jgA{display:flex;justify-content:center}.jr .jgR{width:84px;height:84px;border-radius:50%;display:grid;place-items:center;box-shadow:0 8px 18px rgba(15,23,42,.18),inset 0 -4px 8px rgba(0,0,0,.15)}.jr .jgR>div{width:62px;height:62px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#eef2f8);display:grid;place-content:center;text-align:center;box-shadow:inset 0 2px 6px rgba(0,0,0,.18)}
.jr .jgR b{font:900 13.5px Inter,sans-serif}.jr .jgR small{font:700 9px Inter,sans-serif;color:#64748b;text-transform:uppercase}
.jr table.jT{width:100%;border-collapse:collapse;font:600 12px Inter,system-ui,sans-serif;background:#fff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden}
.jr .jT th{background:#0f172a;color:#e2e8f0;font:800 10px Inter,sans-serif;text-transform:uppercase;letter-spacing:.05em;padding:5px 7px;text-align:left;white-space:nowrap}.jr .s1 .jT th{background:#075985}.jr .s2 .jT th{background:#5b21b6}.jr .s3 .jT th{background:#065f46}.jr .s4 .jT th{background:#9a3412}
.jr .jT td{padding:4px 7px;border-bottom:1px solid #eef2f7;border-right:1px solid #f1f5f9;vertical-align:middle}.jr .jT td.n{text-align:right;font-family:ui-monospace,Consolas,monospace;white-space:nowrap}.jr .jT td.c{text-align:center;white-space:nowrap}.jr .jT td small{font-size:10px;color:#64748b}
.jr .jT tr.kp td:first-child{box-shadow:inset 4px 0 0 #22c55e;font-weight:800}.jr .jT tr.ag td{background:#fff7ed}.jr .jT tr.ag td:first-child{box-shadow:inset 4px 0 0 #f97316;font-weight:800;color:#9a3412}.jr .jT tr.me td{background:#fef9c3;font-weight:800}.jr .jT tr.bad td{background:#fff1f2}
.jr .jW{display:inline-block;width:60px;height:8px;border-radius:4px;background:#e2e8f0;overflow:hidden;vertical-align:middle;box-shadow:inset 0 1px 2px rgba(0,0,0,.2)}.jr .jW i{display:block;height:100%;background:linear-gradient(90deg,#6366f1,#a855f7)}
.jr .jNz{font:600 11px Inter,sans-serif;color:#64748b;margin:5px 2px}.jr .jNt{font:600 10.5px Inter,sans-serif;color:#64748b;margin:6px 2px 0}.jr .jNo{font:600 11.5px Inter,sans-serif;color:#64748b;padding:8px;border:1px dashed #cbd5e1;border-radius:10px;background:#f8fafc}
.jr .jFo.no{display:flex;gap:10px;align-items:center;padding:9px 12px;border-radius:12px;background:linear-gradient(160deg,#f1f5f9,#e2e8f0);box-shadow:inset 0 1px 0 #fff,0 3px 0 #cbd5e1}.jr .jFo.no b{font:900 13px Inter,sans-serif;color:#334155}.jr .jFo.no span{font:600 12px Inter,sans-serif;color:#475569}
.jr .jFg{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px;margin-bottom:8px}.jr .jFt{border-radius:11px;padding:6px 8px;color:#fff;min-width:0;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -4px 0 rgba(0,0,0,.2),0 5px 12px rgba(15,23,42,.15)}
.jr .jFt small{display:block;font:800 9px Inter,sans-serif;text-transform:uppercase;letter-spacing:.05em;opacity:.92}.jr .jFt b{display:block;font:900 13.5px Inter,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 0 rgba(0,0,0,.25)}.jr .jFt em{display:block;font:700 9.5px/1.25 Inter,sans-serif;font-style:normal;opacity:.95}
.jr .jFt.g{background:linear-gradient(160deg,#10b981,#047857)}.jr .jFt.r{background:linear-gradient(160deg,#f43f5e,#9f1239)}.jr .jFt.a{background:linear-gradient(160deg,#f59e0b,#b45309)}.jr .jFt.v{background:linear-gradient(160deg,#6366f1,#4338ca)}
.jr .jNw{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.jr .jNw li{padding:6px 8px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font:600 11.5px/1.35 Inter,sans-serif}.jr .jNw a{color:#1d4ed8;text-decoration:none}.jr .jNw small{display:block;color:#64748b;font-size:10px}
.jr .jBz{font:500 12px/1.5 Inter,sans-serif;color:#334155}
.jr .jQb{display:flex;gap:12px;align-items:flex-end;height:84px;padding:4px 8px 0;border-radius:12px;background:linear-gradient(180deg,#f8fafc,#eef2ff);border:1px solid #e0e7ff}.jr .jQc{display:flex;flex-direction:column;align-items:center;gap:2px;flex:1}.jr .jQc>div{display:inline-flex}.jr .jQc{flex-direction:column}
.jr .jQc{display:grid;grid-template-columns:1fr 1fr;align-items:end;column-gap:3px}.jr .jQc small{grid-column:1/-1;text-align:center;font:700 9.5px Inter,sans-serif;color:#475569}
.jr .jQx i{display:block;width:16px;margin:0 auto;border-radius:4px 4px 1px 1px;background:linear-gradient(90deg,var(--c),color-mix(in srgb,var(--c) 60%,#000));box-shadow:2px 0 0 color-mix(in srgb,var(--c) 55%,#000),0 -2px 0 color-mix(in srgb,var(--c) 70%,#fff)}
.jr .jLg{display:flex;gap:12px;font:700 10.5px Inter,sans-serif;color:#475569;margin-top:4px}.jr .jLg i,.jr .jDot{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}
.jr .jHd{display:grid;grid-template-columns:120px minmax(0,1fr);gap:12px;align-items:center}.jr .jDn{width:116px;height:116px;border-radius:50%;display:grid;place-items:center;box-shadow:0 8px 18px rgba(15,23,42,.2),inset 0 -5px 10px rgba(0,0,0,.18);transform:perspective(400px) rotateX(14deg)}.jr .jDn>div{width:56px;height:56px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#e2e8f0);box-shadow:inset 0 2px 6px rgba(0,0,0,.25)}
.jr .jLv{display:flex;flex-wrap:wrap;gap:8px 20px;margin-top:8px;padding:6px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font:700 12px ui-monospace,Consolas,monospace}.jr .jLv small{color:#64748b;font-size:10px}
@media(max-width:1200px){.jr .jKs{grid-template-columns:repeat(5,minmax(0,1fr))}.jr .jFg{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media(max-width:900px){.jr .jHead{grid-template-columns:1fr}.jr .jSt{text-align:left}.jr .jSum{grid-template-columns:repeat(2,minmax(0,1fr))}.jr .j3,.jr .j2{grid-template-columns:minmax(0,1fr)}.jr .jNw{grid-template-columns:1fr}.jr .jKs.f{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){.jr .jKs{grid-template-columns:repeat(2,minmax(0,1fr))}.jr .jFg{grid-template-columns:repeat(2,minmax(0,1fr))}.jr .jCg{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media print{.jr .jSm{transform:none}.jr .jSec{break-inside:avoid;box-shadow:none}.jr .jSt button{display:none}.jr .jKs{grid-template-columns:repeat(5,minmax(0,1fr))}.jr .jFg{grid-template-columns:repeat(4,minmax(0,1fr))}.jr *{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;
})(window);
