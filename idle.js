/* Joshi's Corner - idle pages. Only the header, Buzzer and Portfolio stay live all the time (and the call popups, signals.js, on whichever page is open).
   Every other page runs its timers only while it is on screen, so a page that is closed, covered or in a background tab costs no data-backend quota.
   The Watchlist is idle for now: no background timers at all (it loads when opened). Header / popup scripts use window.__rawSI (the real setInterval). */
(function(){
  var raw=window.setInterval; window.__rawSI=raw.bind(window);
  var page=(location.pathname.split('/').pop()||'index.html').toLowerCase();
  if(/^(buzzer|portfolio)\.html$/.test(page)) return;
  var STOP=/^watchlist\.html$/.test(page);
  function onScr(){ try{ if(document.hidden) return false; if(window.parent!==window&&window.parent.JCVIS) return !!window.parent.JCVIS(window); if(window.JCVIS) return !!window.JCVIS(window); }catch(e){} return true; }
  window.setInterval=function(fn,ms){
    if(typeof fn!=='function') return raw.apply(window,arguments);
    var a=[].slice.call(arguments,2);
    if(STOP) return raw.call(window,function(){},ms||1000);
    return raw.call(window,function(){ if(onScr()) fn.apply(this,a); },ms);
  };
})();
