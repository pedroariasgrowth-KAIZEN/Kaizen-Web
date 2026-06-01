(function () {
  "use strict";

  var data    = window.__BRAND__ || {};
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine    = matchMedia("(hover: hover) and (pointer: fine)").matches;

  var $ = function (sel, scope) { return (scope || document).querySelector(sel); };
  var $$ = function (sel, scope) { return Array.from((scope || document).querySelectorAll(sel)); };

  function safe(fn, name) {
    try { fn(); } catch (e) { console.warn("[" + name + "]", e); }
  }

  /* ── Nav solidify on scroll ── */
  function initNav() {
    var nav = $(".nav");
    if (!nav) return;
    var threshold = 60;
    function update() {
      nav.classList.toggle("is-scrolled", window.scrollY > threshold);
    }
    window.addEventListener("scroll", update, { passive: true });
    update();

    // Smooth anchor scroll
    document.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute("href");
      if (!id || id === "#") return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      var navOffset = 80;
      window.scrollTo({
        top: el.getBoundingClientRect().top + window.scrollY - navOffset,
        behavior: reduced ? "auto" : "smooth"
      });
    });

    // Nav CTA
    var cta = $(".nav-cta");
    if (cta) {
      cta.addEventListener("click", function () {
        var target = document.getElementById("contacto");
        if (!target) return;
        window.scrollTo({
          top: target.getBoundingClientRect().top + window.scrollY - 80,
          behavior: reduced ? "auto" : "smooth"
        });
      });
    }
  }

  /* ── Custom cursor ── */
  function initCursor() {
    var root = $("[data-cursor-root]");
    if (!root || !fine) return;
    document.documentElement.classList.add("has-cursor");
    var ring = $(".cursor-ring", root);
    var dot  = $(".cursor-dot",  root);
    var tx = 0, ty = 0, rx = 0, ry = 0, firstMove = false;

    window.addEventListener("mousemove", function (e) {
      tx = e.clientX; ty = e.clientY;
      if (dot) dot.style.transform = "translate3d(" + tx + "px," + ty + "px,0)";
      if (!firstMove) {
        firstMove = true; rx = tx; ry = ty;
        if (ring) ring.style.transform = "translate3d(" + rx + "px," + ry + "px,0)";
        root.classList.add("is-ready");
      }
    }, { passive: true });

    (function tick() {
      rx += (tx - rx) * 0.18; ry += (ty - ry) * 0.18;
      if (ring) ring.style.transform = "translate3d(" + rx + "px," + ry + "px,0)";
      requestAnimationFrame(tick);
    })();

    var HOVERABLES = "[data-cursor], .card, .btn-primary, .btn-ghost, a[href], button";
    document.addEventListener("mouseover", function (e) {
      if (e.target.closest(HOVERABLES)) root.classList.add("is-interactive");
    });
    document.addEventListener("mouseout", function (e) {
      if (e.target.closest(HOVERABLES) && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(HOVERABLES))) {
        root.classList.remove("is-interactive");
      }
    });
  }

  /* ── Mouse-reactive gradient on hero ── */
  function initMouseGradient() {
    if (!fine || reduced) return;
    window.addEventListener("mousemove", function (e) {
      var x = (e.clientX / window.innerWidth) * 100;
      var y = (e.clientY / window.innerHeight) * 100;
      document.documentElement.style.setProperty("--mx", x + "%");
      document.documentElement.style.setProperty("--my", y + "%");
    }, { passive: true });
  }

  /* ── Scroll progress bar ── */
  function initScrollProgress() {
    var bar = $("[data-scroll-progress]");
    if (!bar) return;
    var raf = null;
    function update() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? window.scrollY / max : 0;
      bar.style.transform = "scaleX(" + pct + ")";
      raf = null;
    }
    window.addEventListener("scroll", function () {
      if (!raf) raf = requestAnimationFrame(update);
    }, { passive: true });
    update();
  }

  /* ── Reveal on scroll (IntersectionObserver) ── */
  function initReveals() {
    var els = $$("[data-reveal]");
    if (!els.length) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("is-revealed");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -2% 0px" });
    els.forEach(function (el) { io.observe(el); });

    // Safety net: after 6s reveal anything still hidden in viewport
    setTimeout(function () {
      $$("[data-reveal]:not(.is-revealed)").forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) {
          el.classList.add("is-revealed");
        }
      });
    }, 6000);
  }

  /* ── Count-up numbers ── */
  function initCountUp() {
    var els = $$("[data-count-to]");
    if (!els.length) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var el  = e.target;
        var end = parseFloat(el.dataset.countTo) || 0;
        if (reduced) { el.textContent = end; return; }
        var start    = 0;
        var duration = 1400;
        var startTime = null;
        function step(ts) {
          if (!startTime) startTime = ts;
          var progress = Math.min((ts - startTime) / duration, 1);
          var ease = 1 - Math.pow(1 - progress, 3);
          el.textContent = Math.round(start + ease * (end - start));
          if (progress < 1) requestAnimationFrame(step);
          else el.textContent = end;
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.05, rootMargin: "0px 0px -5% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ── Hero mute toggle ── */
  function initHeroMute() {
    var btn  = document.getElementById("muteBtn");
    var vid  = document.getElementById("heroVideo");
    var icon = document.getElementById("muteIcon");
    var txt  = document.getElementById("muteText");
    if (!btn || !vid) return;
    btn.addEventListener("click", function () {
      vid.muted = !vid.muted;
      if (icon) icon.setAttribute("data-icon", vid.muted ? "off" : "on");
      if (txt)  txt.textContent = vid.muted ? "Sin sonido" : "Con sonido";
      // swap SVG paths
      var paths = btn.querySelectorAll("[data-icon-state]");
      paths.forEach(function (p) {
        p.style.display = p.dataset.iconState === (vid.muted ? "off" : "on") ? "" : "none";
      });
    });
  }

  /* ── Showreel video swap ── */
  function initShowreel() {
    var mainVid  = document.getElementById("mainVid");
    var overlay  = document.getElementById("mainOverlay");
    var playBtn  = $(".play-btn");
    if (!mainVid) return;

    if (playBtn) {
      playBtn.addEventListener("click", function () {
        mainVid.play();
        if (overlay) overlay.classList.add("is-hidden");
      });
    }

    $$(".mini-video").forEach(function (mini) {
      mini.addEventListener("click", function () {
        var src = mini.dataset.src;
        if (!src) return;
        mainVid.src = src;
        mainVid.play();
        if (overlay) overlay.classList.add("is-hidden");
      });
    });
  }

  /* ── Contact form (Formspree AJAX) ── */
  function initForm() {
    var form = document.getElementById("contactForm");
    if (!form) return;
    var btn     = $(".form-submit", form);
    var success = $(".form-success", form);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      if (btn) { btn.textContent = "Enviando…"; btn.disabled = true; }
      fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" }
      }).then(function (res) {
        if (res.ok) {
          form.reset();
          if (success) success.style.display = "block";
          if (btn) btn.textContent = "Enviado ✓";
        } else {
          throw new Error("server");
        }
      }).catch(function () {
        if (btn) { btn.textContent = "Error — inténtalo de nuevo"; btn.disabled = false; }
      });
    });
  }

  /* ── GSAP reveals (staggered sections) ── */
  function initGsapReveals() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    // Hero entrance
    var heroItems = $$(".hero-badge, .hero-h1, .hero-desc, .hero-btns");
    if (heroItems.length) {
      gsap.from(heroItems, {
        opacity: 0, y: 30, duration: 1.1, ease: "expo.out",
        stagger: 0.12, delay: 0.2
      });
    }

    // Process steps
    var steps = $$(".process-step");
    if (steps.length) {
      gsap.from(steps, {
        opacity: 0, y: 24, duration: 0.9, ease: "expo.out", stagger: 0.1,
        scrollTrigger: { trigger: ".process-grid", start: "top 80%", once: true }
      });
    }

    // Stat numbers entrance
    var statRows = $$(".stat-row");
    if (statRows.length) {
      gsap.from(statRows, {
        opacity: 0, x: -20, duration: 0.85, ease: "expo.out", stagger: 0.15,
        scrollTrigger: { trigger: ".about-right", start: "top 75%", once: true }
      });
    }
  }

  /* ── Boot ── */
  function boot() {
    safe(initNav,            "initNav");
    safe(initCursor,         "initCursor");
    safe(initMouseGradient,  "initMouseGradient");
    safe(initScrollProgress, "initScrollProgress");
    safe(initReveals,        "initReveals");
    safe(initCountUp,        "initCountUp");
    safe(initHeroMute,       "initHeroMute");
    safe(initShowreel,       "initShowreel");
    safe(initForm,           "initForm");

    if (window.gsap && window.ScrollTrigger) {
      safe(initGsapReveals, "initGsapReveals");
    }

    document.documentElement.classList.add("is-ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

})();
