/* GR4AI visitor counting with GoatCounter (https://www.goatcounter.com).
 *
 * What it counts: page views (GoatCounter works out the country from the
 * visit and then throws the address away) and a few events:
 *   quiz-completed-xx      the final quiz was finished          (xx = page language)
 *   certificate-xx         a certificate PDF was made
 *   language-xx            a language was chosen (globe or language links)
 *   download-pdf-xx        a link to a .pdf file was clicked
 *   download-carousel-xx   the LinkedIn carousel was downloaded (xx = language of the file;
 *                          any link with data-count="name" is counted under that name)
 *   gallery-open-xx        the drawing gallery was opened in a new tab
 * No cookies, no localStorage, nothing about who the visitor is.
 *
 * SWITCHING IT ON: put the GoatCounter code between the quotes below.
 * For https://gr4ai.goatcounter.com the code is "gr4ai". Empty = off.
 *
 * Pages report events by firing   gr4ai:count   with the event name as detail:
 *   document.dispatchEvent(new CustomEvent("gr4ai:count", { detail: "quiz-completed-en" }));
 */
(function () {
  "use strict";

  var CODE = "gr4ai";   // <-- GoatCounter code: https://gr4ai.goatcounter.com

  var queue = [];
  function count(name) {
    if (window.goatcounter && window.goatcounter.count) {
      window.goatcounter.count({ path: name, title: name, event: true });
    } else {
      queue.push(name);
    }
  }

  // Events are listened for even while counting is off, so nothing on the
  // pages needs to change when the code is filled in.
  document.addEventListener("gr4ai:count", function (e) {
    if (CODE && e && typeof e.detail === "string") count(e.detail);
  });

  if (!CODE) return;

  var lang = (document.documentElement.lang || "en").slice(0, 2).toLowerCase();

  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (a.getAttribute("data-count")) count(a.getAttribute("data-count"));   // eigener Name, z. B. download-carousel-en (01.11.2026)
    else if (/\.pdf(?:[?#]|$)/i.test(href)) count("download-pdf-" + lang);
    else if (a.closest(".lang-switch") && a.hreflang) count("language-" + a.hreflang.slice(0, 2).toLowerCase());
    else if (/padlet\.com/i.test(href)) count("gallery-open-" + lang);
  }, true);

  var s = document.createElement("script");
  s.async = true;
  s.src = "assets/goatcounter-count-2.7.0.js";
  s.setAttribute("data-goatcounter", "https://" + CODE + ".goatcounter.com/count");
  s.onload = function () {
    var q = queue; queue = [];
    q.forEach(count);
  };
  document.head.appendChild(s);
  /* ---- Besucherzähler im Fuß, wie auf Webseiten der 90er (26.10.2026) ----
     Holt die Gesamtzahl von GoatCounter (/counter/TOTAL.json) und zeigt sie
     als Zählwerk mit Ziffernkästchen. Dafür muss in GoatCounter unter
     Settings „Allow adding visitor counts on your website“ eingeschaltet
     sein; sonst antwortet GoatCounter mit einem Fehler und der Zähler bleibt
     einfach weg. GoatCounter rechnet die Zahl höchstens alle vier Stunden neu.
     Es wird nichts über den Besucher geschickt, nur die Zahl abgeholt. */
  var HITS_LABEL = {
    it: "Visite finora",
    pl: "Odwiedzający do tej pory",
    en: "Visitors so far", de: "Besuche bisher", fr: "Visites jusqu’ici",
    es: "Visitas hasta ahora", pt: "Visitas até agora", el: "Επισκέψεις μέχρι τώρα"
  };
  function hits() {
    var foot = document.querySelector("footer.site");
    if (!foot || !window.fetch || !window.Promise) return;
    fetch("https://" + CODE + ".goatcounter.com/counter/TOTAL.json", { credentials: "omit" })
      .then(function (r) { if (!r.ok) throw r.status; return r.json(); })
      .then(function (d) {
        var n = parseInt(String(d && d.count || "").replace(/[^0-9]/g, ""), 10);
        if (!n) return;
        show(foot, n);
      })
      .catch(function () {});
  }
  function show(foot, n) {
    if (!document.getElementById("gr-hits-css")) {
      var st = document.createElement("style");
      st.id = "gr-hits-css";
      st.textContent =
        ".gr-hits{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;margin:0 auto 26px;padding:0 16px}" +
        ".gr-hits-l{font:600 13px/1.2 Inter,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-soft,#4A5159)}" +
        ".gr-hits-d{display:inline-flex;gap:3px;padding:4px;background:#15171A;border-radius:8px;box-shadow:3px 3px 0 rgba(21,23,26,.25)}" +
        ".gr-hits-d span{display:inline-flex;align-items:center;justify-content:center;width:22px;height:30px;border-radius:4px;" +
          "background:linear-gradient(#2B3036 0 50%,#22262B 50% 100%);color:#FFE66D;" +
          "font:700 19px/1 ui-monospace,'SF Mono',Menlo,Consolas,'Courier New',monospace;font-variant-numeric:tabular-nums;" +
          "box-shadow:inset 0 1px 0 rgba(255,255,255,.08)}";
      document.head.appendChild(st);
    }
    var lang = (document.documentElement.lang || "en").slice(0, 2).toLowerCase();
    var label = HITS_LABEL[lang] || HITS_LABEL.en;
    var box = document.createElement("div");
    box.className = "gr-hits";
    box.setAttribute("role", "img");
    box.setAttribute("aria-label", label + ": " + n);
    box.innerHTML = '<span class="gr-hits-l" aria-hidden="true"></span><span class="gr-hits-d" aria-hidden="true"></span>';
    box.firstChild.textContent = label;
    var digits = String(n); while (digits.length < 6) digits = "0" + digits;
    var holder = box.lastChild, cells = [];
    for (var i = 0; i < digits.length; i++) { var c = document.createElement("span"); c.textContent = "0"; holder.appendChild(c); cells.push(c); }
    foot.insertBefore(box, foot.firstChild);

    // Einmal hochzählen, sobald der Fuß ins Bild kommt.
    var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function paint(v) { var s = String(v); while (s.length < digits.length) s = "0" + s; for (var k = 0; k < cells.length; k++) cells[k].textContent = s.charAt(k); }
    function run() {
      if (calm || !window.requestAnimationFrame) { paint(n); return; }
      var t0 = null, dur = 1400;
      (function step(t) {
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / dur); p = 1 - Math.pow(1 - p, 3);
        paint(Math.round(n * p));
        if (p < 1) requestAnimationFrame(step);
      })(performance.now());
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); run(); } });
      io.observe(box);
    } else run();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hits); else hits();

})();
