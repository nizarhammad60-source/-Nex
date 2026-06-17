/* ============================================================================
   NEX Landing — interaction layer (vanilla JS)
   Ported 1:1 from the original component logic. No framework, no build step.

   Sections (by id):
     #nex-hero      cinematic hero (scroll-scrubbed video + reveal)
     #nex-projects  digital showroom (scroll-scrubbed world video + filters)
     #nex-academy   free courses (floating cursor-escape icons)
     #nex-pricing   packages
     #nex-roadmap   services timeline (hover-bloom flower icons)
     #nex-final     final CTA + referral + marketing + counters + footer
   ============================================================================ */
(function () {
  'use strict';

  var $  = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var S = {}; // shared state / cleanup handles (mirrors the original component fields)

  /* ---------------------------------------------------------------- bootstrap */
  function boot() {
    var bg = $('#nex-hero-bg');
    var sharp = $('#nex-hero-sharp');

    if (bg) { bg.muted = true; var pb = bg.play(); if (pb && pb.catch) pb.catch(function () {}); }

    initWorld();
    initProjects();
    initAcademy();
    initIcons();
    initPricing();
    initRoadmap();
    initFlowers(0);
    initFinal();

    if (!sharp) return;
    sharp.muted = true;

    if (reduceMotion) { sharp.loop = true; var p = sharp.play(); if (p && p.catch) p.catch(function () {}); showAll(); return; }

    primeVideo(sharp);

    var begin = function () { initScroll(0); };
    if (sharp.readyState >= 1) begin();
    else sharp.addEventListener('loadedmetadata', begin, { once: true });

    // Failsafe: if GSAP never loads or metadata stalls, reveal + autoplay.
    S.failsafe = setTimeout(function () {
      if (!S.inited) { showAll(); sharp.loop = true; var p = sharp.play(); if (p && p.catch) p.catch(function () {}); }
    }, 3500);

    // Subtle pointer parallax on the sharp layer.
    S.onMove = function (e) {
      var x = e.clientX / window.innerWidth - 0.5;
      var y = e.clientY / window.innerHeight - 0.5;
      var el = $('#nex-hero-parallax');
      if (el) el.style.transform = 'translate3d(' + (-x * 14).toFixed(2) + 'px,' + (-y * 9).toFixed(2) + 'px,0)';
    };
    window.addEventListener('pointermove', S.onMove, { passive: true });
  }

  /* ------------------------------------------------------- hero video priming */
  // Warm the decoder so paused currentTime seeks repaint the on-screen surface.
  function primeVideo(v) {
    var prime = function () {
      try {
        v.muted = true;
        var p = v.play();
        if (p && p.then) p.then(function () { try { v.pause(); } catch (e) {} }).catch(function () {});
        else { try { v.pause(); } catch (e) {} }
      } catch (e) {}
    };
    prime();
    S.primeOnGesture = function () {
      prime();
      window.removeEventListener('pointerdown', S.primeOnGesture);
      window.removeEventListener('touchstart', S.primeOnGesture);
      S.primeOnGesture = null;
    };
    window.addEventListener('pointerdown', S.primeOnGesture, { passive: true });
    window.addEventListener('touchstart', S.primeOnGesture, { passive: true });
  }

  /* ------------------------------------------------------ hero scroll scrubbing */
  function initScroll(attempt) {
    if (S.inited) return;
    var gsap = window.gsap, ST = window.ScrollTrigger;
    if (!gsap || !ST) {
      if ((attempt || 0) > 120) { // ~7s -> give up gracefully
        showAll();
        var v = $('#nex-hero-sharp'); if (v) { v.loop = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        return;
      }
      S.gsapTimer = setTimeout(function () { initScroll((attempt || 0) + 1); }, 60);
      return;
    }
    S.inited = true;
    if (S.failsafe) clearTimeout(S.failsafe);

    gsap.registerPlugin(ST);
    var root = $('#nex-hero');
    var sharp = $('#nex-hero-sharp');
    var reveal = $('#nex-hero-reveal');
    var dur = (sharp && isFinite(sharp.duration) && sharp.duration > 0) ? sharp.duration : 8;
    var dist = Math.round(dur * 480);

    gsap.set(reveal, { opacity: 0, y: 38 });

    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: root, start: 'top top', end: '+=' + dist,
        scrub: 1, pin: true, anticipatePin: 1,
        onUpdate: function (self) { onProgress(self.progress); }
      }
    });
    tl.to(sharp, { currentTime: dur, duration: 1 }, 0);
    tl.fromTo(reveal, { opacity: 0, y: 38 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0.62);

    onProgress(0);
    ST.refresh();

    S.onLoadRefresh = function () { try { ST.refresh(); } catch (e) {} };
    if (document.readyState === 'complete') S.onLoadRefresh();
    else window.addEventListener('load', S.onLoadRefresh);
  }

  function onProgress(progress) {
    var hint = $('#nex-hero-hint');
    if (hint) hint.style.opacity = String(Math.max(0, 1 - progress / 0.07));
  }

  function showAll() {
    var reveal = $('#nex-hero-reveal');
    if (reveal) { reveal.style.opacity = '1'; reveal.style.transform = 'none'; }
    var hint = $('#nex-hero-hint');
    if (hint) hint.style.opacity = '0';
  }

  /* ---------------------------------------- projects world video (scroll scrub) */
  function initWorld() {
    if (S.worldInited) return;
    S.worldInited = true;
    S.gateProjToVideo = true; // content stays hidden until the clip finishes

    var sharp = $('#nex-world');
    if (!sharp) return;
    sharp.muted = true;

    if (reduceMotion) {
      sharp.loop = true; var p = sharp.play(); if (p && p.catch) p.catch(function () {});
      revealProjSoon();
      return;
    }

    var warm = function () {
      try {
        sharp.muted = true;
        var p = sharp.play();
        if (p && p.then) p.then(function () { try { sharp.pause(); } catch (e) {} }).catch(function () {});
        else { try { sharp.pause(); } catch (e) {} }
      } catch (e) {}
    };
    warm();
    S.worldPrimeOnGesture = function () { warm(); window.removeEventListener('pointerdown', S.worldPrimeOnGesture); S.worldPrimeOnGesture = null; };
    window.addEventListener('pointerdown', S.worldPrimeOnGesture, { passive: true });

    var begin = function () { initWorldScroll(0); };
    if (sharp.readyState >= 1) begin();
    else sharp.addEventListener('loadedmetadata', begin, { once: true });

    S.worldFailsafe = setTimeout(function () {
      if (!S.worldScrubInited) { sharp.loop = true; var p = sharp.play(); if (p && p.catch) p.catch(function () {}); revealProjSoon(); }
    }, 4000);
  }

  function revealProjSoon() {
    if (S.fireProjReveal) S.fireProjReveal();
    else S.pendingProjReveal = true;
  }

  function initWorldScroll(attempt) {
    if (S.worldScrubInited) return;
    var gsap = window.gsap, ST = window.ScrollTrigger;
    if (!gsap || !ST) {
      if ((attempt || 0) > 120) {
        var sharp0 = $('#nex-world'); if (sharp0) { sharp0.loop = true; var p = sharp0.play(); if (p && p.catch) p.catch(function () {}); }
        revealProjSoon();
        return;
      }
      S.worldGsapTimer = setTimeout(function () { initWorldScroll((attempt || 0) + 1); }, 60);
      return;
    }
    S.worldScrubInited = true;
    if (S.worldFailsafe) clearTimeout(S.worldFailsafe);

    gsap.registerPlugin(ST);
    var sec = $('#nex-projects');
    var sharp = $('#nex-world');
    var dur = (sharp && isFinite(sharp.duration) && sharp.duration > 0) ? sharp.duration : 10;
    var dist = Math.round(dur * 440);

    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: sec, start: 'top top', end: '+=' + dist,
        scrub: 1, pin: true, anticipatePin: 1,
        // refresh AFTER the hero pin so the two pinned ranges never overlap
        refreshPriority: -1,
        onUpdate: function (self) { if (self.progress >= 0.9) revealProjSoon(); }
      }
    });
    tl.to(sharp, { currentTime: dur, duration: 1 }, 0);

    S.worldOnLoadRefresh = function () { try { ST.refresh(); } catch (e) {} };
    if (document.readyState === 'complete') S.worldOnLoadRefresh();
    else window.addEventListener('load', S.worldOnLoadRefresh);
    ST.refresh();
  }

  /* --------------------------------------------- projects reveal / filter / hover */
  function initProjects() {
    var sec = $('#nex-projects');
    if (!sec || S.projInited) return;
    S.projInited = true;
    S.activeFilter = 'all';

    var reveals = $$('[data-reveal]', sec);
    reveals.forEach(function (el) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(30px)';
      el.style.transition = 'opacity .7s ease, transform .5s cubic-bezier(.22,.61,.36,1), box-shadow .45s ease, border-color .45s ease';
    });
    S.fireProjReveal = function () {
      if (S.projFired) return;
      S.projFired = true;
      reveals.forEach(function (el) {
        var d = parseInt(el.getAttribute('data-reveal-delay') || '0', 10);
        setTimeout(function () { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; }, d);
      });
      if (S.projScroll) window.removeEventListener('scroll', S.projScroll);
    };
    if (S.gateProjToVideo) {
      if (S.pendingProjReveal) S.fireProjReveal();
    } else {
      S.projScroll = function () {
        var r = sec.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.84 && r.bottom > 0) S.fireProjReveal();
      };
      window.addEventListener('scroll', S.projScroll, { passive: true });
      S.projScroll();
      armProjReveal(0);
    }

    // filters
    $$('[data-filter]', sec).forEach(function (btn) { btn.addEventListener('click', onFilter); });
    // card hover
    $$('article[data-cats]', sec).forEach(function (c) {
      c.addEventListener('pointerenter', onCardEnter);
      c.addEventListener('pointerleave', onCardLeave);
    });
  }

  function armProjReveal(attempt) {
    if (S.projFired) return;
    if (window.gsap && window.ScrollTrigger) {
      window.ScrollTrigger.create({ trigger: $('#nex-projects'), start: 'top 82%', once: true, onEnter: function () { S.fireProjReveal(); } });
      return;
    }
    if ((attempt || 0) > 120) return;
    S.projArmTimer = setTimeout(function () { armProjReveal((attempt || 0) + 1); }, 60);
  }

  function onFilter(e) {
    var btn = e.currentTarget;
    var key = btn.getAttribute('data-filter');
    S.activeFilter = key;
    var sec = $('#nex-projects');
    if (!sec) return;
    $$('[data-filter]', sec).forEach(function (b) {
      var on = b === btn;
      b.style.color = on ? '#f4c468' : 'rgba(244,239,230,0.55)';
      var u = b.querySelector('[data-underline]');
      if (u) u.style.transform = 'scaleX(' + (on ? 1 : 0) + ')';
    });
    $$('[data-cats]', sec).forEach(function (card) {
      var cats = (card.getAttribute('data-cats') || '').split('|');
      var show = key === 'all' || cats.indexOf(key) !== -1;
      if (show) {
        card.style.display = '';
        requestAnimationFrame(function () { card.style.opacity = '1'; card.style.transform = 'translateY(0)'; });
      } else {
        card.style.opacity = '0';
        card.style.transform = 'translateY(8px) scale(0.97)';
        setTimeout(function () {
          var c2 = (card.getAttribute('data-cats') || '').split('|');
          var stillHidden = !(S.activeFilter === 'all' || c2.indexOf(S.activeFilter) !== -1);
          if (stillHidden) card.style.display = 'none';
        }, 360);
      }
    });
  }

  function onCardEnter(e) {
    var c = e.currentTarget;
    c.style.transform = 'translateY(-10px)';
    c.style.borderColor = 'rgba(244,196,104,0.5)';
    c.style.boxShadow = '0 36px 84px rgba(0,0,0,0.62), 0 0 54px rgba(244,170,70,0.18)';
    var m = c.querySelector('[data-preview-media]'); if (m) m.style.transform = 'scale(1.07)';
    var a = c.querySelector('[data-arrow]');
    if (a) { a.style.background = 'rgba(244,196,104,0.16)'; a.style.borderColor = '#f4c468'; a.style.color = '#f4c468'; a.style.boxShadow = '0 0 22px rgba(244,196,104,0.5)'; }
  }
  function onCardLeave(e) {
    var c = e.currentTarget;
    c.style.transform = 'translateY(0)';
    c.style.borderColor = 'rgba(232,182,92,0.16)';
    c.style.boxShadow = '0 24px 60px rgba(0,0,0,0.5)';
    var m = c.querySelector('[data-preview-media]'); if (m) m.style.transform = 'scale(1)';
    var a = c.querySelector('[data-arrow]');
    if (a) { a.style.background = 'transparent'; a.style.borderColor = 'rgba(232,182,92,0.4)'; a.style.color = '#e8b65c'; a.style.boxShadow = 'none'; }
  }

  /* --------------------------------------------------- academy reveal + courses */
  function initAcademy() {
    var sec = $('#nex-academy');
    if (!sec || S.academyInited) return;
    S.academyInited = true;

    var reveals = $$('[data-areveal]', sec);
    reveals.forEach(function (el) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(34px)';
      el.style.transition = 'opacity .8s ease, transform .7s cubic-bezier(.22,.61,.36,1)';
    });
    var seen = new Set();
    var check = function () {
      var vh = window.innerHeight;
      reveals.forEach(function (el) {
        if (seen.has(el)) return;
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.86 && r.bottom > 0) {
          seen.add(el);
          var d = parseInt(el.getAttribute('data-areveal-delay') || '0', 10);
          setTimeout(function () { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; }, d);
        }
      });
      if (seen.size === reveals.length && S.academyScroll) { window.removeEventListener('scroll', S.academyScroll); S.academyScroll = null; }
    };
    S.academyScroll = check;
    window.addEventListener('scroll', check, { passive: true });
    check();

    $$('article[data-areveal]', sec).forEach(function (c) {
      c.addEventListener('pointerenter', onCourseEnter);
      c.addEventListener('pointerleave', onCourseLeave);
    });
  }

  function onCourseEnter(e) {
    var c = e.currentTarget;
    c.style.transform = 'translateY(-10px)';
    c.style.borderColor = 'rgba(244,196,104,0.5)';
    c.style.boxShadow = '0 34px 80px rgba(0,0,0,0.6), 0 0 50px rgba(244,170,70,0.16)';
    var m = c.querySelector('[data-thumb-media]'); if (m) m.style.transform = 'scale(1.07)';
    var w = c.querySelector('[data-watch]');
    if (w) { w.style.background = 'linear-gradient(120deg, #f3d27e, #d6a23f)'; w.style.color = '#1a1206'; w.style.borderColor = 'transparent'; w.style.boxShadow = '0 0 24px rgba(244,196,104,0.45)'; }
  }
  function onCourseLeave(e) {
    var c = e.currentTarget;
    c.style.transform = 'translateY(0)';
    c.style.borderColor = 'rgba(232,182,92,0.16)';
    c.style.boxShadow = '0 22px 56px rgba(0,0,0,0.5)';
    var m = c.querySelector('[data-thumb-media]'); if (m) m.style.transform = 'scale(1)';
    var w = c.querySelector('[data-watch]');
    if (w) { w.style.background = 'rgba(232,182,92,0.12)'; w.style.color = '#f4c468'; w.style.borderColor = 'rgba(232,182,92,0.45)'; w.style.boxShadow = 'none'; }
  }

  /* ---------------------------------------- academy floating icons: cursor escape */
  function initIcons() {
    var sec = $('#nex-academy');
    if (!sec || S.iconsInited) return;
    S.iconsInited = true;

    var fine = !window.matchMedia || window.matchMedia('(pointer:fine)').matches;
    if (!fine || reduceMotion) return; // keep CSS idle float only

    var els = $$('[data-escape]', sec);
    if (!els.length) return;
    var items = els.map(function (el, i) { el.style.willChange = 'transform'; return { el: el, x: 0, y: 0, r: 0, s: 1, sign: (i % 2 ? 1 : -1), seed: Math.random() * 1000 }; });

    S.iconMouse = { x: -99999, y: -99999, active: false };
    S.iconMove = function (e) { S.iconMouse.x = e.clientX; S.iconMouse.y = e.clientY; S.iconMouse.active = true; };
    window.addEventListener('pointermove', S.iconMove, { passive: true });
    S.iconBlur = function () { S.iconMouse.active = false; };
    window.addEventListener('blur', S.iconBlur);

    var R = 175, k = 0.12;
    var loop = function (t) {
      S.iconRAF = requestAnimationFrame(loop);
      var sr = sec.getBoundingClientRect();
      var visible = sr.bottom > 0 && sr.top < window.innerHeight;
      var time = t / 1000;
      for (var n = 0; n < items.length; n++) {
        var it = items[n];
        var tx = 0, ty = 0, tr = 0, ts = 1;
        if (visible && S.iconMouse.active) {
          var r = it.el.getBoundingClientRect();
          var cx = r.left + r.width / 2 - it.x;
          var cy = r.top + r.height / 2 - it.y;
          var dx = cx - S.iconMouse.x;
          var dy = cy - S.iconMouse.y;
          var dist = Math.hypot(dx, dy) || 0.001;
          if (dist < R) {
            var f = 1 - dist / R;
            var mag = 20 + f * 18;
            var ux = dx / dist, uy = dy / dist;
            tx = ux * mag + Math.sin(time * 1.3 + it.seed) * 3 * f;
            ty = uy * mag + Math.cos(time * 1.1 + it.seed) * 3 * f;
            tr = it.sign * (3 + f * 5);
            ts = 1.03 + f * 0.05;
          }
        }
        it.x += (tx - it.x) * k;
        it.y += (ty - it.y) * k;
        it.r += (tr - it.r) * k;
        it.s += (ts - it.s) * k;
        it.el.style.transform = 'translate(' + it.x.toFixed(2) + 'px,' + it.y.toFixed(2) + 'px) rotate(' + it.r.toFixed(2) + 'deg) scale(' + it.s.toFixed(3) + ')';
      }
    };
    S.iconRAF = requestAnimationFrame(loop);
  }

  /* ------------------------------------------------ pricing reveal + card hover */
  function initPricing() {
    var sec = $('#nex-pricing');
    if (!sec || S.pricingInited) return;
    S.pricingInited = true;

    var reveals = $$('[data-preveal]', sec);
    reveals.forEach(function (el) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(34px)';
      el.style.transition = 'opacity .8s ease, transform .7s cubic-bezier(.22,.61,.36,1)';
    });
    var seen = new Set();
    var check = function () {
      var vh = window.innerHeight;
      reveals.forEach(function (el) {
        if (seen.has(el)) return;
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.86 && r.bottom > 0) {
          seen.add(el);
          var d = parseInt(el.getAttribute('data-preveal-delay') || '0', 10);
          var featured = el.hasAttribute('data-featured');
          setTimeout(function () { el.style.opacity = '1'; el.style.transform = featured ? 'translateY(0) scale(1.05)' : 'translateY(0)'; }, d);
        }
      });
      if (seen.size === reveals.length && S.pricingScroll) { window.removeEventListener('scroll', S.pricingScroll); S.pricingScroll = null; }
    };
    S.pricingScroll = check;
    window.addEventListener('scroll', check, { passive: true });
    check();

    $$('article[data-preveal]', sec).forEach(function (c) {
      c.addEventListener('pointerenter', onPriceEnter);
      c.addEventListener('pointerleave', onPriceLeave);
    });
  }

  function onPriceEnter(e) {
    var c = e.currentTarget;
    var featured = c.hasAttribute('data-featured');
    c.style.transform = featured ? 'translateY(-9px) scale(1.06)' : 'translateY(-9px)';
    if (featured) c.style.boxShadow = '0 40px 100px rgba(0,0,0,0.65), 0 0 80px rgba(244,170,70,0.34), inset 0 0 50px rgba(232,182,92,0.08)';
    else { c.style.borderColor = 'rgba(244,196,104,0.5)'; c.style.boxShadow = '0 34px 80px rgba(0,0,0,0.6), 0 0 50px rgba(244,170,70,0.16)'; }
  }
  function onPriceLeave(e) {
    var c = e.currentTarget;
    var featured = c.hasAttribute('data-featured');
    c.style.transform = featured ? 'scale(1.05)' : 'translateY(0)';
    if (featured) c.style.boxShadow = '0 30px 80px rgba(0,0,0,0.6), 0 0 60px rgba(244,170,70,0.22), inset 0 0 50px rgba(232,182,92,0.06)';
    else { c.style.borderColor = 'rgba(232,182,92,0.16)'; c.style.boxShadow = '0 22px 56px rgba(0,0,0,0.5)'; }
  }

  /* --------------------------------------------------------- roadmap reveal */
  function initRoadmap() {
    var sec = $('#nex-roadmap');
    if (!sec || S.roadInited) return;
    S.roadInited = true;

    var reveals = $$('[data-rdreveal]', sec);
    reveals.forEach(function (el) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(32px)';
      el.style.transition = 'opacity .8s ease, transform .7s cubic-bezier(.22,.61,.36,1)';
    });
    var seen = new Set();
    var check = function () {
      var vh = window.innerHeight;
      reveals.forEach(function (el) {
        if (seen.has(el)) return;
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.85 && r.bottom > 0) {
          seen.add(el);
          setTimeout(function () { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; }, 60);
        }
      });
      if (seen.size === reveals.length && S.roadScroll) { window.removeEventListener('scroll', S.roadScroll); S.roadScroll = null; }
    };
    S.roadScroll = check;
    window.addEventListener('scroll', check, { passive: true });
    check();
  }

  /* ------------------------------------------ roadmap flowers: hover bloom */
  function openFlower(f) {
    var gsap = window.gsap;
    var petals = $$('[data-petal]', f);
    var glow = f.querySelector('[data-flower-glow]');
    var icon = f.querySelector('[data-flower-icon]');
    var dots = $$('[data-flower-dot]', f);
    if (!gsap) {
      petals.forEach(function (t) { t.style.transform = 'rotate(' + t.getAttribute('data-angle') + 'deg) scale(1)'; t.style.opacity = '1'; });
      if (glow) glow.style.opacity = '0.5';
      if (icon) { icon.style.opacity = '1'; icon.style.transform = 'scale(1)'; }
      return;
    }
    gsap.killTweensOf(petals); if (glow) gsap.killTweensOf(glow); if (icon) gsap.killTweensOf(icon);
    gsap.to(petals, { rotation: function (i, t) { return parseFloat(t.getAttribute('data-angle')); }, scale: 1, opacity: 1, duration: 1.0, ease: 'power3.out', stagger: 0.045 });
    if (glow) gsap.to(glow, { opacity: 0.9, duration: 0.9, ease: 'power2.out' });
    if (icon) gsap.to(icon, { opacity: 1, scale: 1, duration: 0.85, delay: 0.12, ease: 'back.out(1.6)' });
    if (dots.length) { gsap.killTweensOf(dots); gsap.fromTo(dots, { opacity: 0, y: 8, scale: 0.5 }, { opacity: 1, y: -32, scale: 1, duration: 1.5, ease: 'sine.out', stagger: 0.07 }); }
  }
  function closeFlower(f) {
    var gsap = window.gsap;
    var petals = $$('[data-petal]', f);
    var glow = f.querySelector('[data-flower-glow]');
    var icon = f.querySelector('[data-flower-icon]');
    var dots = $$('[data-flower-dot]', f);
    if (!gsap) return;
    gsap.killTweensOf(petals); if (glow) gsap.killTweensOf(glow); if (icon) gsap.killTweensOf(icon); if (dots.length) gsap.killTweensOf(dots);
    gsap.to(petals, { rotation: 0, scale: 0.4, opacity: 0.45, duration: 0.9, ease: 'power2.inOut', stagger: { each: 0.03, from: 'end' } });
    if (glow) gsap.to(glow, { opacity: 0, duration: 0.8, ease: 'power2.inOut' });
    if (icon) gsap.to(icon, { opacity: 0, scale: 0.5, duration: 0.7, ease: 'power2.inOut' });
    if (dots.length) gsap.to(dots, { opacity: 0, duration: 0.4, ease: 'power1.out' });
  }
  function initFlowers(attempt) {
    var sec = $('#nex-roadmap');
    if (!sec || S.flowersInited) return;
    var flowers = $$('[data-flower]', sec);
    if (!flowers.length) return;

    var canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
    var gsap = window.gsap;
    if (!gsap) {
      if ((attempt || 0) > 120) { S.flowersInited = true; flowers.forEach(openFlower); return; }
      S.flowerTimer = setTimeout(function () { initFlowers((attempt || 0) + 1); }, 60);
      return;
    }
    S.flowersInited = true;
    if (reduceMotion || !canHover) { flowers.forEach(openFlower); return; }

    S.flowerListeners = [];
    flowers.forEach(function (f) {
      var enter = function () { openFlower(f); };
      var leave = function () { closeFlower(f); };
      f.addEventListener('pointerenter', enter);
      f.addEventListener('pointerleave', leave);
      S.flowerListeners.push({ f: f, enter: enter, leave: leave });
    });
  }

  /* ------------------------------ final conversion: reveal + counters + hover */
  function initFinal() {
    var sec = $('#nex-final');
    if (!sec || S.finalInited) return;
    S.finalInited = true;

    var reveals = $$('[data-freveal]', sec);
    reveals.forEach(function (el) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(36px)';
      el.style.transition = 'opacity .8s ease, transform .7s cubic-bezier(.22,.61,.36,1)';
    });
    var counters = $$('[data-counter]', sec);
    var runCounter = function (el) {
      var to = parseFloat(el.getAttribute('data-to')) || 0;
      var suffix = el.getAttribute('data-suffix') || '';
      var dur = 1600, start = performance.now();
      var tick = function (now) {
        var p = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(to * eased) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    var seen = new Set();
    var check = function () {
      var vh = window.innerHeight;
      reveals.forEach(function (el) {
        if (seen.has(el)) return;
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.88 && r.bottom > 0) { seen.add(el); el.style.opacity = '1'; el.style.transform = 'translateY(0)'; }
      });
      counters.forEach(function (el) {
        if (seen.has(el)) return;
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.9 && r.bottom > 0) { seen.add(el); runCounter(el); }
      });
      if (seen.size === reveals.length + counters.length && S.finalScroll) { window.removeEventListener('scroll', S.finalScroll); S.finalScroll = null; }
    };
    S.finalScroll = check;
    window.addEventListener('scroll', check, { passive: true });
    check();

    $$('[data-ref-card]', sec).forEach(function (c) {
      c.addEventListener('pointerenter', function () { c.style.transform = 'translateY(-8px)'; c.style.borderColor = 'rgba(244,196,104,0.5)'; c.style.boxShadow = '0 28px 64px rgba(0,0,0,0.55), 0 0 40px rgba(244,170,70,0.16)'; });
      c.addEventListener('pointerleave', function () { c.style.transform = 'translateY(0)'; c.style.borderColor = 'rgba(232,182,92,0.18)'; c.style.boxShadow = '0 18px 44px rgba(0,0,0,0.4)'; });
    });
  }

  /* ------------------------------------------------------------------- start */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
