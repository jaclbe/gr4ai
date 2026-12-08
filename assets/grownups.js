/* „Für Erwachsene“-Menü in der Kopfzeile (alle Seiten). Markup: <div class="gu" data-gu> mit
   <button class="gu-btn"> und <div class="gu-menu" hidden>. Aussehen: assets/grownups.css */
(function(){
  "use strict";
  Array.prototype.forEach.call(document.querySelectorAll("[data-gu]"), function(box){
    var btn = box.querySelector(".gu-btn"), menu = box.querySelector(".gu-menu");
    if(!btn || !menu) return;
    function open(){
      menu.hidden = false; btn.setAttribute("aria-expanded", "true");
      var r = menu.getBoundingClientRect();           // nie über den linken Bildschirmrand hinaus
      if(r.left < 8) menu.style.right = (r.left - 8) + "px";
      var first = menu.querySelector("a"); try { first.focus({ preventScroll: true }); } catch(e){}
    }
    function close(ret){
      if(menu.hidden) return;
      menu.hidden = true; btn.setAttribute("aria-expanded", "false"); menu.style.right = "";
      if(ret) btn.focus();
    }
    btn.addEventListener("click", function(){ menu.hidden ? open() : close(true); });
    document.addEventListener("click", function(e){ if(!box.contains(e.target)) close(false); });
    box.addEventListener("focusout", function(e){ var to = e.relatedTarget; if(to && !box.contains(to)) close(false); });
    document.addEventListener("keydown", function(e){
      if(menu.hidden) return;
      if(e.key === "Escape"){ e.preventDefault(); close(true); return; }
      if(e.key === "ArrowDown" || e.key === "ArrowUp"){
        var items = Array.prototype.slice.call(menu.querySelectorAll("a"));
        var i = items.indexOf(document.activeElement);
        i = e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
        e.preventDefault(); items[i].focus();
      }
    });
    window.addEventListener("resize", function(){ close(false); });
  });
})();

/* Handy-UX-Gremium (31.10.2026) */
(function(){
  "use strict";
  /* Sprache weitergeben: wer von der deutschen Lehrerseite in den Guide springt, bekommt
     dort nicht noch einmal den Sprachdialog (z. B. am Beamer vor der Klasse). */
  try {
    if (!localStorage.getItem("gr4ai-lang") && !window.GR4AI_TEXT) {   /* nur auf Erwachsenen-Seiten */
      var l = (document.documentElement.lang || "").slice(0, 2).toLowerCase();
      if (/^(en|de|fr|es|pt|el|it|pl)$/.test(l)) localStorage.setItem("gr4ai-lang", l);
    }
  } catch (e) {}
  /* Breite Lösungstabellen (Karte 1–6) am Handy gedreht: eine Zeile pro Karte statt sieben Spalten */
  Array.prototype.forEach.call(document.querySelectorAll("details.answers table"), function(t){
    var rows = t.rows; if (!rows.length || rows[0].cells.length < 5) return;
    var n = rows[0].cells.length, tt = document.createElement("table"); tt.className = "tx-phone";
    for (var c = 0; c < n; c++) {
      var tr = tt.insertRow();
      for (var r = 0; r < rows.length; r++) {
        var src = rows[r].cells[c]; if (!src) continue;
        var cell = document.createElement(c === 0 || r === 0 ? "th" : "td"); cell.innerHTML = src.innerHTML; tr.appendChild(cell);
      }
    }
    t.classList.add("tx-wide"); t.parentNode.insertBefore(tt, t.nextSibling);
  });
})();
