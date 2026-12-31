/* Gambeta - sauvegarde locale (localStorage, avec repli mémoire). */
(function () {
  "use strict";
  var KEY = "floodlightfive.save.v1"; /* clé conservée : les sauvegardes existantes restent valides */
  var mem = null;
  function defaults() {
    return {
      v: 1,
      settings: { quality: "auto", lang: "", half: 3, diff: "normal", volume: 80, muted: false, cam: "broadcast", you: 0, opp: 1, mode: "career", soHelp: true, xmas: true, switchMode: "auto" },
      coins: 0,
      owned: { clubs: [0, 1], balls: ["classic"], lights: ["warm"], boosts: [] },
      equipped: { ball: "classic", light: "warm" },
      ach: {},
      stats: { matches: 0, wins: 0, draws: 0, losses: 0, goals: 0, conceded: 0, shots: 0, sot: 0, passes: 0, tackles: 0, saves: 0, cleanSheets: 0, hardWins: 0, shootoutWins: 0, bestMargin: 0, touchMatches: 0, coinsEarned: 0 },
      career: { stage: 0 },
      team: null,
      last: null
    };
  }
  function merge(d, s) {
    for (var k in s) {
      if (s[k] && typeof s[k] === "object" && !Array.isArray(s[k]) && d[k] && typeof d[k] === "object") merge(d[k], s[k]);
      else d[k] = s[k];
    }
    return d;
  }
  function load() {
    var d = defaults();
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) merge(d, JSON.parse(raw));
    } catch (e) { if (mem) merge(d, mem); }
    return d;
  }
  var data = load();
  var Save = {
    data: data,
    persist: function () {
      var raw = JSON.stringify(data);
      try { localStorage.setItem(KEY, raw); mem = null; } catch (e) { mem = JSON.parse(raw); }
    },
    reset: function () {
      var fresh = defaults();
      for (var k in data) delete data[k];
      merge(data, fresh);
      Save.persist();
    },
    applyTeam: function (club) {
      var t = data.team; if (!t) return;
      club.id = "you"; club.name = t.name; club.short = t.short; club.motto = t.motto || "";
      club.kit = { shirt: t.kit.shirt, shirt2: t.kit.shirt2, shorts: t.kit.shorts, socks: t.kit.socks, trim: t.kit.trim, pattern: t.kit.pattern };
      club.gk = { shirt: t.gk.shirt, shorts: t.gk.shorts, socks: t.gk.socks || t.gk.shirt };
      club.crest = "custom"; club.cust = { shape: t.crest.shape, emblem: t.crest.emblem, c1: t.crest.c1, c2: t.crest.c2, c3: t.crest.c3, band: t.crest.band || "top" };
      club.fans = t.fans ? { c1: t.fans.c1, c2: t.fans.c2, pants: t.fans.pants } : null;
    },
    exportText: function () { return JSON.stringify(data); },
    importText: function (txt) {
      var obj = JSON.parse(txt);
      if (!obj || obj.v !== 1) throw new Error("format");
      var fresh = defaults();
      merge(fresh, obj);
      for (var k in data) delete data[k];
      merge(data, fresh);
      Save.persist();
    }
  };
  window.FFSave = Save;
})();
