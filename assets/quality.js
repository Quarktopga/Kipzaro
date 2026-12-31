/* Gambeta - profil de qualité + bus d'évènements. Chargé AVANT game.js. */
(function () {
  "use strict";
  var KEY = "floodlightfive.save.v1";
  function readQuality() {
    try { var d = JSON.parse(localStorage.getItem(KEY) || "{}"); return (d.settings && d.settings.quality) || "auto"; } catch (e) { return "auto"; }
  }
  var ua = navigator.userAgent || "";
  var touch = (window.matchMedia && matchMedia("(pointer: coarse)").matches) ||
    /Android|iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var pref = readQuality();                      // "auto" | "high" | "lite"
  var lite = pref === "lite" || (pref === "auto" && touch);
  /* Mémoire de l'appareil (Go, arrondi par le navigateur ; absent sur Safari/Firefox = on ne touche à rien).
     0 = confortable, 1 = limitée (<= 4 Go), 2 = très limitée (<= 2 Go). Seul le mode "auto" s'adapte. */
  var gb = +navigator.deviceMemory || 0;
  var mem = pref !== "auto" || !gb ? 0 : gb <= 2 ? 2 : gb <= 4 ? 1 : 0;
  if (mem === 2) lite = true;
  var Q = {
    touch: touch,
    lite: lite,
    pref: pref,
    mem: mem,
    // Les ombres sont désactivées partout (remplacées par des ombres "blob" quasi gratuites).
    msaa: lite ? 0 : mem === 1 ? 2 : 4,          // l'anti-crénelage multi-échantillons coûte le plus de mémoire vidéo
    bloom: !lite && mem < 2,
    tex: mem === 2 ? 1024 : lite || mem === 1 ? 2048 : 4096,
    adaptive: true,
    crowdSkip: mem === 2 ? 3 : lite ? 2 : 0,     // 1 spectateur sur 2 (sur 3) en mode léger
    pixelRatio: function () {
      var d = window.devicePixelRatio || 1;
      return lite ? Math.min(d, 1) : Math.min(d, mem === 1 ? 1.25 : 1.5);
    }
  };
  window.FFQ = Q;
  window.FFUI = { hold: false };                 /* true : un écran opaque couvre la scène 3D, on ne la dessine pas */
  var handlers = {};
  window.FFBUS = {
    on: function (n, f) { (handlers[n] = handlers[n] || []).push(f); },
    emit: function (n) {
      var a = Array.prototype.slice.call(arguments, 1), h = handlers[n] || [];
      for (var i = 0; i < h.length; i++) { try { h[i].apply(null, a); } catch (e) { console.error(e); } }
    }
  };
  if (touch) document.documentElement.classList.add("is-touch");
  if (lite) document.documentElement.classList.add("is-lite");
})();
