/* Gambeta - look Noël : neige, guirlande, bonnet (UI + stade 3D). Chargé après i18n.js. */
(function () {
  "use strict";
  var D = window.FFSave.data, de = document.documentElement;
  var on = D.settings.xmas !== false;
  window.FFXMAS = on;
  de.classList.toggle("xmas", on);

  var lite = !!(window.FFQ && window.FFQ.lite);
  var cv, cx, flakes = [], raf = 0, last = 0, W = 0, H = 0, dpr = 1, sleeping = false;

  function ensure() {
    if (cv || !document.body) return;
    var g = document.createElement("div"); g.id = "garland"; g.setAttribute("aria-hidden", "true");
    g.innerHTML = '<i class="ga"></i><i class="gb"></i>';
    document.body.appendChild(g);
    cv = document.createElement("canvas"); cv.id = "snowFx"; cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv); cx = cv.getContext("2d");
    resize(); addEventListener("resize", resize);
    var n = lite ? 34 : 70;
    for (var i = 0; i < n; i++) flakes.push({ x: Math.random(), y: Math.random(), r: .8 + Math.random() * 2.4, v: 18 + Math.random() * 34, ph: Math.random() * 6.28 });
  }
  function resize() {
    if (sleeping) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);      /* flocons flous : inutile d'aller plus haut (mémoire + remplissage) */
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
  }
  /* Pendant un match (ou onglet caché) la neige 2D n'est pas visible : on arrête la boucle ET on libère le tampon du canvas. */
  function shouldSleep() { return !on || document.hidden || de.classList.contains("in-match"); }
  function sleep() {
    if (sleeping || !cv) return;
    sleeping = true;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    cv.width = cv.height = 1;
  }
  function wake() {
    if (!sleeping || !cv) return;
    sleeping = false; resize(); last = performance.now(); schedule();
  }
  function sync() { if (!cv) return; if (shouldSleep()) sleep(); else wake(); }
  function frame(t) {
    raf = 0;
    if (shouldSleep()) { if (cx && !sleeping) cx.clearRect(0, 0, cv.width, cv.height); sleep(); return; }
    var dt = Math.min(.05, (t - last) / 1000); last = t;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, W, H);
    cx.fillStyle = "rgba(255,255,255,.85)";
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.v * dt / H; f.ph += dt * .9;
      if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); }
      cx.globalAlpha = .35 + f.r / 4;
      cx.beginPath(); cx.arc(f.x * W + Math.sin(f.ph) * 14, f.y * H, f.r, 0, 6.283); cx.fill();
    }
    cx.globalAlpha = 1;
    schedule();
  }
  function schedule() { if (!raf && on && !sleeping) raf = requestAnimationFrame(frame); }

  function set(v) {
    on = !!v; window.FFXMAS = on; D.settings.xmas = on; window.FFSave.persist();
    de.classList.toggle("xmas", on);
    if (on) { ensure(); sync(); if (!sleeping) { last = performance.now(); schedule(); } } else if (cv) { sleep(); }
  }
  window.FFXmas = { get on() { return on; }, set: set };
  function init() {
    if (on) { ensure(); sync(); if (!sleeping) { last = performance.now(); schedule(); } }
    new MutationObserver(sync).observe(de, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", sync);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
