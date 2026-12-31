/* Gambeta - progression : pièces, boutique, réussites, profil, réglages. */
(function () {
  "use strict";
  var S = window.FFSave, D = S.data, BUS = window.FFBUS, FFQ = window.FFQ;
  var $ = function (id) { return document.getElementById(id); };
  var lang = FFI.lang;
  var t = FFI.t;
  FFI.onChange(function (l) { lang = l; });
  var endDraw = null;
  var game = function () { return window.__FF__ && window.__FF__.game; };

  /* ---------- Catalogue de la boutique (triés par prix croissant) ---------- */
  var BALLS = [
    { id: "classic", fr: "Ballon classique", en: "Classic ball", dfr: "Le ballon de départ.", den: "The starter ball.", price: 0, color: 0xffffff, emi: 0x000000, ei: 0 },
    { id: "xmas", fr: "Ballon de Noël", en: "Christmas ball", dfr: "Rouge festif, édition Noël.", den: "Festive red, Christmas edition.", price: 200, color: 0xff4254, emi: 0x5a0610, ei: .5 },
    { id: "gold", fr: "Ballon doré", en: "Golden ball", dfr: "Un ballon de champion.", den: "A champion's ball.", price: 250, color: 0xffd23a, emi: 0x553c00, ei: .6 },
    { id: "ice", fr: "Ballon glacé", en: "Frost ball", dfr: "Bleu givré, reflets froids.", den: "Frosty blue, cold glow.", price: 300, color: 0xbfe8ff, emi: 0x1a4a6a, ei: .6 },
    { id: "neon", fr: "Ballon néon", en: "Neon ball", dfr: "Vert fluo, visible de nuit.", den: "Glow-green, easy to spot at night.", price: 350, color: 0x7dffb0, emi: 0x0a6a3a, ei: .9 },
    { id: "violet", fr: "Ballon violet", en: "Violet ball", dfr: "Reflets améthyste.", den: "Amethyst glow.", price: 350, color: 0xc9a0ff, emi: 0x3a1a6a, ei: .7 },
    { id: "magma", fr: "Ballon magma", en: "Magma ball", dfr: "Incandescent.", den: "Red-hot.", price: 450, color: 0xff8a4a, emi: 0x8a1a00, ei: .9 }
  ];
  var LIGHTS = [
    { id: "warm", fr: "Projecteurs chauds", en: "Warm floodlights", dfr: "L'éclairage d'origine.", den: "The original lighting.", price: 0, color: 0xfff0e6 },
    { id: "ice", fr: "Projecteurs glacés", en: "Ice floodlights", dfr: "Lumière blanche et froide.", den: "Cold white light.", price: 200, color: 0xcfe6ff },
    { id: "amber", fr: "Projecteurs ambre", en: "Amber floodlights", dfr: "Ambiance dorée.", den: "Golden mood.", price: 200, color: 0xffd9a0 },
    { id: "ruby", fr: "Projecteurs rubis", en: "Ruby floodlights", dfr: "Lueur rouge, édition Noël.", den: "Red glow, Christmas edition.", price: 250, color: 0xffc2c8 },
    { id: "emerald", fr: "Projecteurs émeraude", en: "Emerald floodlights", dfr: "Lueur verte.", den: "Green glow.", price: 300, color: 0xb6ffd8 },
    { id: "magenta", fr: "Projecteurs magenta", en: "Magenta floodlights", dfr: "Lueur rose électrique.", den: "Electric pink glow.", price: 300, color: 0xffc2f0 },
    { id: "violet", fr: "Projecteurs violets", en: "Violet floodlights", dfr: "Lueur améthyste.", den: "Amethyst glow.", price: 300, color: 0xdcc2ff }
  ];
  var BOOSTS = [
    { id: "coin15", fr: "Pièces ×1,5", en: "Coins ×1.5", dfr: "Permanent : +50 % de pièces par match.", den: "Permanent: +50% coins per match.", price: 800 }
  ];
  var BOOST = BOOSTS[0];
  var SHOP = [
    { kind: "ball", own: "balls", fr: "Ballons", en: "Balls", list: BALLS },
    { kind: "light", own: "lights", fr: "Éclairage", en: "Lighting", list: LIGHTS },
    { kind: "boost", own: "boosts", fr: "Bonus", en: "Boosts", list: BOOSTS }
  ];
  function section(kind) { return SHOP.filter(function (s) { return s.kind === kind; })[0]; }
  function findItem(kind, id) { var s = section(kind); return s ? s.list.filter(function (x) { return x.id === id; })[0] : null; }
  function hex(n) { return "#" + ("000000" + n.toString(16)).slice(-6); }

  /* ---------- Carrière : niveaux croissants avec les équipes ---------- */
  var LEVELS = [
    { k: "rookie", fr: "Rookie", en: "Rookie" }, { k: "easy", fr: "Easy", en: "Easy" }, { k: "normal", fr: "Normal", en: "Normal" },
    { k: "hard", fr: "Hard", en: "Hard" }, { k: "pro", fr: "Pro", en: "Pro" }, { k: "legend", fr: "Legend", en: "Legend" }
  ];
  var C = {
    active: function () { return D.settings.mode === "career"; },
    opps: function (you) { var a = []; for (var i = 0; i < 6; i++) if (i !== you) a.push(i); return a; },
    stageOf: function (opp, you) { var i = C.opps(you).indexOf(opp); return i === 4 && D.career.stage >= 5 ? 5 : i; },
    oppAt: function (stage, you) { return C.opps(you)[Math.min(stage, 4)]; },
    level: function (st) { return LEVELS[Math.max(0, Math.min(5, st))]; },
    stars: function (st) { var n = Math.max(0, Math.min(5, st)) + 1, o = ""; for (var i = 0; i < 6; i++) o += i < n ? "★" : "☆"; return o; }
  };

  /* ---------- Réussites ---------- */
  var ACH = [
    { id: "firstGoal", ico: "⚽", fr: ["Premier but", "Marque un but en match."], en: ["First goal", "Score a goal in a match."], r: 30, f: function (c) { return c.gf >= 1; } },
    { id: "firstWin", ico: "🏆", fr: ["Première victoire", "Gagne un match."], en: ["First win", "Win a match."], r: 50, f: function (c) { return c.win; } },
    { id: "wins5", ico: "🔥", fr: ["Série de 5", "Gagne 5 matchs au total."], en: ["Five wins", "Win 5 matches overall."], r: 100, f: function () { return D.stats.wins >= 5; } },
    { id: "wins25", ico: "👑", fr: ["Roi du stade", "Gagne 25 matchs au total."], en: ["King of the stadium", "Win 25 matches overall."], r: 400, f: function () { return D.stats.wins >= 25; } },
    { id: "hat", ico: "🎩", fr: ["Coup du chapeau", "Marque 3 buts avec le même joueur."], en: ["Hat-trick", "Score 3 goals with one player."], r: 120, f: function (c) { return c.maxPlayerGoals >= 3; } },
    { id: "clean", ico: "🧤", fr: ["Mur infranchissable", "Gagne sans encaisser de but."], en: ["Clean sheet", "Win without conceding."], r: 80, f: function (c) { return c.win && c.ga === 0; } },
    { id: "margin4", ico: "💥", fr: ["Carton plein", "Gagne avec 4 buts d'écart."], en: ["Thrashing", "Win by 4 goals or more."], r: 120, f: function (c) { return c.win && c.gf - c.ga >= 4; } },
    { id: "comeback", ico: "🚀", fr: ["Remontada", "Gagne après avoir été mené de 2 buts."], en: ["Comeback", "Win after trailing by 2."], r: 200, f: function (c) { return c.win && c.maxDeficit >= 2; } },
    { id: "pens", ico: "🎯", fr: ["Sang-froid", "Gagne aux tirs au but."], en: ["Ice cold", "Win a penalty shootout."], r: 150, f: function (c) { return c.win && c.shootout; } },
    { id: "keeper", ico: "🦸", fr: ["Gardien en feu", "Fais 5 arrêts dans un match."], en: ["Keeper on fire", "Make 5 saves in a match."], r: 80, f: function (c) { return c.saves >= 5; } },
    { id: "passer", ico: "🎼", fr: ["Chef d'orchestre", "Réussis 25 passes dans un match."], en: ["Playmaker", "Complete 25 passes in a match."], r: 80, f: function (c) { return c.passes >= 25; } },
    { id: "tackler", ico: "🛡️", fr: ["Défenseur de fer", "Réussis 8 tacles dans un match."], en: ["Iron defender", "Make 8 tackles in a match."], r: 80, f: function (c) { return c.tackles >= 8; } },
    { id: "poss", ico: "🕰️", fr: ["Domination", "Garde 65 % de possession."], en: ["Domination", "Hold 65% possession."], r: 80, f: function (c) { return c.poss >= 65; } },
    { id: "sniper", ico: "🔭", fr: ["Tireur d'élite", "Cadre tous tes tirs (3 minimum)."], en: ["Sharpshooter", "Hit the target with every shot (min. 3)."], r: 100, f: function (c) { return c.shots >= 3 && c.sot === c.shots; } },
    { id: "fair", ico: "🤝", fr: ["Fair-play", "Gagne sans faire de faute."], en: ["Fair play", "Win without a foul."], r: 100, f: function (c) { return c.win && c.fouls === 0; } },
    { id: "hard", ico: "💪", fr: ["Défi relevé", "Gagne en difficulté Hard."], en: ["Challenge accepted", "Win on Hard difficulty."], r: 200, f: function (c) { return c.win && (c.diff === "hard" || c.diff === "pro" || c.diff === "legend"); } },
    { id: "career3", ico: "🪜", fr: ["À mi-parcours", "Franchis 3 étapes de la Carrière."], en: ["Halfway there", "Clear 3 Career stages."], r: 150, f: function () { return D.career.stage >= 3; } },
    { id: "career6", ico: "🌟", fr: ["Champion", "Termine la Carrière (6 étapes)."], en: ["Champion", "Finish the Career (6 stages)."], r: 500, f: function () { return D.career.stage >= 6; } },
    { id: "goals25", ico: "🥅", fr: ["Buteur", "Marque 25 buts au total."], en: ["Goal machine", "Score 25 goals overall."], r: 250, f: function () { return D.stats.goals >= 25; } },
    { id: "shopper", ico: "🛍️", fr: ["Premier achat", "Achète un article en boutique."], en: ["First purchase", "Buy an item in the shop."], r: 40, f: function () { return purchases() > 0; } },
    { id: "founder", ico: "🛡️", fr: ["Fondateur", "Crée ton propre club."], en: ["Founder", "Create your own club."], r: 50, f: function () { return !!D.team; } },
    { id: "nomad", ico: "📱", fr: ["Joueur nomade", "Termine un match sur mobile."], en: ["On the go", "Finish a match on a touch device."], r: 60, f: function (c) { return c.touch; } }
  ];

  /* ---------- Utilitaires ---------- */
  function has(list, id) { return list.indexOf(id) >= 0; }
  /* nombre d'articles achetés (les articles de départ, à 0 pièce, ne comptent pas) */
  function purchases() {
    var n = 0;
    SHOP.forEach(function (s) { s.list.forEach(function (it) { if (it.price > 0 && has(D.owned[s.own], it.id)) n++; }); });
    return n;
  }
  function toast(html, cls) {
    var box = $("toasts");
    if (!box) return;
    var d = document.createElement("div");
    d.className = "toast " + (cls || "");
    d.innerHTML = html;
    box.appendChild(d);
    setTimeout(function () { d.classList.add("out"); }, 3600);
    setTimeout(function () { d.remove(); }, 4200);
  }
  function addCoins(n) { D.coins += n; if (n > 0) D.stats.coinsEarned += n; refreshCoins(); }
  function refreshCoins() {
    var els = document.querySelectorAll(".coins-val");
    for (var i = 0; i < els.length; i++) els[i].textContent = D.coins;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function applyCosmetics() {
    var g = game(); if (!g) return;
    var b = BALLS.filter(function (x) { return x.id === D.equipped.ball; })[0] || BALLS[0];
    var m = g.view.ball.material;
    try { m.color.setHex(b.color); if (m.emissive) { m.emissive.setHex(b.emi); m.emissiveIntensity = b.ei; } } catch (e) {}
    var l = LIGHTS.filter(function (x) { return x.id === D.equipped.light; })[0] || LIGHTS[0];
    for (var i = 0; i < g.view.floods.length; i++) g.view.floods[i].color.setHex(l.color);
  }

  /* ---------- Achievements ---------- */
  function checkAch(ctx) {
    var gained = 0;
    ACH.forEach(function (a) {
      if (D.ach[a.id]) return;
      var ok = false;
      try { ok = a.f(ctx || {}); } catch (e) {}
      if (!ok) return;
      D.ach[a.id] = Date.now();
      D.coins += a.r; D.stats.coinsEarned += a.r; gained += a.r;
      var txt = a[lang];
      toast('<b>' + a.ico + ' ' + t("Réussite débloquée", "Achievement unlocked") + '</b><span>' + esc(txt[0]) + ' · +' + a.r + ' 🪙</span>', "gold");
    });
    return gained;
  }

  /* ---------- Suivi de match ---------- */
  var live = null;
  BUS.on("start", function (cfg, mode, g) {
    live = mode === "human" ? { gf: 0, ga: 0, maxDeficit: 0, career: C.active() ? { stage: C.stageOf(cfg.clubs[1], cfg.clubs[0]) } : null } : null;
    applyCosmetics();
    if (mode === "human") {
      D.settings.you = cfg.clubs[0]; D.settings.opp = cfg.clubs[1];
      D.settings.half = g.opts.half; D.settings.diff = g.opts.diff; D.settings.cam = g.camMode;
      S.persist();
    }
  });
  BUS.on("events", function (evs, m, mode) {
    if (!live) return;
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i];
      if (e.t === "goal") {
        if (e.team === 0) live.gf++; else live.ga++;
        live.maxDeficit = Math.max(live.maxDeficit, live.ga - live.gf);
      }
    }
  });
  BUS.on("end", function (m, mode, opts, cfg) {
    if (mode !== "human" || !live) return;
    var s = m.summary(), win = s.winner === 0, draw = s.winner < 0, gf = s.score[0], ga = s.score[1];
    var maxPG = 0;
    m.players.forEach(function (p) { if (p.team.idx === 0) maxPG = Math.max(maxPG, p.st.goals); });
    var dk = (cfg && cfg.diff && cfg.diff[0]) || opts.diff;
    var diffMul = { rookie: .6, easy: .8, normal: 1, hard: 1.5, pro: 1.9, legend: 2.5 }[dk] || 1;
    var base = win ? 120 : draw ? 60 : 30;
    var perGoal = gf * 25 + (ga === 0 ? 20 : 0);
    var boost = has(D.owned.boosts, BOOST.id) ? 1.5 : 1;
    var gain = Math.round((base + perGoal) * diffMul * boost);
    var st = D.stats;
    st.matches++; if (win) st.wins++; else if (draw) st.draws++; else st.losses++;
    st.goals += gf; st.conceded += ga; st.shots += s.shots[0]; st.sot += s.shotsOnTarget[0];
    st.passes += s.passesCompleted[0]; st.tackles += s.tackles[0]; st.saves += s.saves[0];
    if (ga === 0) st.cleanSheets++;
    if (win && (dk === "hard" || dk === "pro" || dk === "legend")) st.hardWins++;
    if (win && s.shootout) st.shootoutWins++;
    if (win) st.bestMargin = Math.max(st.bestMargin, gf - ga);
    if (FFQ.touch) st.touchMatches++;
    var careerMsg = "", careerKind = 0, careerStage = 0;
    if (live.career && win && live.career.stage === D.career.stage && D.career.stage < 6) {
      D.career.stage++;
      careerKind = D.career.stage >= 6 ? 1 : 2; careerStage = D.career.stage;
    }
    addCoins(gain);
    var bonus = checkAch({
      win: win, gf: gf, ga: ga, shootout: !!s.shootout, maxPlayerGoals: maxPG, maxDeficit: live.maxDeficit,
      saves: s.saves[0], passes: s.passesCompleted[0], tackles: s.tackles[0], poss: s.possession[0],
      shots: s.shots[0], sot: s.shotsOnTarget[0], fouls: s.fouls[0], diff: dk, touch: FFQ.touch
    });
    D.last = { gf: gf, ga: ga, gain: gain + bonus, t: Date.now() };
    S.persist();
    refreshCoins();
    var el = $("endRewards");
    endDraw = function () {
      if (!el) return;
      careerMsg = careerKind === 1 ? t("🏆 Carrière terminée !", "🏆 Career complete!") : careerKind === 2 ? t("Étape suivante débloquée : ", "Next stage unlocked: ") + (careerStage + 1) + " / 6" : "";
      el.innerHTML = '<b>🪙 +' + (gain + bonus) + '</b> <span>' + t("pièces", "coins") + '</span>' +
        (bonus ? ' <em>(' + t("dont ", "incl. ") + bonus + ' ' + t("de réussites", "from achievements") + ')</em>' : '') +
        (careerMsg ? '<div class="careerMsg">' + careerMsg + '</div>' : '') + ' <button id="btnEndShop" class="btn small-btn">' + t("Boutique", "Shop") + '</button>';
      var b = $("btnEndShop"); if (b) b.onclick = function () { openMeta("shop"); };
    };
    endDraw();
    live = null;
  });
  function clubNames() { return getClubNames(); }
  BUS.on("select", function (g) {
    var grid = $("clubGrid"); if (!grid) return;
    var career = C.active(), names = clubNames(), you = 0;
    g.you = 0; if (g.pickTab !== 1) g.setTab(1);
    if (career) {
      var nextS = Math.min(D.career.stage, 5);
      if (g.opp === you || C.stageOf(g.opp, you) > D.career.stage || !g._cInit) { g._cInit = 1; g.opp = C.oppAt(nextS, you); setTimeout(function () { g.refreshSelect(); }, 0); }
    } else if (g.opp === you) { g.opp = 1; setTimeout(function () { g.refreshSelect(); }, 0); }
    var oppStage = career ? C.stageOf(g.opp, you) : -1;
    for (var i = 0; i < grid.children.length; i++) {
      var c = grid.children[i], idx = +c.dataset.i, tag = c.querySelector(".tag"), txt = c.children[1];
      var lvl = c.querySelector(".lvl");
      if (!lvl) { lvl = document.createElement("span"); lvl.className = "lvl"; txt.appendChild(lvl); }
      c.classList.remove("locked", "next", "beaten"); tag.classList.remove("next"); lvl.textContent = "";
      if (idx === 0) continue;
      if (career) {
        var st = C.stageOf(idx, you), lv = C.level(st);
        lvl.textContent = t("Étape ", "Stage ") + (st + 1) + " · " + lv.en + "  " + C.stars(st);
        if (st > D.career.stage) { c.classList.add("locked"); tag.textContent = "🔒"; }
        else if (idx === g.opp) tag.textContent = t("ADVERSAIRE", "OPPONENT");
        else if (st === Math.min(D.career.stage, 5)) { c.classList.add("next"); tag.classList.add("next"); tag.textContent = t("▶ PROCHAIN", "▶ NEXT"); }
        else { c.classList.add("beaten"); tag.textContent = t("✔ BATTU", "✔ BEATEN"); }
      } else tag.textContent = idx === g.opp ? t("ADVERSAIRE", "OPPONENT") : "";
    }
    var lvKey = career ? C.level(oppStage).k : g.opts.diff, lvName = (LEVELS.filter(function (l) { return l.k === lvKey; })[0] || LEVELS[2]).en;
    var help = $("selHelp");
    if (career) help.innerHTML = t("Ton adversaire : ", "Your opponent: ") + "<b>" + names[g.opp] + "</b>" + "<small>" + t("Carrière : étape ", "Career: stage ") + (oppStage + 1) + "/6 · " + t("niveau ", "level ") + lvName + ". " + t("Gagne pour débloquer l'étape suivante, plus difficile. Tu peux aussi rejouer une étape déjà battue.", "Win to unlock the next, harder stage. You can also replay a beaten stage.") + "</small>";
    else help.innerHTML = t("Choisis <b>ton adversaire</b>", "Choose <b>your opponent</b>") + "<small>" + t("Match amical · difficulté : ", "Friendly match · difficulty: ") + lvName + "</small>";
    $("btnKick").querySelector("span").textContent = t("Coup d'envoi", "Kick off");
    $("btnBack").querySelector("span").textContent = t("Retour", "Back");
    $("matchup").innerHTML = "<span>" + names[you] + "</span> vs <b>" + names[g.opp] + "</b><em>" + g.opts.half + " min · " + lvName + (career ? " · " + t("étape ", "stage ") + (oppStage + 1) + "/6" : "") + "</em>";
    var h2 = document.querySelector(".select-wrap h2"); if (h2) h2.textContent = t("Prochain match", "Next match");
    renderMyTeam();
    updateTitle();
  });

  /* Interface attendue par game.js : tous les clubs sont jouables, seule la carrière verrouille des adversaires. */
  window.FFMETA = {
    ownsClub: function () { return true; },
    clubLocked: function () { openMeta("shop"); },
    matchDiff: function (d) { var g = game(); return C.active() ? C.level(C.stageOf(g.opp, g.you)).k : d; },
    oppLocked: function (i) { var g = game(); return C.active() && i !== g.you && C.stageOf(i, g.you) > D.career.stage; },
    oppBlocked: function (i) { var g = game(); toast(t("🔒 Bats d'abord l'adversaire de l'étape ", "🔒 Beat the stage ") + (C.stageOf(i, g.you)) + t(".", " opponent first."), "bad"); }
  };

  var CLUB_NAMES = null;
  function getClubNames() {
    if (CLUB_NAMES) return CLUB_NAMES;
    var grid = $("clubGrid"), arr = [];
    for (var i = 0; i < grid.children.length; i++) arr.push(grid.children[i].querySelector("b").textContent);
    return (CLUB_NAMES = arr);
  }

  /* ---------- Boutique ---------- */
  var SHOP_CSS =
    ".shop-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:2px 0 4px;padding:10px 12px;border-radius:12px;background:#ffffff0b;border:1px solid rgba(160,185,255,.18)}" +
    ".shop-top b{font-size:15px}.shop-top small{color:var(--dim);flex:1;min-width:160px}" +
    ".shop-top .track{flex:0 0 120px}.shop-top .fill{background:linear-gradient(90deg,var(--gold),var(--green))}" +
    ".shop-sec{display:flex;align-items:baseline;justify-content:space-between;margin:18px 0 8px}" +
    ".shop-sec h4{margin:0!important}.shop-sec span{font-size:12px;font-weight:800;color:var(--dim);letter-spacing:.08em}" +
    ".shop-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}" +
    ".shop-card{display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:13px;background:#ffffff0b;border:1.5px solid rgba(160,185,255,.16);transition:border-color .15s,background .15s}" +
    ".shop-card.eq{border-color:var(--green);background:#3ddc8412}" +
    ".shop-card .sw{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:20px;background:radial-gradient(circle at 35% 30%,#fffc,var(--c) 58%);box-shadow:0 0 16px -2px var(--c),inset 0 -4px 8px #0005}" +
    ".shop-card .sw.lamp{border-radius:12px;background:linear-gradient(180deg,#fff,var(--c));box-shadow:0 0 18px 3px var(--c)}" +
    ".shop-card .sw.coin{background:#0a1124;box-shadow:inset 0 0 0 2px #ffd23a}" +
    ".shop-card .sc-txt{flex:1;min-width:0}.shop-card .sc-txt b{display:block;font-size:14.5px;line-height:1.2}" +
    ".shop-card .sc-txt small{display:block;color:var(--dim);font-size:12px;line-height:1.3;margin-top:2px}" +
    ".shop-card .sc-act{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:3px}" +
    ".shop-card .miss{font-style:normal;font-size:11px;font-weight:800;color:var(--red);white-space:nowrap}" +
    ".shop-card .btn.poor{opacity:.5}" +
    ".shop-card .btn.armed{background:linear-gradient(180deg,#dcff77,var(--lime));color:#0b1400;border-color:#f1ffb4}" +
    "@media (max-width:640px){.shop-grid{grid-template-columns:1fr}}" +
    "@media (max-height:520px){.shop-card{padding:7px 10px}.shop-card .sw{width:34px;height:34px}}";
  function injectShopCss() {
    if ($("shopCss")) return;
    var st = document.createElement("style"); st.id = "shopCss"; st.textContent = SHOP_CSS;
    document.head.appendChild(st);
  }

  function buy(kind, id) {
    var it = findItem(kind, id), sec = section(kind);
    if (!it || !sec || has(D.owned[sec.own], id)) return false;
    if (D.coins < it.price) {
      toast(t("Il te manque ", "You need ") + (it.price - D.coins) + " 🪙", "bad");
      return false;
    }
    D.coins -= it.price;
    D.owned[sec.own].push(id);
    if (kind !== "boost") { D.equipped[kind] = id; applyCosmetics(); }
    var g = game(); if (g) g.sound.ui();
    toast("🛍️ <b>" + t("Achat réussi", "Purchase complete") + "</b><span>" + esc(it[lang]) + (kind !== "boost" ? " · " + t("équipé", "equipped") : "") + "</span>", "gold");
    checkAch({});
    S.persist(); refreshCoins();
    return true;
  }
  function equip(kind, id) {
    var sec = section(kind);
    if (!sec || kind === "boost" || !has(D.owned[sec.own], id)) return;
    D.equipped[kind] = id; S.persist(); applyCosmetics();
    var g = game(); if (g) g.sound.ui();
  }
  function swatch(kind, it) {
    if (kind === "boost") return '<i class="sw coin">🪙</i>';
    return '<i class="sw' + (kind === "light" ? " lamp" : "") + '" style="--c:' + hex(it.color) + '"></i>';
  }
  function shopCard(sec, it) {
    var own = has(D.owned[sec.own], it.id), eq = sec.kind === "boost" ? own : D.equipped[sec.kind] === it.id, act;
    if (eq) act = '<span class="owned">' + (sec.kind === "boost" ? t("✔ Actif", "✔ Active") : t("✔ Équipé", "✔ Equipped")) + '</span>';
    else if (own) act = '<button class="btn small-btn" data-eq="' + sec.kind + ':' + it.id + '">' + t("Équiper", "Equip") + '</button>';
    else {
      var poor = D.coins < it.price;
      act = '<button class="btn small-btn' + (poor ? ' poor' : '') + '" data-buy="' + sec.kind + ':' + it.id + '" data-label="' + it.price + ' 🪙">' + it.price + ' 🪙</button>' +
        (poor ? '<em class="miss">−' + (it.price - D.coins) + ' 🪙</em>' : '');
    }
    return '<div class="shop-card' + (eq && sec.kind !== "boost" ? " eq" : "") + '">' + swatch(sec.kind, it) +
      '<div class="sc-txt"><b>' + esc(it[lang]) + '</b><small>' + esc(lang === "fr" ? it.dfr : it.den) + '</small></div><div class="sc-act">' + act + '</div></div>';
  }
  function renderShop() {
    var total = 0, owned = 0;
    SHOP.forEach(function (s) { s.list.forEach(function (it) { total++; if (has(D.owned[s.own], it.id)) owned++; }); });
    var h = '<div class="shop-top"><b>' + t("Collection", "Collection") + ' ' + owned + ' / ' + total + '</b>' +
      '<div class="track"><div class="fill" style="width:' + Math.round(owned / total * 100) + '%"></div></div>' +
      '<small>' + t("Un achat est équipé tout de suite. Touche deux fois pour confirmer.", "A purchase is equipped right away. Tap twice to confirm.") + '</small></div>';
    SHOP.forEach(function (s) {
      var n = s.list.filter(function (it) { return has(D.owned[s.own], it.id); }).length;
      h += '<div class="shop-sec"><h4>' + t(s.fr, s.en) + '</h4><span>' + n + ' / ' + s.list.length + '</span></div><div class="shop-grid">';
      s.list.forEach(function (it) { h += shopCard(s, it); });
      h += '</div>';
    });
    h += '<p class="small">' + t("Les pièces se gagnent en jouant (aucun argent réel : tous les achats sont virtuels).", "Coins are earned by playing (no real money: every purchase is virtual).") + '</p>';
    return h;
  }
  function renderAch() {
    var n = ACH.filter(function (a) { return D.ach[a.id]; }).length;
    var h = '<p class="small">' + n + ' / ' + ACH.length + '</p><div class="ach-grid">';
    ACH.forEach(function (a) {
      var done = !!D.ach[a.id];
      h += '<div class="ach' + (done ? " done" : "") + '"><i>' + (done ? a.ico : "🔒") + '</i><div><b>' + esc(a[lang][0]) + '</b><small>' + esc(a[lang][1]) + '</small></div><em>+' + a.r + ' 🪙</em></div>';
    });
    return h + "</div>";
  }
  function renderProfile() {
    var st = D.stats, pct = st.matches ? Math.round(st.wins / st.matches * 100) : 0;
    var rows = [[t("Matchs", "Matches"), st.matches], [t("Victoires / nuls / défaites", "W / D / L"), st.wins + " / " + st.draws + " / " + st.losses], [t("Taux de victoire", "Win rate"), pct + " %"],
      [t("Buts marqués / encaissés", "Goals for / against"), st.goals + " / " + st.conceded], [t("Tirs (cadrés)", "Shots (on target)"), st.shots + " (" + st.sot + ")"],
      [t("Passes réussies", "Passes completed"), st.passes], [t("Tacles", "Tackles"), st.tackles], [t("Arrêts", "Saves"), st.saves],
      [t("Matchs sans but encaissé", "Clean sheets"), st.cleanSheets], [t("Plus large victoire", "Biggest win"), "+" + st.bestMargin], [t("Pièces gagnées au total", "Total coins earned"), st.coinsEarned]];
    var h = '<div class="stat-grid">' + rows.map(function (r) { return '<div class="kv"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join("") + '</div>';
    h += '<h4>' + t("Réglages", "Settings") + '</h4>';
    h += '<div class="opt"><label>' + t("Qualité", "Quality") + '</label><div class="seg" id="optQuality"><button data-v="auto">Auto</button><button data-v="high">' + t("Haute", "High") + '</button><button data-v="lite">' + t("Légère", "Light") + '</button></div></div>';
    h += '<p class="small">' + t("Mode léger : sans ombres ni halo, résolution et foule réduites. Actif automatiquement sur mobile. Un changement s'applique au rechargement.", "Light mode: no shadows or bloom, reduced resolution and crowd. Automatic on mobile. Changes apply after reload.") + ' (' + t("actuel", "current") + ' : ' + (FFQ.lite ? t("léger", "light") : t("haute", "high")) + ')</p>';
    h += '<div class="opt"><label>' + t("Tirs au but", "Penalties") + '</label><div class="seg" id="optSoHelp"><button data-v="on">' + t("Explication", "Tutorial") + '</button><button data-v="off">' + t("Sans", "Skip it") + '</button></div></div>';
    h += '<div class="opt"><label>' + t("Ambiance Noël", "Christmas look") + '</label><div class="seg" id="optXmas"><button data-v="on">' + t("Activée", "On") + '</button><button data-v="off">' + t("Désactivée", "Off") + '</button></div></div>';
    h += '<div class="opt"><label>' + t("Changement de joueur", "Player switching") + '</label><div class="seg" id="optSwitch"><button data-v="auto">' + t("Intelligent", "Smart") + '</button><button data-v="manual">' + t("Manuel", "Manual") + '</button></div></div>';
    h += '<p class="small">' + t("Intelligent : le jeu te donne le joueur le mieux placé pour récupérer le ballon. Manuel : tu ne changes que quand tu le décides, avec Q (CHANGER sur mobile) ; appuie plusieurs fois de suite pour faire défiler les joueurs. Réglable aussi dans le menu pause.", "Smart: the game hands you the best-placed player to win the ball. Manual: you only switch when you decide, with Q (SWITCH on mobile); press repeatedly to cycle through players. Also available in the pause menu.") + '</p>';
    h += '<h4>' + t("Sauvegarde", "Save data") + '</h4>';
    h += '<div class="row"><button class="btn small-btn" id="btnExport">' + t("Exporter", "Export") + '</button><button class="btn small-btn" id="btnImport">' + t("Importer", "Import") + '</button><button class="btn small-btn danger" id="btnReset">' + t("Réinitialiser", "Reset") + '</button></div>';
    h += '<textarea id="saveText" rows="3" spellcheck="false" placeholder="' + t("Colle ici une sauvegarde à importer…", "Paste a save to import…") + '"></textarea>';
    return h;
  }

  var tab = "shop";
  function openMeta(which) {
    tab = which || tab;
    injectShopCss();
    $("meta").classList.remove("hidden");
    renderMeta();
  }
  function closeMeta() { $("meta").classList.add("hidden"); var g = game(); if (g && g.screen === "select") g.refreshSelect(); }
  function renderMeta() {
    var body = $("metaBody"), keep = body.scrollTop;
    $("metaTitle").textContent = { shop: t("Boutique", "Shop"), ach: t("Réussites", "Achievements"), profile: t("Profil & réglages", "Profile & settings") }[tab];
    var tabs = $("metaTabs").children;
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle("on", tabs[i].dataset.tab === tab);
    body.innerHTML = tab === "shop" ? renderShop() : tab === "ach" ? renderAch() : renderProfile();
    body.scrollTop = keep;
    refreshCoins();
    if (tab === "profile") wireProfile();
  }
  function seg(id, cur, fn) {
    var s = $(id); if (!s) return;
    for (var i = 0; i < s.children.length; i++) s.children[i].classList.toggle("on", s.children[i].dataset.v === cur);
    s.onclick = function (e) {
      var b = e.target.closest("button"); if (!b) return;
      for (var i = 0; i < s.children.length; i++) s.children[i].classList.toggle("on", s.children[i] === b);
      fn(b.dataset.v);
    };
  }
  function wireProfile() {
    seg("optQuality", D.settings.quality, function (v) { D.settings.quality = v; S.persist(); toast(t("Qualité enregistrée : recharge la page pour l'appliquer.", "Quality saved: reload the page to apply."), ""); });
    seg("optXmas", window.FFXMAS ? "on" : "off", function (v) { window.FFXmas.set(v === "on"); });
    seg("optSoHelp", D.settings.soHelp === false ? "off" : "on", function (v) { D.settings.soHelp = v === "on"; S.persist(); });
    seg("optSwitch", D.settings.switchMode === "manual" ? "manual" : "auto", function (v) { D.settings.switchMode = v; S.persist(); var g = game(); if (g) { g.sound.ui(); g.refreshLabels(); } });
    $("btnExport").onclick = function () { var ta = $("saveText"); ta.value = S.exportText(); ta.select(); try { document.execCommand("copy"); } catch (e) {} };
    $("btnImport").onclick = function () {
      try { S.importText($("saveText").value); toast(t("Sauvegarde importée.", "Save imported."), "gold"); applyAll(); renderMeta(); } catch (e) { toast(t("Sauvegarde invalide.", "Invalid save."), "bad"); }
    };
    $("btnReset").onclick = function () {
      if (confirm(t("Effacer toute la progression ?", "Erase all progress?"))) { S.reset(); applyAll(); renderMeta(); toast(t("Progression réinitialisée.", "Progress reset."), ""); }
    };
  }
  function applyLang() {
    var tabs = $("metaTabs").children, names = { shop: ["Boutique", "Shop"], ach: ["Réussites", "Achievements"], profile: ["Profil", "Profile"] };
    for (var i = 0; i < tabs.length; i++) tabs[i].textContent = t(names[tabs[i].dataset.tab][0], names[tabs[i].dataset.tab][1]);
  }

  /* achat en deux temps : un premier appui arme le bouton, le second confirme */
  var armTimer = 0;
  function disarm() {
    clearTimeout(armTimer);
    var a = document.querySelectorAll("#metaBody .btn.armed");
    for (var i = 0; i < a.length; i++) { a[i].classList.remove("armed"); a[i].textContent = a[i].dataset.label; }
  }
  function onShopClick(b) {
    if (b.dataset.buy) {
      var p = b.dataset.buy.split(":");
      if (b.classList.contains("poor")) { buy(p[0], p[1]); return; }
      if (!b.classList.contains("armed")) {
        disarm();
        b.classList.add("armed"); b.textContent = t("Confirmer ?", "Confirm?");
        armTimer = setTimeout(disarm, 3000);
        return;
      }
      disarm();
      if (buy(p[0], p[1])) renderMeta();
    } else if (b.dataset.eq) {
      var q = b.dataset.eq.split(":"); equip(q[0], q[1]); renderMeta();
    }
  }

  /* ---------- Mon équipe : création / édition (éditeur 3D : assets/editor.js) ---------- */
  function openEditor(must) {
    FFEditor.open(D.team, must, saveTeam);
  }
  function saveTeam(out) {
    var first = !D.team;
    D.team = out;
    S.applyTeam(window.FFCLUBS[0]);
    var g = game(); CLUB_NAMES = null;
    g.buildSelect(); g.view.setClubs([window.FFCLUBS[0], window.FFCLUBS[1]]); g.view.showPlayers(false);
    S.persist(); checkAch({}); S.persist();
    renderMyTeam(); updateTitle();
    if (first) toast("🛡️ " + t("Bienvenue, ", "Welcome, ") + esc(out.name) + t(" !", "!"), "gold");
    if (g.screen === "select") g.refreshSelect();
  }
  function renderMyTeam() {
    var host = $("myTeam"); if (!host || !D.team || !window.FFDRAW) return;
    var club = window.FFCLUBS[0];
    host.innerHTML = "";
    var cv = FFDRAW.crest(club, 108), nm = document.createElement("div"), b = document.createElement("button");
    nm.className = "mt-name"; nm.innerHTML = esc(club.name) + "<small>" + t("Mon équipe", "My team") + (club.motto ? " · " + esc(club.motto) : "") + "</small>";
    b.className = "btn"; b.textContent = "✎ " + t("Modifier", "Edit"); b.onclick = function () { game().sound.ui(); openEditor(false); };
    host.append(cv, nm, b);
  }
  function lum(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function cdist(a, b) { var x = lum(a), y = lum(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); }
  window.FFMETA.awayFix = function (cl) {
    var home = cl[0], away = cl[1];
    if (cdist(home.kit.shirt, away.kit.shirt) >= 110) return cl;
    var k = away.kit, alt = Object.assign({}, k, { shirt: k.shirt2, shirt2: k.shirt, socks: k.shirt2 });
    if (cdist(home.kit.shirt, alt.shirt) < 110) alt = { shirt: "#f4f4f4", shirt2: k.shirt, shorts: "#222228", socks: "#f4f4f4", trim: k.shirt, pattern: "plain" };
    var c2 = Object.assign({}, away, { kit: alt });
    return [home, c2];
  };

  /* ---------- Titre : mode carrière / amical ---------- */
  function updateTitle() {
    var g = game(); if (!g || !$("careerInfo")) return;
    var career = C.active();
    $("rowDiff").classList.toggle("off", career);
    $("lblMode").textContent = t("Mode", "Mode");
    var seg = $("optMode").children; seg[0].textContent = t("Carrière", "Career"); seg[1].textContent = t("Amical", "Friendly");
    var names = clubNames();
    if (career) {
      var st = Math.min(D.career.stage, 5), done = D.career.stage >= 6;
      $("careerInfo").innerHTML = done ? t("🏆 Carrière terminée — rejoue n'importe quelle étape.", "🏆 Career complete — replay any stage.")
        : t("Étape ", "Stage ") + (st + 1) + "/6 · " + t("prochain adversaire : ", "next opponent: ") + "<b>" + names[C.oppAt(st, g.you)] + "</b> (" + C.level(st)[lang] + ")";
    } else $("careerInfo").textContent = t("Match amical : choisis librement la difficulté.", "Friendly match: pick any difficulty.");
  }

  /* ---------- Explication des tirs au but ---------- */
  function soHtml() {
    var tch = FFQ.touch;
    var aim = tch ? t("le <b>joystick</b> à gauche / à droite (vers l'avant = tir en hauteur)", "the <b>joystick</b> left / right (push forward = high shot)")
      : t("<kbd>A</kbd> / <kbd>D</kbd> (gauche / droite, <kbd>W</kbd> = en hauteur)", "<kbd>A</kbd> / <kbd>D</kbd> (left / right, <kbd>W</kbd> = high)");
    var btn = tch ? "<b>TIR</b>" : "<kbd>K</kbd>";
    var dive = tch ? t("le <b>joystick</b> à gauche ou à droite", "the <b>joystick</b> left or right") : t("<kbd>A</kbd> ou <kbd>D</kbd>", "<kbd>A</kbd> or <kbd>D</kbd>");
    return "<ol>" +
      "<li>" + t("Chaque équipe tire <b>à tour de rôle</b>, 5 tirs maximum. Celle qui marque le plus gagne ; la séance s'arrête dès que l'écart ne peut plus être comblé.", "Each team shoots <b>in turn</b>, up to 5 kicks. The team with the most goals wins; it ends as soon as the gap can't be closed.") + "</li>" +
      "<li>" + t("Égalité après 5 tirs : <b>mort subite</b>. Un tir chacun, jusqu'à ce qu'une équipe marque et l'autre non.", "Level after 5 kicks: <b>sudden death</b>. One kick each until one team scores and the other doesn't.") + "</li>" +
      "<li>" + t("<b>Quand tu tires :</b> oriente avec ", "<b>When you shoot:</b> aim with ") + aim + t(", maintiens ", ", hold ") + btn + t(" pour charger la puissance, puis relâche pour frapper. Vise les coins !", " to charge power, then release to strike. Aim for the corners!") + "</li>" +
      "<li>" + t("<b>Quand l'adversaire tire :</b> tu diriges le gardien. Maintiens ", "<b>When the opponent shoots:</b> you control the keeper. Hold ") + dive + t(" pour plonger de ce côté.", " to dive that way.") + "</li>" +
      "</ol>";
  }
  function soShow(g) {
    $("soTitle").textContent = t("Tirs au but : comment ça marche ?", "Penalty shootout: how it works");
    $("soBody").innerHTML = soHtml();
    $("soNeverTxt").textContent = t("Ne plus afficher cette explication", "Don't show this again");
    $("soGo").textContent = t("C'est parti", "Let's go"); $("soSkip").textContent = t("Passer", "Skip");
    $("soNever").checked = false;
    $("soHelp").classList.remove("hidden");
    g.paused = true;
  }
  function soClose() {
    var g = game(); if (!g || $("soHelp").classList.contains("hidden")) return;
    if ($("soNever").checked) { D.settings.soHelp = false; S.persist(); }
    $("soHelp").classList.add("hidden");
    g.paused = false; g.last = performance.now(); g.keys.clear();
  }
  BUS.on("shootout", function (g) { if (D.settings.soHelp !== false) soShow(g); });

  /* ---------- Appliquer la sauvegarde au démarrage ---------- */
  function setSeg(id, v) {
    var s = $(id); if (!s) return;
    for (var i = 0; i < s.children.length; i++) s.children[i].classList.toggle("on", s.children[i].dataset.v === String(v));
  }
  function applyAll() {
    var g = game(); if (!g) return;
    g.opts.half = D.settings.half; g.opts.diff = D.settings.diff;
    setSeg("optHalf", D.settings.half); setSeg("optDiff", D.settings.diff);
    g.you = 0;
    g.opp = D.settings.opp === g.you ? (g.you === 0 ? 1 : 0) : D.settings.opp;
    var v = $("volume"); v.value = D.settings.volume; $("volVal").textContent = D.settings.volume; g.sound.setVolume(D.settings.volume / 100);
    if (D.settings.muted !== g.sound.muted) g.toggleMute();
    if (D.settings.cam !== g.camMode) g.toggleCam();
    setSeg("optMode", D.settings.mode);
    applyCosmetics(); refreshCoins(); FFI.apply(); updateTitle(); renderMyTeam();
  }
  function init() {
    var g = game(); if (!g) return;
    $("btnShop").onclick = function () { g.sound.ui(); openMeta("shop"); };
    $("btnAch").onclick = function () { g.sound.ui(); openMeta("ach"); };
    $("btnProfile").onclick = function () { g.sound.ui(); openMeta("profile"); };
    $("btnMetaClose").onclick = closeMeta;
    $("btnTeam").onclick = function () { g.sound.ui(); openEditor(false); };
    $("pauseBtn").onclick = function () { if (g.screen === "match" && g.mode === "human" && g.m && !g.m.finished) { g.sound.init && g.sound.init(); g.sound.ui(); g.setPaused(!g.paused); } };
    $("langBtn").onclick = function () { g.sound.init && g.sound.init(); g.sound.ui(); FFI.toggle(); };
    FFI.onChange(function () {
      lang = FFI.lang; applyLang(); g.refreshLabels(); updateTitle(); renderMyTeam();
      if (!$("meta").classList.contains("hidden")) renderMeta();
      if (g.screen === "select") g.refreshSelect();
      if (g.screen === "end" && g.m) { g.showEnd(true); if (endDraw) endDraw(); }
      if (!$("soHelp").classList.contains("hidden")) soShow(g);
    });
    seg("optMode", D.settings.mode, function (v) { D.settings.mode = v; S.persist(); updateTitle(); g.sound.ui(); });
    $("soGo").onclick = soClose; $("soSkip").onclick = soClose;
    addEventListener("keydown", function (e) {
      if (!$("soHelp").classList.contains("hidden") && (e.code === "Escape" || e.code === "Enter" || e.code === "Space")) { e.stopImmediatePropagation(); e.preventDefault(); soClose(); }
    }, true);
    $("metaTabs").onclick = function (e) { var b = e.target.closest("button"); if (b) { disarm(); tab = b.dataset.tab; renderMeta(); } };
    $("metaBody").onclick = function (e) { var b = e.target.closest("button"); if (b) onShopClick(b); };
    $("volume").addEventListener("input", function (e) { D.settings.volume = +e.target.value; S.persist(); });
    ["muteBtn", "btnPauseMute"].forEach(function (id) { $(id).addEventListener("click", function () { D.settings.muted = g.sound.muted; S.persist(); }); });
    $("btnCam").addEventListener("click", function () { D.settings.cam = g.camMode; S.persist(); });
    ["optHalf", "optDiff"].forEach(function (id) { $(id).addEventListener("click", function () { D.settings.half = g.opts.half; D.settings.diff = g.opts.diff; S.persist(); }); });
    addEventListener("keydown", function (e) { if (e.code === "Escape" && !$("meta").classList.contains("hidden")) closeMeta(); });
    var end = document.querySelector("#end .endbox"), row = end.querySelector(".row"), r = document.createElement("div");
    r.id = "endRewards"; end.insertBefore(r, row);
    applyAll();
    checkAch({});
    S.persist();
    if (!D.team) openEditor(true);
  }
  if (window.__FF__) init(); else addEventListener("load", init);
})();
