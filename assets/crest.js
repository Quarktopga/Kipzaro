/* GAMBETA - bibliothèque de blasons : formes, bandeaux et ~40 emblèmes vectoriels. Chargé AVANT game.js. */
(function () {
  "use strict";
  var TAU = Math.PI * 2;

  /* ---------- Formes (chemin centré en x,y ; taille n, comme les blasons d'origine) ---------- */
  function poly(g, x, y, n, pts) {
    g.beginPath();
    for (var i = 0; i < pts.length; i++) g[i ? "lineTo" : "moveTo"](x + pts[i][0] * n, y + pts[i][1] * n);
    g.closePath();
  }
  var SH = {
    shield: function (g, x, y, n) {
      g.beginPath(); g.moveTo(x - n * .42, y - n * .46); g.lineTo(x + n * .42, y - n * .46); g.lineTo(x + n * .42, y + n * .05);
      g.quadraticCurveTo(x + n * .4, y + n * .36, x, y + n * .5); g.quadraticCurveTo(x - n * .4, y + n * .36, x - n * .42, y + n * .05); g.closePath();
    },
    heater: function (g, x, y, n) {
      g.beginPath(); g.moveTo(x - n * .44, y - n * .44); g.quadraticCurveTo(x, y - n * .54, x + n * .44, y - n * .44); g.lineTo(x + n * .44, y + n * .0);
      g.bezierCurveTo(x + n * .44, y + n * .3, x + n * .18, y + n * .42, x, y + n * .52); g.bezierCurveTo(x - n * .18, y + n * .42, x - n * .44, y + n * .3, x - n * .44, y + n * .0); g.closePath();
    },
    round: function (g, x, y, n) { g.beginPath(); g.arc(x, y, n * .47, 0, TAU); g.closePath(); },
    hex: function (g, x, y, n) {
      g.beginPath();
      for (var i = 0; i < 6; i++) { var r = i / 6 * TAU - Math.PI / 2; g[i ? "lineTo" : "moveTo"](x + Math.cos(r) * n * .49, y + Math.sin(r) * n * .49); }
      g.closePath();
    },
    octagon: function (g, x, y, n) { poly(g, x, y, n, [[-.18, -.46], [.18, -.46], [.44, -.2], [.44, .2], [.18, .46], [-.18, .46], [-.44, .2], [-.44, -.2]]); },
    diamond: function (g, x, y, n) { poly(g, x, y, n, [[0, -.52], [.4, -.02], [0, .52], [-.4, -.02]]); },
    square: function (g, x, y, n) {
      var r = n * .12, a = n * .42; g.beginPath(); g.moveTo(x - a + r, y - a); g.lineTo(x + a - r, y - a); g.quadraticCurveTo(x + a, y - a, x + a, y - a + r);
      g.lineTo(x + a, y + a - r); g.quadraticCurveTo(x + a, y + a, x + a - r, y + a); g.lineTo(x - a + r, y + a); g.quadraticCurveTo(x - a, y + a, x - a, y + a - r);
      g.lineTo(x - a, y - a + r); g.quadraticCurveTo(x - a, y - a, x - a + r, y - a); g.closePath();
    },
    oval: function (g, x, y, n) { g.beginPath(); g.ellipse(x, y, n * .36, n * .5, 0, 0, TAU); g.closePath(); },
    arch: function (g, x, y, n) {
      g.beginPath(); g.moveTo(x - n * .4, y + n * .46); g.lineTo(x - n * .4, y - n * .08); g.bezierCurveTo(x - n * .4, y - n * .6, x + n * .4, y - n * .6, x + n * .4, y - n * .08);
      g.lineTo(x + n * .4, y + n * .46); g.closePath();
    },
    banner: function (g, x, y, n) { poly(g, x, y, n, [[-.4, -.46], [.4, -.46], [.4, .5], [0, .3], [-.4, .5]]); },
    bevel: function (g, x, y, n) { poly(g, x, y, n, [[-.28, -.46], [.28, -.46], [.44, -.3], [.44, .1], [0, .5], [-.44, .1], [-.44, -.3]]); }
  };
  var SHAPES = [
    ["shield", "Écusson", "Shield"], ["heater", "Classique", "Classic"], ["round", "Rond", "Round"], ["hex", "Hexagone", "Hexagon"],
    ["octagon", "Octogone", "Octagon"], ["diamond", "Losange", "Diamond"], ["square", "Carré", "Square"], ["oval", "Ovale", "Oval"],
    ["arch", "Arche", "Arch"], ["banner", "Bannière", "Banner"], ["bevel", "Biseauté", "Bevel"]
  ];

  /* ---------- Bandeaux : polygones en coordonnées unitaires (centre = 0,0 ; taille 1) ---------- */
  var BANDS = {
    top: [[-.6, -.6], [.6, -.6], [.6, -.2], [-.6, -.2]],
    bottom: [[-.6, .22], [.6, .22], [.6, .6], [-.6, .6]],
    mid: [[-.6, -.1], [.6, -.1], [.6, .14], [-.6, .14]],
    diag: [[-.6, .34], [-.6, .08], [.6, -.3], [.6, -.04]],
    half: [[-.6, -.6], [0, -.6], [0, .6], [-.6, .6]],
    pale: [[-.13, -.6], [.13, -.6], [.13, .6], [-.13, .6]]
  };
  var BANDLIST = [["top", "Haut", "Top"], ["mid", "Milieu", "Middle"], ["bottom", "Bas", "Bottom"], ["diag", "Diagonale", "Diagonal"], ["half", "Moitié", "Half"], ["pale", "Pal", "Pale"], ["none", "Aucun", "None"]];

  /* ---------- Emblèmes : dessinés dans un repère unitaire centré (≈ ±.3), fillStyle = couleur emblème ---------- */
  var P = function (g, pts) { g.beginPath(); for (var i = 0; i < pts.length; i++) g[i ? "lineTo" : "moveTo"](pts[i][0], pts[i][1]); g.closePath(); g.fill(); };
  var C = function (g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.closePath(); g.fill(); };
  var STAR = function (g, cx, cy, R, r, k, rot) {
    var pts = []; k = k || 5; rot = rot == null ? -Math.PI / 2 : rot;
    for (var j = 0; j < k * 2; j++) { var a = rot + j * Math.PI / k, q = j % 2 ? r : R; pts.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
    P(g, pts);
  };
  var R = function (g, x, y, w, h) { g.fillRect(x, y, w, h); };
  var EM = {};
  EM.star = function (g) { STAR(g, 0, .02, .3, .12, 5); };
  EM.burst = function (g) { STAR(g, 0, 0, .31, .17, 8); };
  EM.trio = function (g) { STAR(g, -.2, .1, .13, .055, 5); STAR(g, 0, -.1, .15, .062, 5); STAR(g, .2, .1, .13, .055, 5); };
  EM.bolt = function (g) { P(g, [[.06, -.3], [-.17, .05], [-.03, .05], [-.09, .32], [.17, -.07], [.02, -.07], [.12, -.3]]); };
  EM.flame = function (g) {
    g.beginPath(); g.moveTo(0, -.32); g.bezierCurveTo(.06, -.16, .24, -.08, .2, .12); g.bezierCurveTo(.18, .26, .08, .32, 0, .32);
    g.bezierCurveTo(-.1, .32, -.2, .26, -.2, .1); g.bezierCurveTo(-.2, -.02, -.1, -.06, -.1, -.16); g.bezierCurveTo(-.04, -.12, -.02, -.2, 0, -.32); g.closePath(); g.fill();
  };
  EM.drop = function (g) { g.beginPath(); g.moveTo(0, -.32); g.bezierCurveTo(.1, -.16, .24, -.04, .24, .1); g.arc(0, .1, .24, 0, Math.PI, false); g.bezierCurveTo(-.24, -.04, -.1, -.16, 0, -.32); g.closePath(); g.fill(); };
  EM.heart = function (g) {
    g.beginPath(); g.moveTo(0, .28); g.bezierCurveTo(-.34, .02, -.3, -.24, -.12, -.24); g.bezierCurveTo(-.04, -.24, 0, -.18, 0, -.12);
    g.bezierCurveTo(0, -.18, .04, -.24, .12, -.24); g.bezierCurveTo(.3, -.24, .34, .02, 0, .28); g.closePath(); g.fill();
  };
  EM.moon = function (g, c) { C(g, 0, 0, .28); g.fillStyle = c.c1; C(g, .12, -.05, .24); g.fillStyle = c.c2; };
  EM.sun = function (g) { C(g, 0, 0, .13); for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4; P(g, [[Math.cos(a - .2) * .19, Math.sin(a - .2) * .19], [Math.cos(a) * .32, Math.sin(a) * .32], [Math.cos(a + .2) * .19, Math.sin(a + .2) * .19]]); } };
  EM.crown = function (g) { P(g, [[-.26, .2], [-.26, -.14], [-.13, -.02], [0, -.24], [.13, -.02], [.26, -.14], [.26, .2]]); };
  EM.castle = function (g, c) {
    R(g, -.24, -.06, .48, .32); R(g, -.28, -.24, .1, .2); R(g, -.05, -.24, .1, .2); R(g, .18, -.24, .1, .2);
    g.fillStyle = c.c1; R(g, -.06, .06, .12, .2); g.fillStyle = c.c2;
  };
  EM.gem = function (g) { P(g, [[-.28, -.06], [-.14, -.24], [.14, -.24], [.28, -.06], [0, .3]]); };
  EM.cross = function (g) { R(g, -.09, -.24, .18, .52); R(g, -.26, -.09, .52, .18); };
  EM.saltire = function (g) { g.save(); g.rotate(Math.PI / 4); R(g, -.075, -.3, .15, .6); R(g, -.3, -.075, .6, .15); g.restore(); };
  EM.wave = function (g) {
    g.lineWidth = .06; g.lineCap = "round"; g.strokeStyle = g.fillStyle;
    for (var k = 0; k < 3; k++) { g.beginPath(); var y0 = -.16 + k * .15; g.moveTo(-.3, y0); for (var m = 0; m < 3; m++) g.quadraticCurveTo(-.3 + (m + .5) * .2, y0 + (m % 2 ? .08 : -.08), -.3 + (m + 1) * .2, y0); g.stroke(); }
  };
  EM.mountains = function (g) { P(g, [[-.32, .24], [-.1, -.16], [.04, .04], [.12, -.1], [.32, .24]]); };
  EM.ball = function (g, c) { C(g, 0, 0, .24); g.fillStyle = c.c1; var pts = []; for (var k = 0; k < 5; k++) { var a = -Math.PI / 2 + k * TAU / 5; pts.push([Math.cos(a) * .1, Math.sin(a) * .1]); } P(g, pts); g.fillStyle = c.c2; };
  EM.goal = function (g, c) {
    g.lineWidth = .05; g.strokeStyle = g.fillStyle; g.lineJoin = "round"; g.beginPath(); g.moveTo(-.28, .26); g.lineTo(-.28, -.2); g.lineTo(.28, -.2); g.lineTo(.28, .26); g.stroke();
    g.lineWidth = .02; g.beginPath(); for (var k = -2; k <= 2; k++) { g.moveTo(k * .12, -.2); g.lineTo(k * .12, .22); } for (var j = 0; j < 3; j++) { g.moveTo(-.28, -.1 + j * .11); g.lineTo(.28, -.1 + j * .11); } g.stroke();
  };
  EM.wing = function (g) {
    g.beginPath(); g.moveTo(-.3, .22); g.bezierCurveTo(-.34, -.1, -.1, -.3, .3, -.28); g.bezierCurveTo(.12, -.2, .1, -.1, .22, -.06); g.bezierCurveTo(.06, -.04, .04, .04, .16, .1);
    g.bezierCurveTo(0, .1, -.04, .16, .06, .24); g.bezierCurveTo(-.1, .22, -.2, .2, -.3, .22); g.closePath(); g.fill();
  };
  EM.arrow = function (g) { P(g, [[0, -.32], [.24, -.02], [.09, -.02], [.09, .3], [-.09, .3], [-.09, -.02], [-.24, -.02]]); };
  EM.anchor = function (g) {
    g.lineWidth = .06; g.lineCap = "round"; g.strokeStyle = g.fillStyle; C(g, 0, -.22, .05); g.beginPath(); g.moveTo(0, -.18); g.lineTo(0, .26); g.moveTo(-.12, -.06); g.lineTo(.12, -.06); g.stroke();
    g.beginPath(); g.arc(0, .06, .24, .1 * Math.PI, .9 * Math.PI, false); g.stroke();
  };
  EM.trident = function (g) {
    g.lineWidth = .06; g.lineCap = "round"; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(0, -.3); g.lineTo(0, .32); g.moveTo(-.2, -.28); g.lineTo(-.2, -.04); g.quadraticCurveTo(-.2, .08, 0, .08); g.quadraticCurveTo(.2, .08, .2, -.04); g.lineTo(.2, -.28); g.stroke();
    P(g, [[0, -.38], [-.07, -.26], [.07, -.26]]); P(g, [[-.2, -.36], [-.27, -.24], [-.13, -.24]]); P(g, [[.2, -.36], [.13, -.24], [.27, -.24]]);
  };
  EM.paw = function (g) {
    g.beginPath(); g.ellipse(0, .1, .17, .14, 0, 0, TAU); g.fill();
    [[-.2, -.06, .07], [-.07, -.18, .075], [.07, -.18, .075], [.2, -.06, .07]].forEach(function (p) { g.beginPath(); g.ellipse(p[0], p[1], p[2] * .85, p[2] * 1.15, 0, 0, TAU); g.fill(); });
  };
  EM.target = function (g, c) { C(g, 0, 0, .3); g.fillStyle = c.c1; C(g, 0, 0, .21); g.fillStyle = c.c2; C(g, 0, 0, .13); g.fillStyle = c.c1; C(g, 0, 0, .055); g.fillStyle = c.c2; };
  EM.bars = function (g) { R(g, -.25, -.26, .14, .52); R(g, -.07, -.26, .14, .52); R(g, .11, -.26, .14, .52); };
  EM.slash = function (g) { P(g, [[-.28, .3], [.06, -.3], [.28, -.3], [-.06, .3]]); };
  EM.bird = function (g) {
    g.beginPath(); g.moveTo(-.34, -.02); g.bezierCurveTo(-.22, -.2, -.06, -.14, 0, .0); g.bezierCurveTo(.06, -.14, .22, -.2, .34, -.02); g.bezierCurveTo(.2, -.06, .08, .02, 0, .22);
    g.bezierCurveTo(-.08, .02, -.2, -.06, -.34, -.02); g.closePath(); g.fill();
  };
  EM.compass = function (g) { P(g, [[0, -.34], [.07, -.07], [.34, 0], [.07, .07], [0, .34], [-.07, .07], [-.34, 0], [-.07, -.07]]); };
  EM.flower = function (g, c) { for (var k = 0; k < 6; k++) { var a = k * Math.PI / 3; C(g, Math.cos(a) * .16, Math.sin(a) * .16, .11); } g.fillStyle = c.c1; C(g, 0, 0, .075); g.fillStyle = c.c2; };
  EM.clover = function (g) { C(g, -.12, -.1, .13); C(g, .12, -.1, .13); C(g, -.12, .12, .13); C(g, .12, .12, .13); R(g, -.03, .1, .06, .22); };
  EM.triangle = function (g) { P(g, [[0, -.3], [.28, .24], [-.28, .24]]); };
  EM.chevrons = function (g) { for (var k = 0; k < 3; k++) P(g, [[-.28, -.2 + k * .17], [0, -.34 + k * .17], [.28, -.2 + k * .17], [.28, -.1 + k * .17], [0, -.24 + k * .17], [-.28, -.1 + k * .17]]); };
  EM.mini = function (g, c) { SH.shield(g, 0, 0, .66); g.fill(); g.fillStyle = c.c1; SH.shield(g, 0, 0, .44); g.fill(); g.fillStyle = c.c2; };
  EM.sword = function (g) { P(g, [[0, -.36], [.06, -.2], [.06, .1], [-.06, .1], [-.06, -.2]]); R(g, -.2, .08, .4, .07); R(g, -.04, .14, .08, .14); C(g, 0, .3, .05); };
  EM.laurel = function (g) {
    for (var s = -1; s <= 1; s += 2) for (var k = 0; k < 5; k++) { var a = Math.PI * (.62 + k * .13); var x = s * Math.cos(a) * -.26 + 0, y = Math.sin(a) * .26 - .02; g.save(); g.translate(x, y); g.rotate(s * (k * .3 - .9) + (s > 0 ? 0 : 0)); g.beginPath(); g.ellipse(0, 0, .045, .1, 0, 0, TAU); g.fill(); g.restore(); }
  };
  EM.snow = function (g) { g.lineWidth = .05; g.lineCap = "round"; g.strokeStyle = g.fillStyle; for (var k = 0; k < 3; k++) { var a = k * Math.PI / 3; g.beginPath(); g.moveTo(Math.cos(a) * -.3, Math.sin(a) * -.3); g.lineTo(Math.cos(a) * .3, Math.sin(a) * .3); g.stroke(); } };
  EM.pine = function (g) { P(g, [[0, -.32], [.16, -.1], [-.16, -.1]]); P(g, [[0, -.18], [.22, .08], [-.22, .08]]); P(g, [[0, -.04], [.28, .26], [-.28, .26]]); };
  EM.horseshoe = function (g) { g.lineWidth = .09; g.lineCap = "butt"; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(0, .02, .2, Math.PI * .85, Math.PI * .15, false); g.stroke(); };
  EM.letter = function (g, c) { g.font = "900 .5px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText((c.letter || "F").slice(0, 1), 0, .03); };
  EM.letters = function (g, c) { var s = (c.letter || "FC").slice(0, 3); g.font = "900 " + (s.length > 2 ? .3 : .36) + "px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, 0, .03); };
  EM.none = function () {};
  var EMBLEMS = [
    ["star", "Étoile", "Star"], ["burst", "Éclat", "Burst"], ["trio", "Trois étoiles", "Three stars"], ["bolt", "Éclair", "Bolt"], ["flame", "Flamme", "Flame"], ["drop", "Goutte", "Drop"],
    ["heart", "Cœur", "Heart"], ["moon", "Lune", "Moon"], ["sun", "Soleil", "Sun"], ["crown", "Couronne", "Crown"], ["castle", "Château", "Castle"], ["gem", "Gemme", "Gem"],
    ["cross", "Croix", "Cross"], ["saltire", "Sautoir", "Saltire"], ["wave", "Vagues", "Waves"], ["mountains", "Montagnes", "Mountains"], ["ball", "Ballon", "Ball"], ["goal", "But", "Goal"],
    ["wing", "Aile", "Wing"], ["arrow", "Flèche", "Arrow"], ["anchor", "Ancre", "Anchor"], ["trident", "Trident", "Trident"], ["paw", "Patte", "Paw"], ["target", "Cible", "Target"],
    ["bars", "Barres", "Bars"], ["slash", "Barre oblique", "Slash"], ["bird", "Oiseau", "Bird"], ["compass", "Boussole", "Compass"], ["flower", "Fleur", "Flower"], ["clover", "Trèfle", "Clover"],
    ["triangle", "Triangle", "Triangle"], ["chevrons", "Chevrons", "Chevrons"], ["mini", "Écu", "Crest"], ["sword", "Épée", "Sword"], ["laurel", "Lauriers", "Laurel"], ["snow", "Flocon", "Snowflake"],
    ["pine", "Sapin", "Pine"], ["horseshoe", "Fer à cheval", "Horseshoe"], ["letter", "Initiale", "Initial"], ["letters", "Sigle", "Acronym"], ["none", "Aucun", "None"]
  ];

  /* ---------- Dessin complet ---------- */
  function draw(g, c, cx, cy, n) {
    var sh = SH[c.shape] || SH.shield;
    sh(g, cx, cy, n); g.fillStyle = c.c1; g.fill();
    g.save(); g.clip();
    var band = BANDS[c.band == null ? "top" : c.band];
    if (band) { g.fillStyle = c.c3; poly(g, cx, cy, n, band); g.fill(); }
    g.save(); g.translate(cx, cy + n * .06); g.scale(n, n);
    g.fillStyle = c.c2; g.strokeStyle = c.c2; g.lineWidth = .05;
    var f = EM[c.emblem]; if (f) f(g, c);
    g.restore();
    g.restore();
    sh(g, cx, cy, n);   /* le chemin de la forme reste courant (le contour est tracé par l'appelant) */
  }

  /* ---------- Sélection d'un élément du blason (coordonnées unitaires -.5..+.5, y vers le bas) ---------- */
  var scratch = null;
  function inPoly(pts, x, y) {
    var ins = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
    }
    return ins;
  }
  function hit(c, ux, uy) {
    if (!scratch) scratch = document.createElement("canvas").getContext("2d");
    var sh = SH[c.shape] || SH.shield;
    sh(scratch, 0, 0, 1);
    if (!scratch.isPointInPath(ux, uy)) return null;
    if (c.emblem !== "none" && Math.hypot(ux, uy - .06) < .26) return "emblem";
    var b = BANDS[c.band == null ? "top" : c.band];
    if (b && inPoly(b, ux, uy)) return "band";
    return "base";
  }
  function anchors(c) {
    var b = BANDS[c.band == null ? "top" : c.band], bx = 0, by = -.34;
    if (b) { bx = b.reduce(function (s, p) { return s + Math.max(-.4, Math.min(.4, p[0])); }, 0) / b.length; by = b.reduce(function (s, p) { return s + Math.max(-.42, Math.min(.46, p[1])); }, 0) / b.length; }
    return { emblem: [0, .06], band: [bx * .6, by], base: [.0, .34] };
  }

  /* ---------- Miniatures pour les sélecteurs ---------- */
  function thumb(kind, id, cust, size) {
    var cv = document.createElement("canvas"); cv.width = cv.height = size * 2; cv.style.width = cv.style.height = size + "px";
    var g = cv.getContext("2d"), c = Object.assign({}, cust);
    if (kind === "shape") { c.emblem = "none"; c.shape = id; c.band = "none"; }
    else if (kind === "emblem") { c.emblem = id; c.band = "none"; }
    else if (kind === "band") { c.band = id; c.emblem = "none"; }
    draw(g, c, size, size, size * 1.7);
    g.lineWidth = size * .07; g.strokeStyle = "rgba(255,255,255,.65)"; g.stroke();
    return cv;
  }

  window.FFCrest = { draw: draw, hit: hit, anchors: anchors, thumb: thumb, SHAPES: SHAPES, EMBLEMS: EMBLEMS, BANDS: BANDLIST };
})();
