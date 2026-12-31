/* Gambeta - éditeur d'équipe : aperçu 3D réel (joueur, gardien, supporters) où l'on modifie en CLIQUANT sur les éléments,
   palette de couleurs fournie, grande bibliothèque de blasons. API : FFEditor.open(team|null, mustCreate, onDone(team)). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var t = function (fr, en) { return window.FFI ? FFI.t(fr, en) : fr; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var clone = function (x) { return JSON.parse(JSON.stringify(x)); };

  /* ---------- Palette (couleurs choisies) ---------- */
  var PALETTE = [
    "#ffffff", "#e8ecf4", "#b9c2d3", "#7d8799", "#4a5365", "#2a3040", "#14171f", "#050608",
    "#7a0f1a", "#b3121f", "#e0262f", "#ff4d5e", "#ff7a3d", "#ff9d2e", "#ffc233", "#ffe14d",
    "#d6f23a", "#9bd400", "#5fc233", "#2fa84f", "#138a4b", "#0b5d3b", "#0e3b2b", "#1fb5a0",
    "#62e0ff", "#2fb7e8", "#1f8fe0", "#2b5bd8", "#1d3fa8", "#14286f", "#0c1a45", "#7d9cff",
    "#9a5cf0", "#6a35c9", "#4b1f8c", "#d946c0", "#ff7ab8", "#8c5a3c", "#5b3a22", "#f2c9a0"
  ];
  /* Les identifiants correspondent aux motifs dessinés par sh() dans game.js (même dessin pour la miniature et le maillot 3D). */
  var PATTERNS = [["plain", "Uni", "Plain"], ["stripes", "Rayures", "Stripes"], ["pins", "Fines rayures", "Pinstripes"], ["hoops", "Cerceaux", "Hoops"], ["halves", "Moitiés", "Halves"],
    ["sash", "Écharpe", "Sash"], ["chevron", "Chevrons", "Chevron"], ["checks", "Damier", "Checks"], ["diag", "Diagonales", "Diagonals"], ["bar", "Bandes", "Bars"],
    ["band", "Bande large", "Wide bar"], ["triple", "Triple raie", "Triple stripe"], ["hoopsw", "Cerceaux larges", "Wide hoops"], ["hoopst", "Cerceaux fins", "Thin hoops"],
    ["chest", "Bande poitrine", "Chest band"], ["yoke", "Empiècement", "Yoke"], ["vee", "Col en V", "V-neck"], ["sash2", "Écharpe inversée", "Reverse sash"],
    ["fade", "Dégradé", "Fade"], ["dots", "Pois", "Dots"], ["zig", "Zigzag", "Zigzag"], ["cross", "Croix", "Cross"], ["diamonds", "Losanges", "Diamonds"], ["quarters", "Quartiers", "Quarters"]];
  var PRESETS = [
    { kit: { shirt: "#1f8fe0", shirt2: "#14286f", shorts: "#0c1a45", socks: "#1f8fe0", trim: "#ffffff", pattern: "sash" }, gk: "#ffc233", crest: { c1: "#14286f", c2: "#ffffff", c3: "#1f8fe0" } },
    { kit: { shirt: "#e0262f", shirt2: "#ffffff", shorts: "#ffffff", socks: "#e0262f", trim: "#ffffff", pattern: "stripes" }, gk: "#2fa84f", crest: { c1: "#e0262f", c2: "#ffffff", c3: "#7a0f1a" } },
    { kit: { shirt: "#138a4b", shirt2: "#e8ecf4", shorts: "#0e3b2b", socks: "#138a4b", trim: "#e8ecf4", pattern: "hoops" }, gk: "#ff9d2e", crest: { c1: "#0e3b2b", c2: "#e8ecf4", c3: "#138a4b" } },
    { kit: { shirt: "#2b5bd8", shirt2: "#ffe14d", shorts: "#14286f", socks: "#ffe14d", trim: "#ffe14d", pattern: "halves" }, gk: "#ff7ab8", crest: { c1: "#2b5bd8", c2: "#ffe14d", c3: "#14286f" } },
    { kit: { shirt: "#ff7a3d", shirt2: "#4b1f8c", shorts: "#4b1f8c", socks: "#ff7a3d", trim: "#ffffff", pattern: "chevron" }, gk: "#9a5cf0", crest: { c1: "#4b1f8c", c2: "#ff7a3d", c3: "#ff7a3d" } },
    { kit: { shirt: "#2a3040", shirt2: "#e8ecf4", shorts: "#14171f", socks: "#2a3040", trim: "#e8ecf4", pattern: "pins" }, gk: "#d6f23a", crest: { c1: "#14171f", c2: "#e8ecf4", c3: "#7d8799" } }
  ];
  function defaultTeam() {
    var p = PRESETS[0];
    return { name: "", short: "", motto: "", kit: clone(p.kit), gk: { shirt: p.gk, shorts: "#2a3040", socks: p.gk },
      crest: { shape: "shield", emblem: "star", c1: p.crest.c1, c2: p.crest.c2, c3: p.crest.c3, band: "top" }, fans: { c1: p.kit.shirt, c2: p.kit.shirt2, pants: "#14171f", auto: true } };
  }
  function autoShort(name) {
    var w = name.trim().split(/\s+/).filter(Boolean), r = w.length > 1 ? w.map(function (x) { return x[0]; }).join("") : name.trim().slice(0, 3);
    return r.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
  }
  function fansFromKit(d) { d.fans.c1 = d.kit.shirt; d.fans.c2 = d.kit.pattern === "plain" ? d.kit.trim : d.kit.shirt2; }

  /* ---------- Zones ---------- */
  var ZN = {
    shirt: ["Maillot", "Shirt"], shorts: ["Short", "Shorts"], socks: ["Chaussettes", "Socks"], trim: ["Bordures & numéro", "Trim & number"],
    accent: ["Écharpes & drapeaux", "Scarves & flags"], pants: ["Pantalon", "Trousers"], base: ["Fond & forme", "Base & shape"], emblem: ["Symbole", "Symbol"], band: ["Bandeau", "Band"]
  };
  var TABS = { player: ["Joueur", "Player"], keeper: ["Gardien", "Keeper"], fans: ["Supporters", "Fans"], crest: ["Blason", "Crest"] };
  var HINT = {
    player: ["Clique sur le maillot, le short ou les chaussettes (ou choisis dans la liste).", "Click the shirt, shorts or socks (or pick from the list)."],
    keeper: ["Clique sur le maillot, le short ou les chaussettes du gardien.", "Click the keeper's shirt, shorts or socks."],
    fans: ["Clique sur un maillot, une écharpe ou un pantalon de supporter.", "Click a fan's shirt, scarf or trousers."],
    crest: ["Clique sur le fond, le symbole ou le bandeau du blason.", "Click the crest's base, symbol or band."]
  };
  /* ellipsoïdes [cx,cy,cz,rx,ry,rz] dans le repère du personnage (face à +z) */
  var EL = {
    player: {
      shirt: [[0, 1.14, 0, .2, .35, .15], [.225, 1.29, 0, .065, .14, .07], [-.225, 1.29, 0, .065, .14, .07]],
      shorts: [[.09, .77, 0, .11, .14, .11], [-.09, .77, 0, .11, .14, .11], [0, .86, 0, .19, .09, .13]],
      socks: [[.085, .2, .02, .06, .15, .065], [-.085, .2, .02, .06, .15, .065]],
      trim: [[.085, .35, 0, .07, .04, .07], [-.085, .35, 0, .07, .04, .07], [0, 1.47, .03, .085, .045, .09]]
    },
    keeper: {
      shirt: [[0, 1.14, 0, .2, .35, .15], [.225, 1.29, 0, .065, .14, .07], [-.225, 1.29, 0, .065, .14, .07], [.3, .97, 0, .06, .15, .07], [-.3, .97, 0, .06, .15, .07]],
      shorts: [[.09, .77, 0, .11, .14, .11], [-.09, .77, 0, .11, .14, .11], [0, .86, 0, .19, .09, .13]],
      socks: [[.085, .2, .02, .06, .15, .065], [-.085, .2, .02, .06, .15, .065]]
    }
  };
  var ANCH = {
    player: { shirt: [0, 1.2, .17], shorts: [.13, .78, .13], socks: [.1, .16, .09], trim: [0, 1.5, .12] },
    keeper: { shirt: [0, 1.2, .17], shorts: [.13, .78, .13], socks: [.1, .16, .09] },
    fans: { shirt: [0, 1.05, .16], accent: [0, 1.84, .06], pants: [0, .4, .14] }
  };

  var S = null;          /* état 3D (singleton) */
  var draft = null, tab = "player", zone = "shirt", must = false, onDone = null, open = false;
  var crestUi = { s: 1, ox: 0, oy: 0 };

  /* ---------- 3D ---------- */
  function ensure3D() {
    if (S) return true;
    var T = window.FFT; if (!T) return false;
    var cv = $("edGL"), r;
    try { r = new T.Renderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "default" }); } catch (e) { console.warn("editor 3D", e); return false; }
    r.setClearColor(0x000000, 0); r.toneMapping = T.tone; r.toneMappingExposure = 1; r.outputColorSpace = T.srgb;
    var sc = new T.Scene();
    sc.add(new T.Hemi(0xcfdcff, 0x1a2140, 1.0));
    var key = new T.Dir(0xfff2e2, 2.6); key.position.set(2.6, 4, 4.2); sc.add(key);
    var rim = new T.Dir(0x62e0ff, 1.8); rim.position.set(-3.5, 2.6, -3); sc.add(rim);
    var fill = new T.Dir(0xc8ff3a, .55); fill.position.set(-3, 1, 3); sc.add(fill);
    var cam = new T.Camera(24, 1, .1, 60);
    var holder = new T.Group(); sc.add(holder);
    var disc = new T.Mesh(new T.Cyl(.7, .74, .04, 56), new T.Std({ color: 0x141c3a, roughness: .6, metalness: .1 })); disc.position.y = -.02; sc.add(disc);
    var ring = new T.Mesh(new T.Cyl(.74, .74, .045, 56, 1, true), new T.Basic({ color: 0xc8ff3a })); ring.position.y = -.02; sc.add(ring);
    S = { T: T, r: r, sc: sc, cam: cam, holder: holder, disc: disc, ring: ring, rig: null, fans: null, ghost: null, hover: null, need: true, dirty: true, w: 0, h: 0, yaw: -.32 };
    if (window.ResizeObserver) new ResizeObserver(function () { sizeStage(); }).observe($("edStage")); else addEventListener("resize", sizeStage);
    var st = $("edStage");
    st.addEventListener("pointermove", onMove); st.addEventListener("pointerleave", function () { setHover(null); });
    st.addEventListener("click", onClick);
    return true;
  }
  function sizeStage() {
    var st = $("edStage"), w = st.clientWidth, h = st.clientHeight;
    if (!w || !h) return;
    if (S) { S.w = w; S.h = h; S.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); S.r.setSize(w, h, false); S.cam.aspect = w / h; S.cam.updateProjectionMatrix(); frameCamera(); S.need = true; }
    if (tab === "crest") drawCrest();
    layoutHot();
    pump();
  }
  function frameCamera() {
    if (!S) return;
    var asp = S.cam.aspect, fans = tab === "fans";
    var hgt = fans ? 2.5 : 2.3, wid = fans ? 3.4 : 1.3;                 /* hauteur / largeur à cadrer (m) */
    var fov = S.cam.fov * Math.PI / 180, dist = Math.max(hgt / 2 / Math.tan(fov / 2), wid / 2 / (Math.tan(fov / 2) * asp)) * 1.05;
    var cy = fans ? 1.0 : .88;
    S.cam.position.set(0, cy + .18, dist); S.cam.lookAt(0, cy, 0); S.cam.updateProjectionMatrix(); S.cam.updateMatrixWorld(true);
  }
  function disposeTree(o) {
    if (!o) return;
    o.traverse(function (n) { if (n.geometry && n.geometry.dispose) n.geometry.dispose(); if (n.material && n.material !== S.T.mats.vertex) { if (n.material.map && n.material.map.dispose) n.material.map.dispose(); if (n.material.dispose) n.material.dispose(); } });
  }
  function clearContent() {
    if (S.rig) { S.holder.remove(S.rig.root); disposeTree(S.rig.root); S.rig = null; }
    if (S.fans) { S.holder.remove(S.fans.root); disposeTree(S.fans.root); S.fans = null; }
    S.ghost = null; S.hover = null;
  }
  function clubFor() {
    var d = draft, nm = (d.short || autoShort(d.name) || "ARC").toUpperCase();
    return { kit: d.kit, gk: { shirt: d.gk.shirt, shorts: d.gk.shorts, socks: d.gk.socks || d.gk.shirt }, crest: "custom", cust: Object.assign({}, d.crest), short: nm, players: [["KEEPER", 1], [nm, 9], [nm, 9], [nm, 9], [nm, 9]] };
  }
  function buildPlayer() {
    var T = S.T, keeper = tab === "keeper";
    var rig = new T.Rig(clubFor(), keeper ? 0 : 1, keeper ? 0 : 4);
    var snap = new Float32Array(32); snap[3] = Math.PI / 2 - S.yaw; snap[9] = 1;
    rig.update(snap, 0, 0, 0, true);
    if (keeper) {            /* position "prêt à plonger" */
      rig.shL.rotation.z = .55; rig.shR.rotation.z = -.55; rig.elL.rotation.x = -.5; rig.elR.rotation.x = -.5;
      rig.hips.position.y -= .05; rig.kneeL.rotation.x = .2; rig.kneeR.rotation.x = .2; rig.hipL.rotation.x = -.1; rig.hipR.rotation.x = -.1;
    }
    S.holder.add(rig.root); S.rig = rig; S.holder.rotation.y = 0;
    rig.root.updateMatrixWorld(true);
    S.zones = EL[keeper ? "keeper" : "player"]; S.anch = ANCH[keeper ? "keeper" : "player"]; S.yawN = S.yaw;
  }
  function buildFans() {
    var T = S.T, root = new T.Group(), f = draft.fans;
    var skins = ["#e0ac86", "#9c6a43", "#f1c7a5"], hairs = ["#2e1d12", "#c9a25a", "#111111"];
    var M = { c1: [], c2: [], pants: [] };
    function mat(col, key) { var m = new T.Std({ color: col, roughness: .85 }); if (key) M[key].push(m); return m; }
    function fan(x, shirtKey, armsUp, scarf, i) {
      var g = new T.Group(); g.position.x = x; root.add(g);
      var shirt = mat(f[shirtKey], shirtKey), pants = mat(f.pants, "pants"), skin = mat(skins[i]), hair = mat(hairs[i]);
      var legs = new T.Mesh(new T.Box(.34, .78, .2), pants); legs.position.y = .39; g.add(legs);
      var torso = new T.Mesh(new T.Box(.46, .56, .25), shirt); torso.position.y = 1.04; g.add(torso);
      var head = new T.Mesh(new T.Ico(.118, 2), skin); head.position.y = 1.46; g.add(head);
      var cap = new T.Mesh(new T.Sphere(.126, 12, 6, 0, Math.PI * 2, 0, Math.PI * .5), hair); cap.position.set(0, 1.47, -.012); g.add(cap);
      [1, -1].forEach(function (s) {
        var piv = new T.Group(); piv.position.set(s * .28, 1.27, 0); g.add(piv);
        var a = new T.Mesh(new T.Box(.1, .42, .11), shirt); a.position.y = -.21; piv.add(a);
        var h = new T.Mesh(new T.Box(.09, .12, .1), skin); h.position.y = -.48; piv.add(h);
        piv.rotation.z = armsUp ? s * (Math.PI - .22 - (i === 2 ? .35 : 0)) : s * .12;
      });
      if (scarf) {
        for (var k = 0; k < 8; k++) { var seg = new T.Mesh(new T.Box(.66 / 8, .12, .02), mat(f[k % 2 ? "c1" : "c2"], k % 2 ? "c1" : "c2")); seg.position.set(-.33 + (k + .5) * .66 / 8, 1.84, .03); g.add(seg); }
      }
    }
    fan(-.98, "c1", false, false, 0); fan(0, "c1", true, true, 1); fan(.98, "c2", true, false, 2);
    S.holder.add(root); S.fans = { root: root, M: M };
    S.zones = null; S.anch = ANCH.fans;
    root.updateMatrixWorld(true);
    var Z = function (x, y, z, rx, ry, rz) { return [x, y, z, rx, ry, rz]; };
    S.fz = { shirt: [Z(-.98, 1.04, 0, .26, .3, .15), Z(0, 1.04, 0, .26, .3, .15), Z(-.7, 1.02, 0, .07, .23, .08), Z(-1.26, 1.02, 0, .07, .23, .08)],
      accent: [Z(.98, 1.04, 0, .26, .3, .15), Z(0, 1.84, .03, .36, .09, .08), Z(.98, 1.7, 0, .42, .35, .12)],
      pants: [Z(-.98, .39, 0, .19, .4, .13), Z(0, .39, 0, .19, .4, .13), Z(.98, .39, 0, .19, .4, .13)] };
    S.zones = S.fz;
  }
  function applyFansColors() {
    if (!S || !S.fans) return;
    var f = draft.fans, M = S.fans.M;
    M.c1.forEach(function (m) { m.color.set(f.c1); }); M.c2.forEach(function (m) { m.color.set(f.c2); }); M.pants.forEach(function (m) { m.color.set(f.pants); });
  }
  function rebuild() {
    if (!ensure3D()) return;
    clearContent();
    if (tab === "fans") buildFans(); else if (tab === "player" || tab === "keeper") buildPlayer();
    S.disc.visible = S.ring.visible = true;
    frameCamera(); makeGhost(); setGhost(zone, hoverZ);
    layoutHot(); S.need = true; pump();
  }

  /* ---------- Sélection par rayon : ellipsoïdes ---------- */
  var hoverZ = null;
  function rayEl(o, d, e) {
    var ox = (o[0] - e[0]) / e[3], oy = (o[1] - e[1]) / e[4], oz = (o[2] - e[2]) / e[5], dx = d[0] / e[3], dy = d[1] / e[4], dz = d[2] / e[5];
    var a = dx * dx + dy * dy + dz * dz, b = 2 * (ox * dx + oy * dy + oz * dz), c = ox * ox + oy * oy + oz * oz - 1, disc = b * b - 4 * a * c;
    if (disc < 0) return Infinity;
    var s = Math.sqrt(disc), t0 = (-b - s) / (2 * a); return t0 > 0 ? t0 : (-b + s) / (2 * a);
  }
  function pick(ev) {
    if (!S || !S.zones) return null;
    var st = $("edStage"), rc = st.getBoundingClientRect();
    var nx = (ev.clientX - rc.left) / rc.width * 2 - 1, ny = -((ev.clientY - rc.top) / rc.height * 2 - 1);
    var T = S.T, p = new T.Vec3(nx, ny, .5).unproject(S.cam), o = S.cam.position, d = [p.x - o.x, p.y - o.y, p.z - o.z];
    var l = Math.hypot(d[0], d[1], d[2]); d = [d[0] / l, d[1] / l, d[2] / l];
    var oo = [o.x, o.y, o.z];
    if (tab !== "fans") {            /* repère du personnage : rotation inverse autour de Y */
      var c = Math.cos(S.yawN), s = Math.sin(S.yawN);
      var rot = function (v) { return [c * v[0] - s * v[2], v[1], s * v[0] + c * v[2]]; };
      /* root.rotation.y = π/2 - facing = yaw  → monde = Ry(yaw)·local ; local = Ry(-yaw)·monde */
      oo = rot(oo); d = rot(d);
    }
    var best = null, bt = Infinity;
    for (var z in S.zones) S.zones[z].forEach(function (e) { var tt = rayEl(oo, d, e); if (tt < bt) { bt = tt; best = z; } });
    return best;
  }
  function onMove(ev) { if (tab === "crest") { setHoverCrest(ev); return; } var z = pick(ev); setHover(z); $("edStage").style.cursor = z ? "pointer" : "default"; }
  function onClick(ev) {
    var z = tab === "crest" ? crestZone(ev) : pick(ev);
    if (z) selectZone(z);
  }
  function setHover(z) { if (z === hoverZ) return; hoverZ = z; setGhost(zone, z); }
  function makeGhost() {
    if (!S) return;
    var T = S.T, g = new T.Group(), zs = S.zones || {};
    S.gm = new T.Basic({ color: 0xc8ff3a, transparent: true, opacity: .28, depthWrite: false, blending: 2 });
    S.ghosts = {};
    for (var z in zs) {
      var gz = new T.Group();
      zs[z].forEach(function (e) { var m = new T.Mesh(new T.Sphere(1, 20, 14), S.gm); m.position.set(e[0], e[1], e[2]); m.scale.set(e[3] * 1.04, e[4] * 1.03, e[5] * 1.15); gz.add(m); });
      gz.visible = false; g.add(gz); S.ghosts[z] = gz;
    }
    (S.rig ? S.rig.root : S.fans.root).add(g); S.ghost = g;
  }
  function setGhost(sel, hov) {
    if (!S || !S.ghosts) return;
    for (var z in S.ghosts) S.ghosts[z].visible = (z === sel || z === hov) && tab !== "crest";
    S.need = true; pump();
  }

  /* ---------- Blason (2D) ---------- */
  function crestCust() { var c = Object.assign({}, draft.crest); c.letter = (draft.short || autoShort(draft.name) || "AL"); return c; }
  function drawCrest() {
    var cv = $("edCrest"), g = cv.getContext("2d"), W = cv.width;
    g.clearRect(0, 0, W, W);
    var n = 400, cx = W / 2, cy = W / 2 + 6, c = crestCust();
    g.save(); g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 30; g.shadowOffsetY = 14; FFCrest.draw(g, c, cx, cy, n); g.fillStyle = c.c1; g.fill(); g.restore();
    FFCrest.draw(g, c, cx, cy, n);
    g.lineJoin = "round"; g.lineWidth = n * .05; g.strokeStyle = "#ffffff"; g.stroke(); g.lineWidth = n * .016; g.strokeStyle = "rgba(0,0,0,.55)"; g.stroke();
    /* surbrillance de la zone choisie */
    var sel = zone; if (tab === "crest" && sel) {
      g.save(); FFCrest.draw(g, c, cx, cy, n); g.clip(); g.globalAlpha = .0; g.restore();
    }
    var rc = cv.getBoundingClientRect(), s = Math.min(rc.width, rc.height) / W;
    crestUi.s = s || 1; crestUi.ox = (rc.width - W * s) / 2; crestUi.oy = (rc.height - W * s) / 2;
  }
  function crestUnit(ev) {
    var cv = $("edCrest"), rc = cv.getBoundingClientRect(), W = cv.width, s = Math.min(rc.width, rc.height) / W;
    var ox = (rc.width - W * s) / 2, oy = (rc.height - W * s) / 2, px = (ev.clientX - rc.left - ox) / s, py = (ev.clientY - rc.top - oy) / s;
    return [(px - W / 2) / 400, (py - (W / 2 + 6)) / 400];
  }
  function crestZone(ev) { var u = crestUnit(ev); return FFCrest.hit(draft.crest, u[0], u[1]); }
  function setHoverCrest(ev) { var z = crestZone(ev); $("edStage").style.cursor = z ? "pointer" : "default"; }

  /* ---------- Liste des zones (à côté du rendu, pas dessus) ---------- */
  var zonesKey = "";
  function layoutHot() {
    var host = $("edZones"); if (!host || !open) return;
    var list = [];
    if (tab === "crest") {
      ["base", "emblem", "band"].forEach(function (z) {
        if (z === "emblem" && draft.crest.emblem === "none") return; if (z === "band" && draft.crest.band === "none") return;
        list.push(z);
      });
    } else if (S && S.anch) { for (var z in S.anch) list.push(z); }
    var html = "", key = tab + "|" + zone + "|" + FFI.lang;
    list.forEach(function (z) {
      var c = getColor(z, 1); key += "|" + z + ":" + c;
      html += '<button type="button" class="zn' + (z === zone ? " on" : "") + '" data-z="' + z + '"><i style="background:' + (c || "transparent") + '"></i><span>' + esc(ZN[z][t(0, 1)]) + '</span></button>';
    });
    if (key === zonesKey) return;
    zonesKey = key; host.innerHTML = html;
  }

  /* ---------- Inspecteur ---------- */
  function pal(cur) {
    var h = '<div class="pal">';
    PALETTE.forEach(function (c) { h += '<button type="button" data-c="' + c + '" style="background:' + c + '" class="' + (c.toLowerCase() === String(cur).toLowerCase() ? "on" : "") + '" aria-label="' + c + '"></button>'; });
    return h + "</div>";
  }
  function getColor(z, which) {
    var d = draft;
    if (tab === "player") return { shirt: which === 2 ? d.kit.shirt2 : d.kit.shirt, shorts: d.kit.shorts, socks: d.kit.socks, trim: d.kit.trim }[z];
    if (tab === "keeper") return d.gk[z];
    if (tab === "fans") return { shirt: d.fans.c1, accent: d.fans.c2, pants: d.fans.pants }[z];
    return { base: d.crest.c1, emblem: d.crest.c2, band: d.crest.c3 }[z];
  }
  function setColor(z, which, hex) {
    var d = draft;
    if (tab === "player") {
      if (z === "shirt") { if (which === 2) d.kit.shirt2 = hex; else { if (d.kit.socks === d.kit.shirt) d.kit.socks = hex; d.kit.shirt = hex; } if (d.fans.auto) fansFromKit(d); }
      else d.kit[z] = hex;
    } else if (tab === "keeper") { if (z === "shirt" && d.gk.socks === d.gk.shirt) d.gk.socks = hex; d.gk[z] = hex; }
    else if (tab === "fans") { d.fans.auto = false; d.fans[{ shirt: "c1", accent: "c2", pants: "pants" }[z]] = hex; }
    else d.crest[{ base: "c1", emblem: "c2", band: "c3" }[z]] = hex;
    changed();
  }
  var rebuildQ = 0;
  function changed(soft) {
    if (tab === "fans") { applyFansColors(); S.need = true; pump(); }
    else if (tab === "crest") { drawCrest(); }
    else if (!rebuildQ) { rebuildQ = requestAnimationFrame(function () { rebuildQ = 0; rebuild(); }); }
    if (!soft) { var ic = document.querySelector("#edInsp"); }
    $("teErr").textContent = "";
  }
  function renderInsp() {
    var el = $("edInsp"), z = zone, h = "", name = ZN[z][t(0, 1)], d = draft;
    h += "<h3>" + esc(name) + '</h3><p class="sub">' + t("Choisis une couleur dans la palette.", "Pick a colour from the palette.") + "</p>";
    if (tab === "player" && z === "shirt") {
      h += "<h4>" + t("Couleur principale", "Main colour") + "</h4>" + pal(d.kit.shirt);
      h += "<h4>" + t("Motif", "Pattern") + '</h4><div class="pick pat" id="pickPat"></div>';
      if (d.kit.pattern !== "plain") h += "<h4>" + t("Couleur du motif", "Pattern colour") + '</h4><div data-which="2">' + pal(d.kit.shirt2) + "</div>";
    } else if (tab === "fans") {
      h += pal(getColor(z));
      h += '<h4>' + t("Synchronisation", "Sync") + '</h4><button class="btn small-btn" id="fanSync" type="button">' + (d.fans.auto ? "✔ " : "") + t("Suivre les couleurs du maillot", "Follow the shirt colours") + "</button>";
      h += '<p class="sub" style="margin-top:8px">' + t("Les écharpes et 1 supporter sur 5 portent la 2e couleur. Les supporters apparaissent dans les tribunes pendant le match.", "Scarves and about 1 in 5 fans wear the second colour. They fill the stands during the match.") + "</p>";
    } else if (tab === "crest") {
      if (z === "base") { h += "<h4>" + t("Forme", "Shape") + '</h4><div class="pick" id="pickShape"></div>'; }
      if (z === "emblem") { h += "<h4>" + t("Symbole", "Symbol") + '</h4><div class="pick" id="pickEmb"></div>'; }
      if (z === "band") { h += "<h4>" + t("Style du bandeau", "Band style") + '</h4><div class="pick" id="pickBand"></div>'; }
      h += "<h4>" + t("Couleur", "Colour") + "</h4>" + pal(getColor(z));
    } else h += pal(getColor(z));
    el.innerHTML = h;
    var fill = function (id, list, kind, cur, cb) {
      var host = $(id); if (!host) return;
      list.forEach(function (it) {
        var b = document.createElement("button"); b.type = "button"; b.dataset.v = it[0]; if (it[0] === cur) b.className = "on";
        b.appendChild(cb(it)); var s = document.createElement("span"); s.textContent = t(it[1], it[2]); b.appendChild(s); host.appendChild(b);
      });
    };
    fill("pickPat", PATTERNS, "pat", d.kit.pattern, function (it) { return FFDRAW.kit(Object.assign({}, d.kit, { pattern: it[0] }), 110, 9); });
    var cc = crestCust(); cc.c1 = d.crest.c1; cc.c2 = d.crest.c2; cc.c3 = d.crest.c3;
    fill("pickShape", FFCrest.SHAPES, "shape", d.crest.shape, function (it) { return FFCrest.thumb("shape", it[0], cc, 36); });
    fill("pickEmb", FFCrest.EMBLEMS, "emblem", d.crest.emblem, function (it) { return FFCrest.thumb("emblem", it[0], cc, 36); });
    fill("pickBand", FFCrest.BANDS, "band", d.crest.band, function (it) { return FFCrest.thumb("band", it[0], cc, 36); });
  }
  function onInsp(ev) {
    var b = ev.target.closest("button"); if (!b) return;
    var d = draft;
    if (b.dataset.c) { var which = b.closest("[data-which]") ? +b.closest("[data-which]").dataset.which : 1; setColor(zone, which, b.dataset.c); sound(); renderInsp(); return; }
    if (b.id === "fanSync") { d.fans.auto = !d.fans.auto; if (d.fans.auto) fansFromKit(d); applyFansColors(); renderInsp(); S.need = true; pump(); return; }
    if (b.dataset.v != null) {
      var p = b.parentNode.id;
      if (p === "pickPat") { d.kit.pattern = b.dataset.v; if (d.fans.auto) fansFromKit(d); changed(); }
      else if (p === "pickShape") { d.crest.shape = b.dataset.v; changed(); }
      else if (p === "pickEmb") { d.crest.emblem = b.dataset.v; changed(); layoutHot(); }
      else if (p === "pickBand") { d.crest.band = b.dataset.v; changed(); layoutHot(); }
      sound(); renderInsp();
    }
  }
  function sound() { try { var g = window.__FF__ && __FF__.game; g && g.sound && g.sound.init && g.sound.init(); g && g.sound && g.sound.ui(); } catch (e) {} }

  /* ---------- Onglets / zones ---------- */
  var DEF = { player: "shirt", keeper: "shirt", fans: "shirt", crest: "emblem" };
  function selectZone(z) {
    zone = z; renderInsp(); layoutHot(); setGhost(zone, hoverZ); sound();
    if (tab === "crest") drawCrest();
  }
  function setTab(k) {
    tab = k; zone = DEF[k];
    var tabs = $("edTabs").children; for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle("on", tabs[i].dataset.tab === k);
    var crest = k === "crest";
    $("edGL").classList.toggle("hidden", crest); $("edCrest").classList.toggle("hidden", !crest);
    $("edHint").textContent = t(HINT[k][0], HINT[k][1]);
    renderInsp();
    if (crest) { drawCrest(); layoutHot(); }
    else { rebuild(); }
  }
  function labels() {
    var tabs = $("edTabs").children;
    for (var i = 0; i < tabs.length; i++) tabs[i].textContent = t(TABS[tabs[i].dataset.tab][0], TABS[tabs[i].dataset.tab][1]);
    $("teTitle").textContent = draft && !isNew ? t("Modifier mon équipe", "Edit my team") : t("Crée ton équipe", "Create your team");
    $("teSave").querySelector("span").textContent = isNew ? t("Créer mon équipe", "Create my team") : t("Enregistrer", "Save");
    $("teCancel").querySelector("span").textContent = t("Annuler", "Cancel");
    $("teRandom").querySelector("span").textContent = t("Au hasard", "Randomize");
    $("teName").placeholder = t("ex. Étoile du Port", "e.g. Harbour Stars"); $("teMotto").placeholder = t("ex. Les Étoiles", "e.g. The Stars");
    $("edHint").textContent = t(HINT[tab][0], HINT[tab][1]);
  }

  /* ---------- Rendu à la demande (aucune boucle permanente) ---------- */
  var queued = false;
  function pump() {
    if (queued || !open) return; queued = true;
    requestAnimationFrame(function () {
      queued = false; if (!open || !S || !S.need || tab === "crest") return;
      S.need = false; S.r.render(S.sc, S.cam);
    });
  }

  /* ---------- Ouverture / validation ---------- */
  var isNew = true;
  function randomize() {
    var p = PRESETS[Math.floor(Math.random() * PRESETS.length)], d = draft, pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
    d.kit = clone(p.kit); d.kit.pattern = pick(PATTERNS)[0];
    d.gk = { shirt: p.gk, shorts: "#2a3040", socks: p.gk };
    d.crest = { shape: pick(FFCrest.SHAPES)[0], emblem: pick(FFCrest.EMBLEMS.slice(0, -1))[0], c1: p.crest.c1, c2: p.crest.c2, c3: p.crest.c3, band: pick(FFCrest.BANDS)[0] };
    d.fans = { c1: d.kit.shirt, c2: d.kit.shirt2, pants: "#14171f", auto: true }; fansFromKit(d);
    setTab(tab);
  }
  function validate() {
    var d = draft, nm = d.name.trim().replace(/\s+/g, " ");
    if (nm.length < 3) { $("teErr").textContent = t("Le nom doit faire au moins 3 caractères.", "The name needs at least 3 characters."); $("teName").focus(); return null; }
    d.name = nm; d.short = (d.short || autoShort(nm)).slice(0, 3) || "ARC"; if (d.short.length < 2) d.short += "C";
    var out = clone(d); if (out.fans.auto) { fansFromKit(out); }
    return out;
  }
  function close() {
    open = false; $("teamEd").classList.add("hidden"); if (window.FFUI) FFUI.hold = false;
    /* mémoire : le tampon de dessin WebGL de l'éditeur est libéré tant qu'il est fermé (il est redimensionné à la réouverture) */
    if (S) { clearContent(); S.need = false; S.w = S.h = 0; S.r.setSize(1, 1, false); }
    document.removeEventListener("keydown", onKey, true);
  }
  function onKey(e) { if (e.code === "Escape" && !must) { e.stopImmediatePropagation(); close(); } }
  var wired = false;
  function wire() {
    if (wired) return; wired = true;
    $("edTabs").onclick = function (e) { var b = e.target.closest("button"); if (b) { sound(); setTab(b.dataset.tab); } };
    $("edInsp").addEventListener("click", onInsp);
    $("edZones").addEventListener("click", function (e) { var b = e.target.closest(".zn"); if (b) selectZone(b.dataset.z); });
    var shortTouched = false;
    $("teName").addEventListener("input", function (e) { draft.name = e.target.value; if (!shortTouched) { draft.short = autoShort(draft.name); $("teShort").value = draft.short; } after(); });
    $("teShort").addEventListener("input", function (e) { shortTouched = true; draft.short = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3); e.target.value = draft.short; after(); });
    $("teMotto").addEventListener("input", function (e) { draft.motto = e.target.value; });
    $("teName").addEventListener("focus", function () { shortTouched = !!draft.short && draft.short !== autoShort(draft.name); });
    function after() { if (tab === "crest") drawCrest(); else if (tab !== "fans") { changed(true); } $("teErr").textContent = ""; }
    $("teRandom").onclick = function () { sound(); randomize(); };
    $("teCancel").onclick = function () { if (!must) close(); };
    $("teSave").onclick = function () { var out = validate(); if (!out) return; var cb = onDone; close(); cb && cb(out); };
    FFI.onChange(function () { if (open) { labels(); renderInsp(); layoutHot(); } });
  }
  function openEd(team, mustCreate, cb) {
    wire(); zonesKey = "";
    must = !!mustCreate; onDone = cb; isNew = !team; draft = team ? clone(team) : defaultTeam();
    if (!draft.fans) { draft.fans = { c1: "", c2: "", pants: "#14171f", auto: true }; fansFromKit(draft); }
    if (draft.fans.pants == null) draft.fans.pants = "#14171f";
    if (draft.fans.auto == null) draft.fans.auto = false;
    if (!draft.crest.band) draft.crest.band = "top";
    if (!draft.gk.socks) draft.gk.socks = draft.gk.shirt;
    $("teName").value = draft.name; $("teShort").value = draft.short; $("teMotto").value = draft.motto || "";
    $("teCancel").classList.toggle("hidden", must);
    $("teErr").textContent = "";
    open = true; if (window.FFUI) FFUI.hold = true;           /* l'éditeur est opaque : on ne dessine plus le stade derrière */
    $("teamEd").classList.remove("hidden");
    document.addEventListener("keydown", onKey, true);
    labels();
    var ok = ensure3D();
    sizeStage();
    setTab(ok ? "player" : "crest");
    requestAnimationFrame(function () { sizeStage(); });
  }
  window.FFEditor = { open: openEd, defaultTeam: defaultTeam, PALETTE: PALETTE, get isOpen() { return open; } };
})();
