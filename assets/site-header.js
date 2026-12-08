/* GR4AI Kopfzeile der Über- und Lehrerseiten: Sprachwahl.
   Quelle: Claude outputs/header_master.py erzeugt das Markup, dieses Skript macht es lebendig.
   Seit 30.10.2026 ohne Kapitel-Auswahl (dort steht der Knopf „Zum Guide“);
   „Für Erwachsene“ kommt aus assets/grownups.js. */
(function(){
  "use strict";
  var hd = document.getElementById("gh-header");
  var lbtn = document.getElementById("gh-lang"), lp = document.getElementById("gh-langs");
  if(!hd || !lbtn || !lp) return;
  function below(){ return Math.round(hd.getBoundingClientRect().bottom + 10); }
  function openLang(){
    lp.hidden = false; lbtn.setAttribute("aria-expanded", "true");
    var r = lbtn.getBoundingClientRect();
    lp.style.top = below() + "px";
    lp.style.left = Math.round(Math.max(16, Math.min(r.right - lp.offsetWidth, window.innerWidth - lp.offsetWidth - 16))) + "px";
    var c = lp.querySelector("a[aria-current]") || lp.querySelector("a"); try { c.focus({ preventScroll: true }); } catch(e){}
  }
  function closeLang(ret){
    if(lp.hidden) return;
    lp.hidden = true; lbtn.setAttribute("aria-expanded", "false");
    if(ret) lbtn.focus();
  }
  lbtn.addEventListener("click", function(){ lp.hidden ? openLang() : closeLang(true); });
  lp.addEventListener("focusout", function(e){ var to = e.relatedTarget; if(to && !lp.contains(to) && to !== lbtn) closeLang(false); });
  document.addEventListener("click", function(e){ if(!lp.hidden && !lp.contains(e.target) && !lbtn.contains(e.target)) closeLang(false); });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !lp.hidden){ e.preventDefault(); closeLang(true); } });
  window.addEventListener("resize", function(){ if(!lp.hidden) closeLang(false); });
})();
