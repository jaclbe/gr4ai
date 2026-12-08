/* teachers-Seiten: gemeinsames Verhalten aller sechs Sprachen (seit 31.10.2026). Ändern: nur hier. */
  document.getElementById('yr').textContent = new Date().getFullYear();
  /* Beim Drucken alle aufklappbaren Teile oeffnen, danach wieder wie vorher */
  (function(){
    var was = [];
    window.addEventListener('beforeprint', function(){ was = [].map.call(document.querySelectorAll('details'), function(d){ var o = d.open; d.open = true; return o; }); });
    window.addEventListener('afterprint', function(){ [].forEach.call(document.querySelectorAll('details'), function(d, i){ d.open = was[i]; }); });
  })();
/* Gremium 31.10.2026: Knopf druckt nur seine Stunde */
document.querySelectorAll("[data-print-lesson]").forEach(function(b){ b.addEventListener("click", function(){ document.body.setAttribute("data-print", b.getAttribute("data-print-lesson")); window.print(); }); });
window.addEventListener("afterprint", function(){ document.body.removeAttribute("data-print"); });
