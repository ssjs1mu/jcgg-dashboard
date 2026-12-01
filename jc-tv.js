/* Joshi's Corner - 📺 Live TV for the header of every page (Zee Business, official stream - the same player as the Watchlist).
   A wide rectangle picture with its buttons in a column at its side (not below it), so the picture keeps the full height:
   ▶ / ■ play · stop, 🔇 sound, ⚡ jump to live, ⟲10s back 10 s, 100% volume maximizer, quality, ↻ reconnect, ⧉ pop-out on top of every window.
   Only one TV plays across the app's open tabs (BroadcastChannel 'jc-tv', shared with the Watchlist). It starts by itself if it was on last time. */
(function(g){
  if(g.JCTV||g.top!==g) return;
  const TOK='https://03nwj0csy5.execute-api.ap-south-1.amazonaws.com/prod/cf-token', SRC='https://dwby15d04agvq.cloudfront.net/index.m3u8', LIB='https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.17/hls.min.js';
  const lsg=(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } }, lss=(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} };
  const CSS='#jcTV{display:flex;gap:4px;align-items:stretch}#jcTV .tvw{position:relative;width:var(--tvw,300px);aspect-ratio:16/9;background:#000;border-radius:8px;overflow:hidden;border:1px solid rgba(255,241,168,.5);box-shadow:0 0 10px rgba(0,0,0,.4)}'+
   '#jcTV video{width:100%;height:100%;object-fit:contain;display:block;cursor:pointer}#jcTV .tvo{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;color:#fff;font:700 11px Inter,Arial,sans-serif;background:radial-gradient(circle,rgba(30,30,30,.6),rgba(0,0,0,.85))}'+
   '#jcTV .tvo button{border:0;border-radius:999px;padding:6px 16px;background:linear-gradient(180deg,#ffd35c,#d9a21c);color:#1a1030;font:900 12px Inter;cursor:pointer}#jcTV .tvlb{position:absolute;left:5px;top:4px;font:800 9.5px Inter;color:#fff;background:rgba(0,0,0,.55);padding:1px 6px;border-radius:5px;pointer-events:none}'+
   '#jcTV .tvsd{position:absolute;right:5px;bottom:5px;border:0;border-radius:6px;padding:2px 8px;background:#ffd35c;color:#1a1030;font:900 10.5px Inter;cursor:pointer;display:none}'+
   '#jcTV .tvc{display:grid;grid-template-columns:repeat(2,28px);grid-auto-rows:24px;gap:3px;align-content:start}#jcTV .tvc button,#jcTV .tvc select{border:1px solid rgba(255,241,168,.4);background:rgba(0,0,0,.35);color:#FFF6B8;border-radius:5px;font:800 11px Inter,Arial,sans-serif;cursor:pointer;padding:0;min-width:0}'+
   '#jcTV .tvc button:hover{background:rgba(255,211,92,.3)}#jcTV .tvc select{grid-column:span 2;font-size:10px;padding:0 2px}#jcTV .tvc .w2{grid-column:span 2}#jcTV .tvph{width:var(--tvw,300px);aspect-ratio:16/9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;background:#111;color:#eee;border-radius:8px;font:700 11px Inter}'+
   '#jcTV .tvph button{border:0;border-radius:6px;padding:3px 10px;background:#ffd35c;font:900 11px Inter;cursor:pointer}@media(max-width:700px){#jcTV{--tvw:220px}}';
  function mount(el){ if(!el) return; const st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
    el.id='jcTV'; el.innerHTML='<div class="tvw" title="Zee Business live · tap the picture for sound on / off"><video playsinline muted></video><span class="tvlb">📺 ZEE BUSINESS · <b class="tvs">off</b></span>'+
      '<div class="tvo"><button type="button" class="tvgo" title="Play Zee Business live with sound">▶ Watch live</button><span class="tvm"></span></div><button type="button" class="tvsd" title="Turn the sound on">🔊 Tap for sound</button></div>'+
      '<div class="tvc"><button type="button" data-a="mu" title="Sound on / off">🔇</button><button type="button" data-a="j" title="Jump to live now (skip the delay)">⚡</button>'+
      '<button type="button" data-a="b10" title="Back 10 seconds">⟲</button><button type="button" data-a="bo" title="Volume maximizer: 100% → 150% → 200% → 300%">1x</button>'+
      '<button type="button" data-a="re" title="Reconnect">↻</button><button type="button" data-a="pi" title="Pop out - stays on top and keeps playing while you work">⧉</button>'+
      '<button type="button" data-a="sz" title="Picture size: small · medium · large">⤢</button><button type="button" data-a="off" title="Stop the TV">■</button>'+
      '<select title="Picture quality: a lower quality stays closer to live on a slow line"><option value="a480">Auto ≤480p</option><option value="240">240p</option><option value="360">360p</option><option value="480">480p</option><option value="720">720p</option><option value="amax">Auto max</option></select></div>';
    const $=s=>el.querySelector(s), v=$('video'), go=$('.tvgo'), ov=$('.tvo'), sl=$('.tvs'), sm=$('.tvm'), qs=$('select'), B=a=>el.querySelector('[data-a="'+a+'"]');
    const SZ=[220,260,340]; let sz=+lsg('jc_tv_sz',1)||0; const setSz=()=>el.style.setProperty('--tvw',SZ[sz]+'px'); setSz(); B('sz').onclick=()=>{ sz=(sz+1)%SZ.length; lss('jc_tv_sz',sz); setSz(); };
    let hls=null, on=false, fails=0, Q=lsg('jc_tv_q','a480'), BACK10=0, last=-1, stall=0; qs.value=Q; const ch=g.BroadcastChannel?new BroadcastChannel('jc-tv'):null, me='h'+Math.random().toString(36).slice(2);
    const lib=()=>g.Hls?Promise.resolve():new Promise((ok,no)=>{ const e=document.createElement('script'); e.src=LIB; e.onload=ok; e.onerror=()=>no(new Error('player blocked')); document.head.appendChild(e); });
    const stop=()=>{ try{ hls&&hls.destroy(); }catch(e){} hls=null; try{ v.pause(); v.removeAttribute('src'); v.load(); }catch(e){} };
    function applyQ(){ if(!hls||!hls.levels||!hls.levels.length) return; const L=hls.levels; if(Q==='a480'){ let c=0; L.forEach((l,i)=>{ if(l.height<=480) c=i; }); hls.autoLevelCapping=c; hls.currentLevel=-1; }
      else if(Q==='amax'){ hls.autoLevelCapping=-1; hls.currentLevel=-1; } else { let i0=0; L.forEach((l,i)=>{ if(l.height<=+Q) i0=i; }); hls.autoLevelCapping=-1; hls.currentLevel=i0; } }
    qs.onchange=()=>{ Q=qs.value; lss('jc_tv_q',Q); applyQ(); };
    const AB={ctx:null,g:null,lv:+lsg('jc_tv_boost',1)||1}, BL=[1,1.5,2,3];
    function boost(lv){ if(lv!=null){ AB.lv=lv; lss('jc_tv_boost',lv); } if(!hls||(!AB.ctx&&AB.lv<=1)) return; try{ if(!AB.ctx){ const C=g.AudioContext||g.webkitAudioContext; if(!C) return; AB.ctx=new C(); const s=AB.ctx.createMediaElementSource(v), cp=AB.ctx.createDynamicsCompressor();
        cp.threshold.value=-14; cp.knee.value=10; cp.ratio.value=6; cp.attack.value=0.003; cp.release.value=0.25; AB.g=AB.ctx.createGain(); s.connect(AB.g); AB.g.connect(cp); cp.connect(AB.ctx.destination); } if(AB.ctx.state!=='running') AB.ctx.resume().catch(()=>{}); AB.g.gain.value=AB.lv; }catch(e){} }
    const soundOn=()=>{ v.muted=false; v.volume=1; boost(); v.play().catch(()=>{}); };
    function sync(){ B('mu').textContent=v.muted?'🔇':'🔊'; $('.tvsd').style.display=on&&v.muted?'':'none'; B('bo').textContent=AB.lv+'x'; ov.style.display=on?'none':''; }
    async function start(){ on=true; sl.textContent='connecting…'; sync(); stop();
      try{ const [,r]=await Promise.all([lib(),fetch(TOK,{cache:'no-store'})]); if(!r.ok) throw new Error('token '+r.status); let tk=String((await r.json()).video_token||''); if(!tk) throw new Error('no token'); if(tk[0]!=='?') tk='?akes='+tk;
        if(g.Hls&&Hls.isSupported()){ hls=new Hls({maxBufferLength:10,backBufferLength:6,liveSyncDuration:6,liveMaxLatencyDuration:12,maxLiveSyncPlaybackRate:1.5,liveDurationInfinity:true,startLevel:1,capLevelToPlayerSize:true,abrEwmaDefaultEstimate:900000,enableWorker:true});
          hls.on(Hls.Events.MANIFEST_PARSED,applyQ); hls.on(Hls.Events.ERROR,(e,d)=>{ if(d&&d.fatal) fail(d.details||'stream error'); }); hls.loadSource(SRC+tk); hls.attachMedia(v); }
        else if(v.canPlayType('application/vnd.apple.mpegurl')) v.src=SRC+tk; else throw new Error('browser cannot play this stream');
        boost(); v.play().catch(()=>{ v.muted=true; v.play().catch(()=>{}); }); fails=0; sl.innerHTML='<span style="color:#3dffb4">● LIVE</span>'; if(ch) ch.postMessage({t:'play',me}); lss('jc_wl_tv',1); sync(); }
      catch(e){ fail(String(e.message||e)); } }
    function fail(why){ fails++; stop(); if(fails>=3){ off('not reachable ('+why+')'); go.textContent='▶ Retry'; return; } sl.textContent='retrying '+fails+'/3…'; setTimeout(start,3000*fails); }
    function off(msg){ on=false; stop(); go.textContent='▶ Watch live'; sl.textContent='off'; sm.textContent=msg||''; sync(); }
    go.onclick=()=>{ soundOn(); start(); }; const mute=()=>{ if(v.muted) soundOn(); else v.muted=true; sync(); }; B('mu').onclick=mute; v.onclick=mute; $('.tvsd').onclick=()=>{ soundOn(); sync(); }; v.addEventListener('volumechange',sync);
    B('bo').onclick=()=>{ boost(BL[(BL.indexOf(AB.lv)+1)%BL.length]); if(v.muted) soundOn(); sync(); };
    B('b10').onclick=()=>{ if(!on) return; try{ v.currentTime=Math.max(0,v.currentTime-10); BACK10=Date.now(); }catch(e){} v.play().catch(()=>{}); };
    B('j').onclick=()=>{ BACK10=0; if(!on){ start(); return; } const lp=hls&&hls.liveSyncPosition; if(lp!=null&&isFinite(lp)) v.currentTime=lp; else start(); };
    B('re').onclick=()=>{ fails=0; start(); }; B('off').onclick=()=>{ lss('jc_wl_tv',0); off('stopped'); };
    /* pop-out: always-on-top window (document picture-in-picture), else plain picture-in-picture */
    const box=$('.tvw'), ph=document.createElement('div'); ph.className='tvph'; ph.innerHTML='📺 Playing in the pop-out<button type="button">⤺ Bring TV back</button>'; let pip=null;
    const home=()=>{ if(ph.parentNode){ ph.parentNode.insertBefore(box,ph); ph.remove(); } pip=null; B('pi').textContent='⧉'; if(on) v.play().catch(()=>{}); };
    ph.querySelector('button').onclick=()=>{ if(pip){ try{ pip.close(); }catch(e){} } else if(document.pictureInPictureElement) document.exitPictureInPicture().catch(()=>{}); };
    B('pi').onclick=async()=>{ if(pip||document.pictureInPictureElement){ ph.querySelector('button').click(); return; } if(!on) await start();
      if(g.documentPictureInPicture){ try{ pip=await documentPictureInPicture.requestWindow({width:560,height:330}); const d=pip.document, s=d.createElement('style');
          s.textContent='html,body{margin:0;height:100%;background:#000;overflow:hidden}.tvw{width:100%!important;height:100%;position:relative}video{width:100%;height:100%;object-fit:contain}.tvlb{position:absolute;left:6px;top:6px;color:#fff;font:800 11px Arial;background:rgba(0,0,0,.5);padding:2px 6px;border-radius:5px}.tvo,.tvsd{display:none!important}';
          d.head.appendChild(s); d.title="Joshi's Corner · Zee Business live"; box.parentNode.insertBefore(ph,box); d.body.appendChild(box); v.play().catch(()=>{}); pip.addEventListener('pagehide',home); B('pi').textContent='⤺'; return; }catch(e){ pip=null; } }
      try{ await v.requestPictureInPicture(); }catch(e){ sm.textContent='pop-out not available here'; } };
    v.addEventListener('enterpictureinpicture',()=>{ box.parentNode.insertBefore(ph,box.nextSibling); B('pi').textContent='⤺'; }); v.addEventListener('leavepictureinpicture',()=>{ ph.remove(); B('pi').textContent='⧉'; });
    if(ch) ch.onmessage=e=>{ if(e.data&&e.data.t==='play'&&e.data.me!==me&&on) off('playing in another tab'); };
    /* stay at the live edge; reconnect when stuck */
    const edge=()=>{ if(!hls||Date.now()-BACK10<20000) return; const lp=hls.liveSyncPosition; if(lp!=null&&isFinite(lp)&&v.currentTime<lp-8) v.currentTime=lp; if(v.paused&&on) v.play().catch(()=>{}); };
    setInterval(()=>{ if(!on||!hls) return; edge(); const pd=hls.playingDate, L=pd?Math.round((Date.now()-pd.getTime())/1000):null; if(L!=null&&L>=0&&L<3600) sl.innerHTML='<span style="color:'+(L<=25?'#3dffb4':L<=60?'#ffd24a':'#ff8f9a')+'">● LIVE</span> '+L+'s'; },10000);
    setInterval(()=>{ if(!on||!hls||v.paused||document.hidden) return; if(Math.abs(v.currentTime-last)<0.01){ if(++stall>=2){ stall=0; fails=0; start(); } } else stall=0; last=v.currentTime; },20000);
    document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&on&&(v.paused||!hls)){ fails=0; start(); } });
    v.addEventListener('waiting',()=>{ clearTimeout(v._wt); v._wt=setTimeout(()=>{ if(on&&v.readyState<3){ fails=0; start(); } },8000); });
    setInterval(()=>{ if(on&&!document.hidden) start(); },50*60000);
    sync(); if(+lsg('jc_wl_tv',0)) start(); }
  g.JCTV={mount};
})(window);
