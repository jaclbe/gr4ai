/* slides-Seiten: gemeinsames Verhalten aller sechs Sprachen (seit 31.10.2026). Ändern: nur hier. */
(function(){
  var sl=[].slice.call(document.querySelectorAll('.slide')),i=0,pg=document.getElementById('pg'),tm=document.getElementById('tm');
  var tmr=null,left=0;
  function show(n){i=Math.max(0,Math.min(sl.length-1,n));sl.forEach(function(s,k){s.classList.toggle('on',k===i)});pg.textContent=(i+1)+' / '+sl.length;
    try{history.replaceState(null,'','#'+(i+1))}catch(e){} stop();var m=sl[i].getAttribute('data-min');tm.textContent=m?m+':00':'';}
  function stop(){if(tmr){clearInterval(tmr);tmr=null}}
  function toggleTimer(){var m=+sl[i].getAttribute('data-min');if(!m)return;if(tmr){stop();return}left=m*60;tick();tmr=setInterval(tick,1000)}
  function tick(){var a=Math.floor(left/60),b=left%60;tm.textContent=a+':'+(b<10?'0':'')+b;if(left<=0){stop();tm.textContent='0:00'}left--}
  function go(d){show(i+d)}
  document.addEventListener('keydown',function(e){
    if(e.key==='ArrowRight'||e.key==='PageDown'||e.key===' '){e.preventDefault();go(1)}
    else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();go(-1)}
    else if(e.key==='Home')show(0);else if(e.key==='End')show(sl.length-1);
    else if(e.key==='f'||e.key==='F'){try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}catch(x){}}
    else if(e.key==='t'||e.key==='T')toggleTimer();
    else if(e.key==='n'||e.key==='N')document.body.classList.toggle('notes');
  });
  document.getElementById('prev').onclick=function(){go(-1)};document.getElementById('next').onclick=function(){go(1)};
  document.getElementById('tbtn').onclick=toggleTimer;
  document.getElementById('nbtn').onclick=function(){document.body.classList.toggle('notes')};
  document.getElementById('fbtn').onclick=function(){try{document.documentElement.requestFullscreen()}catch(x){}};
  document.querySelector('.stage').addEventListener('click',function(e){if(e.target.closest('a,button'))return;var r=this.getBoundingClientRect();(e.clientX-r.left<r.width*.25)?go(-1):go(1)});
  var h=parseInt((location.hash||'').slice(1),10);show(h>0?h-1:0);
})();
/* Handy (Gremium 31.10.2026): Wischen zum Blättern, keine Tastenhinweise ohne Tastatur, Pfeile statt Wörter */
(function(){
  var touch = window.matchMedia('(hover: none)').matches, small = window.matchMedia('(max-width: 600px)').matches;
  if (touch) ['nbtn','fbtn','tbtn'].forEach(function(id){ var b = document.getElementById(id); if (b) b.textContent = b.textContent.replace(/\s*\([A-Z]\)\s*$/, ''); });
  if (small) [['prev','←'],['next','→']].forEach(function(p){ var b = document.getElementById(p[0]); if (b){ b.setAttribute('aria-label', b.textContent.replace(/[←→]/g,'').trim()); b.textContent = p[1]; } });
  var st = document.querySelector('.stage'), sw = null; if (!st) return;
  st.addEventListener('touchstart', function(e){ var t = e.touches[0]; sw = { x: t.clientX, y: t.clientY }; }, { passive: true });
  st.addEventListener('touchend', function(e){
    if (!sw) return; var t = e.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y; sw = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)){ var b = document.getElementById(dx < 0 ? 'next' : 'prev'); if (b) b.click(); st.__swiped = Date.now(); }
  });
  st.addEventListener('click', function(e){ if (st.__swiped && Date.now() - st.__swiped < 400){ e.stopImmediatePropagation(); } }, true);
})();
