/* Gambeta - jingle visuel "logo" : annonce le début et la fin d'un replay, comme à la télé.
   FFSting.play("start"|"end", onCovered, sound) : onCovered est appelé quand l'écran est entièrement recouvert (c'est là qu'on change de plan). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var busy = false;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function whoosh(sound, up) {
    try {
      if (!sound || !sound.ctx || sound.muted || !sound.noise) return;
      var c = sound.ctx, t0 = c.currentTime;
      var src = c.createBufferSource(); src.buffer = sound.noise; src.playbackRate.value = 1.6;
      var f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 2.2;
      f.frequency.setValueAtTime(up ? 350 : 2600, t0); f.frequency.exponentialRampToValueAtTime(up ? 2800 : 300, t0 + .42);
      var g = c.createGain(); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.5, t0 + .16); g.gain.exponentialRampToValueAtTime(.0001, t0 + .6);
      src.connect(f); f.connect(g); g.connect(sound.master);
      src.start(t0); src.stop(t0 + .65);
      /* petit "ding" quand le logo se pose */
      var o = c.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(up ? 880 : 660, t0 + .3);
      var og = c.createGain(); og.gain.setValueAtTime(.0001, t0 + .3); og.gain.exponentialRampToValueAtTime(.14, t0 + .33); og.gain.exponentialRampToValueAtTime(.0001, t0 + .8);
      o.connect(og); og.connect(sound.master); o.start(t0 + .3); o.stop(t0 + .85);
    } catch (e) {}
  }

  function play(kind, onCovered, sound) {
    var root = $("sting");
    if (!root || busy) { onCovered && onCovered(); return; }
    busy = true;
    var start = kind === "start", fr = window.FFI && FFI.lang === "fr";
    $("stTag").textContent = start ? "REPLAY" : (fr ? "RETOUR AU DIRECT" : "BACK TO LIVE");
    $("stTag").className = "st-tag " + (start ? "rp" : "lv");
    var s1 = root.querySelector(".s1"), s2 = root.querySelector(".s2"), logo = root.querySelector(".st-logo"), beam = root.querySelector(".st-beam");
    root.classList.remove("hidden");
    var dir = start ? 1 : -1;                       /* début : balayage gauche → droite, fin : droite → gauche */
    var done = function () { root.classList.add("hidden"); busy = false; };
    var covered = function () { try { onCovered && onCovered(); } catch (e) { console.error(e); } };
    if (reduce || !root.animate) {
      root.style.opacity = 1; covered(); setTimeout(function () { done(); }, 250); return;
    }
    whoosh(sound, start);
    var E1 = "cubic-bezier(.7,0,.25,1)", E2 = "cubic-bezier(.2,.9,.2,1)";
    var inT = 300, hold = 380, outT = 340;
    function slab(el, delay) {
      return [
        el.animate([{ transform: "translateX(" + (-130 * dir) + "%) skewX(" + (-18 * dir) + "deg)" }, { transform: "translateX(0) skewX(" + (-18 * dir) + "deg)" }], { duration: inT, delay: delay, easing: E1, fill: "both" }),
        el.animate([{ transform: "translateX(0) skewX(" + (-18 * dir) + "deg)" }, { transform: "translateX(" + (130 * dir) + "%) skewX(" + (-18 * dir) + "deg)" }], { duration: outT, delay: inT + hold + delay, easing: E1, fill: "forwards" })
      ];
    }
    root.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
    slab(s1, 0); slab(s2, 70);
    logo.animate([{ opacity: 0, transform: "scale(.55)" }, { opacity: 1, transform: "scale(1)" }], { duration: 300, delay: inT + 30, easing: "cubic-bezier(.2,1.5,.4,1)", fill: "both" });
    logo.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.25)" }], { duration: outT - 60, delay: inT + hold, easing: E2, fill: "forwards" });
    beam.animate([{ opacity: 0, transform: "scaleX(.1)" }, { opacity: 1, transform: "scaleX(1)", offset: .4 }, { opacity: 0, transform: "scaleX(1.4)" }], { duration: 560, delay: inT, easing: E2, fill: "both" });
    setTimeout(covered, inT + 90);
    setTimeout(done, inT + hold + outT + 120);
  }
  window.FFSting = { play: play, get busy() { return busy; } };
})();
