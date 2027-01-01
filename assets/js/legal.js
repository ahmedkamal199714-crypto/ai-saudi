/* Privacy and terms: the text is in the page, this only adds the header and footer. */
(function () {
  document.addEventListener("DOMContentLoaded", async () => {
    UI.mountFooter();
    try { await window.Store.init(); } catch (e) { /* the text must show even if sign-in is down */ }
    UI.mountHeader("");
  });
})();
