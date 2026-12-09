/* GR4AI Quest: das Spiel (gr4ai.org/game.html), 08.12.2026.
 *
 * Alle Texte und Inhalte stehen in der Seite (window.GR4AI_GAME), dieses Skript ist für alle
 * Sprachen gleich. Bildschirme: Titel, Entdecker wählen, Karte, Station (Minispiel), Lauf
 * (Jump & Run zwischen zwei Stationen), Professoren-Prüfung, Ende.
 * Fortschritt: localStorage "gr4ai-game-v1" (nur auf diesem Gerät, nichts wird gesendet).
 * Zählung: Ereignisse über gr4ai:count (assets/stats.js): game-start-xx, game-stop-N-xx,
 * game-finished-xx.
 */
(function () {
  "use strict";
  var T = window.GR4AI_GAME;
  var app = document.getElementById("game");
  if (!T || !app) return;
  var U = T.ui;
  var LV = T.levels;
  var NSTOPS = LV.length;
  var BOSS = NSTOPS + 1;
  var KEY = "gr4ai-game-v1";
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Speichern ---------- */
  function fresh() { return { explorer: null, stars: {}, reached: 0, words: [], boss: null, sound: true, met: {}, readAloud: false, name: "", age: null, level: null, metP: {}, secrets: {}, tour: false, trapsMet: {} }; }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && typeof s === "object") { var f = fresh(); for (var k in f) if (s[k] !== undefined) f[k] = s[k]; return f; }
    } catch (e) {}
    return fresh();
  }
  var S = load();
  /* Vorerst nur Figuren mit Spielgrafik (sprite) wählbar; die anderen sind „bald da“. */
  function playable(x) { return !!(x && x.sprite); }
  (function () {
    var any = T.explorers.filter(playable);
    if (any.length && S.explorer) { var cur = null; T.explorers.forEach(function (x) { if (x.id === S.explorer) cur = x; }); if (!playable(cur)) { S.explorer = any[0].id; save(); } }
  })();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---------- Helfer ---------- */
  function fmt(str, o) { return String(str).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] !== undefined ? o[k] : m; }); }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k === "html") n.innerHTML = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v);
      else if (k === "style") n.style.cssText = v;
      else n.setAttribute(k, v === true ? "" : v);
    }
    (kids || []).forEach(function (c) { if (c === null || c === undefined || c === false) return; n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function count(name) { try { document.dispatchEvent(new CustomEvent("gr4ai:count", { detail: name + "-" + T.lang })); } catch (e) {} }
  function explorer() { for (var i = 0; i < T.explorers.length; i++) if (T.explorers[i].id === S.explorer) return T.explorers[i]; return null; }
  // Wer eine Station leitet. Ist es das gewählte Kind selbst, übernimmt die Wolke (niemand trifft sich selbst).
  // Alter 7 oder 8: kürzere, einfachere Texte (introKid, learnedKid)
  function young() { return !!(S.age && S.age <= 8); }
  // Schwierigkeit im Jump & Run: selbst gewählt, sonst nach Alter (7–8 leicht, 9–10 normal, 11–12 schwer)
  var LEVELS = ["easy", "normal", "hard"];
  function level() { return LEVELS.indexOf(S.level) >= 0 ? S.level : (S.age ? (S.age <= 8 ? "easy" : S.age <= 10 ? "normal" : "hard") : "normal"); }
  function introOf(l) { return young() && l.introKid ? l.introKid : l.intro; }
  function learnedOf(l) { return young() && l.learnedKid ? l.learnedKid : l.learned; }
  function stopHost(l) {
    var ex = S.explorer && host(S.explorer);
    if (ex && l.host === ex.id) return { name: T.cloud.name, img: T.cloud.img, cloud: true, standIn: true, intro: (young() && l.introKid ? l.introKid.replace(/^[^!]*!\s*/, "") : (l.self || l.intro.replace(/^[^!]*!\s*/, ""))) + " " + fmt(U.selfHost, { name: ex.name }) };
    var h = host(l.host); var o = {}; for (var k in h) o[k] = h[k]; o.intro = introOf(l); return o;
  }
  function host(id) {
    if (id === "cloud") return { name: T.cloud.name, img: T.cloud.img, cloud: true };
    for (var i = 0; i < T.explorers.length; i++) if (T.explorers[i].id === id) return T.explorers[i];
    return { name: id, img: T.cloud.img };
  }
  function won(n) { return (S.stars[n] || 0) > 0; }
  function badgeCount() { var c = 0; for (var i = 1; i <= NSTOPS; i++) if (won(i)) c++; return c; }
  function starCount() { var c = 0; for (var i = 1; i <= NSTOPS; i++) c += S.stars[i] || 0; return c; }
  // Die Wolke wächst mit den Sternen (Stufe 1 bis 5)
  var CLOUD_AT = [0, 8, 18, 30, 42];
  function cloudLevel(n) { n = n === undefined ? starCount() : n; var lv = 1; for (var i = 1; i < CLOUD_AT.length; i++) if (n >= CLOUD_AT[i]) lv = i + 1; return lv; }
  function cloudLine() { var lv = cloudLevel(), n = starCount(); return lv >= CLOUD_AT.length ? U.cloudMax : fmt(U.cloudNext, { k: CLOUD_AT[lv] - n }); }
  function hintCount() { return Math.min(3, Math.floor(S.words.length / 10)); }
  function rightWord() { var r = U.rightMore || [U.right]; return r[Math.floor(Math.random() * r.length)]; }
  function avatar(src, cls, alt) { return el("img", { class: "g-av " + (cls || ""), src: src, alt: alt || "", width: 96, height: 96, loading: "lazy", decoding: "async" }); }
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  // Breitbild (Laptop, Tablet quer): eigene Anordnung für Karte, Stationen und Lauf. Telefone bleiben, wie sie sind.
  var WIDE = window.matchMedia ? window.matchMedia("(min-width:1024px) and (min-height:600px)") : null;
  function isWide() { return !!(WIDE && WIDE.matches); }
  // „Get Ready For AI“ genau so breit wie „GR4AI“: Buchstabenabstand messen und anpassen
  function fitLogoSub() {
    var mark = document.querySelector(".g-logo-mark"); if (!mark) return;
    var big = mark.querySelector(".g-logo-big"), sub = mark.querySelector(".g-logo-sub"), inner = sub && sub.querySelector("span"); if (!big || !inner) return;
    sub.style.fontSize = ""; inner.style.letterSpacing = "0px"; inner.style.marginRight = "0px";
    var W = big.getBoundingClientRect().width, w = inner.getBoundingClientRect().width, n = inner.textContent.length;
    var f = parseFloat(getComputedStyle(sub).fontSize);
    if (!W || !w || !f || n < 2) return;
    // Schrift so groß, dass bei ~0.16em Abstand die Breite passt (12 bis 40 px), Rest über den Abstand
    var f2 = Math.max(12, Math.min(40, W / (w / f + (n - 1) * 0.16)));
    sub.style.fontSize = f2 + "px";
    w = inner.getBoundingClientRect().width;
    var ls = Math.max(0, (W - w) / (n - 1));
    inner.style.letterSpacing = ls + "px"; inner.style.marginRight = (-ls) + "px";
  }
  window.addEventListener("resize", function () { fitLogoSub(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLogoSub);

  /* ---------- Vorlesen: aufgenommene GR4AI-Stimme, wenn es eine Aufnahme gibt, sonst die Stimme des Geräts ---------- */
  var VOICE = (function () {
    var audio = null, btnCur = null, synth = window.speechSynthesis || null;
    var EMO = /[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}◌✓✗★]/gu;
    function clean(t) { return String(t || "").replace(EMO, " ").replace(/GR4AI/g, "G R 4 A I").replace(/\s+/g, " ").trim(); }
    function recorded(key) { var v = T.voice; return v && key && v.have && v.have.indexOf(key) >= 0 ? v.base + key + v.ext : null; }
    var picked = null;
    function pickVoice() {
      if (picked || !synth) return picked;
      var vs = synth.getVoices().filter(function (v) { return /^en(-|_|$)/i.test(v.lang); });
      var pref = [/Google UK English Female/i, /Samantha/i, /Serena/i, /Karen/i, /Moira/i, /Aria.*Natural|Jenny.*Natural|Natural/i, /Google US English/i, /Female/i];
      for (var i = 0; i < pref.length && !picked; i++) picked = vs.filter(function (v) { return pref[i].test(v.name); })[0] || null;
      return picked || vs[0] || null;
    }
    if (synth && synth.addEventListener) synth.addEventListener("voiceschanged", function () { picked = null; });
    function mark(b, on) { if (!b) return; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); b.querySelector("span").textContent = on ? "⏹" : "🔊"; }
    function end() { mark(btnCur, false); btnCur = null; audio = null; }
    function stop() { if (audio) { try { audio.pause(); } catch (e) {} } if (synth) synth.cancel(); end(); }
    function play(text, key, btn) {
      stop();
      var src = recorded(key);
      if (src) { audio = new Audio(src); audio.onended = end; audio.onerror = end; var pr = audio.play(); if (pr && pr.catch) pr.catch(end); }
      else if (synth) {
        var u = new SpeechSynthesisUtterance(clean(text)); var v = pickVoice();
        u.lang = v ? v.lang : "en-GB"; if (v) u.voice = v; u.rate = 0.95; u.pitch = 1.05; u.onend = end; u.onerror = end;
        synth.speak(u);
      } else return;
      btnCur = btn || null; mark(btnCur, true);
    }
    return { play: play, stop: stop, ok: !!(synth || T.voice) };
  })();
  // 🔊-Knopf: liest den Text vor (text darf eine Funktion sein)
  function readBtn(text, key, cls) {
    if (!VOICE.ok) return null;
    var b = el("button", { class: "g-read " + (cls || ""), type: "button", "aria-label": U.readAloud, title: U.readAloud, "aria-pressed": "false" }, [el("span", { "aria-hidden": "true", text: "🔊" })]);
    b.onclick = function (e) { e.stopPropagation(); if (b.classList.contains("is-on")) VOICE.stop(); else VOICE.play(typeof text === "function" ? text() : text, key, b); };
    return b;
  }
  // „Vorlesen an“: neue Texte werden von selbst gelesen
  function autoRead(btn) { if (S.readAloud && btn) setTimeout(function () { if (document.contains(btn)) btn.click(); }, 350); }
  function slug(t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  if (WIDE) { var onWide = function () { if (location.hash === "#map") route(); }; if (WIDE.addEventListener) WIDE.addEventListener("change", onWide); else if (WIDE.addListener) WIDE.addListener(onWide); }
  function starsRow(n, cls) {
    var r = el("span", { class: "g-stars " + (cls || ""), "aria-label": n + " / 3" });
    for (var i = 1; i <= 3; i++) r.appendChild(el("span", { class: "g-star" + (i <= n ? " is-on" : ""), "aria-hidden": "true", text: "★" }));
    return r;
  }

  /* ---------- Klang (WebAudio, erst nach dem ersten Tippen) ---------- */
  var actx = null;
  function audio() {
    if (!S.sound) return null;
    try {
      if (!actx) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; actx = new C(); }
      if (actx.state === "suspended") actx.resume();
    } catch (e) { return null; }
    return actx;
  }
  function tone(f, d, type, when, vol, slide) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + (when || 0);
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.16, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.02);
  }
  var sfx = {
    right: function () { tone(660, 0.12, "triangle"); tone(990, 0.16, "triangle", 0.09); },
    wrong: function () { tone(220, 0.22, "sawtooth", 0, 0.07, 160); },
    tap: function () { tone(520, 0.05, "square", 0, 0.05); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.22, "triangle", i * 0.11, 0.14); }); },
    jump: function () { tone(380, 0.14, "square", 0, 0.06, 760); },
    coin: function () { tone(988, 0.08, "square", 0, 0.07); tone(1319, 0.2, "square", 0.07, 0.07); },
    bit: function () { tone(1200, 0.05, "triangle", 0, 0.05); },
    bonk: function () { tone(140, 0.18, "square", 0, 0.09, 90); },
    pop: function () { tone(700, 0.08, "sine", 0, 0.12, 1400); }
  };

  /* ---------- Konfetti ---------- */
  function confetti(host) {
    if (reduceMotion) return;
    var box = el("div", { class: "g-confetti", "aria-hidden": "true" });
    var cols = ["#FFE66D", "#4ECDC4", "#FF6B6B", "#292F36", "#17A551"];
    for (var i = 0; i < 40; i++) {
      box.appendChild(el("i", { style: "left:" + (Math.random() * 100) + "%;background:" + cols[i % cols.length] + ";animation-delay:" + (Math.random() * 0.4) + "s;animation-duration:" + (1.2 + Math.random()) + "s;transform:rotate(" + (Math.random() * 360) + "deg)" }));
    }
    (host || document.body).appendChild(box);
    setTimeout(function () { box.remove(); }, 2600);
  }

  /* ---------- Kopfleiste und Menü ---------- */
  function topbar() {
    var ex = explorer();
    var soundBtn = el("button", { class: "g-iconbtn", type: "button", "aria-pressed": S.sound ? "true" : "false", "aria-label": S.sound ? U.soundOn : U.soundOff, title: S.sound ? U.soundOn : U.soundOff, text: S.sound ? "🔊" : "🔇",
      onclick: function () { S.sound = !S.sound; save(); this.textContent = S.sound ? "🔊" : "🔇"; this.setAttribute("aria-pressed", S.sound ? "true" : "false"); this.setAttribute("aria-label", S.sound ? U.soundOn : U.soundOff); this.title = S.sound ? U.soundOn : U.soundOff; if (S.sound) sfx.tap(); } });
    var bar = el("header", { class: "g-top" }, [
      el("a", { class: "g-brand", href: T.bookUrl, "aria-label": U.homeLabel }, [
        el("img", { src: T.cloud.img, alt: "", width: 52, height: 24 }),
        el("span", { class: "g-brand-t", text: U.home })
      ]),
      el("div", { class: "g-top-r" }, [
        el("button", { class: "g-chip", type: "button", onclick: function () { go("#map"); }, "aria-label": U.map + ": " + fmt(U.badges, { n: badgeCount(), t: NSTOPS }) }, [
          el("span", { "aria-hidden": "true", text: "🏅" }), el("span", { text: badgeCount() + "/" + NSTOPS })
        ]),
        el("button", { class: "g-chip", type: "button", onclick: wordBag, "aria-label": fmt(U.wordBag, { n: S.words.length }) }, [
          el("span", { "aria-hidden": "true", text: "🪙" }), el("span", { text: String(S.words.length) })
        ]),
        T.feedback ? el("button", { class: "g-chip g-chip-fb", type: "button", onclick: feedbackSheet, "aria-label": U.fbButton }, [el("span", { "aria-hidden": "true", text: "💬" }), el("span", { class: "g-fb-t", text: U.fbButton })]) : null,
        VOICE.ok ? el("button", { class: "g-iconbtn g-readall" + (S.readAloud ? " is-on" : ""), type: "button", "aria-pressed": S.readAloud ? "true" : "false", "aria-label": U.readAll, title: U.readAll, text: "🗣️",
          onclick: function () { S.readAloud = !S.readAloud; save(); this.classList.toggle("is-on", S.readAloud); this.setAttribute("aria-pressed", S.readAloud ? "true" : "false"); toast(S.readAloud ? U.readAllOn : U.readAllOff); if (!S.readAloud) VOICE.stop(); else { var rb = document.querySelector(".g-bubble .g-read, .g-sheet .g-read"); if (rb) rb.click(); } } }) : null,
        soundBtn,
        el("button", { class: "g-iconbtn", type: "button", "aria-label": U.menu, title: U.menu, onclick: menu }, [
          ex ? avatar(ex.img, "g-av-xs") : el("span", { text: "☰" })
        ])
      ])
    ]);
    return bar;
  }

  var openSheet = null;
  function sheet(title, body, onClose) {
    closeSheet();
    var card = el("div", { class: "g-sheet-card", role: "dialog", "aria-modal": "true", "aria-label": title }, [
      el("div", { class: "g-sheet-head" }, [
        el("h2", { text: title }),
        el("button", { class: "g-iconbtn", type: "button", "aria-label": U.close, text: "✕", onclick: closeSheet })
      ]),
      body
    ]);
    var wrap = el("div", { class: "g-sheet", onclick: function (e) { if (e.target === wrap) closeSheet(); } }, [card]);
    document.body.appendChild(wrap);
    openSheet = { wrap: wrap, back: document.activeElement, onClose: onClose };
    var f = card.querySelector("button:not(.g-sheet-head button), a") || card.querySelector("button");
    if (f) f.focus();
    return card;
  }
  function closeSheet() {
    if (!openSheet) return;
    var o = openSheet; openSheet = null; o.wrap.remove(); VOICE.stop();
    if (o.onClose) o.onClose();
    if (o.back && o.back.focus && document.contains(o.back)) o.back.focus();
  }
  document.addEventListener("keydown", function (e) {
    if (!openSheet) return;
    if (e.key === "Escape") { closeSheet(); return; }
    // Tab bleibt im offenen Fenster (vorher wanderte der Fokus auf die Seite dahinter)
    if (e.key === "Tab") {
      var card = openSheet.wrap.querySelector(".g-sheet-card"); if (!card) return;
      var f = Array.prototype.filter.call(card.querySelectorAll("button, a[href], input, textarea, select, [tabindex]:not([tabindex='-1'])"), function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!f.length) { e.preventDefault(); return; }
      var first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (!card.contains(a)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    }
  });

  function menu() {
    var body = el("div", { class: "g-menu" }, [
      el("button", { class: "g-btn", type: "button", text: "🗺️ " + U.backToMap, onclick: function () { closeSheet(); go("#map"); } }),
      el("button", { class: "g-btn", type: "button", text: "🧑‍🤝‍🧑 " + U.changeExplorer, onclick: function () { closeSheet(); go("#pick"); } }),
      el("button", { class: "g-btn", type: "button", text: "🪙 " + U.wordBagTitle, onclick: function () { closeSheet(); wordBag(); } }),
      el("button", { class: "g-btn", type: "button", text: "🧑‍🔬 " + U.xpsTitle, onclick: function () { closeSheet(); expertsSheet(); } }),
      el("a", { class: "g-btn", href: T.bookUrl, text: "📚 " + U.home }),
      el("button", { class: "g-btn g-btn-ghost", type: "button", text: "↺ " + U.newGame, onclick: function () { closeSheet(); askReset(); } })
    ]);
    sheet(U.menu, body);
  }
  function askReset() {
    sheet(U.newGame, el("div", { class: "g-menu" }, [
      el("p", { text: U.newGameAsk }),
      el("button", { class: "g-btn g-btn-red", type: "button", text: U.yes, onclick: function () { var snd = S.sound; S = fresh(); S.sound = snd; save(); closeSheet(); go("#pick"); } }),
      el("button", { class: "g-btn", type: "button", text: U.no, onclick: closeSheet })
    ]));
  }
  function feedbackSheet() {
    var where = (location.hash || "#title").slice(1);
    var ex = explorer();
    var ctxLine = "Screen: " + where + " · Explorer: " + (ex ? ex.name : "-") + " · Badges: " + badgeCount() + "/" + NSTOPS + " · Window: " + window.innerWidth + "×" + window.innerHeight + " · " + (navigator.userAgent || "").slice(0, 160);
    var msg = el("textarea", { id: "g-fb-msg", rows: 5, required: true });
    var name = el("input", { id: "g-fb-name", type: "text", autocomplete: "name" });
    var status = el("p", { class: "g-fb", role: "status", "aria-live": "polite" });
    var send = el("button", { class: "g-btn g-btn-big", type: "submit", text: U.fbSend });
    var form = el("form", { class: "g-fbform", novalidate: "" }, [
      el("p", { class: "g-muted", text: U.fbIntro }),
      el("label", { for: "g-fb-msg", text: U.fbMessage }), msg,
      el("label", { for: "g-fb-name", text: U.fbName }), name,
      el("p", { class: "g-fb-ctx", text: ctxLine }),
      el("div", { class: "g-actions" }, [send]), status
    ]);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!msg.value.trim()) { status.className = "g-fb is-bad"; status.textContent = U.fbEmpty; msg.focus(); return; }
      send.disabled = true; send.textContent = U.fbSending; status.className = "g-fb"; status.textContent = "";
      fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ access_key: T.feedback.key, subject: T.feedback.subject, from_name: name.value.trim() || "GR4AI tester", name: name.value.trim() || "GR4AI tester", message: msg.value.trim() + "\n\n---\n" + ctxLine }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && j.success !== false; }); })
        .then(function (ok) {
          if (ok) { form.innerHTML = ""; form.appendChild(el("p", { class: "g-fb is-ok", text: "✓ " + U.fbThanks })); form.appendChild(el("div", { class: "g-actions" }, [el("button", { class: "g-btn", type: "button", text: U.close, onclick: closeSheet })])); }
          else throw new Error("fail");
        })
        .catch(function () { send.disabled = false; send.textContent = U.fbSend; status.className = "g-fb is-bad"; status.textContent = U.fbFail; });
    });
    sheet(U.fbTitle, form);
    setTimeout(function () { try { msg.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  function wordBag() {
    var list = el("dl", { class: "g-words" });
    var all = [];
    LV.forEach(function (l) { (l.words || []).forEach(function (w) { all.push(w); }); });
    (T.bossWords || []).forEach(function (w) { all.push(w); });
    all.forEach(function (w) {
      if (S.words.indexOf(w.w) < 0) return;
      list.appendChild(el("dt", { text: "🪙 " + w.w })); list.appendChild(el("dd", { text: w.d }));
    });
    // Verpasste Wörter je Lauf, mit „Run again“
    var miss = el("div", { class: "g-bag-miss" });
    LV.forEach(function (l, i) {
      var n = i + 1; if (S.reached < n) return;
      var mw = (l.words || []).filter(function (w) { return S.words.indexOf(w.w) < 0; });
      if (mw.length) miss.appendChild(el("div", { class: "g-again" }, [el("p", {}, [el("span", { text: fmt(U.bagMissed, { n: n }) + " " }), el("b", { text: mw.map(function (w) { return w.w; }).join(", ") })]), el("button", { class: "g-btn", type: "button", text: "↺ " + U.runAgain, onclick: function () { replayRun(n); } })]));
    });
    if (S.reached >= BOSS) {
      var mb = (T.bossWords || []).filter(function (w) { return S.words.indexOf(w.w) < 0; });
      if (mb.length) miss.appendChild(el("div", { class: "g-again" }, [el("p", {}, [el("span", { text: U.bagMissedBoss + " " }), el("b", { text: mb.map(function (w) { return w.w; }).join(", ") })]), el("button", { class: "g-btn", type: "button", text: "↺ " + U.runAgain, onclick: function () { replayRun(BOSS); } })]));
    }
    sheet(U.wordBagTitle + " (" + S.words.length + "/" + all.length + ")", el("div", {}, [S.words.length ? list : el("p", { class: "g-muted", text: U.wordBagEmpty }), miss.children.length ? miss : null, S.reached >= 5 ? secretsBox() : null]));
  }

  function screen(cls, withTop) {
    VOICE.stop();
    closeSheet();
    stopRunner();
    app.innerHTML = "";
    app.className = "g-app " + cls;
    if (withTop) app.appendChild(topbar());
    var main = el("main", { class: "g-main", id: "g-main", tabindex: "-1" });
    app.appendChild(main);
    window.scrollTo(0, 0);
    return main;
  }
  function focusMain() { var m = document.getElementById("g-main"); if (m) try { m.focus({ preventScroll: true }); } catch (e) {} }

  /* ---------- Titel ---------- */
  function cloudOrb(cls) { return el("div", { class: "g-orb is-lv" + cloudLevel() + " " + (cls || "") }, [el("img", { src: T.cloud.img, alt: "", width: 900, height: 421 })]); }
  function renderTitle() {
    var m = screen("is-title", false);
    var started = !!S.explorer;
    var lg = U.logo || [U.title];
    m.appendChild(el("div", { class: "g-title" }, [
      el("div", { class: "g-collage", "aria-hidden": "true" }, T.explorers.map(function (x, i) {
        return el("figure", { class: "g-art a" + i }, [el("img", { src: x.img, alt: "", width: 320, height: 320, loading: i < 6 ? "eager" : "lazy" }), el("figcaption", { text: x.name })]);
      })),
      // Breitbild: das spielbare Kind steht als Ganzkörperfigur vor der Collage (wie auf einem Spielcover)
      (function () { var hp = S.explorer && explorer() && playable(explorer()) ? explorer() : T.explorers.filter(playable)[0]; return hp && hp.sprite ? el("img", { class: "g-title-hero", src: hp.sprite.base + "stand" + hp.sprite.ext, alt: "", "aria-hidden": "true" }) : null; })(),
      el("div", { class: "g-title-inner" }, [
        el("a", { class: "g-title-back", href: T.bookUrl, text: "← " + U.home }),
        cloudOrb("g-orb-hero"),
        el("h1", { class: "g-logo", "aria-label": U.title }, lg.length === 3 ? [el("span", { class: "g-logo-sm", text: lg[0] }), el("span", { class: "g-logo-mark" }, [el("span", { class: "g-logo-big", text: lg[1] }), U.logoSub ? el("span", { class: "g-logo-sub" }, [el("span", { text: U.logoSub })]) : null]), el("span", { class: "g-logo-q", text: lg[2] })] : [el("span", { class: "g-logo-big", text: U.title })]),
        el("p", { class: "g-tagline", text: U.tagline }),
        el("p", { class: "g-story", text: U.story }),
        el("div", { class: "g-actions" }, [
          el("button", { class: "g-btn g-btn-big g-btn-start", type: "button", text: "▶ " + (started ? U.continue : U.start), onclick: function () { audio(); sfx.tap(); go(started ? "#map" : "#pick"); } }),
          started ? el("button", { class: "g-btn g-btn-ghost", type: "button", text: U.newGame, onclick: askReset }) : null
        ])
      ])
    ]));
    requestAnimationFrame(fitLogoSub);
  }

  /* ---------- Entdecker wählen ---------- */
  function renderPick() {
    var m = screen("is-pick", !!S.explorer);
    var chosen = S.explorer;
    var firstPlayable = T.explorers.filter(playable)[0];
    if (!chosen && firstPlayable && T.explorers.filter(playable).length === 1) chosen = firstPlayable.id;
    var hero = el("div", { class: "g-hero", "aria-live": "polite" });
    function paintHero() {
      hero.innerHTML = "";
      var x = null; T.explorers.forEach(function (e) { if (e.id === chosen) x = e; });
      if (!x) { hero.classList.add("is-empty"); hero.appendChild(cloudOrb("g-orb-pick")); hero.appendChild(el("p", { class: "g-hero-hint", text: U.pickHint })); return; }
      hero.classList.remove("is-empty");
      hero.appendChild(el("div", { class: "g-hero-pic" }, [el("img", { src: x.img, alt: x.name, width: 320, height: 320 })]));
      if (x.sprite) hero.appendChild(el("img", { class: "g-hero-body", src: x.sprite.base + "stand" + x.sprite.ext, alt: "", width: 133, height: 480 }));
      hero.appendChild(el("div", { class: "g-hero-txt" }, [el("strong", { text: x.name }), el("span", { text: x.line }), x.quote ? el("q", { text: x.quote }) : null]));
      hero.classList.remove("is-in"); void hero.offsetWidth; hero.classList.add("is-in");
    }
    var goBtn = el("button", { class: "g-btn g-btn-big g-pick-go", type: "button", disabled: !chosen, text: chosen ? fmt(U.pickGo, { name: T.explorers.filter(function (e) { return e.id === chosen; })[0].name }) : U.pickFirst,
      onclick: function () {
        if (!chosen) return;
        var first = !S.explorer;
        S.explorer = chosen; save(); sfx.win();
        if (first) count("game-start");
        go(S.reached === 0 ? "#run-1" : "#map");
      } });
    var grid = el("div", { class: "g-pick-grid", role: "radiogroup", "aria-label": U.pickTitle });
    T.explorers.forEach(function (x) {
      var soon = !playable(x) && T.explorers.some(playable);
      var b = el("button", { class: "g-pick-tile" + (x.id === chosen ? " is-on" : "") + (soon ? " is-soon" : ""), type: "button", role: "radio", "aria-checked": x.id === chosen ? "true" : "false", "aria-disabled": soon ? "true" : null, "aria-label": x.name + ", " + (soon ? U.comingSoon : x.line),
        onclick: function () {
          if (soon) { toast(x.name + ": " + U.comingSoon); return; }
          chosen = x.id; sfx.tap();
          grid.querySelectorAll(".g-pick-tile").forEach(function (c) { c.classList.remove("is-on"); c.setAttribute("aria-checked", "false"); });
          b.classList.add("is-on"); b.setAttribute("aria-checked", "true");
          goBtn.disabled = false; goBtn.textContent = fmt(U.pickGo, { name: x.name });
          paintHero();
        } }, [
        el("img", { src: x.img, alt: "", width: 200, height: 200, loading: "lazy" }),
        el("span", { text: x.name }),
        soon ? el("em", { class: "g-soon", text: U.comingSoon }) : null
      ]);
      grid.appendChild(b);
    });
    paintHero();
    // Alter: wählt kürzere Texte für 7- und 8-Jährige und die passenden Fragen in der Endprüfung
    var ageRow = el("div", { class: "g-ages g-pick-ages", role: "radiogroup", "aria-label": U.ageAsk });
    [7, 8, 9, 10, 11, 12].forEach(function (a) {
      var b = el("button", { class: "g-age" + (S.age === a ? " is-on" : ""), type: "button", role: "radio", "aria-checked": S.age === a ? "true" : "false", text: String(a), onclick: function () {
        S.age = a; save(); sfx.tap();
        ageRow.querySelectorAll("button").forEach(function (x) { x.classList.remove("is-on"); x.setAttribute("aria-checked", "false"); });
        b.classList.add("is-on"); b.setAttribute("aria-checked", "true");
      } });
      ageRow.appendChild(b);
    });
    var lvlRow = el("div", { class: "g-levels", role: "radiogroup", "aria-label": U.levelAsk });
    function paintLevels() {
      lvlRow.innerHTML = "";
      LEVELS.forEach(function (k, i) {
        var on = level() === k;
        lvlRow.appendChild(el("button", { class: "g-level" + (on ? " is-on" : ""), type: "button", role: "radio", "aria-checked": on ? "true" : "false", onclick: function () { S.level = k; save(); sfx.tap(); paintLevels(); } },
          [el("span", { class: "g-level-ic", "aria-hidden": "true", text: ["🐢", "🏃", "⚡"][i] }), el("strong", { text: U.levels[i] })]));
      });
    }
    paintLevels();
    ageRow.addEventListener("click", function () { if (!S.level) paintLevels(); });
    var ageBox = el("div", { class: "g-pick-age" }, [el("h2", { class: "g-h2", text: U.ageAsk }), el("p", { class: "g-muted", text: U.ageWhy }), ageRow,
      el("h2", { class: "g-h2 g-level-h", text: U.levelAsk }), el("p", { class: "g-muted", text: U.levelWhy }), lvlRow]);
    m.appendChild(el("div", { class: "g-wrap g-pick" }, [
      el("h1", { class: "g-h1", text: U.pickTitle }),
      hero, T.explorers.filter(playable).length < T.explorers.length ? el("p", { class: "g-soon-cap", text: U.moreSoon }) : null, grid, ageBox,
      el("div", { class: "g-sticky-go" }, [goBtn])
    ]));
    focusMain();
  }

  /* ---------- Karte ---------- */
  var XPOS = [50, 76, 50, 24];
  function renderMap() {
    if (!S.explorer) return go("#pick");
    var m = screen("is-map", true);
    var ex = explorer();
    var b = badgeCount();
    var head = el("div", { class: "g-map-head" }, [
      cloudOrb("g-orb-map"),
      el("div", {}, [
        el("h1", { class: "g-h1", text: U.title }),
        el("p", { class: "g-muted" }, [fmt(U.badges, { n: b, t: NSTOPS }) + " · " + fmt(U.stars, { n: starCount() })]),
        el("p", { class: "g-cloudlv" }, [el("strong", { text: "☁️ " + fmt(U.cloudLevel, { n: cloudLevel() }) }), el("span", { text: " · " + cloudLine() })]),
        el("div", { class: "g-meter", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": NSTOPS, "aria-valuenow": b }, [el("i", { style: "width:" + (b / NSTOPS * 100) + "%" })])
      ])
    ]);
    var ROW = 132, TOP = 70, wide = isWide();
    var nodes = [];
    var path = el("div", { class: "g-map" + (wide ? " is-wide" : "") });
    // Punkte: 0 = Start, 1..15 Stationen, 16 = Professoren
    var pts = [], height;
    if (wide) {
      // Breitbild: eine Reihe je Zone, als Schlange (links → rechts, rechts → links, links → rechts)
      var ROWH = Math.round(Math.max(190, Math.min(236, (window.innerHeight - 380) / 2))); TOP = 112; ROW = ROWH;
      var rows = [[0]];
      LV.forEach(function (l, i) { (rows[l.zone] = rows[l.zone] || (l.zone === 0 ? [0] : [])).push(i + 1); });
      rows[rows.length - 1].push(BOSS);
      rows.forEach(function (r, ri) {
        r.forEach(function (n, k) {
          var f = r.length > 1 ? k / (r.length - 1) : 0.5;
          var x = 8 + f * 84; if (ri % 2) x = 100 - x;
          pts[n] = { x: x, y: TOP + ri * ROWH + (k % 2 ? 26 : -10) };
        });
      });
      height = TOP + (rows.length - 1) * ROWH + 120;
      // Spielbrett: Grenzen der drei Zonen-Flächen, und der Platz, den das Kippen unten frei macht
      path.style.setProperty("--b1", (TOP + ROWH * 0.5 + 10) + "px");
      path.style.setProperty("--b2", (TOP + ROWH * 1.5 + 10) + "px");
      path.style.marginTop = -Math.round(height * 0.07) + "px";
    } else {
      // Vor der ersten Station jeder Zone Platz für das Zonen-Schild lassen (sonst liegt es unter den Kreisen)
      var ZGAP = 78, zoff = 0;
      for (var i = 0; i <= BOSS; i++) {
        if (i >= 1 && i <= NSTOPS && (i === 1 || LV[i - 1].zone !== LV[i - 2].zone)) zoff += ZGAP;
        pts.push({ x: i === 0 || i === BOSS ? 50 : XPOS[(i - 1) % 4], y: TOP + i * ROW + zoff });
      }
      height = TOP + (NSTOPS + 1) * ROW + zoff + 120;
    }
    path.style.height = height + "px";
    var svgNS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "g-map-line"); svg.setAttribute("viewBox", "0 0 100 " + height); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true");
    function seg(a, c, done) {
      var p = document.createElementNS(svgNS, "path");
      var my = (a.y + c.y) / 2;
      p.setAttribute("d", "M" + a.x + " " + a.y + " C" + a.x + " " + my + " " + c.x + " " + my + " " + c.x + " " + c.y);
      p.setAttribute("class", done ? "is-done" : "");
      p.setAttribute("vector-effect", "non-scaling-stroke");
      svg.appendChild(p);
    }
    for (var k = 0; k < pts.length - 1; k++) seg(pts[k], pts[k + 1], S.reached >= k + 1);
    path.appendChild(svg);
    // Zonen-Schilder
    var zoneStart = {};
    LV.forEach(function (l, i) { if (zoneStart[l.zone] === undefined) zoneStart[l.zone] = i + 1; });
    Object.keys(zoneStart).forEach(function (z) {
      var n = zoneStart[z];
      path.appendChild(el("div", { class: "g-zone z" + z, style: "top:" + (wide ? TOP + z * ROW - 98 : pts[n].y - 103) + "px", text: U.zones[z] }));
    });
    // Start
    path.appendChild(el("div", { class: "g-node g-node-start", style: "left:" + pts[0].x + "%;top:" + pts[0].y + "px" }, [el("span", { text: "🚩" })]));
    // Stationen
    LV.forEach(function (l, i) {
      var n = i + 1, h = stopHost(l);
      var reached = S.reached >= n;
      var canRun = !reached && n === S.reached + 1 && (n === 1 || won(n - 1));
      var cls = "g-node" + (reached ? "" : " is-locked") + (canRun ? " is-next" : "") + (reached && !won(n) ? " is-current" : "") + (won(n) ? " is-won" : "") + (pts[n].x < 40 ? " is-left" : pts[n].x > 60 ? " is-right" : "");
      var label = fmt(U.stop, { n: n }) + ": " + l.title + (won(n) ? " · " + (S.stars[n]) + " ★" : "") + (reached || canRun ? "" : " · " + fmt(U.locked, { n: n - 1 }));
      var btn = el("button", { class: cls, type: "button", style: "left:" + pts[n].x + "%;top:" + pts[n].y + "px", "aria-label": label,
        onclick: function () {
          sfx.tap();
          if (reached) go("#stop-" + n);
          else if (canRun) go("#run-" + n);
          else toast(fmt(U.locked, { n: n - 1 }));
        } }, [
        el("span", { class: "g-node-face" }, [(function (im) { im.loading = "eager"; return im; })(avatar(h.img, h.cloud ? "is-cloud" : "", ""))]),
        el("span", { class: "g-node-num", text: String(n) }),
        reached ? null : el("span", { class: "g-node-lock", "aria-hidden": "true", text: canRun ? "🏃" : "🔒" }),
        el("span", { class: "g-node-label" }, [el("span", { text: l.icon + " " + l.title }), won(n) ? starsRow(S.stars[n], "g-stars-sm") : null])
      ]);
      nodes[n] = btn;
      path.appendChild(btn);
    });
    // Professoren
    var bossOpen = S.reached >= BOSS;
    var bossCan = !bossOpen && badgeCount() === NSTOPS;
    var bossBtn = el("button", { class: "g-node g-node-boss" + (bossOpen || bossCan ? "" : " is-locked") + (bossCan ? " is-next" : "") + (S.boss ? " is-won" : ""), type: "button", style: "left:" + pts[BOSS].x + "%;top:" + pts[BOSS].y + "px",
      "aria-label": U.bossTitle + (bossOpen || bossCan ? "" : " · " + U.lockedBoss),
      onclick: function () { sfx.tap(); if (bossOpen) go("#boss"); else if (bossCan) go("#run-" + BOSS); else toast(U.lockedBoss); } }, [
      el("span", { class: "g-boss-faces" }, T.professors.slice(0, 5).map(function (p) { return avatar(p.img, "", ""); })),
      el("span", { class: "g-node-label" }, [el("span", { text: "🏛️ " + U.bossTitle }), S.boss ? starsRow(S.boss.stars, "g-stars-sm") : null])
    ]);
    nodes[BOSS] = bossBtn;
    path.appendChild(bossBtn);
    // Du bist hier
    var here = Math.min(S.reached, BOSS);
    var you = el("div", { class: "g-you", style: "left:" + pts[here].x + "%;top:" + pts[here].y + "px", "aria-hidden": "true" }, [avatar(ex.img, "", ""), el("span", { text: U.youAreHere })]);
    if (pts[here].x > (wide ? 60 : 50)) you.classList.add("is-flip");
    path.appendChild(you);

    m.appendChild(el("div", { class: "g-wrap g-wrap-map" }, [head, path]));
    // zur aktuellen Station scrollen
    var target = nodes[Math.max(1, Math.min(BOSS, S.reached + (won(S.reached) || S.reached === 0 ? 1 : 0)))];
    requestAnimationFrame(function () {
      if (target && S.reached > 1 && !wide) { var r = target.getBoundingClientRect(); window.scrollTo(0, Math.max(0, r.top + window.scrollY - window.innerHeight * 0.45)); }
    });
    focusMain();
    // Beim ersten Besuch der Karte: kurz die Knöpfe oben erklären
    if (!S.tour && !openSheet) setTimeout(function () { if (location.hash === "#map" && !openSheet) tour(); }, 700);
  }

  var toastT = null;
  function toast(msg) {
    var t = document.querySelector(".g-toast");
    if (!t) { t = el("div", { class: "g-toast", role: "status", "aria-live": "polite" }); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("is-on");
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("is-on"); }, 2600);
  }

  /* ---------- Station ---------- */
  function renderStop(n) {
    var l = LV[n - 1];
    if (!l || S.reached < n) return go("#map");
    var m = screen("is-stop", true);
    var h = stopHost(l), stopRead = null;
    var fb = el("p", { class: "g-fb", role: "status", "aria-live": "polite" });
    var board = el("section", { class: "g-board g-board-" + l.type });
    m.appendChild(el("div", { class: "g-wrap" }, [
      el("div", { class: "g-host" + (h.cloud ? " is-cloud" : "") }, [
        avatar(h.img, "g-av-host" + (h.cloud ? " is-cloud" : ""), h.name),
        // nur Breitbild: Gesprächsszene mit großer Karte des Gastgebers
        el("div", { class: "g-host-card", "aria-hidden": "true" }, [el("img", { src: h.sprite ? h.sprite.base + "stand" + h.sprite.ext : h.img, alt: "", class: h.sprite ? "is-body" : "" }), el("span", { class: "g-host-name", text: h.name })]),
        el("div", { class: "g-bubble" }, [
          el("p", { class: "g-kicker", text: fmt(U.stop, { n: n }) + " · " + h.name }),
          el("h1", { text: l.icon + " " + l.title }),
          el("p", { text: h.intro || l.intro }),
          stopRead = readBtn(l.title + (/[.!?]$/.test(l.title) ? " " : ". ") + (h.intro || l.intro), "stop-" + n + (h.standIn ? "-self" : ""), "g-read-bubble")
        ]),
        explorer() ? el("div", { class: "g-host-you", "aria-hidden": "true" }, [avatar(explorer().img, "", ""), el("span", { text: fmt(U.stopYou, { name: explorer().name }) })]) : null
      ]),
      board, fb
    ]));
    // Rückmeldung als Hinweis unten im Bild (auch sichtbar, wenn man weiter unten tippt); verschwindet nach kurzer Zeit
    var fbTimer = null;
    function fbShow(cls, txt) { fb.className = "g-fb " + cls; fb.textContent = txt; clearTimeout(fbTimer); fbTimer = setTimeout(function () { if (fb.className === "g-fb " + cls) { fb.className = "g-fb"; fb.textContent = ""; } }, Math.min(7000, 2400 + txt.length * 45)); }
    fb.addEventListener("click", function () { clearTimeout(fbTimer); fb.className = "g-fb"; fb.textContent = ""; });
    var feedback = {
      ok: function (msg) { fbShow("is-ok", "✓ " + (msg || rightWord())); sfx.right(); },
      bad: function (msg) { fbShow("is-bad", "💡 " + (msg || U.tryAgain)); sfx.wrong(); },
      info: function (msg) { fb.className = "g-fb"; fb.textContent = msg || ""; },
      clear: function () { fb.className = "g-fb"; fb.textContent = ""; }
    };
    // Kleines Telefon: Einleitung kurz zeigen (4 Zeilen) mit „Read more“, damit das Spiel gleich im Bild ist
    (function () {
      var bub = m.querySelector(".g-bubble"), p = bub && bub.querySelector("p:last-of-type");
      if (!p || !window.matchMedia || !window.matchMedia("(max-width:600px)").matches) return;
      p.classList.add("is-clamp");
      requestAnimationFrame(function () {
        if (p.scrollHeight <= p.clientHeight + 4) { p.classList.remove("is-clamp"); return; }
        var more = el("button", { class: "g-more", type: "button", "aria-expanded": "false", text: U.readMore + " ▾", onclick: function () {
          var open = p.classList.toggle("is-clamp"); more.textContent = (open ? U.readMore + " ▾" : U.readLess + " ▴"); more.setAttribute("aria-expanded", open ? "false" : "true");
        } });
        p.parentNode.insertBefore(more, p.nextSibling);
      });
    })();
    autoRead(stopRead);
    var eng = ENGINES[l.type];
    eng(board, l, feedback, function (mistakes) {
      // Zusatzrunde aus dem Guide (z. B. Chihuahua oder Muffin in Kapitel 4)
      if (l.bonus && BONUS[l.bonus]) { setTimeout(function () { board.innerHTML = ""; feedback.clear(); BONUS[l.bonus](board, l, feedback, function (m2) { finishStop(n, mistakes + m2, m); }); }, 600); }
      else finishStop(n, mistakes, m);
    });
    focusMain();
  }

  function starsFor(l, m) {
    // Für 7 und 8 zählt ein Ausrutscher noch nicht
    var lenient = (l.type === "pop" ? 1 : 0) + (young() ? 1 : 0);
    if (m <= lenient) return 3;
    if (m <= 2 + lenient) return 2;
    return 1;
  }

  function finishStop(n, mistakes, main) {
    var l = LV[n - 1];
    var st = starsFor(l, mistakes);
    var firstWin = !won(n);
    var lvBefore = cloudLevel();
    S.stars[n] = Math.max(S.stars[n] || 0, st);
    save();
    if (firstWin) count("game-stop-" + n);
    sfx.win();
    var allDone = badgeCount() === NSTOPS;
    var nextBtn, learnRead = null;
    if (n < NSTOPS) {
      nextBtn = el("button", { class: "g-btn g-btn-big", type: "button", text: "🏃 " + (S.reached > n ? fmt(U.next) : fmt(U.runNext, { n: n + 1 })),
        onclick: function () { closeSheet(); go(S.reached > n ? "#stop-" + (n + 1) : "#run-" + (n + 1)); } });
    } else if (allDone) {
      nextBtn = el("button", { class: "g-btn g-btn-big", type: "button", text: "🏃 " + (S.reached >= BOSS ? U.bossTitle : U.runNextBoss),
        onclick: function () { closeSheet(); go(S.reached >= BOSS ? "#boss" : "#run-" + BOSS); } });
    }
    var body = el("div", { class: "g-win" }, [
      el("div", { class: "g-badge", "aria-hidden": "true" }, [el("span", { text: l.icon })]),
      starsRow(st, "g-stars-big"),
      el("p", { class: "g-win-line", text: U.starsLine[st] }),
      cloudLevel() > lvBefore ? el("p", { class: "g-grew" }, [cloudOrb("g-orb-grew"), el("span", { text: fmt(U.cloudGrew, { n: cloudLevel() }) })]) : null,
      el("div", { class: "g-learned" }, [learnRead = readBtn(U.cloudLearns + " " + learnedOf(l), "learned-" + n, "g-read-corner"), el("strong", { text: U.cloudLearns }), el("p", { text: learnedOf(l) })]),
      el("div", { class: "g-actions" }, [
        nextBtn,
        el("button", { class: "g-btn", type: "button", text: "↺ " + U.playAgain, onclick: function () { closeSheet(); renderStop(n); } }),
        el("button", { class: "g-btn g-btn-ghost", type: "button", text: "🗺️ " + U.backToMap, onclick: function () { closeSheet(); go("#map"); } })
      ])
    ]);
    var card = sheet(U.winTitle, body);
    card.classList.add("is-win");
    confetti(card);
    autoRead(learnRead);
    // Kopfleiste aktualisieren
    var top = app.querySelector(".g-top"); if (top) top.replaceWith(topbar());
  }

  /* ---------- Zusatzrunden ---------- */
  var BONUS = {};
  // Chihuahua oder Muffin? Das Fotoraster aus Kapitel 4 des Guides (4 × 4, Hunde im Schachbrettmuster)
  BONUS.muffin = function (board, l, fb, done) {
    var M = T.muffin, found = 0, mistakes = 0, total = 0;
    board.appendChild(el("p", { class: "g-bonus-kicker", text: "⭐ " + U.bonus }));
    board.appendChild(el("p", { class: "g-how", text: U.muffinHow }));
    var prog = el("p", { class: "g-prog" });
    var grid = el("div", { class: "g-muffin", role: "group", "aria-label": U.muffinHow });
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) (function (r, c) {
      var dog = M.dogs.indexOf(r * 4 + c) >= 0; if (dog) total++;
      var b = el("button", { class: "g-muffin-t", type: "button", style: "background-image:url(" + M.img + ");background-position:" + (c * 100 / 3) + "% " + (r * 100 / 3) + "%", "aria-label": fmt(U.muffinTile, { n: r * 4 + c + 1 }) });
      b.onclick = function () {
        if (b.disabled) return;
        if (dog) { b.disabled = true; b.classList.add("is-dog"); b.appendChild(el("span", { text: "🐶" })); found++; sfx.right(); prog.textContent = fmt(U.muffinFound, { n: found, t: total }); if (found === total) end(); }
        else { mistakes++; b.classList.add("is-muffin"); b.appendChild(el("span", { text: "🧁" })); fb.bad(U.muffinOops); shake(b); setTimeout(function () { b.classList.remove("is-muffin"); var s2 = b.querySelector("span"); if (s2) s2.remove(); }, 1100); }
      };
      grid.appendChild(b);
    })(r, c);
    prog.textContent = fmt(U.muffinFound, { n: 0, t: total });
    board.appendChild(prog); board.appendChild(grid);
    board.appendChild(el("p", { class: "g-credit", text: M.credit }));
    function end() {
      fb.ok(U.muffinDone);
      grid.querySelectorAll(".g-muffin-t:not(.is-dog)").forEach(function (t) { t.disabled = true; t.classList.add("is-reveal"); t.appendChild(el("span", { text: "🧁" })); });
      board.appendChild(el("div", { class: "g-learned g-muffin-moral" }, [el("strong", { text: "🤖 " + U.muffinMoralT }), el("p", { text: U.muffinMoral })]));
      board.appendChild(el("div", { class: "g-actions" }, [el("button", { class: "g-btn g-btn-big", type: "button", text: U.goOn + " →", onclick: function () { done(mistakes); } })]));
    }
  };

  /* ---------- Minispiele ---------- */
  var ENGINES = {};

  // Sortieren: eine Karte, zwei Kisten
  ENGINES.sort = function (board, l, fb, done) {
    var items = shuffle(l.items), i = 0, mistakes = 0, busy = false;
    var prog = el("p", { class: "g-prog" });
    var card = el("div", { class: "g-card g-sort-card", "aria-live": "polite" });
    var counts = [0, 0];
    var bins = l.bins.map(function (b, bi) {
      var c = el("span", { class: "g-bin-count", text: "0" });
      var btn = el("button", { class: "g-bin g-bin-" + bi, type: "button", onclick: function () { pick(bi, btn); } }, [
        el("span", { class: "g-bin-ic", "aria-hidden": "true", text: b.icon }), el("span", { class: "g-bin-l", text: b.label }), c
      ]);
      btn._c = c; return btn;
    });
    var chat = l.skin === "chat";
    board.appendChild(el("p", { class: "g-how", text: chat ? U.chatHow : U.sortHow }));
    board.appendChild(prog); board.appendChild(card);
    board.appendChild(el("div", { class: "g-bins" }, bins));
    swipe(card, function (dir) { pick(dir < 0 ? 0 : 1, bins[dir < 0 ? 0 : 1]); });
    function show() {
      prog.textContent = fmt(U.progress, { n: i + 1, t: items.length });
      card.className = "g-card g-sort-card is-in" + (chat ? " is-chat" : "");
      card.innerHTML = "";
      if (chat) {
        // Gleiche Spielregel, aber als echtes Chatfenster: Darf diese Nachricht an die KI?
        card.appendChild(el("div", { class: "g-chat" }, [
          el("p", { class: "g-chat-top", text: "🤖 AI chatbot" }),
          el("p", { class: "g-chat-bot", text: U.chatBot }),
          el("p", { class: "g-chat-you", text: U.chatYou }),
          el("p", { class: "g-chat-me" }, [el("span", { text: items[i].msg || items[i].t })]),
          el("span", { class: "g-card-t g-chat-what", text: items[i].e + " " + items[i].t })
        ]));
        return;
      }
      card.appendChild(el("span", { class: "g-emoji", "aria-hidden": "true", text: items[i].e }));
      card.appendChild(el("span", { class: "g-card-t", text: items[i].t }));
    }
    function pick(bi, btn) {
      if (busy || i >= items.length) return;
      if (items[i].bin === bi) {
        busy = true; fb.ok(); counts[bi]++; btn._c.textContent = counts[bi];
        card.className = "g-card g-sort-card is-out-" + bi;
        btn.classList.add("is-hit"); setTimeout(function () { btn.classList.remove("is-hit"); }, 400);
        setTimeout(function () { busy = false; i++; if (i < items.length) show(); else done(mistakes); }, reduceMotion ? 250 : 520);
      } else {
        mistakes++; if (items[i].why) { fb.clear(); sfx.wrong(); } else fb.bad(); shake(card); shake(btn);
        // Begründung in der Karte (nicht im Hinweis unten, der sonst die Kästen verdeckt)
        if (items[i].why && !card.querySelector(".g-card-why")) card.appendChild(el("p", { class: "g-card-why", role: "status", text: "💡 " + items[i].why }));
      }
    }
    show();
  };

  // Antwort wählen
  ENGINES.pick = function (board, l, fb, done) {
    var qs = l.questions, i = 0, mistakes = 0;
    var prog = el("p", { class: "g-prog" });
    var box = el("div", { class: "g-card g-q" });
    board.appendChild(prog); board.appendChild(box);
    function show() {
      fb.clear();
      var q = qs[i];
      prog.textContent = fmt(U.progress, { n: i + 1, t: qs.length });
      box.innerHTML = "";
      if (q.scene) box.appendChild(el("span", { class: "g-emoji", "aria-hidden": "true", text: q.scene }));
      box.appendChild(el("h2", { class: "g-q-t", text: q.q }));
      var opts = el("div", { class: "g-opts" });
      var order = shuffle(q.options.map(function (o, k) { return k; }));
      order.forEach(function (k) {
        var b = el("button", { class: "g-opt", type: "button", text: q.options[k], onclick: function () {
          if (b.disabled) return;
          if (k === q.correct) {
            b.classList.add("is-right"); fb.ok();
            opts.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
            setTimeout(function () { i++; if (i < qs.length) show(); else done(mistakes); }, 900);
          } else { mistakes++; b.classList.add("is-wrong"); b.disabled = true; fb.bad(); shake(b); }
        } });
        opts.appendChild(b);
      });
      box.appendChild(opts);
    }
    show();
  };

  // Reihenfolge
  ENGINES.order = function (board, l, fb, done) {
    var next = 0, mistakes = 0;
    var track = el("ol", { class: "g-track" });
    l.steps.forEach(function (s, k) { track.appendChild(el("li", { class: "g-slot" }, [el("span", { class: "g-slot-n", text: String(k + 1) }), el("span", { class: "g-slot-t", text: "?" })])); });
    var pool = el("div", { class: "g-pool" });
    board.appendChild(el("p", { class: "g-how", text: U.orderHow }));
    board.appendChild(track); board.appendChild(pool);
    var wrongHere = 0;
    function markNext() { Array.prototype.forEach.call(track.children, function (li, i) { li.classList.toggle("is-next", i === next); }); }
    markNext();
    shuffle(l.steps.map(function (s, k) { return k; })).forEach(function (k) {
      var s = l.steps[k];
      var b = el("button", { class: "g-tile", type: "button", "data-k": String(k), onclick: function () {
        if (k === next) {
          var slot = track.children[next];
          slot.classList.add("is-on"); wrongHere = 0;
          slot.querySelector(".g-slot-t").innerHTML = "";
          slot.querySelector(".g-slot-t").appendChild(el("strong", { text: s.e + " " + s.t }));
          slot.querySelector(".g-slot-t").appendChild(el("small", { text: s.d }));
          b.remove(); next++; markNext(); fb.ok();
          if (next === l.steps.length) setTimeout(function () { done(mistakes); }, 700);
        } else {
          mistakes++; wrongHere++; shake(b);
          fb.bad(fmt(U.orderWrong, { n: (U.ordinals || [])[next] || String(next + 1) }));
          if (wrongHere >= 2) { var right = pool.querySelector('[data-k="' + next + '"]'); if (right) { right.classList.add("is-hint"); setTimeout(function () { right.classList.remove("is-hint"); }, 1800); } }
        }
      } }, [el("span", { class: "g-emoji-s", "aria-hidden": "true", text: s.e }), el("span", { class: "g-tile-t" }, [el("strong", { text: s.t }), el("small", { text: s.d })])]);
      pool.appendChild(b);
    });
  };

  // KI trainieren: Bilder beschriften, dann rät die KI neue Bilder (nach DEINEN Beschriftungen), dann die Schritte ordnen
  function animalSVG(a) {
    var NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 120 120"); svg.setAttribute("class", "g-animal"); svg.setAttribute("aria-hidden", "true");
    function add(tag, at) { var n = document.createElementNS(NS, tag); for (var k in at) n.setAttribute(k, at[k]); svg.appendChild(n); return n; }
    var c = a.c, dark = a.dark ? "#F7FFF7" : "#1B1B1F";
    if (a.ears === "pointy") {
      add("path", { d: "M30 52 L36 14 L56 38 Z", fill: c, stroke: "rgba(0,0,0,.25)", "stroke-width": 2 });
      add("path", { d: "M90 52 L84 14 L64 38 Z", fill: c, stroke: "rgba(0,0,0,.25)", "stroke-width": 2 });
      add("path", { d: "M36 44 L39 24 L50 38 Z", fill: "#F4A7B9" }); add("path", { d: "M84 44 L81 24 L70 38 Z", fill: "#F4A7B9" });
    }
    add("circle", { cx: 60, cy: 64, r: 35, fill: c, stroke: "rgba(0,0,0,.25)", "stroke-width": 2 });
    if (a.spot) add("ellipse", { cx: 74, cy: 52, rx: 13, ry: 11, fill: a.spot });
    if (a.ears === "floppy") {
      add("ellipse", { cx: 27, cy: 62, rx: 11, ry: 24, fill: a.ear || c, stroke: "rgba(0,0,0,.25)", "stroke-width": 2, transform: "rotate(18 27 62)" });
      add("ellipse", { cx: 93, cy: 62, rx: 11, ry: 24, fill: a.ear || c, stroke: "rgba(0,0,0,.25)", "stroke-width": 2, transform: "rotate(-18 93 62)" });
    }
    [46, 74].forEach(function (x) { add("circle", { cx: x, cy: 58, r: 6, fill: dark }); add("circle", { cx: x + 2, cy: 56, r: 2, fill: "#fff" }); });
    if (a.snout === "long") {
      add("ellipse", { cx: 60, cy: 78, rx: 17, ry: 13, fill: a.muzzle || "#F3E3CC" });
      add("ellipse", { cx: 60, cy: 71, rx: 7, ry: 5, fill: "#1B1B1F" });
      add("path", { d: "M60 76 L60 82 M52 84 Q60 89 68 84", stroke: "#1B1B1F", "stroke-width": 2.2, fill: "none", "stroke-linecap": "round" });
      if (a.tongue) add("ellipse", { cx: 60, cy: 90, rx: 5, ry: 6, fill: "#F06C8A" });
    } else {
      add("path", { d: "M55 70 L65 70 L60 76 Z", fill: "#F48AA4" });
      add("path", { d: "M60 76 Q56 81 52 79 M60 76 Q64 81 68 79", stroke: dark, "stroke-width": 2, fill: "none", "stroke-linecap": "round" });
    }
    if (a.wh) [[-1, 70], [-1, 75], [1, 70], [1, 75]].forEach(function (w) {
      var x0 = 60 + w[0] * 12; add("path", { d: "M" + x0 + " " + w[1] + " L" + (60 + w[0] * 40) + " " + (w[1] - 4 + (w[1] - 70)), stroke: a.dark ? "#ddd" : "#555", "stroke-width": 1.4, "stroke-linecap": "round" });
    });
    return svg;
  }
  ENGINES.teach = function (board, l, fb, done) {
    var mistakes = 0;
    function feat(a) { return [a.ears === "pointy" ? 1 : 0, a.snout === "long" ? 1 : 0, a.wh ? 1 : 0]; }
    function guess(a, train, flip) {
      var f = feat(a);
      var near = train.map(function (t) { var g = feat(t.a), d = 0; for (var i = 0; i < 3; i++) d += Math.abs(g[i] - f[i]); return { d: d, y: flip ? (t.y === "cat" ? "dog" : "cat") : t.y }; })
        .sort(function (p, q) { return p.d - q.d; }).slice(0, 3);
      var cats = near.filter(function (n) { return n.y === "cat"; }).length;
      return cats >= 2 ? "cat" : "dog";
    }
    function name(k) { return k === "cat" ? U.teachCat : U.teachDog; }
    // 1) Beschriften
    var train = [], items = shuffle(l.train.slice()), i = 0;
    var pic = el("div", { class: "g-teach-pic" }), prog = el("p", { class: "g-prog" });
    var bCat = el("button", { class: "g-bin g-teach-btn", type: "button" }, [el("span", { class: "g-bin-ic", text: "🐱" }), el("span", { text: U.teachCat })]);
    var bDog = el("button", { class: "g-bin g-teach-btn is-b", type: "button" }, [el("span", { class: "g-bin-ic", text: "🐶" }), el("span", { text: U.teachDog })]);
    var shelf = el("div", { class: "g-teach-shelf", "aria-label": U.teachShelf });
    board.appendChild(el("p", { class: "g-how", text: U.teachHow })); board.appendChild(prog);
    board.appendChild(pic); board.appendChild(el("div", { class: "g-bins" }, [bCat, bDog])); board.appendChild(shelf);
    function show() { prog.textContent = fmt(U.progress, { n: i + 1, t: items.length }); pic.innerHTML = ""; pic.appendChild(animalSVG(items[i])); pic.classList.remove("is-in"); void pic.offsetWidth; pic.classList.add("is-in"); }
    function label(y) {
      if (i >= items.length) return;
      var a = items[i]; train.push({ a: a, y: y }); sfx.tap();
      var chip = el("span", { class: "g-teach-chip" + (y === a.k ? "" : " is-odd") }, [animalSVG(a), el("b", { text: y === "cat" ? "🐱" : "🐶" })]);
      shelf.appendChild(chip);
      i++; if (i < items.length) show(); else setTimeout(test, 450);
    }
    bCat.onclick = function () { label("cat"); }; bDog.onclick = function () { label("dog"); };
    show();
    // 2) Die KI testen: neue Bilder, die KI rät, das Kind prüft
    function test() {
      var wrongLabels = train.filter(function (t) { return t.y !== t.a.k; }).length;
      mistakes += wrongLabels;
      board.innerHTML = "";
      var tests = l.test.slice(), j = 0, right = 0;
      var tp = el("div", { class: "g-teach-pic" }), say = el("p", { class: "g-teach-say" }), tprog = el("p", { class: "g-prog" });
      var yes = el("button", { class: "g-btn g-btn-big", type: "button", text: "✓ " + U.aiRight }), no = el("button", { class: "g-btn g-btn-big g-btn-b", type: "button", text: "✗ " + U.aiWrong });
      var acts = el("div", { class: "g-actions g-teach-judge" }, [yes, no]);
      board.appendChild(el("p", { class: "g-how", text: U.teachTestHow })); board.appendChild(tprog);
      board.appendChild(tp); board.appendChild(say); board.appendChild(acts);
      var cur = null;
      function next() {
        if (j >= tests.length) return result();
        var a = tests[j]; cur = { a: a, g: guess(a, train) };
        tprog.textContent = fmt(U.progress, { n: j + 1, t: tests.length });
        tp.innerHTML = ""; tp.appendChild(animalSVG(a)); tp.classList.remove("is-in"); void tp.offsetWidth; tp.classList.add("is-in");
        say.textContent = "🤖 " + U.aiThinks; acts.style.visibility = "hidden";
        setTimeout(function () { if (!document.contains(say)) return; say.textContent = "🤖 " + fmt(U.aiSays, { x: name(cur.g) }); acts.style.visibility = "visible"; tone(700, 0.1, "sine", 0, 0.08); }, reduceMotion ? 200 : 900);
      }
      function judge(saysRight) {
        var isRight = cur.g === cur.a.k;
        if (saysRight === isRight) { if (isRight) right++; fb.ok(isRight ? U.aiGood : fmt(U.aiCaught, { x: name(cur.a.k) })); j++; setTimeout(next, 900); }
        else { mistakes++; fb.bad(fmt(U.teachLook, { x: name(cur.g) })); shake(tp); }
      }
      yes.onclick = function () { judge(true); }; no.onclick = function () { judge(false); };
      function result() {
        board.innerHTML = ""; fb.clear();
        var all = right === tests.length;
        board.appendChild(el("div", { class: "g-teach-result" }, [
          el("p", { class: "g-teach-score", text: "🤖 " + right + " / " + tests.length }),
          el("p", { text: !all ? fmt(U.teachSome, { n: right, t: tests.length, w: wrongLabels }) : wrongLabels ? fmt(U.teachAllOdd, { n: right, t: tests.length, w: wrongLabels }) : fmt(U.teachAll, { n: right, t: tests.length }) })
        ]));
        var demo = el("div", { class: "g-teach-demo" });
        var tryBad = el("button", { class: "g-btn", type: "button", text: "🙃 " + U.teachBadBtn, onclick: function () {
          tryBad.remove(); demo.innerHTML = "";
          demo.appendChild(el("p", { class: "g-how", text: U.teachBadHow }));
          var row = el("div", { class: "g-teach-row" }); demo.appendChild(row);
          tests.forEach(function (a) { var g = guess(a, train, true); row.appendChild(el("span", { class: "g-teach-chip" + (g === a.k ? "" : " is-odd") }, [animalSVG(a), el("b", { text: g === "cat" ? "🐱" : "🐶" })])); });
          demo.appendChild(el("p", { class: "g-teach-moral", text: U.teachMoral })); sfx.wrong();
        } });
        board.appendChild(demo);
        board.appendChild(el("div", { class: "g-actions" }, [tryBad, el("button", { class: "g-btn g-btn-big", type: "button", text: U.teachOrderGo + " →", onclick: function () { board.innerHTML = ""; fb.clear(); orderPart(); } })]));
      }
      next();
    }
    // 3) Die Schritte ordnen (die gleichen, die du gerade gemacht hast)
    function orderPart() {
      var l2 = { steps: l.steps };
      var saved = U.orderHow; U.orderHow = U.teachOrderHow;
      ENGINES.order(board, l2, fb, function (m) { U.orderHow = saved; done(mistakes + m); });
      U.orderHow = saved;
    }
  };

  // Binär: Lampen 8 4 2 1
  ENGINES.bits = function (board, l, fb, done) {
    var vals = l.values, i = 0, mistakes = 0, on = vals.map(function () { return false; });
    var prog = el("p", { class: "g-prog" });
    var sign = el("div", { class: "g-sign" });
    var sum = el("p", { class: "g-sum", "aria-live": "polite" });
    var bin = el("p", { class: "g-binary" });
    var bulbs = el("div", { class: "g-bulbs" });
    var btns = vals.map(function (v, k) {
      var b = el("button", { class: "g-bulb", type: "button", "aria-pressed": "false", "aria-label": v + " " + U.bitsOff, onclick: function () {
        on[k] = !on[k]; sfx.tap(); paint();
      } }, [el("span", { class: "g-bulb-bit", text: "0" }), el("span", { class: "g-bulb-glass", "aria-hidden": "true" }), el("span", { class: "g-bulb-v", text: String(v) })]);
      bulbs.appendChild(b); return b;
    });
    var check = el("button", { class: "g-btn g-btn-big", type: "button", text: U.bitsCheck, onclick: function () {
      var t = l.targets[i], s = total();
      if (s === t) {
        fb.ok(fmt(U.bitsBinary, { b: on.map(function (x) { return x ? 1 : 0; }).join("") }));
        check.disabled = true; sign.classList.add("is-ok");
        setTimeout(function () { i++; if (i < l.targets.length) show(); else done(mistakes); }, 1400);
      } else { mistakes++; fb.bad(); shake(sign); }
    } });
    board.appendChild(el("p", { class: "g-how", text: U.bitsHow }));
    board.appendChild(prog); board.appendChild(sign); board.appendChild(bulbs); board.appendChild(sum); board.appendChild(bin);
    board.appendChild(el("div", { class: "g-actions" }, [check]));
    function total() { var s = 0; on.forEach(function (x, k) { if (x) s += vals[k]; }); return s; }
    function paint() {
      btns.forEach(function (b, k) {
        b.classList.toggle("is-on", on[k]); b.setAttribute("aria-pressed", on[k] ? "true" : "false");
        b.setAttribute("aria-label", vals[k] + " " + (on[k] ? U.bitsOn : U.bitsOff));
        b.querySelector(".g-bulb-bit").textContent = on[k] ? "1" : "0";
      });
      var parts = []; on.forEach(function (x, k) { if (x) parts.push(vals[k]); });
      sum.textContent = (parts.length ? parts.join(" + ") : "0") + " = " + total();
      bin.textContent = on.map(function (x) { return x ? 1 : 0; }).join(" ");
    }
    function show() {
      fb.clear(); check.disabled = false; sign.classList.remove("is-ok");
      on = vals.map(function () { return false; });
      prog.textContent = fmt(U.progress, { n: i + 1, t: l.targets.length });
      sign.textContent = fmt(U.bitsTarget, { n: l.targets[i] });
      paint();
    }
    show();
  };

  // Paare verbinden
  ENGINES.match = function (board, l, fb, done) {
    if (l.learn && !board._learned && !(S.met && S.met[l.ch])) {
      // Erst kennenlernen: eine Karte nach der anderen, dann zuordnen
      var i = 0;
      var wrapL = el("div", { class: "g-learn" });
      board.appendChild(el("p", { class: "g-how", text: U.learnHow }));
      board.appendChild(wrapL);
      var showL = function () {
        var pr = l.pairs[i];
        wrapL.innerHTML = "";
        wrapL.appendChild(el("p", { class: "g-prog", text: fmt(U.progress, { n: i + 1, t: l.pairs.length }) }));
        wrapL.appendChild(el("div", { class: "g-card g-learn-card" }, [
          pr.a.img ? el("img", { class: "g-learn-pic", src: pr.a.img, alt: pr.a.t, width: 160, height: 160 }) : el("span", { class: "g-emoji", text: pr.a.e || "" }),
          el("h2", { class: "g-q-t", text: pr.a.t }),
          pr.a.s ? el("p", { class: "g-learn-s", text: "📍 " + pr.a.s }) : null,
          el("p", { class: "g-learn-job" }, [el("span", { "aria-hidden": "true", text: (pr.b.e || "") + " " }), pr.b.t])
        ]));
        wrapL.appendChild(el("div", { class: "g-actions" }, [
          i > 0 ? el("button", { class: "g-btn", type: "button", text: "←", "aria-label": U.back, onclick: function () { i--; showL(); } }) : null,
          el("button", { class: "g-btn g-btn-big", type: "button", text: i < l.pairs.length - 1 ? U.learnNext : "🎯 " + U.learnGo, onclick: function () {
            sfx.tap();
            if (i < l.pairs.length - 1) { i++; showL(); }
            else { board.innerHTML = ""; board._learned = true; ENGINES.match(board, l, fb, done); }
          } })
        ]));
      };
      showL();
      return;
    }
    var mistakes = 0, found = 0, sel = null;
    var left = el("div", { class: "g-col" }), right = el("div", { class: "g-col" });
    function face(o) {
      return [o.img ? avatar(o.img, "g-av-sm", "") : el("span", { class: "g-emoji-s", "aria-hidden": "true", text: o.e || "" }),
        el("span", { class: "g-m-t" }, [el("span", { text: o.t }), o.s ? el("small", { text: o.s }) : null])];
    }
    function mk(side, k, o) {
      var b = el("button", { class: "g-mcard", type: "button", "aria-pressed": "false", onclick: function () { tap(b); } }, face(o));
      b._side = side; b._k = k; return b;
    }
    l.pairs.forEach(function (p, k) { left.appendChild(mk("a", k, p.a)); });
    shuffle(l.pairs.map(function (p, k) { return k; })).forEach(function (k) { right.appendChild(mk("b", k, l.pairs[k].b)); });
    board.appendChild(el("p", { class: "g-how", text: U.matchHow }));
    board.appendChild(el("div", { class: "g-match" }, [left, right]));
    board.appendChild(el("div", { class: "g-actions" }, [el("button", { class: "g-btn g-btn-ghost", type: "button", text: "💡 " + U.hint, onclick: function () {
      var src = sel && !sel.classList.contains("is-done") ? sel : left.querySelector(".g-mcard:not(.is-done)");
      if (!src) return;
      var partner = (src._side === "a" ? right : left).querySelectorAll(".g-mcard");
      partner.forEach(function (x) { if (x._k === src._k) { x.classList.add("is-hint"); setTimeout(function () { x.classList.remove("is-hint"); }, 1600); } });
      if (sel !== src) { if (sel) sel.classList.remove("is-sel"); sel = src; src.classList.add("is-sel"); src.setAttribute("aria-pressed", "true"); }
      mistakes++; fb.info("💡 " + U.hintCost);
    } })]));
    function tap(b) {
      if (b.classList.contains("is-done")) return;
      if (!sel || sel._side === b._side) {
        if (sel) { sel.classList.remove("is-sel"); sel.setAttribute("aria-pressed", "false"); }
        if (sel === b) { sel = null; return; }
        sel = b; b.classList.add("is-sel"); b.setAttribute("aria-pressed", "true"); sfx.tap(); return;
      }
      if (sel._k === b._k) {
        var c = "c" + (found % 5);
        [sel, b].forEach(function (x) { x.classList.remove("is-sel"); x.classList.add("is-done", c); x.setAttribute("aria-pressed", "true"); x.disabled = true; });
        sel = null; found++; fb.ok();
        if (found === l.pairs.length) setTimeout(function () { done(mistakes); }, 700);
      } else {
        mistakes++; fb.bad(); shake(b); shake(sel);
        sel.classList.remove("is-sel"); sel.setAttribute("aria-pressed", "false"); sel = null;
      }
    }
  };

  // Blasen platzen lassen
  ENGINES.pop = function (board, l, fb, done) {
    var aiTotal = l.items.filter(function (x) { return x.ai; }).length;
    var found = 0, wrong = 0, missed = 0, live = [], running = false, raf = 0, last = 0, spawnAt = 0, queue = [], spawned = 0;
    var stats = el("p", { class: "g-prog" });
    var field = el("div", { class: "g-pop-field" });
    var startBtn = el("button", { class: "g-btn g-btn-big", type: "button", text: "▶ " + U.popStart, onclick: start });
    board.appendChild(el("p", { class: "g-how", text: U.popHow }));
    board.appendChild(stats);
    board.appendChild(field);
    field.appendChild(el("div", { class: "g-pop-start" }, [startBtn]));
    function upd() { stats.textContent = fmt(U.popScore, { n: found, t: aiTotal }) + (missed ? " · " + fmt(U.popMissed, { n: missed }) : ""); }
    upd();
    var gap = (l.duration || 30) * 1000 / l.items.length;
    function start() {
      audio(); field.innerHTML = ""; running = true;
      queue = shuffle(l.items); spawned = 0; found = 0; wrong = 0; missed = 0; live = []; upd();
      last = performance.now(); spawnAt = last + 300;
      raf = requestAnimationFrame(tick);
      board._stop = function () { running = false; cancelAnimationFrame(raf); };
    }
    function spawn(now) {
      var it = queue[spawned++];
      var W = field.clientWidth, H = field.clientHeight;
      var size = Math.max(92, Math.min(124, W * 0.28));
      var x = Math.random() * Math.max(1, W - size);
      var b = el("button", { class: "g-bubble-pop", type: "button", style: "width:" + size + "px;height:" + size + "px", onclick: function () { hit(o); } }, [
        el("span", { class: "g-emoji-s", "aria-hidden": "true", text: it.e }), el("span", { class: "g-pop-t", text: it.t })
      ]);
      field.appendChild(b);
      var o = { b: b, it: it, x: x, y: H + 4, size: size, v: (H + size) / (((reduceMotion ? 9 : 6.4) - Math.min(1.6, spawned * 0.08)) * [1.3, 1, 0.82][LEVELS.indexOf(level())]), wob: Math.random() * 6, dead: false };
      live.push(o);
    }
    function hit(o) {
      if (o.dead || !running) return;
      if (o.it.ai) {
        o.dead = true; found++; sfx.pop(); fb.ok();
        o.b.classList.add("is-pop"); setTimeout(function () { o.b.remove(); }, 300);
      } else {
        wrong++; fb.bad(U.tryAgain); o.b.classList.add("is-no"); shake(o.b);
        o.dead = true; setTimeout(function () { o.b.remove(); }, 450);
      }
      upd();
    }
    function tick(now) {
      if (!running) return;
      if (!document.contains(field)) { running = false; return; }
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (spawned < queue.length && now >= spawnAt) { spawn(now); spawnAt = now + gap; }
      live.forEach(function (o) {
        if (o.dead) return;
        o.y -= o.v * dt; o.wob += dt * 2;
        o.b.style.transform = "translate(" + (o.x + Math.sin(o.wob) * 8) + "px," + o.y + "px)";
        if (o.y < -o.size) { o.dead = true; o.b.remove(); if (o.it.ai) { missed++; upd(); } }
      });
      live = live.filter(function (o) { return !o.dead; });
      if (spawned >= queue.length && live.length === 0) { running = false; setTimeout(function () { done(wrong + missed); }, 400); return; }
      raf = requestAnimationFrame(tick);
    }
  };

  // Stimmt / stimmt nicht
  function judge(board, l, fb, done, chat) {
    var i = 0, mistakes = 0;
    var prog = el("p", { class: "g-prog" });
    var box = el("div", { class: chat ? "g-chat" : "g-card g-tf" });
    var btnRow = el("div", { class: "g-tf-btns" });
    var nextBtn = el("button", { class: "g-btn g-btn-big", type: "button", text: U.goOn + " →", "aria-label": U.nextQ, onclick: adv });
    if (chat) board.appendChild(el("p", { class: "g-how", text: U.checkHow }));
    board.appendChild(prog); board.appendChild(box); board.appendChild(btnRow);
    var yes = el("button", { class: "g-btn g-btn-big g-btn-green", type: "button", text: chat ? "✓ " + U.checkOk : "👍 " + U.tfTrue, onclick: function () { answer(true); } });
    var no = el("button", { class: "g-btn g-btn-big g-btn-red", type: "button", text: chat ? "✗ " + U.checkBad : "👎 " + U.tfFalse, onclick: function () { answer(false); } });
    function show() {
      fb.clear();
      var it = l.items[i];
      prog.textContent = fmt(U.progress, { n: i + 1, t: l.items.length });
      box.innerHTML = "";
      if (chat) {
        box.appendChild(el("div", { class: "g-chat-row" }, [
          el("img", { class: "g-chat-cloud", src: T.cloud.img, alt: T.cloud.name, width: 90, height: 42 }),
          el("p", { class: "g-chat-msg", text: it.t })
        ]));
      } else {
        box.appendChild(el("span", { class: "g-emoji", "aria-hidden": "true", text: it.e || "" }));
        box.appendChild(el("h2", { class: "g-q-t", text: it.t }));
      }
      btnRow.innerHTML = ""; btnRow.appendChild(yes); btnRow.appendChild(no);
      yes.disabled = no.disabled = false;
    }
    function answer(v) {
      var it = l.items[i];
      yes.disabled = no.disabled = true;
      var good = v === it.a;
      if (good) fb.ok(); else { mistakes++; fb.bad(U.notQuite || U.tryAgain); shake(box); }
      // Erklärung bleibt in der Karte stehen, bis „Weiter“ getippt wird
      box.appendChild(el("p", { class: "g-why " + (good ? "is-ok" : "is-bad") }, [el("strong", { text: (good ? "✓ " + rightWord() : "💡 " + (U.notQuite || "Not quite!")) + " " }), it.why]));
      box.classList.add(it.a ? "is-true" : "is-false");
      setTimeout(function () { box.classList.remove("is-true", "is-false"); }, 50);
      btnRow.innerHTML = ""; btnRow.appendChild(nextBtn); nextBtn.focus();
    }
    function adv() { i++; if (i < l.items.length) show(); else done(mistakes); }
    show();
  }
  ENGINES.tf = function (b, l, fb, d) { judge(b, l, fb, d, false); };
  ENGINES.check = function (b, l, fb, d) { judge(b, l, fb, d, true); };

  function shake(n) { if (!n || reduceMotion) return; n.classList.remove("is-shake"); void n.offsetWidth; n.classList.add("is-shake"); setTimeout(function () { n.classList.remove("is-shake"); }, 450); }
  function swipe(n, cb) {
    var x0 = null, y0 = null;
    n.addEventListener("pointerdown", function (e) { x0 = e.clientX; y0 = e.clientY; });
    n.addEventListener("pointerup", function (e) {
      if (x0 === null) return; var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) cb(dx < 0 ? -1 : 1);
    });
    n.addEventListener("pointercancel", function () { x0 = null; });
  }

  /* ---------- Jump & Run ---------- */
  var runner = null;
  function stopRunner() { if (runner) { runner.stop(); runner = null; } }

  // Lauf noch einmal (z. B. um verpasste Wörter zu fangen)
  var replayTo = null;
  function replayRun(n) {
    replayTo = n;
    if (openSheet) openSheet.onClose = null;
    closeSheet();
    if (location.hash === "#run-" + n) route(); else go("#run-" + n);
  }
  // Expertenkarten zum Aufklappen: kurz (Name, Ort, Beruf), ausführlich nach Tippen; Kinderfassung für 7 und 8
  function expertList(list, withHead) {
    var wrap = el("div", { class: "g-xps" }, [
      withHead ? el("p", { class: "g-check-k", text: "🧑‍🔬 " + U.xpsTitle }) : null,
      el("p", { class: "g-muted g-xps-hint", text: U.xpsHint })
    ]);
    list.forEach(function (mt) {
      var pages = mt.pages || [[{ h: "", t: mt.text || "" }]];
      var jt = ((pages[0][0] || {}).t || ""), je = jt.search(/[.!?]\s/), job = je >= 0 ? jt.slice(0, je + 1) : jt;
      var secs = young() && mt.kid ? [{ h: "", t: mt.kid }] : [].concat.apply([], pages);
      var said = mt.hi + " " + secs.map(function (x) { return (x.h ? x.h + ". " : "") + x.t; }).join(" ");
      var rb = readBtn(said, "meet-" + slug(mt.name) + (young() && mt.kid ? "-kid" : "-all"), "g-read-corner");
      var d = el("details", { class: "g-xp" }, [
        el("summary", {}, [el("img", { src: mt.img, alt: "", width: 64, height: 64 }), el("span", {}, [el("strong", { text: mt.name }), el("small", {}, [el("span", { text: "📍 " + mt.s }), el("span", { class: "g-xp-job", text: " · " + job })])])]),
        el("div", { class: "g-xp-body" }, [rb, el("p", { class: "g-meet-hi", text: mt.e + " " + mt.hi })].concat(secs.map(function (x) { return el("div", { class: "g-meet-sec" }, [x.h ? el("strong", { text: x.h }) : null, el("p", { text: x.t })]); })))
      ]);
      wrap.appendChild(d);
    });
    return wrap;
  }
  function secretsBox() {
    var keys = []; for (var i = 5; i <= NSTOPS; i++) keys.push(i); keys.push("boss");
    var got = S.secrets || {}, have = keys.filter(function (k) { return got[k]; }).length;
    return el("div", { class: "g-secrets" }, [
      el("p", { class: "g-check-k", text: "🔐 " + U.secretsTitle + " (" + have + "/" + keys.length + ")" }),
      have ? el("div", { class: "g-secret-chips" }, keys.map(function (k) { return got[k] ? el("b", { text: got[k] }) : el("i", { "aria-hidden": "true", text: "?" }); })) : el("p", { class: "g-muted", text: U.secretsNone })
    ]);
  }
  function tour() {
    var ex = explorer();
    var row = function (ic, t) { return el("div", { class: "g-tour-row" }, [ic, el("p", { text: t })]); };
    var chip = function (t) { return el("span", { class: "g-chip g-tour-ic", "aria-hidden": "true", text: t }); };
    var body = el("div", { class: "g-tour" }, [
      row(chip("🏅 " + badgeCount() + "/" + NSTOPS), U.tourBadges),
      row(chip("🪙 " + S.words.length), U.tourWords),
      VOICE.ok ? row(el("span", { class: "g-iconbtn g-tour-ic", "aria-hidden": "true", text: "🗣️" }), U.tourRead) : null,
      row(el("span", { class: "g-iconbtn g-tour-ic", "aria-hidden": "true", text: S.sound ? "🔊" : "🔇" }), U.tourSound),
      row(el("span", { class: "g-iconbtn g-tour-ic", "aria-hidden": "true" }, [ex ? avatar(ex.img, "g-av-xs") : el("span", { text: "☰" })]), U.tourMenu),
      el("div", { class: "g-actions" }, [el("button", { class: "g-btn g-btn-big", type: "button", text: U.tourOk, onclick: closeSheet })])
    ]);
    S.tour = true; save();
    sheet(U.tourTitle, body);
  }
  function expertsSheet() {
    var all = []; LV.forEach(function (l) { (l.meet || []).forEach(function (m) { all.push({ m: m, ch: l.ch }); }); });
    var met = all.filter(function (x) { return (S.metP && S.metP[x.m.name]) || (S.met && S.met[x.ch]); }).map(function (x) { return x.m; });
    sheet(U.xpsTitle + " (" + met.length + "/" + all.length + ")", met.length ? expertList(met, false) : el("p", { class: "g-muted", text: U.xpsNone }));
  }

  function renderRun(to) {
    if (!S.explorer) return go("#pick");
    var isBoss = to === BOSS;
    var allowed = isBoss ? badgeCount() === NSTOPS : (to === S.reached + 1 && (to === 1 || won(to - 1)));
    var replay = S.reached >= to && replayTo === to;
    if (S.reached >= to && !replay) return go(isBoss ? "#boss" : "#stop-" + to);
    if (!allowed && !replay) return go("#map");
    var m = screen("is-run", true);
    var l = isBoss ? null : LV[to - 1];
    var goal = isBoss ? { name: U.bossTitle, img: T.professors[8].img } : stopHost(l);
    var words = isBoss ? (T.bossWords || []) : (l.words || []);
    var zone = isBoss ? 2 : l.zone;
    var meets = (!isBoss && l.meet) ? l.meet : [];
    var secret = ((isBoss ? T.bossSecret : l.secret) || "AI").toUpperCase();
    // Bits erst, wenn Station 4 (0 und 1) gelernt ist; vorher nur Wortmünzen
    var bitsOn = isBoss || to >= 5;
    var bitSeq = bitsOn ? secret.split("").map(function (ch) { return ("00000000" + ch.charCodeAt(0).toString(2)).slice(-8); }).join("") : "";
    var metNow = [];
    var dropOn = !isBoss && !young() && level() !== "easy" && words.length > 0;
    var ex = explorer();

    var title = isBoss ? U.runTitleBoss : fmt(U.runTitle, { n: to });
    var hud = el("div", { class: "g-run-hud" }, [
      el("div", { class: "g-run-prog" }, [el("i", { class: "g-run-fill" }), avatar(ex.img, "g-run-me", ""), avatar(goal.img, "g-run-goal" + (goal.cloud ? " is-cloud" : ""), "")]),
      el("div", { class: "g-run-stats" }, [
        el("div", { class: "g-run-slots", "aria-label": fmt(U.runWords, { n: 0, t: words.length }) }, words.map(function (w) { return el("span", { class: "g-wslot", "data-w": w.w }, [el("i", { "aria-hidden": "true", text: "🪙" }), el("span", { text: w.w })]); })),
        !bitsOn ? null : el("div", { class: "g-bytebox", "aria-label": U.runBitsHow }, [
          el("span", { class: "g-byte-l", text: U.runByteLabel }),
          el("span", { class: "g-byte" }, [0, 1, 2, 3, 4, 5, 6, 7].map(function () { return el("i", { text: "" }); })),
          el("span", { class: "g-secret", "aria-label": U.runSecretLabel }, secret.split("").map(function () { return el("b", { text: "?" }); }))
        ])])
    ]);
    var canvas = el("canvas", { class: "g-run-canvas", "aria-label": title + ". " + U.runHow, role: "img" });
    var overlay = el("div", { class: "g-run-over" });
    var introRead = null;
    function intro() {
      overlay.innerHTML = ""; overlay.classList.add("is-intro");
      overlay.appendChild(el("div", { class: "g-intro" }, [
        el("div", { class: "g-intro-pics" }, [avatar(ex.img, "g-intro-me", ""), el("span", { class: "g-intro-vs", "aria-hidden": "true", text: "→" }), avatar(goal.img, "g-intro-goal" + (goal.cloud ? " is-cloud" : ""), "")]),
        el("a", { class: "g-intro-back", href: "#map", text: "← " + U.mapBack }),
        el("p", { class: "g-intro-kicker" }, [(isBoss ? U.bossTitle : fmt(U.stop, { n: to }) + " · " + l.title) + "  ·  " + ["🐢", "🏃", "⚡"][LEVELS.indexOf(level())] + " " + U.levels[LEVELS.indexOf(level())], introRead = readBtn(fmt(isBoss ? U.runWaitingBoss : U.runWaiting, { name: goal.name }) + " " + (meets.length ? U.meetHint + " " : "") + (bitsOn ? (to === 5 ? U.runBitsNew : young() ? U.runBitsKid : U.runBitsHow) + " " : "") + (words.length ? U.runFind + " " + words.map(function (w) { return w.w; }).join(", ") + ". " : "") + (young() ? U.runHowKid : U.runHow), (isBoss ? "run-boss" : "run-" + to) + (bitsOn ? "" : "-nobits") + (young() ? "-kid" : ""), "g-read-inline")]),
        el("h2", { class: "g-intro-title", text: fmt(isBoss ? U.runWaitingBoss : U.runWaiting, { name: goal.name }) }),
        meets.length ? el("p", { class: "g-intro-meet", text: "🧑‍🔬 " + U.meetHint }) : null,
        bitsOn ? el("p", { class: "g-intro-bits" + (to === 5 ? " is-new" : "") }, [el("span", { class: "g-intro-bitchip", "aria-hidden": "true", text: "01" }), to === 5 ? U.runBitsNew : young() ? U.runBitsKid : U.runBitsHow]) : null,
        words.length ? el("div", { class: "g-intro-find" }, [el("span", { text: U.runFind }), el("div", {}, words.map(function (w) { return el("b", { text: "🪙 " + w.w }); }))]) : null,
        el("p", { class: "g-intro-how", text: young() ? U.runHowKid : U.runHow }),
        U.trapsIntro && U.trapsIntro[zone] ? el("p", { class: "g-intro-foe" }, [el("canvas", { class: "g-foe-ic", width: 96, height: 96, "aria-hidden": "true" }), el("span", { text: U.trapsIntro[zone] })]) : null,
        dropOn ? el("p", { class: "g-intro-drop", text: "⚠️ " + U.runDropHint }) : null,
        el("p", { class: "g-run-keys", text: U.runHowKeys }),
        el("button", { class: "g-btn g-btn-big", type: "button", text: "▶ " + U.runGo, onclick: countdown })
      ]));
      autoRead(introRead);
    }
    function countdown() {
      VOICE.stop();
      audio();
      var seq = ["3", "2", "1", U.runGoShort || "GO!"], i = 0;
      overlay.innerHTML = ""; overlay.classList.remove("is-intro"); overlay.classList.add("is-count");
      var num = el("div", { class: "g-count", "aria-live": "assertive" });
      overlay.appendChild(num);
      (function tick() {
        if (!document.contains(overlay)) return;
        if (i >= seq.length) { overlay.hidden = true; overlay.classList.remove("is-count"); R.start(); return; }
        num.textContent = seq[i]; num.classList.remove("is-pop"); void num.offsetWidth; num.classList.add("is-pop");
        if (i < 3) tone(520, 0.12, "square", 0, 0.08); else tone(880, 0.3, "square", 0, 0.1);
        i++; setTimeout(tick, i === seq.length ? 450 : reduceMotion ? 400 : 650);
      })();
    }
    intro();
    var stage = el("div", { class: "g-run-stage" }, [canvas, overlay]);
    var jumpBtn = el("button", { class: "g-jump", type: "button", "aria-label": U.jump }, [el("span", { "aria-hidden": "true", text: "⬆" }), el("span", { text: U.jump })]);
    m.appendChild(el("div", { class: "g-wrap g-wrap-run" }, [
      el("h1", { class: "g-h1 g-run-title" }, [l ? l.icon + " " : "🏛️ ", title]),
      hud, stage,
      el("div", { class: "g-run-controls" }, [jumpBtn])
    ]));
    var R = makeRunner({ canvas: canvas, stage: stage, to: to, zone: zone, lvl: LEVELS.indexOf(level()), prog: (to - 1) / NSTOPS, words: words, ex: ex, goal: goal, meets: meets, bitSeq: bitSeq, secret: secret, dropOnBonk: dropOn, trapsMet: S.trapsMet || {},
      onTrapMet: function (tp, txt) {
        S.trapsMet = S.trapsMet || {}; S.trapsMet[tp] = true; save();
        tone(520, 0.1, "sine", 0, 0.08); tone(390, 0.16, "sine", 0.09, 0.08);
        if (S.readAloud && txt) VOICE.play((U.spotNew || "New trap:") + " " + txt, "trap-" + slug(txt));
      },
      onWordLost: function (w, n) {
        hud.querySelectorAll(".g-wslot").forEach(function (sl) { if (sl.getAttribute("data-w") === w.w) sl.classList.remove("is-got"); });
        hud.querySelector(".g-run-slots").setAttribute("aria-label", fmt(U.runWords, { n: n, t: words.length }));
      },
      onMeet: function (mt) {
        // Kurz Hallo sagen, ohne den Lauf anzuhalten; die Karte kommt nach der Ankunft
        tone(660, 0.12, "sine", 0, 0.1); tone(880, 0.18, "sine", 0.1, 0.1);
        metNow.push(mt); S.metP = S.metP || {}; S.metP[mt.name] = true; save();
        if (S.readAloud && mt.hi) VOICE.play(mt.hi, "meet-hi-" + slug(mt.name));
      }, goalLabel: (isBoss ? U.runGoalBoss : fmt(U.stop, { n: to })).toUpperCase(),
      onWord: function (w, n) {
        sfx.coin();
        hud.querySelectorAll(".g-wslot").forEach(function (sl) { if (sl.getAttribute("data-w") === w.w) sl.classList.add("is-got"); });
        hud.querySelector(".g-run-slots").setAttribute("aria-label", fmt(U.runWords, { n: n, t: words.length }));
      },
      onBit: function (n) {
        if (n > bitSeq.length) return;
        var cells = hud.querySelectorAll(".g-byte i"), idx = (n - 1) % 8;
        cells[idx].textContent = bitSeq[n - 1]; cells[idx].className = "is-on";
        if (n % 8 === 0) {
          var li = n / 8 - 1, letter = secret[li];
          var lb = hud.querySelectorAll(".g-secret b")[li]; lb.textContent = letter; lb.className = "is-on";
          hud.querySelector(".g-byte").classList.add("is-full");
          setTimeout(function () { hud.querySelector(".g-byte").classList.remove("is-full"); if (n < bitSeq.length) cells.forEach(function (c) { c.textContent = ""; c.className = ""; }); }, 900);
          tone(784, 0.1, "triangle", 0, 0.12); tone(1046, 0.18, "triangle", 0.08, 0.12);
        }
      },
      onProgress: function (p) { hud.querySelector(".g-run-fill").style.width = (p * 100) + "%"; hud.querySelector(".g-run-me").style.left = "calc(" + (p * 100) + "% - " + (p * 30) + "px)"; },
      onBonk: function () { sfx.bonk(); },
      onPause: function (p) {
        if (p) { overlay.hidden = false; overlay.innerHTML = ""; overlay.appendChild(el("button", { class: "g-btn g-btn-big", type: "button", text: "▶ " + U.runPaused, onclick: function () { overlay.hidden = true; R.resume(); } })); }
      },
      onFinish: function (got) {
        var newOnes = [];
        got.forEach(function (w) { if (S.words.indexOf(w.w) < 0) { S.words.push(w.w); newOnes.push(w); } });
        S.reached = Math.max(S.reached, to);
        if (meets.length) { S.met = S.met || {}; S.met[l.ch] = true; }
        // Ganz entschlüsselte Geheimwörter sammeln
        if (bitsOn && Math.floor(R._bits() / 8) >= secret.length) { S.secrets = S.secrets || {}; S.secrets[isBoss ? "boss" : to] = secret; }
        save();
        sfx.win();
        // Erst jetzt, im Stillstand, die Bedeutungen lesen
        var gotNames = got.map(function (w) { return w.w; });
        var missed = words.some(function (w) { return S.words.indexOf(w.w) < 0; });
        var cards = el("div", { class: "g-wcards" }, words.map(function (w) {
          var has = gotNames.indexOf(w.w) >= 0;
          return el("div", { class: "g-wcard" + (has ? " is-got" : "") }, [
            readBtn(w.w + ". " + w.d, "word-" + slug(w.w), "g-read-corner"),
            el("strong", { text: (has ? "🪙 " : "◌ ") + w.w }), el("p", { text: w.d }), has ? null : el("small", { text: U.runMissed })
          ]);
        }));
        var check = null;
        if (words.length >= 2) {
          var target = words[Math.floor(Math.random() * words.length)];
          var cfb = el("p", { class: "g-fb", role: "status", "aria-live": "polite" });
          var opts = el("div", { class: "g-check-opts" });
          shuffle(words).forEach(function (w) {
            var b = el("button", { class: "g-opt", type: "button", text: w.w, onclick: function () {
              opts.querySelectorAll("button").forEach(function (x) { x.disabled = true; if (x.textContent === target.w) x.classList.add("is-right"); });
              if (w.w === target.w) { cfb.className = "g-fb is-ok"; cfb.textContent = "✓ " + U.runCheckRight; sfx.right(); }
              else { b.classList.add("is-wrong"); cfb.className = "g-fb is-bad"; cfb.textContent = "💡 " + fmt(U.bossRight, { a: target.w }); sfx.wrong(); }
            } });
            opts.appendChild(b);
          });
          check = el("div", { class: "g-check" }, [el("p", { class: "g-check-k", text: "🔎 " + U.runWordCheck }), el("p", { class: "g-check-q", text: "“" + target.d + "”" }), el("p", { class: "g-check-ask", text: U.runWhichWord }), opts, cfb]);
        }
        function trapsBox() {
          var tr = R._traps ? R._traps() : null; if (!tr || !tr.seen) return null;
          var list = el("ul", { class: "g-traps-list" }, tr.items.map(function (it) {
            var x = U.traps[it.tp] || {};
            return el("li", { class: it.hit ? "is-fell" : "is-ok" }, [
              el("span", { class: "g-trap-st", text: it.hit ? "✗ " + U.trapFellL : "✓ " + U.trapSpottedL }),
              el("strong", { text: x.name + ": " }), el("span", { text: "“" + it.txt + "”" }),
              it.hit ? el("small", { text: x.lesson }) : null
            ]);
          }));
          return el("div", { class: "g-trapsbox" }, [
            el("p", { class: "g-check-k", text: "🪤 " + U.trapsTitle }),
            el("p", { class: "g-traps-score", text: tr.fell.length ? fmt(U.trapsScore, { n: tr.spotted, t: tr.seen }) : U.trapsAll }),
            list
          ]);
        }
        function secretBox() {
          var nb = Math.min(secret.length, Math.floor(R._bits() / 8));
          var letters = secret.split("").map(function (ch, i) {
            var ok = i < nb;
            return el("div", { class: "g-sl" + (ok ? " is-on" : "") }, [el("b", { text: ok ? ch : "?" }), el("small", { text: ok ? bitSeq.slice(i * 8, i * 8 + 8) : "········" })]);
          });
          var line = nb >= secret.length ? fmt(U.runDecodedAll, { w: secret }) : fmt(U.runDecodedPart, { p: secret.slice(0, nb) + new Array(secret.length - nb + 1).join("_"), w: secret });
          return el("div", { class: "g-secretbox" }, [
            el("p", { class: "g-check-k", text: "🔐 " + U.runSecret }),
            el("div", { class: "g-sls" }, letters),
            el("p", { class: "g-sl-line", text: line }),
            el("p", { class: "g-sl-fact", text: U.runByteFact })
          ]);
        }
        var card = sheet(isBoss ? U.runArrivedBoss : fmt(U.runArrived, { n: to }), el("div", { class: "g-win" }, [
          el("div", { class: "g-arrive" }, [avatar(ex.img, "g-av-lg", ex.name), el("span", { class: "g-arrive-heart", "aria-hidden": "true", text: "🤝" }), avatar(goal.img, "g-av-lg" + (goal.cloud ? " is-cloud" : ""), goal.name)]),
          trapsBox(),
          bitsOn ? secretBox() : null,
          metNow.length ? expertList(metNow, true) : null,
          words.length ? el("p", { class: "g-win-line", text: U.runNewWords }) : null,
          words.length ? cards : null,
          missed ? el("div", { class: "g-again" }, [el("p", { text: U.runAgainHint }), el("button", { class: "g-btn", type: "button", text: "↺ " + U.runAgain, onclick: function () { replayRun(to); } })]) : null,
          check,
          el("div", { class: "g-actions" }, [
            el("button", { class: "g-btn g-btn-big", type: "button", text: isBoss ? U.runMeetBoss : fmt(U.runMeet, { name: goal.name }), onclick: function () { closeSheet(); go(isBoss ? "#boss" : "#stop-" + to); } }),
            el("button", { class: "g-btn g-btn-ghost", type: "button", text: "🗺️ " + U.backToMap, onclick: function () { closeSheet(); go("#map"); } })
          ])
        ]), function () { if (location.hash === "#run-" + to) go("#map"); });
        card.classList.add("is-win");
        confetti(card);
        var top = app.querySelector(".g-top"); if (top) top.replaceWith(topbar());
      }
    });
    runner = R;
    overlay.querySelectorAll(".g-foe-ic").forEach(function (cv) { R.foeIcon(cv); });
    function doJump(e) { if (e) e.preventDefault(); if (overlay.hidden) R.jump(); }
    jumpBtn.addEventListener("pointerdown", doJump);
    jumpBtn.addEventListener("click", function (e) { if (e.detail === 0) R.jump(); }); // Tastatur (Enter)
    stage.addEventListener("pointerdown", function (e) { if (e.target === canvas) doJump(e); });
    focusMain();
  }

  /* Aussehen der Kinder im Lauf: Kleidung nach ihren Porträts */
  var OUTFIT = {
    katerina: { skin: "#F2C9A8", top: "#2C3E6B", top2: "#FFFFFF", legs: "#2A3148", shoe: "#FFE66D", hair: "#5A3A26" },
    rebecca:  { skin: "#F6D2B8", top: "#9EC9F0", top2: "#F5B7C5", legs: "#F6D2B8", shoe: "#F07C9B", hair: "#C2472A", dress: true },
    anish:    { skin: "#B9784F", top: "#23262B", top2: "#4ECDC4", legs: "#23262B", shoe: "#5A3A26", hair: "#1E1712", tie: "#FF8A3D" },
    ronan:    { skin: "#F4C9A6", top: "#4F7A4A", top2: "#8DB37F", legs: "#6B4F3A", shoe: "#3B2A20", hair: "#D9531E" },
    bembe:    { skin: "#6B3F27", top: "#C8323C", top2: "#FFFFFF", legs: "#2A3148", shoe: "#FFFFFF", hair: "#1A120D", tie: "#F2C230" },
    fleur:    { skin: "#A86B47", top: "#FFF4E6", top2: "#FFD36B", legs: "#A86B47", shoe: "#FF6B6B", hair: "#F0D58A", dress: true },
    ling:     { skin: "#F3D5BD", top: "#9CC79A", top2: "#C9E4C3", legs: "#F3D5BD", shoe: "#4E7A4C", hair: "#8F8A84", dress: true },
    nallah:   { skin: "#6E4129", top: "#F7A8C4", top2: "#FFD1E0", legs: "#6E4129", shoe: "#FFFFFF", hair: "#2A1A12", dress: true },
    nicola:   { skin: "#E9BC98", top: "#26282C", top2: "#FFE66D", legs: "#3D5A80", shoe: "#FFFFFF", hair: "#8A5A32" },
    tilly:    { skin: "#F4D0B5", top: "#2E3A5C", top2: "#F2C230", legs: "#7D8696", shoe: "#2E3A5C", hair: "#9A6A3C" },
    robert:   { skin: "#F4D4BC", top: "#D63A3A", top2: "#FFFFFF", legs: "#34507A", shoe: "#FFFFFF", hair: "#E8D29A" }
  };

  /* Szenen je Zone, alle in den GR4AI-Farben: Morgen im Datenpark, goldener Nachmittag in der Digitalstadt, Nacht */
  var SCENES = [
    { name: "park", sky: ["#B6EFE7", "#E4FBF6", "#FFF5C2"], sun: { x: 0.72, y: 40, r: 46, glow: "255,236,140" }, rays: 0.10,
      far: "#A5E3DA", mid: "#5FC9BD", midDark: "#3FB0A4", near: "#2A9D94", ground: "#1F4E52", groundTop: "#3C8A85", edge: "#4ECDC4", haze: "255,250,220", dust: "255,255,255" },
    { name: "city", sky: ["#3FBFB6", "#9FE0D2", "#FFE7A0", "#FFC79E"], sun: { x: 0.66, y: 120, r: 64, glow: "255,214,120" }, rays: 0.12,
      far: "#7FB9B2", mid: "#2F5F63", midDark: "#244B4F", near: "#1C3A3E", ground: "#1A3337", groundTop: "#2F5A5E", edge: "#FFE66D", win: "#FFE66D", haze: "255,228,170", dust: "255,240,190" },
    { name: "night", sky: ["#08161B", "#11303A", "#1C5254"], moon: { x: 0.8, y: 30, r: 22 }, rays: 0,
      far: "#173A40", mid: "#112A30", midDark: "#0D2126", near: "#0B1A1F", ground: "#0B181C", groundTop: "#173238", edge: "#4ECDC4", win: "#4ECDC4", neon: ["#4ECDC4", "#FFE66D", "#FF6B6B"], haze: "78,205,196", dust: "120,240,230", stars: true }
  ];

  // Sätze der Fallen: gemischter Stapel je Falle, über alle Läufe hinweg; erst wenn alle dran waren, wird neu gemischt
  var TRAP_BAGS = {};
  function trapLine(tp) {
    var tr = (T.ui.traps || {})[tp] || {}, all = tr.texts || (tr.line ? [tr.line] : []);
    if (!all.length) return "";
    var bag = TRAP_BAGS[tp];
    if (!bag || !bag.length) {
      bag = all.slice();
      for (var i = bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = bag[i]; bag[i] = bag[j]; bag[j] = x; }
      if (TRAP_BAGS["last-" + tp] && bag.length > 1 && bag[bag.length - 1] === TRAP_BAGS["last-" + tp]) { var y = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = y; }
      TRAP_BAGS[tp] = bag;
    }
    var line = bag.pop(); TRAP_BAGS["last-" + tp] = line; return line;
  }
  function makeRunner(o) {
    var c = o.canvas, ctx = c.getContext("2d");
    var H = 300, GROUND = 246, W = 600, scale = 1, dpr = 1, off = 0, VH = 300;
    var rng = mulberry(o.to * 7919 + 13);
    var SC = SCENES[Math.min(2, o.zone)];
    // Schwierigkeit: gewählte Stufe (0 leicht, 1 normal, 2 schwer) plus Fortschritt über die Stationen (0 … 1)
    var LVL = o.lvl == null ? 1 : o.lvl, PROG = Math.max(0, Math.min(1, o.prog || 0));
    var speed = 228 + LVL * 22 + PROG * 72;
    var MEETS = (o.meets || []).map(function (m) { return { m: m, x: 0, met: false }; });
    var L = 3400 + o.zone * 700 + MEETS.length * 420;
    MEETS.forEach(function (mm, i) { mm.x = Math.round(520 + (L - 1100) * (i + 0.5) / MEETS.length); });
    var profImgs = MEETS.map(function (mm) { var im = new Image(); im.src = mm.m.img; return im; });
    var px = 0, py = GROUND, vy = 0, onGround = true, jumps = 0, inv = 0, slow = 0, t = 0, spin = 0, squash = 0, airT = 0, camY = 0, K = 1.2;
    var running = false, done = false, paused = false, raf = 0, last = 0, finishT = 0, shake = 0, dustT = 0;
    var obs = [], plats = [], coins = [], bits = [], bitN = 0, got = [], bonkN = 0, parts = [], floats = [], banner = null;
    var pops = [], trapsSeen = 0, trapsSpotted = 0, fell = [], items = [], spot = null, metTypes = {}, metRun = {};
    Object.keys(o.trapsMet || {}).forEach(function (k) { metTypes[k] = true; });
    var head = new Image(); head.src = o.ex.img;
    var spr = null;
    if (o.ex.sprite) { spr = {}; Object.keys(o.ex.sprite.frames).forEach(function (k) { var im = new Image(); im.src = o.ex.sprite.base + k + o.ex.sprite.ext; im.onload = function () { if (!running) draw(); }; spr[k] = { img: im, h: o.ex.sprite.frames[k].h, ax: o.ex.sprite.frames[k].ax }; }); }
    var goalImg = new Image(); goalImg.src = o.goal.img;
    var cloudImg = new Image(); cloudImg.src = T.cloud.img;
    var fit = OUTFIT[o.ex.id] || OUTFIT.katerina;
    var buddy = { x: -60, y: GROUND - 170, say: "", sayT: 0, hop: 0 };

    // Kulisse (wiederholt sich)
    var deco = (function () {
      var r = mulberry(o.zone * 101 + 7), d = { far: [], mid: [], near: [], stars: [] };
      var i, x;
      for (x = 0; x < 1600; ) { var w = 60 + r() * 120; d.far.push({ x: x, w: w, h: 70 + r() * 110, k: r() }); x += w * (SC.name === "park" ? 1.3 : 0.92); }
      for (x = 0; x < 1400; ) { var w2 = SC.name === "park" ? 50 + r() * 40 : 70 + r() * 90; d.mid.push({ x: x, w: w2, h: SC.name === "park" ? 60 + r() * 50 : 90 + r() * 130, k: r(), sign: r() < 0.25 }); x += w2 + (SC.name === "park" ? 40 + r() * 90 : 18 + r() * 40); }
      for (x = 0; x < 1200; ) { d.near.push({ x: x, k: r() }); x += 260 + r() * 260; }
      for (i = 0; i < 70; i++) d.stars.push({ x: r(), y: r(), s: 0.6 + r() * 1.4, p: r() * 6 });
      return d;
    })();

    // Strecke bauen: Abschnitte nacheinander (Käfer, Plattform mit Bits, Plattform mit Wortmünze)
    (function build() {
      var x = 560, wi = 0, nw = o.words.length;
      var coinAt = o.words.map(function (w, k) { return L * (k + 1) / (nw + 1); });
      var gapMin = 292 - LVL * 26 - PROG * 70, gapVar = 160 - LVL * 22 - PROG * 40;
      var pObs = 0.64 + LVL * 0.08 + PROG * 0.2;                       // Anteil Abschnitte mit Hindernis
      var pDouble = Math.max(0, -0.05 + LVL * 0.15 + PROG * 0.3);       // zweiter Käfer direkt dahinter
      var pTall = Math.max(0, (PROG - 0.45) * 0.6 + LVL * 0.12);        // hohe Kiste
      var pPlatBug = Math.max(0, LVL * 0.18 + PROG * 0.5 - 0.15);       // Käfer unter einer Plattform
      var pMove = LVL >= 2 ? Math.max(0, PROG * 0.9 - 0.2) : (LVL === 1 ? Math.max(0, PROG - 0.75) : 0);  // laufende Käfer
      var TZ = (T.ui.trapZones || [["believe"]])[o.zone || 0] || ["believe"];
      function bug(x, h) { var mv = rng() < pMove ? 1.4 + rng() * 0.8 : 0; var tp = TZ[Math.floor(rng() * TZ.length)], tx = ((T.ui.traps || {})[tp] || {}).texts; return { x: x, x0: x, w: 40, h: Math.max(38, h || 38), kind: "bug", tp: tp, txt: trapLine(tp), ph: rng() * 6, mv: mv }; }
      while (x < L - 380) {
        var near = MEETS.filter(function (mm) { return x > mm.x - 300 && x < mm.x + 220; })[0];
        if (near) { x = near.x + 240; continue; }
        if (wi < nw && x >= coinAt[wi] - 150) {
          var pw = 200 + rng() * 70, py0 = 112 - (o.zone >= 1 ? rng() * 8 : 0);
          plats.push({ x: x, w: pw, y: py0 });
          coins.push({ x: x + pw / 2, y: py0 - 40, w: o.words[wi], got: false });
          if (rng() < pPlatBug) obs.push(bug(x + pw / 2 - 18, 36));
          wi++; x += pw + gapMin + rng() * gapVar;
        } else if (rng() < pObs) {
          var tall = rng() < pTall;
          if (tall) obs.push({ x: x, w: 44, h: 58, kind: "box", ph: rng() * 6 }); else { var bg = bug(x, 32 + rng() * 10); bg.w = 38; obs.push(bg); }
          if (o.bitSeq) for (var bb = 0; bb < 3; bb++) bits.push({ x: x - 30 + bb * 40, y: GROUND - 112 - Math.sin(bb / 2 * Math.PI) * 34, v: rng() < 0.5 ? 0 : 1, got: false });
          if (rng() < pDouble) { x += 140 + rng() * 40; obs.push(bug(x)); }
          x += gapMin + rng() * gapVar;
        } else {
          var pw2 = 150 + rng() * 110, py2 = 114 - rng() * 10;
          plats.push({ x: x, w: pw2, y: py2 });
          if (o.bitSeq) for (var k = 0; k < 4; k++) bits.push({ x: x + 20 + k * (pw2 - 40) / 3, y: py2 - 26, v: k % 2, got: false });
          if (rng() < pPlatBug * 0.8) obs.push(bug(x + pw2 / 2 - 18));
          x += pw2 + gapMin + rng() * gapVar;
        }
      }
      while (wi < nw) { coins.push({ x: L - 260 + wi * 70, y: GROUND - 60, w: o.words[wi], got: false }); wi++; }
      // Genug Bits für das Geheimwort: Bodenspur in freien Lücken auffüllen
      var need = o.bitSeq ? Math.round(o.bitSeq.length * 1.9) + 12 : 0;
      var free = function (xx) { return !obs.some(function (b) { return xx > b.x - 70 && xx < b.x + b.w + 70; }) && !bits.some(function (b) { return Math.abs(b.x - xx) < 34; }) && !MEETS.some(function (mm) { return Math.abs(mm.x - xx) < 120; }); };
      for (var gx = 600; bits.length < need && gx < L - 300; gx += 48) { if (free(gx)) bits.push({ x: gx, y: GROUND - 34, v: 0, got: false }); }
      for (var gx2 = 624; bits.length < need && gx2 < L - 300; gx2 += 48) { if (free(gx2)) bits.push({ x: gx2, y: GROUND - 34, v: 0, got: false }); }
    })();

    function resize() {
      var r = c.getBoundingClientRect();
      if (!r.width || !r.height) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
      scale = Math.min(r.height / H, r.width / (r.width < 600 ? 430 : r.width < 1000 ? 500 : Math.max(640, Math.min(900, r.width / 1.65)))); W = r.width / scale; VH = r.height / scale; off = VH - H;
      draw();
    }
    var ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(c); else window.addEventListener("resize", resize);
    setTimeout(resize, 0);
    [head, goalImg, cloudImg].forEach(function (im) { im.onload = function () { if (!running) draw(); }; });
    function vis() { if (document.hidden && running && !done) pause(); }
    document.addEventListener("visibilitychange", vis);
    function key(e) {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        if (running && !paused) { e.preventDefault(); jump(); }
      }
    }
    document.addEventListener("keydown", key);

    function say(txt, s) { buddy.say = txt; buddy.sayT = s || 1.4; buddy.hop = 1; }
    function puff(x, y, n, col, sp, size, grav) {
      if (reduceMotion && n > 4) n = 4;
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, v = (sp || 60) * (0.4 + Math.random());
        parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (sp || 60) * 0.3, life: 0.5 + Math.random() * 0.5, max: 1, col: col, s: (size || 3) * (0.6 + Math.random() * 0.8), g: grav === undefined ? 200 : grav });
      }
    }
    function jump() {
      if (!running || paused || done) return;
      if (onGround) { vy = -860; onGround = false; jumps = 1; sfx.jump(); puff(px, py, 6, "rgba(255,255,255,.9)", 60, 3); squash = -0.18; }
      else if (jumps < 2) { vy = -720; jumps = 2; spin = 1; sfx.jump(); puff(px, py - 30, 8, "rgba(255,230,109,.95)", 90, 2.5); }
    }
    function start(quiet) { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); if (!quiet) say(T.ui.runCheer || "Go!", 1.4); }
    function pause() { paused = true; running = false; cancelAnimationFrame(raf); o.onPause(true); }
    function resume(quiet) { paused = false; start(quiet); }

    var PW = 38, PH = 84, dizzy = 0;
    function loop(now) {
      if (!running) return;
      var rdt = Math.min(0.033, (now - last) / 1000); last = now;
      // Zeitlupe für den „Spot it!“-Moment, wenn eine neue Falle auftaucht
      var ts = 1;
      if (spot) { spot.T += rdt; var e1 = Math.min(1, spot.T / 0.25), e2 = Math.min(1, Math.max(0, (spot.dur - spot.T) / 0.35)); ts = 1 - 0.85 * Math.min(e1, e2); if (spot.T >= spot.dur) spot = null; }
      var dt = rdt * ts; t += dt;
      step(dt); draw();
      raf = requestAnimationFrame(loop);
    }
    function step(dt) {
      var sp = done ? speed * 0.45 : speed * (slow > 0 ? 0.55 : 1);
      if (slow > 0) slow -= dt;
      if (inv > 0) inv -= dt;
      if (shake > 0) shake = Math.max(0, shake - dt * 3);
      if (spin > 0) spin = Math.max(0, spin - dt * 2.6);
      squash += (0 - squash) * Math.min(1, dt * 12);
      var prevBottom = py, wasGround = onGround;
      px += sp * dt;
      vy += 2300 * dt; py += vy * dt;
      onGround = false;
      if (py >= GROUND) { py = GROUND; vy = 0; onGround = true; jumps = 0; }
      var feetL = px - PW / 2 + 6, feetR = px + PW / 2 - 6;
      plats.forEach(function (p) {
        if (vy >= 0 && feetR > p.x && feetL < p.x + p.w && prevBottom <= p.y + 2 && py >= p.y) { py = p.y; vy = 0; onGround = true; jumps = 0; }
      });
      if (onGround && !wasGround) { squash = 0.22; spin = 0; puff(px, py, 7, "rgba(255,255,255,.85)", 70, 3); }
      airT = onGround ? 0 : airT + dt;
      if (onGround && !done) { dustT -= dt; if (dustT <= 0) { dustT = 0.14; parts.push({ x: px - 10, y: py - 2, vx: -40 - Math.random() * 30, vy: -20 - Math.random() * 20, life: 0.45, max: 0.45, col: "rgba(255,255,255,.55)", s: 2.5 + Math.random() * 2, g: 0 }); } }
      obs.forEach(function (b) { if (b.mv) b.x = b.x0 + Math.sin(t * b.mv + b.ph) * 30; });
      if (inv <= 0 && !done) {
        obs.forEach(function (b) {
          var bx = b.x + 5, bw = b.w - 10, top = GROUND - b.h + 6;
          if (px + PW / 2 - 6 > bx && px - PW / 2 + 6 < bx + bw && py > top && py - PH < GROUND) {
            inv = 1.3; slow = 0.6; vy = -420; onGround = false; bonkN++; shake = reduceMotion ? 0 : 1;
            puff(b.x + b.w / 2, GROUND - b.h / 2, 12, "rgba(255,107,107,.95)", 120, 3);
            // Sanfte Folge (Normal/Hard, ab 9): die letzte Wortmünze fällt und springt nach vorn, man kann sie wieder fangen
            if (o.dropOnBonk && got.length && px < L - 520) {
              var lost = got.pop();
              coins.push({ x: px + 330, y: GROUND - 60, w: lost, got: false });
              if (o.onWordLost) o.onWordLost(lost, got.length);
            }
            // Das Kind fällt auf die Falle herein: kurz schwindlig, die Wolke sagt, worauf man achten muss
            var tr = (T.ui.traps || {})[b.tp] || {};
            say(tr.say || T.ui.runOops || "Oops!", 2.2); b.hit = true; dizzy = 1.4;
            if (b.tp && fell.indexOf(b.tp) < 0) fell.push(b.tp);
            o.onBonk();
          }
        });
      }
      coins.forEach(function (k) {
        if (!k.got && Math.abs(k.x - px) < 38 && Math.abs(k.y - (py - PH / 2)) < 62) {
          k.got = true; got.push(k.w); o.onWord(k.w, got.length); banner = { text: k.w.w, t: 0 };
          puff(k.x, k.y, 18, "rgba(255,230,109,1)", 150, 3, 120); puff(k.x, k.y, 8, "rgba(255,255,255,1)", 90, 2, 60);
          say(k.w.w + "!", 1.6);
        }
      });
      bits.forEach(function (b) {
        if (!b.got && Math.abs(b.x - px) < 26 && Math.abs(b.y - (py - PH / 2)) < 44) {
          b.got = true; bitN++; sfx.bit(); o.onBit(bitN); puff(b.x, b.y, 5, "rgba(78,205,196,1)", 70, 2, 0);
          var seq = o.bitSeq || "";
          if (seq && bitN % 8 === 0 && bitN <= seq.length) { var li = bitN / 8 - 1; banner = { text: seq.slice(li * 8, li * 8 + 8) + " = " + (o.secret || "")[li], t: 0, icon: "01" }; say((o.secret || "")[li] + "!", 1.2); }
        }
      });
      // Begleiter: die Wolke fliegt mit
      var camT = Math.max(0, 22 - (py - 118)); camY += (camT - camY) * Math.min(1, dt * 6);
      var tx = px - 18, ty = Math.min(GROUND - 182, py - 182) + Math.sin(t * 2.2) * 5;
      // nie über den oberen Bildrand: auf breiten, flachen Bildschirmen und auf Plattformen fliegt sie dann neben dem Kind
      var bTop = buddyMinY();
      if (ty < bTop) { ty = bTop; if (ty + buddyH() / 2 > py - 118 * K) tx = px - 92; }
      buddy.x += (tx - buddy.x) * Math.min(1, dt * 4); buddy.y += (ty - buddy.y) * Math.min(1, dt * 3);
      if (buddy.sayT > 0) buddy.sayT -= dt;
      buddy.hop = Math.max(0, buddy.hop - dt * 3);
      parts.forEach(function (p) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; });
      if (banner) { banner.t += dt; if (banner.t > 2.2) banner = null; }
      if (dizzy > 0) dizzy -= dt;
      // Falle übersprungen = erkannt
      obs.forEach(function (b) { if (b.kind !== "bug" || b.done) return; if (px - PW / 2 > b.x + b.w) { b.done = true; trapsSeen++; items.push({ tp: b.tp, txt: b.txt, hit: !!b.hit }); if (!b.hit) { trapsSpotted++; pops.push({ x: b.x + b.w / 2, y: GROUND - b.h - 26, t: 0, text: T.ui.spotted || "Spotted!" }); } } });
      // Neue Falle: einmal pro Fallen-Art kurz anhalten (Zeitlupe) und ihren Satz groß zeigen
      if (!spot && !done) obs.forEach(function (b) {
        if (spot || b.kind !== "bug" || b.done || b.introd || !b.tp || metTypes[b.tp] || metRun[b.tp]) return;
        var ahead = b.x - px; if (ahead < 140 || ahead > Math.min(330, W * 0.72 - 60)) return;
        b.introd = true; metRun[b.tp] = true;
        var tr = (T.ui.traps || {})[b.tp] || {};
        spot = { tp: b.tp, txt: b.txt, name: tr.name || "", T: 0, dur: 2.3, b: b };
        if (o.onTrapMet) o.onTrapMet(b.tp, b.txt);
      });
      pops.forEach(function (q) { q.t += dt; }); pops = pops.filter(function (q) { return q.t < 1.1; });
      parts = parts.filter(function (p) { return p.life > 0; });
      o.onProgress(Math.min(1, px / L));
      for (var mi = 0; mi < MEETS.length; mi++) {
        var mm = MEETS[mi];
        if (!mm.met && px >= mm.x - 46) { mm.met = true; var hello = String(mm.m.hi || "").split("!")[0]; say((hello && hello.length < 14 ? hello : mm.m.name) + "!", 1.8); banner = { text: mm.m.name, t: 0, icon: "🎓" }; puff(mm.x, GROUND - 90, 10, "rgba(255,230,109,1)", 120, 3, 0); o.onMeet(mm.m); }
      }
      if (!done && px >= L) {
        done = true; finishT = t; say(T.ui.runYay || "Yay!", 2);
        if (!reduceMotion) for (var i = 0; i < 40; i++) parts.push({ x: L - 20 + Math.random() * 60, y: GROUND - 160, vx: (Math.random() - 0.5) * 260, vy: -120 - Math.random() * 200, life: 1.6, max: 1.6, col: ["#FFE66D", "#4ECDC4", "#FF6B6B", "#FFFFFF"][i % 4], s: 3 + Math.random() * 2, g: 260, sq: true });
      }
      if (done && t - finishT > 1.4) { running = false; cancelAnimationFrame(raf); o.onFinish(got); }
    }

    function camX() { return px - W * 0.28; }
    function rr(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    function glow(x, y, r, rgb, a) {
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(" + rgb + "," + a + ")"); g.addColorStop(1, "rgba(" + rgb + ",0)");
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function wrap(v, p) { return ((v % p) + p) % p; }

    function drawSky() {
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      var g = ctx.createLinearGradient(0, 0, 0, VH);
      var st = SC.sky; st.forEach(function (col, i) { g.addColorStop(i / (st.length - 1), col); });
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, VH);
      if (SC.stars) {
        deco.stars.forEach(function (s) {
          ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + s.p);
          ctx.fillStyle = "#EFFFFC"; ctx.fillRect(s.x * W, s.y * (off + 150), s.s, s.s);
        });
        ctx.globalAlpha = 1;
      }
    }
    function worldT() { var sx = shake ? (Math.random() - 0.5) * 8 * shake : 0, sy = shake ? (Math.random() - 0.5) * 6 * shake : 0; ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * scale * sx, dpr * scale * (off + sy + camY)); }

    function drawBack(cx) {
      // Sonne oder Mond
      if (SC.sun) {
        var sx = W * SC.sun.x, sy = SC.sun.y;
        glow(sx, sy, 220, SC.sun.glow, 0.55); glow(sx, sy, SC.sun.r * 1.6, "255,255,240", 0.8);
        ctx.fillStyle = "#FFFBE6"; ctx.beginPath(); ctx.arc(sx, sy, SC.sun.r * 0.55, 0, 7); ctx.fill();
        // Lichtstrahlen
        if (SC.rays && !reduceMotion) {
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          for (var i = 0; i < 6; i++) {
            var a = 1.8 + i * 0.22 + Math.sin(t * 0.3 + i) * 0.03, len = 560;
            ctx.fillStyle = "rgba(" + SC.sun.glow + "," + (SC.rays * (0.6 + 0.4 * Math.sin(t * 0.7 + i * 1.7))) + ")";
            ctx.beginPath(); ctx.moveTo(sx, sy);
            ctx.lineTo(sx + Math.cos(a - 0.045) * len, sy + Math.sin(a - 0.045) * len);
            ctx.lineTo(sx + Math.cos(a + 0.045) * len, sy + Math.sin(a + 0.045) * len);
            ctx.closePath(); ctx.fill();
          }
          ctx.restore();
        }
      }
      if (SC.moon) {
        var mx = W * SC.moon.x, my = SC.moon.y;
        glow(mx, my, 120, "200,255,248", 0.25);
        ctx.fillStyle = "#EFFFFB"; ctx.beginPath(); ctx.arc(mx, my, SC.moon.r, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(78,205,196,.25)"; ctx.beginPath(); ctx.arc(mx - 7, my - 4, 5, 0, 7); ctx.arc(mx + 6, my + 7, 3.5, 0, 7); ctx.fill();
      }
      // Ferne Ebene
      var fo = cx * 0.12;
      ctx.fillStyle = SC.far;
      if (SC.name === "park") {
        ctx.beginPath(); ctx.moveTo(0, GROUND);
        for (var x = 0; x <= W + 12; x += 12) { var wx = x + fo; ctx.lineTo(x, GROUND - 46 - 34 * Math.sin(wx / 210) - 18 * Math.sin(wx / 77)); }
        ctx.lineTo(W, GROUND); ctx.closePath(); ctx.fill();
        // ferne Datentürme im Dunst
        deco.far.forEach(function (b, i) { if (i % 3) return; var x0 = wrap(b.x - fo * 1.2, 1600) - 100; if (x0 > W) return; ctx.fillStyle = "rgba(78,205,196,.28)"; rr(x0, GROUND - 60 - b.h, 18, b.h + 20, 6); ctx.fill(); glow(x0 + 9, GROUND - 60 - b.h, 14, "255,255,255", 0.6); });
      } else {
        deco.far.forEach(function (b) {
          var x0 = wrap(b.x - fo, 1600) - 100; if (x0 > W || x0 + b.w < 0) return;
          ctx.fillStyle = SC.far; ctx.fillRect(x0, GROUND - 40 - b.h, b.w, b.h + 40);
          if (b.k > 0.6) ctx.fillRect(x0 + b.w * 0.4, GROUND - 40 - b.h - 18, 3, 18);
        });
      }
      // Dunst am Horizont
      var hz = ctx.createLinearGradient(0, GROUND - 120, 0, GROUND);
      hz.addColorStop(0, "rgba(" + SC.haze + ",0)"); hz.addColorStop(1, "rgba(" + SC.haze + "," + (SC.name === "night" ? 0.18 : 0.45) + ")");
      ctx.fillStyle = hz; ctx.fillRect(0, GROUND - 120, W, 120);
      // Mittlere Ebene
      var mo = cx * 0.38;
      deco.mid.forEach(function (b) {
        var x0 = wrap(b.x - mo, 1400) - 120; if (x0 > W + 20 || x0 + b.w < -20) return;
        if (SC.name === "park") tree(x0 + b.w / 2, GROUND, b.h, b.k);
        else building(x0, b, mo);
      });
      // Nahe Ebene
      var no = cx * 0.7;
      deco.near.forEach(function (n) {
        var x0 = wrap(n.x - no, 1200) - 80; if (x0 > W + 60 || x0 < -60) return;
        if (SC.name === "park") bush(x0, GROUND, n.k);
        else lamp(x0, GROUND, n.k);
      });
    }
    function tree(x, base, h, k) {
      ctx.fillStyle = SC.midDark; rr(x - 4, base - h * 0.55, 8, h * 0.55, 3); ctx.fill();
      var r = h * 0.36, cy = base - h * 0.62;
      var g = ctx.createRadialGradient(x - r * 0.4, cy - r * 0.5, r * 0.1, x, cy, r * 1.1);
      g.addColorStop(0, "#9BE7DD"); g.addColorStop(0.55, SC.mid); g.addColorStop(1, SC.midDark);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, cy, r, 0, 7); ctx.arc(x - r * 0.7, cy + r * 0.3, r * 0.65, 0, 7); ctx.arc(x + r * 0.7, cy + r * 0.35, r * 0.6, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(255,246,200,.75)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, cy, r - 1, -2.6, -1.2); ctx.stroke();
      if (k > 0.7) { ctx.fillStyle = "#FFE66D"; ctx.beginPath(); ctx.arc(x + r * 0.3, cy - r * 0.1, 3, 0, 7); ctx.arc(x - r * 0.4, cy + r * 0.2, 2.5, 0, 7); ctx.fill(); }
    }
    function building(x0, b, mo) {
      var top = GROUND - b.h;
      var g = ctx.createLinearGradient(x0, 0, x0 + b.w, 0);
      g.addColorStop(0, SC.mid); g.addColorStop(1, SC.midDark);
      ctx.fillStyle = g; ctx.fillRect(x0, top, b.w, b.h);
      if (SC.name === "city") { ctx.fillStyle = "rgba(255,230,160,.55)"; ctx.fillRect(x0 + b.w - 3, top, 3, b.h); }
      // Fenster
      var cols = Math.max(2, Math.floor(b.w / 16)), rows = Math.floor(b.h / 18);
      for (var i = 0; i < cols; i++) for (var j = 0; j < rows - 1; j++) {
        var on = ((i * 7 + j * 13 + Math.floor(b.k * 50)) % 5) < 2;
        if (!on) continue;
        ctx.fillStyle = SC.name === "night" ? "rgba(78,205,196," + (0.5 + 0.3 * Math.sin(t + i + j)) + ")" : "rgba(255,230,109,.8)";
        ctx.fillRect(x0 + 6 + i * (b.w - 12) / cols, top + 10 + j * 18, 6, 8);
      }
      if (SC.neon) {
        var nc = SC.neon[Math.floor(b.k * 3)];
        ctx.strokeStyle = nc; ctx.lineWidth = 2; ctx.shadowColor = nc; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(x0, top); ctx.lineTo(x0 + b.w, top); ctx.stroke(); ctx.shadowBlur = 0;
      }
      if (b.sign) {
        // Bildschirm mit der Wolke
        var sw = Math.min(b.w - 12, 64), sh = sw * 0.5, sx = x0 + (b.w - sw) / 2, sy = top + 14;
        ctx.fillStyle = "#0B1A1F"; rr(sx - 3, sy - 3, sw + 6, sh + 6, 5); ctx.fill();
        glow(sx + sw / 2, sy + sh / 2, sw, "78,205,196", SC.name === "night" ? 0.35 : 0.2);
        if (cloudImg.complete && cloudImg.naturalWidth) ctx.drawImage(cloudImg, sx, sy, sw, sh);
      }
    }
    function bush(x, base, k) {
      var g = ctx.createLinearGradient(0, base - 30, 0, base);
      g.addColorStop(0, "#3FB6A9"); g.addColorStop(1, SC.near);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, base - 8, 18, Math.PI, 0); ctx.arc(x + 20, base - 6, 14, Math.PI, 0); ctx.arc(x - 18, base - 4, 11, Math.PI, 0); ctx.fill();
      if (k > 0.5) { ctx.fillStyle = "#FF6B6B"; ctx.beginPath(); ctx.arc(x - 4, base - 20, 3, 0, 7); ctx.arc(x + 16, base - 14, 2.6, 0, 7); ctx.fill(); }
    }
    function lamp(x, base, k) {
      ctx.fillStyle = SC.near; ctx.fillRect(x - 2, base - 92, 4, 92);
      ctx.fillRect(x - 2, base - 92, 18, 4);
      var col = SC.name === "night" ? "78,205,196" : "255,230,140";
      glow(x + 14, base - 86, 46, col, SC.name === "night" ? 0.5 : 0.35);
      ctx.fillStyle = "rgb(" + col + ")"; rr(x + 8, base - 90, 14, 6, 3); ctx.fill();
      ctx.fillStyle = "rgba(" + col + ",.12)"; ctx.beginPath(); ctx.moveTo(x + 9, base - 86); ctx.lineTo(x + 21, base - 86); ctx.lineTo(x + 46, base); ctx.lineTo(x - 16, base); ctx.closePath(); ctx.fill();
    }

    function drawGround(cx) {
      var g = ctx.createLinearGradient(0, GROUND, 0, H + 40);
      g.addColorStop(0, SC.groundTop); g.addColorStop(0.25, SC.ground); g.addColorStop(1, "#071114");
      ctx.fillStyle = g; ctx.fillRect(0, GROUND, W, H - GROUND + 60);
      // Kante mit Leuchten
      ctx.fillStyle = SC.edge; ctx.fillRect(0, GROUND, W, 4);
      var eg = ctx.createLinearGradient(0, GROUND - 14, 0, GROUND);
      eg.addColorStop(0, "rgba(255,255,255,0)"); eg.addColorStop(1, SC.name === "night" ? "rgba(78,205,196,.35)" : "rgba(255,255,255,.25)");
      ctx.fillStyle = eg; ctx.fillRect(0, GROUND - 14, W, 14);
      // Fliesen
      ctx.strokeStyle = "rgba(255,255,255,.07)"; ctx.lineWidth = 1;
      for (var x = -wrap(cx, 48); x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, GROUND + 4); ctx.lineTo(x - 18, GROUND + 26); ctx.stroke(); }
      ctx.strokeStyle = "rgba(255,230,109,.85)"; ctx.lineWidth = 3; ctx.setLineDash([18, 16]); ctx.lineDashOffset = wrap(cx, 34);
      ctx.beginPath(); ctx.moveTo(0, GROUND + 32); ctx.lineTo(W, GROUND + 32); ctx.stroke(); ctx.setLineDash([]);
    }

    function drawPlatform(p, cx) {
      var x = p.x - cx; if (x > W + 30 || x + p.w < -30) return;
      var bob = Math.sin(t * 2 + p.x) * 1.5, y = p.y + bob;
      // Lichtkegel nach unten
      var lg = ctx.createLinearGradient(0, y + 16, 0, GROUND);
      lg.addColorStop(0, "rgba(78,205,196,.28)"); lg.addColorStop(1, "rgba(78,205,196,0)");
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x + 14, y + 16); ctx.lineTo(x + p.w - 14, y + 16); ctx.lineTo(x + p.w + 6, GROUND); ctx.lineTo(x - 6, GROUND); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.beginPath(); ctx.ellipse(x + p.w / 2, GROUND + 3, p.w * 0.45, 4, 0, 0, 7); ctx.fill();
      // Platte
      var g = ctx.createLinearGradient(0, y, 0, y + 18);
      g.addColorStop(0, "#F7FFF7"); g.addColorStop(0.35, "#BFF0EA"); g.addColorStop(1, "#2A9D94");
      ctx.fillStyle = g; rr(x, y, p.w, 18, 9); ctx.fill();
      ctx.strokeStyle = "rgba(21,23,26,.85)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.9)"; rr(x + 8, y + 3, p.w - 16, 3, 1.5); ctx.fill();
      // Düsen
      for (var i = 0; i < 2; i++) { var dx = x + (i ? p.w - 26 : 26); glow(dx, y + 20, 14, "255,230,109", 0.7); ctx.fillStyle = "#FFE66D"; ctx.beginPath(); ctx.arc(dx, y + 19, 2.5, 0, 7); ctx.fill(); }
    }
    function drawBit(b, cx) {
      if (b.got) return; var x = b.x - cx; if (x < -20 || x > W + 20) return;
      var y = b.y + Math.sin(t * 4 + b.x) * 3;
      glow(x, y, 20, "78,205,196", 0.45);
      var g = ctx.createRadialGradient(x - 3, y - 4, 1, x, y, 11);
      g.addColorStop(0, "#FFFFFF"); g.addColorStop(1, "#8FE3DA");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fill();
      ctx.strokeStyle = "#1F6F69"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#14403D"; ctx.font = "800 13px Inter, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; var seqN = o.bitSeq || ""; ctx.fillText(bitN < seqN.length ? seqN[bitN] : String(b.v), x, y + 1);
    }
    function drawCoin(k, cx) {
      if (k.got) return; var x = k.x - cx; if (x < -40 || x > W + 40) return;
      var y = k.y + Math.sin(t * 3 + k.x) * 4, ph = t * 3 + k.x, sq = Math.cos(ph), w = Math.abs(sq);
      glow(x, y, 46, "255,230,109", 0.55 + 0.15 * Math.sin(t * 5));
      ctx.save(); ctx.translate(x, y);
      // Rand (Dicke)
      ctx.fillStyle = "#C99A12"; ctx.beginPath(); ctx.ellipse(sq >= 0 ? 3 * (1 - w) : -3 * (1 - w), 0, 19 * Math.max(0.12, w) + 2, 20, 0, 0, 7); ctx.fill();
      var g = ctx.createLinearGradient(-18, -18, 18, 18);
      g.addColorStop(0, "#FFF6C2"); g.addColorStop(0.45, "#FFE66D"); g.addColorStop(1, "#E3B617");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 19 * Math.max(0.12, w), 20, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "#8A6A00"; ctx.lineWidth = 1.5; ctx.stroke();
      if (w > 0.35) {
        ctx.scale(w, 1); ctx.fillStyle = "#8A6A00"; ctx.font = "800 14px Inter, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("Aa", 0, 1);
      }
      ctx.restore();
      // Glanz
      var gl = (t * 1.3 + k.x * 0.01) % 2.4;
      if (gl < 0.5) { ctx.save(); ctx.globalAlpha = 1 - gl * 2; ctx.fillStyle = "#fff"; star4(x + 10, y - 12, 7 * (0.5 + gl)); ctx.restore(); }
    }
    function star4(x, y, r) { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.25, y - r * 0.25); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.25, y + r * 0.25); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.25, y + r * 0.25); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.25, y - r * 0.25); ctx.closePath(); ctx.fill(); }
    function drawObstacle(b, cx) {
      var x = b.x - cx; if (x < -70 || x > W + 70) return;
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(x + b.w / 2, GROUND + 3, b.w * 0.55, 4, 0, 0, 7); ctx.fill();
      if (b.kind === "box") {
        var top = GROUND - b.h, d = 9;
        glow(x + b.w / 2, top + b.h / 2, b.h, "255,230,109", 0.18);
        ctx.fillStyle = "#FFF3B0"; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + d, top - d); ctx.lineTo(x + b.w + d, top - d); ctx.lineTo(x + b.w, top); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#C99A12"; ctx.beginPath(); ctx.moveTo(x + b.w, top); ctx.lineTo(x + b.w + d, top - d); ctx.lineTo(x + b.w + d, GROUND - d); ctx.lineTo(x + b.w, GROUND); ctx.closePath(); ctx.fill();
        var g = ctx.createLinearGradient(x, top, x, GROUND); g.addColorStop(0, "#FFE66D"); g.addColorStop(1, "#E9BE1E");
        ctx.fillStyle = g; ctx.fillRect(x, top, b.w, b.h);
        ctx.strokeStyle = "rgba(21,23,26,.8)"; ctx.lineWidth = 2; ctx.strokeRect(x, top, b.w, b.h);
        ctx.fillStyle = "rgba(90,66,0,.75)"; ctx.font = "800 12px Inter, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        for (var r = 0; r < Math.floor(b.h / 17); r++) ctx.fillText(["01", "10", "11"][r % 3], x + b.w / 2, top + 11 + r * 17);
        return;
      }
      // Fallen aus dem Guide (was einem Kind ohne KI-Wissen passieren kann)
      var bob = b.mv ? Math.abs(Math.sin(t * 9 + b.ph)) * 3 : Math.abs(Math.sin(t * 3 + b.ph)) * 2, y = GROUND - b.h - bob, cxm = x + b.w / 2, cym = y + b.h / 2;
      ctx.lineJoin = "round"; ctx.lineCap = "round";
      // Bild etwas größer als die Trefferfläche (gut lesbar, und knapp daneben zählt nicht)
      ctx.save(); ctx.translate(cxm, GROUND); ctx.scale(1.38, 1.38); ctx.translate(-cxm, -GROUND);
      var INK = "#15171A";
      function label(txt, yy, size, col) { ctx.fillStyle = col || INK; ctx.font = "900 " + size + "px Inter, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(txt, cxm, yy); }
      function fitLabel(txt, yy, maxW, size, col) { var fs = size; ctx.font = "900 " + fs + "px Inter, system-ui, sans-serif"; while (fs > 7 && ctx.measureText(txt).width > maxW) { fs -= 0.5; ctx.font = "900 " + fs + "px Inter, system-ui, sans-serif"; } label(txt, yy, fs, col); }
      glow(cxm, cym, b.h * 0.9, "255,107,107", 0.22);
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      var tp = b.tp || "believe";
      if (tp === "believe" || tp === "fakefact") {
        if (tp === "believe") {
          // Kleiner Chatbot auf dem Boden; was er sich ausdenkt, steht groß in der Blase darüber
          var rw = 26, rh = b.h - 12, rx = cxm - rw / 2, ry = y + 12;
          ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cxm, ry); ctx.lineTo(cxm, ry - 8); ctx.stroke();
          ctx.fillStyle = "#FF6B6B"; ctx.beginPath(); ctx.arc(cxm, ry - 9, 3, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#D9E4E3"; rr(rx, ry, rw, rh, 6); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#2B3A40"; rr(rx + 4, ry + 4, rw - 8, rh * 0.45, 4); ctx.fill();
          ctx.fillStyle = "#4ECDC4"; ctx.fillRect(cxm - 6, ry + 7, 4, 4); ctx.fillRect(cxm + 2, ry + 7, 4, 4);
          ctx.fillStyle = INK; ctx.fillRect(cxm - 5, ry + rh * 0.62, 10, 2.5);
        } else {
          // Zeitungsmeldung, die nicht stimmt
          var nw = b.w + 16, nh = b.h, nx = cxm - nw / 2, rot = Math.sin(b.ph) * 0.08;
          ctx.save(); ctx.translate(cxm, cym); ctx.rotate(rot); ctx.translate(-cxm, -cym);
          ctx.fillStyle = "#F7F3E8"; ctx.fillRect(nx, y, nw, nh); ctx.strokeRect(nx, y, nw, nh);
          ctx.fillStyle = "#FF6B6B"; ctx.fillRect(nx, y, nw, 10); ctx.strokeRect(nx, y, nw, 10);
          label("NEWS", y + 5.5, 7.5, "#FFFFFF");
          ctx.fillStyle = "rgba(21,23,26,.6)"; ctx.fillRect(nx + 5, y + 15, nw - 10, 4); ctx.fillRect(nx + 5, y + 22, nw - 14, 4);
          ctx.fillStyle = "rgba(21,23,26,.35)"; ctx.fillRect(nx + 5, y + 29, nw - 10, 2); ctx.fillRect(nx + 5, y + 33, nw - 16, 2);
          ctx.restore();
        }
      } else if (tp === "friend") {
        // Herz-Blase „Best friend!“
        var hs = b.h * 0.62;
        ctx.fillStyle = "#FF8FA3";
        ctx.beginPath(); ctx.moveTo(cxm, y + b.h - 2);
        ctx.bezierCurveTo(cxm - hs * 1.25, y + b.h * 0.55, cxm - hs * 0.9, y - 2, cxm, y + b.h * 0.28);
        ctx.bezierCurveTo(cxm + hs * 0.9, y - 2, cxm + hs * 1.25, y + b.h * 0.55, cxm, y + b.h - 2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        label("🤖", y + b.h * 0.42, 13);
      } else if (tp === "deepfake") {
        // Video mit falscher Person
        var vw = b.w + 12, vh = b.h - 6, vx = cxm - vw / 2;
        ctx.fillStyle = "#2B3A40"; rr(vx, y, vw, vh, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FFD3B6"; ctx.beginPath(); ctx.arc(cxm, y + vh * 0.42, 7, 0, 7); ctx.fill();
        ctx.fillStyle = "#4ECDC4"; ctx.beginPath(); ctx.ellipse(cxm, y + vh - 2, 11, 7, 0, Math.PI, 0); ctx.fill();
        if (Math.sin(t * 9 + b.ph) > 0.4) { ctx.fillStyle = "rgba(255,107,107,.75)"; ctx.fillRect(vx + 3, y + vh * 0.3, vw - 6, 3); }
        ctx.fillStyle = "#FF6B6B"; ctx.beginPath(); ctx.arc(vx + 7, y + 7, 3, 0, 7); ctx.fill(); label("FAKE?", y + vh + 7, 8);
        ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(cxm - 6, y + vh); ctx.lineTo(cxm + 6, y + vh); ctx.lineTo(cxm, GROUND - 1); ctx.closePath();
      } else if (tp === "voice") {
        // Klingelndes Handy „Tell me a secret!“
        var pw2 = 22, ph2 = b.h - 2, px2 = cxm - pw2 / 2, wig = Math.sin(t * 30) * (Math.sin(t * 2 + b.ph) > 0 ? 1.5 : 0);
        ctx.save(); ctx.translate(wig, 0);
        ctx.fillStyle = "#3B3F5C"; rr(px2, y, pw2, ph2, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#4ECDC4"; ctx.fillRect(px2 + 3, y + 4, pw2 - 6, ph2 - 12);
        label("📞", y + ph2 * 0.45, 10);
        ctx.restore();
        ctx.strokeStyle = "#FF6B6B"; ctx.lineWidth = 2;
        [1, 2].forEach(function (k) { ctx.beginPath(); ctx.arc(cxm, y + ph2 * 0.4, 12 + k * 5, -0.6, 0.6); ctx.stroke(); ctx.beginPath(); ctx.arc(cxm, y + ph2 * 0.4, 12 + k * 5, Math.PI - 0.6, Math.PI + 0.6); ctx.stroke(); });
      } else if (tp === "prize") {
        // Gewinnschild „WIN!“ auf einem Pfosten
        ctx.fillStyle = "#8A6200"; ctx.fillRect(cxm - 2, y + 20, 4, GROUND - y - 20);
        ctx.save(); ctx.translate(cxm, y + 11); ctx.rotate(Math.sin(t * 4 + b.ph) * 0.08);
        ctx.fillStyle = "#FFE66D"; rr(-b.w / 2 - 6, -11, b.w + 12, 22, 5); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = INK; ctx.font = "900 10px Inter, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🎁 WIN!", 0, 0.5);
        ctx.restore();
      } else {
        // Großer COPY-Knopf über Hausaufgaben
        ctx.fillStyle = "#FFFFFF"; ctx.fillRect(cxm - 14, y + 10, 28, b.h - 10); ctx.strokeRect(cxm - 14, y + 10, 28, b.h - 10);
        ctx.fillStyle = "rgba(21,23,26,.35)"; for (var ln = 0; ln < 3; ln++) ctx.fillRect(cxm - 10, y + 24 + ln * 5, 20, 2);
        var pr = Math.sin(t * 5 + b.ph) > 0.7 ? 2 : 0;
        ctx.fillStyle = "#FF6B6B"; rr(cxm - b.w / 2 - 2, y - 2 + pr, b.w + 4, 15, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
        label("COPY", y + 5.5 + pr, 9, "#FFFFFF");
      }
      ctx.restore();
      // Kurzes Schild über der Falle: ein Wort, das man im Laufen auf einen Blick liest (der ganze Satz kommt im „Spot it!“-Moment und auf der Ankunftskarte)
      var sg = ((T.ui.traps || {})[tp] || {}).sign;
      if (sg) {
        var topY = GROUND - (GROUND - y) * 1.38;
        ctx.font = "900 15px Inter, system-ui, sans-serif"; var sw = ctx.measureText(sg).width + 16, sh = 22, sx = cxm - sw / 2, sy = topY - 10 - sh;
        ctx.fillStyle = "#FFE66D"; ctx.strokeStyle = INK; ctx.lineWidth = 2; rr(sx, sy, sw, sh, 11); ctx.fill(); ctx.stroke();
        ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(sg, cxm, sy + sh / 2 + 0.5);
      }
      ctx.lineCap = "butt"; ctx.lineJoin = "miter";
    }
    // Schwindlig nach einer Falle: Sternchen kreisen über dem Kopf
    function drawDizzy(cx) {
      if (dizzy <= 0) return;
      var hx = px - cx, hy = py - PH * K - 8;
      ctx.globalAlpha = Math.min(1, dizzy * 2);
      for (var i = 0; i < 3; i++) { var a = t * 7 + i * 2.1, sx2 = hx + Math.cos(a) * 16, sy2 = hy + Math.sin(a) * 5;
        ctx.fillStyle = "#FFE66D"; ctx.strokeStyle = "#15171A"; ctx.lineWidth = 1.5; ctx.font = "900 13px Inter, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.strokeText("★", sx2, sy2); ctx.fillText("★", sx2, sy2); }
      ctx.globalAlpha = 1;
    }
    // „Spotted!“ über übersprungenen Fallen
    function drawPops(cx) {
      pops.forEach(function (q) {
        var a = q.t < 0.15 ? q.t / 0.15 : Math.max(0, 1 - (q.t - 0.6) / 0.5), yy = q.y - q.t * 26;
        ctx.globalAlpha = Math.min(1, a); ctx.font = "900 14px Inter, system-ui, sans-serif"; var tw = ctx.measureText("✓ " + q.text).width + 16;
        ctx.fillStyle = "#4ECDC4"; ctx.strokeStyle = "#15171A"; ctx.lineWidth = 2; rr(q.x - cx - tw / 2, yy - 11, tw, 22, 11); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#15171A"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("✓ " + q.text, q.x - cx, yy + 0.5);
        ctx.globalAlpha = 1;
      });
    }
    function drawGoal(cx) {
      var gx = L - cx; if (gx < -140 || gx > W + 140) return;
      // Lichtsäule
      var lg = ctx.createLinearGradient(gx - 40, 0, gx + 40, 0);
      lg.addColorStop(0, "rgba(255,230,109,0)"); lg.addColorStop(0.5, "rgba(255,230,109,.35)"); lg.addColorStop(1, "rgba(255,230,109,0)");
      ctx.fillStyle = lg; ctx.fillRect(gx - 40, -off, 80, GROUND + off);
      // Bogen
      ctx.strokeStyle = "#FFE66D"; ctx.lineWidth = 7; ctx.shadowColor = "#FFE66D"; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.moveTo(gx - 46, GROUND); ctx.lineTo(gx - 46, GROUND - 120); ctx.arc(gx, GROUND - 120, 46, Math.PI, 0); ctx.lineTo(gx + 46, GROUND); ctx.stroke();
      ctx.shadowBlur = 0; ctx.strokeStyle = "#15171A"; ctx.lineWidth = 2; ctx.stroke();
      if (o.goal.cloud && goalImg.complete && goalImg.naturalWidth) { var gw = 120, gh = gw * goalImg.naturalHeight / goalImg.naturalWidth; glow(gx, GROUND - 124, 70, "255,255,255", 0.5); ctx.drawImage(goalImg, gx - gw / 2, GROUND - 124 - gh / 2, gw, gh); }
      else portrait(goalImg, gx, GROUND - 124, 30, "#FFE66D", false);
      ctx.fillStyle = "#15171A"; rr(gx - 30, GROUND - 82, 60, 18, 9); ctx.fill();
      ctx.fillStyle = "#FFE66D"; ctx.font = "800 11px Inter, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(o.goalLabel || "GOAL", gx, GROUND - 73);
    }
    function portrait(img, x, y, r, ring, contain) {
      glow(x, y, r * 1.8, "255,230,109", 0.25);
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.closePath();
      ctx.fillStyle = contain ? "#292F36" : ring; ctx.fill();
      if (img.complete && img.naturalWidth) {
        ctx.clip();
        if (contain) { var cw2 = img.naturalWidth * 0.5; ctx.drawImage(img, (img.naturalWidth - cw2) / 2, img.naturalHeight * 0.5 - cw2 / 2, cw2, cw2, x - r * 1.05, y - r * 1.05, r * 2.1, r * 2.1); }
        else { var s = Math.min(img.naturalWidth, img.naturalHeight) * 0.62; ctx.drawImage(img, (img.naturalWidth - s) / 2, img.naturalHeight * 0.08, s, s, x - r, y - r, r * 2, r * 2); }
      }
      ctx.restore();
      ctx.strokeStyle = "#15171A"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
      ctx.strokeStyle = ring; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r + 2.2, 0, 7); ctx.stroke();
    }

    function drawSprite(cx) {
      var x0 = px - cx, flash = inv > 0 && Math.floor(t * 14) % 2 === 0;
      var surf = GROUND;
      plats.forEach(function (p) { if (px > p.x && px < p.x + p.w && py <= p.y + 1) surf = Math.min(surf, p.y); });
      var sh = Math.max(0.3, 1 - (surf - py) / 160);
      ctx.fillStyle = "rgba(0,0,0," + (0.3 * sh) + ")"; ctx.beginPath(); ctx.ellipse(x0, surf + 2, 22 * sh, 5 * sh, 0, 0, 7); ctx.fill();
      if (flash) return;
      var cyc = (o.ex.sprite.run && o.ex.sprite.run.length) ? o.ex.sprite.run : ["run1", "run2"];
      var key = !onGround ? "jump" : done ? (t - finishT > 0.25 ? "jump" : "stand") : cyc[Math.floor(t * 6.5) % cyc.length];
      if (!running && !done && px === 0) key = "stand";
      var f = spr[key]; if (!f || !f.img.complete || !f.img.naturalWidth) f = spr.stand;
      if (!f || !f.img.complete || !f.img.naturalWidth) return;
      var SH = 120, hh = SH * f.h / 480, ww = hh * f.img.naturalWidth / f.img.naturalHeight;
      var bob = onGround && running && !done ? -Math.abs(Math.sin(t * 7 * Math.PI)) * 2.5 : 0;
      ctx.save();
      ctx.translate(x0, py + bob);
      ctx.scale(1 + squash * 0.4, 1 - squash * 0.7);
      if (spin > 0) ctx.rotate(-Math.sin((1 - spin) * Math.PI) * 0.35);
      // weiches Randlicht von hinten
      ctx.shadowColor = SC.name === "night" ? "rgba(78,205,196,.55)" : "rgba(255,240,190,.55)"; ctx.shadowBlur = 10;
      ctx.drawImage(f.img, -ww * f.ax, -hh, ww, hh);
      ctx.restore();
      if (spin > 0 && !reduceMotion) { ctx.strokeStyle = "rgba(255,255,255," + spin * 0.8 + ")"; ctx.lineWidth = 2; for (var i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x0 - 30 - i * 6, py - 40 - i * 14); ctx.lineTo(x0 - 56 - i * 10, py - 40 - i * 14); ctx.stroke(); } }
    }
    function drawKid(cx) {
      if (spr) return drawSprite(cx);
      var x0 = px - cx, flash = inv > 0 && Math.floor(t * 14) % 2 === 0;
      // Schatten
      var hgt = Math.max(0, GROUND - py), surf = GROUND;
      plats.forEach(function (p) { if (px > p.x && px < p.x + p.w && py <= p.y + 1) surf = Math.min(surf, p.y); });
      var sh = Math.max(0.3, 1 - (surf - py) / 160);
      ctx.fillStyle = "rgba(0,0,0," + (0.28 * sh) + ")"; ctx.beginPath(); ctx.ellipse(x0, surf + 2, 19 * sh, 4.5 * sh, 0, 0, 7); ctx.fill();
      if (flash) return;
      var ph = t * 15, run = onGround && !done ? Math.sin(ph) : 0, lift = onGround ? Math.abs(Math.cos(ph)) * 2.5 : 0;
      var sx = 1 + squash * 0.6, sy = 1 - squash;
      ctx.save();
      ctx.translate(x0, py);
      ctx.scale(sx * K, sy * K);
      if (spin > 0) { ctx.translate(0, -34); ctx.rotate(-(1 - spin) * Math.PI * 2); ctx.translate(0, 34); }
      ctx.translate(0, -lift);
      var air = !onGround;
      function limb(x1, y1, x2, y2, x3, y3, col, w) {
        ctx.strokeStyle = "#15171A"; ctx.lineWidth = w + 3; ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
      }
      function shoe(x, y, a) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = fit.shoe; ctx.strokeStyle = "#15171A"; ctx.lineWidth = 2; rr(-4, -4, 12, 7, 3.5); ctx.fill(); ctx.stroke(); ctx.restore(); }
      // Beine
      var hipY = -22;
      var lA = air ? 0.9 : run * 0.9, lB = air ? -0.4 : -run * 0.9;
      [[lB, 0.82], [lA, 1]].forEach(function (L2, i) {
        var a = L2[0], kneeX = Math.sin(a) * 9, kneeY = hipY + 10 - (air && i ? 4 : 0), footX = kneeX + Math.sin(a - 0.6 * (a > 0 ? 1 : -0.2)) * 9, footY = Math.min(-2, hipY + 21 - Math.max(0, a) * 4 - (air ? 5 : 0));
        var col = i ? fit.legs : shade(fit.legs, -18);
        limb(i ? 3 : -3, hipY, (i ? 3 : -3) + kneeX, kneeY, (i ? 3 : -3) + footX, footY, col, 6);
        shoe((i ? 3 : -3) + footX, footY + 1, a * 0.3);
      });
      // hinterer Arm
      var arm = air ? -1.2 : -run * 1.0;
      limb(-6, -40, -6 - Math.sin(arm) * 9, -32, -6 - Math.sin(arm) * 14, -24 + Math.cos(arm) * 2, shade(fit.skin, -15), 5);
      // Körper
      var tg = ctx.createLinearGradient(-12, -46, 12, -18);
      tg.addColorStop(0, shade(fit.top, 22)); tg.addColorStop(1, shade(fit.top, -14));
      ctx.fillStyle = tg; ctx.strokeStyle = "#15171A"; ctx.lineWidth = 2.5;
      if (fit.dress) {
        ctx.beginPath(); ctx.moveTo(-9, -46); ctx.lineTo(9, -46); ctx.lineTo(10, -32); ctx.lineTo(16, -16); ctx.quadraticCurveTo(0, -12, -16, -16); ctx.lineTo(-10, -32); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = fit.top2; ctx.beginPath(); ctx.moveTo(-10, -30); ctx.lineTo(10, -30); ctx.lineTo(16, -16); ctx.quadraticCurveTo(0, -12, -16, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        rr(-11, -47, 22, 28, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = fit.top2; ctx.beginPath(); ctx.moveTo(-4, -47); ctx.lineTo(4, -47); ctx.lineTo(0, -40); ctx.closePath(); ctx.fill();
        if (fit.tie) { ctx.fillStyle = fit.tie; ctx.beginPath(); ctx.moveTo(-3, -44); ctx.lineTo(3, -44); ctx.lineTo(1.5, -34); ctx.lineTo(0, -32); ctx.lineTo(-1.5, -34); ctx.closePath(); ctx.fill(); }
      }
      ctx.fillStyle = "rgba(255,255,255,.35)"; rr(-9, -45, 5, 14, 2.5); ctx.fill();
      // vorderer Arm
      var arm2 = air ? 1.3 : run * 1.0;
      limb(6, -40, 6 + Math.sin(arm2) * 9, -32, 6 + Math.sin(arm2) * 14, -24 + Math.cos(arm2) * 2, fit.skin, 5);
      // Hals
      ctx.fillStyle = fit.skin; ctx.fillRect(-3, -51, 6, 6);
      // Kopf: Porträt mit Randlicht
      var hy = -70;
      ctx.fillStyle = fit.hair; ctx.beginPath(); ctx.arc(-1, hy + 1, 23, 0, 7); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(0, hy, 21, 0, 7); ctx.clip();
      if (head.complete && head.naturalWidth) { var s = Math.min(head.naturalWidth, head.naturalHeight) * 0.6; ctx.drawImage(head, (head.naturalWidth - s) / 2, head.naturalHeight * 0.07, s, s, -21, hy - 21, 42, 42); }
      var rim = ctx.createLinearGradient(-21, hy - 21, 21, hy + 21);
      rim.addColorStop(0, "rgba(255,240,180,.35)"); rim.addColorStop(0.5, "rgba(255,255,255,0)"); rim.addColorStop(1, "rgba(21,23,26,.25)");
      ctx.fillStyle = rim; ctx.fillRect(-21, hy - 21, 42, 42);
      ctx.restore();
      ctx.strokeStyle = "#15171A"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, hy, 21, 0, 7); ctx.stroke();
      ctx.strokeStyle = SC.name === "night" ? "#4ECDC4" : "#FFE66D"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, hy, 23.5, -2.5, -0.6); ctx.stroke();
      ctx.restore();
      // Geschwindigkeitslinien beim Doppelsprung
      if (spin > 0 && !reduceMotion) { ctx.strokeStyle = "rgba(255,255,255," + spin * 0.8 + ")"; ctx.lineWidth = 2; for (var i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x0 - 26 - i * 6, py - 30 - i * 12); ctx.lineTo(x0 - 50 - i * 10, py - 30 - i * 12); ctx.stroke(); } }
    }
    function shade(hex, amt) {
      var n = parseInt(hex.slice(1), 16), r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
      r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
      return "rgb(" + r + "," + g + "," + b + ")";
    }
    function buddyH() { return cloudImg.naturalWidth ? 132 * cloudImg.naturalHeight / cloudImg.naturalWidth : 106; }
    // oberste Lage der Wolkenmitte, die noch ganz im Bild ist (mit Platz für die Sprechblase)
    function buddyMinY() { return -(off + camY) + buddyH() / 2 + 34; }
    function drawBuddy(cx) {
      if (!cloudImg.complete || !cloudImg.naturalWidth) return;
      var w = 132, h = w * cloudImg.naturalHeight / cloudImg.naturalWidth;
      var bx = buddy.x - cx, by = Math.max(buddyMinY() - 10, buddy.y - buddy.hop * 16 + Math.sin(t * 2.6) * 3);
      // weiches Leuchten statt Rahmen, damit die Wolke vor hellem und dunklem Himmel lesbar bleibt
      ctx.save(); ctx.translate(bx, by); ctx.scale(1, 0.62);
      glow(0, 0, w * 0.55, SC.name === "night" ? "78,205,196" : "255,255,255", SC.name === "night" ? 0.35 : 0.55);
      ctx.restore();
      ctx.drawImage(cloudImg, bx - w / 2, by - h / 2, w, h);
      if (buddy.sayT > 0 && buddy.say) {
        ctx.font = "800 13px Inter, system-ui, sans-serif"; var tw = ctx.measureText(buddy.say).width + 18;
        var sx = bx + 22, sy = by - h / 2 - 16;
        ctx.globalAlpha = Math.min(1, buddy.sayT * 3);
        ctx.fillStyle = "#FFFFFF"; ctx.strokeStyle = "#15171A"; ctx.lineWidth = 2;
        rr(sx, sy, tw, 22, 11); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx + 6, sy + 21); ctx.lineTo(sx - 2, sy + 30); ctx.lineTo(sx + 15, sy + 21); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FFFFFF"; ctx.fillRect(sx + 5, sy + 18, 11, 4);
        ctx.fillStyle = "#15171A"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(buddy.say, sx + 9, sy + 11.5);
        ctx.globalAlpha = 1;
      }
    }
    function drawKiosk(mm, img, cx) {
      var x = mm.x - cx; if (x < -120 || x > W + 120) return;
      var a = mm.met ? 0.55 : 1, base = GROUND;
      ctx.save(); ctx.globalAlpha = a;
      // Lichtsäule
      var lg = ctx.createLinearGradient(0, base, 0, base - 150);
      lg.addColorStop(0, "rgba(78,205,196,.55)"); lg.addColorStop(1, "rgba(78,205,196,0)");
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x - 16, base - 6); ctx.lineTo(x + 16, base - 6); ctx.lineTo(x + 40, base - 150); ctx.lineTo(x - 40, base - 150); ctx.closePath(); ctx.fill();
      // Sockel
      var bg = ctx.createLinearGradient(0, base - 14, 0, base); bg.addColorStop(0, "#3A5A60"); bg.addColorStop(1, "#16282C");
      ctx.fillStyle = bg; rr(x - 26, base - 14, 52, 14, 5); ctx.fill(); ctx.strokeStyle = "#4ECDC4"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#4ECDC4"; rr(x - 18, base - 16, 36, 4, 2); ctx.fill();
      // schwebendes Hologramm-Porträt
      var py2 = base - 112 + Math.sin(t * 2 + mm.x) * 3, r = 30;
      glow(x, py2, 70, "78,205,196", 0.5);
      ctx.save(); ctx.beginPath(); ctx.arc(x, py2, r, 0, 7); ctx.clip();
      ctx.fillStyle = "#0E2A2F"; ctx.fillRect(x - r, py2 - r, r * 2, r * 2);
      if (img.complete && img.naturalWidth) { var sz = Math.min(img.naturalWidth, img.naturalHeight) * 0.7; ctx.drawImage(img, (img.naturalWidth - sz) / 2, img.naturalHeight * 0.06, sz, sz, x - r, py2 - r, r * 2, r * 2); }
      ctx.fillStyle = "rgba(78,205,196,.18)"; for (var yy = py2 - r; yy < py2 + r; yy += 4) ctx.fillRect(x - r, yy + (t * 12 % 4), r * 2, 1.2);
      ctx.restore();
      ctx.strokeStyle = "#4ECDC4"; ctx.lineWidth = 3; ctx.shadowColor = "#4ECDC4"; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(x, py2, r + 1, 0, 7); ctx.stroke(); ctx.shadowBlur = 0;
      // Namensschild
      ctx.font = "800 12px Inter, system-ui, sans-serif"; var tw = ctx.measureText(mm.m.name).width + 16;
      ctx.fillStyle = "rgba(8,28,32,.88)"; rr(x - tw / 2, py2 + r + 6, tw, 20, 10); ctx.fill(); ctx.strokeStyle = "rgba(78,205,196,.7)"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#F7FFF7"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(mm.m.name, x, py2 + r + 16.5);
      if (mm.met) { ctx.fillStyle = "#6FEAA1"; ctx.font = "900 16px Inter, system-ui, sans-serif"; ctx.fillText("✓", x + r - 2, py2 - r + 4); }
      ctx.restore();
    }
    function drawSpot() {
      if (!spot) return;
      var a = Math.min(1, spot.T / 0.2, Math.max(0, (spot.dur - spot.T) / 0.3));
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      ctx.globalAlpha = 0.28 * a; ctx.fillStyle = "#081C20"; ctx.fillRect(0, 0, W, VH); ctx.globalAlpha = 1;
      // Ring um die Falle
      var cx0 = camX(), bx = spot.b.x + spot.b.w / 2 - cx0, by = GROUND - spot.b.h * 0.7 + off + camY;
      ctx.globalAlpha = a; ctx.strokeStyle = "#FFE66D"; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(bx, by, 44 + Math.sin(spot.T * 8) * 3, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      // Karte mit dem Satz der Falle, groß und still
      var maxW = Math.min(W - 40, 420), fs = Math.min(26, Math.max(19, W / 22));
      ctx.font = "800 " + fs + "px Inter, system-ui, sans-serif";
      var words = ("“" + spot.txt + "”").split(" "), lines = [], cur = "";
      words.forEach(function (wd) { var tst = cur ? cur + " " + wd : wd; if (ctx.measureText(tst).width > maxW - 36 && cur) { lines.push(cur); cur = wd; } else cur = tst; });
      if (cur) lines.push(cur);
      var lw = 0; lines.forEach(function (l2) { lw = Math.max(lw, ctx.measureText(l2).width); });
      var cw = Math.max(lw + 36, 240), lh = fs * 1.25, ch = 34 + lines.length * lh + 30, cx = W / 2 - cw / 2, cy = Math.max(14, VH * 0.1);
      var sc = spot.T < 0.2 ? 0.85 + 0.15 * (spot.T / 0.2) : 1;
      ctx.save(); ctx.translate(W / 2, cy + ch / 2); ctx.scale(sc, sc); ctx.translate(-W / 2, -(cy + ch / 2));
      ctx.fillStyle = "#FFFFFF"; ctx.strokeStyle = "#15171A"; ctx.lineWidth = 3; rr(cx, cy, cw, ch, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#15171A"; rr(cx + 6, cy + ch - 2, cw, 6, 3); // harter Schatten unten
      ctx.font = "900 13px Inter, system-ui, sans-serif"; var kick = "🪤 " + (T.ui.spotNew || "New trap:") + " " + spot.name, kw = ctx.measureText(kick).width + 20;
      ctx.fillStyle = "#FF6B6B"; rr(W / 2 - kw / 2, cy - 12, kw, 24, 12); ctx.fill(); ctx.strokeStyle = "#15171A"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#FFFFFF"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(kick, W / 2, cy + 0.5);
      ctx.fillStyle = "#15171A"; ctx.font = "800 " + fs + "px Inter, system-ui, sans-serif";
      lines.forEach(function (l2, i) { ctx.fillText(l2, W / 2, cy + 26 + lh * i + lh / 2); });
      ctx.fillStyle = "#1F6F69"; ctx.font = "800 14px Inter, system-ui, sans-serif"; ctx.fillText(T.ui.spotHint || "Spot it!", W / 2, cy + ch - 18);
      ctx.restore(); ctx.globalAlpha = 1;
    }
    function drawBanner() {
      if (!banner) return;
      var t2 = banner.t, a = t2 < 0.18 ? t2 / 0.18 : t2 > 1.8 ? Math.max(0, (2.2 - t2) / 0.4) : 1;
      var sc = t2 < 0.18 ? 0.5 + 0.5 * (t2 / 0.18) + Math.sin(t2 / 0.18 * Math.PI) * 0.15 : 1;
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      var fs = Math.min(40, Math.max(28, W / 14));
      ctx.font = "900 " + fs + "px Fraunces, Georgia, serif";
      var label = banner.text, tw = ctx.measureText(label).width, cw = fs * 1.15, bw = tw + cw + fs * 1.3, bh = fs * 1.55;
      var bx = Math.min(W - bw / 2 - 12, Math.max(W * 0.64, W * 0.28 + bw / 2 + 40)), by = Math.max(bh * 0.75, VH * 0.13);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(bx, by); ctx.scale(sc, sc);
      glow(0, 0, bw * 0.75, "255,230,109", 0.55);
      ctx.fillStyle = "rgba(3,14,17,.35)"; rr(-bw / 2 + 3, -bh / 2 + 6, bw, bh, bh / 2); ctx.fill();
      var g = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2); g.addColorStop(0, "#FFF7C2"); g.addColorStop(0.5, "#FFE66D"); g.addColorStop(1, "#F2C631");
      ctx.fillStyle = g; rr(-bw / 2, -bh / 2, bw, bh, bh / 2); ctx.fill();
      ctx.strokeStyle = "#8A6200"; ctx.lineWidth = 2.5; ctx.stroke();
      // Münze links im Banner
      var mx = -bw / 2 + fs * 0.65 + cw * 0.45;
      ctx.fillStyle = "#E3B617"; ctx.beginPath(); ctx.arc(mx, 0, cw * 0.42, 0, 7); ctx.fill(); ctx.strokeStyle = "#8A6200"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#8A6200"; ctx.font = "800 " + (fs * 0.38) + "px Inter, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(banner.icon || "Aa", mx, 1);
      ctx.fillStyle = "#15171A"; ctx.font = "900 " + fs + "px Fraunces, Georgia, serif"; ctx.textAlign = "left";
      ctx.fillText(label, mx + cw * 0.62, fs * 0.04);
      ctx.restore();
    }
    function drawParts(cx) {
      parts.forEach(function (p) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * 1.4));
        ctx.fillStyle = p.col;
        if (p.sq) { ctx.save(); ctx.translate(p.x - cx, p.y); ctx.rotate(p.life * 8); ctx.fillRect(-p.s, -p.s * 0.6, p.s * 2, p.s * 1.2); ctx.restore(); }
        else { ctx.beginPath(); ctx.arc(p.x - cx, p.y, p.s, 0, 7); ctx.fill(); }
      });
      ctx.globalAlpha = 1;
    }
    function drawFront(cx) {
      // schwebende Lichtpunkte im Vordergrund
      if (reduceMotion) return;
      for (var i = 0; i < 14; i++) {
        var x = wrap(i * 173 - cx * 1.25, W + 80) - 40, y = GROUND - 30 - ((i * 53) % 200) + Math.sin(t * 1.5 + i) * 10;
        glow(x, y, 6 + (i % 3) * 2, SC.dust, 0.5 + 0.3 * Math.sin(t * 2 + i));
      }
    }
    function vignette() {
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      var g = ctx.createRadialGradient(W / 2, VH * 0.55, Math.min(W, VH) * 0.35, W / 2, VH * 0.55, Math.max(W, VH) * 0.75);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(5,20,24," + (SC.name === "night" ? 0.55 : 0.28) + ")");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, VH);
    }
    function draw() {
      if (!c.width) return;
      var cx = camX();
      drawSky();
      worldT();
      drawBack(cx);
      drawGround(cx);
      drawGoal(cx);
      MEETS.forEach(function (mm, i) { drawKiosk(mm, profImgs[i], cx); });
      plats.forEach(function (p) { drawPlatform(p, cx); });
      bits.forEach(function (b) { drawBit(b, cx); });
      coins.forEach(function (k) { drawCoin(k, cx); });
      obs.forEach(function (b) { drawObstacle(b, cx); });
      drawBuddy(cx);
      drawKid(cx);
      drawParts(cx);
      drawDizzy(cx);
      drawPops(cx);
      drawFront(cx);
      vignette();
      drawBanner();
      drawSpot();
    }
    function stop() {
      running = false; cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", vis);
      document.removeEventListener("keydown", key);
      if (ro) ro.disconnect(); else window.removeEventListener("resize", resize);
    }
    // Kleines Bild des Gegners für das Lauf-Intro (gleiche Zeichnung wie im Lauf)
    function foeIcon(cv) {
      var oc = ctx, og = GROUND, ow = W;
      try {
        ctx = cv.getContext("2d"); var k = cv.width / 96; ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, 96, 96);
        GROUND = 84; W = 96; var tz = (T.ui.trapZones || [["believe"]])[o.zone || 0] || ["believe"], tp0 = tz[0], tx0 = ((T.ui.traps || {})[tp0] || {}).texts;
        drawObstacle({ x: 28, w: 40, h: 40, kind: "bug", tp: tp0, txt: "", ph: 0, mv: 0 }, 0);
      } catch (e) {}
      ctx = oc; GROUND = og; W = ow;
    }
    return { foeIcon: foeIcon, _traps: function () { return { seen: trapsSeen, spotted: trapsSpotted, fell: fell.slice(), items: items.slice(), lines: obs.filter(function (b) { return b.kind === "bug"; }).map(function (b) { return b.txt; }) }; }, _spot: function () { return spot ? spot.tp : null; }, _bits: function () { return bitN; }, start: start, jump: jump, resume: resume, stop: stop, _state: function () { return { px: px, py: py, L: L, done: done, got: got.length, coins: coins.map(function (k) { return { x: k.x, y: k.y, got: k.got }; }), obs: obs.map(function (b) { return { x: b.x, w: b.w, h: b.h }; }), plats: plats, bits: bitN, bonks: bonkN, onGround: onGround, buddyTop: Math.max(buddyMinY() - 10, buddy.y) - buddyH() / 2 + off + camY }; } };
  }

  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- Professoren-Prüfung ---------- */
  function renderBoss() {
    if (S.reached < BOSS) return go("#map");
    var m = screen("is-boss", true);
    var wrap = el("div", { class: "g-wrap" });
    m.appendChild(wrap);
    var age = null, ageH = null, ageChange = null;
    var startBtn = el("button", { class: "g-btn g-btn-big", type: "button", disabled: true, text: U.bossStart, onclick: function () { begin(); } });
    var note = el("p", { class: "g-muted", "aria-live": "polite" });
    var ages = el("div", { class: "g-ages", role: "radiogroup", "aria-label": U.ageAsk });
    [7, 8, 9, 10, 11, 12].forEach(function (a) {
      var b = el("button", { class: "g-age", type: "button", role: "radio", "aria-checked": "false", text: String(a), onclick: function () {
        age = a; S.age = a; save(); sfx.tap();
        ages.querySelectorAll("button").forEach(function (x) { x.classList.remove("is-on"); x.setAttribute("aria-checked", "false"); });
        b.classList.add("is-on"); b.setAttribute("aria-checked", "true");
        note.textContent = fmt(U.ageNote, { g: tier().group }); startBtn.disabled = false;
      } });
      ages.appendChild(b);
    });
    if (S.age) setTimeout(function () { var pre = ages.querySelectorAll("button")[S.age - 7]; if (pre) pre.click(); }, 0);
    function tier() { for (var i = 0; i < T.boss.length; i++) if (age >= T.boss[i].ages[0] && age <= T.boss[i].ages[1]) return T.boss[i]; return T.boss[T.boss.length - 1]; }
    wrap.appendChild(el("div", { class: "g-boss-intro" }, [
      el("div", { class: "g-boss-row", "aria-hidden": "true" }, T.professors.map(function (p) { return avatar(p.img, "g-av-ring", ""); })),
      el("h1", { class: "g-h1", text: "🏛️ " + U.bossTitle }),
      el("p", { text: U.bossIntro }),
      ageH = el("h2", { class: "g-h2", text: U.ageAsk }),
      ages, note,
      el("p", { class: "g-hint-info", text: hintCount() ? fmt(U.hintInfo, { w: S.words.length, n: hintCount() }) : U.hintNone }),
      // Alter schon auf dem Auswahlbildschirm gewählt: nicht noch einmal fragen, nur „Alter ändern“ anbieten
      S.age ? (ageChange = el("button", { class: "g-more g-age-change", type: "button", text: U.changeAge || "Change age", onclick: function () { ageH.hidden = false; ages.hidden = false; ageChange.hidden = true; var on = ages.querySelector(".is-on") || ages.querySelector("button"); if (on) on.focus(); } })) : null,
      el("div", { class: "g-actions" }, [startBtn])
    ]));
    if (S.age) { ageH.hidden = true; ages.hidden = true; }
    focusMain();

    function begin() {
      var qs = tier().questions, i = 0, score = 0, hintsLeft = hintCount();
      var profs = shuffle(T.professors);
      wrap.innerHTML = "";
      var prog = el("p", { class: "g-prog" });
      var meter = el("div", { class: "g-meter" }, [el("i", {})]);
      var box = el("div", { class: "g-card g-q" });
      var fb = el("p", { class: "g-fb", role: "status", "aria-live": "polite" });
      wrap.appendChild(prog); wrap.appendChild(meter); wrap.appendChild(box); wrap.appendChild(fb);
      function show() {
        fb.className = "g-fb"; fb.textContent = "";
        var q = qs[i], p = profs[i % profs.length];
        prog.textContent = fmt(U.bossQ, { n: i + 1, t: qs.length });
        meter.firstChild.style.width = (i / qs.length * 100) + "%";
        box.innerHTML = "";
        box.appendChild(el("div", { class: "g-boss-asker" }, [avatar(p.img, "g-av-md", p.name), el("span", { text: fmt(U.bossAsks, { name: p.name }) })]));
        box.appendChild(el("h2", { class: "g-q-t", text: q.q }));
        var opts = el("div", { class: "g-opts" });
        q.options.forEach(function (o, k) {
          var b = el("button", { class: "g-opt", type: "button", text: o, onclick: function () {
            opts.querySelectorAll("button").forEach(function (x, kk) { x.disabled = true; if (kk === q.correct) x.classList.add("is-right"); });
            var hr = box.querySelector(".g-hint-row"); if (hr) hr.remove();
            if (k === q.correct) { score++; fb.className = "g-fb is-ok"; fb.textContent = "✓ " + rightWord(); sfx.right(); }
            else { b.classList.add("is-wrong"); fb.className = "g-fb is-bad"; fb.textContent = "💡 " + fmt(U.bossRight, { a: q.options[q.correct] }); sfx.wrong(); }
            box.appendChild(el("div", { class: "g-actions" }, [el("button", { class: "g-btn g-btn-big", type: "button", text: i + 1 < qs.length ? "→" : "🏁", "aria-label": U.nextQ, onclick: function () { i++; if (i < qs.length) show(); else end(); } })]));
            box.querySelector(".g-actions .g-btn").focus();
          } });
          opts.appendChild(b);
        });
        box.appendChild(opts);
        // Hinweis: eine falsche Antwort verschwindet (verdient mit Wortmünzen)
        if (hintsLeft > 0) {
          var hb = el("button", { class: "g-btn g-hint", type: "button", text: "💡 " + fmt(U.hintBtn, { n: hintsLeft }), onclick: function () {
            var wrong = []; opts.querySelectorAll("button").forEach(function (x, kk) { if (kk !== q.correct && !x.disabled) wrong.push(x); });
            if (!wrong.length) return;
            var w = wrong[Math.floor(Math.random() * wrong.length)]; w.disabled = true; w.classList.add("is-gone");
            hintsLeft--; hb.remove(); sfx.tap();
          } });
          box.appendChild(el("div", { class: "g-hint-row" }, [hb]));
        }
      }
      function end() {
        var st = score === qs.length ? 3 : score >= Math.ceil(qs.length * 0.7) ? 2 : 1;
        var first = !S.boss;
        S.boss = { score: Math.max(score, S.boss ? S.boss.score : 0), of: qs.length, stars: Math.max(st, S.boss ? S.boss.stars : 0) };
        save();
        if (first) count("game-finished");
        renderEnd(score, qs.length, st);
      }
      show();
    }
  }

  function renderEnd(score, total, st) {
    var m = screen("is-end", true);
    var badges = el("div", { class: "g-badges", "aria-label": U.yourBadges });
    LV.forEach(function (l, i) {
      badges.appendChild(el("div", { class: "g-badge-s" + (won(i + 1) ? " is-on" : "") }, [el("span", { class: "g-badge-ic", "aria-hidden": "true", text: l.icon }), el("small", { text: l.title }), starsRow(S.stars[i + 1] || 0, "g-stars-sm")]));
    });
    m.appendChild(el("div", { class: "g-wrap g-end" }, [
      cloudOrb("g-orb-hero g-orb-end"),
      score !== undefined ? el("p", { class: "g-kicker", text: U.bossWinTitle + " " + fmt(U.bossScore, { s: score, t: total }) }) : null,
      score !== undefined ? starsRow(st, "g-stars-big") : null,
      el("h1", { class: "g-h1", text: U.endTitle }),
      el("p", { class: "g-story", text: U.endText }),
      el("div", { class: "g-title-gang", "aria-hidden": "true" }, T.explorers.map(function (x) { return avatar(x.img, "g-av-ring", ""); })),
      el("div", { class: "g-actions" }, [
        el("button", { class: "g-btn g-btn-big", type: "button", text: "🏅 " + U.certMake, onclick: certSheet }),
        el("button", { class: "g-btn", type: "button", text: "🗺️ " + U.backToMap, onclick: function () { go("#map"); } })
      ]),
      el("p", { class: "g-cloudlv g-cloudlv-end" }, [el("strong", { text: "☁️ " + fmt(U.cloudLevel, { n: cloudLevel() }) }), el("span", { text: " · " + cloudLine() })]),
      secretsBox(),
      el("h2", { class: "g-h2", text: U.yourBadges }),
      badges
    ]));
    sfx.win(); confetti(m);
    focusMain();
  }

  /* ---------- Urkunde: Name eintippen, im Spiel zeichnen, herunterladen oder drucken ---------- */
  function loadImg(src) { return new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = src; }); }
  function drawCert(name) {
    var W = 1600, H = 1131, c = document.createElement("canvas"); c.width = W; c.height = H;
    var x = c.getContext("2d"), ex = explorer();
    var HEAD = "Fraunces, Georgia, serif", BODY = "Inter, system-ui, sans-serif";
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load("900 80px Fraunces"), document.fonts.load("800 30px Inter")]).catch(function () {}) : Promise.resolve();
    return fontsReady.then(function () { return Promise.all([loadImg(T.cloud.img), ex ? loadImg(ex.sprite ? ex.sprite.base + "stand" + ex.sprite.ext : ex.img) : null].concat(T.explorers.map(function (e) { return loadImg(e.img); }))); }).then(function (ims) {
      var cloud = ims[0], hero = ims[1], gang = ims.slice(2);
      // Papier
      var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#FFFDF4"); g.addColorStop(1, "#F4FBF8"); x.fillStyle = g; x.fillRect(0, 0, W, H);
      // Rahmen: Petrol und Gold
      x.lineWidth = 26; x.strokeStyle = "#12464C"; x.strokeRect(13, 13, W - 26, H - 26);
      x.lineWidth = 6; x.strokeStyle = "#E9B521"; x.strokeRect(46, 46, W - 92, H - 92);
      x.lineWidth = 2; x.strokeStyle = "rgba(18,70,76,.35)"; x.strokeRect(60, 60, W - 120, H - 120);
      // Ecken
      [[60, 60], [W - 60, 60], [60, H - 60], [W - 60, H - 60]].forEach(function (p) { x.fillStyle = "#E9B521"; x.beginPath(); x.arc(p[0], p[1], 12, 0, Math.PI * 2); x.fill(); });
      x.textAlign = "center"; x.textBaseline = "alphabetic";
      if (cloud) { var cw = 300, chh = cw * cloud.height / cloud.width; x.drawImage(cloud, W / 2 - cw / 2, 92, cw, chh); }
      x.fillStyle = "#12464C"; x.font = "800 30px " + BODY; x.fillText(U.certKicker.toUpperCase(), W / 2, 290);
      x.fillStyle = "#B8860B"; x.font = "900 96px " + HEAD; x.fillText(U.certTitle, W / 2, 392);
      x.fillStyle = "#3A4A4C"; x.font = "500 32px " + BODY; x.fillText(U.certThis, W / 2, 462);
      // Name, passend verkleinert
      var fs = 110; x.font = "900 " + fs + "px " + HEAD; while (x.measureText(name).width > 1000 && fs > 50) { fs -= 4; x.font = "900 " + fs + "px " + HEAD; }
      x.fillStyle = "#12464C"; x.fillText(name, W / 2, 584);
      x.strokeStyle = "#E9B521"; x.lineWidth = 4; x.beginPath(); x.moveTo(W / 2 - 420, 612); x.lineTo(W / 2 + 420, 612); x.stroke();
      x.fillStyle = "#3A4A4C"; x.font = "500 34px " + BODY;
      wrapText(x, fmt(U.certBody, { name: ex ? ex.name : "" }), W / 2, 674, 1060, 46);
      // Zahlen
      var stats = [["🏅", badgeCount() + " / " + NSTOPS, U.certBadges], ["⭐", String(starCount()), U.certStars]];
      if (S.boss) stats.push(["🏛️", S.boss.score + " / " + S.boss.of, U.certChallenge]);
      var bw = 250, gap = 40, sx = W / 2 - (stats.length * bw + (stats.length - 1) * gap) / 2;
      stats.forEach(function (st, i) {
        var bx = sx + i * (bw + gap), by = 790;
        x.fillStyle = "rgba(78,205,196,.14)"; roundRect(x, bx, by, bw, 128, 22); x.fill();
        x.strokeStyle = "rgba(18,70,76,.25)"; x.lineWidth = 2; x.stroke();
        x.fillStyle = "#12464C"; x.font = "900 50px " + HEAD; x.fillText(st[0] + " " + st[1], bx + bw / 2, by + 62);
        x.fillStyle = "#3A4A4C"; x.font = "700 24px " + BODY; x.fillText(st[2], bx + bw / 2, by + 100);
      });
      // Bande unten, das gewählte Kind groß rechts
      var r = 30, gx = 140, gy = H - 130;
      gang.forEach(function (im, i) { if (!im) return; var cx = gx + i * 66; x.save(); x.beginPath(); x.arc(cx, gy, r, 0, Math.PI * 2); x.closePath(); x.clip(); x.drawImage(im, cx - r, gy - r, r * 2, r * 2); x.restore(); x.strokeStyle = "#E9B521"; x.lineWidth = 3; x.beginPath(); x.arc(cx, gy, r, 0, Math.PI * 2); x.stroke(); });
      if (hero) { var hh = ex && ex.sprite ? 420 : 200, hw = hh * hero.width / hero.height; x.drawImage(hero, W - 150 - hw, H - 90 - hh, hw, hh); }
      var d = new Date(), date = d.toLocaleDateString(document.documentElement.lang || "en", { day: "numeric", month: "long", year: "numeric" });
      x.textAlign = "left"; x.fillStyle = "#3A4A4C"; x.font = "600 24px " + BODY; x.fillText(date + "  ·  gr4ai.org", gx - r, gy - 56);
      return c;
    });
  }
  function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function wrapText(x, text, cx, y, maxW, lh) {
    var words = text.split(" "), line = "", lines = [];
    words.forEach(function (w) { var t = line ? line + " " + w : w; if (x.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
    if (line) lines.push(line);
    lines.forEach(function (l, i) { x.fillText(l, cx, y + i * lh); });
  }
  function certSheet() {
    var inp = el("input", { id: "g-cert-name", type: "text", maxlength: "30", autocomplete: "given-name", value: S.name || "", placeholder: U.certNamePh });
    var out = el("div", { class: "g-cert-out" });
    var status = el("p", { class: "g-fb", role: "status", "aria-live": "polite" });
    var make = el("button", { class: "g-btn g-btn-big", type: "submit", text: "✨ " + U.certGo });
    var form = el("form", { class: "g-cert-form", novalidate: "" }, [
      el("label", { for: "g-cert-name", text: U.certName }), el("div", { class: "g-cert-row" }, [inp, make]), status, out
    ]);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = inp.value.replace(/\s+/g, " ").trim();
      if (!name) { status.className = "g-fb is-bad"; status.textContent = U.certNeedName; inp.focus(); return; }
      S.name = name; save(); status.className = "g-fb"; status.textContent = "";
      make.disabled = true;
      drawCert(name).then(function (c) {
        make.disabled = false; out.innerHTML = "";
        var url = c.toDataURL("image/png");
        var img = el("img", { class: "g-cert-img", src: url, alt: fmt(U.certAlt, { name: name }) });
        var file = "GR4AI-Quest-certificate-" + name.replace(/[^A-Za-z0-9À-ž]+/g, "-").replace(/^-|-$/g, "") + ".png";
        out.appendChild(img);
        out.appendChild(el("div", { class: "g-actions" }, [
          el("a", { class: "g-btn g-btn-big", href: url, download: file, text: "⬇ " + U.certDownload, onclick: function () { count("game-certificate"); } }),
          el("button", { class: "g-btn", type: "button", text: "🖨 " + U.certPrint, onclick: function () {
            var holder = el("div", { class: "g-print-cert" }, [el("img", { src: url, alt: "" })]);
            document.body.appendChild(holder); document.body.classList.add("is-printing");
            setTimeout(function () { window.print(); setTimeout(function () { document.body.classList.remove("is-printing"); holder.remove(); }, 500); }, 100);
          } })
        ]));
        sfx.win();
      });
    });
    sheet(U.certTitleSheet, form);
    setTimeout(function () { inp.focus(); }, 50);
  }

  /* ---------- Wege ---------- */
  function route() {
    var h = location.hash || "";
    var mm;
    if (h === "#pick") renderPick();
    else if (h === "#map") renderMap();
    else if ((mm = h.match(/^#stop-(\d+)$/))) renderStop(+mm[1]);
    else if ((mm = h.match(/^#run-(\d+)$/))) renderRun(+mm[1]);
    else if (h === "#boss") renderBoss();
    else if (h === "#end") { if (S.boss) renderEnd(); else go("#map"); }
    else renderTitle();
  }
  window.addEventListener("hashchange", route);
  route();
  window.GR4AI_GAME_DEBUG = { state: function () { return S; }, runner: function () { return runner; }, save: save, set: function (o) { for (var k in o) S[k] = o[k]; save(); route(); } };
})();
