/* Buch-Download (31.10.2026): Papierformat nach der Region des Browsers.
   US Letter für die USA, Kanada, Mexiko, die Philippinen und die Letter-Länder Lateinamerikas, sonst A4.
   Ohne JavaScript: A4 als Hauptlink, US Letter daneben. Gezählt wird jeder Klick als download-pdf-xx (assets/stats.js). */
(function () {
  var LETTER = /-(US|CA|MX|PH|CL|CO|VE|GT|CR|PA|DO|SV|NI|HN|PR)$/i;
  var first = (navigator.languages && navigator.languages[0]) || navigator.language || "";
  if (!LETTER.test(first)) return;
  var links = document.querySelectorAll('a[href*="book/gr4ai-book-"]');
  for (var i = 0; i < links.length; i++) {
    var a = links[i], h = a.getAttribute("href");
    if (/-a4\.pdf$/.test(h)) a.setAttribute("href", h.replace(/-a4\.pdf$/, "-letter.pdf"));
    else if (/-letter\.pdf$/.test(h)) {
      a.setAttribute("href", h.replace(/-letter\.pdf$/, "-a4.pdf"));
      if (a.getAttribute("data-alt-a4")) a.textContent = a.getAttribute("data-alt-a4");
    }
  }
})();
