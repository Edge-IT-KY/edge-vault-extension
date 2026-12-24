/* Edge IT: takes the stock names off the web vault's signed-out screens (sign-in, single sign-on,
   two-step, lock).
   - Removes the "Vaultwarden Web" line and the Bitwarden/Vaultwarden disclaimer from the footer.
     The version number and the server shown there stay.
   - Renames the logo labels that screen readers and hover tips use.
   Only page text and labels are touched; nothing is sent anywhere. */
(function () {
  var NAME = "Edge IT Vault";
  // A stock name standing on its own, so an e-mail or web address containing it is left alone.
  var STOCK = /(^|[^\w@.\/-])(?:Vaultwarden Web|Vaultwarden|Bitwarden)(?![\w@\/-]|\.\w)/g;
  var ATTRS = ["aria-label", "alt", "title"];

  function rename(s) {
    return s.replace(STOCK, "$1" + NAME);
  }
  function fixAttrs(el) {
    ATTRS.forEach(function (a) {
      var v = el.getAttribute(a);
      if (v && rename(v) !== v) el.setAttribute(a, rename(v));
    });
  }
  function drop(el) {
    if (el.style.display !== "none") el.style.display = "none";
    if (el.textContent) el.textContent = "";
  }
  function fixFooter(layout) {
    var note = layout.querySelector("bit-landing-footer #vw-disclaimer");
    if (note) {
      drop(note);
      var br = note.previousElementSibling;
      if (br && br.tagName === "BR") br.style.display = "none";
    }
    var lines = layout.querySelectorAll("bit-landing-footer div");
    for (var i = 0; i < lines.length; i++) {
      if (!lines[i].children.length && lines[i].textContent.trim() === "Vaultwarden Web") drop(lines[i]);
    }
  }
  function fixLayout(layout) {
    fixFooter(layout);
    var els = layout.querySelectorAll("[aria-label], [alt], [title]");
    for (var i = 0; i < els.length; i++) fixAttrs(els[i]);
    var walker = document.createTreeWalker(layout, NodeFilter.SHOW_TEXT, null), t;
    while ((t = walker.nextNode())) {
      if (t.parentNode.closest("input, textarea, [contenteditable], style, script")) continue;
      var v = rename(t.nodeValue);
      if (v !== t.nodeValue) t.nodeValue = v;
    }
  }
  function run() {
    var loading = document.querySelectorAll("img.new-logo-themed");
    for (var i = 0; i < loading.length; i++) fixAttrs(loading[i]);
    var layouts = document.querySelectorAll("bit-landing-layout");
    for (var j = 0; j < layouts.length; j++) fixLayout(layouts[j]);
  }
  // Runs straight from the observer (before the next paint), so the stock words never flash up.
  new MutationObserver(run).observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRS
  });
  run();
})();
