/* Über-Seiten: gemeinsames Verhalten aller sechs Sprachen (seit 31.10.2026). Ändern: nur hier. */
/* Kontaktformular (Web3Forms). Texte stehen je Sprache als data-Attribute am Formular. */
(function(){
  var y = document.getElementById('yr'); if (y) y.textContent = new Date().getFullYear();
  var form = document.getElementById('contactForm'), status = document.getElementById('formStatus');
  if (!form || !status) return;
  var T = form.dataset;
  form.addEventListener('submit', async function(e){
    e.preventDefault();
    status.textContent = T.sending;
    var data = new FormData(form);
    try {
      var res = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: data });
      var json = await res.json().catch(function(){ return {}; });
      if (json.success) { status.textContent = T.ok; form.reset(); }
      else status.textContent = T.fail;
    } catch (x) { status.textContent = T.conn; }
  });
})();

/* Reader testimonials: one card per entry in data/testimonials.json, in
   Manuel's card design. Featured first, newest first. Quotes over ~320
   characters show the first ~250 and a "Read more" button. Paragraph breaks
   in a quote are blank lines in the data file. Quotes keep their own
   language (lang attribute). No data, no section. */
(function(){
  var sec = document.getElementById("testimonials");
  var grid = document.getElementById("tm-grid");
  if (!sec || !grid || !window.fetch) return;
  var MORE = sec.getAttribute("data-read-more"), LESS = sec.getAttribute("data-read-less");
  var LIMIT = 250, SLACK = 70;
  var HONORIFIC = /^(mr|mrs|ms|miss|dr|prof|herr|frau|m|mme|sr|sra|dra|κ|κα|δρ)\.?$/i;
  /* Übersetzte Fassung in der Sprache der Seite, falls vorhanden (30.10.2026) */
  var PAGE_LANG = (document.documentElement.lang || "en").slice(0, 2);
  var NOTE = sec.getAttribute("data-translated");
  function localise(t){
    var tr = t.translations && t.translations[PAGE_LANG];
    if (!tr || !tr.quote || PAGE_LANG === (t.language || "en")) return t;
    return { quote: tr.quote, name: tr.name || t.name, role: tr.role || t.role,
             location: tr.location || t.location, photo: t.photo, language: PAGE_LANG,
             featured: t.featured, date_added: t.date_added, translated: true };
  }

  function el(tag, cls, text){
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function paras(t){ return String(t).split(/\n\s*\n/).map(function(s){ return s.trim(); }).filter(Boolean); }
  function cut(t){
    var flat = paras(t).join(" ");
    if (flat.length <= LIMIT + SLACK) return null;
    var s = flat.slice(0, LIMIT), sp = s.lastIndexOf(" ");
    if (sp > LIMIT - 60) s = s.slice(0, sp);
    return s.replace(/[\s,;:.\u2013\u2014-]+$/, "") + "\u2026";
  }
  function initials(name){
    var w = String(name).split(/[\s,]+/).filter(function(x){ return x && !HONORIFIC.test(x) && /^\p{L}/u.test(x); });
    return w.slice(0, 1).concat(w.length > 1 ? w.slice(-1) : []).map(function(x){ return x.charAt(0).toUpperCase(); }).join("");
  }

  fetch("data/testimonials.json", { cache: "no-cache" })
    .then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function(items){
      items = (items || []).filter(function(t){ return t && t.quote && t.name; }).map(localise);
      if (!items.length) return;
      items.sort(function(a, b){
        if (!!b.featured !== !!a.featured) return b.featured ? 1 : -1;
        return String(b.date_added || "").localeCompare(String(a.date_added || ""));
      });
      items.forEach(function(t, i){
        var fig = el("figure", "testimonial");
        var bq = el("blockquote");
        if (t.language) bq.lang = t.language;
        var full = el("div"); full.id = "tm-full-" + i;
        paras(t.quote).forEach(function(p){ full.appendChild(el("p", null, p)); });
        var short = cut(t.quote), sh = null;
        if (short) { sh = el("p", null, short); full.hidden = true; bq.appendChild(sh); }
        bq.appendChild(full);
        fig.appendChild(bq);
        if (t.translated && NOTE) fig.appendChild(el("p", "tm-note", NOTE));
        if (short) {
          var btn = el("button", "tm-more", MORE);
          btn.type = "button";
          btn.setAttribute("aria-expanded", "false");
          btn.setAttribute("aria-controls", full.id);
          btn.addEventListener("click", function(){
            var open = btn.getAttribute("aria-expanded") === "true";
            btn.setAttribute("aria-expanded", open ? "false" : "true");
            full.hidden = open; sh.hidden = !open;
            btn.textContent = open ? MORE : LESS;
          });
          fig.appendChild(btn);
        }
        var cap = el("figcaption");
        if (t.language) cap.lang = t.language;
        var ph = el("div", "t-photo"); ph.setAttribute("aria-hidden", "true");
        if (t.photo) { var im = el("img"); im.src = t.photo; im.alt = ""; im.loading = "lazy"; ph.appendChild(im); }
        else ph.textContent = initials(t.name);
        var who = el("div");
        who.appendChild(el("div", "t-name", t.name));
        var role = [t.role, t.location].filter(Boolean).join(" \u00b7 ");
        if (role) who.appendChild(el("div", "t-role", role));
        cap.appendChild(ph); cap.appendChild(who);
        fig.appendChild(cap);
        grid.appendChild(fig);
      });
      sec.hidden = false;
    })
    .catch(function(){ /* no data, no section */ });
})();

/* Teamkarten: Zeichnung ↔ echtes Foto (01.11.2026). Texte je Sprache als data-Attribute an #team. */
(function(){
  var sec = document.getElementById("team"); if (!sec) return;
  var D = sec.dataset;
  sec.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest(".tm-flip"); if (!b) return;
    var on = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(on));
    var name = b.getAttribute("aria-label").split(", ")[0];
    b.setAttribute("aria-label", name + ", " + (on ? D.showDrawing : D.showPhoto));
    var h = b.querySelector(".tm-hint"); if (h) h.textContent = on ? D.drawing : D.photo;
  });
})();
