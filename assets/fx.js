/* Gambeta - ambiance de foule multi-pistes + effets de la super frappe + indication de la touche H.
 Ch*argé après game.js. S'accroche au jeu sans le modifier : événements (FFBUS), instance sonore et vue 3D. */
(function () {
  "use strict";
  var BUS = window.FFBUS, FFI = window.FFI;
  var game = function () { return window.__FF__ && window.__FF__.game; };
  var T = function (fr, en) { return FFI && FFI.t ? FFI.t(fr, en) : fr; };
  var rnd = Math.random;
  var pick = function (a) { return a[(rnd() * a.length) | 0]; };

  /* =====================================================================
   * 1. FOULE : plusieurs pistes synthétisées (lit de tribunes, chants,
   *   percussions, applaudissements) + piste de but (3 variantes)
   * ===================================================================== */
  var VOWEL = { a: [800, 1200], o: [500, 900], e: [450, 1900], u: [320, 800], i: [300, 2300] };

  function route(s, node, pan) {
    var c = s.ctx, n = node;
    if (pan && c.createStereoPanner) { var p = c.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; }
    n.connect(s._fx.inp);
  }

  /* rafale de bruit filtré (souffle de foule) */
  function burst(s, t0, dur, f0, f1, q, g, pan, att) {
    var c = s.ctx, src = c.createBufferSource();
    src.buffer = s.noise; src.loop = true; src.playbackRate.value = .85 + rnd() * .3;
    var f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = Math.min(q, .8);
    f.frequency.setValueAtTime(Math.min(f0, 900), t0); f.frequency.exponentialRampToValueAtTime(Math.min(f1, 900), t0 + dur * .7);
    var lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1100; lp.Q.value = .5;
    var e = c.createGain(); g *= .6;
    e.gain.setValueAtTime(1e-4, t0);
    e.gain.exponentialRampToValueAtTime(g, t0 + Math.max(.25, att));
    e.gain.exponentialRampToValueAtTime(1e-4, t0 + dur);
    src.connect(f); f.connect(lp); lp.connect(e); route(s, e, pan);
    src.start(t0, rnd() * 2); src.stop(t0 + dur + .1);
  }

  /* voix de supporters : dents de scie légèrement désaccordées passées dans deux formants */
  function voice(s, t0, freq, dur, vow, g, pan) {
    var c = s.ctx, v = VOWEL[vow] || VOWEL.a;
    var env = c.createGain();
    env.gain.setValueAtTime(1e-4, t0);
    env.gain.exponentialRampToValueAtTime(g, t0 + Math.min(.07, dur * .3));
    env.gain.setValueAtTime(g, t0 + dur * .6);
    env.gain.exponentialRampToValueAtTime(1e-4, t0 + dur);
    var f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter();
    f1.type = f2.type = "bandpass"; f1.frequency.value = v[0]; f2.frequency.value = v[1]; f1.Q.value = 2.5; f2.Q.value = 3;
    var vlp = c.createBiquadFilter(); vlp.type = "lowpass"; vlp.frequency.value = 2200; vlp.Q.value = .5;
    f1.connect(vlp); f2.connect(vlp); vlp.connect(env);
    for (var i = 0; i < 5; i++) {
      var o = c.createOscillator(); o.type = "sawtooth";
      o.frequency.value = freq * (1 + (rnd() - .5) * .04) * (i === 4 ? .5 : 1);
      o.connect(f1); o.connect(f2); o.start(t0); o.stop(t0 + dur + .05);
    }
    route(s, env, pan);
  }

  /* « tap » de mains étouffé : impulsion sinusoïdale grave (aucun bruit large bande, donc aucun grésillement) */
  function clap(s, t0, pan, g) {
    var c = s.ctx, o = c.createOscillator(); o.type = "sine";
    var a = t0 + rnd() * .02;
    o.frequency.setValueAtTime(260 + rnd() * 90, a); o.frequency.exponentialRampToValueAtTime(130, a + .07);
    var e = c.createGain();
    e.gain.setValueAtTime(g * 1.1, a); e.gain.exponentialRampToValueAtTime(1e-4, a + .09);
    o.connect(e); route(s, e, pan); o.start(a); o.stop(a + .1);
  }

  /* grosse caisse de tribune */
  function thump(s, t0, g, pan) {
    var c = s.ctx, o = c.createOscillator(); o.type = "sine";
    o.frequency.setValueAtTime(96, t0); o.frequency.exponentialRampToValueAtTime(46, t0 + .14);
    var e = c.createGain();
    e.gain.setValueAtTime(g, t0); e.gain.exponentialRampToValueAtTime(1e-4, t0 + .28);
    o.connect(e); route(s, e, pan); o.start(t0); o.stop(t0 + .32);
  }

  /* trompe à air */
  function horn(s, t0, dur, f, g, pan) {
    var c = s.ctx, e = c.createGain();
    e.gain.setValueAtTime(1e-4, t0); e.gain.exponentialRampToValueAtTime(g, t0 + .04);
    e.gain.setValueAtTime(g, t0 + dur - .08); e.gain.exponentialRampToValueAtTime(1e-4, t0 + dur);
    var bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1000; bp.Q.value = .9;
    bp.connect(e);
    [f, f * 1.26, f * .5].forEach(function (ff, i) {
      var o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = ff * (1 + (rnd() - .5) * .006);
      o.connect(bp); o.start(t0); o.stop(t0 + dur + .02);
    });
    route(s, e, pan);
  }

  /* ---------- Pistes de match ---------- */
  function chantAllez(s, dur) {
    /* « al-LEZ al-LEZ » : rythme frappé + caisse, deux tribunes en alternance */
    var t0 = s.t + .15, beat = .46, base = 196 * (rnd() < .5 ? 1 : 1.122), n = Math.floor(dur / beat);
    var pat = [1, 1, 0, 1, 1, 0, 1, 0];
    for (var i = 0; i < n; i++) {
      var tt = t0 + i * beat, pan = (i % 2 ? .5 : -.5);
      if (pat[i % pat.length]) voice(s, tt, base * (i % 4 === 2 ? 1.26 : 1), beat * .8, "a", .055, pan);
      if (i % 2 === 0) thump(s, tt, .16, 0);
      else clap(s, tt, pan, .07);
    }
  }
  function chantOle(s, dur) {
    /* « o-lé o-lé o-lé » : mélodie montante sur voyelles o / é */
    var t0 = s.t + .15, beat = .36, base = 174 * (rnd() < .5 ? 1 : 1.122);
    var mel = [0, 0, 4, 4, 7, 7, 4, -1, 0, 0, 4, 4, 9, 9, 7, -1], n = Math.floor(dur / beat);
    for (var i = 0; i < n; i++) {
      var k = mel[i % mel.length]; if (k < 0) continue;
      voice(s, t0 + i * beat, base * Math.pow(2, k / 12), beat * .9, i % 2 ? "e" : "o", .05, (i % 3 - 1) * .4);
      if (i % 2) clap(s, t0 + i * beat, 0, .05);
    }
    thump(s, t0, .18, 0); thump(s, t0 + beat * 4, .18, 0);
  }
  function waveOoh(s, dur) {
    /* vague d'« ouuuh » qui traverse le stade d'un côté à l'autre, conclue par un « aaah » */
    var t0 = s.t + .1, side = rnd() < .5 ? -1 : 1;
    for (var i = 0; i < 4; i++) {
      var tt = t0 + i * dur * .16, pan = side * (-.8 + i * .5);
      burst(s, tt, dur * .5, 380, 760 + i * 80, 1.4, .13, pan, dur * .22);
      voice(s, tt, 150 * Math.pow(2, i / 12), dur * .5, "u", .03, pan);
    }
    burst(s, t0 + dur * .7, 1.3, 900, 520, 2, .1, 0, .08);
  }
  function chantDrums(s, dur) {
    /* percussions + claquements de mains à la manière des ultras */
    var beat = .48, t0 = s.t + .1, n = Math.floor(dur / beat);
    var pat = [1, 0, 1, 1, 0, 1, 1, 1];
    for (var i = 0; i < n; i++) {
      if (!pat[i % 8]) continue;
      thump(s, t0 + i * beat, .2, (i % 2) * .6 - .3);
      if (i % 2) clap(s, t0 + i * beat + beat * .5, (rnd() - .5) * .8, .08);
    }
  }

  /* ---------- Piste de but : variantes tirées au hasard ---------- */
  function goalTrack(s, kind, mine) {
    var fx = s._fx, now = s.t + .05, k = kind === "goal" ? 1 : kind === "pen" ? .8 : .7;
    if (!mine) { /* but encaissé : un coin de supporters adverses, le reste du stade se tait */
      burst(s, now, 2.6, 700, 1500, 1, .09, .7, .15);
      voice(s, now + .1, 220, 1.2, "a", .03, .7);
      return;
    }
    var v; do { v = (rnd() * 3) | 0; } while (v === fx.lastGoal && rnd() < .85); fx.lastGoal = v;
    /* a) souffle d'explosion déjà fourni par roar() ; on ajoute la vague qui monte et retombe */
    burst(s, now, 5, 450, 1100, .8, .2 * k, -.6, 1.2);
    burst(s, now, 5, 650, 1700, 1, .14 * k, .6, 1.5);
    /* b) applaudissements denses qui s'espacent */
    var tc = now + .5;
    for (var i = 0; i < 14; i++) { tc += .16 * (1 + i / 12); clap(s, tc, (rnd() - .5) * 1.6, .05 * k * (1 - i / 24)); }
    if (v === 0) {                      /* trompes à air + grosse caisse */
      horn(s, now + .15, .5, 392, .05 * k, -.5); horn(s, now + .8, .5, 392, .05 * k, .5); horn(s, now + 1.45, 1.1, 440, .06 * k, 0);
      for (var j = 0; j < 8; j++) thump(s, now + .3 + j * .26, .22, (j % 2) * .8 - .4);
    } else if (v === 1) {               /* « olé olé olé » repris par les gradins */
      var base = 196, mel = [0, 0, 4, 7, 4, 0, 7, 7, 9, 7, 4, 0], bt = .34;
      for (var m = 0; m < mel.length; m++) {
        voice(s, now + 1.1 + m * bt, base * Math.pow(2, mel[m] / 12), bt * .9, m % 2 ? "e" : "o", .06 * k, ((m % 3) - 1) * .5);
        if (m % 2) thump(s, now + 1.1 + m * bt, .15, 0);
      }
    } else {                            /* ultras : caisse, cris et sifflets de joie */
      for (var q = 0; q < 12; q++) thump(s, now + .4 + q * .22, .2, (q % 2) * .8 - .4);
      [.3, .55, .9, 1.3, 1.6].forEach(function (d, ix) { voice(s, now + d, 210 + ix * 18, .5, "a", .045 * k, (ix % 2) * 1.2 - .6); });
      var ctx = s.ctx;
      for (var w = 0; w < 3; w++) { (function (d) { setTimeout(function () { if (s.ctx && s._fx) { var tt = s.t + .02, o = ctx.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(2300 + rnd() * 500, tt); o.frequency.linearRampToValueAtTime(3000, tt + .35); var e = ctx.createGain(); e.gain.setValueAtTime(1e-4, tt); e.gain.exponentialRampToValueAtTime(.03, tt + .04); e.gain.exponentialRampToValueAtTime(1e-4, tt + .5); o.connect(e); route(s, e, rnd() * 1.6 - .8); o.start(tt); o.stop(tt + .55); } }, d); })(600 + w * 900 + rnd() * 300); }
    }
  }

  function anticipate(s, power, pan) {
    /* souffle d'anticipation qui monte quand un tir part */
    var t0 = s.t + .02, g = .06 + .12 * power;
    burst(s, t0, 1.1, 500, 1300, 1.2, g, pan, .6);
    voice(s, t0, 200, .9, "o", .02 + .03 * power, pan);
  }

  function buildAudio(s) {
    var c = s.ctx, fx = s._fx = { lastGoal: -1, next: { swell: 0, clap: 0, chant: 0, drum: 0, whistle: 0 } };
    /* réverbération de stade partagée */
    var len = Math.floor(c.sampleRate * 2.2), ir = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var d = ir.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    var conv = c.createConvolver(); conv.buffer = ir;
    var wet = c.createGain(); wet.gain.value = .22;
    var wlp = c.createBiquadFilter(); wlp.type = "lowpass"; wlp.frequency.value = 1500; wlp.Q.value = .5;
    conv.connect(wlp); wlp.connect(wet); wet.connect(s.master);
    fx.inp = c.createGain(); fx.inp.gain.value = 1;
    fx.inp.connect(s.master); fx.inp.connect(conv);
    /* lit de tribunes : quatre nappes de bruit stéréo qui respirent indépendamment */
    fx.bed = c.createGain(); fx.bed.gain.value = 0; fx.bed.connect(fx.inp);
    [[380, .5, .07, -.6, .045], [620, .5, .045, .6, .07], [900, .5, .015, -.2, .1], [260, .5, .05, .5, .03]].forEach(function (L) {
      var src = c.createBufferSource(); src.buffer = s.noise; src.loop = true; src.playbackRate.value = .9 + rnd() * .2;
      var f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = L[0]; f.Q.value = L[1];
      var g = c.createGain(); g.gain.value = L[2];
      var lfo = c.createOscillator(); lfo.frequency.value = L[4] + rnd() * .04;
      var lg = c.createGain(); lg.gain.value = L[2] * .7; lfo.connect(lg); lg.connect(g.gain); lfo.start();
      src.connect(f); f.connect(g);
      var out = g;
      if (c.createStereoPanner) { var p = c.createStereoPanner(); p.pan.value = L[3]; g.connect(p); out = p; }
      out.connect(fx.bed); src.start(0, rnd() * 2);
    });
  }

  function patchAudio(g) {
    var s = g.sound; if (!s || s.__fx) return; s.__fx = true;
    var oInit = s.init.bind(s), oRoar = s.roar.bind(s), oChant = s.chant.bind(s);
    s.init = function () { oInit(); if (this.ctx && !this._fx) buildAudio(this); };
    /* foule d'origine adoucie : coupure plus basse, plus de bandes aiguës bruitées */
    var oBurst = s._burst.bind(s);
    s._burst = function (t, e, n, i, r, a) { oBurst(t, Math.min(e, 850), Math.min(n, 850), Math.min(i, .8), r * .5, Math.max(a, .3)); };
    s.setCrowd = function (t) {
      if (!this.ctx) return; this.crowdLevel = t;
      this.crowdGain.gain.setTargetAtTime(t <= 0 ? 0 : .07 + .26 * t, this.t, .5);
      this.crowdLP.frequency.setTargetAtTime(450 + 750 * t, this.t, .6);
    };
    /* un chant tiré parmi plusieurs pistes (l'original reste dans le lot) */
    s.chant = function (t) {
      if (!this.ctx || !this._fx || this.t < this.chantUntil) return;
      var v = (rnd() * 5) | 0;
      if (v === 0) return oChant(t);
      this.chantUntil = this.t + t + 4;

      (v === 1 ? chantAllez : v === 2 ? chantOle : v === 3 ? waveOoh : chantDrums)(this, t);
    };
    /* piste de but : roar d'origine (impact) + variante selon le contexte */
    s.roar = function () {
      oRoar();
      if (!this.ctx || !this._fx) return;
      var cx = this._goalCtx || { kind: "goal", mine: true }; this._goalCtx = null;
      goalTrack(this, cx.kind, cx.mine);
    };
    s.anticipate = function (p, pan) { if (this.ctx && this._fx && this.t > (this._antiT || 0)) { this._antiT = this.t + 2.5; anticipate(this, p, pan || 0); } };
  }

  /* planificateur d'ambiance : tourne seulement en match, non pausé */
  function tickAudio() {
    var g = game(); if (!g || !g.sound) return;
    var s = g.sound; if (!s.ctx || !s._fx) return;
    var inMatch = g.screen === "match" && !g.paused, fx = s._fx;
    fx.bed.gain.setTargetAtTime(inMatch ? .4 + .6 * s.crowdLevel : 0, s.t, .6);
    if (!inMatch || s.ctx.state !== "running") return;
    var t = s.t, n = fx.next, lv = s.crowdLevel;
    if (!n.swell) { n.swell = t + 4; n.clap = t + 9; n.drum = t + 14; n.whistle = t + 7; }
    if (t >= n.swell) { waveOoh(s, 2.6 + rnd() * 1.4); n.swell = t + 9 + rnd() * 9; }
    if (t >= n.clap) {
      var tc = t + .1, pan = (rnd() - .5) * .9, beat = .4;
      [0, 1, 2, 2.5, 3, 4].forEach(function (b) { clap(s, tc + b * beat, pan, .06 + .04 * lv); });
      n.clap = t + 18 + rnd() * 16;
    }
    if (t >= n.drum) { chantDrums(s, 3.5 + rnd() * 2.5); n.drum = t + 28 + rnd() * 25; }
    if (t >= n.whistle) {
      var o = s.ctx.createOscillator(), e = s.ctx.createGain(), tt = t + .05; o.type = "triangle";
      o.frequency.setValueAtTime(2200 + rnd() * 500, tt); o.frequency.linearRampToValueAtTime(2900 + rnd() * 500, tt + .35);
      e.gain.setValueAtTime(1e-4, tt); e.gain.exponentialRampToValueAtTime(.03, tt + .05); e.gain.exponentialRampToValueAtTime(1e-4, tt + .55);
      o.connect(e); route(s, e, (rnd() - .5) * 1.6); o.start(tt); o.stop(tt + .6);
      n.whistle = t + 10 + rnd() * 16;
    }
  }

  /* =====================================================================
   * 2. SUPER FRAPPE : caméra qui suit le ballon + traînée dorée
   * ===================================================================== */
  var SF = { on: false, t: 0, init: false, goalT: -1, dx: 1, dz: 0, cp: null, cl: null, fov: 40, last: null, pool: null, head: 0 };
  var FFT = window.FFT;

  function buildTrail(view) {
    if (SF.pool || !FFT) return;
    var geo = new FFT.Sphere(1, 10, 8);
    var mOut = new FFT.Basic({ color: 0xff8a1a, transparent: true, opacity: .55, blending: 2, depthWrite: false });
    var mIn = new FFT.Basic({ color: 0xfff2a8, transparent: true, opacity: .95, blending: 2, depthWrite: false });
    var grp = new FFT.Group(); grp.visible = false; view.scene.add(grp);
    SF.grp = grp; SF.pool = [];
    for (var i = 0; i < 34; i++) {
      var o = new FFT.Mesh(geo, mOut), c = new FFT.Mesh(geo, mIn);
      o.visible = c.visible = false; o.renderOrder = c.renderOrder = 5; o.frustumCulled = c.frustumCulled = false;
      grp.add(o); grp.add(c); SF.pool.push({ o: o, c: c, age: 99 });
    }
  }
  function dropPoint(x, y, z) {
    var p = SF.pool[SF.head]; SF.head = (SF.head + 1) % SF.pool.length;
    p.age = 0; p.o.position.set(x, y, z); p.c.position.set(x, y, z); p.o.visible = p.c.visible = true;
  }
  var LIFE = .62;
  function stepTrail(dt, bp, spawn) {
    if (!SF.pool) return;
    if (spawn && Math.abs(bp.x) <= 21.15) {   /* jamais au-delà de la ligne de but : la traînée ne traverse pas le filet */
      if (!SF.last) { SF.last = { x: bp.x, y: bp.y, z: bp.z }; }
      var dx = bp.x - SF.last.x, dy = bp.y - SF.last.y, dz = bp.z - SF.last.z, d = Math.hypot(dx, dy, dz), n = Math.min(8, Math.floor(d / .2));
      for (var i = 1; i <= n; i++) { var k = i / n; dropPoint(SF.last.x + dx * k, SF.last.y + dy * k, SF.last.z + dz * k); }
      if (n > 0) { SF.last.x = bp.x; SF.last.y = bp.y; SF.last.z = bp.z; }
    }
    var any = false;
    for (var j = 0; j < SF.pool.length; j++) {
      var p = SF.pool[j]; if (p.age >= LIFE) continue;
      p.age += dt;
      if (p.age >= LIFE) { p.o.visible = p.c.visible = false; continue; }
      any = true;
      var a = 1 - p.age / LIFE;
      p.o.scale.setScalar(.34 * a + .04); p.c.scale.setScalar(.14 * a + .02);
    }
    if (!spawn && any && Math.abs(bp.x) > 21.15) for (var q = 0; q < SF.pool.length; q++) SF.pool[q].age = Math.max(SF.pool[q].age, LIFE * .6);
    SF.grp.visible = any;
  }

  function endFx() { SF.on = false; SF.init = false; SF.last = null; }
  function startFx(g) {
    var view = g.view; if (!view) return;
    buildTrail(view);
    for (var i = 0; SF.pool && i < SF.pool.length; i++) { SF.pool[i].age = 99; SF.pool[i].o.visible = SF.pool[i].c.visible = false; }
    SF.on = true; SF.t = 0; SF.init = false; SF.goalT = -1; SF.last = null; SF.head = 0;
  }
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  function patchView(g) {
    var v = g.view; if (!v || v.__fx) return; v.__fx = true;
    var orig = v.updateCamera.bind(v);
    v.updateCamera = function (t, e, n) {
      orig(t, e, n);
      try { frameFx(this, g, e, n); } catch (x) { SF.on = false; }
    };
  }
  function frameFx(v, g, e, n) {
    var m = g.m, bp = v.ball.position;
    if (!SF.on) { if (SF.pool && SF.grp.visible) stepTrail(n, bp, false); return; }
    var mode = e && e.mode ? e.mode : "";
    if (!m || g.replay || mode.indexOf("replay") === 0 || mode === "celebrate" || m.finished) { endFx(); stepTrail(n, bp, false); return; }
    var b = m.ball, sp = Math.hypot(b.vx, b.vz);
    SF.t += n;
    if (m.phase === "goal" && SF.goalT < 0) SF.goalT = SF.t;
    var done = SF.t > 3 || (SF.goalT >= 0 && SF.t - SF.goalT > .35) || (SF.t > .3 && !b.shotLive && sp < 5) || (SF.t > .3 && b.owner) || (m.phase !== "play" && m.phase !== "goal");
    if (done) { endFx(); stepTrail(n, bp, false); return; }
    if (!SF.init) {
      SF.init = true; SF.cp = { x: v.camPos.x, y: v.camPos.y, z: v.camPos.z }; SF.cl = { x: v.camLook.x, y: v.camLook.y, z: v.camLook.z }; SF.fov = v.camFov;
      if (sp > 1) { SF.dx = b.vx / sp; SF.dz = b.vz / sp; }
    }
    if (sp > 3) { var ks = 1 - Math.exp(-n * 12); SF.dx += (b.vx / sp - SF.dx) * ks; SF.dz += (b.vz / sp - SF.dz) * ks; var l = Math.hypot(SF.dx, SF.dz) || 1; SF.dx /= l; SF.dz /= l; }
    var sx = -SF.dz, sz = SF.dx;
    var tp = { x: clamp(bp.x - SF.dx * 7 + sx * 1.8, -20.4, 20.4), y: 2 + Math.min(bp.y * .5, 2.2), z: clamp(bp.z - SF.dz * 7 + sz * 1.8, -15.5, 15.5) };
    var tl = { x: clamp(bp.x + SF.dx * 9, -21, 21), y: bp.y * .8 + .5, z: bp.z + SF.dz * 9 };
    var tf = 50 + Math.min(sp * .22, 8) + 12 * Math.exp(-SF.t * 5);
    var k = 1 - Math.exp(-n * 9);
    SF.cp.x += (tp.x - SF.cp.x) * k; SF.cp.y += (tp.y - SF.cp.y) * k; SF.cp.z += (tp.z - SF.cp.z) * k;
    SF.cl.x += (tl.x - SF.cl.x) * k; SF.cl.y += (tl.y - SF.cl.y) * k; SF.cl.z += (tl.z - SF.cl.z) * k;
    SF.fov += (tf - SF.fov) * k;
    v.camPos.x = SF.cp.x; v.camPos.y = SF.cp.y; v.camPos.z = SF.cp.z;
    v.camLook.x = SF.cl.x; v.camLook.y = SF.cl.y; v.camLook.z = SF.cl.z;
    v.camFov = SF.fov;
    v.camera.position.copy(v.camPos); v.camera.lookAt(v.camLook);
    if (Math.abs(v.camera.fov - v.camFov) > .01) { v.camera.fov = v.camFov; v.camera.updateProjectionMatrix(); }
    stepTrail(n, bp, true);
  }

  /* =====================================================================
   * 2b. Super frappe : tir immédiat + cadrage automatique (rotation max 90°)
   * ===================================================================== */
  var normA = function (a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  function patchMatch(g) {
    var m = g.m; if (!m) return;
    /* jauge de super frappe : remplissage ~3x plus rapide (une fois par équipe et par match) */
    try {
      (m.teams || []).forEach(function (tm) {
        if (tm && tm.human && tm.supRate > 0 && !tm.__fxr) { tm.__fxr = true; tm.supRate = Math.max(tm.supRate * 3, 1 / 40); }
      });
    } catch (x) {}
    var P = Object.getPrototypeOf(m); if (!P || P.__fxs || typeof P.superShot !== "function") return; P.__fxs = true;
    var oGain = P.supGain;
    if (typeof oGain === "function") P.supGain = function (t, e) { return oGain.call(this, t, e * 3); };
    var orig = P.superShot;
    P.superShot = function (t, e) {
      var f0 = t.face;
      orig.call(this, t, e);
      try {
        if (!t.team || !t.team.human || !t.kick) return;
        var vx = t.kick.vx, vz = t.kick.vz, sp = Math.hypot(vx, vz) || 1, a = Math.atan2(vz, vx), d = normA(a - f0);
        if (Math.abs(d) > Math.PI / 2) {          /* la cage est trop dans le dos : on tourne au plus de 90° */
          var na = f0 + (d > 0 ? 1 : -1) * Math.PI / 2;
          t.kick.vx = Math.cos(na) * sp; t.kick.vz = Math.sin(na) * sp; a = na;
        }
        t.face = a;                                /* le joueur se tourne vers la cage */
        t.kickAt = .05; t.actDur = .3;             /* plus de longue armée : la frappe part tout de suite */
      } catch (x) {}
    };
  }

  /* =====================================================================
   * 2c. Bouton « Changement de joueur » : méthode manquante + état visible
   * ===================================================================== */
  function patchSwitch(g) {
    if (g.__fxsw) return; g.__fxsw = true;
    if (typeof g.humanSwitchMode !== "function") g.humanSwitchMode = function () {
      var s = window.FFSave && window.FFSave.data && window.FFSave.data.settings;
      return s && s.switchMode === "manual" ? "manual" : "auto";
    };
    var css = document.createElement("style");
    css.textContent =
    "#btnSwitch::before{content:'';display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:9px;background:#38d27a;box-shadow:0 0 8px #38d27a;vertical-align:1px;transition:background .2s,box-shadow .2s}" +
    "#btnSwitch.manual{border-color:#ffd23a!important;color:#ffd23a!important;background:rgba(255,210,58,.14)!important}" +
    "#btnSwitch.manual::before{background:#ffd23a;box-shadow:0 0 8px #ffd23a}" +
    "#btnSwitch.flip{animation:swFlip .35s}" +
    "@keyframes swFlip{0%{transform:scale(1)}40%{transform:scale(.94)}100%{transform:scale(1)}}" +
    "@media (prefers-reduced-motion:reduce){#btnSwitch.flip{animation:none}}";
    document.head.appendChild(css);
    var sync = function () {
      var b = document.getElementById("btnSwitch"); if (!b) return;
      var man = g.humanSwitchMode() === "manual";
      b.classList.toggle("manual", man); b.setAttribute("aria-pressed", man ? "true" : "false");
    };
    var oR = g.refreshLabels.bind(g);
    g.refreshLabels = function () { try { oR(); } catch (x) {} sync(); };
    var b = document.getElementById("btnSwitch");
    if (b) b.addEventListener("click", function () { b.classList.remove("flip"); void b.offsetWidth; b.classList.add("flip"); setTimeout(function () { sync(); }, 0); });
    g.refreshLabels();
  }

  /* =====================================================================
   * 3. Touche H sans jauge pleine : indication au niveau de la barre
   * ===================================================================== */
  var hintTimer = 0;
  function setupHint() {
    var hud = document.getElementById("superHud"); if (!hud || hud.__hint) return; hud.__hint = true;
    var css = document.createElement("style");
    css.textContent =
    "#superHint{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translate(-50%,6px);white-space:nowrap;padding:6px 12px;border-radius:9px;background:#060c1af2;border:1px solid #ff9d2e;color:#ffd23a;font-weight:800;font-size:13px;letter-spacing:.03em;opacity:0;transition:opacity .15s,transform .15s;pointer-events:none}" +
    "#superHint.on{opacity:1;transform:translate(-50%,0)}" +
    "#superHud.deny{border-color:#ff4d5e;animation:supDeny .34s}" +
    "#superHud.deny .track{border-color:#ff4d5e}" +
    "@keyframes supDeny{0%,100%{transform:translateX(-50%)}20%{transform:translateX(calc(-50% - 6px))}40%{transform:translateX(calc(-50% + 6px))}60%{transform:translateX(calc(-50% - 4px))}80%{transform:translateX(calc(-50% + 4px))}}" +
    ".is-touch #superHint{display:none}" +
    "@media (prefers-reduced-motion:reduce){#superHud.deny{animation:none}}";
    document.head.appendChild(css);
    var hint = document.createElement("div"); hint.id = "superHint"; hud.appendChild(hint);
    addEventListener("keydown", function (ev) {
      if (ev.code !== "KeyH" || ev.repeat) return;
      if (!hud.classList.contains("show") || hud.classList.contains("ready")) return;
      var g = game(), sup = g && g.m && g.m.teams[0] ? g.m.teams[0].sup : 0, pct = Math.round(Math.min(1, sup) * 100);
      hint.textContent = "⚡ " + T("Super frappe pas encore prête · jauge à " + pct + " %", "Super shot not ready yet · gauge at " + pct + "%");
      hint.classList.add("on");
      hud.classList.remove("deny"); void hud.offsetWidth; hud.classList.add("deny");
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () { hint.classList.remove("on"); hud.classList.remove("deny"); }, 1700);
    });
  }

  /* =====================================================================
   * Raccordement
   * ===================================================================== */
  function init() {
    var g = game(); if (!g) return;
    patchAudio(g); patchView(g); setupHint(); patchSwitch(g); patchMatch(g);
    setInterval(tickAudio, 400);
    BUS.on("events", function (evs, m, mode) {
      var gg = game(); if (!gg) return; var s = gg.sound; patchMatch(gg);
      for (var i = 0; i < evs.length; i++) {
        var r = evs[i];
        if (r.t === "super") { if (mode === "human" && r.team === 0) startFx(gg); if (s.anticipate) s.anticipate(1, 0); }
        else if (r.t === "goal") s._goalCtx = { kind: "goal", mine: mode !== "human" || r.team === 0 };
        else if (r.t === "pen") s._goalCtx = { kind: "pen", mine: mode !== "human" || r.team === 0 };
        else if (r.t === "final") s._goalCtx = { kind: "win", mine: true };
        else if (r.t === "kick" && r.kind === "shot" && !r.sup && r.power > .55 && s.anticipate) s.anticipate(r.power, clamp((r.x || 0) / 22, -.8, .8));
      }
    });
    BUS.on("start", function () { endFx(); var gg = game(); if (gg) patchMatch(gg); });
  }
  if (document.readyState === "complete") init(); else addEventListener("load", init);
})();
