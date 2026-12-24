/* Edge IT: fits the web vault's signed-out screens (sign-in, single sign-on, two-step, lock) to phones.
   The web vault asks every browser for a page 1010px wide, so phones shrink it until the text is tiny.
   - Sign-in style screens: the page is as wide as the device.
   - The signed-in vault is a desktop layout, so it gets the stock width back.
   Only the viewport setting is changed. */
(function () {
  var PHONE = "width=device-width, initial-scale=1.0";
  var meta = document.querySelector('meta[name="viewport"]');
  if (!meta) return;
  var stock = meta.getAttribute("content");

  function run() {
    // bit-layout is the signed-in frame (side menu); bit-landing-layout is the signed-out one.
    // With neither on screen (loading, moving between screens) the setting stays as it is.
    var want = document.querySelector("bit-layout")
      ? stock
      : document.querySelector("bit-landing-layout")
        ? PHONE
        : null;
    if (want !== null && meta.getAttribute("content") !== want) meta.setAttribute("content", want);
  }
  new MutationObserver(run).observe(document.documentElement, { childList: true, subtree: true });
  run();
})();
