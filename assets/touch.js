/* Gambeta - contrôles tactiles (joystick analogique + boutons d'action). */
(function () {
  "use strict";
  var FFQ = window.FFQ;
  if (!FFQ.touch) return;
  var $ = function (id) { return document.getElementById(id); };
  var game = function () { return window.__FF__ && window.__FF__.game; };
  window.FFJOY = { x: 0, y: 0 };

  var tl = function (fr, en) { return 'data-fr="' + fr + '" data-en="' + en + '">' + (window.FFI ? window.FFI.t(fr, en) : fr); };
  var root = document.createElement("div");
  root.id = "touch";
  root.className = "hidden";
  root.innerHTML =
    '<div id="joyZone"><div id="joyBase"><div id="joyKnob"></div></div></div>' +
    '<div id="tbtns">' +
    '<button class="tb big" data-hold="KeyK" style="grid-area:shoot" ' + tl('TIR', 'SHOOT') + '</button>' +
    '<button class="tb" data-pulse="KeyJ" style="grid-area:pass" ' + tl('PASSE', 'PASS') + '</button>' +
    '<button class="tb" data-pulse="KeyI" style="grid-area:thru" ' + tl('TRAVERSÉE', 'THROUGH') + '</button>' +
    '<button class="tb" data-pulse="KeyL" style="grid-area:lob" ' + tl('LOB', 'LOB') + '</button>' +
    '<button class="tb sm" data-pulse="Space" style="grid-area:slide" ' + tl('TACLE', 'SLIDE') + '</button>' +
    '<button class="tb sm" data-hold="KeyE" style="grid-area:shield" ' + tl('ABRI', 'SHIELD') + '</button>' +
    '<button class="tb sm" data-pulse="KeyF" style="grid-area:skill" ' + tl('FEINTE', 'FEINT') + '</button>' +
    '<button class="tb sm" data-pulse="KeyQ" style="grid-area:swap" ' + tl('CHANGER', 'SWITCH') + '</button>' +
    '<button class="tb sm" data-hold="ShiftLeft" style="grid-area:sprint" ' + tl('SPRINT', 'SPRINT') + '</button>' +
    '</div>' +
    '<button id="tPause" class="tcorner" aria-label="Pause">❚❚</button>' +
    '<button id="tCam" class="tcorner" data-attr="aria-label" data-fr="Caméra" data-en="Camera" aria-label="Camera">🎥</button>';
  document.body.appendChild(root);

  /* --- joystick flottant --- */
  var zone = $("joyZone"), base = $("joyBase"), knob = $("joyKnob"), jid = null, ox = 0, oy = 0, R = 58;
  function setJoy(dx, dy) {
    var m = Math.hypot(dx, dy), k = m > R ? R / m : 1;
    dx *= k; dy *= k;
    knob.style.transform = "translate(" + dx + "px," + dy + "px)";
    var nx = dx / R, ny = -dy / R, mag = Math.hypot(nx, ny);
    if (mag < .14) { nx = 0; ny = 0; }
    window.FFJOY.x = nx; window.FFJOY.y = ny;
    var g = game(); if (g) { if (mag > .93) g.keys.add("ShiftLeft"); else if (!sprintHeld) g.keys.delete("ShiftLeft"); }
  }
  zone.addEventListener("pointerdown", function (e) {
    if (jid !== null) return;
    jid = e.pointerId; zone.setPointerCapture(jid);
    ox = e.clientX; oy = e.clientY;
    base.style.left = ox + "px"; base.style.top = oy + "px"; base.classList.add("on");
    setJoy(0, 0); e.preventDefault();
  });
  zone.addEventListener("pointermove", function (e) { if (e.pointerId === jid) setJoy(e.clientX - ox, e.clientY - oy); });
  function endJoy(e) {
    if (e.pointerId !== jid) return;
    jid = null; base.classList.remove("on");
    window.FFJOY.x = 0; window.FFJOY.y = 0;
    var g = game(); if (g && !sprintHeld) g.keys.delete("ShiftLeft");
  }
  zone.addEventListener("pointerup", endJoy);
  zone.addEventListener("pointercancel", endJoy);

  /* --- boutons --- */
  var sprintHeld = false;
  Array.prototype.forEach.call(root.querySelectorAll(".tb"), function (b) {
    var hold = b.dataset.hold, pulse = b.dataset.pulse;
    b.addEventListener("pointerdown", function (e) {
      e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add("down");
      var g = game(); if (!g) return;
      if (pulse) g.pulse[pulse] = true;
      if (hold) { g.keys.add(hold); if (hold === "ShiftLeft") sprintHeld = true; }
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {}
    });
    function up() {
      b.classList.remove("down");
      var g = game(); if (!g) return;
      if (hold) { if (hold === "ShiftLeft") sprintHeld = false; g.keys.delete(hold); }
    }
    b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up);
  });
  $("tPause").addEventListener("click", function () {
    var g = game(); if (g && g.mode === "human" && g.m && !g.m.finished) g.setPaused(!g.paused);
  });
  $("tCam").addEventListener("click", function () { var g = game(); if (g) g.toggleCam(); });

  /* --- visibilité selon l'état du jeu --- */
  var rootEl = document.documentElement;
  setInterval(function () {
    var g = game(); if (!g) return;
    var inMatch = g.screen === "match";
    var show = inMatch && g.mode === "human" && !g.paused && !g.replay && g.intro <= 0;
    root.classList.toggle("hidden", !show);
    rootEl.classList.toggle("in-match", inMatch);
    if (!show) { window.FFJOY.x = 0; window.FFJOY.y = 0; }
  }, 120);

  /* --- indices : touches clavier -> boutons tactiles --- */
  var hint = $("hint");
  if (hint) new MutationObserver(function () {
    var h = hint.innerHTML;
    if (!/<kbd>[A-Z]<\/kbd>|<kbd>WASD<\/kbd>/.test(h)) return;
    var fr = window.FFI && window.FFI.lang === "fr";
    h = h.replace(/\(<kbd>W<\/kbd> = (?:high|haut)\)/, fr ? "(pousse vers l'avant = haut)" : "(push forward = high)")
      .replace(/<kbd>WASD<\/kbd>|<kbd>W<\/kbd><kbd>S<\/kbd>|<kbd>A<\/kbd><kbd>D<\/kbd>|<kbd>A<\/kbd> (?:or|ou) <kbd>D<\/kbd>/g, fr ? "le joystick" : "the joystick")
      .replace(/<kbd>J<\/kbd>/g, "<kbd>" + (fr ? "PASSE" : "PASS") + "</kbd>").replace(/<kbd>L<\/kbd>/g, "<kbd>LOB</kbd>")
      .replace(/<kbd>K<\/kbd>/g, "<kbd>" + (fr ? "TIR" : "SHOOT") + "</kbd>").replace(/<kbd>I<\/kbd>/g, "<kbd>" + (fr ? "TRAVERSÉE" : "THROUGH") + "</kbd>");
    if (h !== hint.innerHTML) hint.innerHTML = h;
  }).observe(hint, { childList: true, characterData: true, subtree: true });

  /* --- plein écran (là où c'est possible) --- */
  var fsBtn = $("btnFull");
  var de = document.documentElement;
  var canFS = de.requestFullscreen || de.webkitRequestFullscreen;
  if (fsBtn && canFS) {
    fsBtn.classList.remove("hidden");
    fsBtn.onclick = function () {
      var p = (de.requestFullscreen || de.webkitRequestFullscreen).call(de);
      Promise.resolve(p).then(function () { if (screen.orientation && screen.orientation.lock) return screen.orientation.lock("landscape"); }).catch(function () {});
    };
  }
  /* empêche zoom / défilement / menu contextuel pendant le jeu */
  addEventListener("contextmenu", function (e) { e.preventDefault(); });
  document.addEventListener("touchmove", function (e) { if (rootEl.classList.contains("in-match")) e.preventDefault(); }, { passive: false });
})();
