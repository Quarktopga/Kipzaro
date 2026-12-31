/* Gambeta - langue de l'interface (FR / EN). Chargé après save.js. */
(function () {
  "use strict";
  var D = window.FFSave.data, ls = [];
  var lang = D.settings.lang || ((navigator.language || "").slice(0, 2) === "fr" ? "fr" : "en");
  function apply() {
    document.documentElement.lang = lang;
    var els = document.querySelectorAll("[data-fr]");
    for (var i = 0; i < els.length; i++) {
      var e = els[i], v = e.getAttribute("data-" + lang);
      if (v == null) continue;
      if (e.hasAttribute("data-attr")) e.setAttribute(e.getAttribute("data-attr"), v);
      else if (e.hasAttribute("data-html")) e.innerHTML = v;
      else e.textContent = v;
    }
    var b = document.getElementById("langBtn");
    if (b) { b.querySelector("b").textContent = lang.toUpperCase(); b.setAttribute("aria-label", lang === "fr" ? "Langue : français (changer)" : "Language: English (change)"); }
    for (var k = 0; k < ls.length; k++) { try { ls[k](lang); } catch (e) { console.error(e); } }
  }
  window.FFI = {
    get lang() { return lang; },
    t: function (fr, en) { return lang === "fr" ? fr : en; },
    set: function (l) { lang = l === "en" ? "en" : "fr"; D.settings.lang = lang; window.FFSave.persist(); apply(); },
    toggle: function () { window.FFI.set(lang === "fr" ? "en" : "fr"); },
    onChange: function (f) { ls.push(f); },
    apply: apply
  };
})();
