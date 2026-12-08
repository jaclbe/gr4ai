/* GR4AI-Guide: gemeinsamer Code aller sechs Sprachfassungen (seit 30.10.2026).
   Texte je Sprache stehen in window.GR4AI_TEXT in der jeweiligen Seite (kurz vor diesem Skript).
   Ändern: nur hier, gilt für alle Sprachen. */
/* ===== Teil 1 ===== */
      (function(){
        var root = document.getElementById('ecoScale');
        if (!root) return;
        var beam = root.querySelector('.eco-beam');
        var L = document.getElementById('ecoLeft'), R = document.getElementById('ecoRight');
        var cap = document.getElementById('ecoCaption');
        var slider = document.getElementById('ecoSlider');
        var MAX_TILT = 12;                      // degrees at either end of the slider
        var S = GR4AI_TEXT.ecoScale;
        var shown = null;
        function update(silent){
          var v = Number(slider.value);                       // 0 … 100, 50 = balanced
          var tilt = (v - 50) / 50 * MAX_TILT;                // negative = left side heavier
          beam.style.setProperty('--tilt', tilt.toFixed(1) + 'deg');
          var key = v < 35 ? 'big' : (v > 65 ? 'help' : 'green');
          if (key !== shown) {
            shown = key;
            L.textContent = S[key].l; R.textContent = S[key].r;
            if (!silent) cap.textContent = S[key].t;      /* Vorführung schreibt nicht in die Live-Region (Gremium 31.10.) */
          }
          if (!silent) slider.setAttribute('aria-valuetext', S[key].name);
        }
        // Show children that the switch can move: until they touch it, it slides
        // left and right by itself a few times once the scale is on screen.
        var hint = document.getElementById('ecoHint');
        var touched = false, demoRaf = 0, demoTimer = 0, rounds = 0;
        var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        function stopDemo(){
          touched = true;
          cancelAnimationFrame(demoRaf); clearTimeout(demoTimer);
          slider.classList.remove('eco-attract');
          hint.classList.add('is-calm');
        }
        ['input', 'pointerdown', 'keydown'].forEach(function(ev){ slider.addEventListener(ev, stopDemo); });
        function demo(){
          if (touched || rounds >= 3) { if (!touched) slider.value = 50, update(true); return; }
          rounds++;
          var start = null, DUR = 3600;
          function step(ts){
            if (touched) return;
            if (start === null) start = ts;
            var p = Math.min((ts - start) / DUR, 1);
            // 50 -> 10 -> 90 -> 50, smooth
            slider.value = 50 - Math.sin(p * 2 * Math.PI) * 40;
            update(true);
            if (p < 1) demoRaf = requestAnimationFrame(step);
            else { slider.value = 50; update(true); demoTimer = setTimeout(demo, 3500); }
          }
          demoRaf = requestAnimationFrame(step);
        }
        slider.addEventListener('input', function(){ shown = null; update(); });
        update();
        /* Die beiden Enden sind antippbar (für Kinder, denen das Ziehen schwerfällt; iOS braucht sonst Ziehen) */
        var ends = root.querySelectorAll('.eco-ends > span');
        if (ends.length === 3){
          [[ends[0], 6], [ends[2], 94]].forEach(function(pair){
            pair[0].classList.add('eco-end-tap');
            pair[0].addEventListener('click', function(){ stopDemo(); slider.value = pair[1]; shown = null; update(); root.dispatchEvent(new CustomEvent('gr4ai:eco', { detail: pair[1] })); });
          });
        }
        /* Senkrecht über den Regler wischen scrollt die Seite und soll ihn nicht verstellen */
        var tStart = null;
        slider.addEventListener('touchstart', function(e){ var t = e.touches[0]; tStart = { x: t.clientX, y: t.clientY, v: slider.value, vert: false }; }, { passive: true });
        slider.addEventListener('touchmove', function(e){
          if (!tStart || tStart.vert) return; var t = e.touches[0], dx = Math.abs(t.clientX - tStart.x), dy = Math.abs(t.clientY - tStart.y);
          if (dy > 10 && dy > dx){ tStart.vert = true; slider.value = tStart.v; shown = null; update(); }
        }, { passive: true });
        slider.addEventListener('touchend', function(){ if (tStart && tStart.vert){ slider.value = tStart.v; shown = null; update(); } tStart = null; }, { passive: true });
        if (!reduce && 'IntersectionObserver' in window) {
          new IntersectionObserver(function(entries, obs){
            if (entries[0].isIntersecting) { obs.disconnect(); demoTimer = setTimeout(demo, 700); }
          }, { threshold: 0.6 }).observe(root);
        }
      })();
      
;

/* ===== Teil 2 ===== */
  document.getElementById('yr').textContent = new Date().getFullYear();

  // "Get Ready For AI" hero title: each letter jumps once, left to right,
  // on first page load.
  (function(){
    const title = document.querySelector('.guide-hero .title-brand');
    if (!title) return;
    const text = title.textContent;
    /* Wörter zusammenhalten und nach „Ready“ umbrechen, damit der Titel auf
       dem Umschlag immer „Get Ready“ / „For AI“ heißt. */
    let i = 0;
    title.innerHTML = text.trim().split(/\s+/).map(w =>
      '<span class="word">' + [...w].map(ch =>
        `<span class="letter" style="animation-delay:${(i++) * 45}ms">${ch}</span>`
      ).join('') + '</span>'
    ).map((w, k, all) => (k === 0 ? '' : (all.length === 4 && k === 2 ? '<br>' : ' ')) + w).join('');
  })();

  // Confetti burst that covers the whole page for ~2 seconds — used to
  // celebrate a high score on the final quiz.
  // Shared lightbox: clicking any career-card image opens it here at full size.
  let lightboxEl = null;
  let lightboxOpenScrollY = null;
  function getLightbox() {
    if (!lightboxEl) {
      lightboxEl = document.createElement('div');
      lightboxEl.className = 'lightbox-overlay';
      lightboxEl.innerHTML = '<img alt=""><div class="lightbox-node"></div>';
      lightboxEl.addEventListener('click', closeLightbox);
      document.body.appendChild(lightboxEl);
    }
    return lightboxEl;
  }
  function closeLightbox() {
    if (!lightboxEl) return;
    lightboxEl.classList.remove('is-open');
    lightboxOpenScrollY = null;
  }
  function openLightbox(src, alt) {
    const box = getLightbox();
    box.classList.remove('has-node');
    box.querySelector('img').src = src;
    box.querySelector('img').alt = alt || '';
    box.classList.add('is-open');
    lightboxOpenScrollY = window.scrollY;
  }
  // Same lightbox for a picture that is not a plain <img> (the neural-network drawing),
  // shown together with its caption.
  function openLightboxNode(node) {
    const box = getLightbox();
    const holder = box.querySelector('.lightbox-node');
    holder.textContent = '';
    const copy = node.cloneNode(true);
    copy.removeAttribute('tabindex'); copy.removeAttribute('role'); copy.removeAttribute('aria-label');
    holder.appendChild(copy);
    box.classList.add('has-node');
    box.classList.add('is-open');
    lightboxOpenScrollY = window.scrollY;
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });
  // A small scroll closes the lightbox automatically — same buffer used for
  // the flashcards, so a tiny accidental nudge doesn't dismiss it instantly.
  const LIGHTBOX_AUTO_CLOSE_SCROLL_DISTANCE = 80;
  window.addEventListener('scroll', () => {
    if (lightboxOpenScrollY === null) return;
    if (Math.abs(window.scrollY - lightboxOpenScrollY) > LIGHTBOX_AUTO_CLOSE_SCROLL_DISTANCE) {
      closeLightbox();
    }
  }, { passive: true });

  function launchConfetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#292F36', '#4ECDC4', '#FF6B6B', '#FFE66D', '#F7FFF7'];
    const layer = document.createElement('div');
    layer.className = 'confetti-layer';
    document.body.appendChild(layer);
    const count = window.__gr4aiConfetti || 220; window.__gr4aiConfetti = 0;
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}vw`;
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.setProperty('--drift', `${Math.random() * 240 - 120}px`);
      piece.style.animationDelay = `${Math.random() * 0.5}s`;
      piece.style.animationDuration = `${2.4 + Math.random() * 0.6}s`;
      piece.style.transform = `rotate(${Math.random() * 360}deg)`;
      if (Math.random() < 0.5) piece.style.borderRadius = '50%';
      layer.appendChild(piece);
    }
    setTimeout(() => layer.remove(), 3200);
  }

  document.querySelectorAll('.quiz-block').forEach(block => {
    const quizOptions = block.querySelector('.quiz-options');
    const quizAnswer = block.querySelector('.quiz-answer');
    if (!quizOptions || !quizAnswer) return;

    quizOptions.addEventListener('click', e => {
      const btn = e.target.closest('.quiz-option');
      if (!btn || btn.disabled) return;

      /* Lernlogik (31.10.2026): Hat die Frage data-find, zeigt eine falsche Antwort „Schau nochmal“ und
         „Im Text finden“ (Teil 29); man darf neu wählen. Die Lösung erscheint erst bei der richtigen Antwort. */
      if (block.hasAttribute('data-find') && btn.dataset.correct !== 'true') {
        btn.disabled = true;
        btn.classList.add('is-incorrect', 'qz-tried');
        block.dispatchEvent(new CustomEvent('gr4ai:wrong', { detail: btn }));
        return;
      }
      block.dispatchEvent(new CustomEvent('gr4ai:right'));

      quizOptions.querySelectorAll('.quiz-option').forEach(opt => {
        opt.disabled = true;
        if (opt.dataset.correct === 'true') {
          opt.classList.add('is-correct');
        } else {
          opt.classList.add('is-incorrect');
        }
      });

      quizAnswer.hidden = false;
    });
  });

  // Map pins: click/tap toggles the popup (works alongside the CSS :hover
  // enhancement for mouse users), and closes when tapping elsewhere.
  document.querySelectorAll('.map-pin').forEach(pin => {
    const nm = pin.querySelector('.map-popup strong');          /* Gremium 31.10.: Name auch bei geschlossener Karte */
    if (nm) pin.setAttribute('aria-label', nm.textContent.replace(/\s+/g, ' ').trim());
    pin.setAttribute('aria-expanded', 'false');
    pin.addEventListener('click', e => {
      e.stopPropagation();
      const wasActive = pin.classList.contains('is-active');
      document.querySelectorAll('.map-pin.is-active').forEach(p => p.classList.remove('is-active'));
      if (!wasActive) pin.classList.add('is-active');
      document.querySelectorAll('.map-pin').forEach(p => p.setAttribute('aria-expanded', p.classList.contains('is-active') ? 'true' : 'false'));
      pin.classList.add('is-seen');
    });
    pin.addEventListener('mouseenter', () => { setTimeout(() => { if (pin.matches(':hover')) pin.classList.add('is-seen'); }, 500); });
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = document.querySelector('.map-pin.is-active');
    if (open) { open.classList.remove('is-active'); open.setAttribute('aria-expanded', 'false'); try { open.focus({ preventScroll: true }); } catch (x) {} }
  });
  document.addEventListener('click', () => {
    document.querySelectorAll('.map-pin.is-active').forEach(p => p.classList.remove('is-active'));
  });

  // Career card stack: driven purely by scroll position within the tall
  // Career card deal: cards start stacked at the grid's centre and, one by
  // one as the user scrolls, fly out to their own grid slot and stay there
  // — like a dealer laying out a hand, building up to a full overview.
  // Dealing itself only takes a fixed scroll distance; the wrapper is taller
  // than that so the finished overview stays put for a while before the
  // page moves on to the next section.
  document.querySelectorAll('.career-stack').forEach(stack => {
    const grid = stack.querySelector('.career-grid');
    const cards = Array.from(grid.querySelectorAll('.career-card'));
    const n = cards.length;
    const dealDistance = 1500;

    function layout() {
      const gridRect = grid.getBoundingClientRect();
      const cx = gridRect.width / 2;
      const cy = gridRect.height / 2;
      cards.forEach(card => {
        const dx = card.offsetLeft + card.offsetWidth / 2 - cx;
        const dy = card.offsetTop + card.offsetHeight / 2 - cy;
        card.style.setProperty('--dx', `${-dx}px`);
        card.style.setProperty('--dy', `${-dy}px`);
      });
    }

    const phone = window.matchMedia('(max-width: 760px)');      /* Gremium 31.10.: am Handy kein Austeilen */
    function update() {
      const rect = stack.getBoundingClientRect();
      const progress = phone.matches ? 1 : Math.min(1, Math.max(0, -rect.top / dealDistance));
      const dealt = Math.ceil(progress * n);
      cards.forEach((card, i) => {
        card.classList.toggle('is-dealt', i < dealt);
      });
    }

    // Each card flips as soon as it has finished dealing out, without
    // waiting for the rest of the deck to land.
    let openScrollY = null;
    cards.forEach(card => {
      card.addEventListener('click', () => {
        if (!card.classList.contains('is-dealt')) return;
        const opening = !card.classList.contains('is-flipped');
        card.classList.toggle('is-flipped');
        openScrollY = opening ? window.scrollY : null;
      });
    });

    // Scrolling far enough away from where a card was opened closes it
    // automatically — a small buffer so it doesn't dismiss on an
    // accidental nudge of the scroll wheel/trackpad.
    const AUTO_CLOSE_SCROLL_DISTANCE = 120;
    window.addEventListener('scroll', () => {
      if (openScrollY === null) return;
      if (Math.abs(window.scrollY - openScrollY) > AUTO_CLOSE_SCROLL_DISTANCE) {
        const flipped = cards.find(c => c.classList.contains('is-flipped'));
        if (flipped) flipped.classList.remove('is-flipped');
        openScrollY = null;
      }
    }, { passive: true });

    layout();
    window.addEventListener('resize', () => { layout(); update(); });
    window.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    update();
  });

  // "What should I study?" cards use the same click-to-flip-and-expand
  // treatment as the career cards, but there's no scroll-dealing stack here
  // — the cards are simply clickable as soon as the page loads.
  document.querySelectorAll('.study-grid').forEach(grid => {
    const cards = Array.from(grid.querySelectorAll('.career-card'));
    let openScrollY = null;

    cards.forEach(card => {
      card.addEventListener('click', () => {
        const opening = !card.classList.contains('is-flipped');
        card.classList.toggle('is-flipped');
        openScrollY = opening ? window.scrollY : null;
      });
    });

    const AUTO_CLOSE_SCROLL_DISTANCE = 120;
    window.addEventListener('scroll', () => {
      if (openScrollY === null) return;
      if (Math.abs(window.scrollY - openScrollY) > AUTO_CLOSE_SCROLL_DISTANCE) {
        const flipped = cards.find(c => c.classList.contains('is-flipped'));
        if (flipped) flipped.classList.remove('is-flipped');
        openScrollY = null;
      }
    }, { passive: true });
  });

  // "AI's journey wasn't straight!" hype cart: normally drives itself along
  // the path on a loop, but you can grab it and drag it back and forth by
  // hand — letting go picks the auto-drive animation back up from wherever
  // you left it.
  (function(){
    const cart = document.querySelector('.hype-cart');
    if (!cart) return;
    const svg = cart.closest('svg');
    const path = svg.querySelector('.hype-chart path') || svg.querySelector('path');
    const totalLen = path.getTotalLength();
    const DURATION = 7; // seconds, matches the cart-drive keyframes above
    let currentPercent = 0;

    function toSVGPoint(clientX, clientY) {
      // In der gedrehten Großansicht (Telefon hochkant) selbst zurückrechnen,
      // statt sich auf getScreenCTM mit CSS-Drehung zu verlassen.
      const stage = svg.closest('.hz-rot .hz-stage');
      if (stage) {
        const r = stage.getBoundingClientRect();
        const dx = clientX - (r.left + r.width / 2), dy = clientY - (r.top + r.height / 2);
        const lx = dy + stage.offsetWidth / 2, ly = -dx + stage.offsetHeight / 2;   // Drehung um 90° zurück
        const vb = svg.viewBox.baseVal;           // die Grafik füllt die Bühne ganz aus
        return { x: vb.x + lx * vb.width / stage.offsetWidth,
                 y: vb.y + ly * vb.height / stage.offsetHeight };
      }
      const pt = svg.createSVGPoint();
      pt.x = clientX; pt.y = clientY;
      return pt.matrixTransform(svg.getScreenCTM().inverse());
    }

    function closestLength(pt) {
      const steps = 200;
      let best = 0, bestDist = Infinity;
      for (let i = 0; i <= steps; i++) {
        const l = totalLen * i / steps;
        const p = path.getPointAtLength(l);
        const d = (p.x - pt.x) ** 2 + (p.y - pt.y) ** 2;
        if (d < bestDist) { bestDist = d; best = l; }
      }
      let lo = Math.max(0, best - totalLen / steps);
      let hi = Math.min(totalLen, best + totalLen / steps);
      for (let iter = 0; iter < 20; iter++) {
        const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
        const p1 = path.getPointAtLength(m1), p2 = path.getPointAtLength(m2);
        const d1 = (p1.x - pt.x) ** 2 + (p1.y - pt.y) ** 2;
        const d2 = (p2.x - pt.x) ** 2 + (p2.y - pt.y) ** 2;
        if (d1 < d2) hi = m2; else lo = m1;
      }
      return (lo + hi) / 2;
    }

    cart.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      cart.classList.add('is-dragging');
      cart.setPointerCapture(e.pointerId);
    });

    cart.addEventListener('pointermove', (e) => {
      if (!cart.classList.contains('is-dragging')) return;
      const svgPt = toSVGPoint(e.clientX, e.clientY);
      const len = closestLength(svgPt);
      currentPercent = (len / totalLen) * 100;
      cart.style.offsetDistance = currentPercent + '%';
    });

    function release(e) {
      if (!cart.classList.contains('is-dragging')) return;
      cart.classList.remove('is-dragging');
      /* Gremium 31.10.: einmal angefasst, bleibt das Auto stehen, wo das Kind es hinfährt */
      cart.style.animation = 'none';
      cart.style.offsetDistance = currentPercent + '%';
    }
    cart.addEventListener('pointerup', release);
    cart.addEventListener('pointercancel', release);
  })();

  // Same dealing effect for the "5 principles" blob clusters.
  document.querySelectorAll('.principle-stack').forEach(stack => {
    const group = stack.querySelector('.principle-blobs');
    const blobs = Array.from(group.querySelectorAll('.principle-blob'));
    const n = blobs.length;
    const dealDistance = 1100;

    function layout() {
      const groupRect = group.getBoundingClientRect();
      const cx = groupRect.width / 2;
      const cy = groupRect.height / 2;
      blobs.forEach(blob => {
        const dx = blob.offsetLeft + blob.offsetWidth / 2 - cx;
        const dy = blob.offsetTop + blob.offsetHeight / 2 - cy;
        blob.style.setProperty('--dx', `${-dx}px`);
        blob.style.setProperty('--dy', `${-dy}px`);
      });
    }

    const phone = window.matchMedia('(max-width: 760px)');
    function update() {
      const rect = stack.getBoundingClientRect();
      const progress = phone.matches ? 1 : Math.min(1, Math.max(0, -rect.top / dealDistance));
      const dealt = Math.ceil(progress * n);
      blobs.forEach((blob, i) => {
        blob.classList.toggle('is-dealt', i < dealt);
      });
    }

    layout();
    window.addEventListener('resize', () => { layout(); update(); });
    window.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    update();
  });

  // "Show Us Your AI" step cards slide in from the left, one after another,
  // as the row scrolls into view — and slide back out again in reverse
  // when scrolled back up past the same point.
  (function(){
    const groups = document.querySelectorAll('.gallery-steps');
    if (!groups.length) return;
    const state = new Map();
    groups.forEach(g => state.set(g, { visible: false, timers: [] }));

    function update() {
      groups.forEach(g => {
        const rect = g.getBoundingClientRect();
        const shouldShow = rect.top < window.innerHeight * 0.82 && rect.bottom > window.innerHeight * 0.05;
        const s = state.get(g);
        if (shouldShow === s.visible) return;
        s.visible = shouldShow;
        s.timers.forEach(t => clearTimeout(t));
        const steps = Array.from(g.querySelectorAll('.gallery-step'));
        if (shouldShow) {
          s.timers = steps.map((step, i) =>
            setTimeout(() => step.classList.add('is-in'), i * 180)
          );
        } else {
          const reversed = [...steps].reverse();
          s.timers = reversed.map((step, i) =>
            setTimeout(() => step.classList.remove('is-in'), i * 120)
          );
        }
      });
    }

    window.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    window.addEventListener('resize', update);
    update();
  })();

  // World map pins drop in from above, one after another, as the map
  // scrolls into view — and drop back out again in reverse when scrolled
  // back up past the same point. Driven off scroll position, same pattern
  // as the flashcard pop-reveal grids below.
  (function(){
    const wraps = document.querySelectorAll('.worldmap-wrap');
    if (!wraps.length) return;
    const state = new Map();
    wraps.forEach(w => state.set(w, { visible: false, timers: [] }));

    function update() {
      wraps.forEach(w => {
        const rect = w.getBoundingClientRect();
        const shouldShow = rect.top < window.innerHeight * 0.82 && rect.bottom > window.innerHeight * 0.05;
        const s = state.get(w);
        if (shouldShow === s.visible) return;
        s.visible = shouldShow;
        s.timers.forEach(t => clearTimeout(t));
        const pins = Array.from(w.querySelectorAll('.map-pin'));
        if (shouldShow) {
          s.timers = pins.map((pin, i) =>
            setTimeout(() => pin.classList.add('is-dropped'), i * 120)
          );
        } else {
          const reversed = [...pins].reverse();
          s.timers = reversed.map((pin, i) =>
            setTimeout(() => pin.classList.remove('is-dropped'), i * 80)
          );
        }
      });
    }

    window.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    window.addEventListener('resize', update);
    update();
  })();

  // Flashcard/concept grids pop up from below, one after another with a
  // short delay between each, bouncing into place as the grid scrolls into
  // view — and pop back out again, in reverse order, when scrolled back up
  // past the same point. Driven directly off scroll position (like the
  // career-card deal and principle-circle effects) rather than
  // IntersectionObserver, so it stays in lockstep with scroll direction.
  (function(){
    const grids = document.querySelectorAll('.concept-grid.pop-reveal, .help-grid.pop-reveal');
    if (!grids.length) return;
    const state = new Map();
    grids.forEach(g => state.set(g, { visible: false, timers: [] }));

    function update() {
      grids.forEach(g => {
        const rect = g.getBoundingClientRect();
        const shouldShow = rect.top < window.innerHeight * 0.82 && rect.bottom > window.innerHeight * 0.05;
        const s = state.get(g);
        if (shouldShow === s.visible) return;
        s.visible = shouldShow;
        s.timers.forEach(t => clearTimeout(t));
        const cards = Array.from(g.querySelectorAll('.concept-card, .help-card'));
        if (shouldShow) {
          s.timers = cards.map((card, i) =>
            setTimeout(() => card.classList.add('is-popped'), i * 150)
          );
        } else {
          const reversed = [...cards].reverse();
          s.timers = reversed.map((card, i) =>
            setTimeout(() => card.classList.remove('is-popped'), i * 100)
          );
        }
      });
    }

    window.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    window.addEventListener('resize', update);
    update();
  })();

  // Character photo slides in from the left as it scrolls into view, then
  // — thanks to a short CSS transition-delay on the bubble — the speech
  // bubble pops in a beat later, as if the character has just arrived.
  // Every character does this every time, not just on first load: scrolling
  // back up past a character reverses the animation (slides the photo back
  // out and the bubble back down), and scrolling down re-triggers it.
  (function(){
    const reveal = document.querySelectorAll('.quiz-bubble, .quiz-photo, .brain-pulse');
    if (!reveal.length) return;
    if (!('IntersectionObserver' in window)) {
      reveal.forEach(el => el.classList.add('is-visible'));
      return;
    }

    function update(el) {
      const rect = el.getBoundingClientRect();
      const shouldShow = rect.top < window.innerHeight * 0.92 && rect.bottom > window.innerHeight * 0.05;
      el.classList.toggle('is-visible', shouldShow);
    }

    window.addEventListener('scroll', () => {
      requestAnimationFrame(() => reveal.forEach(update));
    }, { passive: true });
    window.addEventListener('resize', () => reveal.forEach(update));
    reveal.forEach(update);
  })();

  // Reading-progress nav: highlight the chapter number currently in view.
  (function(){
    const navLinks = Array.from(document.querySelectorAll('.chapter-links a'));
    if (!navLinks.length) return;
    const sections = navLinks
      .map(a => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    function updateActive() {
      const markerY = window.innerHeight * 0.35;
      let current = sections[0];
      sections.forEach(sec => {
        if (sec.getBoundingClientRect().top <= markerY) current = sec;
      });
      navLinks.forEach(a => {
        a.classList.toggle('is-active', a.getAttribute('href') === `#${current.id}`);
      });
    }

    window.addEventListener('scroll', () => requestAnimationFrame(updateActive), { passive: true });
    window.addEventListener('resize', updateActive);
    updateActive();
  })();

  // Future of AI carousel: click the arrows (or a dot) to shuffle through
  // the cards, one card-width at a time — several cards stay visible
  // side by side rather than one full-width slide replacing the last.
  document.querySelectorAll('.future-carousel').forEach(carousel => {
    const viewport = carousel.querySelector('.carousel-viewport');
    const track = carousel.querySelector('.carousel-track');
    const cards = Array.from(track.children);
    const prevBtn = carousel.querySelector('.carousel-arrow-left');
    const nextBtn = carousel.querySelector('.carousel-arrow-right');
    const dotsWrap = carousel.nextElementSibling && carousel.nextElementSibling.classList.contains('carousel-dots')
      ? carousel.nextElementSibling
      : null;
    if (dotsWrap) {          /* ein Punkt pro Karte (vorher 6 Punkte für 7 Karten) */
      while (dotsWrap.children.length < cards.length) {
        const d = dotsWrap.children[0].cloneNode(true);
        d.setAttribute('aria-label', (d.getAttribute('aria-label') || '').replace(/\d+/, String(dotsWrap.children.length + 1)));
        dotsWrap.appendChild(d);
      }
    }
    const dots = dotsWrap ? Array.from(dotsWrap.children) : [];
    let index = 0;

    function maxIndex() {
      const step = cards[0].offsetWidth + parseFloat(getComputedStyle(track).gap || 0);
      const visible = Math.max(1, Math.round(viewport.clientWidth / step));
      return Math.max(0, cards.length - visible);
    }

    function render() {
      const top = maxIndex();
      index = Math.min(index, top);
      const step = cards[0].offsetWidth + parseFloat(getComputedStyle(track).gap || 0);
      track.style.transform = `translateX(-${index * step}px)`;
      dots.forEach((dot, i) => {
        dot.style.display = i > top ? 'none' : '';
        dot.classList.toggle('is-active', i === index);
      });
    }

    prevBtn.addEventListener('click', () => {
      index = Math.max(0, index - 1);
      render();
    });
    nextBtn.addEventListener('click', () => {
      index = Math.min(maxIndex(), index + 1);
      render();
    });
    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => { index = Math.min(i, maxIndex()); render(); });
    });

    window.addEventListener('resize', render);
    render();
    /* Wischen mit dem Finger (Gremium 31.10.): waagerecht blättert, senkrecht scrollt weiter die Seite */
    let sw = null;
    viewport.style.touchAction = 'pan-y';
    viewport.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') sw = { x: e.clientX, y: e.clientY, t: Date.now() }; });
    viewport.addEventListener('pointerup', e => {
      if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y, v = Math.abs(dx) / Math.max(1, Date.now() - sw.t); sw = null;
      if (Math.abs(dx) > Math.abs(dy) && (Math.abs(dx) > 50 || (Math.abs(dx) > 20 && v > 0.5))) {
        index = dx < 0 ? Math.min(maxIndex(), index + 1) : Math.max(0, index - 1); render();
      }
    });
    viewport.addEventListener('pointercancel', () => { sw = null; });
  });

  // Flip cards (AI in Daily Life): tap to flip. Once turned over, a card stays open
  // (Jan, 30.10.2026): opening the next card does not flip the others back.
  document.querySelectorAll('.flip-grid').forEach(grid => {
    grid.querySelectorAll('.flip-card').forEach(card => {
      card.addEventListener('click', () => { card.classList.add('is-flipped'); });
    });
  });

  // Flashcards wobble only while the page is actually being scrolled.
  (function(){
    const grids = document.querySelectorAll('.flashcard-grid');
    if (!grids.length) return;
    let timer = null;
    window.addEventListener('scroll', () => {
      grids.forEach(g => g.classList.add('is-scrolling'));
      clearTimeout(timer);
      timer = setTimeout(() => {
        grids.forEach(g => g.classList.remove('is-scrolling'));
      }, 300);
    }, { passive: true });
  })();

  // Final Challenge: 10-question quiz. Answer positions are deliberately spread
  // across all three slots and the options length-matched, so the quiz cannot be
  // passed by picking the longest or the first answer. Keep that true if you edit.
  // the component (progress bar, auto-advance, review screen, medal,
  // try-again reset) works off this array unchanged.
  (function(){
    const root = document.getElementById('finalQuiz');
    if (!root) return;

    // Seit 02.11.2026: Wenn die Sprache GR4AI_TEXT.quizLevels hat, tippt das Kind zuerst sein Alter (7–12) an
    // und bekommt den Fragensatz seiner Stufe (7–8, 9–10, 11–12). Sprachen ohne quizLevels behalten GR4AI_TEXT.quiz.
    // GR4AI_TEXT.quiz bleibt auch dort stehen, wo es Stufen gibt: tools/build_pdf.py druckt ihn ins Buch.
    const QUIZ_LEVELS = Array.isArray(GR4AI_TEXT.quizLevels) && GR4AI_TEXT.quizLevels.length ? GR4AI_TEXT.quizLevels : null;
    let FINAL_QUIZ_QUESTIONS = GR4AI_TEXT.quiz;
    let quizAge = null, quizLevel = null;   // nur im Speicher dieser Seite, nirgends gespeichert

    const screens = {
      intro: root.querySelector('[data-screen="intro"]'),
      question: root.querySelector('[data-screen="question"]'),
      results: root.querySelector('[data-screen="results"]'),
    };
    const startBtn = root.querySelector('.final-quiz-start');
    const retryBtn = document.getElementById('finalQuizRetry');
    const currentEl = document.getElementById('finalQuizCurrent');
    const totalEl = document.getElementById('finalQuizTotal');
    const fillEl = document.getElementById('finalQuizFill');
    const questionTextEl = document.getElementById('finalQuizQuestionText');
    const optionsEl = document.getElementById('finalQuizOptions');
    const medalEl = document.getElementById('finalQuizMedal');
    const scoreTextEl = document.getElementById('finalQuizScoreText');
    const reviewEl = document.getElementById('finalQuizReview');

    const FQ_TXT = GR4AI_TEXT.finalQuiz;
    let ageNoteEl = null, ageBtns = [];
    if (QUIZ_LEVELS) {
      const wrap = document.createElement('div');
      wrap.className = 'fq-age';
      wrap.setAttribute('role', 'group');
      wrap.setAttribute('aria-labelledby', 'fqAgeAsk');
      const ask = document.createElement('p');
      ask.className = 'fq-age-ask'; ask.id = 'fqAgeAsk'; ask.textContent = FQ_TXT.ageAsk;
      const row = document.createElement('div');
      row.className = 'fq-age-row';
      QUIZ_LEVELS.forEach(level => level.ages.forEach(age => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'fq-age-btn'; b.textContent = age;
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', () => pickAge(age, level));
        row.appendChild(b); ageBtns.push(b);
      }));
      ageNoteEl = document.createElement('p');
      ageNoteEl.className = 'fq-age-note'; ageNoteEl.setAttribute('aria-live', 'polite');
      wrap.append(ask, row, ageNoteEl);
      startBtn.parentNode.insertBefore(wrap, startBtn);
      startBtn.setAttribute('aria-disabled', 'true');
    }
    function pickAge(age, level) {
      quizAge = age; quizLevel = level;
      ageBtns.forEach(b => b.setAttribute('aria-pressed', String(Number(b.textContent) === age)));
      ageNoteEl.classList.remove('is-needed');
      ageNoteEl.textContent = FQ_TXT.ageNote.replace('{g}', level.group);
      startBtn.removeAttribute('aria-disabled');
    }
    let index = 0;
    let results = []; // { correct: bool, picked: string, correctText: string }

    function showScreen(name) {
      Object.entries(screens).forEach(([key, el]) => {
        if (!el) return;
        el.hidden = key !== name;
      });
    }

    let currentOrder = [];

    function shuffle(arr) {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    function bringQuestionIntoView() {
      const qs = root.querySelector('[data-screen="question"]');
      if (!qs) return;
      const r = qs.getBoundingClientRect();
      if (r.top < 70 || r.bottom > window.innerHeight) {
        const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        qs.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
    }

    function renderQuestion() {
      const total = FINAL_QUIZ_QUESTIONS.length;
      const item = FINAL_QUIZ_QUESTIONS[index];
      currentEl.textContent = index + 1;
      totalEl.textContent = total;
      if (quizLevel) {
        let tag = root.querySelector('.fq-level');
        if (!tag) { tag = document.createElement('span'); tag.className = 'fq-level'; totalEl.parentNode.appendChild(tag); }
        tag.textContent = quizLevel.tag;
      }
      fillEl.style.width = `${((index + 1) / total) * 100}%`;
      questionTextEl.textContent = item.q;
      optionsEl.innerHTML = '';
      document.getElementById('finalQuizNext').hidden = true;
      // Shuffle which original option lands in which on-screen slot, so the
      // answer position isn't memorizable across questions.
      currentOrder = shuffle(item.options.map((_, i) => i));
      currentOrder.forEach((originalIndex, displayIndex) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-option';
        btn.textContent = item.options[originalIndex];
        btn.addEventListener('click', () => handleAnswer(displayIndex));
        optionsEl.appendChild(btn);
      });
      requestAnimationFrame(bringQuestionIntoView);
    }

    function handleAnswer(pickedDisplayIndex) {
      const item = FINAL_QUIZ_QUESTIONS[index];
      const pickedOriginalIndex = currentOrder[pickedDisplayIndex];
      const correctDisplayIndex = currentOrder.indexOf(item.correct);
      const buttons = Array.from(optionsEl.querySelectorAll('.quiz-option'));
      buttons.forEach((btn, i) => {
        btn.disabled = true;
        if (i === correctDisplayIndex) btn.classList.add('is-correct');
        else if (i === pickedDisplayIndex) btn.classList.add('is-incorrect');
      });

      results.push({
        correct: pickedOriginalIndex === item.correct,
        picked: item.options[pickedOriginalIndex],
        correctText: item.options[item.correct],
        question: item.q,
      });

      /* Review-Board: kein Auto-Weiter mehr, sondern ein Weiter-Knopf. */
      const fqLast = index + 1 >= FINAL_QUIZ_QUESTIONS.length;
      const fqFb = document.getElementById('finalQuizFeedback');
      const fqNext = document.getElementById('finalQuizNext');
      fqFb.textContent = pickedOriginalIndex === item.correct ? FQ_TXT.right : FQ_TXT.wrong;
      fqFb.className = 'fq-feedback ' + (pickedOriginalIndex === item.correct ? 'is-right' : 'is-wrong');
      const fqRx = document.getElementById('finalQuizReact'), fqOk = pickedOriginalIndex === item.correct;
      fqRx.classList.remove('qz-yes', 'qz-no', 'is-on'); void fqRx.offsetWidth; fqRx.classList.add('is-on', fqOk ? 'qz-yes' : 'qz-no');
      if (fqOk && window.gr4aiBurst) window.gr4aiBurst(buttons[pickedDisplayIndex]);
      fqNext.innerHTML = (fqLast ? FQ_TXT.results : FQ_TXT.next) + ' <span class="arrow" aria-hidden="true">→</span>';
      fqNext.hidden = false;
      fqNext.onclick = () => {
        fqNext.hidden = true; fqFb.textContent = '';
        document.getElementById('finalQuizReact').classList.remove('is-on', 'qz-yes', 'qz-no');
        index += 1;
        if (index < FINAL_QUIZ_QUESTIONS.length) { renderQuestion(); questionTextEl.focus({ preventScroll: true }); }
        else { renderResults(); scoreTextEl.focus({ preventScroll: true }); }
      };
      fqNext.focus({ preventScroll: true });
    }

    function renderResults() {
      const total = FINAL_QUIZ_QUESTIONS.length;
      const score = results.filter(r => r.correct).length;

      window.__gr4aiConfetti = 40 + Math.round(180 * score / total); launchConfetti();

      let medal = '🎖️';
      if (score === total) medal = '🥇';
      else if (score >= Math.ceil(total * 0.7)) medal = '🥈';
      else if (score >= Math.ceil(total * 0.4)) medal = '🥉';
      medalEl.textContent = medal;
      scoreTextEl.textContent = GR4AI_TEXT.scoreLine(score, total);
      document.getElementById('finalQuizCheer').textContent = score === total ? FQ_TXT.c4 : score >= 7 ? FQ_TXT.c3 : score >= 4 ? FQ_TXT.c2 : FQ_TXT.c1;

      reviewEl.innerHTML = '';
      results.forEach((r, i) => {
        const li = document.createElement('li');
        li.className = r.correct ? 'is-correct' : 'is-incorrect';
        const icon = document.createElement('span');
        icon.className = 'review-icon';
        icon.textContent = r.correct ? '✓' : '✕';
        const text = document.createElement('span');
        text.className = 'review-text';
        text.innerHTML = r.correct
          ? GR4AI_TEXT.reviewRight(i, r)
          : GR4AI_TEXT.reviewWrong(i, r);
        li.appendChild(icon);
        li.appendChild(text);
        reviewEl.appendChild(li);
      });

      showScreen('results');
      document.dispatchEvent(new CustomEvent('gr4ai:count', { detail: 'quiz-completed-' + GR4AI_TEXT.lang }));
    }

    // Certificate: drawn on a canvas in this browser, wrapped into a one-page PDF
    // and opened as a file. The name only ever lives in the text box and in that
    // PDF: nothing is stored (no cookies, no localStorage) or sent anywhere.
    const certNameEl = document.getElementById('certName');
    const certBtn = document.getElementById('certPrintBtn');

    function wrapLines(ctx, text, maxW) {
      const words = text.split(' '), lines = [];
      let line = '';
      words.forEach(w => {
        const test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
      });
      if (line) lines.push(line);
      return lines;
    }

    // All wording on the certificate lives here, so each language only changes this block.
    /* TXT-START */
    const TXT = GR4AI_TEXT.certificate;
    /* TXT-END */

    async function drawCertificate(name, score, total, medal, withCloud) {
      const W = 2480, H = 3508;                       // A4 portrait at 300 dpi
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d');
      try { await Promise.all([document.fonts.load('900 100px Fraunces'), document.fonts.load('800 100px Fraunces')]); } catch (e) {}
      // the AI cloud character; if it cannot be loaded the certificate is drawn without it
      const cloud = withCloud === false ? null : await new Promise(res => {
        const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'assets/ai-cloud.png';
      });
      const serif = 'Fraunces, Georgia, serif', sans = 'Inter, Helvetica, Arial, sans-serif';
      const INK = '#15171A', YEL = '#F2D63A', CX = W / 2;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = INK; ctx.lineWidth = 36; ctx.strokeRect(18, 18, W - 36, H - 36);
      ctx.strokeStyle = YEL; ctx.lineWidth = 14; ctx.strokeRect(120, 120, W - 240, H - 240);
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = INK;

      // shrink a line until it fits the page (other languages can be longer)
      const fit = (txt, weight, fam, size, maxW) => {
        for (; size > 30; size -= 3) { ctx.font = weight + ' ' + size + 'px ' + fam; if (ctx.measureText(txt).width <= maxW) break; }
      };

      // the AI cloud, top centre, hovering over a soft shadow
      if (cloud) {
        const cw = 700, ch = cw * cloud.height / cloud.width, cx0 = CX - cw / 2, cy0 = 205;
        ctx.save();
        ctx.translate(cx0 + cw / 2, cy0 + ch + 36); ctx.scale(1, 0.08);
        const sh = ctx.createRadialGradient(0, 0, 0, 0, 0, 290);
        sh.addColorStop(0, 'rgba(21,23,26,0.22)'); sh.addColorStop(1, 'rgba(21,23,26,0)');
        ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(0, 0, 290, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.drawImage(cloud, cx0, cy0, cw, ch);
        ctx.fillStyle = INK;
      }

      fit(TXT.title, '900', serif, 160, 1850); ctx.fillText(TXT.title, CX, 760);
      ctx.font = '600 46px ' + sans; ctx.fillStyle = '#666'; ctx.fillText(TXT.sub, CX, 845);
      ctx.fillStyle = INK;
      fit(TXT.hooray, '500', sans, 54, 1850); ctx.fillText(TXT.hooray, CX, 1010);

      // name, shrunk to fit
      let size = 150;
      do { ctx.font = '800 ' + size + 'px ' + serif; size -= 6; } while (ctx.measureText(name).width > 1700 && size > 50);
      ctx.fillText(name, CX, 1180);
      const nw = Math.max(ctx.measureText(name).width + 120, 1100);
      ctx.fillRect(CX - nw / 2, 1215, nw, 6);

      // mit Altersstufe (02.11.2026): „Alter: 9 Jahre“ unter dem Namen, der Satz nennt die Stufe; alles rückt etwas nach unten
      const ageTxt = (quizAge && TXT.age) ? TXT.age.replace('{n}', quizAge) : '';
      const leadTxt = (quizLevel && TXT.leadLevel) ? TXT.leadLevel.replace('{g}', quizLevel.group) : TXT.lead;
      const dy = ageTxt ? 70 : 0;
      if (ageTxt) { ctx.fillStyle = '#444'; fit(ageTxt, '700', sans, 56, 1500); ctx.fillText(ageTxt, CX, 1305); ctx.fillStyle = INK; }
      fit(leadTxt, '500', sans, 52, 1850); ctx.fillText(leadTxt, CX, 1330 + dy);
      const scoreTxt = TXT.score(score, total);
      fit(scoreTxt, '900', serif, 118 - (dy ? 10 : 0), 1550);
      const sw = ctx.measureText(scoreTxt).width;
      ctx.fillText(scoreTxt, CX - 60, 1485 + dy * 0.6);
      ctx.font = (dy ? 90 : 100) + 'px serif'; ctx.textAlign = 'left'; ctx.fillText(medal, CX - 60 + sw / 2 + 34, 1480 + dy * 0.6);
      ctx.textAlign = 'center';

      // what I learned (one column; the text size drops a little if a language needs more room)
      ctx.font = '800 58px ' + serif; ctx.fillText(TXT.learnedHead, CX, 1650);
      let bsize = 50, lines = [];
      for (const sz of [50, 47, 44, 41, 38, 35, 32]) {
        bsize = sz; ctx.font = '500 ' + sz + 'px ' + sans;
        lines = TXT.learned.map(t => wrapLines(ctx, t, 1500));
        const h = lines.reduce((a, ls) => a + ls.length * Math.round(sz * 1.35) + Math.round(sz * 0.75), 0);
        if (1730 + h <= 2780) break;
      }
      const lh = Math.round(bsize * 1.35), gap = Math.round(bsize * 0.75);
      ctx.textAlign = 'left';
      let yy = 1730;
      lines.forEach(ls => {
        ctx.fillStyle = '#1FA059'; ctx.font = '900 ' + (bsize + 4) + 'px ' + sans; ctx.fillText('✓', 400, yy);
        ctx.fillStyle = INK; ctx.font = '500 ' + bsize + 'px ' + sans;
        ls.forEach(l => { ctx.fillText(l, 475, yy); yy += lh; });
        yy += gap;
      });

      // bottom left: the team picture with "From Katerina and the team" (01.11.2026), then the date, a line about the project and the web address
      const team = (TXT.from && withCloud !== false) ? await new Promise(res => {
        const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'assets/team-group.jpg';
      }) : null;
      const rr = (x, y0, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y0); ctx.arcTo(x + w, y0, x + w, y0 + h, r); ctx.arcTo(x + w, y0 + h, x, y0 + h, r);
        ctx.arcTo(x, y0 + h, x, y0, r); ctx.arcTo(x, y0, x + w, y0, r); ctx.closePath(); };
      let tx = 400, tw = 1300, top = 2905, aboutSize = 38, aboutLh = 50;
      if (team) {
        const px = 400, py = 2860, pw = 264, ph = 330;
        ctx.save(); rr(px, py, pw, ph, 30); ctx.clip(); ctx.drawImage(team, px, py, pw, ph); ctx.restore();
        ctx.lineWidth = 8; ctx.strokeStyle = INK; rr(px, py, pw, ph, 30); ctx.stroke();
        tx = 720; tw = 1000; aboutSize = 34; aboutLh = 44;
        ctx.fillStyle = INK; fit(TXT.from, '800', serif, 56, tw); ctx.fillText(TXT.from, tx, 2925);
        top = 2995;
      }
      ctx.fillStyle = '#666'; ctx.font = '500 44px ' + sans;
      ctx.fillText(new Date().toLocaleDateString(TXT.locale, { day: 'numeric', month: 'long', year: 'numeric' }), tx, top);
      ctx.fillStyle = '#bbb'; ctx.fillRect(tx, top + 40, tw, 4);
      ctx.fillStyle = '#444'; ctx.font = '500 ' + aboutSize + 'px ' + sans;
      let y = top + 110;
      wrapLines(ctx, TXT.about, tw).forEach(l => { ctx.fillText(l, tx, y); y += aboutLh; });
      ctx.fillStyle = INK; ctx.font = '800 ' + (team ? 38 : 42) + 'px ' + sans;
      wrapLines(ctx, TXT.link, tw).forEach(l => { ctx.fillText(l, tx, y + 28); y += 50; });

      // official seal, bottom right
      ctx.save(); ctx.translate(2010, 3040); ctx.scale(1.05, 1.05);
      ctx.beginPath();
      const bumps = 40;
      for (let i = 0; i <= bumps * 8; i++) {
        const a = i / (bumps * 8) * Math.PI * 2, r = 215 + Math.cos(a * bumps) * 11;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fillStyle = YEL; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 182, 0, Math.PI * 2); ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 5; ctx.stroke();
      const ring = 'GR4AI · GET READY FOR AI · ';
      ctx.fillStyle = INK; ctx.font = '800 29px ' + sans; ctx.textAlign = 'center';
      for (let i = 0; i < ring.length; i++) {
        const a = -Math.PI / 2 + (i + 0.5) / ring.length * Math.PI * 2;
        ctx.save(); ctx.translate(Math.cos(a) * 151, Math.sin(a) * 151); ctx.rotate(a + Math.PI / 2);
        ctx.fillText(ring[i], 0, 10); ctx.restore();
      }
      // star in the middle
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 40 : 86;
        const px = Math.cos(a) * r, py = Math.sin(a) * r + 6;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fillStyle = YEL; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.restore();
      return cv;
    }

    // one-page A4 PDF around a JPEG
    function pdfFromJpeg(jpeg, wPx, hPx) {
      const enc = new TextEncoder(), parts = [], offsets = [];
      let len = 0;
      const push = d => { const u = typeof d === 'string' ? enc.encode(d) : d; parts.push(u); len += u.length; };
      const obj = (n, head, stream) => {
        offsets[n] = len;
        push(n + ' 0 obj\n' + head + '\n');
        if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); }
        push('endobj\n');
      };
      const PW = wPx < hPx ? 595.28 : 841.89, PH = wPx < hPx ? 841.89 : 595.28;   // A4, portrait or landscape
      const content = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q';
      push('%PDF-1.4\n');
      obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
      obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
      obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
      obj(4, '<< /Type /XObject /Subtype /Image /Width ' + wPx + ' /Height ' + hPx + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>', jpeg);
      obj(5, '<< /Length ' + content.length + ' >>', content);
      const xref = len;
      push('xref\n0 6\n0000000000 65535 f \n');
      for (let i = 1; i <= 5; i++) push(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
      push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
      const out = new Uint8Array(len); let pos = 0;
      parts.forEach(u => { out.set(u, pos); pos += u.length; });
      return new Blob([out], { type: 'application/pdf' });
    }

    certBtn.addEventListener('click', async () => {
      const name = certNameEl.value.trim();
      if (!name) { certNameEl.focus(); certNameEl.classList.add('is-needed'); return; }
      certNameEl.classList.remove('is-needed');
      certBtn.disabled = true;
      // open the tab straight away, while the click still counts, then fill it in
      const tab = window.open('', '_blank');
      try {
        const total = FINAL_QUIZ_QUESTIONS.length;
        const score = results.filter(r => r.correct).length;
        let cv = await drawCertificate(name, score, total, '🌟', true);
        let jpgBlob;
        try {
          jpgBlob = await new Promise((res, rej) => { try { cv.toBlob(b => (b ? res(b) : rej(new Error('blob'))), 'image/jpeg', 0.92); } catch (e) { rej(e); } });
        } catch (e) {
          // a page opened straight from disk may not allow the cloud picture: draw it again without
          cv = await drawCertificate(name, score, total, '🌟', false);
          jpgBlob = await new Promise(res => cv.toBlob(res, 'image/jpeg', 0.92));
        }
        const jpeg = new Uint8Array(await jpgBlob.arrayBuffer());
        const url = URL.createObjectURL(pdfFromJpeg(jpeg, cv.width, cv.height));
        document.dispatchEvent(new CustomEvent('gr4ai:count', { detail: 'certificate-' + GR4AI_TEXT.lang }));
        if (tab) tab.location.href = url;
        else { const a = document.createElement('a'); a.href = url; a.download = 'GR4AI-certificate.pdf'; document.body.appendChild(a); a.click(); a.remove(); }
        setTimeout(() => URL.revokeObjectURL(url), 120000);
      } finally {
        certBtn.disabled = false;
      }
    });
    certNameEl.addEventListener('input', () => certNameEl.classList.remove('is-needed'));

    startBtn.addEventListener('click', () => {
      if (QUIZ_LEVELS) {
        if (!quizLevel) {
          ageNoteEl.textContent = FQ_TXT.agePick;
          ageNoteEl.classList.remove('is-needed'); void ageNoteEl.offsetWidth; ageNoteEl.classList.add('is-needed');
          ageBtns[0].focus();
          return;
        }
        FINAL_QUIZ_QUESTIONS = quizLevel.questions;
      }
      index = 0;
      results = [];
      renderQuestion();
      showScreen('question');
    });

    retryBtn.addEventListener('click', () => {
      index = 0;
      results = [];
      certNameEl.value = '';
      showScreen('intro');
    });
  })();

  // Glossary words open a card next to them instead of navigating to the glossary
  // at the end of the page. The card's text comes from the .glossary-entry with
  // the matching id, so the glossary stays the only place the wording lives.
  (function(){
    const pop = document.getElementById('glossaryPop');
    if (!pop) return;
    const termEl  = pop.querySelector('h4');
    const defEl   = pop.querySelector('p');
    const closeEl = pop.querySelector('.glossary-pop-close');
    // only words that actually point at a glossary entry — the same styling is
    // used on one ordinary link in the parents' note, which must still navigate
    const links   = Array.from(document.querySelectorAll('a.glossary-link[href^="#glossary-"]'));
    let current = null;

    function place(){
      if (!current) return;
      var rr = current.getBoundingClientRect();
      if (rr.bottom < -160 || rr.top > window.innerHeight + 160) { close(); return; }
      if (window.matchMedia('(max-width: 700px)').matches) {
        // bottom sheet: drop the inline offsets so the stylesheet positions it
        pop.style.left = ''; pop.style.top = '';
        return;
      }
      const r = current.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) { close(); return; }
      const w = pop.offsetWidth, h = pop.offsetHeight, gap = 10, edge = 12;
      let left = r.left + r.width / 2 - w / 2;
      left = Math.max(edge, Math.min(left, window.innerWidth - w - edge));
      let top = r.bottom + gap;
      if (top + h > window.innerHeight - edge) {
        const above = r.top - h - gap;
        top = above >= edge ? above : Math.max(edge, window.innerHeight - h - edge);
      }
      pop.style.left = left + 'px';
      pop.style.top  = top + 'px';
    }

    function open(link){
      const id = (link.getAttribute('href') || '').replace(/^#/, '');
      const entry = document.getElementById(id);
      if (!entry) return false;
      const dt = entry.querySelector('dt'), dd = entry.querySelector('dd');
      if (!dt || !dd) return false;
      if (current && current !== link) current.setAttribute('aria-expanded', 'false');
      current = link;
      link.setAttribute('aria-expanded', 'true');
      termEl.textContent = dt.textContent.trim();
      defEl.textContent  = dd.textContent.trim();
      pop.hidden = false;
      pop.style.left = '-9999px';           // measure before placing
      place();
      requestAnimationFrame(() => pop.classList.add('is-open'));
      return true;
    }

    function close(){
      if (!current) return;
      pop.classList.remove('is-open');
      current.setAttribute('aria-expanded', 'false');
      const wasOpen = current;
      current = null;
      setTimeout(() => { if (!current) pop.hidden = true; }, 150);
      return wasOpen;
    }

    // With a mouse the card opens on hover; on touch it opens on tap (click handler below)
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    let leaveTimer = null;
    const cancelLeave = () => { clearTimeout(leaveTimer); leaveTimer = null; };
    const leaveSoon = link => {
      cancelLeave();
      leaveTimer = setTimeout(() => { if (current === link) close(); }, 220);
    };

    links.forEach(link => {
      link.setAttribute('aria-expanded', 'false');
      link.addEventListener('mouseenter', () => {
        if (!canHover.matches) return;
        cancelLeave();
        if (current !== link) open(link);
      });
      link.addEventListener('mouseleave', () => { if (canHover.matches) leaveSoon(link); });
      link.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;   // let people open it properly
        if (current === link) { e.preventDefault(); if (!canHover.matches) close(); return; }
        if (open(link)) {
          e.preventDefault();
          if (e.detail === 0) {            /* Tastatur oder Screenreader: Karte vorlesen lassen (Gremium 31.10.) */
            pop.tabIndex = -1; setTimeout(() => { try { pop.focus({ preventScroll: true }); } catch (x) {} }, 60);
          }
        }
      });
    });
    // moving the pointer from the word onto the card keeps it open
    pop.addEventListener('mouseenter', cancelLeave);
    pop.addEventListener('mouseleave', () => { if (canHover.matches && current) leaveSoon(current); });

    closeEl.addEventListener('click', () => { const l = close(); if (l) l.focus(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && current) { const l = close(); if (l) l.focus(); }
    });
    document.addEventListener('click', e => {
      if (!current) return;
      if (pop.contains(e.target) || e.target.closest('a.glossary-link')) return;
      close();
    });
    let ticking = false;
    function reposition(){
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { ticking = false; place(); });
    }
    window.addEventListener('scroll', reposition, { passive: true });
    window.addEventListener('resize', reposition);
  })();


  // Map pins: the card is positioned here rather than in CSS, because anchoring
  // it to the pin sent it off the edge of the screen for any pin near a border.
  // On a phone it is a sheet pinned to the bottom, so we leave it to the CSS.
  (function(){
    const pins = Array.from(document.querySelectorAll('.map-pin'));
    if (!pins.length) return;
    const isSheet = () => window.matchMedia('(max-width: 700px)').matches;
    let hovered = null;

    function place(pin){
      const pop = pin.querySelector('.map-popup');
      if (!pop) return;
      if (isSheet()) { pop.style.left = ''; pop.style.top = ''; return; }
      const r = pin.getBoundingClientRect();
      const w = pop.offsetWidth, h = pop.offsetHeight, gap = 14, edge = 12;
      let left = r.left + r.width / 2 - w / 2;
      left = Math.max(edge, Math.min(left, window.innerWidth - w - edge));
      let top = r.top - h - gap;                    // above the pin if it fits
      if (top < edge) top = r.bottom + gap;         // otherwise below it
      top = Math.max(edge, Math.min(top, window.innerHeight - h - edge));
      pop.style.left = left + 'px';
      pop.style.top  = top + 'px';
    }

    pins.forEach(pin => {
      ['mouseenter', 'focus', 'click'].forEach(ev =>
        pin.addEventListener(ev, () => { hovered = pin; place(pin); }));
      pin.addEventListener('mouseleave', () => {
        if (hovered === pin && !pin.classList.contains('is-active')) hovered = null;
      });
    });

    let ticking = false;
    function reposition(){
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const open = document.querySelector('.map-pin.is-active') || hovered;
        if (open) place(open);
      });
    }
    window.addEventListener('scroll', reposition, { passive: true });
    window.addEventListener('resize', reposition);
  })();
;

/* ===== Teil 3 ===== */
/* GR4AI Sprach-Globus.
   Die Kugel trägt assets/world-map.svg als Textur — dieselbe Zeichnung wie die
   Weltkarte in Kapitel 6, auf ±180°/±90° registriert und hier als PNG eingebettet,
   damit die Seite eine einzelne Datei bleibt und auch über file:// funktioniert. */
(function(){
  "use strict";

  var PAGE = GR4AI_TEXT.lang;
  var HREF = { de: "guide-de.html", it: "guide-it.html", pl: "guide-pl.html", en: "index.html", fr: "guide-fr.html", es: "guide-es.html", el: "guide-el.html", pt: "guide-pt.html" };
  var KEY  = "gr4ai-lang";

  var STR = {
    de: { q:"Wähle deine Sprache", name:"Deutsch",  pick:"Sprache wählen",
          idle:"Dreh die Kugel zu deinem Land oder tippe auf deine Sprache.",
          on:"{n} Länder leuchten rot. Dort spricht man Deutsch.",
          later:"Später entscheiden",
          spin:"Globus drehen" },
    it: { q:"Scegli la tua lingua", name:"Italiano", pick:"Scegli la lingua",
          idle:"Gira il mappamondo fino al tuo paese, oppure tocca direttamente la tua lingua.",
          on:"L’Italia si illumina di rosso: lì si parla italiano.",
          later:"Decido più tardi",
          spin:"Gira il mappamondo" },
    pl: { q:"Wybierz swój język", name:"Polski", pick:"Wybierz język",
          idle:"Obróć globus na swój kraj albo po prostu kliknij swój język.",
          on:"Polska świeci na czerwono. Tam mówi się po polsku.",
          later:"Zdecyduję później",
          spin:"Obróć globus" },
    en: { q:"Pick your language", name:"English", pick:"Choose language",
          idle:"Spin the globe to your country, or just tap your language.",
          on:"{n} countries glow red. English is spoken there.",
          later:"Decide later",
          spin:"Spin the globe" },
    fr: { q:"Choisis ta langue", name:"Français", pick:"Choisir la langue",
          idle:"Fais tourner le globe jusqu’à ton pays ou touche ta langue.",
          on:"{n} pays brillent en rouge. On y parle français.",
          later:"Plus tard",
          spin:"Faire tourner le globe" },
    es: { q:"Elige tu idioma", name:"Español", pick:"Elegir idioma",
          idle:"Gira el globo hasta tu país, o toca tu idioma directamente.",
          on:"{n} países brillan en rojo. Allí se habla español.",
          later:"Decidir más tarde",
          spin:"Girar el globo" },
    el: { q:"Διάλεξε τη γλώσσα σου", name:"Ελληνικά", pick:"Επιλογή γλώσσας",
          idle:"Γύρισε την υδρόγειο στη χώρα σου ή πάτησε απευθείας τη γλώσσα σου.",
          on:"{n} χώρες λάμπουν κόκκινες. Εκεί μιλούν ελληνικά.",
          later:"Θα αποφασίσω αργότερα",
          spin:"Περιστροφή της υδρογείου" },
    pt: { q:"Escolha seu idioma", name:"Português", pick:"Escolher idioma",
          idle:"Gire o globo até o seu país ou toque direto no seu idioma.",
          on:"{n} países brilham em vermelho. É lá que se fala português.",
          later:"Decidir depois",
          spin:"Girar o globo" }
  };

  var store = {
    get: function(){ try { return localStorage.getItem(KEY); } catch(e){ return null; } },
    set: function(v){ try { localStorage.setItem(KEY, v); } catch(e){} },
    snoozed: function(){ try { return sessionStorage.getItem(KEY + "-snooze") === "1"; } catch(e){ return false; } },
    snooze: function(){ try { sessionStorage.setItem(KEY + "-snooze", "1"); } catch(e){} }
  };

  var ask = document.getElementById("lg-ask");
  var stage = document.getElementById("lg-stage");
  var cv = document.getElementById("lg-globe");
  var pinBox = document.getElementById("lg-pins");
  var qEl = document.getElementById("lg-q"), altEl = document.getElementById("lg-alt");
  var hintEl = document.getElementById("lg-hint"), laterEl = document.getElementById("lg-later");
  var pills = document.querySelector(".lang-switch");
  if(!ask || !cv || !pills) return;

  var ctx = cv.getContext("2d");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TAU = Math.PI * 2, D2R = Math.PI / 180;

  /* ---- Textur ---- */
  var TW = 1440, TH = 720, TEX = null;
  var LAND = "#4FB8A6", SEA = "#DCEEF4";
  (function(){
    var im = new Image();
    im.onload = function(){
      try {
        var c = document.createElement("canvas"); c.width = TW; c.height = TH;
        var g = c.getContext("2d");
        g.drawImage(im, 0, 0);
        var d = g.getImageData(0, 0, TW, TH).data, m = new Uint8Array(TW * TH);
        for(var i = 0; i < m.length; i++) m[i] = d[i * 4] > 127 ? 1 : 0;
        TEX = m;
        kick();
      } catch(e){ /* Textur nicht lesbar: Kugel bleibt Ozean, Pins funktionieren weiter */ }
    };
    im.src = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAABaAAAALQCAAAAABDTohbAAAlG0lEQVR42u3d2ZbjOK5AUaNX/f8v4z7crMoYPGggJRLc56VXV0bYIQyHEC3JjwcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKEkKAa0mlCegCzKZkZQqofEwjZtUKggZGV7OCBUFjIYPG9h/dVS25o/RSyQKqHW/1GRt/Po69fINfVrMgaKzn5tcFkfuKJU9U2Dutp6IFQYOcj5ZKHiiuPPi+qWpB0ODmLYWya0Mjm7x5qloQNIrLeaduf/1Sbvm5bF+nJmgQNMrqOY7+4iCFStBYi3+EwEo8xWoTg64cgL7FifE5jv7iuxfIO0rVAA2CRiE9xwujxkY3K1pAraOLoKPkroCaBUGjwgCtZAHVjltdHAv5WcGCoDHbrBxr+Fm5gqAxnZ+/pTKVKrYUg4iqepxpq9jXflHWz8q0rZoFV+WjSWdFkx5Uo9wsyIofPXorWjbis5dNFbq0nEVa+eNMe0V7P8cFHa8+57GzaBM0jjdYtG7GuLTzlefwchbwIfGwpGm6L+40ZtyiaLqY4jQHWkCfPVo+aDlmkIDavCExgm6CxpxjUlz7/lRhdoYuWLDdYuw/T2UeyUfYhSZolDB0jP3nKcy9uWj5ZQYCT9AwQ6vLhqNzy7SIPEFj4gk1leVINRJdciL+BI2b1Hw296ksr6yHeBf9O76oUW5Em5kHTj9BX10Tr59TGLdf2aN/BZicxyqBVJUXV0UMVC7SJbbsfCKL2b8KUlVeVBf/TsjjP0iWSPrgRpUCs3OcPevNsRqMn+cLQ+5+ermUE/QSev5Q8xvfKsdpEc36+7Qo5ijqOFrzKfeaoaye43sLvx/B8nwtpHLsXxzx+//PcVd3tKkYpSAMVabn+P7V3rklv3miGFI1di+PSb5OYcv0rygcfTdlxoXv1SiRuf0AcixBx/hlEVe+afQNN1c56DLjbFz7dscTmTv/8tx/lMUH6Lz1D84tOaVqh8rOzcOVF+Qxj/zJO68baL+FnqPUYt7eRM8XTIpeVWDrCjp7hi1//1heksfsn+Fs/3fnCKV42/f5fS2WV/tTDL2o2lYVdL6KQ56K36tty+tuvnu3xdHmcufm99fkCKV4x7OUc8frMfSaoltS0FlwSomtS080jV67BSVGqYhTz4eLH6968vvYjdCrO29BQWeDwXngTH4+N4hm4WszOg+k5wbXTfxwapwKoI8JV3ffencS5hXlH/d11atvDvz7n3/dlnbxFnC8WShvrYi2l7Vlg+Utx38Ix+QmGN3SsWJSOnTjz6DmjanMT+fILzbOY18AixRhNl+tv0nVJoVpmqAP6jmL1lg+S+/LgXXfRkMWK8HscTIVP71PzjRN0Evr+ek1fa8u83t5+d+ZB5LNWH5d9Pz9CLmZpQl6t56zel3lxkF5593e2U4649yX4pZqjKrFVT4k/KrnXKCicmOV5YEwnvRzDFYU9IzflTFKlf6zSsBX0vOHO6fvuv0hhiyKDpvEJXfQKHrxWf6S8bnu6djna4Zyk5/jYyTjsqf7dr0OKjvJ1KXLZU9LCZqeT9j5Y1p/D9Z7BZ3HTkLOfnd4dKuKxh9HuDWboQmanrcNa/FqAH7s/bWfE212rrDsX6X/+jl7tRJBM3QLqu9B5wLF8/rWwfj1Kzl+ied1ZZFV2hhVqS3osnreeC79+1qOyDx81cIVj8/OImVhgK4hkNvX3sqCXlPPP7cg8ndYztyKHj2/hWZSPf9uY34GQS86wpy5CuPC2MSgGevxNhmrFB8Imp6P6/n//3mAK71W0vPjx14SPYOgV/fzlksw2t6DseOq5MX0zMsgaDw+3ZYcr/5r0y+qzvMvsfMlh/9KddQ/XyXo5sEt+kCkA0992u7oGLCom7wgO2NCP1cWdEk/v3l4czSIRYxX0/SMFc1cWtDxyJIP4s03FRTn7BR3FvabG2iiadgAS4UR+sqkvX10XcuNjQ03ekfjdJmesbgVfUg4e/k02NmIIer65xjto0Gg9GMEcu2ENd54/jOq51y1xM+YWYrFn/OS61ZOtn7RnLGU+BlTO9HjRosWTrZ/1eRnkDNB69HziepxXV3yM/j5Wv4nKfxsoQfGrOL/CXrds4ZYPJIGaLws5oiICQrcZXYr63lnRUbX20mAW4a3HLmIFxB0hVsKj9VOXhVKfsaUU0yM7mcTdOHSu2xh4meMPBpvGmEGLeL/LZOttfy88Wf3OjyCnzFLx8f+XzFB4xI/dxugf+1y0DNGnci27G4OXr8E7aRh90vnJNUdLuNYvPhnezDBgoKu0aO5737s6HvghmZg+lGLnK/P05dnj+Yi+c+3B2GGXlxps4/QVQWdm481C+Vpt5+nL4D8eBAUvfTIObugl/hW7/iU0KwegeLnSO92gIKj60r4TGYzpjrUsnqK/b8ya54ODNBzV0BuPgiOrjgebzmbyrlL/5918/nzRys99o6PqqaXnV//e+6U7gwzdN0JOo792sSJOnYFR8yd5h1HQdGLDFubsz5B7de8k/DJk6q2/drsq9J1v7ZQi6Nq8iaofc+DLtbDNT/zbNNeDK0xZ4OgJxmid3xBt1N5oMgITdDTKHprraVOM4ehiKEJepY2zi3/vNJFv04UiLQ+BD2PoZOStKx0r1VGTvrm7P54MUDnKjVw7KmnrL7c3JRzV78J2gqyVtTCTLJUzcfcnUTQhWo3Ft4Eye0/w9Cz5jjvqhyCRoMac6vK5+MMhl5M0XNn2zeqTIXLnLH6LLLW8mqCnm4INP89XaVy26/kQwjXm6LnHskw0Vl/PHFMLlYFeeQonHgsK66ZL+SwxTHb0hEd1JMTGTov/C2UOJec+cuDbXHM1s4pNU3/CfPWwgLf62aL42U/j73uRlv5xESJ2X0U9FyYBncojVz8JuhJpdX42UhzOCwP/Ts/O9uddhAl6Dc5n8HQqRe/nfTmwQ5GbUPPKm8fEq5bmN9frchmV3SNEoZshNhSF3NWggnaKXHlvMilyphhUCboQ6OYj1DnHqA9oHUVQ29J9IvHZI3d5ASNSWbN3PtD9Kx8px+iCbrUCRFynhUH1xv69xQ9eKP7kHC+URKPN4+NSk+UWrRvY2vh5ESDmEHxhaBjNVnHJIn58teyMA6X8CTPHbPFYf2aNi+yg8PnvhFTfLcOQWO61dK3VuG8oeeAoE3N0xa3LQ78qIhyJUHQmEZ3YX7GYos2QS8/QsdEhg4bz1jK0Mp99XPnr5cdRZ00hQ0QA5YJWoohgzBeETT6OyyrNCI/M3QN3En4vMGLnx/HC5Els6GAoeuUsQl6vREsyl8HYZkxQxM0Ctq5RGXzM0MTtCGsgJ2z4rEu9xgV1IWgy58kvbRz0ae+mZ9Rp7AJehk//z22rGzoqJpArNjBxo1F/Pz9hsGXFovZsxR1M4gF3WaCXtHPL0s4qhwmP6NEDRD0Gn7eNGTMdvld8DOK40aVxfycP42WE8/OkQVPatGyJGqNUPhjsHofn33fdY5a6fp5UAbodQX9vCIIulTHF/zGu6jp529LKj/z86s1m6CrNXvFU6VcIun8vLSfaxnah4TvXVbRXPyMBTTtWIo2d/E7hWOBFGJxNWeZcjdB8zM/o1hx1/m8mKCfNjc/8zNwP66DXslgZQ8uyz76CSfLe/KH9xN07QH6q7YqXfwcZmdsLJaYvYHxt8MrXcERVZMEfCj4rNILJuiqEqBnLOvnOmO0Dwl/D9D8zM9Q8QRNA92KlZ/BzwWKxx70zwE66xcrP6O4n7NKW5ignezxM6qdMZZpAR8S1hugnRW9iQvPLzuRTNkXBG1+XmOA/hOWYGh61s0GaBkdQdDRQ/WYoeCLfNmOCRpl/Wz6MD7Pjg8JFaxQoF6Oi2SfoP+bz0rscNjg4OeF9Bzl82+Lw9C4VihsQa9S7FEh1wRdqWf5mZ75+cuP+My/jqAL7HBE7QydiwQ1r3iuOP13X5mgVyvZRUORP/+dsNU6Qc81nqWSnbttN31tebz/R+KuWeyTPnDUVRw1BMfPG/383wf/8SKMIlm02HPKpZegS1QsqzzivZ/j1z+GYIKgQc/XjM8f5ucdQRLPmmeLM47QBE3PNfz8sXuDhzEdPiSc+1Mhktnq5z2x8si7cQr7dypypaI3Qf+th/m60vS8w897jC2uA9V4vBypFlhHTdCm5zonQXsjsnNSNljfvP4+M3TxLjBBzztZiMF3Kx+ISLz6v/E04EJ+3ZqbG2u9+KJJ0MbnGuPVsQUr9v2DqN+l6CaGnlDmtjhmbDye+Kvn3NDAse30OT7H3C7HlYr+enq0aOC1+iMfs32faKyZpGeBeH/xc24J26vn6bz4ZYa+qdrzSDtM/8VXBD3ds+xi3Sz9CsRbP+fW0L0Ywp+fYhP0XRWfKwraFocldd5AvPFzPm/X2BHS52fVHqd0/eJ8eHtp/lQR9Lca4OehDzy3dl82yTMXz23oLFL2q2f/xzwmX+Nn67IQPr/CmrdvKvvcmtCs0j0us5sqa9bT85d/5763iy5/BLrWfy53xCuM0ClZa0zR++OYvkNrkMrPLenMOg2k5/9+1JRytYage0SSri+q/A3X5mShDvIhobV0NT13+UjY1xxe1QZ5QYGMgz3oWczHzw3br08Ph73pC0o/DjdGTH/sel6eFslVrFtL8zvq7R2iWaqHNP4UXSVNzTPF0FM76vfdn1myiWxxzJA6fv7Tgw3tR6RTN+f+3aQ5m4igrR+GcczYFbGrSyZtIoIeP3v83EepDD151mOBb2on6OHzx8+9hMrQywzb0zYRQU92IsfPy72kxC/cQtp/7M6Sn875iRWqaInz2yzZQQQwdG9JT//sxKb3jllLaBVD1/QzAxC07LwNdG7OBT3f2AhF/cwAQzeY7FyXmyZfm4WbWiGr9g8FDNxkknNhZjxQdGZTZdX+cRUH+Pn5m/LzNDVQ1s8eN3r58q/tRxXArgc74PIExdGWI2hsL5XtDw62w3GtLfP/g87N9ZrOcRDBjgCn3AzoZ0wsq6zaOiboKysqG5UjgCU6hwU6Tmpx6tWlxgCN/SN0rHLIRNAutCk1/IyuusqSTWOLo3stMQw/w6xJ0EOWy/tPL+iHnwGCvsnP+WGVj2JfccnPAEFP4uckXX4GCHoGu7z48ksS4meAoC8eoHPj6Bx/njZc9lJ7fgbOnYujqQ9i12WZ+XhmaInJZRvSysRXPNDRCP9tW8Tm9/3Zl/Kyrp8Zmq/+wxZHP7eQLD8f88+fFd40bZ4kkV5OiH1v/L0ZQyqWFtD3JZ6k1+0LD+zvlP29L5Zr1yE/fzvwf82cyoGU0MELcfyNQxr04/ezKSO0CRot02/d4+dzB/+3gtJ3b3ESmsohTryv7Q0dKRR0ZYLeVhFxSRlZJ0npyVod6mJ1CJooB9TTymb6/oEER6/dngQ9RlGEJeKrn5cepH/sOQdJm6Dxwo+XfRWKHny4w+eFog3S69YFQX8sgrimjIKb/vrZTvTvR9VS9Iq41ftXI+Tn/2I+EIcLViuRgAl621SHq0JdxEotDuPHFdCr+zr+xGSpliToDa1lkrnYz1myjA462ojwM6ArRcQWx5NKOLXJwebYXTRO4nb1Va7TZCboT47VHtefxtY4H7BUdz7bMkGj9TQEPXfBZJF1D20xTNDbqsE0ZIAee4T+dj9Lueuml+0/E/TnTovRXsgA7cTro7xq3425TC8R9MbOOt1rydDrzUkdDR13vrnCuApbHJ8rokmdZ9kx0Sw96nFExW4kaHQoEmpec6WJrq++iNhiYVcT9OW17d6DlQYlu1p9QrhKC9mD3qLUeDw2b+m93WjOr//77NYo/Vyk8/pvAG/5RKPANvTiHUHQl9R2bv2PuWhNlhyIMh4uoefnU9jiGLGx7YLUMEvfJC6wCx3L35FA0KPW9qKOrncNh10r4zNBD1QeucgJPD6Xwao7Vr3G5/WwB/2uQvLd/33dmme+CZzLgXfLWngeNNqeYm2pqH93NL4+UsFG9PTFc/sIPekUanom6N3lvVmXB736367zworOaodik+OInWNfZxbGFseHOjhkjDz6ROl88V90+DK103o4/vvQpDken7TpGSPr9IPO327bPBbXlLGNK1PNr/Pu9gjVOBZlQpoJWxz7SmZr/fy3N9F8k8Il0pNVTl5RlwbGotji6HXe2lGjqY5nK5b22x23lEBcU+AwQc/txnJTdFRs+ix2UN8/u+vyrS2s75TiXPG03CeNM0Ua9YJb70tA4u9nvEN8FJGt37F9whhJOE6t7q0MHecbKYoFt+63NDU3dLu7XM++4UnnJyO9xR70xAtjqmfcXa8nd9c97M8E3XaEbjEMxaZ3+vvTWT+HWbRbO21yXDxBR8e5PI8dWK5hMB8S7i3TzNNFse8+qYXW0Cx9ZNG4Eq/7veg55R24jPXr43iLT+AEvb+Wzho6Gv90hRIt22bZY6m9ds3+fLVGnIpO7HinJ8VS29C2OI70W3T5uOX1GdzLT1KyShbr70Q23OSIawMdPRMYz0S9761KO8wEfbiebls5v1yAan2dZgaa9hPdK/7oiO1XVa/1qSJBHzN0dq/3eHrO97OQGXr8k4NonK64oeDHOXVa7KoPDX7x2Xj0+HNscYzdY18eSZh3t2z2ebe86nhyLYeZoA+cjg3W/h5uPvric2Cjdbb5OU6Ex0pO0MMo2r2xK7Zdu48uol65uFWFoAeSonJccIT+einZInWuJYxf8y78wv4klIXv+o2vGxx3F072ebc8HaKDb2MPGk8ryt4vdgro7DZ0qQs4QNAc7WRulFOEBoauHiJYJO+uLQF/Fb8ofq3d+V2OuLZeo2MbnHi7tR5QaoJuM0jzLrbN0NMMU3Hx35dzhIWga0vamdzLAXqN06yjmxwNZ4Beob4mhWvNQh7Y3+M0FnhaIPn4c+v37itWYpYGON4B6TR09eXo0lFJyPcEbIXF7fjFdnFxjZ59yzwcoP2vbosDO89FKRgvxHLshpUbCipu/G1TJUE7L8HN51hxYznFmB1gf5Cg75+iVeG6Zs6v2xuxtZYEbt0BiKD7OZqh8Tb3caqMxlZg3NRcBI3TNcrQqxs6t3mm38cZXb8G9sY1rxwus+tqaCrGc6vEXxPmLTNo79K87tFXOeOyQtAjKzoflWvqlLFWPdPavfdxy7nf2GNzFmwogrj3DEz8H2s8i2O8zGfvvy07BiVX6Sh70N0bMfh5U1suth1k90tcCbrcrJRaC73LMpQKQRuijxRaPjILFueSJxLWo8N1kOvUknPse7vx1HfOR/34rCmkvPW7AOO2pEaD1y1mNFdxXNWK2b7i00I7+bIULzKccgqNPcKQGKdfoUY6c/EWzBvSmZ1rKL+/ajaq3qWuiyLouyXU4MqiEhm1JXt9LjuvCj/P8No8iPfnfSlJ0Li/I7J8Thl6CENHl1ffciXlPj/Hq2OopTR70Nc2XL4ouWiorrTsVvDy9AtWPjmubPSi8aGnCBoHWy9f1V20GyinvG86jNC/qqHcDfBx8hbA5WrErFXoVH7/s4ZXiYz+3Brynjscb5O8x8/x9hhKOc2NKtf3XLdnSObfzRKuw5EFIC5/R/PzW2xx3NMWnUrt78vOeHJsk2OFE9w4/NFkLnjab4KuNkbPPG3YcLs55HFTms3PBM1GYoKtq3sDGb57nGm8+7+fXm+pIiHoslO0/QLsXBPjr547P5Mr9up5RzmXKnx70Hd3R79ymvF6aNvQl59QxIdb87pWfuv7aMtB0Pc3IUUz9EAhz1a113L5Wfa5YLY4BmiQjiU339OjbUPfFfKBL9Bcd9UmaIpm6NUjEdG3Bi/2cyWd2+Kof2bv2Rz8vPm9slnRGZ9N0Lpx6xSdQoEbR+C8sjoqFZBmmPU8rnKqfVB4V75afRiXzQ5ow5M2Kj+MwwS9TENONEYbGyoOG4fqL/cv3sEKmHVwDKHQmZviHj1SFw1e7OMI7Wl2mHcNmGSMNjhMmoD39bW3+PLAa9QqHYJezkpzKDrUQsWTwGz6as+CVaxwCHrBrpxC0aESVo9+Hvhzq5UNQS/JDIqOWNfRce8bx2R+Lryc2+ub6gxxudQv+mFh1C3g849Hitc/HyoBDE3RMtNd0FkwOgewxWExGFxW6+10mJpcZ6kW1OVc2U89WSNLp7/eailnETRBzxyjGCyiy7dkNjlGfiZofl4l/aklJzN0Uta/2ING+SFkql3s2f1j5BNOs578V52iY41YR9cBOusUN0GvbZEQXP14Q6jj8K/v2b4uEE1bHHCu6I9sfxRvN5aO+/mTnlPZotKIFwKsG68O+Bk/x55fnT+gJmj6MEP7Ay89nj7zc5bsIIIGQ/vzZh9kMosOOL7V2wC9kKFHjvIqfo6TbZCxUu8Q9Eh+Dppe1tD8vFW1+ec1lmgWgtajkPvL1sMmx5nrBNUe9EADNHhw6fhrA4Ie2M/kQVxLH1YK6i9scYzkZxMEP5cvdXOICdr8zAz8PGq5pwGaoKf0swGan1c4tFYXLccCUbXFAfBzv4N7cWPJuaOOb/+ThYNK0JoUUn/DiWM8PZM8ErEfnv70tI5QHdhRqP/lIRXEVeHWgQNEPA5mJhr0GkFjd82kolhO0LFKhX88+t1+zr1RzG8/PomsCdoAvVJZpP4b1NC5L2C5O4759YdzliS4ikObzrARIPFoVrA/ryIZ+Ul4BM2Jz2tYRvh5vKOMV93ysWBzj7KVCL6WzZAXQUfdeIvwKFGPfZmJTz8cZxI/Yj5cZodXJW3x5ufZIvbi+7y3rcsj3oeuSAaYLca9izBKxltshwn7rgk6dmfxwIOjQwfiR1WOfZt31Au4sI4S9z2XccRFWRwqM7Y4iGPrkA9+Pny4OU/EcqTkEDT2jfrg5y6G/vATcWm1D5MfgsZKw/QgX0popRs8YsMomqB1635L8ws/dxihN12O9+6fs2mZxwi94EYVHChet7Hwc4ujjo2B2ebnR0TE1VXeuRUIepy9A4peQ46rnn/E4R+JHb/VUtJ5f9s6WR1AzDHlsy9i6piL2wihjy3piQ8/Ez3zHBu6V7UQNEVXMXQsX+4fg5G7fmJPWLNlwvKKhBL0ACUbDxsGyxg61Pv5YOTxsGajjOU1CSXoEQQ98WduFK3hjkc+2iUwOib/7SYLQS910sfQpeOu3wYw9P7sv/l2LpfZlSaKNdw0cWfKISo+b2mcOFXkl17BRNAgCuvxaobe+9v5Ss+hYpY65WO60pHXbk8C32SbI3qn/8UjJwmaoRm6TOS1WydDx03pDxVD0ARdJvTa7UXgTwTmxDf/5Pj5tAfNb0KPuwN/4oO3uC//F9QPQdPE8qcAuL7mWyq6MgTN0MAIRZ+TOfqSSzUJGiyBQfx2taNj+NrxwH6wHG4qnCc6zkkqKjTXQuTcfSbw+q1D/GPgAggFo04Julzk9duxBMRgBRAKRpnyM0Gr/d4hzLGz6ENCABOt8I0/SBz8sVk+JARwt6H3OTdfPQD0kGzjxaNLc4TTIKdcS55pq6C7Aq/h2mUifv1qk7u+49OfRNCqk5+LRl7DNU1GvJRrx7+HoJUmQRuhtcP90c27U2gPGnSDierq0hX19q8L1WBG6MXLxwhdJ2lxxVtdmkATNIAZJ4O8Rpw/rzGJyw8URmgDtKhNnry45q1CsSg2fq4cdT3XI31Fo+pOQrojGivx9E1TtRgJmvBW9jNZaprfRTHQVwf4kBD8DAxaEyZozgM0zaCYoIcqttQXBui0WKsJEzT4ecj3zYHXjnFLcUe8cqZvpzVBG6HNSiP+VWmG7pjul998OFpREDRDrzpAD64Rhu68FKfvpkWVua5g2eSI4Uu9eTSVsT/L8frHRwm+CdoMbVnH5D0z87DzHh8Sst+afs7h/yifR5wMZoUAEjT/waIhmIMmgKAZGlhyfJ6hzwiaoc1XTslXTO8UXUbQDG35EMD1xudnWRhwhXQVx6A9bJpabICWcJEkaIbGNFYxaPd08yTRJWiGhqFvuRDGh5cY5TZDgmbox/nSxqkA8rMF7gU+JJypkcHP+B2/bNJbOWJSCJqhwc9r6dkEDYbG6qfnc4dvjLwQNEPjzozy8x0azVkWSoJmaAzpZ6nf4NmeVh3C2ATN0LgsmebnURSak8zUBM3QkMrV/Pzrl0ddKQlaW+O2RKa03+Tn79sjL7ZKUvejfyUqmRFCGjv/Cp15RQZj9GXSnYQzjF52Kp0HoccKO3xn2eIAX/Z/u5jSDuPq+arQ3Z4igqYTIR3wzaR8DG3ebWiCphPcMT4boIcfn0fIEkED4y2uVuRhZ1qChoatE1GZazs9X+7n1PiYaXAIEW0SLNfYzdIDd2bDBG3iA+aYnhc8aNdBY9klr3vDW1RLnEDe+fVXJmiQzh2hssMxz/B847sTNDOKKMa28+17G/f9AQTNJyLqzzI8D2poggZ5CBU9D2poggaHjtXwxD6cnu+DoMHQGNPP/hiX2U1lk/srltCEeEE7nzyGEyk1QWNpedAhP3f/i078qgkabCbG/Lzhb4qzh3PgBUzQWNsd/Q7KJ1yHI1ckdBGnq4ugycRsJ8XG505/11lF2+IAc4gyP2/6y+JgSo8fEkFjcXH0uzYm6baUn+9oH1scMNiJMz8P+scRND5ro7Y3YpgX5mfLxw9scYA1YIAeFIIGPYs1BsUWB94pYwlnhD8Dg074JmgwxhDhE+2HHQ4TtPJljCHtLdogaGw3CGNcub6J9iQD9MV/IkGDMOLu97Qa4jn2oGGeuyfGKdogaGDMNS7cDI5P2OKAAbrDAYdAg6DX4qrPJ2gDIGgAAEEDl+IkBAQN8DMIGgBA0MD0I68BGgQN5+cCCIIGABA0zH8CCBA00MWq/HwYT4MmaACYZf0laGDiBoYJGgQD4QNBA/y8KinBBA2G6Xfg/AyCBj+LHggaAD9fhIvsCBrgZ8yTY4IGxzQ5dn4GQQPWNiyTZIIGyQgdTNAAP0OWCRosc+nh8zMImkCFQGKwVJr/EXbQjLjdT8qzCRrgZ8wDQYNozkRA2FQHQaN7jRDNoagJm94jaEDXYkEIGlRzMAjGZ6XRG1dxgJ+FbPo0ZNFkEzSA6ZfI6GrpGOIYMT6pDIaIr4DdXdpxZYMQNO4UtCrYGWABu7m249IWuTHdtjhAN+JVKAHRXNGt8p0HXkmtGaHVwK4AC9fNpR0Xd0k0PMDdr+UyO+OIEGwPR7i0boZ6bZmlpgnfvXLY4lDv2HiKLFTzVGvkcO2R2tOJoPx3i7FQ3V7ccXmjtPdzaFCClv22YRan++s77uiUDvMzQRO05KNSkcddrRIdDomgCVrugdO9En3+ln0v6yqO2YjhXggo2Ctj9IerONQuULXKc/b+MEGvqVZ+hma5pT/2rRkErW4Blf7tl8bpD4IGwNBD6pmgFS2g2Lvr+ehmOEEvqFd+hn65bXpOvVqcvLBigVU65rJPBkOvqjc5B7Z3TFz49jveyxaHMz5g9aKPK/28BzeqKFVggbLPKTtCuxY9Y5Nw4EPbxD3NGvqVoOUbmH9RsAc96QkbPwP1h3Z70LwOYKwzXRP0iqrlZ+BCPTd4drsJmtSBRYbZuPj9zvegpl3m5EmqoV8uaoRs1YMm6FnH4RQD4LA84/F45GOsJyMR9MpGFwLgh0Q7KLrt5ORDQgCri7rdy2XbIclctUhlSTR0S+fWyPY9aIIGwN2dh+ej2IMGsLahG8zQG+Ts3gUrvzwD+5slLujEY+9hggaA3nPSwTXAHvS8mIqBm5sl+/rZBK08AfQcns80oAkagBml3/B86s0JWs0B6KjnM41K0ACMM3v9fNE7E7SaA9bulv19tGd8PtWlPiQEsIahG93qt+tlTg5RJmgAixg6Wjj0Sj87SZ6clGbgTMdEn5Zr1He2OAAsNEX/MGzH8bnFWETQANZS9OPwVxRec22dc9/CZ2zSDNzabS07zgS9RmExNHDpjD7cS8EIDazea21bzQQNAINOvAS9yNpvhAYmszNBA8CYciZoANgs4bxUzgQNAOMNzgQNACdG6Es+1vHZ0eykTAMXt9tl3eRpds6xAOxqt9DeaDtCSzTQpuGu7CUTtBEawKAN50NCJQVgUEzQAEDQMB8DIGiG/k6KEUDQAACCxp4RGoDWxm2kPAMmaFT0NwCCRr9TITMyQNAwQgO4aPASglUkLNWACRoAYILGrhlargGCxqiGlm2AoGGIBkDQMEQDBI0qhpZygKBhiAZA0NipaEkH5sB10BZeAASNSw1N0QBBg6IBEDQoGiBoUDSAATpYCMqTkg4QNOaQtZwDAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC7k/wAHpEGa9jMNjQAAAABJRU5ErkJggg==";
  })();

  /* ---- Kugel-Renderer: Rückprojektion je Pixel.
         Bei fester Neigung verschiebt die Drehung nur die Längengrad-Spalte,
         darum werden die Tabellen nur bei Neigungswechsel neu gebaut. ---- */
  function renderer(G){
    var c = document.createElement("canvas"); c.width = c.height = G;
    var g = c.getContext("2d"), img = g.createImageData(G, G);
    var buf = new Uint32Array(img.data.buffer);
    var idx = null, row = null, ub = null, builtAt = 1e9;

    function build(t){
      var R = G / 2 - 1, c0 = G / 2, ct = Math.cos(t), st = Math.sin(t), n = 0;
      var a = new Int32Array(G * G), b = new Int32Array(G * G), u = new Float32Array(G * G);
      for(var py = 0; py < G; py++){
        var ny = (py + 0.5 - c0) / R;
        for(var px = 0; px < G; px++){
          var nx = (px + 0.5 - c0) / R, d2 = nx * nx + ny * ny;
          if(d2 > 1) continue;
          var X = -nx, Y = -ny, Z = Math.sqrt(1 - d2);
          var y = Y * ct + Z * st, Z2 = -Y * st + Z * ct;
          if(y > 1) y = 1; else if(y < -1) y = -1;
          var v = ((90 - Math.asin(y) * 57.29577951308232) / 180 * TH) | 0;
          if(v < 0) v = 0; else if(v >= TH) v = TH - 1;
          a[n] = py * G + px; b[n] = v * TW;
          u[n] = (Math.atan2(Z2, X) + Math.PI) * (TW / TAU);
          n++;
        }
      }
      idx = a.subarray(0, n); row = b.subarray(0, n); ub = u.subarray(0, n); builtAt = t;
    }
    function hex32(h){
      return (255 << 24) | (parseInt(h.slice(5,7),16) << 16) | (parseInt(h.slice(3,5),16) << 8) | parseInt(h.slice(1,3),16);
    }
    var LC = hex32(LAND), SC = hex32(SEA);
    return function(rot, tilt){
      var t = Math.round(tilt / 0.008) * 0.008;
      if(t !== builtAt) build(t);
      var off = (rot * (TW / TAU)) % TW; if(off < 0) off += TW;
      buf.fill(0);
      if(TEX){
        for(var i = 0; i < idx.length; i++){
          var uu = ub[i] + off; if(uu >= TW) uu -= TW;
          buf[idx[i]] = TEX[row[i] + (uu | 0)] ? LC : SC;
        }
      } else {
        for(var j = 0; j < idx.length; j++) buf[idx[j]] = SC;
      }
      g.putImageData(img, 0, 0);
      return c;
    };
  }
  var drawBig = renderer(420), drawMini = renderer(64);

  function paint(target, g, draw, rot, tilt){
    var w = target.width, cx = w / 2, R = w / 2 - w * 0.035;
    g.clearRect(0, 0, w, w);
    var src = draw(rot, tilt), S = src.width, Wd = S * R / (S / 2 - 1);
    g.imageSmoothingEnabled = true;
    g.save();
    g.beginPath(); g.arc(cx, cx, R, 0, TAU); g.clip();
    g.drawImage(src, cx - Wd / 2, cx - Wd / 2, Wd, Wd);
    g.restore();
    g.beginPath(); g.arc(cx, cx, R, 0, TAU);
    g.lineWidth = Math.max(1.4, w / 620 * 3.2); g.strokeStyle = "#15171A"; g.stroke();
  }

  /* ---- Marker ---- */
  /* Ein Punkt je Land, in dem die Sprache zu Hause ist. Die Mittelpunkte
     stammen aus Natural Earth (110m) und wurden auf die Zeichnung dieser Seite
     gezogen, damit kein Punkt im Wasser steht. `main` ist der Anker, auf den
     die Sprachkarten drehen; die weissen Punkte warten auf ihre Uebersetzung. */
  var MARK = [
    /* Deutsch — 4 Länder */
    { lang:"de", label:"Deutsch",  lon:   10.29, lat:  51.13, main:1 }, // Germany
    { lang:"de", label:"Deutsch",  lon:   14.08, lat:  47.61 },  // Austria
    { lang:"de", label:"Deutsch",  lon:    5.97, lat:  49.77 },  // Luxembourg
    { lang:"de", label:"Deutsch",  lon:    8.12, lat:  46.79 },  // Switzerland
    /* English — 22 Länder */
    { lang:"en", label:"English",  lon:   -2.66, lat:  53.88, main:1 }, // United Kingdom
    { lang:"en", label:"English",  lon:  134.38, lat: -25.56 },  // Australia
    { lang:"en", label:"English",  lon:   23.77, lat: -22.10 },  // Botswana
    { lang:"en", label:"English",  lon: -101.57, lat:  57.75 },  // Canada
    { lang:"en", label:"English",  lon:   -1.24, lat:   7.93 },  // Ghana
    { lang:"en", label:"English",  lon:   79.59, lat:  22.92 },  // India
    { lang:"en", label:"English",  lon:   -8.01, lat:  53.18 },  // Ireland
    { lang:"en", label:"English",  lon:  -77.32, lat:  18.39 },  // Jamaica
    { lang:"en", label:"English",  lon:   37.79, lat:   0.60 },  // Kenya
    { lang:"en", label:"English",  lon:  114.68, lat:   3.55 },  // Malaysia
    { lang:"en", label:"English",  lon:   17.16, lat: -22.10 },  // Namibia
    { lang:"en", label:"English",  lon:  166.60, lat: -41.00 },  // New Zealand
    { lang:"en", label:"English",  lon:    8.00, lat:   9.55 },  // Nigeria
    { lang:"en", label:"English",  lon:   69.41, lat:  29.97 },  // Pakistan
    { lang:"en", label:"English",  lon:  144.33, lat:  -6.65 },  // Papua New Guinea
    { lang:"en", label:"English",  lon:  121.54, lat:  15.75 },  // Philippines
    { lang:"en", label:"English",  lon:   25.12, lat: -28.96 },  // South Africa
    { lang:"en", label:"English",  lon:   34.75, lat:  -6.26 },  // Tanzania
    { lang:"en", label:"English",  lon:   32.36, lat:   1.30 },  // Uganda
    { lang:"en", label:"English",  lon:  -99.06, lat:  39.50 },  // United States of America
    { lang:"en", label:"English",  lon:   27.73, lat: -13.40 },  // Zambia
    { lang:"en", label:"English",  lon:   29.79, lat: -18.91 },  // Zimbabwe
    /* Français — 21 Länder */
    { lang:"fr", label:"Français", lon:    2.34, lat:  46.61, main:1 }, // France
    { lang:"fr", label:"Français", lon:    4.58, lat:  50.65 },  // Belgium
    { lang:"fr", label:"Français", lon:    2.34, lat:   9.65 },  // Benin
    { lang:"fr", label:"Français", lon:   -1.78, lat:  12.31 },  // Burkina Faso
    { lang:"fr", label:"Français", lon:   29.91, lat:  -3.38 },  // Burundi
    { lang:"fr", label:"Français", lon:   12.61, lat:   5.66 },  // Cameroon
    { lang:"fr", label:"Français", lon:   20.37, lat:   6.54 },  // Central African Rep.
    { lang:"fr", label:"Français", lon:   18.58, lat:  15.33 },  // Chad
    { lang:"fr", label:"Français", lon:   15.13, lat:  -0.84 },  // Congo
    { lang:"fr", label:"Français", lon:   -5.61, lat:   7.55 },  // Côte d'Ivoire
    { lang:"fr", label:"Français", lon:   23.58, lat:  -2.85 },  // Dem. Rep. Congo
    { lang:"fr", label:"Français", lon:   11.69, lat:  -0.65 },  // Gabon
    { lang:"fr", label:"Français", lon:  -11.06, lat:  10.45 },  // Guinea
    { lang:"fr", label:"Français", lon:  -72.66, lat:  18.90 },  // Haiti
    { lang:"fr", label:"Français", lon:   46.69, lat: -19.36 },  // Madagascar
    { lang:"fr", label:"Français", lon:   -3.54, lat:  17.27 },  // Mali
    { lang:"fr", label:"Français", lon:    9.33, lat:  17.35 },  // Niger
    { lang:"fr", label:"Français", lon:  -71.50, lat:  47.40 },  // Québec
    { lang:"fr", label:"Français", lon:   29.92, lat:  -2.01 },  // Rwanda
    { lang:"fr", label:"Français", lon:  -14.51, lat:  14.35 },  // Senegal
    { lang:"fr", label:"Français", lon:    1.00, lat:   8.44 },  // Togo
    /* Español — 20 Länder */
    { lang:"es", label:"Español",  lon:   -3.62, lat:  40.35, main:1 }, // Spain
    { lang:"es", label:"Español",  lon:  -65.15, lat: -35.22 },  // Argentina
    { lang:"es", label:"Español",  lon:  -64.64, lat: -16.73 },  // Bolivia
    { lang:"es", label:"Español",  lon:  -71.17, lat: -37.34 },  // Chile
    { lang:"es", label:"Español",  lon:  -73.08, lat:   3.93 },  // Colombia
    { lang:"es", label:"Español",  lon:  -84.18, lat:   9.97 },  // Costa Rica
    { lang:"es", label:"Español",  lon:  -78.96, lat:  21.63 },  // Cuba
    { lang:"es", label:"Español",  lon:  -70.71, lat:  18.88 },  // Dominican Rep.
    { lang:"es", label:"Español",  lon:  -78.38, lat:  -1.46 },  // Ecuador
    { lang:"es", label:"Español",  lon:  -88.87, lat:  13.73 },  // El Salvador
    { lang:"es", label:"Español",  lon:   10.37, lat:   1.65 },  // Eq. Guinea
    { lang:"es", label:"Español",  lon:  -90.37, lat:  15.70 },  // Guatemala
    { lang:"es", label:"Español",  lon:  -87.09, lat:  14.32 },  // Honduras
    { lang:"es", label:"Español",  lon: -102.58, lat:  23.94 },  // Mexico
    { lang:"es", label:"Español",  lon:  -85.02, lat:  12.85 },  // Nicaragua
    { lang:"es", label:"Español",  lon:  -80.11, lat:   8.53 },  // Panama
    { lang:"es", label:"Español",  lon:  -58.39, lat: -23.25 },  // Paraguay
    { lang:"es", label:"Español",  lon:  -74.39, lat:  -9.19 },  // Peru
    { lang:"es", label:"Español",  lon:  -56.00, lat: -32.78 },  // Uruguay
    { lang:"es", label:"Español",  lon:  -66.16, lat:   7.16 },  // Venezuela
    /* Ελληνικά — 2 Länder */
    { lang:"el", label:"Ελληνικά", lon:   22.31, lat:  39.34, main:1 }, // Greece
    { lang:"el", label:"Ελληνικά", lon:   33.04, lat:  34.91 },  // Cyprus
    /* Português — 6 Länder */
    { lang:"pt", label:"Português", lon:  -53.05, lat: -10.81, main:1 }, // Brazil
    { lang:"pt", label:"Português", lon:   17.50, lat: -12.29 },  // Angola
    { lang:"pt", label:"Português", lon:  -14.95, lat:  12.05 },  // Guinea-Bissau
    { lang:"pt", label:"Português", lon:   35.53, lat: -17.27 },  // Mozambique
    { lang:"pt", label:"Português", lon:   -8.06, lat:  39.63 },  // Portugal
    { lang:"pt", label:"Português", lon:  125.90, lat:  -8.80 },  // Timor-Leste
    /* Italiano — 1 Land (San Marino, Vatikan, Tessin liegen zu nah an anderen Punkten) */
    { lang:"it", label:"Italiano", lon:   12.22, lat:  43.47, main:1 }, // Italy
    /* Polski — 1 Land */
    { lang:"pl", label:"Polski",   lon:   19.31, lat:  52.15, main:1 }, // Poland
    /* Noch nicht übersetzt — 17 Länder */
    { soon:1, lon:    2.60, lat:  28.19 },                       // Algeria
    { soon:1, lon:  103.87, lat:  36.61 },                       // China
    { soon:1, lon:   29.84, lat:  26.51 },                       // Egypt
    { soon:1, lon:   39.55, lat:   8.65 },                       // Ethiopia
    { soon:1, lon:  114.02, lat:  -0.25 },                       // Indonesia
    { soon:1, lon:   54.29, lat:  32.52 },                       // Iran
    { soon:1, lon:  134.38, lat:  35.52 },                       // Japan
    { soon:1, lon:   -8.42, lat:  29.89 },                       // Morocco
    { soon:1, lon:    5.51, lat:  52.30 },                       // Netherlands
    { soon:1, lon:   95.00, lat:  62.00 },                       // Russia
    { soon:1, lon:   44.52, lat:  24.12 },                       // Saudi Arabia
    { soon:1, lon:  127.82, lat:  35.93 },                       // South Korea
    { soon:1, lon:   16.60, lat:  62.81 },                       // Sweden
    { soon:1, lon:  101.01, lat:  15.02 },                       // Thailand
    { soon:1, lon:   35.39, lat:  38.99 },                       // Turkey
    { soon:1, lon:   31.23, lat:  49.15 },                       // Ukraine
    { soon:1, lon:  106.29, lat:  16.66 },                       // Vietnam
  ];
  MARK.forEach(function(m){
    var la = m.lat * D2R, lo = m.lon * D2R, c = Math.cos(la);
    m.x = c * Math.cos(lo); m.y = Math.sin(la); m.z = c * Math.sin(lo);
  });
  function targetFor(m){
    return { rot: m.lon * D2R - Math.PI / 2, tilt: Math.max(-0.62, Math.min(0.62, m.lat * D2R * 0.72)) };
  }
  /* Der Anker einer Sprache ist ihr `main`-Land — dorthin dreht die Kugel,
     wenn jemand unten auf die Sprachkarte tippt. */
  function firstIndexOf(lang){
    var i;
    for(i = 0; i < MARK.length; i++) if(MARK[i].lang === lang && MARK[i].main) return i;
    for(i = 0; i < MARK.length; i++) if(MARK[i].lang === lang) return i;
    return 0;
  }

  /* Wie viele Länder sprechen welche Sprache? Die Zahl steht im Hinweis. */
  var COUNT = {};
  MARK.forEach(function(m){ if(m.lang) COUNT[m.lang] = (COUNT[m.lang] || 0) + 1; });

  /* Startsprache: gemerkt, sonst Browsersprache, sonst diese Seite */
  function guess(){
    if (PAGE !== "en") return PAGE;   /* eine Sprach-URL hat die Sprache schon gewählt */
    var nav = (navigator.language || "").slice(0, 2).toLowerCase();
    return HREF[nav] ? nav : PAGE;
  }
  var chosen = store.get();
  var startIdx = firstIndexOf(chosen && HREF[chosen] ? chosen : guess());
  var st0 = targetFor(MARK[startIdx]);
  var rot = st0.rot, tilt = st0.tilt, vel = 0, idle = 0, tween = null, preferred = startIdx;
  var mRot = st0.rot, mTilt = st0.tilt, miniHot = false;

  var soonLabel = { de:"bald", it: "presto", pl: "wkrótce", en:"soon", fr:"bientôt", es:"pronto", el:"σύντομα", pt:"em breve" };
  /* In der Tab-Reihenfolge liegt nur der Anker jeder Sprache. Die übrigen
     Länder sagen mit der Tastatur nichts Neues — sie führen zur selben Sprache,
     und die großen Karten unter dem Globus bleiben der Weg ohne Maus. */
  var hoverIdx = -1;
  var pinEls = MARK.map(function(m, i){
    var b = document.createElement("button");
    b.type = "button";
    b.className = "lg-pin" + (m.soon ? " lg-soon" : "") + (m.main ? " lg-main" : "");
    var lbl = m.soon ? (soonLabel[PAGE] || "soon") : m.label;
    b.innerHTML = '<span class="lg-dot"></span><span class="lg-lbl"></span>';
    b.querySelector(".lg-lbl").textContent = lbl;
    if(m.main){ b.setAttribute("aria-label", lbl); }
    else { b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); }
    b._dot = b.querySelector(".lg-dot");
    /* Wer auf einen Punkt zeigt oder springt mit der Tastatur darauf, will sein
       Schild lesen. Also nach ganz vorne, sonst schneiden die Nachbarn hinein. */
    b.addEventListener("pointerenter", function(){ hoverIdx = i; if(!m.soon) prefetch(m.lang); kick(); });
    b.addEventListener("pointerleave", function(){ if(hoverIdx === i) hoverIdx = -1; kick(); });
    b.addEventListener("focus", function(){ hoverIdx = i; kick(); });
    b.addEventListener("blur", function(){ if(hoverIdx === i) hoverIdx = -1; kick(); });
    b.addEventListener("click", function(e){
      e.stopPropagation();
      spinTo(i);
      if(!m.soon) setTimeout(function(){ commit(m.lang); }, 640);
    });
    pinBox.appendChild(b);
    return b;
  });

  var pre = {};
  function prefetch(lang){
    if(lang === PAGE || pre[lang] || !HREF[lang]) return;
    pre[lang] = 1;
    var l = document.createElement("link");
    l.rel = "prefetch"; l.href = HREF[lang]; l.as = "document";
    document.head.appendChild(l);
  }

  var LANGS = Object.keys(HREF);
  var active = null, strong = null, onIdx = -1;
  function setActive(i, z){
    var on = i >= 0 && z > 0.55;
    if(onIdx >= 0 && onIdx !== i) pinEls[onIdx].classList.remove("is-on");
    if(i >= 0) pinEls[i].classList.toggle("is-on", on);
    onIdx = i;
    if(i < 0) return;
    var lang = MARK[i].lang;
    if(lang === active && on === strong) return;
    /* Nicht nur der vorderste Punkt leuchtet, sondern jedes Land, in dem
       dieselbe Sprache gesprochen wird. */
    if(lang !== active)
      for(var k = 0; k < pinEls.length; k++)
        pinEls[k].classList.toggle("is-lang", MARK[k].lang === lang);
    active = lang; strong = on;
    var S = STR[lang];
    qEl.textContent = S.q;
    altEl.textContent = LANGS.filter(function(k){ return k !== lang; })
      .map(function(k){ return STR[k].q; }).join(" · ");
    hintEl.textContent = on ? S.on.replace("{n}", COUNT[lang]) : S.idle;
    laterEl.textContent = S.later;
    stage.setAttribute("aria-label", S.spin);
    var cards = document.querySelectorAll("#lg-cards button");
    for(var c = 0; c < cards.length; c++)
      cards[c].setAttribute("aria-pressed", String(on && cards[c].dataset.lang === lang));
  }

  var stageW = 310;
  function measure(){ stageW = stage.getBoundingClientRect().width || 310; }

  function placePins(){
    var w = cv.width, R = w / 2 - w * 0.035, c0 = w / 2, sc = stageW / w;
    var sr = Math.sin(rot), cr = Math.cos(rot), st = Math.sin(tilt), ct = Math.cos(tilt);
    var best = -1, bz = -2;
    for(var k = 0; k < MARK.length; k++){
      var m = MARK[k], el = pinEls[k];
      var mx = m.x * cr + m.z * sr, z2 = -m.x * sr + m.z * cr;
      var mz = m.y * st + z2 * ct, my = m.y * ct - z2 * st;
      /* Bei rund neunzig Punkten lohnt es sich, nur zu schreiben, was sich
         wirklich geändert hat — die Verschiebung selbst ausgenommen. */
      if(mz <= 0.03){
        if(el._v !== 0){ el.style.visibility = "hidden"; el._v = 0; }
        continue;
      }
      if(el._v !== 1){ el.style.visibility = "visible"; el._v = 1; }
      var px = (c0 - mx * R) * sc, py = (c0 - my * R) * sc, s = 0.68 + 0.32 * mz;
      el.style.transform = "translate(" + px.toFixed(1) + "px," + py.toFixed(1) + "px) translate(-50%,-50%) scale(" + s.toFixed(3) + ")";
      /* Der Tiefenschleier liegt auf dem Punkt, nicht auf dem Knopf — sonst
         wird auch das Schild durchsichtig. */
      var op = k === hoverIdx ? "1" : (0.5 + 0.5 * mz).toFixed(2);
      if(el._o !== op){ el._dot.style.opacity = op; el._o = op; }
      var zi = String(10 + Math.round(mz * 20) + (m.soon ? -9 : 0) + (m.main ? 30 : 0)
                      + (k === onIdx ? 60 : 0) + (k === hoverIdx ? 400 : 0));
      if(el._z !== zi){ el.style.zIndex = zi; el._z = zi; }
      var fl = mx < -0.12;
      if(el._f !== fl){ el.classList.toggle("lg-flip", fl); el._f = fl; }
      var sco = mz + (k === preferred ? 0.05 : 0);
      if(!m.soon && sco > bz){ bz = sco; best = k; }
    }
    setActive(best, Math.min(1, bz));
  }

  function spinTo(i){
    if(!MARK[i].soon) preferred = i;
    var t = targetFor(MARK[i]), dr = t.rot - rot;
    while(dr > Math.PI) dr -= TAU;
    while(dr < -Math.PI) dr += TAU;
    vel = 0; idle = 0;
    if(reduce){ rot = t.rot; tilt = t.tilt; kick(); return; }
    tween = { t0: (window.performance || Date).now(), dur: 760, r0: rot, dr: dr, p0: tilt, dp: t.tilt - tilt };
    kick();
  }

  /* ---- Schleife: läuft nur, wenn etwas zu bewegen ist ---- */
  var running = false, open = false, flying = 0;
  function kick(){ if(!running){ running = true; requestAnimationFrame(loop); } }
  function loop(){
    var busy = false;
    if(open){
      if(tween){
        var t = Math.min(1, ((window.performance || Date).now() - tween.t0) / tween.dur);
        var e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        rot = tween.r0 + tween.dr * e; tilt = tween.p0 + tween.dp * e;
        if(t >= 1) tween = null;
        busy = true;
      } else if(flying){
        flying = Math.min(0.055, flying * 1.16 + 0.0015);
        rot -= flying; mRot = rot; mTilt = tilt; busy = true;
      } else if(Math.abs(vel) > 0.00004){
        rot += vel; vel *= 0.955; busy = true;
      } else if(!dragging && !reduce){
        idle++; if(idle > 90){ rot -= 0.0016; } busy = true;
      }
      paint(cv, ctx, drawBig, rot, tilt);
      placePins();
    }
    if(miniCv){
      if(miniHot && !reduce){ mRot -= 0.006; busy = true; }
      paint(miniCv, miniCtx, drawMini, mRot, mTilt);
    }
    if(busy || open) requestAnimationFrame(loop); else running = false;
  }

  /* ---- Ziehen ---- */
  var dragging = false, lx = 0, ly = 0, moved = 0;
  stage.addEventListener("pointerdown", function(e){
    dragging = true; moved = 0; lx = e.clientX; ly = e.clientY;
    vel = 0; tween = null; idle = 0;
    try { stage.setPointerCapture(e.pointerId); } catch(err){}
  });
  stage.addEventListener("pointermove", function(e){
    if(!dragging) return;
    var dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if(moved > 40) preferred = -1;
    var k = 0.0105 * (310 / Math.max(160, stageW));
    rot -= dx * k; vel = -dx * k * 0.55;
    tilt = Math.max(-0.75, Math.min(0.75, tilt + dy * k * 0.7));
    kick();
  });
  function endDrag(){ dragging = false; idle = 0; }
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);
  stage.addEventListener("keydown", function(e){
    var s = 0.16, hit = true;
    if(e.key === "ArrowLeft") rot += s;
    else if(e.key === "ArrowRight") rot -= s;
    else if(e.key === "ArrowUp") tilt = Math.max(-0.75, tilt - 0.08);
    else if(e.key === "ArrowDown") tilt = Math.min(0.75, tilt + 0.08);
    else hit = false;
    if(hit){ e.preventDefault(); idle = 0; kick(); }
  });

  /* ---- Auswahl ---- */
  function chrome(){ return ask.querySelectorAll(".lg-inner > *:not(.lg-stage)"); }

  var anims = [];
  function run(el, frames, opts){
    if(!el || !el.animate) return null;
    var a = el.animate(frames, opts);
    anims.push(a);
    return a;
  }

  function fadeChrome(){
    var els = chrome(), i;
    for(i = 0; i < els.length; i++){
      run(els[i], [{ opacity: 1 }, { opacity: 0, transform: "translateY(6px)" }],
          { duration: 180, easing: "ease-in", fill: "forwards" });
    }
    run(pinBox, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" });
  }

  /* Die Kugel schrumpft an ihren Platz im Menü — das Kind sieht, wo sie wohnt. */
  function flyHome(done){
    var btn = document.getElementById("lg-head");
    var dst = btn && btn.querySelector("canvas");
    var from = stage.getBoundingClientRect();
    var to = dst ? dst.getBoundingClientRect() : null;
    if(reduce || !to || !to.width || !stage.animate){ done(); return; }

    fadeChrome();
    var s = to.width / from.width;
    var dx = (to.left + to.width / 2) - (from.left + from.width / 2);
    var dy = (to.top + to.height / 2) - (from.top + from.height / 2);
    stage.classList.add("lg-flying");
    flying = 0.002; kick();

    var fly = run(stage,
      [{ transform: "translate(0,0) scale(1)" },
       { transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")" }],
      { duration: 560, delay: 110, easing: "cubic-bezier(.62,.02,.3,1)", fill: "forwards" });
    run(ask, [{ opacity: 1 }, { opacity: 0 }],
      { duration: 300, delay: 340, easing: "ease-in", fill: "forwards" });
    if(!fly){ flying = 0; stage.classList.remove("lg-flying"); done(); return; }

    fly.onfinish = function(){
      flying = 0;
      stage.classList.remove("lg-flying");
      if(dst.animate) dst.animate(
        [{ transform: "scale(.7)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }],
        { duration: 320, easing: "ease-out" });
      done();
    };
  }

  function commit(lang){
    store.set(lang);
    document.dispatchEvent(new CustomEvent("gr4ai:count", { detail: "language-" + lang }));
    if(lang !== PAGE){
      var url = HREF[lang] + (window.location.hash || "");
      /* Für die seitenübergreifende Blende muss der Name eindeutig sein:
         er wandert vom Menü-Knopf auf die große Kugel, die drüben wieder
         im Menü landet. */
      var btn = document.getElementById("lg-head");
      try {
        if(btn) btn.style.viewTransitionName = "";
        stage.style.viewTransitionName = "lg-globe";
      } catch(e){}
      fadeChrome();
      setTimeout(function(){ window.location.href = url; }, 190);
      return;
    }
    flyHome(function(){ close(); setHead(lang); });
  }
  document.querySelectorAll("#lg-cards button").forEach(function(b){
    b.addEventListener("pointerenter", function(){ prefetch(b.dataset.lang); });
    b.addEventListener("focus", function(){ prefetch(b.dataset.lang); });
    b.addEventListener("click", function(){
      var lang = b.dataset.lang;
      spinTo(firstIndexOf(lang));
      setTimeout(function(){ commit(lang); }, 700);
    });
  });
  laterEl.addEventListener("click", function(){ store.snooze(); close(); });

  /* ---- Öffnen / Schließen ---- */
  var lastFocus = null;
  function clearAnims(){
    for(var i = 0; i < anims.length; i++){ try { anims[i].cancel(); } catch(e){} }
    anims.length = 0;
    stage.classList.remove("lg-flying");
    stage.style.transform = "";
    stage.style.opacity = "";
  }

  function open_(){
    lastFocus = document.activeElement;
    ask.hidden = false;
    clearAnims();
    measure();
    open = true; kick();
    requestAnimationFrame(function(){
      ask.classList.add("is-open");
      document.body.classList.add("lg-locked");
      stage.focus({ preventScroll: true });
    });
  }
  function close(){
    open = false; flying = 0;
    ask.classList.remove("is-open");
    document.body.classList.remove("lg-locked");
    setTimeout(function(){ if(!open) ask.hidden = true; }, 360);
    if(lastFocus && lastFocus.focus) lastFocus.focus();
  }
  ask.addEventListener("keydown", function(e){
    if(e.key === "Escape"){ store.snooze(); close(); return; }
    if(e.key !== "Tab") return;
    var f = ask.querySelectorAll('button:not([tabindex="-1"]), [tabindex="0"]');
    if(!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
  });
  ask.addEventListener("pointerdown", function(e){
    if(e.target === ask){ store.snooze(); close(); }
  });

  /* ---- Globus im Menü, ersetzt die Sprachpillen ---- */
  var miniCv = null, miniCtx = null;
  function setHead(lang){
    var btn = document.getElementById("lg-head");
    if(!btn){
      btn = document.createElement("button");
      btn.type = "button"; btn.id = "lg-head"; btn.className = "lg-headbtn";
      btn.innerHTML = '<canvas width="64" height="64" aria-hidden="true"></canvas><span></span>';
      btn.addEventListener("click", open_);
      btn.addEventListener("pointerenter", function(){ miniHot = true; kick(); });
      btn.addEventListener("pointerleave", function(){ miniHot = false; });
      btn.addEventListener("focus", function(){ miniHot = true; kick(); });
      btn.addEventListener("blur", function(){ miniHot = false; });
      pills.parentNode.replaceChild(btn, pills);
      miniCv = btn.querySelector("canvas"); miniCtx = miniCv.getContext("2d");
    }
    btn.querySelector("span").textContent = lang.toUpperCase();
    try { btn.style.viewTransitionName = "lg-globe"; } catch(e){}
    btn.setAttribute("aria-label", lang.toUpperCase() + ", " + STR[lang].pick);
    btn.title = STR[lang].pick;
    var t = targetFor(MARK[firstIndexOf(lang)]);
    mRot = t.rot; mTilt = t.tilt;
    kick();
  }

  /* Der Knopf zeigt die Sprache der Seite, die man gerade liest, nicht die einmal
     gewählte: sonst stand auf der englischen Seite „DE“ (26.10.2026). */
  setHead(PAGE);
  window.addEventListener("resize", measure);

  if(!chosen && !store.snoozed()) open_();
})();
;

/* ===== Teil 4 ===== */
/* Wörtersammlung.
   Das Glossar bleibt die einzige Stelle, an der die Wortlaute stehen — das
   Skript baut nur Karten darum. Ohne JavaScript steht die Liste wie zuvor da,
   und die Sprechblasen im Text lesen weiterhin dt und dd aus den Einträgen. */
(function(){
  "use strict";

  var PAGE = GR4AI_TEXT.lang;
  var KEY = "gr4ai-words";

  var STR = {
    de: { none:"Tippe in den Kapiteln auf die gepunkteten Wörter, um sie hier zu sammeln.", ch4:"Wie Computer funktionieren",
          some:"Du hast <b>{n} von {t}</b> Wörtern in den Kapiteln gefunden.",
          all:"Alle {t} Wörter gesammelt! 🎉",
          search:"Wort suchen", open:"Alle Erklärungen zeigen", shut:"Erklärungen zuklappen",
          say:"Wort vorlesen", nothing:"Kein Wort gefunden.", voice:"de-DE",
          chap:"Kapitel {n}", rest:"Weitere Wörter",
          lede:"Jedes schwierige Wort aus dem Online-Buch, in der Reihenfolge, in der du ihm begegnet bist." },
    it: { none:"Tocca le parole sottolineate a puntini nei capitoli per raccoglierle qui.", ch4:"Come funzionano i computer",
          some:"Parole trovate nei capitoli: <b>{n} su {t}</b>.",
          all:"Tutte le {t} parole raccolte! 🎉",
          search:"Cerca una parola", open:"Mostra tutte le spiegazioni", shut:"Nascondi le spiegazioni",
          say:"Leggi la parola ad alta voce", nothing:"Nessuna parola trovata.", voice:"it-IT",
          chap:"Capitolo {n}", rest:"Altre parole",
          lede:"Tutte le parole difficili del libro online, nell’ordine in cui le hai incontrate." },
    pl: { none:"Kliknij słowa podkreślone kropkami w rozdziałach, a zbiorą się tutaj.", ch4:"Jak działają komputery",
          some:"Znalezione słowa z rozdziałów: <b>{n} z {t}</b>.",
          all:"Wszystkie słowa zebrane (razem: {t})! 🎉",
          search:"Znajdź słowo", open:"Pokaż wszystkie wyjaśnienia", shut:"Ukryj wyjaśnienia",
          say:"Przeczytaj słowo na głos", nothing:"Nie znaleziono słowa.", voice:"pl-PL",
          chap:"Rozdział {n}", rest:"Więcej słów",
          lede:"Wszystkie trudne słowa z książki online, w takiej kolejności, w jakiej się pojawiają." },
    en: { none:"Tap the dotted words in the chapters to collect them here.", ch4:"How computers work",
          some:"You’ve found <b>{n} of {t}</b> words in the chapters.",
          all:"All {t} words collected! 🎉",
          search:"Find a word", open:"Show all explanations", shut:"Hide explanations",
          say:"Read the word aloud", nothing:"No word found.", voice:"en-GB",
          chap:"Chapter {n}", rest:"More words",
          lede:"Every tricky word from the online book, in the order you met it." },
    fr: { none:"Touche les mots soulignés en pointillé dans les chapitres pour les récolter ici.", ch4:"Comment marchent les ordinateurs",
          some:"Tu as trouvé <b>{n} mots sur {t}</b> dans les chapitres.",
          all:"Les {t} mots sont récoltés ! 🎉",
          search:"Chercher un mot", open:"Montrer toutes les explications", shut:"Masquer les explications",
          say:"Lire le mot à voix haute", nothing:"Aucun mot trouvé.", voice:"fr-FR",
          chap:"Chapitre {n}", rest:"Autres mots",
          lede:"Chaque mot difficile du livre en ligne, dans l’ordre où tu l’as rencontré." },
    es: { none:"Toca las palabras subrayadas con puntos en los capítulos para reunirlas aquí.", ch4:"Cómo funcionan las computadoras",
          some:"Has encontrado <b>{n} de {t}</b> palabras en los capítulos.",
          all:"¡Has reunido las {t} palabras! 🎉",
          search:"Buscar una palabra", open:"Mostrar todas las explicaciones", shut:"Ocultar las explicaciones",
          say:"Leer la palabra en voz alta", nothing:"No se encontró ninguna palabra.", voice:"es-ES",
          chap:"Capítulo {n}", rest:"Más palabras",
          lede:"Cada palabra difícil del libro en línea, en el orden en que la encontraste." },
    el: { none:"Πάτησε τις λέξεις με τις τελείες στα κεφάλαια για να τις μαζέψεις εδώ.", ch4:"Πώς λειτουργούν οι υπολογιστές",
          some:"Βρήκες <b>{n} από {t}</b> λέξεις στα κεφάλαια.",
          all:"Μάζεψες και τις {t} λέξεις! 🎉",
          search:"Βρες μια λέξη", open:"Δείξε όλες τις εξηγήσεις", shut:"Κρύψε τις εξηγήσεις",
          say:"Διάβασε τη λέξη δυνατά", nothing:"Δεν βρέθηκε καμία λέξη.", voice:"el-GR",
          chap:"Κεφάλαιο {n}", rest:"Κι άλλες λέξεις",
          lede:"Κάθε δύσκολη λέξη του διαδικτυακού βιβλίου, με τη σειρά που τη συνάντησες." },
    pt: { none:"Toque nas palavras sublinhadas com pontinhos nos capítulos para juntá-las aqui.", ch4:"Como os computadores funcionam",
          some:"Você já achou <b>{n} de {t}</b> palavras nos capítulos.",
          all:"Você juntou todas as {t} palavras! 🎉",
          search:"Procurar uma palavra", open:"Mostrar todas as explicações", shut:"Esconder as explicações",
          say:"Ler a palavra em voz alta", nothing:"Nenhuma palavra encontrada.", voice:"pt-BR",
          chap:"Capítulo {n}", rest:"Mais palavras",
          lede:"Cada palavra difícil do livro online, na ordem em que você a encontrou." }
  };
  var T = STR[PAGE] || STR.en;

  var list = document.querySelector(".glossary-list");
  if(!list) return;
  var entries = Array.prototype.slice.call(list.querySelectorAll(".glossary-entry"));
  if(entries.length < 5) return;

  /* ---- Sammlung: gilt über alle Sprachen, die IDs sind überall dieselben ---- */
  var have = {};
  try {
    (JSON.parse(localStorage.getItem(KEY) || "[]") || []).forEach(function(id){ have[id] = 1; });
  } catch(e){}
  function save(){
    try { localStorage.setItem(KEY, JSON.stringify(Object.keys(have))); } catch(e){}
  }

  /* ---- Die Zeile unter der Überschrift stimmte nicht: von 48 Wörtern sind
         nur etwa 15 KI-Wörter, der Rest kommt aus Medizin, Natur, Gesellschaft. ---- */
  var sec = list.closest("section");
  var lede = sec && sec.querySelector(".chapter-intro p");
  if(lede && T.lede) lede.textContent = T.lede;

  /* ---- Kopfzeile ---- */
  var bar = document.createElement("div");
  bar.className = "gw-bar";
  bar.innerHTML =
    '<p class="gw-count" id="gw-count" aria-live="polite"></p>' +
    '<span class="gw-track"><span class="gw-fill" id="gw-fill"></span></span>' +
    '<span class="gw-tools">' +
      '<input class="gw-search" id="gw-search" type="search" autocomplete="off">' +
      '<button class="gw-all" id="gw-all" type="button"></button>' +
    '</span>';
  list.parentNode.insertBefore(bar, list);

  var countEl = bar.querySelector("#gw-count");
  var fillEl = bar.querySelector("#gw-fill");
  var searchEl = bar.querySelector("#gw-search");
  var allEl = bar.querySelector("#gw-all");
  searchEl.placeholder = T.search;
  searchEl.setAttribute("aria-label", T.search);
  allEl.textContent = T.open;

  var empty = document.createElement("p");
  empty.className = "gw-empty";
  empty.hidden = true;
  empty.textContent = T.nothing;
  list.parentNode.insertBefore(empty, list.nextSibling);

  /* ---- Vorlesen: der Browser kann das selbst, sonst fällt der Knopf weg ---- */
  var canSpeak = "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function";
  function say(text, btn){
    if(!canSpeak) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = T.voice; u.rate = 0.9;
      if(btn){
        btn.classList.add("is-speaking");
        u.onend = u.onerror = function(){ btn.classList.remove("is-speaking"); };
      }
      window.speechSynthesis.speak(u);
    } catch(e){}
  }

  /* ---- Karten bauen ---- */
  list.classList.add("gw-album");
  var total = entries.length;

  entries.forEach(function(entry){
    var dt = entry.querySelector("dt"), dd = entry.querySelector("dd");
    if(!dt || !dd) return;
    var word = dt.textContent.trim();

    /* Der Knopf trägt nur das Wort, damit dt.textContent sauber bleibt —
       die Sprechblasen im Text lesen genau diesen Wortlaut aus. */
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "gw-word";
    btn.innerHTML = "";
    var wspan = document.createElement("span");
    wspan.textContent = word;
    btn.appendChild(wspan);
    btn.setAttribute("aria-expanded", "false");
    dt.textContent = "";
    dt.appendChild(btn);

    if(!dd.id) dd.id = entry.id + "-def";
    btn.setAttribute("aria-controls", dd.id);

    if(canSpeak){
      var sp = document.createElement("button");
      sp.type = "button"; sp.className = "gw-say";
      sp.textContent = "🔊";
      sp.setAttribute("aria-label", T.say + ": " + word);
      sp.addEventListener("click", function(e){
        e.stopPropagation();
        say(entry.classList.contains("is-open") ? word + ". " + dd.textContent.trim() : word, sp);
      });
      entry.appendChild(sp);
    }

    btn.addEventListener("click", function(){
      var open = !entry.classList.contains("is-open");
      entry.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      if(open) collect(entry.id);
    });

    if(have[entry.id]) entry.classList.add("gw-have");
  });

  /* ---- Nachschlagewerk (26.10.2026): jede Erklärung steht offen da. Das Wort
         ist kein Knopf mehr (ein Tipp darauf würde die Erklärung wieder
         zuklappen); der Lautsprecher liest Wort und Erklärung vor. ---- */
  entries.forEach(function(entry){
    entry.classList.add("is-open");
    var b = entry.querySelector("button.gw-word");
    if(!b) return;
    var w = document.createElement("span");
    w.className = "gw-word";
    while(b.firstChild) w.appendChild(b.firstChild);
    b.parentNode.replaceChild(w, b);
  });

  /* ---- Nach Kapiteln gruppieren.
         Die Zuordnung wird aus der Seite selbst gelesen: ein Wort gehört in das
         Kapitel, in dem es zum ersten Mal verlinkt ist. Nichts zu pflegen. ---- */
  function groupByChapter(){
    var home = {};
    var links = document.querySelectorAll('a.glossary-link[href^="#glossary-"]');
    for(var i = 0; i < links.length; i++){
      var a = links[i];
      if(a.closest(".glossary-list")) continue;          /* Verweise im Glossar zählen nicht */
      var s = a.closest("section[id]");
      if(!s || !/^ch\d+$/.test(s.id)) continue;
      var id = a.getAttribute("href").replace(/^#/, "");
      if(!home[id]) home[id] = s.id;
    }

    var chapters = [];
    var all = document.querySelectorAll("section[id]");
    for(var k = 0; k < all.length; k++){
      var m = /^ch(\d+)$/.exec(all[k].id);
      if(m) chapters.push({ id: all[k].id, no: m[1], el: all[k] });
    }

    var wrap = document.createElement("div");
    wrap.className = "gw-groups";
    list.parentNode.insertBefore(wrap, list);
    var groups = [];

    function addGroup(no, title, items){
      if(!items.length) return;
      /* bewusst ein div: <section> erbt die grosszuegigen Kapitel-Abstaende der Seite */
      var g = document.createElement("div");
      g.className = "gw-group";
      var head = document.createElement("h4");
      head.className = "gw-head";
      if(no){
        var num = document.createElement("span");
        num.className = "chapter-num";
        num.setAttribute("aria-hidden", "true");
        num.textContent = no.length < 2 ? "0" + no : no;
        head.appendChild(num);
      }
      var t = document.createElement("span");
      t.className = "gw-title";
      t.textContent = title;
      head.appendChild(t);
      var sc = document.createElement("span");
      sc.className = "gw-score";
      head.appendChild(sc);
      g.appendChild(head);
      var dl = document.createElement("dl");
      dl.className = "glossary-list gw-album";
      items.forEach(function(e){ dl.appendChild(e); });
      g.appendChild(dl);
      wrap.appendChild(g);
      groups.push({ el: g, score: sc, items: items });
    }

    var used = {};
    chapters.forEach(function(c){
      var items = entries.filter(function(e){ return home[e.id] === c.id; });
      items.forEach(function(e){ used[e.id] = 1; });
      /* Nur die eigene Kapiteluberschrift. Kapitel 4 hat keine — dort steht ein
         ganzer Satz als h3, der als Gruppentitel nicht taugt. */
      var h3 = c.el.querySelector(".chapter-intro h3");
      var title = h3 ? h3.textContent.trim() : (c.id === "ch4" && T.ch4) || T.chap.replace("{n}", c.no);
      addGroup(c.no, title, items);
    });
    var restItems = entries.filter(function(e){ return !used[e.id]; });
    addGroup("", T.rest, restItems);

    if(!list.children.length) list.parentNode.removeChild(list);
    return groups;
  }

  var GROUPS = groupByChapter();

  function collect(id){
    if(!id || have[id]) return;
    have[id] = 1; save();
    var el = document.getElementById(id);
    if(el) el.classList.add("gw-have");
    render();
    var nn = entries.filter(function(e){ return have[e.id]; }).length;
    document.dispatchEvent(new CustomEvent("gr4ai:word", { detail: { n: nn, t: total } }));
  }

  function render(){
    var n = entries.filter(function(e){ return have[e.id]; }).length;
    var txt = n === 0 ? T.none : (n >= total ? T.all : T.some);
    countEl.innerHTML = txt.replace("{n}", n).replace("{t}", total);
    fillEl.style.width = Math.round(n / total * 100) + "%";
    fillEl.classList.toggle("is-full", n >= total);
    GROUPS.forEach(function(g){
      var got = g.items.filter(function(e){ return have[e.id]; }).length;
      g.score.textContent = got + "/" + g.items.length;
      g.el.classList.toggle("is-done", got === g.items.length);
    });
  }
  render();

  /* ---- Ein angetipptes Wort im Kapitel wandert in die Sammlung ---- */
  document.addEventListener("click", function(e){
    var a = e.target && e.target.closest && e.target.closest('a.glossary-link[href^="#glossary-"]');
    if(a) collect(a.getAttribute("href").replace(/^#/, ""));
  }, true);   /* Fangphase (03.11.2026): sonst zählten Wörter in Karten mit onclick="event.stopPropagation()" nie */

  /* ---- Suchen ---- */
  searchEl.addEventListener("input", function(){
    var q = searchEl.value.trim().toLowerCase();
    var shown = 0;
    entries.forEach(function(entry){
      var hit = !q || entry.textContent.toLowerCase().indexOf(q) !== -1;
      entry.classList.toggle("gw-hide", !hit);
      if(hit) shown++;
    });
    GROUPS.forEach(function(g){
      var any = g.items.some(function(e){ return !e.classList.contains("gw-hide"); });
      g.el.classList.toggle("gw-hide", !any);
    });
    empty.hidden = shown !== 0;
  });

  /* ---- Alles auf- und zuklappen (fürs Nachschlagen) ---- */
  allEl.addEventListener("click", function(){
    var open = allEl.textContent !== T.shut;
    entries.forEach(function(entry){
      entry.classList.toggle("is-open", open);
      var b = entry.querySelector(".gw-word");
      if(b) b.setAttribute("aria-expanded", String(open));
    });
    allEl.textContent = open ? T.shut : T.open;
  });
})();
;

/* ===== Teil 5 ===== */
// "Neural Networks" box: two small animations in place of pictures.
//   left : brain cells, one fires and wakes up its neighbours
//   right: data packets flowing through an artificial neural network
(function(){
  var brainCv = document.getElementById('brainAnim'), netCv = document.getElementById('netAnim');
  if (!brainCv || !netCv || !brainCv.getContext) return;       // otherwise the brain picture stays
  var LABELS = GR4AI_TEXT.nnLabels;                       // input / hidden / output, in the page's language
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // a canvas that fills its frame; the caption lies over the bottom of the frame, so that part is left free
  function setup(canvas){
    var o = { canvas: canvas, ctx: canvas.getContext('2d'), w: 0, h: 0, uh: 0 };
    var cap = canvas.closest('.pic').querySelector('.img-caption');
    function resize(){
      var dpr = Math.min(window.devicePixelRatio || 1, 2), r = canvas.getBoundingClientRect();
      o.w = r.width; o.h = r.height; o.uh = r.height - (cap ? cap.offsetHeight : 70) - 6;
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
      o.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize(); window.addEventListener('resize', function(){ resize(); if (reduceMotion) drawBoth(); });
    return o;
  }

  /* ---------------- left: a net of glowing brain cells ---------------- */
  var brain = (function(){
    var V = setup(brainCv), R = rng(23), N = 38, HUES = [205, 265, 175, 28], cells = [], tries = 0;
    while (cells.length < N && tries++ < 8000) {
      var x = 0.05 + R() * 0.9, y = 0.06 + R() * 0.88;
      if (cells.every(function(c){ return Math.hypot((c.x - x) * 1.25, c.y - y) > 0.105; })) {
        var arms = [], n = 4 + Math.floor(R() * 4);
        for (var i = 0; i < n; i++) arms.push({ a: R() * Math.PI * 2, l: 9 + R() * 14 });
        cells.push({ x: x, y: y, hue: HUES[Math.floor(R() * HUES.length)], r: 5.5 + R() * 3.5, glow: 0, wave: 0, refractory: 0, pending: -1, arms: arms });
      }
    }
    var links = [];
    function has(a, b){ return links.some(function(l){ return (l.a === a && l.b === b) || (l.a === b && l.b === a); }); }
    function dist(i, j){ return Math.hypot((cells[i].x - cells[j].x) * 1.25, cells[i].y - cells[j].y); }
    cells.forEach(function(c, i){
      cells.map(function(d, j){ return { j: j, d: dist(i, j) }; }).filter(function(o){ return o.j !== i; })
        .sort(function(p, q){ return p.d - q.d; }).slice(0, 3)
        .forEach(function(o){ if (!has(i, o.j)) links.push({ a: i, b: o.j, bend: (R() - 0.5) * 0.28 }); });
    });
    for (var k = 0; k < 14; k++) {
      var i2 = Math.floor(R() * cells.length), j2 = Math.floor(R() * cells.length);
      if (i2 !== j2 && !has(i2, j2) && dist(i2, j2) < 0.42) links.push({ a: i2, b: j2, bend: (R() - 0.5) * 0.4 });
    }
    var sig = [], idle = 0;

    function geo(l){
      var A = cells[l.a], B = cells[l.b], ax = A.x * V.w, ay = A.y * V.uh, bx = B.x * V.w, by = B.y * V.uh, dx = bx - ax, dy = by - ay;
      return { ax: ax, ay: ay, bx: bx, by: by, cx: (ax + bx) / 2 - dy * l.bend, cy: (ay + by) / 2 + dx * l.bend, len: Math.hypot(dx, dy) * 1.05 + 1 };
    }
    function at(g, t){ var u = 1 - t; return { x: u * u * g.ax + 2 * u * t * g.cx + t * t * g.bx, y: u * u * g.ay + 2 * u * t * g.cy + t * t * g.by }; }

    function fire(i){
      var c = cells[i];
      if (c.refractory > 0) return;
      c.glow = 1; c.wave = 0.001; c.refractory = 2.4; c.pending = -1;
      links.forEach(function(l, k){ if (l.a === i) sig.push({ k: k, t: 0, rev: false }); else if (l.b === i) sig.push({ k: k, t: 0, rev: true }); });
      idle = 0;
    }
    function update(dt){
      cells.forEach(function(c, i){
        c.glow = Math.max(0, c.glow - dt * 0.7);
        if (c.wave > 0) c.wave = c.wave + dt * 1.1 > 1 ? 0 : c.wave + dt * 1.1;
        c.refractory = Math.max(0, c.refractory - dt);
        if (c.pending >= 0) { c.pending -= dt; if (c.pending < 0) { c.pending = -1; fire(i); } }
      });
      for (var s = sig.length - 1; s >= 0; s--) {
        var g = sig[s], l = links[g.k];
        g.t += dt * 260 / geo(l).len;
        if (g.t >= 1) {
          var target = cells[g.rev ? l.a : l.b];
          sig.splice(s, 1);
          if (target.refractory <= 0 && target.pending < 0) target.pending = 0.1;     // it wakes up and fires a moment later
          else target.glow = Math.max(target.glow, 0.3);
        }
      }
      idle = (sig.length || cells.some(function(c){ return c.pending >= 0 || c.refractory > 0.9; })) ? 0 : idle + dt;
      if (idle > 1.0) fire(Math.floor(Math.random() * cells.length));                  // quiet again: another cell starts
    }
    function draw(){
      var ctx = V.ctx, w = V.w, h = V.h;
      ctx.clearRect(0, 0, w, h); ctx.lineCap = 'round';
      links.forEach(function(l){
        var g = geo(l), warm = Math.max(cells[l.a].glow, cells[l.b].glow);
        ctx.strokeStyle = 'rgba(' + Math.round(110 + warm * 145) + ',' + Math.round(150 + warm * 80) + ',255,' + (0.2 + warm * 0.35) + ')';
        ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(g.ax, g.ay); ctx.quadraticCurveTo(g.cx, g.cy, g.bx, g.by); ctx.stroke();
      });
      cells.forEach(function(c){
        var x = c.x * w, y = c.y * V.uh;
        ctx.strokeStyle = 'hsla(' + c.hue + ',80%,75%,' + (0.28 + c.glow * 0.4) + ')'; ctx.lineWidth = 1;
        c.arms.forEach(function(a){ ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a.a) * a.l, y + Math.sin(a.a) * a.l); ctx.stroke(); });
      });
      sig.forEach(function(s){
        var g = geo(links[s.k]);
        for (var k = 0; k < 8; k++) {
          var t = Math.max(0, s.t - k * 0.02), p = at(g, s.rev ? 1 - t : t);
          ctx.fillStyle = 'rgba(255,' + (230 - k * 6) + ',' + (150 - k * 14) + ',' + (0.95 - k * 0.11) + ')';
          ctx.beginPath(); ctx.arc(p.x, p.y, 3.6 - k * 0.3, 0, Math.PI * 2); ctx.fill();
        }
      });
      cells.forEach(function(c){
        var x = c.x * w, y = c.y * V.uh, r = c.r + c.glow * 4, gr = ctx.createRadialGradient(x, y, 1, x, y, 26 + c.glow * 26);
        gr.addColorStop(0, 'hsla(' + c.hue + ',95%,65%,' + (0.32 + c.glow * 0.6) + ')'); gr.addColorStop(1, 'hsla(' + c.hue + ',95%,65%,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 26 + c.glow * 26, 0, Math.PI * 2); ctx.fill();
        if (c.wave > 0) { ctx.strokeStyle = 'rgba(255,235,160,' + ((1 - c.wave) * 0.7) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r + c.wave * 36, 0, Math.PI * 2); ctx.stroke(); }
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = c.glow > 0.25 ? 'hsl(' + (48 - c.glow * 6) + ',100%,' + (72 + c.glow * 14) + '%)' : 'hsl(' + c.hue + ',80%,68%)'; ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
      });
    }
    brainCv.addEventListener('pointerdown', function(e){          // a tap on a cell makes it fire
      var r = brainCv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, best = -1, bd = 30;
      cells.forEach(function(c, i){ var d = Math.hypot(c.x * V.w - mx, c.y * V.uh - my); if (d < bd) { bd = d; best = i; } });
      if (best >= 0) fire(best);
    });
    brainCv.style.cursor = 'pointer';
    fire(Math.floor(cells.length / 3));
    return { update: update, draw: draw };
  })();

  /* ---------------- right: data flowing through a neural network ---------------- */
  var net = (function(){
    var V = setup(netCv), layers = [3, 5, 2], xs = [0.15, 0.5, 0.85], nodes = [], edges = [], packets = [], pendingSend = [];
    var timer = 0, phase = 'in', winner = -1, winGlow = 0;
    function ys(n){ var a = []; for (var i = 0; i < n; i++) a.push(0.2 + i * 0.64 / (n - 1)); return a; }
    layers.forEach(function(n, L){ ys(n).forEach(function(y){ nodes.push({ L: L, x: xs[L], y: y, glow: 0, got: 0, need: L ? layers[L - 1] : 0, act: 0, delay: -1 }); }); });
    nodes.forEach(function(a, i){ nodes.forEach(function(b, j){ if (b.L === a.L + 1) edges.push({ a: i, b: j, w: 0.5 }); }); });

    function send(from){ edges.forEach(function(e, k){ if (e.a === from) packets.push({ k: k, t: 0, d: Math.random() < 0.5 ? '0' : '1' }); }); }
    function start(){
      var d = 0;
      nodes.forEach(function(n){ n.got = 0; n.act = 0; if (n.L === 0) { n.delay = d; d += 0.18; } });
      winner = -1; winGlow = 0; phase = 'in'; timer = 0;
      edges.forEach(function(e){ e.w = 0.2 + Math.random() * 0.8; });     // a new run, so the answer is not always the same one
    }
    function update(dt){
      nodes.forEach(function(n){ n.glow = Math.max(0, n.glow - dt * 0.8); });
      winGlow = Math.max(0, winGlow - dt * 0.25); timer += dt;
      if (phase === 'in') nodes.forEach(function(n, i){ if (n.L === 0 && n.delay >= 0 && timer >= n.delay) { n.delay = -1; n.glow = 1; send(i); } });
      for (var p = packets.length - 1; p >= 0; p--) {
        var g = packets[p], e = edges[g.k], A = nodes[e.a], B = nodes[e.b];
        g.t += dt * 230 / (Math.hypot((B.x - A.x) * V.w, (B.y - A.y) * V.uh) + 1);
        if (g.t >= 1) {
          packets.splice(p, 1);
          B.got++; B.act += e.w; B.glow = Math.max(B.glow, 0.7);
          if (B.got >= B.need) {
            B.glow = 1;
            if (B.L === 1) pendingSend.push({ idx: nodes.indexOf(B), wait: 0.12 });
            if (B.L === 2) {
              var outs = nodes.filter(function(n){ return n.L === 2; });
              if (outs.every(function(n){ return n.got >= n.need; })) {
                winner = nodes.indexOf(outs.reduce(function(p1, p2){ return p2.act > p1.act ? p2 : p1; }));
                winGlow = 1; phase = 'done'; timer = 0;
              }
            }
          }
        }
      }
      for (var k = pendingSend.length - 1; k >= 0; k--) { pendingSend[k].wait -= dt; if (pendingSend[k].wait <= 0) { send(pendingSend[k].idx); pendingSend.splice(k, 1); } }
      if (phase === 'done' && timer > 2.4) start();
    }
    function draw(){
      var ctx = V.ctx, w = V.w, h = V.h, uh = V.uh;
      ctx.clearRect(0, 0, w, h);
      ctx.font = '700 12px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(21,23,26,.5)';
      LABELS.forEach(function(t, i){ ctx.fillText(t, xs[i] * w, 22); });
      edges.forEach(function(e){
        var A = nodes[e.a], B = nodes[e.b];
        ctx.strokeStyle = 'rgba(21,23,26,.32)'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(A.x * w, A.y * uh); ctx.lineTo(B.x * w, B.y * uh); ctx.stroke();
      });
      packets.forEach(function(g){
        var e = edges[g.k], A = nodes[e.a], B = nodes[e.b], s = 17;
        var x = (A.x + (B.x - A.x) * g.t) * w, y = (A.y + (B.y - A.y) * g.t) * uh;
        ctx.fillStyle = 'rgba(255,214,70,.38)'; ctx.beginPath(); ctx.arc(x, y, s * 0.95, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFE66D'; ctx.strokeStyle = '#15171A'; ctx.lineWidth = 1.8;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - s / 2, y - s / 2, s, s, 4); else ctx.rect(x - s / 2, y - s / 2, s, s); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#15171A'; ctx.font = '800 12px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(g.d, x, y + 1); ctx.textBaseline = 'alphabetic';
      });
      nodes.forEach(function(n, i){
        var x = n.x * w, y = n.y * uh, r = 17 + n.glow * 4;
        if (n.glow > 0.02) {
          var gr = ctx.createRadialGradient(x, y, 3, x, y, 50);
          gr.addColorStop(0, 'rgba(255,214,70,' + (0.7 * n.glow) + ')'); gr.addColorStop(1, 'rgba(255,214,70,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 50, 0, Math.PI * 2); ctx.fill();
        }
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = n.L === 0 ? '#3aa5dc' : n.L === 2 ? '#ee9022' : '#ffffff'; ctx.fill();
        ctx.lineWidth = 2.5; ctx.strokeStyle = '#15171A'; ctx.stroke();
        if (i === winner && winGlow > 0) {
          ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(31,160,89,' + (0.4 + winGlow * 0.6) + ')';
          ctx.beginPath(); ctx.arc(x, y, r + 9 + (1 - winGlow) * 8, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#15171A'; ctx.font = '900 18px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('✓', x, y + 1); ctx.textBaseline = 'alphabetic';
        }
      });
    }
    start();
    return { update: update, draw: draw };
  })();

  function drawBoth(){ if (!reduceMotion) brain.draw(); net.draw(); }

  // people who asked their device for less motion keep the brain picture, and get one still picture of the data flow
  if (reduceMotion) { for (var s = 0; s < 14; s++) net.update(0.1); net.draw(); return; }

  // the brain animation takes the picture's place
  brainCv.parentNode.classList.add('is-live');
  brainCv.removeAttribute('aria-hidden'); brainCv.setAttribute('role', 'img'); brainCv.setAttribute('aria-label', brainCv.getAttribute('data-label') || '');

  // the animations only run while the box is on screen
  var last = 0, raf = 0, visible = false;
  /* schwächere Geräte (≤ 4 Kerne oder ≤ 3 GB): 30 statt 60 Bilder pro Sekunde (Gremium 31.10.) */
  var lowEnd = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 3);
  function frame(now){
    if (lowEnd && now - last < 30) { raf = visible ? requestAnimationFrame(frame) : 0; return; }
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    brain.update(dt); net.update(dt); drawBoth();
    raf = visible ? requestAnimationFrame(frame) : 0;
  }
  function go(){ if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function(entries){ visible = entries[0].isIntersecting; if (visible) go(); }, { threshold: 0.05 }).observe(brainCv.closest('.neural-box'));
  } else { visible = true; go(); }
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) go(); });
  drawBoth();
})();
;

/* ===== Teil 6 ===== */
/* GR4AI Kapitel-Menü. Liest Nummer, Titel und Farbe jedes Kapitels aus der
   Seite selbst, damit derselbe Block in allen sechs Sprachen läuft. Nur die
   Texte des Menüs stehen hier. Gemerkt wird nur, welche Kapitel schon
   besucht wurden, in diesem Browser und nirgendwo sonst.
   Überarbeitet nach dem UX-Panel vom 26.10.2026. */
(function(){
  "use strict";
  var menu = document.querySelector("header.site .menu");
  var strip = menu && menu.querySelector(".chapter-links");
  if(!menu || !strip) return;

  var STR = {
    it: { btn:"Capitoli", now:"Cap. {n}", h:"Scegli un capitolo", none:"Dove andiamo?",
          some:"Capitoli esplorati: {n} su {t}", all:"Wow, hai esplorato tutti i {t} capitoli!",
          here:"Sei qui", seen:"visitato", extras:"Extra", close:"Chiudi",
          next:"Prossimo", start:"Comincia da qui", ch4:"Come funzionano i computer" },
    pl: { btn:"Rozdziały", now:"Rozdz. {n}", h:"Wybierz rozdział", none:"Dokąd idziemy?",
          some:"Odkryte rozdziały: {n} z {t}", all:"Wow, wszystkie rozdziały odkryte (razem: {t})!",
          here:"Tu jesteś", seen:"odwiedzony", extras:"Dodatki", close:"Zamknij",
          next:"Następny", start:"Zacznij tutaj", ch4:"Jak działają komputery" },
    en: { btn:"Chapters", now:"Ch. {n}", h:"Pick a chapter", none:"Where shall we go?",
          some:"You’ve explored {n} of {t} chapters", all:"Wow, you’ve explored all {t} chapters!",
          here:"You are here", seen:"visited", extras:"Extras", close:"Close",
          next:"Up next", start:"Start here", ch4:"How computers work" },
    de: { btn:"Kapitel", now:"Kap. {n}", h:"Wähle ein Kapitel", none:"Wohin geht’s?",
          some:"Du hast {n} von {t} Kapiteln entdeckt", all:"Wow, du hast alle {t} Kapitel entdeckt!",
          here:"Du bist hier", seen:"schon besucht", extras:"Extras", close:"Schließen",
          next:"Als Nächstes", start:"Hier geht’s los", ch4:"Wie Computer funktionieren" },
    fr: { btn:"Chapitres", now:"Chap. {n}", h:"Choisis un chapitre", none:"Où veux-tu aller ?",
          some:"Chapitres explorés : {n} sur {t}", all:"Bravo, tu as exploré les {t} chapitres !",
          here:"Tu es ici", seen:"déjà visité", extras:"Bonus", close:"Fermer",
          next:"Ensuite", start:"Commence ici", ch4:"Comment marchent les ordinateurs" },
    es: { btn:"Capítulos", now:"Cap. {n}", h:"Elige un capítulo", none:"¿Adónde vamos?",
          some:"Has explorado {n} de {t} capítulos", all:"¡Genial, has explorado los {t} capítulos!",
          here:"Estás aquí", seen:"ya visitado", extras:"Extras", close:"Cerrar",
          next:"Lo siguiente", start:"Empieza aquí", ch4:"Cómo funcionan las computadoras" },
    pt: { btn:"Capítulos", now:"Cap. {n}", h:"Escolha um capítulo", none:"Para onde vamos?",
          some:"Você explorou {n} de {t} capítulos", all:"Uau, você explorou todos os {t} capítulos!",
          here:"Você está aqui", seen:"já visitado", extras:"Extras", close:"Fechar",
          next:"A seguir", start:"Comece aqui", ch4:"Como os computadores funcionam" },
    el: { btn:"Κεφάλαια", now:"Κεφ. {n}", h:"Διάλεξε ένα κεφάλαιο", none:"Πού θέλεις να πάμε;",
          some:"Εξερεύνησες {n} από τα {t} κεφάλαια", all:"Μπράβο, εξερεύνησες και τα {t} κεφάλαια!",
          here:"Είσαι εδώ", seen:"το έχεις δει", extras:"Επιπλέον", close:"Κλείσιμο",
          next:"Επόμενο", start:"Ξεκίνα εδώ", ch4:"Πώς λειτουργούν οι υπολογιστές" }
  };
  var lang = (document.documentElement.lang || "en").slice(0, 2).toLowerCase();
  var T = STR[lang] || STR.en;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var KEY = "gr4ai-chapters";
  var SHORTX = ({ de: { "guide-final-quiz": "Letzte Runde" }, fr: { "guide-gallery": "La galerie" }, pt: { "guide-gallery": "Galeria" }, el: { "guide-gallery": "Η συλλογή" } })[lang] || {};
  T.carry = ({it: "Continua", pl: "Czytaj dalej", en:"Carry on", de:"Weiter geht’s", fr:"On continue", es:"Sigue", pt:"Continue", el:"Συνέχισε"})[lang] || "Carry on";
  var seen = {};
  try { (JSON.parse(localStorage.getItem(KEY) || "[]") || []).forEach(function(id){ seen[id] = 1; }); } catch(e){}
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(Object.keys(seen))); } catch(e){} }

  /* Gold zum Vergleichen: ein goldenes Abzeichen verschwindet auf der goldenen Zeile. */
  var probe = document.createElement("i");
  probe.style.background = "var(--gold)"; document.body.appendChild(probe);
  var GOLD = getComputedStyle(probe).backgroundColor; probe.remove();

  function clean(s){ return (s || "").replace(/\s+/g, " ").trim(); }
  function read(id, extra){
    var sec = document.getElementById(id);
    if(!sec) return null;
    var num = sec.querySelector(".chapter-num");
    var h = sec.querySelector(".chapter-intro h3") || sec.querySelector("h3");
    var title = id === "ch4" ? T.ch4 : clean(h && h.textContent);
    /* Dieselbe Farbe wie das Nummern-Abzeichen im Kapitel selbst. */
    var cs = num ? getComputedStyle(num) : null;
    return { id: id, sec: sec, head: h, num: clean(num && num.textContent), title: title,
             color: extra || !cs ? "var(--paper)" : cs.backgroundColor,
             fg: extra || !cs ? "var(--ink)" : cs.color, extra: !!extra };
  }

  var chapters = [], extras = [];
  for(var i = 1; i <= 15; i++){ var c = read("ch" + i); if(c) chapters.push(c); }
  ["guide-gallery", "guide-final-quiz", "guide-glossary"].forEach(function(id){
    var x = read(id, true); if(x) extras.push(x);
  });
  if(!chapters.length) return;
  var all = chapters.concat(extras);
  /* In Lesereihenfolge, damit „wo bin ich“ stimmt: die Galerie steht zwischen 5 und 6. */
  var ordered = all.slice().sort(function(a, b){
    return a.sec.compareDocumentPosition(b.sec) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  });
  /* Weg durchs Buch für „Als Nächstes“, in Lesereihenfolge: Kapitel 1 bis 5,
     die Galerie, Kapitel 6 bis 15, dann die Schlussprüfung. Das Glossar ist
     zum Nachschlagen da und steht nicht auf dem Weg. */
  var trail = ordered.filter(function(x){ return !x.extra || x.id === "guide-gallery" || x.id === "guide-final-quiz"; });
  function nextOf(c){
    if(!c) return trail[0];
    var k = trail.indexOf(c);
    return k >= 0 ? trail[k + 1] || null : null;
  }
  /* Vor der Schlussprüfung steht der Abschied („KI ist ein Werkzeug …“):
     der Sprung landet dort, damit er nicht übersprungen wird. */
  var farewell = document.getElementById("guide-farewell");
  function hrefOf(c){ return "#" + (c.id === "guide-final-quiz" && farewell ? "guide-farewell" : c.id); }
  function short(n){ return n.replace(/^0/, ""); }
  function paint(el, c){ el.style.setProperty("--cn-c", c.color); el.style.setProperty("--cn-fg", c.fg); el.classList.toggle("is-gold", c.color === GOLD); }

  /* ---- Knopf ---- */
  var CARET = '<svg class="cn-caret" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 5 7 9.5 11.5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "cn-btn";
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", "cn-panel");
  btn.innerHTML = '<span class="cn-badge cn-badge-num" aria-hidden="true"></span><span class="cn-badge cn-badge-book" aria-hidden="true">📚</span>' +
    '<span class="cn-btn-text cn-btn-long"></span><span class="cn-btn-text cn-btn-short"></span>' + CARET;
  var bBadge = btn.querySelector(".cn-badge-num"), bLong = btn.querySelector(".cn-btn-long"), bShort = btn.querySelector(".cn-btn-short");
  strip.parentNode.insertBefore(btn, strip.nextSibling);

  /* ---- Liste ---- */
  var backdrop = document.createElement("div");
  backdrop.className = "cn-backdrop";
  backdrop.hidden = true;

  var panel = document.createElement("nav");
  panel.className = "cn-panel";
  panel.id = "cn-panel";
  panel.hidden = true;
  panel.setAttribute("aria-labelledby", "cn-h");
  panel.innerHTML =
    '<div class="cn-top"><div class="cn-head"><span class="cn-grab" aria-hidden="true"></span>' +
      '<h2 class="cn-h" id="cn-h"></h2><button type="button" class="cn-x">✕</button></div>' +
      '<div class="cn-progress"><span class="cn-bar" aria-hidden="true"><span class="cn-fill"></span></span><p class="cn-count"></p></div></div>' +
    '<a class="cn-next" hidden><span class="cn-badge" aria-hidden="true"></span><span class="cn-next-txt"><span class="cn-next-k"></span><span class="cn-next-t"></span></span><span class="cn-next-go" aria-hidden="true">→</span></a>' +
    '<ol class="cn-list cn-chapters"></ol>';
  panel.querySelector(".cn-h").textContent = T.h;
  var top = panel.querySelector(".cn-top");
  var xBtn = panel.querySelector(".cn-x");
  xBtn.setAttribute("aria-label", T.close);
  var countEl = panel.querySelector(".cn-count"), fillEl = panel.querySelector(".cn-fill");
  var nextEl = panel.querySelector(".cn-next");

  function item(c){
    var li = document.createElement("li");
    var a = document.createElement("a");
    a.className = "cn-item";
    a.href = "#" + c.id;
    a.innerHTML = '<span class="cn-badge" aria-hidden="true"></span>' +
      '<span class="cn-txt"><span class="cn-t"></span><span class="cn-here" aria-hidden="true"></span></span>' +
      '<span class="cn-tick" aria-hidden="true">✓</span><span class="cn-sr"></span>';
    var b = a.querySelector(".cn-badge");
    b.textContent = c.num; paint(b, c);
    if(!c.extra){ var s = document.createElement("span"); s.className = "cn-sr"; s.textContent = short(c.num) + " "; a.insertBefore(s, a.firstChild); }
    a.querySelector(".cn-t").textContent = c.title;
    a.querySelector(".cn-here").textContent = T.here;
    li.appendChild(a);
    c.link = a;
    c.srSeen = a.querySelector(".cn-sr:last-child");
    return li;
  }
  var olCh = panel.querySelector(".cn-chapters");
  chapters.forEach(function(c){ olCh.appendChild(item(c)); });
  if(extras.length){
    var g = document.createElement("p");
    g.className = "cn-group"; g.id = "cn-extras";
    g.textContent = T.extras;
    panel.appendChild(g);
    var ulX = document.createElement("ul");
    ulX.className = "cn-list cn-extras";
    ulX.setAttribute("aria-labelledby", "cn-extras");
    extras.forEach(function(c){ ulX.appendChild(item(c)); });
    panel.appendChild(ulX);
  }
  var back = null; /* „Über das Projekt“ steht seit 30.10.2026 im Menü „Für Erwachsene“, nicht mehr in der Kapitelliste */
  if(back){
    var ab = document.createElement("a");
    ab.className = "cn-about";
    ab.href = back.getAttribute("href");
    ab.textContent = clean(back.textContent) + " →";
    panel.appendChild(ab);
  }
  document.body.appendChild(backdrop);
  document.body.appendChild(panel);
  document.documentElement.classList.add("cn-ready");

  /* ---- Wo bin ich, was war ich schon ---- */
  var current, dwell = 0;   /* undefined, damit der erste Aufruf auch „kein Kapitel“ zeichnet */

  function renderSeen(){
    var n = chapters.filter(function(c){ return seen[c.id]; }).length, t = chapters.length;
    countEl.textContent = (n === 0 ? T.none : n >= t ? T.all : T.some).replace("{n}", n).replace("{t}", t);
    fillEl.style.width = Math.round(n / t * 100) + "%";
    fillEl.classList.toggle("is-full", n >= t);
    all.forEach(function(c){
      c.link.classList.toggle("is-seen", !!seen[c.id]);
      c.srSeen.textContent = seen[c.id] ? " (" + T.seen + ")" : "";
    });
  }

  function fillNext(el, nx, kicker){
    el.href = hrefOf(nx);
    var b = el.querySelector(".cn-badge"); b.textContent = nx.num; paint(b, nx);
    el.querySelector(".cn-next-k").textContent = kicker;
    el.querySelector(".cn-next-t").textContent = nx.title;
    el.setAttribute("data-to", nx.id);
  }
  function renderNext(){
    var nx = nextOf(current), kick = current ? T.next : T.start;
    if(!current){
      var un = chapters.filter(function(c){ return !seen[c.id]; })[0];
      if(un && chapters.some(function(c){ return seen[c.id]; })){ nx = un; kick = T.carry; }
    }
    nextEl.hidden = !nx;
    if(nx) fillNext(nextEl, nx, kick);
  }

  function setCurrent(c){
    if(c === current) return;
    var had = current;
    current = c;
    all.forEach(function(x){
      if(x === c) x.link.setAttribute("aria-current", "location");
      else x.link.removeAttribute("aria-current");
    });
    bBadge.textContent = c ? c.num : "📚";
    if(c) paint(bBadge, c); else { bBadge.style.setProperty("--cn-c", "var(--gold)"); bBadge.style.setProperty("--cn-fg", "var(--ink)"); }
    bLong.textContent = c ? c.title : T.btn;
    bShort.textContent = c && !c.extra ? T.now.replace("{n}", short(c.num)) : (c ? (SHORTX[c.id] || c.title) : T.btn);
    btn.setAttribute("aria-label", (c && !c.extra ? bShort.textContent + ", " : "") + T.btn + (c ? ": " + c.title : ""));   /* Name beginnt mit dem sichtbaren Text (Gremium 31.10.) */
    if(had && c){
      btn.classList.remove("cn-bump"); void btn.offsetWidth; btn.classList.add("cn-bump");
    }
    renderNext();
    clearTimeout(dwell);
    /* Erst nach kurzem Verweilen als besucht zählen, sonst hakt ein Sprung
       von 1 nach 15 alles dazwischen ab. */
    /* Design-Board: abgehakt wird erst am Ende des Kapitels (siehe update) */
  }

  function update(){
    var markerY = window.innerHeight * 0.35, cur = null;
    ordered.forEach(function(c){ if(c.sec.getBoundingClientRect().top <= markerY) cur = c; });
    setCurrent(cur);
    if(cur && !seen[cur.id] && cur.sec.getBoundingClientRect().bottom <= window.innerHeight + 40){
      clearTimeout(dwell);
      dwell = setTimeout(function(){ if(current === cur && cur.sec.getBoundingClientRect().bottom <= window.innerHeight + 40){ seen[cur.id] = 1; save(); renderSeen(); renderNext(); } }, 900);
    }
  }
  var ticking = false;
  window.addEventListener("scroll", function(){
    if(ticking) return; ticking = true;
    requestAnimationFrame(function(){ ticking = false; update(); });
  }, { passive: true });
  window.addEventListener("resize", function(){ update(); if(!panel.hidden) place(); });
  renderSeen();
  update();

  /* ---- Am Ende jedes Kapitels: ein großer Knopf zum nächsten ---- */
  var NEXT_HTML = '<span class="cn-badge" aria-hidden="true"></span><span class="cn-next-txt"><span class="cn-next-k"></span><span class="cn-next-t"></span></span><span class="cn-next-go" aria-hidden="true">→</span>';
  function focusHead(c){
    if(!c || !c.head) return;
    setTimeout(function(){
      if(!c.head.hasAttribute("tabindex")) c.head.setAttribute("tabindex", "-1");
      try { c.head.focus({ preventScroll: true }); } catch(err){}
    }, 60);
  }
  /* Abgeschaltet (Jan, 31.10.2026: „do we really need those, as the next chapter is directly underneath always?“).
     Das nächste Kapitel beginnt direkt darunter; „Weiter“ im Kapitelmenü bleibt. Wieder an: END_NEXT = true. */
  var END_NEXT = false;
  if (END_NEXT) trail.forEach(function(c){
    var nx = nextOf(c);
    if(!nx) return;
    var box = document.createElement("div");
    box.className = "wrap cn-endnext";
    var a = document.createElement("a");
    a.className = "cn-next cn-next-page";
    a.innerHTML = NEXT_HTML;
    fillNext(a, nx, T.next);
    a.addEventListener("click", function(){ focusHead(nx); });
    box.appendChild(a);
    c.sec.appendChild(box);
  });

  /* ---- Öffnen und schließen ---- */
  var sheet = window.matchMedia("(max-width: 760px), (pointer: coarse) and (max-height: 500px)");
  var inerted = [];

  function place(){
    if(sheet.matches){ panel.style.top = ""; panel.style.left = ""; panel.style.maxHeight = ""; return; }
    var head = document.querySelector("header.site").getBoundingClientRect();
    var r = btn.getBoundingClientRect(), w = panel.offsetWidth;
    panel.style.top = Math.round(head.bottom + 10) + "px";
    panel.style.left = Math.round(Math.max(16, Math.min(r.left - 8, window.innerWidth - w - 16))) + "px";
    panel.style.maxHeight = Math.round(window.innerHeight - head.bottom - 26) + "px";
  }
  function focusables(){
    return Array.prototype.filter.call(panel.querySelectorAll("a[href], button"), function(el){ return !el.hidden && el.offsetParent !== null; });
  }
  /* Das aktuelle Kapitel sichtbar machen, unter dem festen Kopf. Nur scrollen,
     wenn es sonst verdeckt wäre, damit „Als Nächstes“ oben stehen bleibt. */
  function centre(target){
    var pr = panel.getBoundingClientRect(), tr = target.getBoundingClientRect();
    var y = tr.top - pr.top;                       /* bei scrollTop 0 */
    var bottomLimit = panel.clientHeight - 24;
    if(y + tr.height <= bottomLimit) return;
    var view = panel.clientHeight - top.offsetHeight;
    panel.scrollTop = Math.max(0, y - top.offsetHeight - (view - tr.height) / 2);
  }

  function open(byKeyboard){
    panel.hidden = false;
    backdrop.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    panel.classList.toggle("cn-by-pointer", !byKeyboard);
    place();
    if(sheet.matches){
      /* Am Telefon ein echtes Dialogfenster: der Rest der Seite schläft. */
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-modal", "true");
      document.documentElement.classList.add("cn-lock");
      Array.prototype.forEach.call(document.body.children, function(el){
        if(el !== panel && el !== backdrop && !el.inert && el.tagName !== "SCRIPT"){ el.inert = true; inerted.push(el); }
      });
    }
    var target = (current && current.link) || chapters[0].link;
    panel.scrollTop = 0;
    if(current) centre(target);
    try { target.focus({ preventScroll: true }); } catch(e){ target.focus(); }
  }
  function close(returnFocus){
    if(panel.hidden) return;
    panel.hidden = true;
    backdrop.hidden = true;
    panel.style.transform = "";
    btn.setAttribute("aria-expanded", "false");
    panel.removeAttribute("role"); panel.removeAttribute("aria-modal");
    document.documentElement.classList.remove("cn-lock");
    inerted.forEach(function(el){ el.inert = false; }); inerted = [];
    if(returnFocus) btn.focus();
  }

  /* detail === 0: mit Enter oder Leertaste ausgelöst, nicht mit Finger oder Maus. */
  btn.addEventListener("click", function(e){ panel.hidden ? open(e.detail === 0) : close(true); });
  xBtn.addEventListener("click", function(){ close(true); });
  backdrop.addEventListener("click", function(){ close(true); });
  panel.addEventListener("click", function(e){
    var a = e.target.closest && e.target.closest("a.cn-item, a.cn-next");
    if(!a) return;
    var id = a.getAttribute("data-to") || a.getAttribute("href").slice(1);
    var c = all.filter(function(x){ return x.id === id; })[0];
    close(false);
    /* Nach dem Sprung landet der Fokus auf der Kapitelüberschrift. */
    if(c && c.head) setTimeout(function(){
      if(!c.head.hasAttribute("tabindex")) c.head.setAttribute("tabindex", "-1");
      try { c.head.focus({ preventScroll: true }); } catch(err){}
    }, 60);
  });
  document.addEventListener("keydown", function(e){
    if(e.key === "Escape" && !panel.hidden){ e.preventDefault(); close(true); }
  });
  panel.addEventListener("focusout", function(e){
    var to = e.relatedTarget;
    if(!sheet.matches && to && !panel.contains(to) && to !== btn) close(false);
  });
  panel.addEventListener("keydown", function(e){
    panel.classList.remove("cn-by-pointer");
    if(e.key === "Tab"){
      var f = focusables(), first = f[0], last = f[f.length - 1];
      if(sheet.matches){
        /* Am Telefon bleibt der Fokus im Blatt. */
        if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
        else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
      } else {
        /* Am Schreibtisch geht es nach vorn zum Knopf, nach hinten weiter im Kopf. */
        if(e.shiftKey && document.activeElement === first){ e.preventDefault(); close(false); btn.focus(); }
        else if(!e.shiftKey && document.activeElement === last){
          e.preventDefault(); close(false);
          var after = Array.prototype.filter.call(menu.querySelectorAll("a[href], button"), function(el){
            return el.offsetParent !== null && (btn.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
          })[0];
          (after || btn).focus();
        }
      }
      return;
    }
    if(e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    var links = [nextEl].concat(all.map(function(c){ return c.link; })).filter(function(l){ return !l.hidden; });
    var i = links.indexOf(document.activeElement);
    if(i < 0) return;
    e.preventDefault();
    links[(i + (e.key === "ArrowDown" ? 1 : links.length - 1)) % links.length].focus();
  });

  /* ---- Am Telefon: das Blatt am Kopf nach unten ziehen schließt es ---- */
  var drag = null;
  top.addEventListener("pointerdown", function(e){
    if(!sheet.matches || e.target.closest(".cn-x")) return;
    drag = { y0: e.clientY, t0: Date.now(), dy: 0, id: e.pointerId };
    try { top.setPointerCapture(e.pointerId); } catch(err){}
  });
  top.addEventListener("pointermove", function(e){
    if(!drag || e.pointerId !== drag.id) return;
    drag.dy = Math.max(0, e.clientY - drag.y0);
    if(drag.dy > 4){ panel.classList.add("is-dragging"); panel.style.transform = "translateY(" + drag.dy + "px)"; }
  });
  function dragEnd(e){
    if(!drag || (e && e.pointerId !== drag.id)) return;
    var d = drag; drag = null;
    panel.classList.remove("is-dragging");
    var fast = d.dy / Math.max(1, Date.now() - d.t0) > 0.6;
    if(d.dy > 90 || (fast && d.dy > 30)){
      if(reduce){ close(true); return; }
      panel.style.transition = "transform .18s ease-in";
      panel.style.transform = "translateY(100%)";
      setTimeout(function(){ panel.style.transition = ""; close(true); }, 180);
    } else {
      panel.style.transition = "transform .2s ease";
      panel.style.transform = "";
      setTimeout(function(){ panel.style.transition = ""; }, 200);
    }
  }
  top.addEventListener("pointerup", dragEnd);
  top.addEventListener("pointercancel", dragEnd);
})();
;

/* ===== Teil 7 ===== */
/* GR4AI Freunde-Stapel. Nimmt die acht Karten aus .gang-grid und legt sie
   als Stapel, der sich wischen, ziehen, per Pfeil oder Gesicht blättern
   lässt. Die Kapitel, in denen ein Kind auftaucht, liest das Skript aus der
   Seite: wo sein Foto in einem Kapitel steht. */
(function(){
  "use strict";
  /* Gemeinsamer Baustein (31.10.2026): jede .gang-grid in „Lerne die Bande kennen“ und jede .gang-grid[data-deck]
     (z. B. die Abschiedstipps am Ende) wird zum Stapel. data-nochips: keine Kapitel-Links; data-hint: eigener Hinweis. */
  document.querySelectorAll(".gang .gang-grid, .gang-grid[data-deck]").forEach(buildDeck);
  function buildDeck(grid){
  var cards = Array.prototype.slice.call(grid.querySelectorAll(".gang-card"));
  if(cards.length < 2) return;

  var STR = {
    it: { find:"Mi trovi nel capitolo", finds:"Mi trovi nei capitoli", hint:"Scorri per conoscere tutti", prev:"Indietro", next:"Avanti", of:"di" },
    pl: { find:"Znajdziesz mnie w rozdziale", finds:"Znajdziesz mnie w rozdziałach", hint:"Przesuń, żeby poznać wszystkich", prev:"Wstecz", next:"Dalej", of:"z" },
    en: { find:"Find me in chapter", finds:"Find me in chapters", hint:"Swipe to meet everyone", prev:"Back", next:"Next", of:"of" },
    de: { find:"Du triffst mich in Kapitel", finds:"Du triffst mich in den Kapiteln", hint:"Wische, um alle kennenzulernen", prev:"Zurück", next:"Weiter", of:"von" },
    fr: { find:"Retrouve-moi au chapitre", finds:"Retrouve-moi aux chapitres", hint:"Fais glisser pour rencontrer tout le monde", prev:"Précédent", next:"Suivant", of:"sur" },
    es: { find:"Encuéntrame en el capítulo", finds:"Encuéntrame en los capítulos", hint:"Desliza para conocer a todos", prev:"Anterior", next:"Siguiente", of:"de" },
    pt: { find:"Me encontre no capítulo", finds:"Me encontre nos capítulos", hint:"Deslize para conhecer todo mundo", prev:"Anterior", next:"Próximo", of:"de" },
    el: { find:"Θα με βρεις στο κεφάλαιο", finds:"Θα με βρεις στα κεφάλαια", hint:"Σύρε για να τους γνωρίσεις όλους", prev:"Προηγούμενο", next:"Επόμενο", of:"από" }
  };
  var lang = (document.documentElement.lang || "en").slice(0, 2).toLowerCase();
  var T = STR[lang] || STR.en;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var n = cards.length, cur = 0;

  /* ---- Wo trifft man wen ---- */
  var people = cards.map(function(card){
    var img = card.querySelector("img"), tag = card.querySelector(".gang-tag");
    var src = img ? img.getAttribute("src") : "";
    var key = (src.match(/gang-([a-z]+)\./) || [])[1] || "";
    var color = tag ? getComputedStyle(tag).backgroundColor : "";
    var chaps = [], seen = {};
    if(key && !grid.hasAttribute("data-nochips")){
      document.querySelectorAll('section[id^="ch"] img[src*="gang-' + key + '."], section[id^="ch"] img[src*="' + key + '-quiz."]').forEach(function(im){
        var sec = im.closest('section[id^="ch"]');
        if(sec && !seen[sec.id]){ seen[sec.id] = 1; chaps.push(sec); }
      });
    }
    return { card: card, name: tag ? tag.textContent.trim() : "", img: src, color: color, chaps: chaps };
  });

  /* ---- Aufbau ---- */
  var CHEV = function(d){ return '<svg viewBox="0 0 22 22" aria-hidden="true"><path d="' + (d < 0 ? "M14 4 7 11l7 7" : "M8 4l7 7-7 7") + '" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'; };
  function arrow(d){
    var b = document.createElement("button");
    b.type = "button"; b.className = "gd-arrow";
    b.setAttribute("aria-label", d < 0 ? T.prev : T.next);
    b.innerHTML = CHEV(d);
    b.addEventListener("click", function(){ go(d, true); });
    return b;
  }

  var root = document.createElement("div");
  root.className = "gd";
  root.setAttribute("role", "group");
  root.setAttribute("aria-roledescription", "carousel");
  var h2 = grid.parentNode.querySelector("h2, h3");
  if(h2){ if(!h2.id) h2.id = "gd-title-" + document.querySelectorAll(".gd").length; root.setAttribute("aria-labelledby", h2.id); }

  var stage = document.createElement("div"); stage.className = "gd-stage";
  var deck = document.createElement("div"); deck.className = "gd-deck"; deck.tabIndex = 0;
  stage.appendChild(arrow(-1)); stage.appendChild(deck); stage.appendChild(arrow(1));

  var nav = document.createElement("div"); nav.className = "gd-nav";
  var count = document.createElement("p"); count.className = "gd-hint"; count.setAttribute("aria-hidden", "true");
  nav.appendChild(arrow(-1)); nav.appendChild(count); nav.appendChild(arrow(1));

  var faces = document.createElement("div"); faces.className = "gd-faces";
  var hint = document.createElement("p"); hint.className = "gd-hint"; hint.textContent = "👆 " + (grid.getAttribute("data-hint") || T.hint);
  var live = document.createElement("p"); live.className = "gd-sr"; live.setAttribute("aria-live", "polite");

  people.forEach(function(p, i){
    var card = p.card;
    card.setAttribute("role", "group");
    card.setAttribute("aria-roledescription", "slide");
    card.setAttribute("aria-label", p.name + ", " + (i + 1) + " " + T.of + " " + n);
    if(p.chaps.length){
      var row = document.createElement("div"); row.className = "gd-chips";
      var lbl = document.createElement("span");
      lbl.textContent = p.chaps.length > 1 ? T.finds : T.find;
      row.appendChild(lbl);
      p.chaps.forEach(function(sec){
        var a = document.createElement("a");
        var num = sec.querySelector(".chapter-num");
        a.href = "#" + sec.id;
        a.textContent = num ? num.textContent.trim().replace(/^0/, "") : sec.id.replace("ch", "");
        a.style.setProperty("--gd-c", getComputedStyle(sec).backgroundColor);
        a.draggable = false;
        row.appendChild(a);
      });
      card.appendChild(row);
    }
    deck.appendChild(card);

    var f = document.createElement("button");
    f.type = "button"; f.className = "gd-face";
    f.setAttribute("aria-label", p.name);
    f.style.setProperty("--gd-c", p.color);
    f.innerHTML = '<img alt="" loading="lazy" decoding="async">';
    f.querySelector("img").src = p.img;
    f.addEventListener("click", function(){ jump(i); });
    faces.appendChild(f);
    p.face = f;
  });

  root.appendChild(stage); root.appendChild(nav); root.appendChild(faces); root.appendChild(hint); root.appendChild(live);
  grid.parentNode.insertBefore(root, grid.nextSibling);
  document.documentElement.classList.add("gd-ready");

  /* ---- Stapel zeichnen ---- */
  function layout(){
    people.forEach(function(p, i){
      var pos = (i - cur + n) % n;
      p.card.setAttribute("data-pos", pos < 3 ? String(pos) : "hide");
      p.card.setAttribute("aria-hidden", pos === 0 ? "false" : "true");
      p.card.querySelectorAll("a").forEach(function(a){ a.tabIndex = pos === 0 ? 0 : -1; });
      if(pos === 0) p.face.setAttribute("aria-current", "true"); else p.face.removeAttribute("aria-current");
    });
    count.innerHTML = "<b>" + (cur + 1) + "</b> / " + n;
  }
  function announce(){ var p = people[cur]; live.textContent = p.name + ". " + (p.card.querySelector("p") || {}).textContent; }

  var busy = false;
  function flyOut(card, dir, done){
    if(reduce){ done(); return; }
    card.style.transition = "transform .3s ease-in, opacity .3s ease-in";
    card.style.transform = "translateX(" + (dir * 130) + "%) rotate(" + (dir * 18) + "deg)";
    card.style.opacity = "0";
    setTimeout(function(){
      card.style.transition = "none";
      done();
      card.style.transform = ""; card.style.opacity = "";
      void card.offsetWidth;
      card.style.transition = "";
    }, 300);
  }
  function flyIn(card, dir){
    if(reduce) return;
    card.style.transition = "none";
    card.style.transform = "translateX(" + (dir * 130) + "%) rotate(" + (dir * 18) + "deg)";
    card.style.opacity = "0";
    void card.offsetWidth;
    card.style.transition = "";
    card.style.transform = ""; card.style.opacity = "";
  }
  function touched(){ if(hint.parentNode){ hint.style.visibility = "hidden"; } }

  /* d = +1: nächste Karte (die oberste fliegt nach links weg),
     d = -1: vorige Karte (sie fliegt von rechts herein). */
  function go(d, fromButton, fromDrag){
    if(busy) return;
    touched();
    var top = people[cur].card;
    if(d > 0){
      busy = true;
      flyOut(top, fromDrag || -1, function(){ cur = (cur + 1) % n; layout(); announce(); busy = false; });
    } else {
      if(fromDrag){
        busy = true;
        flyOut(top, fromDrag, function(){ cur = (cur - 1 + n) % n; layout(); announce(); busy = false; });
      } else {
        cur = (cur - 1 + n) % n; layout(); flyIn(people[cur].card, 1); announce();
      }
    }
  }
  function jump(i){
    if(i === cur || busy) return;
    touched();
    cur = i; layout(); flyIn(people[cur].card, 1); announce();
  }

  /* ---- Ziehen und Wischen ---- */
  var drag = null;
  deck.addEventListener("pointerdown", function(e){
    if(busy || (e.pointerType === "mouse" && e.button !== 0)) return;
    var card = people[cur].card;
    if(!card.contains(e.target)) return;
    drag = { card: card, x0: e.clientX, y0: e.clientY, dx: 0, t0: Date.now(), id: e.pointerId, on: false };
  });
  deck.addEventListener("pointermove", function(e){
    if(!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if(!drag.on){
      if(Math.abs(dx) < 6) return;
      if(Math.abs(dy) > Math.abs(dx)){ drag = null; return; }  /* senkrecht: die Seite scrollt */
      drag.on = true;
      drag.card.classList.add("is-drag");
      try { deck.setPointerCapture(e.pointerId); } catch(err){}
    }
    drag.dx = dx;
    drag.card.style.transform = "translateX(" + dx + "px) rotate(" + (dx / 16) + "deg)";
  });
  function end(e){
    if(!drag || (e && e.pointerId !== drag.id)) return;
    var d = drag; drag = null;
    if(!d.on) return;
    d.card.classList.remove("is-drag");
    var fast = Math.abs(d.dx) / Math.max(1, Date.now() - d.t0) > 0.5;
    if(Math.abs(d.dx) > 90 || (fast && Math.abs(d.dx) > 30)){
      var dir = d.dx < 0 ? -1 : 1;
      /* nach links = weiter, nach rechts = zurück */
      go(dir < 0 ? 1 : -1, false, dir);
    } else {
      d.card.style.transform = "";
    }
    /* Ein Ziehen soll keinen Klick auf einen Kapitel-Link auslösen. */
    function stop(ev){ ev.preventDefault(); ev.stopPropagation(); }
    d.card.addEventListener("click", stop, { capture: true, once: true });
    setTimeout(function(){ d.card.removeEventListener("click", stop, { capture: true }); }, 80);
  }
  deck.addEventListener("pointerup", end);
  deck.addEventListener("pointercancel", function(e){
    if(drag && drag.on){ drag.card.classList.remove("is-drag"); drag.card.style.transform = ""; }
    drag = null;
  });
  deck.addEventListener("keydown", function(e){
    if(e.key === "ArrowRight"){ e.preventDefault(); go(1, true); }
    else if(e.key === "ArrowLeft"){ e.preventDefault(); go(-1, true); }
  });

  layout();

  /* ---- Einmal wackeln, wenn der Stapel ins Bild kommt ---- */
  if(!reduce && "IntersectionObserver" in window){
    var io = new IntersectionObserver(function(es){
      es.forEach(function(en){
        if(!en.isIntersecting) return;
        io.disconnect();
        var c = people[cur].card;
        c.classList.add("gd-nudge");
        c.addEventListener("animationend", function(){ c.classList.remove("gd-nudge"); }, { once: true });
      });
    }, { threshold: 0.6 });
    io.observe(deck);
  }
  }
})();
;

/* ===== Teil 8 ===== */
/* Die Wolke reagiert auf die Antwort (qz-*). Läuft neben dem vorhandenen
   Quiz-Skript: merkt sich in der Capture-Phase, welcher Knopf gewählt wurde,
   und färbt danach, wenn das Quiz-Skript alle Knöpfe markiert hat. */
(function(){
  var L = {
    /* gleiche Rückmeldung im ganzen Guide (Lernlogik, 31.10.2026) */
    it: ["✓ Giusto!", "💡 Guarda di nuovo"],
    pl: ["✓ Dobrze!", "💡 Przyjrzyj się jeszcze raz"],
    en: ["✓ Right!", "💡 Look again"],
    de: ["✓ Richtig!", "💡 Schau nochmal"],
    fr: ["✓ Exact\u00a0!", "💡 Regarde encore"],
    es: ["✓ ¡Correcto!", "💡 Mira otra vez"],
    pt: ["✓ Certo!", "💡 Olhe de novo"],
    el: ["✓ Σωστά!", "💡 Κοίτα ξανά"]
  };
  var T = L[(document.documentElement.lang || "en").slice(0,2)] || L.en;
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var COLORS = ["#292F36", "#4ECDC4", "#FF6B6B", "#FFE66D", "#17A551"];

  function burst(btn){
    if (calm) return;
    var b = document.createElement("span");
    b.className = "qz-burst"; b.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 30; i++){
      var p = document.createElement("i");
      var a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 70;
      p.style.setProperty("--dx", Math.round(Math.cos(a) * d * 1.6) + "px");
      p.style.setProperty("--dy", Math.round(Math.sin(a) * d - 30) + "px");
      p.style.setProperty("--r", Math.round(Math.random() * 540 - 270) + "deg");
      p.style.background = COLORS[i % COLORS.length];
      p.style.animationDelay = Math.round(Math.random() * 80) + "ms";
      if (i % 3 === 0) p.style.borderRadius = "50%";
      b.appendChild(p);
    }
    btn.appendChild(b);
    setTimeout(function(){ b.remove(); }, 1300);
  }

  function react(block, btn){
    var opts = btn.closest(".quiz-options"), ans = block.querySelector(".quiz-answer");
    if (!opts || !ans || ans.hidden) return;
    var right = btn.dataset.correct === "true";
    btn.classList.add("qz-picked");
    opts.classList.add("qz-done");
    ans.classList.add(right ? "qz-yes" : "qz-no");
    var lab = ans.querySelector(".quiz-answer-bubble strong");
    if (lab){ lab.textContent = right ? T[0] : T[1]; lab.classList.add("qz-label"); }
    if (right) burst(btn);
    // Am Telefon liegt die Antwort oft unter dem Bildrand: sanft hinscrollen.
    var r = ans.getBoundingClientRect();
    if (r.bottom > window.innerHeight - 16){
      ans.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
    }
  }

  document.addEventListener("click", function(e){
    var btn = e.target.closest && e.target.closest(".quiz-block .quiz-option");
    if (!btn || btn.disabled) return;
    var block = btn.closest(".quiz-block");
    requestAnimationFrame(function(){ react(block, btn); });
  }, true);
})();
;

/* ===== Teil 9 ===== */
/* Paare finden in Kapitel 1 (pg-*). Baut die Tabelle „physisch → digital“
   zu einem Zuordnungsspiel um; ohne JavaScript bleibt sie, wie sie ist. */
(function(){
  var L = {
    it: { t: "Riesci a trovare le coppie?", how: "Ogni cosa del nostro mondo ha un gemello digitale. Trascina ogni carta nel posto vuoto dove va, oppure tocca una carta e poi il posto.", no: "Non è questo. Prova con un altro posto!", yes: "Sì, è una coppia!", left: function(n){ return n === 1 ? "Manca ancora 1 carta." : "Mancano ancora " + n + " carte."; }, won: "Tutte le coppie trovate! 🎉", skip: "Mostrami le risposte", slot: "Posto vuoto accanto a " },
    pl: { t: "Znajdziesz pary?", how: "Każda rzecz w naszym świecie ma cyfrowego bliźniaka. Przeciągnij każdą kartę na puste miejsce, do którego pasuje, albo kliknij kartę, a potem miejsce.", no: "Nie tutaj. Spróbuj innego miejsca!", yes: "Tak, to para!", left: function(n){ return n === 1 ? "Została 1 karta." : "Zostało kart: " + n + "."; }, won: "Wszystkie pary znalezione! 🎉", skip: "Pokaż odpowiedzi", slot: "Puste miejsce obok: " },
    en: { t: "Can you find the pairs?", how: "Every thing in our world has a digital twin. Drag each card to the empty spot where it belongs, or tap a card and then the spot.", no: "Not that one. Try another spot!", yes: "Yes, that’s a pair!", left: function(n){ return n === 1 ? "1 card to go." : n + " cards to go."; }, won: "All pairs found! 🎉", skip: "Show me the answers", slot: "Empty spot next to " },
    de: { t: "Findest du die Paare?", how: "Alles aus unserer Welt hat einen digitalen Zwilling. Zieh jede Karte auf den leeren Platz, an den sie gehört, oder tippe auf eine Karte und dann auf den Platz.", no: "Das passt nicht. Probier einen anderen Platz!", yes: "Ja, das ist ein Paar!", left: function(n){ return n === 1 ? "Noch 1 Karte." : "Noch " + n + " Karten."; }, won: "Alle Paare gefunden! 🎉", skip: "Zeig mir die Lösung", slot: "Leerer Platz neben " },
    fr: { t: "Trouveras-tu les paires ?", how: "Chaque chose de notre monde a un jumeau numérique. Fais glisser chaque carte vers la case vide où elle va, ou touche une carte puis la case.", no: "Pas ici. Essaie une autre case !", yes: "Oui, c’est une paire !", left: function(n){ return n === 1 ? "Encore 1 carte." : "Encore " + n + " cartes."; }, won: "Toutes les paires sont trouvées ! 🎉", skip: "Montre-moi la solution", slot: "Case vide à côté de " },
    es: { t: "¿Encuentras las parejas?", how: "Cada cosa de nuestro mundo tiene un gemelo digital. Arrastra cada tarjeta al hueco vacío donde va, o toca una tarjeta y luego el hueco.", no: "Ahí no. ¡Prueba otro hueco!", yes: "¡Sí, es una pareja!", left: function(n){ return n === 1 ? "Queda 1 tarjeta." : "Quedan " + n + " tarjetas."; }, won: "¡Encontraste todas las parejas! 🎉", skip: "Muéstrame la solución", slot: "Hueco vacío junto a " },
    pt: { t: "Você consegue achar os pares?", how: "Tudo no nosso mundo tem um gêmeo digital. Arraste cada cartão até o espaço vazio onde ele combina, ou toque num cartão e depois no espaço.", no: "Aí não. Tente outro espaço!", yes: "Isso, é um par!", left: function(n){ return n === 1 ? "Falta 1 cartão." : "Faltam " + n + " cartões."; }, won: "Você achou todos os pares! 🎉", skip: "Mostrar a resposta", slot: "Espaço vazio ao lado de " },
    el: { t: "Μπορείς να βρεις τα ζευγάρια;", how: "Κάθε πράγμα του κόσμου μας έχει έναν ψηφιακό δίδυμο. Σύρε κάθε κάρτα στο άδειο κουτάκι όπου ταιριάζει ή πάτησε μια κάρτα και μετά το κουτάκι.", no: "Όχι εκεί. Δοκίμασε άλλο κουτάκι!", yes: "Ναι, αυτό είναι ζευγάρι!", left: function(n){ return n === 1 ? "Μένει 1 κάρτα." : "Μένουν " + n + " κάρτες."; }, won: "Βρήκες όλα τα ζευγάρια! 🎉", skip: "Δείξε μου τη λύση", slot: "Άδειο κουτάκι δίπλα σε " }
  };
  var T = L[(document.documentElement.lang || "en").slice(0,2)] || L.en;
  var grid = document.querySelector(".compare-grid");
  var table = grid && grid.querySelector(".compare-table");
  if (!table || !window.requestAnimationFrame) return;
  var phys = table.querySelectorAll(".compare-item.is-physical");
  var digs = table.querySelectorAll(".compare-item.is-digital");
  if (phys.length < 2 || phys.length !== digs.length) return;
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function term(el){ var s = el.querySelector("strong"); return s ? s.textContent.trim() : ""; }

  /* ---- Feld oben ---- */
  var panel = document.createElement("div");
  panel.className = "pg-panel";
  panel.innerHTML = '<p class="pg-title"></p><p class="pg-how"></p><div class="pg-chips"></div>' +
    '<div class="pg-foot"><p class="pg-status" aria-live="polite"></p><button type="button" class="pg-skip"></button></div>';
  panel.querySelector(".pg-title").textContent = T.t;
  var XT = GR4AI_TEXT.pairs;
  var coarse = !!(window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches);
  panel.querySelector(".pg-how").textContent = coarse ? XT.tap : T.how;
  var chipsEl = panel.querySelector(".pg-chips"), statusEl = panel.querySelector(".pg-status"), skipBtn = panel.querySelector(".pg-skip");
  skipBtn.textContent = T.skip;

  /* ---- Plätze statt digitaler Karten, Chips gemischt ---- */
  var cards = [], slots = [], chips = [];
  Array.prototype.forEach.call(digs, function(card, i){
    var slot = document.createElement("button");
    slot.type = "button"; slot.className = "pg-slot"; slot.dataset.key = i;
    slot.textContent = "?";
    slot.setAttribute("aria-label", T.slot + term(phys[i]));
    card.replaceWith(slot);
    cards[i] = card; slots[i] = slot;
    var chip = document.createElement("button");
    chip.type = "button"; chip.className = "pg-chip"; chip.dataset.key = i;
    chip.setAttribute("aria-pressed", "false");
    chip.innerHTML = '<span class="pg-ico" aria-hidden="true">🤖</span><span></span>';
    chip.lastChild.textContent = term(card);
    chips.push(chip);
  });
  var order = chips.map(function(_, i){ return i; });
  do { for (var k = order.length - 1; k > 0; k--){ var j = Math.floor(Math.random() * (k + 1)); var t = order[k]; order[k] = order[j]; order[j] = t; } }
  while (order.every(function(v, i){ return v === i; }));
  order.forEach(function(i){ chipsEl.appendChild(chips[i]); });
  grid.insertBefore(panel, grid.firstChild);
  var left = chips.length;

  /* ---- Auswahl und Ablegen ---- */
  var picked = null;
  function pick(chip){
    panel.classList.add("pg-started");
    if (picked) picked.setAttribute("aria-pressed", "false");
    picked = (chip && chip !== picked) ? chip : null;
    if (picked) picked.setAttribute("aria-pressed", "true");
    table.classList.toggle("pg-armed", !!picked);
  }
  function shake(el){ if (calm) return; el.classList.remove("pg-no"); void el.offsetWidth; el.classList.add("pg-no"); }
  function place(i, quiet){
    var slot = slots[i], card = cards[i];
    if (!slot.parentNode) return;
    slot.replaceWith(card);
    if (!quiet && !calm) card.classList.add("pg-placed");
    var chip = chips[i]; if (chip.parentNode) chip.remove();
    left--;
  }
  function burst(el){
    if (calm) return;
    var b = document.createElement("span"); b.className = "qz-burst"; b.setAttribute("aria-hidden", "true");
    var C = ["#292F36", "#4ECDC4", "#FF6B6B", "#FFE66D", "#17A551"];
    for (var n = 0; n < 34; n++){
      var p = document.createElement("i"), a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 90;
      p.style.setProperty("--dx", Math.round(Math.cos(a) * d * 1.8) + "px");
      p.style.setProperty("--dy", Math.round(Math.sin(a) * d - 30) + "px");
      p.style.setProperty("--r", Math.round(Math.random() * 540 - 270) + "deg");
      p.style.background = C[n % C.length]; p.style.animationDelay = Math.round(Math.random() * 90) + "ms";
      if (n % 3 === 0) p.style.borderRadius = "50%";
      b.appendChild(p);
    }
    el.style.position = el.style.position || "relative";
    el.appendChild(b); setTimeout(function(){ b.remove(); }, 1400);
  }
  function tryPlace(chip, slot){
    var i = +chip.dataset.key;
    if (+slot.dataset.key === i){
      var hadF = document.activeElement === chip || document.activeElement === slot;
      pick(null); place(i);
      if (left === 0){
        panel.classList.add("pg-won");
        panel.querySelector(".pg-title").textContent = T.won;
        statusEl.textContent = T.won;
        /* Review-Board: das Panel springt beim Gewinnen zurück nach oben,
           also holen wir es ins Bild, sonst sieht niemand den Jubel. */
        var pr = panel.getBoundingClientRect();
        if (pr.top < 80 || pr.bottom > window.innerHeight) panel.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
        setTimeout(function(){ burst(panel); }, calm ? 0 : 350);
      } else {
        statusEl.textContent = T.yes + " " + T.left(left);
        var next = chipsEl.querySelector(".pg-chip"); if (next && hadF) next.focus();
      }
    } else {
      shake(slot); shake(chip);
      statusEl.textContent = T.no;
    }
  }
  chipsEl.addEventListener("click", function(e){
    var chip = e.target.closest(".pg-chip");
    if (!chip || chip.dataset.dragged) { if (chip) delete chip.dataset.dragged; return; }
    pick(chip);
  });
  table.addEventListener("click", function(e){
    var slot = e.target.closest(".pg-slot");
    if (!slot) return;
    if (picked) tryPlace(picked, slot);
    else openPick(slot);
  });

  /* ---- Paare ohne Ziehen (27.10.2026): leeren Platz antippen, Zwilling wählen ---- */
  var openP = null;
  function closePick(focusSlot){
    if (!openP) return;
    var o = openP; openP = null;
    o.box.replaceWith(o.slot);
    if (focusSlot) o.slot.focus();
  }
  function openPick(slot){
    closePick(false);
    panel.classList.add("pg-started");
    var box = document.createElement("div");
    box.className = "pg-pick"; box.setAttribute("role", "group"); box.setAttribute("aria-label", XT.which);
    var q = document.createElement("p"); q.className = "pg-pick-q"; q.textContent = XT.which; q.setAttribute("aria-live", "polite");
    var x = document.createElement("button"); x.type = "button"; x.className = "pg-pick-x"; x.setAttribute("aria-label", XT.close); x.textContent = "✕";
    var opts = document.createElement("div"); opts.className = "pg-pick-opts";
    var left_ = Array.prototype.slice.call(chipsEl.querySelectorAll(".pg-chip"));
    for (var k = left_.length - 1; k > 0; k--){ var j = Math.floor(Math.random() * (k + 1)); var t = left_[k]; left_[k] = left_[j]; left_[j] = t; }
    left_.forEach(function(chip){
      var b = document.createElement("button"); b.type = "button"; b.className = "pg-opt"; b.dataset.key = chip.dataset.key;
      b.innerHTML = '<span class="pg-ico" aria-hidden="true">🤖</span><span></span>';
      b.lastChild.textContent = chip.lastChild.textContent;
      opts.appendChild(b);
    });
    box.appendChild(x); box.appendChild(q); box.appendChild(opts);
    slot.replaceWith(box);
    openP = { slot: slot, box: box };
    x.addEventListener("click", function(){ closePick(true); });
    box.addEventListener("keydown", function(e){ if (e.key === "Escape"){ e.stopPropagation(); closePick(true); } });
    opts.addEventListener("click", function(e){
      var b = e.target.closest(".pg-opt"); if (!b || b.disabled) return;
      if (b.dataset.key === slot.dataset.key){
        closePick(false);
        tryPlace(chips[+b.dataset.key], slot);
      } else {
        shake(b); b.classList.add("pg-opt-no"); b.disabled = true;
        q.textContent = XT.no;
        var nx = opts.querySelector(".pg-opt:not([disabled])"); if (nx) nx.focus();
      }
    });
    var first = opts.querySelector(".pg-opt"); if (first) first.focus({ preventScroll: true });
    var r = box.getBoundingClientRect();
    if (r.bottom > window.innerHeight - 10) box.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "nearest" });
  }
  document.addEventListener("click", function(e){
    if (openP && !openP.box.contains(e.target) && !e.target.closest(".pg-slot")) closePick(false);
  });

  /* ---- Paare auf dem Handy (27.10.2026): Handy, ein Paar nach dem anderen ---- */
  var phoneMode = !!(window.matchMedia && window.matchMedia("(max-width: 760px)").matches);
  if (phoneMode) (function(){
    var PM = GR4AI_TEXT.pairsPhone;
    function mk(tag, cls, txt){ var e = document.createElement(tag); e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function mix(a){ for (var k = a.length - 1; k > 0; k--){ var j = Math.floor(Math.random() * (k + 1)); var t = a[k]; a[k] = a[j]; a[j] = t; } return a; }
    function copy(el){ var c = el.cloneNode(true); c.removeAttribute("id"); Array.prototype.forEach.call(c.querySelectorAll("[id]"), function(x){ x.removeAttribute("id"); }); c.classList.remove("pg-placed"); return c; }
    function toPanel(){ var y = panel.getBoundingClientRect().top + window.scrollY - 84; if (Math.abs(window.scrollY - y) > 4) window.scrollTo({ top: y, behavior: calm ? "auto" : "smooth" }); }
    grid.classList.add("pg-mobile"); panel.classList.add("pg-mode-m");
    panel.querySelector(".pg-how").textContent = PM.how;
    var m = mk("div", "pg-m"); panel.insertBefore(m, panel.querySelector(".pg-foot"));
    var n = phys.length, idx = 0;
    function show(){
      var i = idx;
      m.innerHTML = "";
      var step = mk("p", "pg-m-step", PM.step.replace("{n}", idx + 1).replace("{t}", n));
      var arrow = mk("div", "pg-m-arrow", "↓"); arrow.setAttribute("aria-hidden", "true");
      var area = mk("div", "pg-m-area");
      var q = mk("p", "pg-m-q", XT.which); q.setAttribute("aria-live", "polite");
      var opts = mk("div", "pg-m-opts");
      mix(cards.map(function(_, k){ return k; })).forEach(function(k){
        var b = mk("button", "pg-opt"); b.type = "button"; b.dataset.key = k;
        b.innerHTML = '<span class="pg-ico" aria-hidden="true">🤖</span><span></span>';
        b.lastChild.textContent = term(cards[k]);
        opts.appendChild(b);
      });
      area.appendChild(q); area.appendChild(opts);
      m.appendChild(step); m.appendChild(copy(phys[i])); m.appendChild(arrow); m.appendChild(area);
      opts.addEventListener("click", function(e){
        var b = e.target.closest(".pg-opt"); if (!b || b.disabled) return;
        if (+b.dataset.key === i){
          Array.prototype.forEach.call(opts.querySelectorAll(".pg-opt"), function(x){ x.disabled = true; });
          b.classList.add("pg-opt-yes"); q.textContent = T.yes;
          setTimeout(function(){
            var d = copy(cards[i]); if (!calm) d.classList.add("pg-placed");
            area.innerHTML = ""; area.appendChild(d);
            if (idx < n - 1){
              var nx = mk("button", "pg-m-next", PM.next); nx.type = "button";
              nx.addEventListener("click", function(){
                idx++; show(); toPanel();
                var f = m.querySelector(".pg-opt"); if (f) f.focus({ preventScroll: true });
              });
              area.appendChild(nx); nx.focus({ preventScroll: true });
              var r = nx.getBoundingClientRect(); if (r.bottom > window.innerHeight - 8) nx.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "end" });
            } else setTimeout(finish, calm ? 0 : 700);
          }, calm ? 0 : 450);
        } else {
          shake(b); b.classList.add("pg-opt-no"); b.disabled = true;
          q.textContent = XT.no;
        }
      });
    }
    function finish(){
      for (var k = 0; k < slots.length; k++) place(k, true);
      grid.classList.remove("pg-mobile"); m.remove();
      panel.classList.add("pg-won");
      panel.querySelector(".pg-title").textContent = T.won; statusEl.textContent = T.won;
      toPanel();
      setTimeout(function(){ burst(panel); }, calm ? 0 : 350);
    }
    skipBtn.addEventListener("click", function(){ grid.classList.remove("pg-mobile"); });
    show();
  })();
  skipBtn.addEventListener("click", function(){
    closePick(false); pick(null);
    for (var i = 0; i < slots.length; i++) place(i, true);
    panel.classList.add("pg-shown");
    panel.remove();
  });
  document.addEventListener("keydown", function(e){ if (e.key === "Escape" && picked) pick(null); });

  /* ---- Ziehen (Maus, Finger, Stift) ---- */
  var drag = null, raf = 0;
  function slotAt(x, y){
    var el = document.elementFromPoint(x, y);
    return el && el.closest ? el.closest(".pg-slot") : null;
  }
  function edgeScroll(){
    if (!drag) { raf = 0; return; }
    var y = drag.y, h = window.innerHeight, v = 0;
    if (y > h - 70) v = Math.min(18, (y - (h - 70)) / 3 + 4);
    else if (y < 150 && window.scrollY > 0) v = -Math.min(18, (150 - y) / 6 + 4);
    if (v) { window.scrollBy(0, v); hover(); }
    raf = requestAnimationFrame(edgeScroll);
  }
  function hover(){
    var s = slotAt(drag.x, drag.y);
    if (s !== drag.over){ if (drag.over) drag.over.classList.remove("pg-over"); drag.over = s; if (s) s.classList.add("pg-over"); }
  }
  chipsEl.addEventListener("pointerdown", function(e){
    var chip = e.target.closest(".pg-chip");
    if (!chip || e.button > 0 || e.pointerType === "touch") return;
    drag = { chip: chip, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, on: false, over: null, ghost: null, id: e.pointerId };
    try { chip.setPointerCapture(e.pointerId); } catch(err){}
  });
  chipsEl.addEventListener("pointermove", function(e){
    if (!drag || e.pointerId !== drag.id) return;
    drag.x = e.clientX; drag.y = e.clientY;
    if (!drag.on){
      if (Math.abs(drag.x - drag.sx) + Math.abs(drag.y - drag.sy) < 8) return;
      drag.on = true;
      var r = drag.chip.getBoundingClientRect();
      drag.dx = drag.sx - r.left; drag.dy = drag.sy - r.top;
      var g = drag.chip.cloneNode(true); g.className = "pg-chip pg-ghost"; g.removeAttribute("aria-pressed"); g.setAttribute("aria-hidden", "true");
      g.style.width = r.width + "px";
      document.body.appendChild(g); drag.ghost = g;
      drag.chip.classList.add("pg-lifted");
      if (picked) { picked.setAttribute("aria-pressed", "false"); picked = null; }
      table.classList.add("pg-armed");
      if (!raf) raf = requestAnimationFrame(edgeScroll);
    }
    drag.ghost.style.transform = "translate(" + (drag.x - drag.dx) + "px," + (drag.y - drag.dy) + "px) rotate(-4deg)";
    hover();
    e.preventDefault();
  });
  function endDrag(e, cancel){
    if (!drag || (e && e.pointerId !== drag.id)) return;
    var d = drag; drag = null;
    if (!d.on) return;
    d.chip.dataset.dragged = "1";
    setTimeout(function(){ delete d.chip.dataset.dragged; }, 0);
    if (d.ghost) d.ghost.remove();
    d.chip.classList.remove("pg-lifted");
    table.classList.remove("pg-armed");
    if (d.over) d.over.classList.remove("pg-over");
    if (!cancel && d.over) tryPlace(d.chip, d.over);
    panel.classList.add("pg-started");
  }
  chipsEl.addEventListener("pointerup", function(e){ endDrag(e, false); });
  chipsEl.addEventListener("pointercancel", function(e){ endDrag(e, true); });
})();
;

/* ===== Teil 10 ===== */
/* Korrekturen nach dem Review-Board (27.10.2026)
   1) Flip-, Berufs- und Studienkarten per Tastatur: Tab, Enter, Leertaste.
      Die verdeckte Seite ist inert, damit Tab nicht in unsichtbare Links springt.
   2) Padlet-Galerie lädt erst nach Klick (Datenschutz). */
(function(){
  var cards = document.querySelectorAll(".flip-card, .career-card");
  cards.forEach(function(card){
    var front = card.querySelector(".flip-front, .career-card-front");
    var back = card.querySelector(".flip-back, .career-card-back");
    var h = front && front.querySelector("h4");
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    if (h) card.setAttribute("aria-label", h.textContent.trim());
    function sync(){
      var open = card.classList.contains("is-flipped");
      card.setAttribute("aria-expanded", open ? "true" : "false");
      if (back){ if (open) back.removeAttribute("inert"); else back.setAttribute("inert", ""); }
      if (front){ if (open) front.setAttribute("aria-hidden", "true"); else front.removeAttribute("aria-hidden"); }
      if (open && back) card.removeAttribute("aria-label");
      else if (h) card.setAttribute("aria-label", h.textContent.trim());
    }
    sync();
    new MutationObserver(sync).observe(card, { attributes: true, attributeFilter: ["class"] });
    card.addEventListener("keydown", function(e){
      if (e.target !== card) return;
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar"){ e.preventDefault(); card.click(); }
    });
  });
  document.querySelectorAll(".padlet-load").forEach(function(btn){
    /* Vorschaubild (31.10.): ein bei uns gespeichertes Bild der Pinnwand. Padlet selbst lädt weiterhin erst nach dem Tippen. */
    var pv = btn.getAttribute("data-preview");
    if (pv){
      var pb = document.createElement("button"); pb.type = "button"; pb.className = "padlet-preview";
      pb.setAttribute("aria-label", btn.textContent.trim());
      var im = document.createElement("img"); im.src = pv; im.alt = ""; im.loading = "lazy"; im.decoding = "async";
      pb.appendChild(im); pb.addEventListener("click", function(){ btn.click(); });
      btn.parentNode.insertBefore(pb, btn);
    }
    btn.addEventListener("click", function(){
      var gate = btn.closest(".padlet-gate");
      var f = document.createElement("iframe");
      f.src = btn.getAttribute("data-src");
      f.title = btn.getAttribute("data-title");
      f.setAttribute("allow", "camera;microphone;geolocation");
      gate.replaceWith(f);
      f.focus();
    });
  });
})();
;

/* ===== Teil 11 ===== */
/* Design-Board-Korrekturen (27.10.2026)
   Antworten mischen, Karten schließen, Wort-Hinweis, Weiterlesen, Fokus, ruhige Schleifen. */
(function(){
  var S = GR4AI_TEXT.boardFixes;
  var GANG = ["katerina", "rebecca", "anish", "bembe", "ling", "fleur", "nallah", "ronan", "nicola", "tilly", "robert"];
  /* 1) Antworten der Kapitel-Quizze zufällig ordnen (die Lösung hängt am Attribut, nicht an der Stelle) */
  document.querySelectorAll(".quiz-block .quiz-options").forEach(function(box){
    if (box.id === "finalQuizOptions") return;
    var b = Array.prototype.slice.call(box.querySelectorAll(".quiz-option"));
    for (var i = b.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; }
    b.forEach(function(x){ box.appendChild(x); });
  });
  /* 2) Fokus nach einer Antwort auf die Antwortblase, nach Start auf die erste Frage */
  document.querySelectorAll(".quiz-block .quiz-option").forEach(function(o){
    o.addEventListener("click", function(){
      var blk = o.closest(".quiz-block"); if (!blk) return;
      setTimeout(function(){ var bub = blk.querySelector(".quiz-answer-bubble"); if (bub && !bub.closest("[hidden]")){ bub.setAttribute("tabindex", "-1"); bub.focus({ preventScroll: true }); } }, 60);
    });
  });
  var st = document.querySelector(".final-quiz-start");
  if (st) st.addEventListener("click", function(){ setTimeout(function(){ var q = document.getElementById("finalQuizQuestionText"); if (q) q.focus({ preventScroll: true }); }, 60); });
  /* 3) Berufs- und Studienkarten: sichtbares ✕, Escape schließt, Bild schließt statt Lightbox */
  document.querySelectorAll(".career-card").forEach(function(card){
    var back = card.querySelector(".career-card-back"); if (!back) return;
    var x = document.createElement("button"); x.type = "button"; x.className = "cc-close"; x.setAttribute("aria-label", S.close); x.textContent = "✕";
    x.addEventListener("click", function(e){ e.stopPropagation(); card.classList.remove("is-flipped"); card.focus({ preventScroll: true }); });
    back.appendChild(x);
    var img = back.querySelector(".career-card-img"); if (img){ img.removeAttribute("onclick"); img.style.cursor = "inherit"; }
  });
  document.addEventListener("keydown", function(e){
    if (e.key !== "Escape") return;
    var open = document.querySelector(".career-card.is-flipped"); if (open){ open.classList.remove("is-flipped"); open.focus({ preventScroll: true }); }
  });
  /* 4) Wort gesammelt: kurzer Hinweis unten */
  var toast = document.createElement("div"); toast.className = "gw-toast"; toast.setAttribute("role", "status"); document.body.appendChild(toast);
  var tt = null;
  document.addEventListener("gr4ai:word", function(e){
    var gp = document.getElementById("glossaryPop");          /* Wort-Karte offen: Hinweis oben statt über der Erklärung */
    toast.classList.toggle("is-top", !!(gp && !gp.hidden));
    toast.textContent = "✨ " + S.toast.replace("{n}", e.detail.n).replace("{t}", e.detail.t);
    toast.classList.add("is-on"); clearTimeout(tt); tt = setTimeout(function(){ toast.classList.remove("is-on"); }, 2200);
  });
  /* 5) Konfetti-Funke für die Schlussprüfung (gleiches Aussehen wie in den Kapitel-Quizzen) */
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.gr4aiBurst = function(el){
    if (calm || !el) return;
    var b = document.createElement("span"); b.className = "qz-burst"; b.setAttribute("aria-hidden", "true");
    var C = ["#292F36", "#4ECDC4", "#FF6B6B", "#FFE66D", "#17A551"];
    for (var n = 0; n < 28; n++){
      var p = document.createElement("i"), a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 80;
      p.style.setProperty("--dx", Math.round(Math.cos(a) * d * 1.8) + "px"); p.style.setProperty("--dy", Math.round(Math.sin(a) * d - 30) + "px");
      p.style.setProperty("--r", Math.round(Math.random() * 540 - 270) + "deg"); p.style.background = C[n % C.length];
      if (n % 3 === 0) p.style.borderRadius = "50%"; b.appendChild(p);
    }
    el.style.position = el.style.position || "relative"; el.appendChild(b); setTimeout(function(){ b.remove(); }, 1400);
  };
  /* 6) Weiterlesen: Umschlag-Knopf führt zum ersten ungelesenen Kapitel */
  try {
    var seen = JSON.parse(localStorage.getItem("gr4ai-chapters") || "[]") || [];
    if (seen.length){
      var nx = null;
      for (var k = 1; k <= 15; k++){ if (seen.indexOf("ch" + k) < 0 && document.getElementById("ch" + k)){ nx = k; break; } }
      var cta = document.querySelector(".cv-actions .btn-cta");
      if (nx && cta){
        cta.setAttribute("href", "#ch" + nx); cta.classList.add("is-continue");
        cta.innerHTML = S.cover.replace("{n}", nx) + ' <span class="arrow" aria-hidden="true">→</span>';
        var r = document.createElement("a"); r.href = "#meet-the-gang"; r.className = "cv-restart"; r.textContent = S.restart;
        cta.parentNode.insertBefore(r, cta.nextSibling);
      }
    }
  } catch (e) {}
  /* 7) Endlose Deko-Schleifen: zweimal spielen, wenn sie ins Bild kommen, dann ruhen */
  function calmLoops(){
    if (!document.getAnimations || !window.IntersectionObserver) return;
    document.getAnimations().forEach(function(a){
      if (a.__calm) return;
      var eff = a.effect, t = eff && eff.getTiming && eff.getTiming(), el = eff && eff.target;
      if (!t || t.iterations !== Infinity || !el || !el.closest) return;
      if (el.closest(".hype-cart, .hype-chart, .pg-panel, .pg-slot, .confetti-layer, .lg-overlay, .cn-panel, .cloud-intro")) return;
      a.__calm = 1;
      var dur = (typeof t.duration === "number" ? t.duration : parseFloat(t.duration)) || 1000, timer = null;
      a.pause();
      var io = new IntersectionObserver(function(es){
        es.forEach(function(en){
          clearTimeout(timer);
          if (en.isIntersecting){ try { a.play(); } catch (e) {} timer = setTimeout(function(){ try { a.pause(); } catch (e) {} }, dur * 2 + (t.delay || 0)); }
          else { try { a.pause(); } catch (e) {} }
        });
      }, { threshold: 0.15 });
      io.observe(el);
    });
  }
  window.addEventListener("load", function(){ calmLoops(); setTimeout(calmLoops, 1500); });
  var ct = 0;
  window.addEventListener("scroll", function(){ var now = Date.now(); if (now - ct > 2000){ ct = now; calmLoops(); } }, { passive: true });
})();
;

/* ===== Teil 12 ===== */
/* Umschlag zum Anfassen (27.10.2026)
   1) Kinder auf dem Umschlag: Tippen öffnet ihre Karte in der Bande.
   2) Die Wolke auf dem Umschlag kichert und verstreut ihre Ziffern.
   3) Kette in Kapitel 4: bricht sie um, wird sie senkrecht. */
(function(){
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function cover(){
    var art = document.querySelector(".cv-art"); if (!art) return true;
    var faces = Array.prototype.slice.call(document.querySelectorAll("#meet-the-gang .gd-face"));
    if (!faces.length) return false;
    art.removeAttribute("aria-hidden");
    var cloud = art.querySelector(".cv-cloud");
    if (cloud) cloud.setAttribute("aria-hidden", "true");
    art.querySelectorAll(".cv-kid").forEach(function(k){
      var src = k.getAttribute("src");
      var face = faces.filter(function(f){ var i = f.querySelector("img"); return i && i.getAttribute("src") === src; })[0];
      if (!face) { k.setAttribute("aria-hidden", "true"); return; }
      k.setAttribute("role", "button"); k.tabIndex = 0; k.setAttribute("alt", face.getAttribute("aria-label") || "");
      function go(){
        face.click();
        var g = document.getElementById("meet-the-gang");
        if (g) g.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        var dk = document.querySelector(".gd-deck"); if (dk) setTimeout(function(){ try { dk.focus({ preventScroll: true }); } catch(e){} }, reduce ? 0 : 500);
      }
      k.addEventListener("click", go);
      k.addEventListener("keydown", function(e){ if (e.key === "Enter" || e.key === " "){ e.preventDefault(); go(); } });
    });
    if (cloud) cloud.addEventListener("animationend", function(e){ if (e.animationName === "cv-giggle") cloud.classList.remove("cv-giggle"); });
    if (cloud) cloud.addEventListener("click", function(){
      cloud.classList.remove("cv-giggle"); void cloud.offsetWidth; cloud.classList.add("cv-giggle");
      if (reduce) return;
      var bits = ["0", "1", "AI", "1", "0", "AI", "0", "1", "1", "0", "AI", "0"];
      bits.forEach(function(t, n){
        var s = document.createElement("span"); s.className = "cv-bit" + (t === "AI" ? " t" : ""); s.textContent = t;
        var a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 90;
        s.style.setProperty("--dx", Math.round(Math.cos(a) * d) + "px"); s.style.setProperty("--dy", Math.round(Math.sin(a) * d) + "px");
        s.style.setProperty("--r", Math.round(Math.random() * 120 - 60) + "deg"); s.style.animationDelay = (n * 18) + "ms";
        art.appendChild(s); setTimeout(function(){ s.remove(); }, 1300);
      });
    });
    return true;
  }
  if (!cover()) { var tries = 0, t = setInterval(function(){ if (cover() || ++tries > 20) clearInterval(t); }, 150); }

  function flows(){
    document.querySelectorAll(".flow-diagram").forEach(function(d){
      d.classList.remove("is-wrapped");
      if (window.innerWidth <= 760) return;
      var s = d.querySelectorAll(".flow-step"); if (s.length < 2) return;
      if (s[0].offsetTop !== s[s.length - 1].offsetTop) d.classList.add("is-wrapped");
    });
  }
  flows();
  window.addEventListener("resize", flows);
  window.addEventListener("load", flows);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(flows);
})();
;

/* ===== Teil 13: Hype-Kurve groß (30.10.2026) =====
   Auf Telefon und Tablet ist die Kurve zu klein. Knopf „Größer“ (und Tippen auf die Kurve)
   öffnet sie bildschirmfüllend; hochkant gehaltene Telefone bekommen sie quer gedreht.
   Das Auto bleibt dieselbe Grafik und lässt sich auch groß ziehen. */
;(function(){
  var chart = document.querySelector('.hype-chart');
  var svg = chart && chart.querySelector('svg');
  if (!svg) return;
  var T = (window.GR4AI_TEXT && GR4AI_TEXT.hypeZoom) || { open: "Make it bigger", close: "Close" };
  var small = window.matchMedia('(max-width: 900px)');
  var portrait = window.matchMedia('(orientation: portrait)');
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'hype-zoom';
  btn.innerHTML = '<span aria-hidden="true">⤢</span> ' + T.open;
  chart.appendChild(btn);
  var box = null, stage = null, x = null, last = null;
  function build(){
    box = document.createElement('div'); box.className = 'hz'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    var h = chart.closest('.hype-box') && chart.closest('.hype-box').querySelector('h4');
    if (h) box.setAttribute('aria-label', h.textContent.replace(/^\W+/, '').trim());
    stage = document.createElement('div'); stage.className = 'hz-stage';
    x = document.createElement('button'); x.type = 'button'; x.className = 'hz-x';
    x.setAttribute('aria-label', T.close); x.textContent = '✕';
    box.appendChild(stage); box.appendChild(x); document.body.appendChild(box);
    x.addEventListener('click', close);
    box.addEventListener('click', function(e){ if (e.target === box) close(); });
  }
  function orient(){ if (box) box.classList.toggle('hz-rot', portrait.matches && small.matches); }
  function open(){
    if (!box) build();
    last = document.activeElement;
    chart.style.minHeight = chart.offsetHeight + 'px';
    stage.appendChild(svg); orient();
    box.hidden = false; document.documentElement.classList.add('hz-lock');
    Array.prototype.forEach.call(document.body.children, function(el){ if (el !== box && !el.inert){ el.inert = true; el.__hzInert = true; } });
    try { x.focus({ preventScroll: true }); } catch(e){}
  }
  function close(){
    if (!box || box.hidden) return;
    box.hidden = true; document.documentElement.classList.remove('hz-lock');
    Array.prototype.forEach.call(document.body.children, function(el){ if (el.__hzInert){ el.inert = false; el.__hzInert = false; } });
    chart.insertBefore(svg, btn); chart.style.minHeight = '';
    if (last) try { last.focus({ preventScroll: true }); } catch(e){}
  }
  btn.addEventListener('click', open);
  /* Gremium 31.10.: Großansicht nur über den Knopf (ein Tipp neben das Auto öffnete sie unerwartet).
     Das Auto bekommt eine unsichtbare, größere Trefferfläche. */
  var labels = Array.prototype.map.call(svg.querySelectorAll('.hype-label'), function(t){ return t.textContent.trim(); }).filter(Boolean);
  if (labels.length){
    var ol = document.createElement('ol'); ol.className = 'pr-sr';
    labels.forEach(function(t){ var li = document.createElement('li'); li.textContent = t; ol.appendChild(li); });
    chart.appendChild(ol);
  }
  var cartG = svg.querySelector('.hype-cart');
  if (cartG){
    var hit = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    hit.setAttribute('r', '46'); hit.setAttribute('cx', '0'); hit.setAttribute('cy', '0');
    hit.setAttribute('fill', 'transparent'); hit.setAttribute('pointer-events', 'all'); hit.setAttribute('class', 'hype-cart-hit');
    cartG.insertBefore(hit, cartG.firstChild);
  }
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && box && !box.hidden) { e.preventDefault(); close(); } });
  window.addEventListener('resize', orient);
})();

/* ===== Teil 14: Sortierspiel „Was kann KI, was nicht?“ (Kap. 5, 30.10.2026) =====
   Aus den beiden Pillen-Listen wird ein Spiel: links zwei leere Felder, rechts alle Karten gemischt.
   Maus: ziehen und ablegen. Touch: Karte antippen und Feld wählen, oder lange drücken und ziehen.
   Tastatur: Karte mit Enter wählen, dann Feld wählen. Richtige Karte bleibt im Feld, falsche wackelt
   und bleibt liegen. Ohne JavaScript bleiben die beiden Listen stehen. Texte: GR4AI_TEXT.sortGame */
;(function(){
  var groups = document.querySelectorAll('#ch5 .capability-group');
  if (groups.length < 2) return;
  var T = (window.GR4AI_TEXT && GR4AI_TEXT.sortGame); if (!T) return;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function mk(tag, cls, txt){ var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  var heads = [groups[0].querySelector('.capability-head'), groups[1].querySelector('.capability-head')];
  var cards = [];
  [0, 1].forEach(function(side){
    groups[side].querySelectorAll('.pill').forEach(function(p){ cards.push({ html: p.innerHTML, side: side }); });
  });
  for (var i = cards.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = cards[i]; cards[i] = cards[j]; cards[j] = t; }

  var game = mk('div', 'sg'); game.setAttribute('role', 'group'); game.setAttribute('aria-label', T.title);
  var head = mk('div', 'sg-head');
  head.appendChild(mk('h4', 'sg-title', T.title));
  head.appendChild(mk('p', 'sg-how', T.how));
  var count = mk('p', 'sg-count'); head.appendChild(count);
  game.appendChild(head);
  var board = mk('div', 'sg-board'); game.appendChild(board);
  var boxesCol = mk('div', 'sg-boxes'); board.appendChild(boxesCol);
  var boxes = [0, 1].map(function(side){
    var b = mk('div', 'sg-box ' + (side ? 'is-cannot' : 'is-can'));
    b.setAttribute('data-side', side);
    var h = mk('p', 'sg-box-h'); h.innerHTML = '<span class="sg-box-ico" aria-hidden="true">' + (side ? '✗' : '✓') + '</span>' + (side ? T.cannot : T.can);
    b.appendChild(h);
    var nn = mk('span', 'sg-box-n', '0'); h.appendChild(nn);
    var list = mk('div', 'sg-box-list'); b.appendChild(list);
    var empty = mk('p', 'sg-empty', T.empty); list.appendChild(empty);
    boxesCol.appendChild(b);
    return b;
  });
  var poolWrap = mk('div', 'sg-poolwrap'); board.appendChild(poolWrap);
  poolWrap.appendChild(mk('p', 'sg-pool-h', T.pool));
  var pool = mk('div', 'sg-pool'); poolWrap.appendChild(pool);
  var say = mk('p', 'sg-say'); say.setAttribute('role', 'status'); say.setAttribute('aria-live', 'polite'); game.appendChild(say);
  var again = mk('button', 'btn-cta sg-again', T.again); again.type = 'button'; again.hidden = true; game.appendChild(again);

  var choose = mk('div', 'sg-choose'); choose.hidden = true;
  choose.appendChild(mk('p', 'sg-choose-q', T.where));
  var cMsg = mk('p', 'sg-choose-msg'); cMsg.setAttribute('aria-hidden', 'true');
  var cBtns = [0, 1].map(function(side){
    var b = mk('button', 'sg-choose-b ' + (side ? 'is-cannot' : 'is-can')); b.type = 'button';
    b.innerHTML = '<span aria-hidden="true">' + (side ? '✗' : '✓') + '</span> ' + (side ? T.cannot : T.can);
    b.addEventListener('click', function(){ if (sel) place(sel, side); });
    choose.appendChild(b); return b;
  });
  choose.appendChild(cMsg);

  var chips = cards.map(function(c, n){
    var el = mk('div', 'sg-chip'); el.innerHTML = c.html; el.tabIndex = 0;
    el.setAttribute('role', 'button'); el.setAttribute('aria-haspopup', 'true'); el.setAttribute('aria-expanded', 'false');
    el.__side = c.side; pool.appendChild(el); return el;
  });
  var done = 0, total = chips.length, sel = null;
  function setCount(){ count.textContent = T.count.replace('{n}', done).replace('{t}', total); }
  setCount();

  groups[0].parentNode.insertBefore(game, groups[0]);
  groups[0].hidden = true; groups[1].hidden = true;

  function select(el){
    if (sel === el){ unselect(); return; }
    unselect(); sel = el; el.classList.add('is-sel'); el.setAttribute('aria-expanded', 'true'); cMsg.textContent = '';
    el.insertAdjacentElement('afterend', choose); choose.hidden = false;
    try { cBtns[0].focus({ preventScroll: true }); } catch(e){}
  }
  function unselect(){
    if (!sel) return; sel.classList.remove('is-sel'); sel.setAttribute('aria-expanded', 'false'); sel = null;
    choose.hidden = true; game.appendChild(choose);
  }
  function place(el, side){
    var back = el;
    unselect();
    if (el.__side === side){
      el.classList.add('is-done'); el.removeAttribute('role'); el.removeAttribute('aria-haspopup'); el.removeAttribute('aria-expanded'); el.tabIndex = -1;
      var list = boxes[side].querySelector('.sg-box-list'); var em = list.querySelector('.sg-empty'); if (em) em.remove();
      /* Platzhalter an der alten Stelle: die Liste springt nicht weg, und das Kind sieht, wohin die Karte ging */
      var flash = mk('p', 'sg-flash', '✓ ' + (side ? T.cannot : T.can));
      el.insertAdjacentElement('beforebegin', flash);
      setTimeout(function(){ flash.classList.add('is-gone'); setTimeout(function(){ flash.remove(); }, 400); }, calm ? 900 : 1300);
      list.appendChild(el); done++; setCount();
      boxes[side].querySelector('.sg-box-n').textContent = list.querySelectorAll('.sg-chip').length;
      say.textContent = T.right;
      if (!calm && window.gr4aiBurst) window.gr4aiBurst(el);
      boxes[side].classList.remove('is-hit'); void boxes[side].offsetWidth; boxes[side].classList.add('is-hit');
      if (done === total){ say.textContent = T.done; again.hidden = false; game.classList.add('is-over'); if (!calm && typeof launchConfetti === 'function'){ window.__gr4aiConfetti = 120; } }
      var next = pool.querySelector('.sg-chip'); if (next && document.activeElement && game.contains(document.activeElement)) try { next.focus({ preventScroll: true }); } catch(e){}
    } else {
      say.textContent = T.wrong;
      select(el); cMsg.textContent = T.wrong;            /* Gremium 31.10.: Hinweis direkt unter den Knöpfen */
      boxes[side].classList.remove('is-miss'); void boxes[side].offsetWidth; boxes[side].classList.add('is-miss');
      if (!calm){ back.classList.remove('is-no'); void back.offsetWidth; back.classList.add('is-no'); }
    }
  }
  again.addEventListener('click', function(){
    game.classList.remove('is-over'); boxes.forEach(function(b){ b.querySelector('.sg-box-n').textContent = '0'; });
    for (var i = chips.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = chips[i]; chips[i] = chips[j]; chips[j] = t; }
    chips.forEach(function(el){ el.classList.remove('is-done'); el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-haspopup', 'true'); el.setAttribute('aria-expanded', 'false'); pool.appendChild(el); });
    boxes.forEach(function(b){ var l = b.querySelector('.sg-box-list'); l.textContent = ''; l.appendChild(mk('p', 'sg-empty', T.empty)); });
    done = 0; setCount(); say.textContent = ''; again.hidden = true;
    try { chips[0].focus({ preventScroll: true }); } catch(e){}
  });

  /* Antippen / Klicken / Tastatur */
  pool.addEventListener('click', function(e){
    if (e.target.closest('a')) return;               // Fachwort-Link öffnet die Wortkarte
    var el = e.target.closest('.sg-chip'); if (!el || el.__dragged){ if (el) el.__dragged = false; return; }
    select(el);
  });
  pool.addEventListener('keydown', function(e){
    var el = e.target.closest('.sg-chip'); if (!el || e.target !== el) return;
    if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); select(el); }
  });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && sel){ var s = sel; unselect(); try { s.focus(); } catch(x){} } });
  document.addEventListener('click', function(e){ if (sel && !game.contains(e.target)) unselect(); });

  /* Ziehen: Maus sofort, Finger nach kurzem Drücken */
  var drag = null;
  function overBox(x, y){
    for (var i = 0; i < 2; i++){ var r = boxes[i].getBoundingClientRect(); if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return i; }
    return -1;
  }
  function startDrag(el, x, y){
    unselect();
    var r = el.getBoundingClientRect();
    var ghost = el.cloneNode(true); ghost.className = 'sg-chip sg-ghost'; ghost.style.width = r.width + 'px';
    document.body.appendChild(ghost);
    drag = { el: el, ghost: ghost, dx: x - r.left, dy: y - r.top, over: -1 };
    el.classList.add('is-lifted'); moveDrag(x, y);
    window.addEventListener('touchmove', noScroll, { passive: false });
  }
  function moveDrag(x, y){
    drag.ghost.style.transform = 'translate(' + (x - drag.dx) + 'px,' + (y - drag.dy) + 'px) rotate(-3deg)';
    var o = overBox(x, y);
    if (o !== drag.over){ if (drag.over >= 0) boxes[drag.over].classList.remove('is-over'); if (o >= 0) boxes[o].classList.add('is-over'); drag.over = o; }
  }
  function endDrag(){
    var d = drag; drag = null; d.ghost.remove(); d.el.classList.remove('is-lifted'); window.removeEventListener('touchmove', noScroll);
    if (d.over >= 0){ boxes[d.over].classList.remove('is-over'); d.el.__dragged = true; place(d.el, d.over); }
  }
  var press = null;
  pool.addEventListener('pointerdown', function(e){
    var el = e.target.closest('.sg-chip'); if (!el || e.button > 0 || e.target.closest('a')) return;
    press = { el: el, x: e.clientX, y: e.clientY, id: e.pointerId, type: e.pointerType, timer: null };
    if (e.pointerType !== 'mouse'){
      press.timer = setTimeout(function(){ if (press){ startDrag(press.el, press.x, press.y); if (navigator.vibrate) try { navigator.vibrate(15); } catch(x){} } }, 280);
    }
  });
  window.addEventListener('pointermove', function(e){
    if (drag){ e.preventDefault(); moveDrag(e.clientX, e.clientY); return; }
    if (!press || e.pointerId !== press.id) return;
    var dist = Math.abs(e.clientX - press.x) + Math.abs(e.clientY - press.y);
    if (press.type === 'mouse' && dist > 6){ startDrag(press.el, e.clientX, e.clientY); }
    else if (press.type !== 'mouse' && dist > 10){ clearTimeout(press.timer); press = null; }   // Finger scrollt
  }, { passive: false });
  function noScroll(e){ if (drag) e.preventDefault(); }   /* nur während des Ziehens angemeldet (Gremium 31.10.) */
  function up(){ if (press){ clearTimeout(press.timer); press = null; } if (drag) endDrag(); }
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
})();

/* ===== Teil 15: Chihuahua oder Muffin (Kap. 4, 30.10.2026, Version 2) =====
   Das Kind tippt ein Feld an und entscheidet selbst „Hund“ oder „Muffin“. Richtig: Feld bekommt
   das Schild, Lob. Falsch: Feld wackelt, „Schau noch mal“, das Kind darf es erneut versuchen.
   Das Foto ist ein Schachbrett: Feld (Zeile+Spalte) gerade = Muffin. Texte: GR4AI_TEXT.muffin */
;(function(){
  var fig = document.querySelector('.mistakes .muffin-fig'); var T = window.GR4AI_TEXT && GR4AI_TEXT.muffin;
  if (!fig || !T) return;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function mk(t, c, x){ var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var img = fig.querySelector('img');
  var wrap = mk('div', 'mf-wrap'); img.parentNode.insertBefore(wrap, img); wrap.appendChild(img);
  var grid = mk('div', 'mf-grid'); wrap.appendChild(grid);
  var q = fig.querySelector('.muffin-q');
  if (q){ fig.insertBefore(mk('p', 'mf-q', q.textContent), wrap); q.remove(); }
  fig.insertBefore(mk('p', 'mf-sub', T.hint), wrap);
  var panel = mk('div', 'mf-panel');
  var ask = mk('p', 'mf-ask', T.pick);
  var btns = mk('div', 'mf-btns');
  var bDog = mk('button', 'mf-pick is-dog', '🐶 ' + T.dog); bDog.type = 'button';
  var bMuf = mk('button', 'mf-pick is-muffin', '🧁 ' + T.muffin); bMuf.type = 'button';
  btns.appendChild(bDog); btns.appendChild(bMuf);
  var say = mk('p', 'mf-say'); say.setAttribute('role', 'status'); say.setAttribute('aria-live', 'polite');
  panel.appendChild(ask); panel.appendChild(btns); panel.appendChild(say);
  var bar = mk('div', 'mf-bar'); var count = mk('p', 'mf-count'); var all = mk('button', 'mf-all', T.all); all.type = 'button';
  bar.appendChild(count); bar.appendChild(all);
  var done = mk('p', 'mf-done'); done.hidden = true;
  wrap.insertAdjacentElement('afterend', panel); panel.insertAdjacentElement('afterend', bar); bar.insertAdjacentElement('afterend', done);
  var cells = [], sel = null, found = 0, misses = 0;
  function setBtns(on){ bDog.disabled = bMuf.disabled = !on; }
  function upd(){ count.textContent = T.count.replace('{n}', found); }
  function choose(c){
    if (c.classList.contains('is-ok')) return;
    if (sel) sel.classList.remove('is-sel');
    sel = c; c.classList.add('is-sel'); c.setAttribute('aria-pressed', 'true');
    cells.forEach(function(x){ if (x !== c) x.setAttribute('aria-pressed', 'false'); });
    ask.textContent = T.ask.replace('{i}', c.__i); say.textContent = ''; say.className = 'mf-say';
    setBtns(true);
  }
  function solve(c, quiet){
    c.classList.remove('is-sel'); c.classList.add('is-ok'); c.setAttribute('aria-pressed', 'false');
    c.setAttribute('aria-label', c.__i + ': ' + c.__word); c.disabled = false; found++; upd();
    if (!quiet && !calm && window.gr4aiBurst) window.gr4aiBurst(c);
  }
  function answer(muffin){
    if (!sel) { say.textContent = T.pick; return; }
    var c = sel;
    if (c.__muffin === muffin){
      solve(c); sel = null; say.textContent = T.right; say.className = 'mf-say is-right';
      if (found === 16){ finish(); return; }
      var next = cells.filter(function(x){ return !x.classList.contains('is-ok'); })[0];
      if (next){ choose(next); say.textContent = T.right; say.className = 'mf-say is-right'; }   /* Gremium 31.10.: nächstes Feld gleich gewählt */
      else { ask.textContent = T.pick; setBtns(false); }
      if (next && document.activeElement && fig.contains(document.activeElement)) try { next.focus({ preventScroll: true }); } catch(e){}
    } else {
      misses++; say.textContent = T.wrong; say.className = 'mf-say is-wrong';
      if (!calm){ c.classList.remove('is-no'); void c.offsetWidth; c.classList.add('is-no'); }
    }
  }
  function finish(){
    ask.textContent = ''; btns.hidden = true; all.hidden = true;
    done.textContent = misses === 0 ? T.done0 : misses === 1 && T.done1 ? T.done1 : T.done.replace('{m}', misses); done.hidden = false;
    if (!calm && typeof launchConfetti === 'function' && !misses){ window.__gr4aiConfetti = 90; try { launchConfetti(); } catch(e){} }
  }
  for (var r = 0; r < 4; r++) for (var k = 0; k < 4; k++){
    var muffin = (r + k) % 2 === 0;
    var b = mk('button', 'mf-cell ' + (muffin ? 'is-muffin' : 'is-dog')); b.type = 'button';
    b.__muffin = muffin; b.__word = muffin ? T.muffin : T.dog; b.__i = r * 4 + k + 1;
    b.setAttribute('aria-label', String(b.__i)); b.setAttribute('aria-pressed', 'false');
    var s = mk('span'); s.setAttribute('aria-hidden', 'true'); s.appendChild(mk('b', null, muffin ? '🧁' : '🐶')); s.appendChild(mk('i', null, ' ' + b.__word)); b.appendChild(s);
    b.addEventListener('click', function(){ choose(this); });
    grid.appendChild(b); cells.push(b);
  }
  bDog.addEventListener('click', function(){ answer(false); });
  bMuf.addEventListener('click', function(){ answer(true); });
  all.addEventListener('click', function(){ cells.forEach(function(c){ if (!c.classList.contains('is-ok')) solve(c, true); }); sel = null; misses = Math.max(misses, 1); finish(); });
  setBtns(false); upd();
})();

/* ===== Teil 16: Erdkugel auf der Öko-Waage (Kap. 7, 30.10.2026) =====
   Eine kleine Erde liegt oben auf dem Balken und rollt zur Seite, die nach unten kippt.
   Liest die tatsächliche Neigung des Balkens (auch während seiner Animation), rechnet
   einfache Schwerkraft mit Reibung und lässt die Erde an den Enden leicht abprallen.
   Läuft nur, solange die Waage sichtbar ist. Bei „weniger Bewegung“ liegt sie still an der tiefen Seite. */
;(function(){
  var beam = document.querySelector('#ecoScale .eco-beam'); if (!beam) return;
  var ball = document.createElement('span'); ball.className = 'eco-ball'; ball.setAttribute('aria-hidden', 'true');
  ball.innerHTML = '<svg class="eco-ball-in" viewBox="0 0 40 40">' +
    '<circle cx="20" cy="20" r="18.5" fill="#5BB8E8" stroke="#15171A" stroke-width="2.5"/>' +
    '<path d="M9 11c4-4 10-5 12-2 2 2-1 4-3 5-3 1-1 4-4 5-4 2-6-1-7-3-1-2 0-4 2-5z" fill="#4CC38A" stroke="#15171A" stroke-width="1.4"/>' +
    '<path d="M24 19c4-1 9 1 10 5 1 4-2 8-5 9-3 1-3-2-3-4 0-3-4-3-3-7 0-1 0-2 1-3z" fill="#4CC38A" stroke="#15171A" stroke-width="1.4"/>' +
    '<path d="M12 27c2 0 4 2 3 4-1 1-3 1-4 0-1-1-1-4 1-4z" fill="#4CC38A" stroke="#15171A" stroke-width="1.2"/>' +
    '<ellipse cx="14" cy="10" rx="4" ry="2.4" fill="#fff" opacity=".55" transform="rotate(-30 14 10)"/></svg>';
  var face = ball.firstChild;
  beam.appendChild(ball);
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var x = 0, v = 0, raf = 0, last = 0, visible = false;
  function angle(){
    var m = getComputedStyle(beam).transform; if (!m || m === 'none') return 0;
    var p = m.match(/matrix\(([^)]+)\)/); if (!p) return 0; var n = p[1].split(',').map(parseFloat);
    return Math.atan2(n[1], n[0]);                     // Bogenmaß, positiv = rechts tiefer
  }
  function limits(){ return beam.offsetWidth / 2 - ball.offsetWidth / 2 - beam.offsetWidth * 0.02; }
  function draw(){
    var r = ball.offsetWidth / 2 || 16;
    ball.style.transform = 'translateX(' + x.toFixed(1) + 'px)';
    face.style.transform = 'rotate(' + (x / r * 180 / Math.PI).toFixed(1) + 'deg)';
  }
  function step(t){
    raf = 0; if (!visible) return;
    var dt = last ? Math.min(0.04, (t - last) / 1000) : 1 / 60; last = t;
    var a = angle(), lim = limits();
    v += 1800 * Math.sin(a) * dt;                     // Schwerkraft entlang des Balkens
    v *= Math.pow(0.55, dt);                          // Rollreibung
    x += v * dt;
    if (x > lim){ x = lim; v = -v * 0.3; }
    if (x < -lim){ x = -lim; v = -v * 0.3; }
    draw();
    var g = Math.sin(a), atWall = Math.abs(x) >= lim - 0.5 && g * x > 0;   // liegt an der Wand, in die es bergab geht
    var resting = Math.abs(v) < 2 && (Math.abs(g) < 0.005 || atWall);
    if (!resting) raf = requestAnimationFrame(step); else last = 0;
  }
  function kick(){ if (!raf && visible){ last = 0; raf = requestAnimationFrame(step); } }
  var slider = document.getElementById('ecoSlider');
  if (calm){
    var place = function(){ var val = Number(slider.value); x = val < 47 ? -limits() : val > 53 ? limits() : 0; draw(); };
    slider.addEventListener('input', place); window.addEventListener('resize', place); setTimeout(place, 50); return;
  }
  slider.addEventListener('input', kick);
  beam.addEventListener('transitionrun', kick);
  window.addEventListener('resize', kick);
  setInterval(kick, 500);                              // fängt auch die Vorführ-Bewegung des Schalters ab
  if (window.IntersectionObserver){
    new IntersectionObserver(function(es){ visible = es[0].isIntersecting; if (visible) kick(); }).observe(beam);
  } else { visible = true; kick(); }
  draw();
})();

/* ===== Teil 17: Freiwischen in Kap. 9 (30.10.2026) =====
   Die Stichpunkte der sechs Karten „Die gute Seite der KI“ liegen zuerst unter Balken.
   Mit Finger oder Maus wischt man sie frei (Pinsel ~18 px). Ab gut der Hälfte verschwindet
   der Rest von selbst. Der Text bleibt für Screenreader lesbar (Leinwand ist aria-hidden).
   „Alles aufdecken“ für alle, die nicht wischen können oder wollen. Texte: GR4AI_TEXT.scratch */
;(function(){
  var grid = document.querySelector('#ch9 .concept-grid'); var T = window.GR4AI_TEXT && GR4AI_TEXT.scratch;
  if (!grid || !T || !HTMLCanvasElement.prototype.getContext) return;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hint = document.createElement('p'); hint.className = 'sc-hint'; hint.textContent = T.hint;
  grid.parentNode.insertBefore(hint, grid);
  var allBtn = document.createElement('button'); allBtn.type = 'button'; allBtn.className = 'sc-all'; allBtn.textContent = T.all;
  grid.insertAdjacentElement('afterend', allBtn);
  var pads = [];
  function lum(c){ var m = c.match(/\d+(\.\d+)?/g); if (!m) return 1; return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255; }
  grid.querySelectorAll('.concept-card').forEach(function(card){
    var ul = card.querySelector('ul'); if (!ul) return;
    var cv = document.createElement('canvas'); cv.className = 'sc-cover'; cv.setAttribute('aria-hidden', 'true');
    ul.classList.add('sc-list'); ul.appendChild(cv);
    var dark = lum(getComputedStyle(card).backgroundColor) < 0.45;
    var pad = { card: card, ul: ul, cv: cv, ctx: cv.getContext('2d'), color: dark ? '#E9E3D3' : '#15171A', strokes: [], done: false, last: null, n: 0 };
    pads.push(pad);
  });
  function draw(p){
    if (p.done) return;
    var dpr = window.devicePixelRatio || 1, w = p.ul.clientWidth, h = p.ul.clientHeight;
    p.cv.width = Math.round(w * dpr); p.cv.height = Math.round(h * dpr); p.cv.style.width = w + 'px'; p.cv.style.height = h + 'px';
    var c = p.ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h);
    var box = p.ul.getBoundingClientRect(), k = box.width / (w || 1) || 1;  // Karten sind beim Einblenden skaliert
    c.fillStyle = p.color;
    p.ul.querySelectorAll('li').forEach(function(li, i){
      var r = document.createRange(); r.selectNodeContents(li);
      Array.prototype.forEach.call(r.getClientRects(), function(q, j){
        if (q.width < 4) return;
        var x = (q.left - box.left) / k - 4, y = (q.top - box.top) / k - 1, bw = q.width / k + 8, bh = q.height / k + 2;
        var jig = ((i * 7 + j * 3) % 5) - 2;            // etwas unregelmäßig, wie mit Filzstift geschwärzt
        c.beginPath(); if (c.roundRect) c.roundRect(x, y, bw + jig * 2, bh, 5); else c.rect(x, y, bw + jig * 2, bh); c.fill();
      });
    });
    c.globalCompositeOperation = 'destination-out'; c.lineCap = 'round'; c.lineJoin = 'round';
    p.strokes.forEach(function(s){ rub(p, s[0] * w, s[1] * h, s[2] * w, s[3] * h, true); });
  }
  function rub(p, x0, y0, x1, y1, replay){
    var c = p.ctx; c.lineWidth = 36; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    if (!replay){ var w = p.ul.clientWidth, h = p.ul.clientHeight; p.strokes.push([x0 / w, y0 / h, x1 / w, y1 / h]); }
  }
  function cleared(p){
    var d = p.ctx.getImageData(0, 0, p.cv.width, p.cv.height).data, on = 0, all = 0;
    for (var i = 3; i < d.length; i += 4 * 23){ all++; if (d[i] > 40) on++; }
    return on / Math.max(1, all);
  }
  function finish(p, quiet){
    if (p.done) return; p.done = true;
    p.cv.classList.add('is-gone'); setTimeout(function(){ p.cv.remove(); }, calm ? 0 : 450);
    p.ul.classList.remove('sc-list'); p.card.classList.add('sc-done');
    p.quietUntil = Date.now() + 600;
    try { var sel = window.getSelection(); if (sel && p.card.contains(sel.anchorNode)) sel.removeAllRanges(); } catch(e){}                 // letzter Wischer soll kein Fachwort öffnen
    if (!quiet && !calm && window.gr4aiBurst) window.gr4aiBurst(p.card.querySelector('h4') || p.card);
    if (pads.every(function(x){ return x.done; })) allBtn.hidden = true;
  }
  var start = {};
  pads.forEach(function(p){
    p.base = 0;
    function pos(e){ var b = p.cv.getBoundingClientRect(), k = b.width / (p.ul.clientWidth || 1) || 1; return [(e.clientX - b.left) / k, (e.clientY - b.top) / k]; }
    p.cv.addEventListener('pointerdown', function(e){ if (p.done) return; if (e.pointerType === 'mouse') e.preventDefault(); p.last = pos(e); rub(p, p.last[0], p.last[1], p.last[0] + 0.1, p.last[1], false); if (e.pointerType === 'mouse') p.cv.setPointerCapture(e.pointerId); if (!p.base) p.base = cleared(p) || 1; });
    p.cv.addEventListener('pointermove', function(e){
      if (!p.last || p.done) return; var q = pos(e); rub(p, p.last[0], p.last[1], q[0], q[1], false); p.last = q;
      if (++p.n % 10 === 0 && cleared(p) / p.base < 0.45) finish(p);
    });
    function up(){ if (!p.last) return; p.last = null; if (!p.done && cleared(p) / p.base < 0.45) finish(p); }
    p.cv.addEventListener('pointerup', up); p.cv.addEventListener('pointercancel', up); p.cv.addEventListener('pointerleave', up);
  });
  pads.forEach(function(p){ p.card.addEventListener('gr4ai:reveal', function(){ finish(p, true); p.quietUntil = 0; }); });   /* „Im Text finden“ (Teil 29) */
  pads.forEach(function(p){ p.card.addEventListener('click', function(e){ if (p.quietUntil && Date.now() < p.quietUntil){ e.preventDefault(); e.stopPropagation(); } }, true); });
  allBtn.addEventListener('click', function(){ pads.forEach(function(p){ finish(p, true); p.quietUntil = 0; }); });
  function redrawAll(){ pads.forEach(draw); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redrawAll);
  window.addEventListener('load', redrawAll);
  window.addEventListener('resize', function(){ clearTimeout(start.t); start.t = setTimeout(redrawAll, 120); });
  // nach dem Einblenden der Karten (pop-reveal) neu zeichnen, damit die Balken genau auf den Zeilen liegen
  new MutationObserver(function(){ setTimeout(redrawAll, 700); }).observe(grid, { attributes: true, subtree: true, attributeFilter: ['class'] });
  redrawAll();
})();

/* ===== Teil 25: Memory-Spiel (Jan, 31.10.2026) =====
   Gemeinsamer Baustein: Jede Kartenreihe mit data-memory (.flip-grid) wird zum Memory. Jan: „i want the kids to
   read and optimally understand our written text“. Daher: Bildkarte = Bild mit Emoji und Name, Textkarte = nur der
   Text der Klappkarte (ohne Namen). Ein Paar findet nur, wer den Text liest und versteht, welches Bild er
   beschreibt. Falsche Paare bleiben offen, bis das Kind die nächste Karte antippt (Zeit zum Lesen).
   Gefundene Paare bleiben offen, Fachwort-Links sind dann klickbar. Ohne JavaScript bleiben die Klappkarten. Steht vor Teil 18, damit die Häkchen die Paare zählen. */
;(function(){
  var grids = document.querySelectorAll('.flip-grid[data-memory]'); if (!grids.length) return;
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  var NB = ' ';
  var L = {
    it: { hint:'Trova le coppie: tocca due carte per girarle. Leggi ogni carta con il testo e trova l’immagine che le corrisponde.', pairs:'Coppie: {d} su {t}', moves:'Mosse: {m}', again:'Gioca ancora',
          match:'✓ Giusto! {t}', miss:'💡 Guarda di nuovo: non è una coppia. Leggi con calma, poi tocca la carta successiva.', win:'Tutte le coppie trovate in {m} mosse! 🎉', down:'Carta {i}, coperta', pic:'Immagine: {t}', txt:'Carta con il testo: {t}', grid:'Gioco del memory' },
    pl: { hint:'Znajdź pary: kliknij dwie karty, żeby je odwrócić. Przeczytaj każdą kartę z tekstem i znajdź obrazek, który do niej pasuje.', pairs:'Pary: {d} z {t}', moves:'Ruchy: {m}', again:'Zagraj jeszcze raz',
          match:'✓ Dobrze! {t}', miss:'💡 Przyjrzyj się jeszcze raz: to nie jest para. Spokojnie przeczytaj, a potem kliknij następną kartę.', win:'Wszystkie pary znalezione! Liczba ruchów: {m}. 🎉', down:'Karta {i}, zakryta', pic:'Obrazek: {t}', txt:'Karta z tekstem: {t}', grid:'Gra memory' },
    en: { hint:'Find the pairs: tap two cards to turn them over. Read each text card and find the picture it belongs to.', pairs:'Pairs: {d} of {t}', moves:'Moves: {m}', again:'Play again',
          match:'✓ Right! {t}', miss:'💡 Look again: not a pair. Take your time to read, then tap the next card.', win:'All pairs found in {m} moves! 🎉', down:'Card {i}, face down', pic:'Picture: {t}', txt:'Text card: {t}', grid:'Memory game' },
    de: { hint:'Finde die Paare: Tippe zwei Karten an, um sie umzudrehen. Lies jede Textkarte und finde das Bild, zu dem sie gehört.', pairs:'Paare: {d} von {t}', moves:'Züge: {m}', again:'Nochmal spielen',
          match:'✓ Richtig! {t}', miss:'💡 Schau nochmal: kein Paar. Lies in Ruhe, dann tippe die nächste Karte an.', win:'Alle Paare in {m} Zügen gefunden! 🎉', down:'Karte {i}, verdeckt', pic:'Bild: {t}', txt:'Textkarte: {t}', grid:'Memory-Spiel' },
    fr: { hint:'Trouve les paires' + NB + ': touche deux cartes pour les retourner. Lis chaque carte texte et trouve l’image qui va avec.', pairs:'Paires' + NB + ': {d} sur {t}', moves:'Coups' + NB + ': {m}', again:'Rejouer',
          match:'✓ Exact' + NB + '! {t}', miss:'💡 Regarde encore' + NB + ': pas une paire. Prends le temps de lire, puis touche la carte suivante.', win:'Toutes les paires trouvées en {m} coups' + NB + '! 🎉', down:'Carte {i}, face cachée', pic:'Image' + NB + ': {t}', txt:'Carte texte' + NB + ': {t}', grid:'Jeu de memory' },
    es: { hint:'Encuentra las parejas: toca dos cartas para darles la vuelta. Lee cada tarjeta de texto y busca la imagen que le corresponde.', pairs:'Parejas: {d} de {t}', moves:'Jugadas: {m}', again:'Jugar otra vez',
          match:'✓ ¡Correcto! {t}', miss:'💡 Mira otra vez: no es pareja. Lee con calma y luego toca la siguiente carta.', win:'¡Todas las parejas en {m} jugadas! 🎉', down:'Carta {i}, boca abajo', pic:'Imagen: {t}', txt:'Tarjeta de texto: {t}', grid:'Juego de memoria' },
    pt: { hint:'Encontre os pares: toque em duas cartas para virá-las. Leia cada carta de texto e encontre a imagem que combina com ela.', pairs:'Pares: {d} de {t}', moves:'Jogadas: {m}', again:'Jogar de novo',
          match:'✓ Certo! {t}', miss:'💡 Olhe de novo: não é um par. Leia com calma e depois toque na próxima carta.', win:'Todos os pares em {m} jogadas! 🎉', down:'Carta {i}, virada para baixo', pic:'Imagem: {t}', txt:'Carta de texto: {t}', grid:'Jogo da memória' },
    el: { hint:'Βρες τα ζευγάρια: πάτησε δύο κάρτες για να τις γυρίσεις. Διάβασε κάθε κάρτα με κείμενο και βρες την εικόνα που της ταιριάζει.', pairs:'Ζευγάρια: {d} από {t}', moves:'Κινήσεις: {m}', again:'Παίξε ξανά',
          match:'✓ Σωστά! {t}', miss:'💡 Κοίτα ξανά: δεν είναι ζευγάρι. Διάβασε με την ησυχία σου και μετά πάτησε την επόμενη κάρτα.', win:'Βρήκες όλα τα ζευγάρια σε {m} κινήσεις! 🎉', down:'Κάρτα {i}, κλειστή', pic:'Εικόνα: {t}', txt:'Κάρτα με κείμενο: {t}', grid:'Παιχνίδι μνήμης' }
  };
  var T = L[lang] || L.en;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function fill(s, o){ return s.replace(/\{(\w)\}/g, function(m, k){ return o[k] != null ? o[k] : m; }); }

  Array.prototype.forEach.call(grids, function(grid){
    var src = Array.prototype.map.call(grid.querySelectorAll(':scope > .flip-card'), function(card){
      var front = card.querySelector('.flip-front'), back = card.querySelector('.flip-back');
      var img = back.querySelector('img'), text = back.querySelector('.flip-back-text');
      var h = front.querySelector('h4'), emo = front.querySelector('.flip-emoji');
      return { title: h.textContent.trim(), emoji: emo ? emo.textContent : '', style: front.getAttribute('style') || '', hstyle: h.getAttribute('style') || '',
               img: img.getAttribute('src'), alt: img.getAttribute('alt') || '', text: text, bstyle: back.getAttribute('style') || '' };
    });
    if (src.length < 2) return;
    var total = src.length;

    var box = document.createElement('div'); box.className = 'mem';
    var bar = document.createElement('div'); bar.className = 'mem-bar';
    bar.innerHTML = '<span class="mem-pairs"></span><span class="mem-moves"></span><button type="button" class="mem-again"></button>';
    bar.querySelector('.mem-again').textContent = '↻ ' + T.again;
    var board = document.createElement('div'); board.className = 'mem-grid'; board.setAttribute('role', 'group'); board.setAttribute('aria-label', T.grid);
    var say = document.createElement('p'); say.className = 'mem-say'; say.setAttribute('aria-live', 'polite');
    /* unsichtbare Merker je Paar (Teil 18 zählt is-found; die Karten selbst werden jedes Mal neu gemischt) */
    var marks = src.map(function(){ var m = document.createElement('span'); m.className = 'mem-mark'; m.hidden = true; box.appendChild(m); return m; });

    var cards = [], open = [], held = [], found = 0, moves = 0, lock = false;
    function makeCard(c, k, kind){
      var b = document.createElement('div'); b.className = 'mem-card is-' + kind; b.dataset.pair = k;
      b.innerHTML = '<span class="mem-inner"><span class="mem-face mem-down" aria-hidden="true"><span>?</span></span><span class="mem-face mem-up"></span></span>';
      var up = b.querySelector('.mem-up');
      if (kind === 'txt'){
        /* alle Textkarten weiß: die Farbe soll das Paar nicht verraten, nur das Lesen */
        var tx = document.createElement('span'); tx.className = 'mem-text';
        var copy = c.text.cloneNode(true);
        Array.prototype.forEach.call(copy.querySelectorAll('[onclick]'), function(x){ x.removeAttribute('onclick'); });
        Array.prototype.forEach.call(copy.querySelectorAll('[style]'), function(x){ x.removeAttribute('style'); });
        Array.prototype.forEach.call(copy.querySelectorAll('h1, h2, h3, h4, h5, h6'), function(x){ x.remove(); });   /* der Name steht auf der Bildkarte */
        var gist = Array.prototype.map.call(copy.querySelectorAll('li'), function(x){ return x.textContent.trim(); }).join(', ') || copy.textContent.trim();
        while (copy.firstChild) tx.appendChild(copy.firstChild);
        up.appendChild(tx);
        b.dataset.label = fill(T.txt, { t: gist });
      } else {
        up.setAttribute('style', c.style);
        var im = document.createElement('img'); im.src = c.img; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; up.appendChild(im);
        var cap = document.createElement('span'); cap.className = 'mem-cap';
        var e = document.createElement('span'); e.className = 'mem-emo'; e.setAttribute('aria-hidden', 'true'); e.textContent = c.emoji;
        var nm = document.createElement('span'); nm.className = 'mem-name'; nm.textContent = c.title; if (c.hstyle) nm.setAttribute('style', c.hstyle);
        cap.appendChild(e); cap.appendChild(nm); up.appendChild(cap);
        b.dataset.label = fill(T.pic, { t: c.title });
      }
      b.addEventListener('click', function(e){ if (e.target.closest('a')) return; flip(b); });
      /* „Im Text finden“ (Teil 29): Karte kurz aufdecken, ohne das Spiel zu verändern */
      b.addEventListener('gr4ai:reveal', function(){ if (b.classList.contains('is-done') || b.classList.contains('is-up')) return; b.classList.add('is-peek'); setTimeout(function(){ b.classList.remove('is-peek'); }, 6000); });
      b.addEventListener('keydown', function(e){
        if (e.target !== b) return;
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar'){ e.preventDefault(); flip(b); }
      });
      return b;
    }
    src.forEach(function(c, k){ cards.push(makeCard(c, k, 'pic'), makeCard(c, k, 'txt')); });

    /* Verdeckt und aufgedeckt: Knopf. Gefunden: normaler Inhalt (Text lesbar, Links benutzbar). */
    function state(b, i){
      var done = b.classList.contains('is-done'), isUp = b.classList.contains('is-up');
      var up = b.querySelector('.mem-up');
      if (done){
        b.removeAttribute('role'); b.removeAttribute('tabindex'); b.removeAttribute('aria-label'); b.removeAttribute('aria-pressed');
        up.removeAttribute('aria-hidden'); up.removeAttribute('inert');
      } else {
        b.setAttribute('role', 'button'); b.setAttribute('tabindex', '0');
        b.setAttribute('aria-label', isUp ? b.dataset.label : fill(T.down, { i: i + 1 }));
        b.setAttribute('aria-pressed', isUp ? 'true' : 'false');
        up.setAttribute('aria-hidden', 'true'); up.setAttribute('inert', '');
      }
    }
    function paintBar(){
      bar.querySelector('.mem-pairs').textContent = fill(T.pairs, { d: found, t: total });
      bar.querySelector('.mem-moves').textContent = fill(T.moves, { m: moves });
    }
    function deal(){
      for (var i = cards.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var x = cards[i]; cards[i] = cards[j]; cards[j] = x; }
      board.innerHTML = '';
      cards.forEach(function(b, i){ b.classList.remove('is-up', 'is-done', 'is-miss'); board.appendChild(b); state(b, i); });
      open = []; held = []; found = 0; moves = 0; lock = false; say.textContent = '';
      marks.forEach(function(m){ m.classList.remove('is-found'); });
      box.classList.remove('is-won');
      paintBar();
    }
    function flip(b){
      if (lock || b.classList.contains('is-done')) return;
      if (held.length){
        /* das falsche Paar vom letzten Zug jetzt umdrehen; ein Tipp darauf dreht nur um */
        var was = held.indexOf(b) >= 0;
        held.forEach(function(x){ x.classList.remove('is-up', 'is-miss'); state(x, cards.indexOf(x)); });
        held = []; say.textContent = '';
        if (was) return;
      }
      if (b.classList.contains('is-up')) return;
      b.classList.add('is-up'); state(b, cards.indexOf(b)); open.push(b);
      if (open.length < 2) return;
      moves++; lock = true;
      var a = open[0], c = open[1];
      if (a.dataset.pair === c.dataset.pair){
        var k = Number(a.dataset.pair);
        setTimeout(function(){
          var refocus = document.activeElement === a || document.activeElement === c;
          [a, c].forEach(function(x){ x.classList.remove('is-up'); x.classList.add('is-done'); state(x, cards.indexOf(x)); });
          found++; open = []; lock = false;
          marks[k].classList.add('is-found');
          say.textContent = found === total ? fill(T.win, { m: moves }) : fill(T.match, { t: src[k].title });
          if (found === total) box.classList.add('is-won');
          if (refocus){ var next = board.querySelector('.mem-card[role="button"]'); if (next) next.focus({ preventScroll: true }); }
          paintBar();
        }, calm ? 150 : 450);
      } else {
        a.classList.add('is-miss'); c.classList.add('is-miss');
        say.textContent = T.miss;
        open = []; held = [a, c]; lock = false;
      }
      paintBar();
    }
    bar.querySelector('.mem-again').addEventListener('click', deal);

    box.insertBefore(say, box.firstChild); box.insertBefore(board, say); box.insertBefore(bar, board);
    var hint = grid.previousElementSibling;
    if (hint && hint.classList.contains('flip-hint')) hint.textContent = '👆 ' + T.hint;
    grid.parentNode.replaceChild(box, grid);
    deal();
  });
})();

/* ===== Teil 31: Experimente (Jan, 31.10.2026) =====
   Gemeinsamer Baustein für <div class="xp" data-xp> mit Inhalt als JSON (.xp-data). Drei Arten:
   - steps: Bild/Nachricht, Frage, Antworten. Falsch: „💡 Schau nochmal“ + Hinweis, nochmal wählen. Richtig: Erklärung + Weiter.
   - sort:  Karten einzeln in eine von zwei Gruppen sortieren, Rückmeldung je Karte.
   - bits:  8 Lampen an/aus, Zahl und Buchstabe dazu; Aufgaben mit Zielzahl, danach freies Spielen.
   Am Ende: Merksatz und „Nochmal“. Geschafft = Klasse is-done (Teil 18 zählt das). Steht vor Teil 18. */
;(function(){
  var boxes = document.querySelectorAll('.xp[data-xp]'); if (!boxes.length) return;
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase(), NB = ' ';
  var U = { it: { step:'Passo {n} di {t}', next:'Continua', again:'Riprova', look:'💡 Guarda di nuovo', right:'✓ Giusto!', done:'🎉 Esperimento completato!', card:'Carta {n} di {t}', test:'Foto nuova', how:'Leggi la carta. Poi tocca il pulsante giusto.', sorted:'Le carte che hai messo in ordine', empty:'Ancora niente qui' }, pl: { step:'Krok {n} z {t}', next:'Dalej', again:'Jeszcze raz', look:'💡 Przyjrzyj się jeszcze raz', right:'✓ Dobrze!', done:'🎉 Eksperyment zakończony!', card:'Karta {n} z {t}', test:'Nowe zdjęcie', how:'Przeczytaj kartę. Potem kliknij przycisk z grupą, do której pasuje.', sorted:'Twoje posortowane karty', empty:'Na razie nic tu nie ma' }, en: { step:'Step {n} of {t}', next:'Continue', again:'Try again', look:'💡 Look again', right:'✓ Right!', done:'🎉 Experiment done!', card:'Card {n} of {t}', test:'New picture', how:'Read the card. Then tap the button where it belongs.', sorted:'Your sorted cards', empty:'Nothing here yet' },
            de: { step:'Schritt {n} von {t}', next:'Weiter', again:'Nochmal', look:'💡 Schau nochmal', right:'✓ Richtig!', done:'🎉 Experiment geschafft!', card:'Karte {n} von {t}', test:'Neues Bild', how:'Lies die Karte. Tippe dann auf den Knopf, wo sie hingehört.', sorted:'Deine sortierten Karten', empty:'Noch nichts hier' },
            fr: { step:'Étape {n} sur {t}', next:'Continuer', again:'Recommencer', look:'💡 Regarde encore', right:'✓ Exact' + NB + '!', done:'🎉 Expérience réussie' + NB + '!', card:'Carte {n} sur {t}', test:'Nouvelle image', how:'Lis la carte. Puis touche le bouton qui lui correspond.', sorted:'Tes cartes triées', empty:'Rien pour l’instant' },
            es: { step:'Paso {n} de {t}', next:'Seguir', again:'Otra vez', look:'💡 Mira otra vez', right:'✓ ¡Correcto!', done:'🎉 ¡Experimento hecho!', card:'Tarjeta {n} de {t}', test:'Imagen nueva', how:'Lee la tarjeta. Luego toca el botón donde va.', sorted:'Tus tarjetas ordenadas', empty:'Todavía nada' },
            pt: { step:'Passo {n} de {t}', next:'Continuar', again:'De novo', look:'💡 Olhe de novo', right:'✓ Certo!', done:'🎉 Experimento concluído!', card:'Cartão {n} de {t}', test:'Imagem nova', how:'Leia o cartão. Depois toque no botão onde ele se encaixa.', sorted:'Seus cartões separados', empty:'Nada aqui ainda' },
            el: { step:'Βήμα {n} από {t}', next:'Συνέχεια', again:'Ξανά', look:'💡 Κοίτα ξανά', right:'✓ Σωστά!', done:'🎉 Το πείραμα ολοκληρώθηκε!', card:'Κάρτα {n} από {t}', test:'Νέα εικόνα', how:'Διάβασε την κάρτα. Μετά πάτα το κουμπί όπου ταιριάζει.', sorted:'Οι κάρτες που ταξινόμησες', empty:'Τίποτα ακόμα' } }[lang] || null;
  if (!U) return;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function mk(tag, cls, txt){ var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function fill(t, o){ return t.replace(/\{(\w)\}/g, function(m, k){ return o[k] != null ? o[k] : m; }); }
  function btn(cls, txt){ var b = mk('button', cls, txt); b.type = 'button'; return b; }
  function card(c){
    var el = mk('span', 'xp-card is-' + (c[1] === 'out' ? 'out' : 'in'));
    el.appendChild(mk('span', 'xp-bg', c[1] === 'out' ? '🌳' : '🏠')).setAttribute('aria-hidden', 'true');
    el.appendChild(mk('span', 'xp-animal', c[0])).setAttribute('aria-hidden', 'true');
    el.appendChild(mk('span', 'xp-label', c[2]));
    return el;
  }
  function board(b){
    var w = mk('div', 'xp-board');
    if (b.cards){ var g = mk('div', 'xp-cards'); b.cards.forEach(function(c){ g.appendChild(card(c)); }); w.appendChild(g); }
    if (b.chat){
      var m = mk('div', 'xp-chat' + (b.chat.voice ? ' is-voice' : ''));
      m.appendChild(mk('span', 'xp-chat-from', '📱 ' + b.chat.from)); m.appendChild(mk('span', 'xp-chat-text', b.chat.text)); w.appendChild(m);
    }
    return w;
  }
  Array.prototype.forEach.call(boxes, function(box){
    var raw = box.querySelector('.xp-data'); var D; try { D = JSON.parse(raw.textContent); } catch(e){ return; }
    var fb = box.querySelector('.xp-fallback'); if (fb) fb.hidden = true;
    var head = mk('div', 'xp-head');
    head.appendChild(mk('span', 'xp-icon', D.icon)).setAttribute('aria-hidden', 'true');
    head.appendChild(mk('h4', 'xp-title', D.title)); head.appendChild(mk('p', 'xp-intro', D.intro));
    var stage = mk('div', 'xp-stage'); var live = mk('p', 'xp-live'); live.setAttribute('aria-live', 'polite'); live.className = 'pr-sr';
    box.appendChild(head); box.appendChild(stage); box.appendChild(live);
    function finish(){
      var e = mk('div', 'xp-end');
      e.appendChild(mk('p', 'xp-done', U.done)); e.appendChild(mk('p', 'xp-endtext', D.end));
      if (D.small) e.appendChild(mk('p', 'xp-small', D.small));
      var a = btn('xp-btn is-ghost', '↻ ' + U.again); a.addEventListener('click', function(){ start(true); }); e.appendChild(a);
      stage.appendChild(e); box.classList.add('is-done'); live.textContent = U.done + ' ' + D.end;
    }
    function focusNew(el){ var h = el.querySelector('.xp-q'); if (h){ h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch(e){} } if (!calm){ var r = el.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 70) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } }

    /* ---- steps ---- */
    function runSteps(i, user){
      stage.innerHTML = ''; var st = D.steps[i];
      var wrap = mk('div', 'xp-step');
      wrap.appendChild(mk('p', 'xp-count', fill(U.step, { n: i + 1, t: D.steps.length })));
      if (st.note) wrap.appendChild(mk('p', 'xp-note', st.note));
      if (st.board) wrap.appendChild(board(st.board));
      var q = mk('p', 'xp-q', st.q); wrap.appendChild(q);
      if (st.test){ var t = mk('div', 'xp-test'); t.appendChild(mk('span', 'xp-test-l', U.test)); t.appendChild(card(st.test)); wrap.appendChild(t); }
      var opts = mk('div', 'xp-opts'); var out = mk('div', 'xp-fb'); out.hidden = true;
      st.choices.forEach(function(c){
        var b = btn('xp-opt', c.t);
        b.addEventListener('click', function(){
          out.hidden = false; out.innerHTML = '';
          out.className = 'xp-fb ' + (c.ok ? 'is-ok' : 'is-no');
          out.appendChild(mk('strong', null, c.ok ? U.right : U.look)); out.appendChild(mk('span', null, ' ' + c.fb));
          live.textContent = (c.ok ? U.right : U.look) + ' ' + c.fb;
          if (!c.ok){ b.disabled = true; b.classList.add('is-tried'); return; }
          Array.prototype.forEach.call(opts.children, function(x){ x.disabled = true; if (x !== b) x.classList.add('is-off'); });
          b.classList.add('is-right');
          var n = btn('xp-btn', i + 1 < D.steps.length ? U.next + ' →' : U.next + ' →');
          n.addEventListener('click', function(){ if (i + 1 < D.steps.length) runSteps(i + 1, true); else { stage.innerHTML = ''; finish(); var e = stage.querySelector('.xp-end'); e.setAttribute('tabindex', '-1'); try { e.focus({ preventScroll: true }); } catch(x){} } });
          out.appendChild(n);
        });
        opts.appendChild(b);
      });
      wrap.appendChild(opts); wrap.appendChild(out); stage.appendChild(wrap);
      if (user) focusNew(wrap);
    }

    /* ---- sort ---- */
    function runSort(user){
      stage.innerHTML = ''; var order = D.items.map(function(x, k){ return k; });
      for (var k = order.length - 1; k > 0; k--){ var j = Math.floor(Math.random() * (k + 1)); var x = order[k]; order[k] = order[j]; order[j] = x; }
      var bins = mk('div', 'xp-bins'), lists = [];
      D.cats.forEach(function(c){ var b = mk('div', 'xp-bin'); b.appendChild(mk('p', 'xp-bin-h', c)); var ul = mk('ul', 'xp-bin-l'); ul.setAttribute('data-empty', U.empty); b.appendChild(ul); bins.appendChild(b); lists.push(ul); });
      /* Ablage klar getrennt von den Knöpfen: eigene Überschrift, gestrichelt, „Noch nichts hier“ (Jan, 31.10.2026) */
      var binsWrap = mk('div', 'xp-binswrap'); binsWrap.appendChild(mk('p', 'xp-bins-t', U.sorted)); binsWrap.appendChild(bins);
      var cur = mk('div', 'xp-step'); stage.appendChild(cur); stage.appendChild(binsWrap);
      function show(n, user){
        cur.innerHTML = '';
        if (n >= order.length){ cur.remove(); finish(); return; }
        var it = D.items[order[n]];
        cur.appendChild(mk('p', 'xp-count', fill(U.card, { n: n + 1, t: order.length })));
        var q = mk('p', 'xp-q xp-sortcard', it.t); cur.appendChild(q);
        cur.appendChild(mk('p', 'xp-how', '👇 ' + U.how));
        var opts = mk('div', 'xp-opts is-two'); var out = mk('div', 'xp-fb'); out.hidden = true;
        D.cats.forEach(function(c, ci){
          var b = btn('xp-opt', c);
          b.addEventListener('click', function(){
            out.hidden = false; out.innerHTML = '';
            var ok = ci === it.c; out.className = 'xp-fb ' + (ok ? 'is-ok' : 'is-no');
            var msg = ok ? it.fb : (it.c === 0 ? D.no0 : D.no1);
            out.appendChild(mk('strong', null, ok ? U.right : U.look)); out.appendChild(mk('span', null, ' ' + msg.replace(/^(Right!|Look again:)\s*/, '')));
            live.textContent = out.textContent;
            if (!ok){ b.disabled = true; b.classList.add('is-tried'); return; }
            Array.prototype.forEach.call(opts.children, function(x){ x.disabled = true; });
            b.classList.add('is-right'); lists[it.c].appendChild(mk('li', null, it.t));
            var nx = btn('xp-btn', U.next + ' →'); nx.addEventListener('click', function(){ show(n + 1, true); }); out.appendChild(nx);
          });
          opts.appendChild(b);
        });
        cur.appendChild(opts); cur.appendChild(out);
        if (user) focusNew(cur);
      }
      show(0, user);
    }

    /* ---- bits ---- */
    function runBits(user){
      stage.innerHTML = ''; var L = D.labels, on = [0,0,0,0,0,0,0,0], task = 0;
      var wrap = mk('div', 'xp-step');
      var q = mk('p', 'xp-q'); wrap.appendChild(q);
      var row = mk('div', 'xp-bits'); var lamps = [];
      [128,64,32,16,8,4,2,1].forEach(function(v, k){
        var b = btn('xp-bit'); b.setAttribute('aria-pressed', 'false');
        b.innerHTML = '<span class="xp-lamp" aria-hidden="true"></span><span class="xp-bitval" aria-hidden="true">0</span><span class="xp-place" aria-hidden="true">' + v + '</span>';
        b.setAttribute('aria-label', fill(L.bit, { v: v }));
        b.addEventListener('click', function(){ on[k] = on[k] ? 0 : 1; paint(); check(); });
        row.appendChild(b); lamps.push(b);
      });
      wrap.appendChild(row);
      var read = mk('div', 'xp-read'); var rb = mk('span', 'xp-bin-str'), rn = mk('span', 'xp-num'), rl = mk('span', 'xp-letter');
      read.appendChild(rb); read.appendChild(rn); read.appendChild(rl); wrap.appendChild(read);
      var out = mk('div', 'xp-fb'); out.hidden = true; wrap.appendChild(out);
      stage.appendChild(wrap);
      function val(){ return on.reduce(function(a, b, k){ return a + b * [128,64,32,16,8,4,2,1][k]; }, 0); }
      function paint(){
        lamps.forEach(function(b, k){ b.classList.toggle('is-on', !!on[k]); b.setAttribute('aria-pressed', on[k] ? 'true' : 'false'); b.querySelector('.xp-bitval').textContent = on[k]; });
        var v = val(), ch = (v >= 65 && v <= 90) || (v >= 97 && v <= 122) ? String.fromCharCode(v) : '?';
        var parts = [128,64,32,16,8,4,2,1].filter(function(x, k){ return on[k]; });   /* Rechnung zeigen: 64 + 1 = 65 */
        rb.textContent = on.join(''); rn.textContent = L.number + ': ' + (parts.length > 1 ? parts.join(' + ') + ' = ' : '') + v; rl.textContent = L.letter + ': ' + ch; rl.hidden = ch === '?';   /* kein Buchstabe: Zeile weg statt „?“ (Feedback 31.10.) */
        var tk = D.tasks[task], show = tk && tk.show;   /* Hilfe: gestrichelt = diese Lampe antippen (an- oder ausschalten), bis alles passt */
        lamps.forEach(function(b, k){ var want = show ? show.indexOf([128,64,32,16,8,4,2,1][k]) >= 0 : !!on[k]; b.classList.toggle('is-hint', !!show && want !== !!on[k]); });
      }
      function setTask(){ q.textContent = task < D.tasks.length ? D.tasks[task].q : D.free; paint(); }
      function check(){
        if (task >= D.tasks.length) return;
        var tk = D.tasks[task]; if (val() !== tk.target) return;
        out.hidden = false; out.className = 'xp-fb is-ok'; out.innerHTML = '';
        out.appendChild(mk('strong', null, U.right)); out.appendChild(mk('span', null, ' ' + tk.ok));
        live.textContent = U.right + ' ' + tk.ok;
        var nx = btn('xp-btn', U.next + ' →');
        nx.addEventListener('click', function(){
          task++; out.hidden = true; setTask();
          if (task >= D.tasks.length){ var e = mk('div', 'xp-end'); e.appendChild(mk('p', 'xp-done', U.done)); e.appendChild(mk('p', 'xp-endtext', D.end));
            var a = btn('xp-btn is-ghost', '↻ ' + U.again); a.addEventListener('click', function(){ start(true); }); e.appendChild(a); stage.appendChild(e); box.classList.add('is-done'); live.textContent = D.free; }
          try { q.setAttribute('tabindex', '-1'); q.focus({ preventScroll: true }); } catch(x){}
        });
        out.appendChild(nx);
      }
      setTask();
    }
    function start(user){
      if (D.kind === 'steps') runSteps(0, user); else if (D.kind === 'sort') runSort(user); else if (D.kind === 'bits') runBits(user);
    }
    start(false);
  });
})();

/* ===== Teil 18: Häkchen für jeden Abschnitt (30.10.2026) =====
   Jan: „nach jedem Teil ein grünes Häkchen, damit man den Fortschritt durch die
   Kapitel sieht“. Jeder Abschnitt eines Kapitels (Erklärkarte, Kasten, Kartenreihe,
   Quiz, Spiel) bekommt oben rechts ein grünes Häkchen, sobald er geschafft ist:
   - Lesen: der Abschnitt war bis zu seinem Ende auf dem Bildschirm (1 s).
   - Karten, Stecknadeln, Begriffe: alle umgedreht, geöffnet oder einsortiert;
     bis dahin zeigt ein Zähler „2/6“, was noch fehlt.
   - Quiz und Spiele: beantwortet oder fertig gespielt.
   Am Kapitelende steht „Kapitel 4: 3 von 5 geschafft“ mit Punkten (offene Punkte
   springen zum Abschnitt). Im Kapitel-Menü: Zähler oder grünes Häkchen und unten
   „Fortschritt löschen“ für geteilte Geräte. Gespeichert nur in diesem Browser,
   unter „gr4ai-progress“; die Abschnitte heißen in allen Sprachen gleich (ch4-2). */
(function(){
  'use strict';
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  var STR = {
    it: { of:'{d} su {t}', done:'fatto', sum:'Capitolo {n}: {d} su {t} parti completate', all:'Capitolo {n} completato! 🎉', open:'Ancora da fare: parte {i}. Vai lì', ok:'Parte {i}: fatta',
          frac:'{d} su {t} completate', reset:'Cancella i miei progressi', sure:'Vuoi davvero cancellare tutto? Tocca di nuovo', resetNote:'Cancella le spunte, i capitoli visitati e le parole raccolte su questo dispositivo.' },
    pl: { of:'{d} z {t}', done:'gotowe', sum:'Rozdział {n}: gotowe {d} z {t}', all:'Rozdział {n} ukończony! 🎉', open:'Jeszcze do zrobienia: część {i}. Przejdź tam', ok:'Część {i}: gotowe',
          frac:'Gotowe: {d} z {t}', reset:'Wyczyść mój postęp', sure:'Na pewno wyczyścić wszystko? Kliknij jeszcze raz', resetNote:'Usuwa ptaszki, odwiedzone rozdziały i zebrane słowa na tym urządzeniu.' },
    en: { of:'{d} of {t}', done:'done', sum:'Chapter {n}: {d} of {t} done', all:'Chapter {n} done! 🎉', open:'Still to do: part {i}. Go there', ok:'Part {i}: done',
          frac:'{d} of {t} done', reset:'Clear my progress', sure:'Really clear everything? Tap again', resetNote:'Removes ticks, visited chapters and collected words on this device.' },
    de: { of:'{d} von {t}', done:'geschafft', sum:'Kapitel {n}: {d} von {t} geschafft', all:'Kapitel {n} geschafft! 🎉', open:'Noch offen: Teil {i}. Hinspringen', ok:'Teil {i}: geschafft',
          frac:'{d} von {t} geschafft', reset:'Fortschritt löschen', sure:'Wirklich alles löschen? Nochmal tippen', resetNote:'Löscht Häkchen, besuchte Kapitel und gesammelte Wörter auf diesem Gerät.' },
    fr: { of:'{d} sur {t}', done:'terminé', sum:'Chapitre {n} : {d} sur {t} terminés', all:'Chapitre {n} terminé ! 🎉', open:'Encore à faire : partie {i}. Y aller', ok:'Partie {i} : terminée',
          frac:'{d} sur {t} terminés', reset:'Effacer ma progression', sure:'Vraiment tout effacer ? Touche encore', resetNote:'Efface les coches, les chapitres visités et les mots collectés sur cet appareil.' },
    es: { of:'{d} de {t}', done:'hecho', sum:'Capítulo {n}: {d} de {t} hechos', all:'¡Capítulo {n} completado! 🎉', open:'Falta: parte {i}. Ir allí', ok:'Parte {i}: hecha',
          frac:'{d} de {t} hechos', reset:'Borrar mi progreso', sure:'¿Seguro que quieres borrarlo todo? Toca otra vez', resetNote:'Borra las marcas, los capítulos visitados y las palabras recogidas en este dispositivo.' },
    pt: { of:'{d} de {t}', done:'feito', sum:'Capítulo {n}: {d} de {t} feitos', all:'Capítulo {n} concluído! 🎉', open:'Falta: parte {i}. Ir até lá', ok:'Parte {i}: feita',
          frac:'{d} de {t} feitos', reset:'Apagar meu progresso', sure:'Apagar tudo mesmo? Toque de novo', resetNote:'Apaga as marcas, os capítulos visitados e as palavras coletadas neste dispositivo.' },
    el: { of:'{d} από {t}', done:'ολοκληρώθηκε', sum:'Κεφάλαιο {n}: {d} από {t} ολοκληρώθηκαν', all:'Το κεφάλαιο {n} ολοκληρώθηκε! 🎉', open:'Μένει: μέρος {i}. Πήγαινε εκεί', ok:'Μέρος {i}: ολοκληρώθηκε',
          frac:'{d} από {t} ολοκληρώθηκαν', reset:'Διαγραφή της προόδου μου', sure:'Σίγουρα θες να σβήσεις τα πάντα; Πάτησε ξανά', resetNote:'Σβήνει τα τικ, τα κεφάλαια που επισκέφθηκες και τις λέξεις που μάζεψες σε αυτή τη συσκευή.' }
  };
  var T = STR[lang] || STR.en;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KEY = 'gr4ai-progress';
  var store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch(e){ store = {}; }
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(store)); } catch(e){} }
  function fill(s, o){ return s.replace(/\{(\w)\}/g, function(m, k){ return o[k] != null ? o[k] : m; }); }

  /* Welche Blöcke als Abschnitt zählen (Hinweiszeilen, Zwischenüberschriften und
     Knöpfe gehören zum Abschnitt daneben und zählen nicht extra). */
  var PIECE = ['explain-card', 'info-callout', 'concept-grid', 'fact-banner', 'hype-box', 'neural-box', 'compare-grid',
               'quiz-block', 'flashcard-grid', 'sg', 'capability-group', 'help-kids', 'worldmap-wrap', 'flip-grid',
               'eco-scale', 'principle-stack', 'career-stack', 'career-grid', 'future-carousel', 'my-ai', 'mem', 'xp'];
  function isPiece(el){ for (var i = 0; i < PIECE.length; i++) if (el.classList.contains(PIECE[i])) return true; return false; }

  var chapters = [];
  for (var c = 1; c <= 15; c++){
    var sec = document.getElementById('ch' + c); if (!sec) continue;
    var list = [];
    Array.prototype.forEach.call(sec.querySelectorAll(':scope > .wrap:not(.cn-endnext) > *'), function(el){ if (isPiece(el) && !el.hidden && getComputedStyle(el).display !== 'none') list.push(el); });   /* Kap. 5: die alten Listen sind durch das Sortierspiel ersetzt */
    if (!list.length) continue;
    var numEl = sec.querySelector('.chapter-num');
    var ch = { id: 'ch' + c, sec: sec, n: String(c), pieces: [] };
    list.forEach(function(el, i){ ch.pieces.push(makePiece(ch, el, i)); });
    chapters.push(ch);
  }
  if (!chapters.length) return;

  /* ---- Ein Abschnitt ---- */
  function makePiece(ch, el, i){
    var p = { ch: ch, el: el, i: i, id: ch.id + '-' + i, host: el, items: null, total: 1 };
    var cl = el.classList;
    if (cl.contains('career-stack')) p.host = el.querySelector('.career-stack-sticky') || el;
    if (cl.contains('principle-stack')) p.host = el.querySelector('.principle-stack-sticky') || el;

    /* Woran man sieht, dass er geschafft ist */
    if (cl.contains('quiz-block')){
      p.kind = 'flag';
      p.test = function(){ var a = el.querySelector('.quiz-answer'); return !!(a && !a.hidden); };
    } else if (cl.contains('xp')){
      /* Experimente (Teil 31): geschafft, wenn das Ende erreicht ist */
      p.kind = 'flag'; p.test = function(){ return el.classList.contains('is-done'); }; p.id = ch.id + '-xp-' + (el.getAttribute('data-xp') || i);
    } else if (cl.contains('mem')){
      /* Memory (Teil 25): jedes gefundene Paar zählt; eigener Speicherplatz, weil vorher hier Klappkarten lagen */
      p.kind = 'items'; p.items = el.querySelectorAll('.mem-mark');
      p.on = function(x){ return x.classList.contains('is-found'); };
      p.id = ch.id + '-' + i + '-mem';
    } else if (cl.contains('my-ai')){
      /* Kap. 7 „Welche KI nutzt du?“: geschafft, sobald etwas angetippt ist (auch „Noch nichts davon“) */
      p.kind = 'flag';
      p.test = function(){ return !!el.querySelector('.my-ai-chip.is-on'); };
    } else if (cl.contains('concept-grid') && ch.id === 'ch2' && el.querySelectorAll(':scope > .concept-card').length === 3 && el.querySelector(':scope > .concept-card ol')){
      /* Kap. 2 „Gehirn gegen KI“: jede aufgedeckte Zeile zählt. Die Zeilen baut erst Teil 23, daher eine
         lebende Liste und die Zahl aus dem Markup. */
      var cc = el.querySelectorAll(':scope > .concept-card');
      p.kind = 'items'; p.items = el.getElementsByClassName('vs-row');
      p.fixed = Math.max(cc[0].querySelectorAll('ul > li').length, cc[1].querySelectorAll('ul > li').length);
      p.on = function(x){ return x.classList.contains('is-open'); };
      /* eigener Speicherplatz: Wer den Kasten früher nur gelesen hat, soll die Antworten nicht aufgedeckt bekommen */
      p.id = ch.id + '-' + i + '-vs';
    } else if (cl.contains('compare-grid') && el.querySelector('.pg-panel')){
      p.kind = 'flag';
      p.test = function(){ return !!el.querySelector('.pg-won') || !el.querySelector('.pg-panel'); };
    } else if (cl.contains('fact-banner') && el.querySelector('.mf-cell')){
      p.kind = 'items'; p.items = el.querySelectorAll('.mf-cell');
      p.on = function(x){ return x.classList.contains('is-ok'); };
    } else if (cl.contains('sg')){
      p.kind = 'items'; p.items = el.querySelectorAll('.sg-chip');
      p.on = function(x){ return x.classList.contains('is-done'); };
    } else if (cl.contains('flip-grid')){
      p.kind = 'items'; p.items = el.querySelectorAll('.flip-card');
      p.on = function(x){ return x.classList.contains('is-flipped'); };
    } else if (cl.contains('career-stack') || cl.contains('career-grid')){
      p.kind = 'items'; p.items = el.querySelectorAll('.career-card');
      p.on = function(x){ return x.classList.contains('is-flipped'); };
    } else if (cl.contains('worldmap-wrap')){
      p.kind = 'items'; p.items = el.querySelectorAll('.map-pin');
      p.on = function(x){ return x.classList.contains('is-active'); };
      /* am Laptop öffnet schon das Darüberfahren mit der Maus die Karte */
      Array.prototype.forEach.call(p.items, function(x, k){
        var t = 0;
        x.addEventListener('mouseenter', function(){ t = setTimeout(function(){ mark(p, k); }, 500); });
        x.addEventListener('mouseleave', function(){ clearTimeout(t); });
        x.addEventListener('focus', function(){ mark(p, k); });
      });
    } else if (cl.contains('concept-grid') && ch.id === 'ch9' && el.parentNode.querySelector('.sc-hint')){
      p.kind = 'items'; p.items = el.querySelectorAll('.concept-card');
      p.on = function(x){ return x.classList.contains('sc-done'); };
    } else if (cl.contains('future-carousel')){
      p.kind = 'items'; p.items = el.querySelectorAll('.carousel-track > *');
      var vp = el.querySelector('.carousel-viewport');
      p.on = function(x){
        var v = vp.getBoundingClientRect(), r = x.getBoundingClientRect();
        if (v.bottom < 0 || v.top > window.innerHeight) return false;
        return r.left >= v.left - 4 && r.right <= v.right + 4;
      };
      Array.prototype.forEach.call(p.items, function(x, k){ x.addEventListener('focusin', function(){ mark(p, k); }); });
    } else if (cl.contains('eco-scale')){
      /* beide Richtungen selbst ausprobiert (die Vorführ-Bewegung zählt nicht) */
      p.kind = 'items'; p.items = [0, 1];
      var sl = el.querySelector('input[type=range]');
      if (sl) sl.addEventListener('input', function(e){
        if (!e.isTrusted) return;
        var v = Number(sl.value);
        if (v < 35) mark(p, 0); if (v > 65) mark(p, 1);
      });
      el.addEventListener('gr4ai:eco', function(e){ if (e.detail < 35) mark(p, 0); if (e.detail > 65) mark(p, 1); });
      p.on = function(){ return false; };
    } else {
      p.kind = 'read';
    }
    var prev = el.previousElementSibling;
    if (prev && prev.matches('.flip-hint, .career-hint, .sc-hint')) p.hint = prev;
    p.pill = cl.contains('worldmap-wrap') || cl.contains('future-carousel');   /* Muffin und Sortierspiel zählen selbst */
    if (p.items) p.total = p.fixed || p.items.length;
    if (p.kind === 'items' && !p.total) p.kind = 'read', p.total = 1;
    return p;
  }

  function got(p){
    var v = store[p.id];
    if (v === 1) return p.total;
    return Array.isArray(v) ? v.length : 0;
  }
  function isDone(p){ return store[p.id] === 1; }

  function seen(p, k){
    var x = p.items && p.items[k]; if (!x || typeof x === 'number') return;
    x.classList.add('pr-seen');
    if (p.el.classList.contains('flip-grid')) x.classList.add('is-flipped');
    if (p.el.classList.contains('worldmap-wrap')) x.classList.add('is-seen');
  }
  function mark(p, idx){
    if (idx != null) seen(p, idx);
    if (isDone(p)) return;
    if (idx == null){ complete(p); return; }
    var v = Array.isArray(store[p.id]) ? store[p.id] : [];
    if (v.indexOf(idx) >= 0) return;
    v.push(idx); store[p.id] = v;
    if (v.length >= p.total) complete(p);
    else { save(); paint(p, false); paintChapter(p.ch, false); }
  }
  function complete(p){
    store[p.id] = 1; save();
    paint(p, true); paintChapter(p.ch, true);
  }

  /* ---- Abzeichen am Abschnitt ---- */
  function paint(p, fresh){
    var d = got(p), done = isDone(p);
    if (!p.badge){
      if (getComputedStyle(p.host).position === 'static') p.host.style.position = 'relative';
      p.badge = document.createElement('span');
      p.badge.className = 'pr-badge';
      p.host.appendChild(p.badge);
    }
    var b = p.badge;
    if (done){
      b.className = 'pr-badge is-done' + (fresh && !calm ? ' is-pop' : '');
      b.innerHTML = '<span aria-hidden="true">✓</span><span class="pr-sr"></span>';
      b.querySelector('.pr-sr').textContent = T.done;
      b.hidden = false;
    } else if (p.kind === 'items' && d > 0 && p.total > 1 && p.pill){
      b.className = 'pr-badge is-part';
      b.innerHTML = '<span aria-hidden="true">✓ ' + fill(T.of, { d: d, t: p.total }) + '</span><span class="pr-sr"></span>';
      b.querySelector('.pr-sr').textContent = fill(T.frac, { d: d, t: p.total });
      b.hidden = false;
    } else b.hidden = true;
    if (p.hint && p.kind === 'items' && p.total > 1){
      var hc = p.hint.querySelector('.pr-hintcount');
      if (!hc){ hc = document.createElement('span'); hc.className = 'pr-hintcount'; p.hint.appendChild(hc); }
      hc.textContent = d > 0 ? '✓ ' + fill(T.of, { d: d, t: p.total }) : '';
      hc.classList.toggle('is-all', done);
    }
  }

  /* ---- Kapitelende: Zeile mit Punkten ---- */
  function chapterCount(ch){ return ch.pieces.filter(isDone).length; }
  function paintChapter(ch, fresh){
    var d = chapterCount(ch), t = ch.pieces.length, all = d >= t;
    if (!ch.sum){
      var end = ch.sec.querySelector('.cn-endnext');
      ch.sum = document.createElement('div'); ch.sum.className = 'pr-sum';
      ch.sum.innerHTML = '<p class="pr-sum-t"></p><div class="pr-dots"></div>';
      if (end) end.insertBefore(ch.sum, end.firstChild);
      else { var w = document.createElement('div'); w.className = 'wrap pr-end'; w.appendChild(ch.sum); ch.sec.appendChild(w); }
      ch.dots = ch.sum.querySelector('.pr-dots');
      ch.pieces.forEach(function(p){
        var b = document.createElement('button'); b.type = 'button'; b.className = 'pr-dot';
        b.addEventListener('click', function(){
          var r = p.el.getBoundingClientRect();
          window.scrollTo({ top: window.scrollY + r.top - 110, behavior: calm ? 'auto' : 'smooth' });
          if (!p.el.hasAttribute('tabindex')) p.el.setAttribute('tabindex', '-1');
          setTimeout(function(){ try { p.el.focus({ preventScroll: true }); } catch(e){} }, calm ? 0 : 400);
        });
        p.dot = b; ch.dots.appendChild(b);
      });
    }
    var was = ch.sum.classList.contains('is-all');
    ch.sum.classList.toggle('is-all', all);
    ch.sum.querySelector('.pr-sum-t').textContent = fill(all ? T.all : T.sum, { n: ch.n, d: d, t: t });
    ch.pieces.forEach(function(p, i){
      var ok = isDone(p);
      p.dot.classList.toggle('is-done', ok);
      p.dot.textContent = ok ? '✓' : '';
      var part = !ok && p.kind === 'items' && p.total > 1 ? got(p) / p.total : 0;
      p.dot.style.background = part ? 'conic-gradient(var(--quiz-green) ' + Math.round(part * 360) + 'deg, var(--paper) 0)' : '';
      p.dot.setAttribute('aria-label', fill(ok ? T.ok : T.open, { i: i + 1 }) + (part ? ' (' + fill(T.of, { d: got(p), t: p.total }) + ')' : ''));
    });
    if (fresh && all && !was && !calm && window.gr4aiBurst){
      var r = ch.sum.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) window.gr4aiBurst(ch.sum);
    }
    paintMenu();
  }

  /* ---- Kapitel-Menü: Zähler oder Häkchen ---- */
  function paintMenu(){
    chapters.forEach(function(ch){
      var a = document.querySelector('.cn-panel .cn-item[href="#' + ch.id + '"]');
      if (!a) return;
      var d = chapterCount(ch), t = ch.pieces.length;
      var f = a.querySelector('.pr-frac');
      if (!f){ f = document.createElement('span'); f.className = 'pr-frac'; f.setAttribute('aria-hidden', 'true'); a.insertBefore(f, a.querySelector('.cn-tick')); }
      var s = a.querySelector('.pr-sr');
      if (!s){ s = document.createElement('span'); s.className = 'pr-sr'; a.appendChild(s); }
      a.classList.toggle('pr-done', d >= t);
      a.classList.toggle('pr-some', d > 0 && d < t);
      f.textContent = d > 0 && d < t ? d + '/' + t : '';
      s.textContent = d > 0 ? ' (' + fill(T.frac, { d: d, t: t }) + ')' : '';
    });
    var fq = document.querySelector('.cn-panel .cn-item[href="#guide-final-quiz"]');
    if (fq) fq.classList.toggle('pr-done', store.final === 1);
  }
  document.addEventListener('gr4ai:count', function(e){
    if (/^quiz-completed/.test(e.detail || '')){ store.final = 1; save(); paintMenu(); }
  });

  /* ---- Löschen für geteilte Geräte (Lehrerseite: „Geteilte Geräte“) ---- */
  (function(){
    var panel = document.querySelector('.cn-panel'); if (!panel) return;
    var box = document.createElement('div'); box.className = 'pr-reset-box';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'pr-reset'; b.textContent = T.reset; b.setAttribute('aria-live', 'polite');
    var note = document.createElement('p'); note.className = 'pr-reset-note'; note.textContent = T.resetNote;
    box.appendChild(b); box.appendChild(note); panel.appendChild(box);
    var armed = 0;
    b.addEventListener('click', function(){
      if (!armed){
        armed = setTimeout(function(){ armed = 0; b.textContent = T.reset; b.classList.remove('is-armed'); }, 8000);
        b.textContent = T.sure; b.classList.add('is-armed'); return;
      }
      clearTimeout(armed);
      try { ['gr4ai-progress', 'gr4ai-chapters', 'gr4ai-words', 'gr4ai-myai'].forEach(function(k){ localStorage.removeItem(k); }); } catch(e){}
      location.hash = ''; location.reload();
    });
  })();

  /* ---- Beobachten ---- */
  var pending = false;
  function check(){
    pending = false;
    var vh = window.innerHeight;
    chapters.forEach(function(ch){
      ch.pieces.forEach(function(p){
        if (isDone(p)) return;
        if (p.kind === 'flag'){ if (p.test()) mark(p); }
        else if (p.kind === 'items'){
          for (var k = 0; k < p.items.length; k++){ var x = p.items[k]; if (typeof x !== 'number' && p.on(x)) mark(p, k); }
        } else {
          var r = p.el.getBoundingClientRect();
          var ready = r.height > 0 && r.top < vh * 0.85 && r.bottom <= vh - 8 && r.bottom > 0;
          if (ready && !p.timer){
            p.timer = setTimeout(function(){
              p.timer = 0;
              var q = p.el.getBoundingClientRect();
              if (q.top < window.innerHeight * 0.85 && q.bottom <= window.innerHeight - 8 && q.bottom > 0) mark(p);
            }, 1000);
          } else if (!ready && p.timer){ clearTimeout(p.timer); p.timer = 0; }
        }
      });
    });
  }
  function soon(){ if (!pending){ pending = true; requestAnimationFrame(check); } }

  chapters.forEach(function(ch){
    ch.pieces.forEach(function(p){
      if (p.items){ var v = store[p.id]; for (var k = 0; k < p.items.length; k++) if (v === 1 || (Array.isArray(v) && v.indexOf(k) >= 0)) seen(p, k); }
      paint(p, false);
      if (p.kind !== 'read' && window.MutationObserver){
        new MutationObserver(soon).observe(p.el, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
      }
      if (p.el.classList.contains('future-carousel')) p.el.addEventListener('transitionend', soon);
    });
    paintChapter(ch, false);
  });
  window.addEventListener('scroll', soon, { passive: true });
  window.addEventListener('resize', soon);
  document.addEventListener('click', function(){ setTimeout(soon, 50); }, true);
  window.addEventListener('load', soon);
  soon();
  window.gr4aiProgress = { chapters: chapters, store: store };
})();

/* ===== Teil 19: Zurück-Geste und Handy-Feinheiten (Handy-UX-Gremium, 31.10.2026) =====
   Android-Zurück (und Wischen vom Rand) schließt das offene Fenster, statt die Seite darunter
   zu ändern: Kapitel-Menü, große Hype-Kurve, offene Berufs- und Studienkarte, Wort-Karte,
   Professoren-Karte. Wer mit ✕, Escape oder Tippen daneben schließt, hinterlässt keinen
   zusätzlichen Schritt im Verlauf. */
;(function(){
  if (!window.history || !history.pushState) return;
  function q(sel){ return document.querySelector(sel); }
  function current(){
    var el;
    if (window.gr4aiCardSheet && gr4aiCardSheet.isOpen()) return function(){ gr4aiCardSheet.close(); };
    if (window.gr4aiBook && gr4aiBook.isOpen()) return function(){ gr4aiBook.close(); };
    if ((el = q('#cn-panel')) && !el.hidden) return function(){ var x = el.querySelector('.cn-x'); if (x) x.click(); };
    if ((el = q('.hz')) && !el.hidden) return function(){ var x = el.querySelector('.hz-x'); if (x) x.click(); };
    if ((el = q('.career-card.is-flipped'))) return function(){ var x = el.querySelector('.cc-close'); if (x) x.click(); else el.classList.remove('is-flipped'); };
    if ((el = q('#glossaryPop')) && !el.hidden && el.classList.contains('is-open')) return function(){ var x = el.querySelector('.glossary-pop-close'); if (x) x.click(); };
    if ((el = q('.map-pin.is-active'))) return function(){ el.classList.remove('is-active'); el.setAttribute('aria-expanded', 'false'); };
    return null;
  }
  var pushed = false, ignore = false;
  function sync(){
    var o = current();
    if (o && !pushed){ try { history.pushState({ gr4aiOverlay: 1 }, ''); pushed = true; } catch(e){} }
    else if (!o && pushed){
      pushed = false;
      if (history.state && history.state.gr4aiOverlay){ ignore = true; history.back(); }
    }
  }
  window.addEventListener('popstate', function(){
    if (ignore){ ignore = false; return; }
    if (pushed){ pushed = false; var o = current(); if (o) o(); }
  });
  function later(){ setTimeout(sync, 60); }
  document.addEventListener('click', later, true);
  document.addEventListener('keydown', later, true);
  document.addEventListener('pointerup', later, true);
  var st = 0;
  window.addEventListener('scroll', function(){ var n = Date.now(); if (n - st > 300){ st = n; later(); } }, { passive: true });
})();

/* Kap. 12 am Handy: die Karten liegen gleich da (kein Austeilen beim Scrollen), also passender Hinweis */
;(function(){
  var h = document.querySelector('#ch12 .career-hint');
  if (!h || !window.matchMedia('(max-width: 760px)').matches) return;
  var L = { it: '👆 Tocca un lavoro per saperne di più.', pl: '👆 Kliknij zawód, żeby dowiedzieć się więcej.', en: '👆 Tap a job to find out more.', de: '👆 Tippe auf einen Beruf, um mehr zu erfahren.',
            fr: '👆 Touche un métier pour en savoir plus.', es: '👆 Toca una profesión para saber más.',
            pt: '👆 Toque em uma profissão para saber mais.', el: '👆 Πάτησε ένα επάγγελμα για να μάθεις περισσότερα.' };
  var t = L[(document.documentElement.lang || 'en').slice(0, 2)]; if (!t) return;
  if (h.firstChild && h.firstChild.nodeType === 3) h.firstChild.nodeValue = t + ' '; else h.insertBefore(document.createTextNode(t + ' '), h.firstChild);
})();

/* ===== Teil 20: Alltagskarten als Kacheln am Handy (Handy-UX-Gremium, Paket 2, 31.10.2026) =====
   Kap. 7 und 8: bis 600 px Breite zwei Spalten mit Kacheln (Symbol und Titel). Antippen öffnet die
   Rückseite in einem gemeinsamen Blatt von unten (✕, Escape, Tippen daneben, Zurück-Geste).
   Die Kachel bekommt danach ein ✓. Spart pro Kapitel etwa 2.800 px.
   Breiter: Karten drehen sich wie bisher; einmal umgedreht sind sie kein Knopf mehr, damit
   Tastatur und Screenreader die Fachwörter auf der Rückseite erreichen. */
;(function(){
  var cards = Array.prototype.slice.call(document.querySelectorAll('.flip-grid .flip-card'));
  if (!cards.length) return;
  var tile = window.matchMedia('(max-width: 600px)');
  var lang = (document.documentElement.lang || 'en').slice(0, 2);
  var CLOSE = { it: 'Chiudi', pl: 'Zamknij', en: 'Close', de: 'Schließen', fr: 'Fermer', es: 'Cerrar', pt: 'Fechar', el: 'Κλείσιμο' }[lang] || 'Close';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var sheet = document.createElement('div'); sheet.className = 'fc-sheet'; sheet.hidden = true;
  sheet.innerHTML = '<div class="fc-panel" role="dialog" aria-modal="true"><button type="button" class="fc-x">✕</button><div class="fc-body"></div></div>';
  document.body.appendChild(sheet);
  var panel = sheet.querySelector('.fc-panel'), body = sheet.querySelector('.fc-body'), x = sheet.querySelector('.fc-x');
  x.setAttribute('aria-label', CLOSE);
  var last = null, inerted = [];
  function open(card){
    var back = card.querySelector('.flip-back'); if (!back) return;
    body.innerHTML = back.innerHTML;
    panel.style.background = back.style.background || '';
    var h = body.querySelector('h4'); if (h){ h.id = 'fc-h'; panel.setAttribute('aria-labelledby', 'fc-h'); }
    body.querySelectorAll('[inert]').forEach(function(e){ e.removeAttribute('inert'); });
    last = card; sheet.hidden = false; document.documentElement.classList.add('fc-lock');
    inerted = Array.prototype.filter.call(document.body.children, function(el){ return el !== sheet && !el.inert; });
    inerted.forEach(function(el){ el.inert = true; });
    requestAnimationFrame(function(){ sheet.classList.add('is-open'); });
    try { x.focus({ preventScroll: true }); } catch(e){}
  }
  function close(){
    if (sheet.hidden) return;
    sheet.classList.remove('is-open'); document.documentElement.classList.remove('fc-lock');
    inerted.forEach(function(el){ el.inert = false; }); inerted = [];
    setTimeout(function(){ sheet.hidden = true; body.innerHTML = ''; }, calm ? 0 : 200);
    if (last) try { last.focus({ preventScroll: true }); } catch(e){}
  }
  x.addEventListener('click', close);
  sheet.addEventListener('click', function(e){ if (e.target === sheet) close(); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !sheet.hidden){ e.preventDefault(); close(); } });
  /* Wort-Links im Blatt öffnen die Wort-Karte: dafür Blatt schließen */
  body.addEventListener('click', function(e){ var a = e.target.closest('a.glossary-link'); if (!a) return; e.preventDefault(); var id = a.getAttribute('href'); close();
    setTimeout(function(){ var src = last && last.querySelector('.flip-back a.glossary-link[href="' + id + '"]'); if (src) src.click(); }, 60); });

  function fix(card){            /* Rollen passend zur Ansicht */
    var front = card.querySelector('.flip-front'), h = front && front.querySelector('h4');
    if (tile.matches){
      card.setAttribute('role', 'button'); card.tabIndex = 0; card.removeAttribute('aria-expanded');
      if (h) card.setAttribute('aria-label', h.textContent.trim());
      if (front) front.removeAttribute('aria-hidden');
    } else if (card.classList.contains('is-flipped')){
      card.removeAttribute('role'); card.removeAttribute('tabindex'); card.removeAttribute('aria-expanded'); card.removeAttribute('aria-label');
    }
  }
  cards.forEach(function(card){
    card.addEventListener('click', function(e){
      if (!tile.matches) return;
      if (e.target.closest && e.target.closest('a')) return;
      card.classList.add('is-flipped'); open(card);
    });
    new MutationObserver(function(){ fix(card); }).observe(card, { attributes: true, attributeFilter: ['class'] });
    fix(card);
  });
  tile.addEventListener && tile.addEventListener('change', function(){ cards.forEach(fix); if (!tile.matches) close(); });
  window.gr4aiCardSheet = { isOpen: function(){ return !sheet.hidden; }, close: close };
})();

/* ===== Teil 21: Glossar kompakt (Handy-UX-Gremium, Paket 2, 31.10.2026) =====
   Das Glossar war 11.600 px lang (14 Handy-Bildschirme). Jetzt ist jedes Kapitel eine Zeile
   zum Aufklappen: „03 Wie KI wirklich lernt · 6 Wörter · ✓ 2“. Suchen klappt die Treffer auf,
   ein Sprung auf #glossary-… öffnet das passende Kapitel. Die Erklärungen bleiben im Markup
   (die Wort-Karten in den Kapiteln lesen sie von dort). */
;(function(){
  var groups = Array.prototype.slice.call(document.querySelectorAll('#guide-glossary .gw-group'));
  if (!groups.length) return;
  var lang = (document.documentElement.lang || 'en').slice(0, 2);
  var L = {
    it: { words: '{n} parole', word: '1 parola', got: '✓ {n}', all: 'Apri tutto', none: 'Chiudi tutto' },
    pl: { words: 'Słowa: {n}', word: '1 słowo', got: '✓ {n}', all: 'Otwórz wszystkie', none: 'Zamknij wszystkie' },
    en: { words: '{n} words', word: '1 word', got: '✓ {n}', all: 'Open all', none: 'Close all' },
    de: { words: '{n} Wörter', word: '1 Wort', got: '✓ {n}', all: 'Alle öffnen', none: 'Alle schließen' },
    fr: { words: '{n} mots', word: '1 mot', got: '✓ {n}', all: 'Tout ouvrir', none: 'Tout fermer' },
    es: { words: '{n} palabras', word: '1 palabra', got: '✓ {n}', all: 'Abrir todo', none: 'Cerrar todo' },
    pt: { words: '{n} palavras', word: '1 palavra', got: '✓ {n}', all: 'Abrir tudo', none: 'Fechar tudo' },
    el: { words: '{n} λέξεις', word: '1 λέξη', got: '✓ {n}', all: 'Άνοιγμα όλων', none: 'Κλείσιμο όλων' }
  }[lang] || null;
  if (!L) return;
  var search = document.getElementById('gw-search');
  var G = groups.map(function(g, i){
    var head = g.querySelector('.gw-head'), dl = g.querySelector('dl');
    if (!head || !dl) return null;
    dl.id = dl.id || ('gw-dl-' + i);
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'gw-toggle';
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', dl.id);
    while (head.firstChild) btn.appendChild(head.firstChild);
    var meta = document.createElement('span'); meta.className = 'gw-meta'; btn.appendChild(meta);
    var caret = document.createElement('span'); caret.className = 'gw-caret'; caret.setAttribute('aria-hidden', 'true'); caret.textContent = '▾'; btn.appendChild(caret);
    head.appendChild(btn);
    var o = { el: g, btn: btn, dl: dl, meta: meta, open: false, forced: false };
    btn.addEventListener('click', function(){ set(o, !o.open); });
    return o;
  }).filter(Boolean);
  function set(o, open){ o.open = open; paint(o); }
  function paint(o){
    var show = o.open || o.forced;
    o.dl.hidden = !show; o.btn.setAttribute('aria-expanded', show ? 'true' : 'false'); o.el.classList.toggle('gw-closed', !show);
  }
  function meta(){
    G.forEach(function(o){
      var items = o.dl.querySelectorAll('.glossary-entry'), n = items.length, got = o.dl.querySelectorAll('.glossary-entry.gw-have').length;
      o.meta.textContent = (n === 1 ? L.word : L.words.replace('{n}', n)) + (got ? ' · ' + L.got.replace('{n}', got) : '');
    });
  }
  G.forEach(paint); meta();
  document.addEventListener('gr4ai:word', meta);
  /* Alle öffnen / schließen */
  var bar = document.querySelector('#guide-glossary .gw-bar .gw-tools');
  if (bar){
    var tog = document.createElement('button'); tog.type = 'button'; tog.className = 'gw-openall'; tog.textContent = L.all;
    tog.addEventListener('click', function(){
      var anyClosed = G.some(function(o){ return !o.open; });
      G.forEach(function(o){ set(o, anyClosed); }); tog.textContent = anyClosed ? L.none : L.all;
    });
    bar.appendChild(tog);
  }
  /* Suchen: Treffer aufklappen */
  if (search) search.addEventListener('input', function(){
    var q = search.value.trim();
    G.forEach(function(o){ o.forced = !!q; paint(o); });
  });
  /* Sprung auf ein Wort (#glossary-…): Kapitel öffnen */
  function fromHash(){
    var id = (location.hash || '').slice(1); if (!/^glossary-/.test(id)) return;
    var el = document.getElementById(id); if (!el) return;
    var o = G.filter(function(x){ return x.dl.contains(el); })[0]; if (!o || o.open) return;
    set(o, true); setTimeout(function(){ el.scrollIntoView({ block: 'center' }); }, 30);
  }
  window.addEventListener('hashchange', fromHash); fromHash();
})();


/* ===== Teil 22: Offene Berufs- und Studienkarte als Dialog (Handy-UX-Gremium, Paket 2, 31.10.2026) =====
   Die offene Karte deckt den Bildschirm ab, war aber für Screenreader ein großer Knopf mit Link und ✕
   darin. Offen: role=dialog, aria-modal, Name aus der Überschrift, Tab bleibt in der Karte.
   Zu: wieder ein Knopf. */
;(function(){
  Array.prototype.forEach.call(document.querySelectorAll('.career-card'), function(card, i){
    var back = card.querySelector('.career-card-back'); if (!back) return;
    var h = back.querySelector('h4'); if (h && !h.id) h.id = 'cc-h-' + i;
    function sync(){
      if (card.classList.contains('is-flipped')){
        card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.removeAttribute('aria-expanded');
        if (h) card.setAttribute('aria-labelledby', h.id); card.removeAttribute('aria-label');
        var x = card.querySelector('.cc-close'); if (x && !card.contains(document.activeElement === card ? null : document.activeElement)) setTimeout(function(){ try { x.focus({ preventScroll: true }); } catch(e){} }, 30);
      } else if (card.getAttribute('role') === 'dialog'){
        card.setAttribute('role', 'button'); card.removeAttribute('aria-modal'); card.removeAttribute('aria-labelledby');
        var fh = card.querySelector('.career-card-front h4'); if (fh) card.setAttribute('aria-label', fh.textContent.trim());
      }
    }
    new MutationObserver(sync).observe(card, { attributes: true, attributeFilter: ['class'] });
    card.addEventListener('keydown', function(e){
      if (e.key !== 'Tab' || !card.classList.contains('is-flipped')) return;
      var f = Array.prototype.filter.call(card.querySelectorAll('a[href], button'), function(el){ return el.offsetParent && !el.closest('[inert]'); });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === card)){ e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    });
  });
})();

/* ===== Teil 23: Kap. 2 „Gehirn gegen KI“ als Vergleich, „So lernt KI“ als eigener Ablauf (Jan, 31.10.2026) =====
   Vorher drei gleiche Kästen nebeneinander, obwohl die ersten beiden ein Vergleich sind und der dritte
   ein anderes Thema. Jetzt: ein Vergleichskasten mit Zeilen (links Gehirn, rechts KI, „VS“ in der Mitte)
   und darunter die fünf Schritte als Kette. Text und Fachwort-Links werden aus dem Markup übernommen. */
;(function(){
  var grid = document.querySelector('#ch2 .concept-grid'); if (!grid) return;
  var cards = grid.querySelectorAll(':scope > .concept-card');
  if (cards.length !== 3 || !cards[0].querySelector('ul') || !cards[1].querySelector('ul') || !cards[2].querySelector('ol')) return;
  function head(card){ var h = card.querySelector('h4'); var e = h.querySelector('.emoji'); return { emoji: e ? e.textContent : '', text: h.textContent.replace(e ? e.textContent : '', '').trim() }; }
  var A = head(cards[0]), B = head(cards[1]), C = head(cards[2]);
  var la = cards[0].querySelectorAll('ul > li'), lb = cards[1].querySelectorAll('ul > li'), steps = cards[2].querySelectorAll('ol > li');

  var vs = document.createElement('div'); vs.className = 'vs-board';
  var top = document.createElement('div'); top.className = 'vs-top';
  top.innerHTML = '<h4 class="vs-h vs-a"><span class="vs-emo" aria-hidden="true"></span><span></span></h4><span class="vs-badge" aria-hidden="true">VS</span><h4 class="vs-h vs-b"><span class="vs-emo" aria-hidden="true"></span><span></span></h4>';
  top.querySelector('.vs-a .vs-emo').textContent = A.emoji; top.querySelector('.vs-a span:last-child').textContent = A.text;
  top.querySelector('.vs-b .vs-emo').textContent = B.emoji; top.querySelector('.vs-b span:last-child').textContent = B.text;
  vs.appendChild(top);
  var rows = document.createElement('ul'); rows.className = 'vs-rows';
  var n = Math.max(la.length, lb.length);
  for (var i = 0; i < n; i++){
    var li = document.createElement('li'); li.className = 'vs-row';
    var a = document.createElement('span'); a.className = 'vs-cell vs-a';
    var b = document.createElement('span'); b.className = 'vs-cell vs-b';
    if (la[i]) while (la[i].firstChild) a.appendChild(la[i].firstChild);
    if (lb[i]) while (lb[i].firstChild) b.appendChild(lb[i].firstChild);
    var sa = document.createElement('span'); sa.className = 'pr-sr'; sa.textContent = A.text + ': '; a.insertBefore(sa, a.firstChild);
    var sb = document.createElement('span'); sb.className = 'pr-sr'; sb.textContent = B.text + ': '; b.insertBefore(sb, b.firstChild);
    li.appendChild(a); li.appendChild(b); rows.appendChild(li);
  }
  vs.appendChild(rows);

  var flow = document.createElement('div'); flow.className = 'learn-flow';
  var fh = document.createElement('h4'); fh.className = 'learn-h'; fh.innerHTML = '<span aria-hidden="true"></span> ';
  fh.firstChild.textContent = C.emoji; fh.appendChild(document.createTextNode(C.text)); flow.appendChild(fh);
  var ol = document.createElement('ol'); ol.className = 'learn-steps';
  Array.prototype.forEach.call(steps, function(s, k){
    var li = document.createElement('li'); li.className = 'learn-step';
    var num = document.createElement('span'); num.className = 'learn-n'; num.setAttribute('aria-hidden', 'true'); num.textContent = String(k + 1);
    var t = document.createElement('span'); t.className = 'learn-t'; while (s.firstChild) t.appendChild(s.firstChild);
    li.appendChild(num); li.appendChild(t); ol.appendChild(li);
  });
  flow.appendChild(ol);

  Array.prototype.forEach.call(cards, function(c){ c.remove(); });
  grid.classList.add('is-vs');
  grid.insertBefore(flow, grid.firstChild); grid.insertBefore(vs, flow);

  /* Rechte Spalte erst nach einem Tipp (Jan, 31.10.2026), und vorher raten (Jan: „Start with #2“):
     „Kann die KI das auch? Ja / Nein / Anders“. Wer raten will, muss die linke Zeile lesen; die Antwort
     rechts bestätigt oder überrascht. Kein Punktabzug, falsch heißt „Überraschung!“. Die Lösung gilt für
     die Zeilen in der Reihenfolge des Buchs (in allen 6 Sprachen gleich, geprüft 31.10.2026). */
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  var NB = ' ';
  var G = { it: { q:'Anche l’IA fa così? Prova a indovinare per ogni riga, poi guarda la risposta.', yes:'Sì', no:'No', diff:'In un altro modo', ok:'Giusto!', wow:'Sorpresa!', score:'Hai indovinato {d} su {t}.', ask:'Anche l’IA fa così?' }, pl: { q:'Czy AI też to robi? Zgadnij przy każdym wierszu, a potem zobacz odpowiedź.', yes:'Tak', no:'Nie', diff:'Inaczej', ok:'Dobrze!', wow:'Niespodzianka!', score:'Trafione odpowiedzi: {d} z {t}.', ask:'Czy AI też to robi?' }, en: { q:'Does the AI do this too? Guess for each line, then see the answer.', yes:'Yes', no:'No', diff:'Differently', ok:'Right!', wow:'Surprise!', score:'You guessed {d} of {t} right.', ask:'Does the AI do this too?' },
            de: { q:'Kann die KI das auch? Rate in jeder Zeile, dann siehst du die Antwort.', yes:'Ja', no:'Nein', diff:'Anders', ok:'Richtig!', wow:'Überraschung!', score:'Du hast {d} von {t} richtig geraten.', ask:'Kann die KI das auch?' },
            fr: { q:'L’IA le fait aussi' + NB + '? Devine pour chaque ligne, puis découvre la réponse.', yes:'Oui', no:'Non', diff:'Autrement', ok:'Exact' + NB + '!', wow:'Surprise' + NB + '!', score:'Tu as deviné juste {d} fois sur {t}.', ask:'L’IA le fait aussi' + NB + '?' },
            es: { q:'¿La IA también lo hace? Adivina en cada fila y luego mira la respuesta.', yes:'Sí', no:'No', diff:'Distinto', ok:'¡Correcto!', wow:'¡Sorpresa!', score:'Acertaste {d} de {t}.', ask:'¿La IA también lo hace?' },
            pt: { q:'A IA também faz isso? Adivinhe em cada linha e depois veja a resposta.', yes:'Sim', no:'Não', diff:'Diferente', ok:'Certo!', wow:'Surpresa!', score:'Você acertou {d} de {t}.', ask:'A IA também faz isso?' },
            el: { q:'Το κάνει κι η ΤΝ; Μάντεψε σε κάθε γραμμή και μετά δες την απάντηση.', yes:'Ναι', no:'Όχι', diff:'Αλλιώς', ok:'Σωστά!', wow:'Έκπληξη!', score:'Μάντεψες σωστά {d} από {t}.', ask:'Το κάνει κι η ΤΝ;' } }[lang] || null;
  if (!G) return;
  /* Lösung je Zeile (mehrere richtige Antworten erlaubt) */
  var KEY = [['diff', 'no'], ['yes'], ['diff'], ['no', 'diff'], ['yes', 'diff'], ['no']];   /* Zeilen 3 und 4 geändert 31.10.2026 (Aussagenliste C03, C04) */
  var hint = document.createElement('p'); hint.className = 'vs-hint'; hint.innerHTML = '<span aria-hidden="true">🤔</span> ';
  hint.appendChild(document.createTextNode(G.q)); vs.insertBefore(hint, rows);
  var score = document.createElement('p'); score.className = 'vs-score'; score.setAttribute('aria-live', 'polite'); score.hidden = true; vs.appendChild(score);
  var allRows = rows.querySelectorAll('.vs-row');
  var guessed = 0, right = 0, keyOk = allRows.length === KEY.length;
  function open(row, focus, verdict){
    if (row.classList.contains('is-open')) return;
    row.classList.add('is-open');
    var g = row.querySelector('.vs-guess'), cell = row.querySelector('.vs-cell.vs-b');
    if (g) g.remove();
    if (verdict != null){
      var chip = document.createElement('span'); chip.className = 'vs-chip ' + (verdict ? 'is-ok' : 'is-wow');
      chip.textContent = (verdict ? '✓ ' + G.ok : '💡 ' + G.wow);
      cell.insertBefore(chip, cell.firstChild);
      guessed++; if (verdict) right++;
      if (guessed === allRows.length){ score.textContent = '🎉 ' + G.score.replace('{d}', right).replace('{t}', allRows.length); score.hidden = false; }
    }
    if (focus){ cell.setAttribute('tabindex', '-1'); cell.focus({ preventScroll: true }); }
    if (!rows.querySelector('.vs-row:not(.is-open)')) hint.hidden = true;
  }
  Array.prototype.forEach.call(allRows, function(row, k){
    var cell = row.querySelector('.vs-cell.vs-b');
    var inner = document.createElement('span'); inner.className = 'vs-ans';
    while (cell.firstChild) inner.appendChild(cell.firstChild);
    cell.appendChild(inner);
    var left = row.querySelector('.vs-cell.vs-a').textContent.replace(A.text + ': ', '').trim();
    var g = document.createElement('span'); g.className = 'vs-guess'; g.setAttribute('role', 'group');
    g.setAttribute('aria-label', B.text + ', ' + G.ask + ' ' + left);
    ['yes', 'no', 'diff'].forEach(function(v){
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'vs-opt'; btn.textContent = G[v];
      btn.addEventListener('click', function(e){
        e.stopPropagation();
        var ok = keyOk ? KEY[k].indexOf(v) >= 0 : null;
        open(row, e.detail === 0, ok);
      });
      g.appendChild(btn);
    });
    cell.appendChild(g);
    row.classList.add('is-closed');
  });
  /* Schon aufgedeckte Zeilen (gespeichert in Teil 18) wieder öffnen */
  var P = window.gr4aiProgress;
  if (P) P.chapters.forEach(function(ch){ ch.pieces.forEach(function(p){
    if (p.el !== grid) return;
    var v = P.store[p.id];
    Array.prototype.forEach.call(allRows, function(row, k){ if (v === 1 || (Array.isArray(v) && v.indexOf(k) >= 0)) open(row, false); });
  }); });
})();


/* ===== Teil 24: Kap. 7 „Welche KI nutzt du?“ (Jan, 31.10.2026) =====
   Kinder tippen Arten von KI an. Die Auswahl bleibt nur auf diesem Gerät (gr4ai-myai). Teilen geht wie bei
   der Bildergalerie über eine geprüfte Padlet-Pinnwand, auf die Erwachsene posten. Texte als data-Attribute. */
;(function(){
  var box = document.querySelector('.my-ai'); if (!box) return;
  var KEY = 'gr4ai-myai', D = box.dataset;
  var chips = Array.prototype.slice.call(box.querySelectorAll('.my-ai-chip'));
  var res = box.querySelector('.my-ai-result'), cnt = box.querySelector('.my-ai-count'), age = box.querySelector('.my-ai-age'), copy = box.querySelector('.my-ai-copy');
  var on = [];
  try { on = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch(e){ on = []; }
  function name(c){ return c.querySelector('strong').textContent; }
  function paint(save){
    chips.forEach(function(c){ var x = on.indexOf(c.dataset.k) >= 0; c.classList.toggle('is-on', x); c.setAttribute('aria-pressed', x ? 'true' : 'false'); });
    var real = on.filter(function(k){ return k !== 'none'; });
    if (!on.length){ res.hidden = true; }
    else {
      res.hidden = false;
      cnt.textContent = real.length ? (real.length === 1 ? D.one : D.many.replace('{n}', real.length)) : D.zero;
      var risky = real.indexOf('chat') >= 0 || real.indexOf('pictures') >= 0;
      age.hidden = !risky; age.textContent = risky ? '💡 ' + D.age : '';
      copy.hidden = !real.length || !(navigator.clipboard && window.isSecureContext) || box.getAttribute('data-wall') === 'off';   /* ohne Pinnwand nichts zu kopieren */
    }
    if (save){ try { localStorage.setItem(KEY, JSON.stringify(on)); } catch(e){} }
  }
  chips.forEach(function(c){
    c.addEventListener('click', function(){
      var k = c.dataset.k, i = on.indexOf(k);
      if (i >= 0) on.splice(i, 1);
      else if (k === 'none') on = ['none'];
      else { on = on.filter(function(x){ return x !== 'none'; }); on.push(k); }
      paint(true);
    });
  });
  var label = copy.textContent;
  copy.addEventListener('click', function(){
    var list = chips.filter(function(c){ return c.classList.contains('is-on') && c.dataset.k !== 'none'; }).map(name).join(', ');
    navigator.clipboard.writeText(list).then(function(){
      copy.textContent = '✓ ' + D.copied;
      setTimeout(function(){ copy.textContent = label; }, 4000);
    }, function(){});
  });
  paint(false);
})();


/* ===== Teil 26: Eine Lernlogik für den ganzen Guide (Jan, 31.10.2026) =====
   Jedes Kapitel: 📖 Entdecken → 🎮 Spiel → ❓ Frage (erklärt im Start-Kasten vor Kapitel 1).
   Jeder Teil, bei dem Kinder etwas tun, bekommt eine kleine Marke mit derselben Farbe und demselben Wort
   im ganzen Guide. Reine Lesetexte (Erklärkarten, Kästen) bleiben ohne Marke. Steht die Anleitung schon in
   einer Hinweiszeile darüber, sitzt die Marke vorn in dieser Zeile, sonst in einer eigenen Zeile. */
;(function(){
  var P = window.gr4aiProgress; if (!P) return;
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  var N = { it: { explore:'Esplora', game:'Gioco', question:'Domanda' }, pl: { explore:'Odkrywaj', game:'Gra', question:'Pytanie' }, en: { explore:'Explore', game:'Game', question:'Question' },
            de: { explore:'Entdecken', game:'Spiel', question:'Frage' },
            fr: { explore:'Découvrir', game:'Jeu', question:'Question' },
            es: { explore:'Descubre', game:'Juego', question:'Pregunta' },
            pt: { explore:'Descubra', game:'Jogo', question:'Pergunta' },
            el: { explore:'Ανακάλυψε', game:'Παιχνίδι', question:'Ερώτηση' } }[lang] || null;
  if (!N) return;
  var ICON = { explore:'📖', game:'🎮', question:'❓' };
  function kind(el){
    var c = el.classList;
    if (c.contains('quiz-block')) return 'question';
    if (c.contains('mem') || c.contains('xp') || c.contains('sg') || c.contains('is-vs') || (c.contains('compare-grid') && el.querySelector('.pg-panel, .pg-won')) || (c.contains('fact-banner') && el.querySelector('.mf-cell'))) return 'game';
    if (c.contains('flip-grid') || c.contains('career-stack') || c.contains('career-grid') || c.contains('worldmap-wrap') || c.contains('eco-scale') ||
        c.contains('hype-box') || c.contains('future-carousel') || c.contains('principle-stack') || c.contains('my-ai') ||
        (c.contains('concept-grid') && el.parentNode.querySelector('.sc-hint'))) return 'explore';
    return null;
  }
  function chip(k){
    var t = document.createElement('span'); t.className = 'step-chip is-' + k;
    t.innerHTML = '<span aria-hidden="true"></span> '; t.firstChild.textContent = ICON[k];
    t.appendChild(document.createTextNode(N[k]));
    return t;
  }
  P.chapters.forEach(function(ch){
    ch.pieces.forEach(function(p){
      var k = kind(p.el); if (!k) return;
      p.el.setAttribute('data-step', k);
      var prev = p.el.previousElementSibling;
      /* Allgemeine Regel (Jan, 31.10.2026): Die Marke gehört zu dem Teil, den sie benennt. Beginnt ein Teil mit
         einer eigenen Trennlinie oben (nur oben, kein Rahmen ringsum), steht die Marke unter dieser Linie. */
      var cs = getComputedStyle(p.el);
      var topRule = cs.borderTopStyle !== 'none' && parseFloat(cs.borderTopWidth) > 0 && cs.borderLeftStyle === 'none';
      if (topRule){
        var ql = document.createElement('p'); ql.className = 'step-line is-solo is-in';
        ql.appendChild(chip(k)); p.el.insertBefore(ql, p.el.firstChild);
      } else if (prev && prev.matches('.flip-hint, .career-hint, .sc-hint')){
        prev.classList.add('step-line'); prev.insertBefore(chip(k), prev.firstChild);
      } else {
        var line = document.createElement('p'); line.className = 'step-line is-solo';
        line.appendChild(chip(k)); p.el.parentNode.insertBefore(line, p.el);
      }
    });
  });
})();


/* ===== Teil 27: Bild mit Stellen zum Antippen (Jan, 31.10.2026) =====
   „instead of the circular images at the bottom can we not just hover over the group pic to jump to the
   individual card of each kid?“ Gemeinsamer Baustein: <figure data-spots='[{"k":"anish","x":372,"y":305,"r":92},…]'>
   mit Stellen in Bildpunkten des Originalbilds. Jede Stelle wird ein Knopf über dem Gesicht; am Laptop zeigt
   Darüberfahren den Namen, Tippen/Klicken öffnet die Karte des Kindes (über den vorhandenen .gd-face-Knopf)
   und scrollt zu ihr. Die Stellen folgen dem Bildausschnitt (object-fit: cover), auch am Handy (4:3). */
;(function(){
  var figs = document.querySelectorAll('figure[data-spots]'); if (!figs.length) return;
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  var HINT = { it: 'Tocca qualcuno della banda nella foto per fare conoscenza.', pl: 'Kliknij postać na obrazku, żeby ją poznać.', en:'Tap a friend in the picture to meet them.', de:'Tippe im Bild auf ein Kind, um es kennenzulernen.', fr:'Touche un enfant sur l’image pour faire sa connaissance.',
               es:'Toca a un amigo en la foto para conocerlo.', pt:'Toque em um amigo na foto para conhecê-lo.', el:'Πάτησε ένα παιδί στην εικόνα για να το γνωρίσεις.' }[lang] || '';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  Array.prototype.forEach.call(figs, function(fig){
    var spots; try { spots = JSON.parse(fig.getAttribute('data-spots')); } catch(e){ return; }
    var img = fig.querySelector('img'); if (!img) return;
    var faces = Array.prototype.slice.call(document.querySelectorAll('#meet-the-gang .gd-face'));
    if (!faces.length) return;
    var layer = document.createElement('div'); layer.className = 'spots';
    var W = Number(img.getAttribute('width')) || img.naturalWidth, H = Number(img.getAttribute('height')) || img.naturalHeight;
    var btns = [];
    spots.forEach(function(sp){
      var face = faces.filter(function(f){ var i = f.querySelector('img'); return i && /gang-([a-z]+)\./.test(i.getAttribute('src')) && RegExp.$1 === sp.k; })[0];
      var inHero = !!fig.closest('.cv-cover, .hero2');
      if (!face && !(inHero && sp.k === 'gr4ai')) return;   /* die Wolke hat keine Kinderkarte, aber eine Figurenkarte (Teil 30) */
      var name = face ? (face.getAttribute('aria-label') || sp.k) : 'GR4AI';
      var b = document.createElement('button'); b.type = 'button'; b.className = 'spot';
      b.setAttribute('aria-label', name);
      b.innerHTML = '<span class="spot-ring" aria-hidden="true"></span><span class="spot-name" aria-hidden="true"></span>';
      b.querySelector('.spot-name').textContent = name;
      b.addEventListener('click', function(){
        /* Gibt es das Buch auf dem Umschlag (Teil 28), schlägt die Stelle dort die Seite des Kindes auf */
        if (window.gr4aiBook && fig.closest('.cv-cover, .hero2')){ window.gr4aiBook.open(sp.k); return; }
        face.click();
        var dk = document.querySelector('#meet-the-gang .gd-stage') || document.querySelector('#meet-the-gang .gd-deck');
        if (dk) dk.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        var deck = document.querySelector('#meet-the-gang .gd-deck'); if (deck) setTimeout(function(){ try { deck.focus({ preventScroll: true }); } catch(e){} }, reduce ? 0 : 600);
      });
      layer.appendChild(b); btns.push({ b: b, s: sp });
    });
    fig.appendChild(layer); fig.classList.add('has-spots');
    if (HINT && !fig.hasAttribute('data-nohint')){ var cap = document.createElement('figcaption'); cap.className = 'spots-hint'; cap.textContent = '👆 ' + HINT; fig.appendChild(cap); }
    /* Stellen auf den sichtbaren Ausschnitt legen (object-fit: cover, object-position aus CSS) */
    function place(){
      var w = img.clientWidth, h = img.clientHeight; if (!w || !h) return;
      var sc = Math.max(w / W, h / H), dw = W * sc, dh = H * sc;
      var pos = (getComputedStyle(img).objectPosition || '50% 50%').split(' ');
      var px = parseFloat(pos[0]) / 100, py = parseFloat(pos[1] || pos[0]) / 100;
      if (isNaN(px)) px = .5; if (isNaN(py)) py = .5;
      var ox = (w - dw) * px, oy = (h - dh) * py;
      layer.style.width = w + 'px'; layer.style.height = h + 'px';
      layer.style.left = img.offsetLeft + 'px'; layer.style.top = img.offsetTop + 'px';
      btns.forEach(function(o){
        var cx = ox + o.s.x * sc, cy = oy + o.s.y * sc, r = o.s.r * sc;
        var out = cx < r * .4 || cx > w - r * .4;
        o.b.hidden = out;
        o.b.style.left = (cx - r) + 'px'; o.b.style.top = (cy - r) + 'px';
        o.b.style.width = o.b.style.height = (2 * r) + 'px';
      });
    }
    if (img.complete) place(); else img.addEventListener('load', place);
    /* Ohne Maus (Handy, Tablet): beim ersten Sichtbarwerden leuchten die Ringe einmal nacheinander auf */
    var noHover = window.matchMedia && window.matchMedia('(hover: none)').matches;
    if (noHover && !reduce && window.IntersectionObserver){
      var io = new IntersectionObserver(function(es){
        if (!es[0].isIntersecting) return; io.disconnect();
        btns.forEach(function(o, k){
          setTimeout(function(){ o.b.classList.add('is-hint'); setTimeout(function(){ o.b.classList.remove('is-hint'); }, 650); }, 400 + k * 140);
        });
      }, { threshold: .6 });
      io.observe(img);
    }
    window.addEventListener('resize', place);
    if (window.ResizeObserver) new ResizeObserver(place).observe(img);
  });
  document.documentElement.classList.add('has-gang-spots');
})();


/* ===== Teil 28: Die Bande im Buch (Vorschau, Jan, 31.10.2026) =====
   „instead of the cards to introduce each kid, could we do it in the pages of the ‚book‘ above?“
   Der Umschlag ist das geschlossene Buch. Ein Kind im Bild antippen (oder „Lerne die Bande kennen“) schlägt das
   Buch auf: Laptop = Doppelseite (links Bild, rechts Name, Alter, Satz, Kapitel), Handy = eine Seite.
   Blättern mit Pfeilen, Wischen oder Pfeiltasten; „Buch schließen“ oder Escape klappt es zu. Die letzte Seite führt
   zu „So funktioniert der Guide“. Die Inhalte kommen aus den Karten der Bande (gleiche Texte, gleiche Kapitel-Links);
   der Abschnitt „Lerne die Bande kennen“ wird dann ausgeblendet. Ohne JavaScript bleibt alles wie vorher. */
;(function(){
  var cover = document.querySelector('.cv-cover'), face = cover && cover.querySelector('.cv-face');
  var gang = document.getElementById('meet-the-gang');
  var cards = Array.prototype.slice.call(document.querySelectorAll('#meet-the-gang .gd-deck > .gang-card'));
  if (!cover || !face || !gang || !cards.length) return;
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  var T = { it: { close:'Chiudi il libro', page:'Pagina {n} di {t}', prev:'Pagina precedente', next:'Pagina successiva', swipe:'Scorri per girare pagina' }, pl: { close:'Zamknij książkę', page:'Strona {n} z {t}', prev:'Poprzednia strona', next:'Następna strona', swipe:'Przesuń, żeby przewrócić stronę' }, en: { close:'Close the book', page:'Page {n} of {t}', prev:'Previous page', next:'Next page', swipe:'Swipe to turn the page' },
            de: { close:'Buch schließen', page:'Seite {n} von {t}', prev:'Vorherige Seite', next:'Nächste Seite', swipe:'Wische, um umzublättern' },
            fr: { close:'Fermer le livre', page:'Page {n} sur {t}', prev:'Page précédente', next:'Page suivante', swipe:'Fais glisser pour tourner la page' },
            es: { close:'Cerrar el libro', page:'Página {n} de {t}', prev:'Página anterior', next:'Página siguiente', swipe:'Desliza para pasar la página' },
            pt: { close:'Fechar o livro', page:'Página {n} de {t}', prev:'Página anterior', next:'Próxima página', swipe:'Deslize para virar a página' },
            el: { close:'Κλείσε το βιβλίο', page:'Σελίδα {n} από {t}', prev:'Προηγούμενη σελίδα', next:'Επόμενη σελίδα', swipe:'Σύρε για να γυρίσεις σελίδα' } }[lang] || null;
  if (!T) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var kicker = gang.querySelector('.kicker'), title = gang.querySelector('h2');
  var meetText = kicker ? kicker.textContent.trim() : 'Meet the gang';
  var cta = cover.querySelector('.cv-actions .btn-cta');

  /* „So funktioniert der Guide“ ist jetzt das Ziel von „Los geht’s!“ */
  var how = document.querySelector('.before-start'); if (how && !how.id) how.id = 'how-it-works';
  document.querySelectorAll('a[href="#meet-the-gang"]').forEach(function(a){ a.setAttribute('href', a === cta ? '#how-it-works' : '#top'); });

  var people = cards.map(function(c){
    var img = c.querySelector('img'), src = img ? img.getAttribute('src') : '';
    var tag = c.querySelector('.gang-tag');
    return { key: (src.match(/gang-([a-z]+)\./) || [])[1] || '', src: src, alt: img ? img.getAttribute('alt') : '',
             name: tag ? tag.textContent.trim() : '', color: tag ? tag.style.background || getComputedStyle(tag).backgroundColor : '',
             about: (c.querySelector('p:not(.gang-say)') || {}).innerHTML || '', say: (c.querySelector('.gang-say') || {}).innerHTML || '',
             chips: c.querySelector('.gd-chips') };
  });
  var n = people.length, cur = 0, opener = null;

  /* Aufbau der Seiten */
  var book = document.createElement('div'); book.className = 'cv-pages'; book.hidden = true;
  book.setAttribute('role', 'region'); book.setAttribute('aria-label', meetText);
  book.innerHTML =
    '<div class="bk-spread">' +
      '<div class="bk-page bk-left"><img class="bk-img" alt=""></div>' +
      '<div class="bk-page bk-right">' +
        '<p class="bk-kicker"></p><h2 class="bk-name" tabindex="-1"></h2><p class="bk-about"></p><p class="bk-say"></p><div class="bk-chips"></div>' +
        '<p class="bk-swipe" hidden></p><div class="bk-nav"><button type="button" class="bk-arrow bk-prev"></button><span class="bk-count" aria-live="polite"></span>' +
        '<button type="button" class="bk-arrow bk-next"></button><a class="btn-cta btn-cta-teal bk-go" href="#how-it-works"></a></div>' +
      '</div>' +
    '</div>' +
    '<button type="button" class="bk-close"></button>' +
    '<div class="bk-tabs" role="group"></div>';
  var CHEV = function(d){ return '<svg viewBox="0 0 22 22" aria-hidden="true"><path d="' + (d < 0 ? 'M14 4 7 11l7 7' : 'M8 4l7 7-7 7') + '" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'; };
  var q = function(sel){ return book.querySelector(sel); };
  q('.bk-prev').innerHTML = CHEV(-1); q('.bk-prev').setAttribute('aria-label', T.prev);
  q('.bk-next').innerHTML = CHEV(1); q('.bk-next').setAttribute('aria-label', T.next);
  q('.bk-close').textContent = '✕ ' + T.close;
  q('.bk-kicker').textContent = meetText;
  q('.bk-go').innerHTML = cta ? cta.innerHTML : '→';
  cover.appendChild(book);
  /* Lesezeichen: ein kleines Gesicht je Kind, springt direkt zur Seite (Inhaltsverzeichnis des Buchs) */
  var tabs = q('.bk-tabs'); tabs.setAttribute('aria-label', meetText);
  people.forEach(function(p, i){
    var t = document.createElement('button'); t.type = 'button'; t.className = 'bk-tab'; t.setAttribute('aria-label', p.name);
    t.style.setProperty('--bk-c', p.color);
    t.innerHTML = '<img alt="" loading="lazy" decoding="async">'; t.firstChild.src = p.src;
    t.addEventListener('click', function(){ if (i !== cur) show(i, i > cur ? 1 : -1); });
    tabs.appendChild(t); p.tab = t;
  });
  /* einmaliger Hinweis aufs Wischen (nur Touch, nur beim ersten Öffnen) */
  var touch = window.matchMedia && window.matchMedia('(hover: none)').matches, swipeSeen = false;
  try { swipeSeen = localStorage.getItem('gr4ai-book-swipe') === '1'; } catch(e){}
  var swipeEl = q('.bk-swipe'); swipeEl.textContent = '👆 ' + T.swipe;
  function swipeDone(){ if (!swipeEl.hidden){ swipeEl.hidden = true; } if (!swipeSeen){ swipeSeen = true; try { localStorage.setItem('gr4ai-book-swipe', '1'); } catch(e){} } }

  /* Knopf „Lerne die Bande kennen“ auf dem Umschlag */
  var actions = cover.querySelector('.cv-actions');
  if (actions){
    var meet = document.createElement('button'); meet.type = 'button'; meet.className = 'cv-meet';
    meet.innerHTML = '<span aria-hidden="true">📖</span> '; meet.appendChild(document.createTextNode(meetText));
    meet.addEventListener('click', function(){ open(0, meet); });
    actions.insertBefore(meet, actions.querySelector('.cv-about'));
  }

  function show(i, dir){
    cur = (i + n) % n; var p = people[cur], spread = q('.bk-spread');
    var img = q('.bk-img'); img.src = p.src; img.alt = p.alt;
    q('.bk-name').textContent = p.name; q('.bk-name').style.setProperty('--bk-c', p.color);
    q('.bk-about').innerHTML = p.about; q('.bk-say').innerHTML = p.say;
    var ch = q('.bk-chips'); ch.innerHTML = ''; if (p.chips) ch.appendChild(p.chips.cloneNode(true));
    q('.bk-count').textContent = T.page.replace('{n}', cur + 1).replace('{t}', n);
    var last = cur === n - 1;
    q('.bk-next').hidden = last; q('.bk-go').hidden = !last;
    q('.bk-prev').disabled = cur === 0;
    people.forEach(function(x, k){ if (x.tab){ if (k === cur) x.tab.setAttribute('aria-current', 'true'); else x.tab.removeAttribute('aria-current'); } });
    if (dir && !swipeEl.hidden && swipeEl.dataset.shown) swipeDone();
    if (!reduce && dir){ spread.classList.remove('is-turn-l', 'is-turn-r'); void spread.offsetWidth; spread.classList.add(dir > 0 ? 'is-turn-r' : 'is-turn-l'); }
  }
  function open(i, from){
    opener = from || document.activeElement;
    cover.classList.add('is-open'); book.hidden = false; face.setAttribute('aria-hidden', 'true'); face.inert = true;
    show(i, reduce ? 0 : 1);
    if (touch && !swipeSeen){ swipeEl.hidden = false; swipeEl.dataset.shown = '1'; setTimeout(swipeDone, 5000); }
    var r = cover.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * .3) cover.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    setTimeout(function(){ try { q('.bk-name').focus({ preventScroll: true }); } catch(e){} }, 50);
  }
  function close(){
    cover.classList.remove('is-open'); book.hidden = true; face.removeAttribute('aria-hidden'); face.inert = false;
    if (opener && opener.focus) try { opener.focus({ preventScroll: true }); } catch(e){}
  }
  q('.bk-prev').addEventListener('click', function(){ if (cur > 0) show(cur - 1, -1); });
  q('.bk-next').addEventListener('click', function(){ show(cur + 1, 1); });
  q('.bk-close').addEventListener('click', close);
  q('.bk-go').addEventListener('click', function(e){
    e.preventDefault(); close();
    var t = document.getElementById('how-it-works'); if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });
  document.addEventListener('keydown', function(e){
    if (book.hidden || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.key === 'Escape'){ e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight' && cur < n - 1){ e.preventDefault(); show(cur + 1, 1); }
    else if (e.key === 'ArrowLeft' && cur > 0){ e.preventDefault(); show(cur - 1, -1); }
  });
  var sw = null;
  book.addEventListener('touchstart', function(e){ var t = e.touches[0]; sw = { x: t.clientX, y: t.clientY }; }, { passive: true });
  book.addEventListener('touchend', function(e){
    if (!sw) return; var t = e.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y; sw = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3){ if (dx < 0 && cur < n - 1) show(cur + 1, 1); else if (dx > 0 && cur > 0) show(cur - 1, -1); }
  }, { passive: true });

  window.gr4aiBook = { isOpen: function(){ return !book.hidden; }, open: function(key){ var i = people.map(function(p){ return p.key; }).indexOf(key); open(i < 0 ? 0 : i); }, close: close };
  document.documentElement.classList.add('has-book');
})();


/* ===== Teil 29: „Im Text finden“ (Jan, 31.10.2026, Lernlogik) =====
   Gemeinsamer Baustein für jede Frage mit data-find="<Satz aus dem Kapitel>": Nach einer falschen Antwort erscheint
   „💡 Schau nochmal“ und ein Knopf „🔎 Im Text finden“. Er sucht den Satz im selben Kapitel (sichtbare Stelle, die
   den Satz enthält, die kleinste gewinnt), deckt Karten auf, falls nötig (Klappkarte, Berufskarte, Rubbelkarte,
   Memory: über das Ereignis gr4ai:reveal), scrollt hin und markiert die Stelle. Ein Knopf unten führt zurück
   zur Frage. Ohne den Satz im Kapitel bleibt nur „Schau nochmal“. */
;(function(){
  var blocks = document.querySelectorAll('.quiz-block[data-find]'); if (!blocks.length) return;
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  var NB = ' ';
  var T = { it: { again:'💡 Guarda di nuovo: la risposta è in questo capitolo.', find:'🔎 Trovala nel testo', back:'↩ Torna alla domanda' }, pl: { again:'💡 Przyjrzyj się jeszcze raz: odpowiedź jest w tym rozdziale.', find:'🔎 Znajdź w tekście', back:'↩ Wróć do pytania' }, en: { again:'💡 Look again: the answer is in this chapter.', find:'🔎 Find it in the text', back:'↩ Back to the question' },
            de: { again:'💡 Schau nochmal: Die Antwort steht in diesem Kapitel.', find:'🔎 Im Text finden', back:'↩ Zurück zur Frage' },
            fr: { again:'💡 Regarde encore' + NB + ': la réponse est dans ce chapitre.', find:'🔎 Trouver dans le texte', back:'↩ Retour à la question' },
            es: { again:'💡 Mira otra vez: la respuesta está en este capítulo.', find:'🔎 Buscar en el texto', back:'↩ Volver a la pregunta' },
            pt: { again:'💡 Olhe de novo: a resposta está neste capítulo.', find:'🔎 Achar no texto', back:'↩ Voltar à pergunta' },
            el: { again:'💡 Κοίτα ξανά: η απάντηση είναι σε αυτό το κεφάλαιο.', find:'🔎 Βρες το στο κείμενο', back:'↩ Πίσω στην ερώτηση' } }[lang] || null;
  if (!T) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function norm(t){ return (t || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function shown(el){ return !el.closest('[hidden]') && el.getClientRects().length > 0; }
  function locate(block){
    var sec = block.closest('section'); var needle = norm(block.getAttribute('data-find')); if (!sec || !needle) return null;
    var best = null;
    Array.prototype.forEach.call(sec.querySelectorAll('li, p, span, h4, strong, div, .sg-chip, button'), function(el){
      if (block.contains(el) || el.closest('.xp') || !shown(el)) return;   /* nicht in den Rückmeldungen der Experimente suchen */
      if (norm(el.textContent).indexOf(needle) < 0) return;
      if (!best || best.contains(el)) best = el;     /* die kleinste Stelle, die den ganzen Satz enthält */
    });
    return best;
  }
  var backBtn = document.createElement('button'); backBtn.type = 'button'; backBtn.className = 'qz-back'; backBtn.hidden = true; backBtn.textContent = T.back;
  document.body.appendChild(backBtn);
  var backTo = null, backTimer = 0;
  backBtn.addEventListener('click', function(){
    backBtn.hidden = true;
    if (backTo){ backTo.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); var o = backTo.querySelector('.quiz-option:not(:disabled)'); if (o) setTimeout(function(){ o.focus({ preventScroll: true }); }, reduce ? 0 : 500); }
  });
  Array.prototype.forEach.call(blocks, function(block){
    var opts = block.querySelector('.quiz-options'); if (!opts) return;
    var box = document.createElement('div'); box.className = 'qz-again'; box.hidden = true; box.setAttribute('role', 'status');
    var msg = document.createElement('p'); msg.textContent = T.again; box.appendChild(msg);
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'qz-find'; btn.textContent = T.find; box.appendChild(btn);
    opts.parentNode.insertBefore(box, opts.nextSibling);
    block.addEventListener('gr4ai:wrong', function(){ box.hidden = false; btn.hidden = !locate(block); });
    block.addEventListener('gr4ai:right', function(){ box.hidden = true; if (backTo === block){ backBtn.hidden = true; } });
    btn.addEventListener('click', function(){
      var el = locate(block); if (!el) return;
      var card = el.closest('.flip-card, .career-card');
      if (card && !card.classList.contains('is-flipped')) card.click();
      el.dispatchEvent(new CustomEvent('gr4ai:reveal', { bubbles: true }));
      setTimeout(function(){
        el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        el.classList.remove('qz-found'); void el.offsetWidth; el.classList.add('qz-found');
        setTimeout(function(){ el.classList.remove('qz-found'); }, 6000);
        backTo = block; backBtn.hidden = false; clearTimeout(backTimer); backTimer = setTimeout(function(){ backBtn.hidden = true; }, 20000);
      }, card ? 350 : 0);
    });
  });
})();


/* ===== Teil 30: Figuren-Auswahl auf der Startseite (Vorschau, Jan, 31.10.2026) =====
   „how would a modern version of this look like for digital natives? … introduce the GR4AI cloud in a similar way as
   the kids.“ Wie die Figurenwahl in einem Spiel: unter dem Gruppenbild eine Reihe mit 12 Figuren, zuerst die Wolke
   GR4AI (Marke „KI-Wolke“, Jan 31.10.: nicht „Begleiter/Guide“, siehe Projektnotiz), dann die 11 Kinder. Antippen (Reihe oder Gesicht im Bild) öffnet die Figurenkarte: am Handy
   von unten, am Laptop in der Mitte. Blättern mit Pfeilen, Wischen, Pfeiltasten; schließen mit ✕, Escape, Tippen
   daneben oder der Zurück-Geste (Teil 19 über window.gr4aiBook). Inhalte aus den Karten der Bande und der Wolken-Blase. */
;(function(){
  var hero = document.querySelector('.hero2'), wrap = hero && hero.querySelector('.h2-roster-wrap');
  var gang = document.getElementById('meet-the-gang');
  var cards = Array.prototype.slice.call(document.querySelectorAll('#meet-the-gang .gd-deck > .gang-card'));
  if (!wrap || !gang || !cards.length) return;
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  var T = { it: { close:'Chiudi', prev:'Indietro', next:'Avanti', guide:'Nuvoletta IA', tap:'Tocca qualcuno per fare conoscenza.', swipe:'Scorri per vederne altri' }, pl: { close:'Zamknij', prev:'Wstecz', next:'Dalej', guide:'Chmurka AI', tap:'Kliknij postać, żeby ją poznać.', swipe:'Przesuń, żeby zobaczyć więcej' }, en: { close:'Close', prev:'Previous', next:'Next', guide:'AI cloud', tap:'Tap someone to meet them.', swipe:'Swipe for more' },
            de: { close:'Schließen', prev:'Zurück', next:'Weiter', guide:'KI-Wolke', tap:'Tippe auf jemanden, um ihn kennenzulernen.', swipe:'Wische für mehr' },
            fr: { close:'Fermer', prev:'Précédent', next:'Suivant', guide:'Nuage IA', tap:'Touche un personnage pour faire sa connaissance.', swipe:'Fais glisser pour en voir plus' },
            es: { close:'Cerrar', prev:'Anterior', next:'Siguiente', guide:'Nube de IA', tap:'Toca a alguien para conocerlo.', swipe:'Desliza para ver más' },
            pt: { close:'Fechar', prev:'Anterior', next:'Próximo', guide:'Nuvem de IA', tap:'Toque em alguém para conhecer.', swipe:'Deslize para ver mais' },
            el: { close:'Κλείσιμο', prev:'Προηγούμενο', next:'Επόμενο', guide:'Συννεφάκι ΤΝ', tap:'Πάτησε κάποιον για να τον γνωρίσεις.', swipe:'Σύρε για να δεις κι άλλους' } }[lang] || null;
  if (!T) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var kicker = gang.querySelector('.kicker'); var meetText = kicker ? kicker.textContent.trim() : 'Meet the gang';

  /* Figuren: zuerst die Wolke, dann die Kinder */
  var people = [];
  var cloud = document.querySelector('.before-start .cloud-intro');
  if (cloud){
    var cimg = cloud.querySelector('img'), cb = cloud.querySelector('.cloud-intro-bubble');
    people.push({ key: 'gr4ai', guide: true, src: cimg ? cimg.getAttribute('src') : 'assets/ai-cloud.png', alt: cimg ? cimg.getAttribute('alt') : 'GR4AI',
                  name: 'GR4AI', color: 'var(--teal)', about: cb ? cb.innerHTML : '', say: '', chips: null });
  }
  cards.forEach(function(c){
    var img = c.querySelector('img'), src = img ? img.getAttribute('src') : '', tag = c.querySelector('.gang-tag');
    people.push({ key: (src.match(/gang-([a-z]+)\./) || [])[1] || '', src: src, alt: img ? img.getAttribute('alt') : '',
                  name: tag ? tag.textContent.trim() : '', color: tag ? (tag.style.background || getComputedStyle(tag).backgroundColor) : '',
                  about: (c.querySelector('p:not(.gang-say)') || {}).innerHTML || '', say: (c.querySelector('.gang-say') || {}).innerHTML || '',
                  chips: c.querySelector('.gd-chips') });
  });
  var n = people.length, cur = 0, opener = null;

  /* Reihe */
  var head = document.createElement('div'); head.className = 'h2-roster-head';
  head.innerHTML = '<h2 class="h2-roster-title"></h2><p class="h2-roster-tap"></p>';
  head.firstChild.textContent = meetText; head.lastChild.textContent = '👆 ' + T.tap;
  var list = document.createElement('ul'); list.className = 'h2-roster';
  people.forEach(function(p, i){
    var li = document.createElement('li');
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ch-av' + (p.guide ? ' is-guide' : '');
    b.style.setProperty('--ch-c', p.color);
    b.innerHTML = '<span class="ch-av-img"><img alt="" loading="lazy" decoding="async"></span><span class="ch-av-name"></span>' + (p.guide ? '<span class="ch-av-tag"></span>' : '');
    b.querySelector('img').src = p.src; b.querySelector('.ch-av-name').textContent = p.name;
    if (p.guide) b.querySelector('.ch-av-tag').textContent = T.guide;
    b.setAttribute('aria-label', p.name + (p.guide ? ', ' + T.guide : ''));
    b.addEventListener('click', function(){ open(i, b); });
    li.appendChild(b); list.appendChild(li); p.av = b;
  });
  /* Am Handy ist die Reihe seitlich verschiebbar; ohne Hinweis merkt das keiner (Jan, 31.10.2026).
     Darum: Zeile „Wische für mehr →“, rechts ein weicher Rand mit Pfeil, und einmal ein kleines Anstupsen. */
  var swipe = document.createElement('p'); swipe.className = 'h2-swipe'; swipe.innerHTML = '<span></span> <b aria-hidden="true">→</b>'; swipe.firstChild.textContent = T.swipe;
  var scroller = document.createElement('div'); scroller.className = 'h2-roster-scroll'; scroller.appendChild(list);
  wrap.appendChild(head); wrap.appendChild(swipe); wrap.appendChild(scroller);
  function edge(){ var end = list.scrollLeft + list.clientWidth >= list.scrollWidth - 4; scroller.classList.toggle('is-end', end); scroller.classList.toggle('can-scroll', list.scrollWidth > list.clientWidth + 4); }
  list.addEventListener('scroll', function(){ edge(); if (list.scrollLeft > 20) swipe.classList.add('is-done'); }, { passive: true });
  window.addEventListener('resize', edge); setTimeout(edge, 0);
  if (!reduce && 'IntersectionObserver' in window){
    var nudged = false, io = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if (!e.isIntersecting || nudged || list.scrollWidth <= list.clientWidth + 4) return;
        nudged = true; io.disconnect();
        setTimeout(function(){ if (list.scrollLeft > 4) return; list.scrollTo({ left: 70, behavior: 'smooth' }); setTimeout(function(){ list.scrollTo({ left: 0, behavior: 'smooth' }); }, 650); }, 500);
      });
    }, { threshold: 0.9 });
    io.observe(list);
  }

  /* Figurenkarte */
  var ov = document.createElement('div'); ov.className = 'ch-overlay'; ov.hidden = true;
  ov.innerHTML =
    '<div class="ch-sheet" role="dialog" aria-modal="true" aria-labelledby="chName">' +
      '<button type="button" class="ch-x"></button>' +
      '<div class="ch-body"><div class="ch-pic"><img alt=""></div>' +
        '<div class="ch-info"><p class="ch-kicker"></p><h2 class="ch-name" id="chName" tabindex="-1"></h2><p class="ch-about"></p><p class="ch-say"></p><div class="ch-chips"></div></div></div>' +
      '<div class="ch-nav"><button type="button" class="ch-arrow ch-prev"></button><span class="ch-count" aria-live="polite"></span><button type="button" class="ch-arrow ch-next"></button></div>' +
    '</div>';
  document.body.appendChild(ov);
  var q = function(sel){ return ov.querySelector(sel); };
  var CHEV = function(d){ return '<svg viewBox="0 0 22 22" aria-hidden="true"><path d="' + (d < 0 ? 'M14 4 7 11l7 7' : 'M8 4l7 7-7 7') + '" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'; };
  q('.ch-x').textContent = '✕'; q('.ch-x').setAttribute('aria-label', T.close);
  q('.ch-prev').innerHTML = CHEV(-1); q('.ch-prev').setAttribute('aria-label', T.prev);
  q('.ch-next').innerHTML = CHEV(1); q('.ch-next').setAttribute('aria-label', T.next);

  function show(i, dir){
    cur = (i + n) % n; var p = people[cur], sheet = q('.ch-sheet');
    sheet.classList.toggle('is-guide', !!p.guide); sheet.style.setProperty('--ch-c', p.color);
    var img = q('.ch-pic img'); img.src = p.src; img.alt = p.alt;
    q('.ch-kicker').textContent = p.guide ? T.guide : meetText;
    q('.ch-name').textContent = p.name;
    q('.ch-about').innerHTML = p.about; q('.ch-say').innerHTML = p.say; q('.ch-say').hidden = !p.say;
    var ch = q('.ch-chips'); ch.innerHTML = ''; if (p.chips) ch.appendChild(p.chips.cloneNode(true));
    q('.ch-count').textContent = (cur + 1) + ' / ' + n;
    people.forEach(function(x, k){ if (k === cur) x.av.setAttribute('aria-current', 'true'); else x.av.removeAttribute('aria-current'); });
    if (!reduce && dir){ var body = q('.ch-body'); body.classList.remove('is-in-l', 'is-in-r'); void body.offsetWidth; body.classList.add(dir > 0 ? 'is-in-r' : 'is-in-l'); }
  }
  function open(i, from){
    opener = from || document.activeElement;
    ov.hidden = false; document.documentElement.classList.add('ch-open');
    show(i, 0);
    requestAnimationFrame(function(){ ov.classList.add('is-on'); });
    setTimeout(function(){ try { q('.ch-name').focus({ preventScroll: true }); } catch(e){} }, 30);
  }
  function close(){
    if (ov.hidden) return;
    ov.classList.remove('is-on'); document.documentElement.classList.remove('ch-open');
    setTimeout(function(){ ov.hidden = true; }, reduce ? 0 : 220);
    if (opener && opener.focus) try { opener.focus({ preventScroll: true }); } catch(e){}
  }
  q('.ch-x').addEventListener('click', close);
  q('.ch-prev').addEventListener('click', function(){ show(cur - 1, -1); });
  q('.ch-next').addEventListener('click', function(){ show(cur + 1, 1); });
  ov.addEventListener('click', function(e){ if (e.target === ov) close(); });
  q('.ch-chips').addEventListener('click', function(e){ if (e.target.closest('a')) close(); });
  document.addEventListener('keydown', function(e){
    if (ov.hidden) return;
    if (e.key === 'Escape'){ e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight'){ e.preventDefault(); show(cur + 1, 1); }
    else if (e.key === 'ArrowLeft'){ e.preventDefault(); show(cur - 1, -1); }
    else if (e.key === 'Tab'){
      var f = Array.prototype.filter.call(ov.querySelectorAll('button, a[href], [tabindex="-1"]'), function(x){ return x.offsetParent !== null; });
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    }
  });
  var sw = null, sheetEl = q('.ch-sheet');
  sheetEl.addEventListener('touchstart', function(e){ var t = e.touches[0]; sw = { x: t.clientX, y: t.clientY }; }, { passive: true });
  sheetEl.addEventListener('touchend', function(e){
    if (!sw) return; var t = e.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y; sw = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) show(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5 && sheetEl.scrollTop <= 0) close();   /* nach unten ziehen schließt */
  }, { passive: true });

  /* „Los geht’s!“ führt zu „So funktioniert der Guide“; die Bande steht jetzt oben */
  var how = document.querySelector('.before-start'); if (how && !how.id) how.id = 'how-it-works';
  document.querySelectorAll('a[href="#meet-the-gang"]').forEach(function(a){ a.setAttribute('href', a.closest('.hero2') ? '#how-it-works' : '#top'); });
  window.gr4aiBook = { isOpen: function(){ return !ov.hidden; }, close: close,
    open: function(key){ var i = people.map(function(p){ return p.key; }).indexOf(key); open(i < 0 ? 0 : i); } };
  document.documentElement.classList.add('has-book', 'has-roster');
})();

/* ===== Teil 32: Stimme der KI-Wolke (Jan, 31.10.2026) =====
   In jeder Antwort-Sprechblase der Wolke ein Knopf „🔊 Anhören“, wenn es für dieses Kapitel eine Aufnahme gibt.
   Welche es gibt, steht in assets/audio/cloud.json (gebaut von tools/wolke_mp3.py; Antworten mit geändertem Text
   fehlen dort, bis sie neu aufgenommen sind). Kein Autoplay; immer nur eine Aufnahme gleichzeitig. */
(function(){
  var bubbles = document.querySelectorAll('.quiz-answer-bubble');
  if (!window.fetch || typeof Audio === 'undefined') return;
  var lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  var L = { it: ['Ascolta', 'Stop', 'Ascolta la Nuvoletta IA'], pl: ['Posłuchaj', 'Zatrzymaj', 'Posłuchaj Chmurki AI'], en: ['Listen', 'Stop', 'Listen to the AI cloud'], de: ['Anhören', 'Stopp', 'Die KI-Wolke anhören'],
            fr: ['Écouter', 'Stop', 'Écouter le nuage IA'], es: ['Escuchar', 'Parar', 'Escuchar a la nube de IA'],
            pt: ['Ouvir', 'Parar', 'Ouvir a nuvem de IA'], el: ['Άκου', 'Στοπ', 'Άκου το συννεφάκι ΤΝ'] }[lang];
  if (!L) return;
  var playing = null, io = null, away = null;
  function stop(){ if (!playing) return; var pl = playing; playing = null; unwatch(); pl.a.pause(); pl.a.currentTime = 0; paint(pl.b, false); if (pl.h && pl.h.off) pl.h.off(); }
  /* Weggescrollt: Ist der vorgelesene Kasten 2 Sekunden lang ganz aus dem Bild, hört die Stimme auf. Kurzes Scrollen
     (und das sanfte Mitscrollen beim Vorlesen) stört nicht. Tab im Hintergrund oder Handy gesperrt: Stimme stoppt. (31.10.) */
  function unwatch(){ if (io){ io.disconnect(); io = null; } clearTimeout(away); away = null; }
  function watch(el){
    unwatch(); if (!el || !window.IntersectionObserver) return;
    io = new IntersectionObserver(function(es){ es.forEach(function(en){
      if (en.isIntersecting){ clearTimeout(away); away = null; } else if (!away){ away = setTimeout(stop, 2000); }
    }); });
    io.observe(el);
  }
  document.addEventListener('visibilitychange', function(){ if (document.hidden) stop(); });
  function paint(b, on){ b.classList.toggle('is-playing', on); b.querySelector('.say-ico').textContent = on ? '⏹' : '🔊'; b.querySelector('.say-t').textContent = on ? L[1] : L[0]; b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  function makeBtn(src, hk){
    var b = document.createElement('button'); b.type = 'button'; b.className = 'say-btn';
    b.innerHTML = '<span class="say-ico" aria-hidden="true">🔊</span><span class="say-t"></span>';
    b.setAttribute('aria-label', L[2]); paint(b, false);
    var a = null;
    b.addEventListener('click', function(e){
      e.stopPropagation();
      if (playing && playing.b === b){ stop(); return; }
      stop();
      if (!a){ a = new Audio(src); a.preload = 'auto'; a.addEventListener('ended', function(){ if (playing && playing.a === a) stop(); });
        if (hk && hk.tick) a.addEventListener('timeupdate', function(){ if (playing && playing.a === a) hk.tick(a.currentTime); }); }
      playing = { a: a, b: b, h: hk }; paint(b, true); if (hk && hk.on) hk.on();
      watch((hk && hk.box) || b.closest('.quiz-answer-bubble, .cloud-intro-bubble') || b.parentNode);
      var p = a.play(); if (p && p.catch) p.catch(function(){ if (playing && playing.a === a) stop(); });
    });
    return b;
  }
  function url(cid, v){ return 'assets/audio/' + lang + '/cloud-' + cid + '.mp3?v=' + v; }
  fetch('assets/audio/cloud.json', { cache: 'no-cache' }).then(function(r){ return r.ok ? r.json() : {}; }).then(function(man){
    var mine = man[lang] || {};
    /* Antworten nach den Kapitelfragen */
    Array.prototype.forEach.call(bubbles, function(bub){
      var sec = bub.closest('section[id]'); var cid = sec && sec.id; if (!cid || !mine[cid]) return;
      var b = makeBtn(url(cid, mine[cid]));
      var head = bub.querySelector('strong'); if (head && head.nextSibling) bub.insertBefore(b, head.nextSibling); else bub.insertBefore(b, bub.firstChild);
    });
    /* Kästen, die die Wolke vorliest (31.10.): Knopf unter der Überschrift; während sie liest, sitzt die Wolke am
       gerade gelesenen Punkt und der Punkt leuchtet auf. Zeitmarken aus cloud.json (_marks), aus tools/wolke_mp3.py.
       Neuer Kasten: hier eine Zeile und in tools/wolke_stimme.py READALONG einen Eintrag. */
    function q(sel){ return document.querySelector(sel); }
    /* Nicht vorlesen: Kap. 5 „Was kann KI?“ (Sortierspiel) und Kap. 9 (Rubbel-Karten), das würde die Lösung verraten.
       box: der Kasten. head: Überschrift darin, 'prev' = Überschrift direkt davor, null = keine (Knopf über den Kasten).
       lead: false, wenn die Aufnahme ohne Überschrift beginnt. */
    var READ = [
      { cid: 'learn', box: q('.learn-flow'), head: '.learn-h', items: '.learn-step' },
      { cid: 'kinds', box: q('#ch3 .section-subhead + .concept-grid'), head: 'prev', items: '.concept-card' },
      { cid: 'mistakes', box: q('.fact-banner.mistakes'), head: '.mk-h', items: '.mk-item' },
      { cid: 'kidshelp', box: q('#ch5 .help-kids'), head: '.help-kids-head', items: '.help-card' },
      { cid: 'risks', box: q('#ch10 .concept-grid'), head: null, items: '.concept-card', lead: false },
      { cid: 'how', box: q('.how-chapter'), head: '.how-chapter-sub', items: '.how-steps .gallery-step, .how-cert, .how-tips li' },
      { cid: 'whatis', box: q('#ch2 .info-callout'), head: '.info-callout-kicker', items: ':scope > p:not(.info-callout-kicker)' },
      { cid: 'fact2', box: q('#ch2 .fact-banner'), head: '.fact-banner-kicker', items: ':scope > p:not(.fact-banner-kicker)' },
      { cid: 'steps6', box: q('#ch3 .concept-grid:not(.pop-reveal)'), head: null, items: '.concept-card', lead: false },
      { cid: 'neural', box: q('#ch3 .neural-box'), head: 'h4', items: ':scope > p, .img-cap' },
      { cid: 'talk', box: q('#ch4 .neural-box'), head: 'h4', items: '.flow-step, .flow-caption' },
      { cid: 'fact7', box: q('#ch7 .fact-banner'), head: '.fact-banner-kicker', items: ':scope > p:not(.fact-banner-kicker)' },
      { cid: 'safe11', box: q('#ch11 .fact-banner'), head: '.fact-banner-kicker', items: ':scope > p:not(.fact-banner-kicker)' },
      { cid: 'oops15', box: q('#ch15 .fact-banner'), head: '.fact-banner-kicker', items: ':scope > p:not(.fact-banner-kicker)' }
    ];
    READ.forEach(function(cfg){
      var box = cfg.box; if (!box || !mine[cfg.cid]) return;
      var hd = cfg.head === 'prev' ? box.previousElementSibling : cfg.head ? box.querySelector(cfg.head) : null;
      if (cfg.head && !hd) return;
      var items = box.querySelectorAll(cfg.items); Array.prototype.forEach.call(items, function(it){ it.classList.add('rd-item'); });
      var tm = ((man._marks || {})[lang] || {})[cfg.cid] || [], cur = -2, mb;
      var first = cfg.lead === false ? 0 : -1;
      var cl = document.createElement('img'); cl.src = 'assets/ai-cloud.png'; cl.alt = ''; cl.className = 'rd-cloud'; cl.setAttribute('aria-hidden', 'true');
      box.classList.add('rd-box'); box.appendChild(cl);
      function place(i){
        if (i === cur) return; cur = i;
        Array.prototype.forEach.call(items, function(it, k){ it.classList.toggle('is-reading', k === i); });
        box.classList.toggle('rd-on-item', i >= 0);
        var ref = i >= 0 ? items[i] : mb, br = box.getBoundingClientRect(), rr = ref.getBoundingClientRect();
        /* Ist der Punkt gerade nicht zu sehen (Handy: Karten untereinander), sanft hinscrollen */
        if (i >= 0 && (rr.top < 80 || rr.bottom > window.innerHeight - 10)){
          var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          ref.scrollIntoView({ block: rr.height > window.innerHeight - 100 ? 'start' : 'center', behavior: calm ? 'auto' : 'smooth' });
        }
        var cw = cl.offsetWidth || 180, chh = cl.offsetHeight || 84;
        /* oben rechts an der Karte (links würde sie den Stopp-Knopf darüber verdecken) */
        var x = i < 0 ? (rr.right - br.left + cw / 2 + 8) : (rr.right - br.left - cw * 0.3);
        x = Math.max(cw / 2 - 12, Math.min(br.width - cw / 2 + 12, x));   /* nicht über den Seitenrand hinaus */
        var txt = i >= 0 && /^(P|LI)$/.test(ref.tagName);   /* Textabsatz: Wolke über die Zeile setzen, nicht auf den Text */
        cl.style.top = (i >= 0 ? (rr.top - br.top - chh * (txt ? 0.5 : 0.18)) : (rr.top - br.top + rr.height / 2)) + 'px';
        cl.style.left = x + 'px';
      }
      var hk = {
        box: box,
        on: function(){ cur = -2; place(first); box.classList.add('is-reading'); },
        off: function(){ box.classList.remove('is-reading', 'rd-on-item'); cur = -2; Array.prototype.forEach.call(items, function(it){ it.classList.remove('is-reading'); }); },
        tick: function(t){ var i = first; for (var k = 0; k < tm.length; k++) if (t >= tm[k]) i = k + 1 + first; if (i >= items.length) i = items.length - 1; place(i); }
      };
      mb = makeBtn(url(cfg.cid, mine[cfg.cid]), hk); mb.classList.add('say-rd');
      if (hd) hd.parentNode.insertBefore(mb, hd.nextSibling); else box.parentNode.insertBefore(mb, box);
    });
    if (!mine.intro) return;
    /* Vorstellung: Kasten „Hallo, ich bin GR4AI“ (falls sichtbar) … */
    var ib = document.querySelector('.cloud-intro-bubble');
    if (ib) ib.insertBefore(makeBtn(url('intro', mine.intro)), ib.firstChild);
    /* … und die Figurenkarte der Wolke (Teil 30): Knopf nur, solange die Wolke gezeigt wird */
    var sheet = document.querySelector('.ch-sheet'), ov = document.querySelector('.ch-overlay');
    if (!sheet) return;
    var sb = makeBtn(url('intro', mine.intro)); sb.classList.add('say-sheet'); sb.hidden = true;
    var name = sheet.querySelector('.ch-name'); if (name && name.parentNode) name.parentNode.insertBefore(sb, name.nextSibling);
    function sync(){
      var show = sheet.classList.contains('is-guide') && !(ov && ov.hidden);
      if (!show && playing && playing.b === sb) stop();
      sb.hidden = !show;
    }
    var mo = new MutationObserver(sync); mo.observe(sheet, { attributes: true, attributeFilter: ['class'] });
    if (ov) mo.observe(ov, { attributes: true, attributeFilter: ['hidden'] });
    sync();
  }).catch(function(){});
})();

/* Danke: Teamkarten, Zeichnung ↔ echtes Foto (01.11.2026). Texte je Sprache als data-Attribute an .thanks-team. */
;(function(){
  var box = document.querySelector(".thanks-team"); if (!box) return;
  var D = box.dataset;
  box.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest(".tm-flip"); if (!b) return;
    var on = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(on));
    var name = b.getAttribute("aria-label").split(", ")[0];
    b.setAttribute("aria-label", name + ", " + (on ? D.showDrawing : D.showPhoto));
    var h = b.querySelector(".tm-hint"); if (h) h.textContent = on ? D.drawing : D.photo;
  });
})();

/* „Wischen“ unter der Bildgeschichte ausblenden, sobald das letzte Bild zu sehen ist (01.11.2026) */
;(function(){
  var s = document.querySelector("#how-it-began .story-strip"), h = document.querySelector("#how-it-began .story-hint");
  if (!s || !h) return;
  function upd(){ h.classList.toggle("is-done", s.scrollWidth - s.clientWidth > 4 && s.scrollLeft + s.clientWidth >= s.scrollWidth - 12); }
  s.addEventListener("scroll", upd, { passive: true });
  window.addEventListener("resize", upd);
  upd();
})();
