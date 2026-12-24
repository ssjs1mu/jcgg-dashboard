/* Joshi's Corner - 📺 Live TV for the header of every page (Zee Business, official stream - the same player as the Watchlist).
   A wide rectangle picture with its buttons in a column at its side (not below it), so the picture keeps the full height:
   ⚡ jump to live, ↻ reconnect, ⧉ pop-out on top of every window, ⤢ size, ■ stop, quality. On the picture: ⏪10 / 10⏩, 🔊 mute, volume 0-300%.
   24 Dec 2026 (Joshi): the TV always starts with sound; only the 🔊 button mutes it (kept while you move between pages, a new ▶ start has sound).
   A browser that refuses sound before the first touch of a page plays silently and the sound comes on by itself at the first click or key.
   Only one TV plays across the app's open tabs (BroadcastChannel 'jc-tv', shared with the Watchlist). It starts by itself if it was on last time. */
(function(g){
  if(g.JCTV||g.top!==g) return;
  const TOK='https://03nwj0csy5.execute-api.ap-south-1.amazonaws.com/prod/cf-token', SRC='https://dwby15d04agvq.cloudfront.net/index.m3u8', LIB='https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.17/hls.min.js';
  const lsg=(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } }, lss=(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} };
  const CSS='#jcTV{display:flex;gap:4px;align-items:stretch}#jcTV .tvw{position:relative;width:var(--tvw,300px);aspect-ratio:16/9;background:#000;border-radius:8px;overflow:hidden;border:1px solid rgba(255,241,168,.5);box-shadow:0 0 10px rgba(0,0,0,.4)}'+
   '#jcTV video{width:100%;height:100%;object-fit:contain;display:block;cursor:pointer}#jcTV .tvo{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;color:#fff;font:700 11px Inter,Arial,sans-serif;background:radial-gradient(circle,rgba(30,30,30,.6),rgba(0,0,0,.85))}'+
   '#jcTV .tvo button{border:0;border-radius:999px;padding:6px 16px;background:linear-gradient(180deg,#ffd35c,#d9a21c);color:#1a1030;font:900 12px Inter;cursor:pointer}#jcTV .tvlb{position:absolute;left:5px;top:4px;font:800 9.5px Inter;color:#fff;background:rgba(0,0,0,.55);padding:1px 6px;border-radius:5px;pointer-events:none}'+
   '#jcTV .tvb{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:4px;padding:3px 5px;background:linear-gradient(transparent,rgba(0,0,0,.8));opacity:.85}#jcTV .tvw:hover .tvb{opacity:1}'+
   '#jcTV .tvb button{border:1px solid rgba(255,241,168,.45);background:rgba(0,0,0,.55);color:#FFF6B8;border-radius:5px;height:21px;padding:0 5px;font:800 10.5px Inter,Arial,sans-serif;cursor:pointer;white-space:nowrap}#jcTV .tvb button:hover{background:rgba(255,211,92,.35)}#jcTV .tvb input{flex:1 1 40px;min-width:30px;height:14px;margin:0;accent-color:#ffd35c;cursor:pointer}#jcTV .tvb i{font:800 10px Inter,Arial,sans-serif;font-style:normal;color:#fff;min-width:29px;text-align:right}'+
   '#jcTV .tvsd{position:absolute;right:5px;top:5px;border:0;border-radius:6px;padding:2px 8px;background:#ffd35c;color:#1a1030;font:900 10.5px Inter;cursor:pointer;display:none}'+
   '#jcTV .tvc{display:grid;grid-template-columns:repeat(2,28px);grid-auto-rows:24px;gap:3px;align-content:start}#jcTV .tvc button,#jcTV .tvc select{border:1px solid rgba(255,241,168,.4);background:rgba(0,0,0,.35);color:#FFF6B8;border-radius:5px;font:800 11px Inter,Arial,sans-serif;cursor:pointer;padding:0;min-width:0}'+
   '#jcTV .tvc button:hover{background:rgba(255,211,92,.3)}#jcTV .tvc select{grid-column:span 2;font-size:10px;padding:0 2px}#jcTV .tvc .w2{grid-column:span 2}#jcTV .tvph{width:var(--tvw,300px);aspect-ratio:16/9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;background:#111;color:#eee;border-radius:8px;font:700 11px Inter}'+
   '#jcTV .tvph button{border:0;border-radius:6px;padding:3px 10px;background:#ffd35c;font:900 11px Inter;cursor:pointer}@media(max-width:700px){#jcTV{--tvw:220px}}';
  function mount(el){ if(!el) return; const st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
    el.id='jcTV'; el.innerHTML='<div class="tvw" title="Zee Business live"><video playsinline></video><span class="tvlb">📺 ZEE BUSINESS · <b class="tvs">off</b></span>'+
      '<div class="tvo"><button type="button" class="tvgo" title="Play Zee Business live with sound">▶ Watch live</button><span class="tvm"></span></div><button type="button" class="tvsd" title="The browser holds the sound until the first click">🔊 Tap for sound</button>'+
      '<div class="tvb"><button type="button" data-a="b10" title="Back 10 seconds">⏪10</button><button type="button" data-a="f10" title="Forward 10 seconds">10⏩</button><button type="button" data-a="mu" title="Mute / sound on">🔊</button><input type="range" min="0" max="300" step="5" title="Volume: 0 to 300% (above 100% = louder than the channel)"><i>100%</i></div></div>'+
      '<div class="tvc"><button type="button" data-a="j" title="Jump to live now (skip the delay)">⚡</button>'+
      '<button type="button" data-a="re" title="Reconnect">↻</button><button type="button" data-a="pi" title="Pop out - stays on top and keeps playing while you work">⧉</button>'+
      '<button type="button" data-a="sz" title="Picture size: small · medium · large">⤢</button><button type="button" data-a="off" title="Stop the TV">■</button>'+
      '<select title="Picture quality: a lower quality stays closer to live on a slow line"><option value="a480">Auto ≤480p</option><option value="240">240p</option><option value="360">360p</option><option value="480">480p</option><option value="720">720p</option><option value="amax">Auto max</option></select></div>';
    const $=s=>el.querySelector(s), v=$('video'), go=$('.tvgo'), ov=$('.tvo'), sl=$('.tvs'), sm=$('.tvm'), qs=$('select'), BT={}, B=a=>BT[a]; el.querySelectorAll('[data-a]').forEach(b=>BT[b.dataset.a]=b); const vr=$('.tvb input'), vl=$('.tvb i'), bar=$('.tvb'), sd=$('.tvsd');   /* kept: the picture box moves into the pop-out window */
    const SZ=[220,260,340]; let sz=+lsg('jc_tv_sz',1)||0; const setSz=()=>el.style.setProperty('--tvw',SZ[sz]+'px'); setSz(); B('sz').onclick=()=>{ sz=(sz+1)%SZ.length; lss('jc_tv_sz',sz); setSz(); };
    let hls=null, on=false, fails=0, Q=lsg('jc_tv_q','a480'), DELAY=false, last=-1, stall=0; qs.value=Q; const ch=g.BroadcastChannel?new BroadcastChannel('jc-tv'):null, me='h'+Math.random().toString(36).slice(2);
    const lib=()=>g.Hls?Promise.resolve():new Promise((ok,no)=>{ const e=document.createElement('script'); e.src=LIB; e.onload=ok; e.onerror=()=>no(new Error('player blocked')); document.head.appendChild(e); });
    const stop=()=>{ try{ hls&&hls.destroy(); }catch(e){} hls=null; try{ v.pause(); v.removeAttribute('src'); v.load(); }catch(e){} };
    function applyQ(){ if(!hls||!hls.levels||!hls.levels.length) return; const L=hls.levels; if(Q==='a480'){ let c=0; L.forEach((l,i)=>{ if(l.height<=480) c=i; }); hls.autoLevelCapping=c; hls.currentLevel=-1; }
      else if(Q==='amax'){ hls.autoLevelCapping=-1; hls.currentLevel=-1; } else { let i0=0; L.forEach((l,i)=>{ if(l.height<=+Q) i0=i; }); hls.autoLevelCapping=-1; hls.currentLevel=i0; } }
    qs.onchange=()=>{ Q=qs.value; lss('jc_tv_q',Q); applyQ(); };
    /* volume 0-100% = the player's own volume; above 100% an amplifier with a limiter (no crackle). Kept in jc_tv_vol (older: jc_tv_boost) */
    const AB={ctx:null,g:null}; let vol=+lsg('jc_tv_vol',Math.round((+lsg('jc_tv_boost',1)||1)*100)); if(!(vol>=0&&vol<=300)) vol=100;
    const ss={get(){ try{ return sessionStorage.getItem('jc_tv_mu')==='1'; }catch(e){ return false; } },set(x){ try{ sessionStorage.setItem('jc_tv_mu',x?'1':'0'); }catch(e){} }}; let userMute=ss.get(), held=false;
    function setVol(x){ if(x!=null){ vol=x; lss('jc_tv_vol',x); } v.volume=Math.min(1,vol/100); if(!hls||(!AB.ctx&&vol<=100)) return; try{ if(!AB.ctx){ const C=g.AudioContext||g.webkitAudioContext; if(!C) return; const c=new C(); if(c.state!=='running'&&held){ c.close(); return; } AB.ctx=c; const s=c.createMediaElementSource(v), cp=c.createDynamicsCompressor();
        cp.threshold.value=-14; cp.knee.value=10; cp.ratio.value=6; cp.attack.value=0.003; cp.release.value=0.25; AB.g=c.createGain(); s.connect(AB.g); AB.g.connect(cp); cp.connect(c.destination); } if(AB.ctx.state!=='running') AB.ctx.resume().catch(()=>{}); AB.g.gain.value=Math.max(1,vol/100); }catch(e){} }
    /* play with sound unless muted by the button; when the browser refuses, play silently and give the sound at the first click / key on the page */
    function play(){ v.muted=userMute; const p=v.play(); if(p&&p.catch) p.then(()=>{ held=false; setVol(); sync(); }).catch(e=>{ if(userMute||!e||e.name!=='NotAllowedError') return; held=true; v.muted=true; v.play().catch(()=>{}); sync(); }); }
    const free=()=>{ if(!held||!on) return; held=false; play(); }; ['pointerdown','keydown'].forEach(t=>document.addEventListener(t,free,true));
    const setMute=m=>{ userMute=m; ss.set(m); held=false; if(on){ v.muted=m; if(!m) play(); } sync(); };
    function sync(){ B('mu').textContent=userMute?'🔇':'🔊'; B('mu').title=userMute?'Sound on':'Mute'; sd.style.display=on&&held?'':'none'; vr.value=vol; vl.textContent=vol+'%'; bar.style.display=on?'':'none'; ov.style.display=on?'none':''; }
    async function start(){ on=true; DELAY=false; sl.textContent='connecting…'; sync(); stop();
      try{ const [,r]=await Promise.all([lib(),fetch(TOK,{cache:'no-store'})]); if(!r.ok) throw new Error('token '+r.status); let tk=String((await r.json()).video_token||''); if(!tk) throw new Error('no token'); if(tk[0]!=='?') tk='?akes='+tk;
        if(g.Hls&&Hls.isSupported()){ hls=new Hls({maxBufferLength:10,backBufferLength:90,liveSyncDuration:6,liveMaxLatencyDuration:12,maxLiveSyncPlaybackRate:1.5,liveDurationInfinity:true,startLevel:1,capLevelToPlayerSize:true,abrEwmaDefaultEstimate:900000,enableWorker:true});
          hls.on(Hls.Events.MANIFEST_PARSED,applyQ); hls.on(Hls.Events.ERROR,(e,d)=>{ if(d&&d.fatal) fail(d.details||'stream error'); }); hls.loadSource(SRC+tk); hls.attachMedia(v); }
        else if(v.canPlayType('application/vnd.apple.mpegurl')) v.src=SRC+tk; else throw new Error('browser cannot play this stream');
        play(); fails=0; sl.innerHTML='<span style="color:#3dffb4">● LIVE</span>'; if(ch) ch.postMessage({t:'play',me}); lss('jc_wl_tv',1); sync(); }
      catch(e){ fail(String(e.message||e)); } }
    function fail(why){ fails++; stop(); if(fails>=3){ off('not reachable ('+why+')'); go.textContent='▶ Retry'; return; } sl.textContent='retrying '+fails+'/3…'; setTimeout(start,3000*fails); }
    function off(msg){ on=false; stop(); go.textContent='▶ Watch live'; sl.textContent='off'; sm.textContent=msg||''; sync(); }
    go.onclick=()=>{ userMute=false; ss.set(false); held=false; start(); }; B('mu').onclick=()=>setMute(!userMute); sd.onclick=free;
    vr.oninput=()=>{ setVol(+vr.value); if(userMute&&vol>0) setMute(false); sync(); }; vr.onpointerdown=e=>e.stopPropagation();
    /* 10 s back / forward: after going back the TV stays that much behind (hls.js would otherwise speed up or jump to live) until ⚡, or until forward reaches live */
    const lag=d=>{ DELAY=d; if(hls&&hls.config){ hls.config.maxLiveSyncPlaybackRate=d?1:1.5; hls.config.liveMaxLatencyDuration=d?Infinity:12; if(d) v.playbackRate=1; } };
    const rng=()=>{ const s=v.seekable; return s&&s.length?[s.start(0),s.end(s.length-1)]:null; };
    const live=()=>{ lag(false); if(!on){ start(); return; } const lp=hls&&hls.liveSyncPosition; if(lp!=null&&isFinite(lp)) v.currentTime=lp; else start(); };
    B('b10').onclick=()=>{ if(!on) return; const r=rng(); lag(true); try{ v.currentTime=Math.max(r?r[0]+1:0,v.currentTime-10); }catch(e){} v.play().catch(()=>{}); };
    B('f10').onclick=()=>{ if(!on) return; const lp=hls&&hls.liveSyncPosition; if(lp!=null&&isFinite(lp)&&v.currentTime+10>=lp){ live(); return; } try{ v.currentTime+=10; }catch(e){} v.play().catch(()=>{}); };
    B('j').onclick=live;
    B('re').onclick=()=>{ fails=0; start(); }; B('off').onclick=()=>{ lss('jc_wl_tv',0); off(''); };
    /* pop-out: always-on-top window (document picture-in-picture), else plain picture-in-picture */
    const box=$('.tvw'), ph=document.createElement('div'); ph.className='tvph'; ph.innerHTML='📺 Playing in the pop-out<button type="button">⤺ Bring TV back</button>'; let pip=null;
    const home=()=>{ if(ph.parentNode){ ph.parentNode.insertBefore(box,ph); ph.remove(); } pip=null; B('pi').textContent='⧉'; if(on) v.play().catch(()=>{}); };
    ph.querySelector('button').onclick=()=>{ if(pip){ try{ pip.close(); }catch(e){} } else if(document.pictureInPictureElement) document.exitPictureInPicture().catch(()=>{}); };
    B('pi').onclick=async()=>{ if(pip||document.pictureInPictureElement){ ph.querySelector('button').click(); return; } if(!on) await start();
      if(g.documentPictureInPicture){ try{ pip=await documentPictureInPicture.requestWindow({width:560,height:330}); const d=pip.document, s=d.createElement('style');
          s.textContent='html,body{margin:0;height:100%;background:#000;overflow:hidden}.tvw{width:100%!important;height:100%;position:relative}video{width:100%;height:100%;object-fit:contain}.tvlb{position:absolute;left:6px;top:6px;color:#fff;font:800 11px Arial;background:rgba(0,0,0,.5);padding:2px 6px;border-radius:5px}.tvo,.tvsd{display:none!important}.tvb{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:8px;padding:8px 10px;background:linear-gradient(transparent,rgba(0,0,0,.85))}.tvb button{border:1px solid #ffd35c;background:rgba(0,0,0,.6);color:#FFF6B8;border-radius:6px;padding:5px 9px;font:800 12px Arial;cursor:pointer}.tvb input{flex:1;accent-color:#ffd35c}.tvb i{font:800 12px Arial;font-style:normal;color:#fff}';
          d.head.appendChild(s); d.title="Joshi's Corner · Zee Business live"; box.parentNode.insertBefore(ph,box); d.body.appendChild(box); v.play().catch(()=>{}); pip.addEventListener('pagehide',home); B('pi').textContent='⤺'; return; }catch(e){ pip=null; } }
      try{ await v.requestPictureInPicture(); }catch(e){ sm.textContent='pop-out not available here'; } };
    v.addEventListener('enterpictureinpicture',()=>{ box.parentNode.insertBefore(ph,box.nextSibling); B('pi').textContent='⤺'; }); v.addEventListener('leavepictureinpicture',()=>{ ph.remove(); B('pi').textContent='⧉'; });
    if(ch) ch.onmessage=e=>{ if(e.data&&e.data.t==='play'&&e.data.me!==me&&on) off('playing in another tab'); };
    /* stay at the live edge; reconnect when stuck */
    const edge=()=>{ if(!hls||DELAY){ if(v.paused&&on) v.play().catch(()=>{}); return; } const lp=hls.liveSyncPosition; if(lp!=null&&isFinite(lp)&&v.currentTime<lp-8) v.currentTime=lp; if(v.paused&&on) v.play().catch(()=>{}); };
    setInterval(()=>{ if(!on||!hls) return; edge(); const pd=hls.playingDate, L=pd?Math.round((Date.now()-pd.getTime())/1000):null; if(L!=null&&L>=0&&L<3600) sl.innerHTML='<span style="color:'+(L<=25?'#3dffb4':L<=60?'#ffd24a':'#ff8f9a')+'">● LIVE</span> '+L+'s'; },10000);
    setInterval(()=>{ if(!on||!hls||v.paused||document.hidden) return; if(Math.abs(v.currentTime-last)<0.01){ if(++stall>=2){ stall=0; fails=0; start(); } } else stall=0; last=v.currentTime; },20000);
    document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&on&&(v.paused||!hls)){ fails=0; start(); } });
    v.addEventListener('waiting',()=>{ clearTimeout(v._wt); v._wt=setTimeout(()=>{ if(on&&v.readyState<3){ fails=0; start(); } },8000); });
    setInterval(()=>{ if(on&&!document.hidden) start(); },50*60000);
    sync(); if(+lsg('jc_wl_tv',0)) start(); }
  g.JCTV={mount};
})(window);
