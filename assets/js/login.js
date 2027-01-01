/* Auth page */
(function () {
  const { t } = window.UI;
  let mode = "in";

  async function boot() {
    await window.Store.init();
    UI.mountHeader("");
    UI.mountFooter();
    if (window.Store.DEMO) {
      const b = document.getElementById("demo-banner");
      b.className = "demo-banner"; b.textContent = t("demo_banner");
      document.getElementById("demo-admin").classList.remove("hidden");
      document.getElementById("demo-admin-btn").onclick = async () => {
        const db = window.Store;
        try { await db.signInEmail("admin@aisaudi.demo", "admin1234"); location.href = "admin.html"; }
        catch (e) {
          // first run: create the demo admin
          const u = await db.signUpEmail("admin@aisaudi.demo", "admin1234", "مدير المنصة");
          await db.setUser(u.uid, { role: "admin" });
          location.href = "admin.html";
        }
      };
    }
    setMode("in");
    document.getElementById("tab-in").onclick = () => setMode("in");
    document.getElementById("tab-up").onclick = () => setMode("up");
    document.getElementById("switch-link").onclick = (e) => { e.preventDefault(); setMode(mode === "in" ? "up" : "in"); };
    document.getElementById("auth-form").onsubmit = onSubmit;
    document.getElementById("google-btn").onclick = async () => {
      try { await window.Store.signInGoogle(); afterAuth(); }
      catch (e) { UI.toast(t("google_err"), "err"); }
    };
    document.getElementById("forgot-btn").onclick = onForgot;
    document.addEventListener("ais:lang", () => setMode(mode));
    const u = window.Store.user();
    if (u) afterAuth();
  }

  function setMode(m) {
    mode = m;
    document.getElementById("tab-in").classList.toggle("active", m === "in");
    document.getElementById("tab-up").classList.toggle("active", m === "up");
    document.getElementById("name-field").classList.toggle("hidden", m === "in");
    document.getElementById("forgot-row").classList.toggle("hidden", m !== "in");
    document.getElementById("a-submit").textContent = m === "in" ? t("login_btn") : t("signup_btn");
    document.getElementById("switch-hint").textContent = m === "in" ? t("no_account") : t("have_account");
    document.getElementById("switch-link").textContent = m === "in" ? t("signup") : t("login");
    document.getElementById("a-pass").autocomplete = m === "in" ? "current-password" : "new-password";
  }

  async function onForgot() {
    const input = document.getElementById("a-email");
    const email = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { UI.toast(t("forgot_need_email"), "err"); input.focus(); return; }
    const btn = document.getElementById("forgot-btn");
    btn.disabled = true;
    try { await window.Store.resetPassword(email); UI.toast(t("forgot_sent"), "ok"); }
    catch (err) { UI.toast(t(/too-many-requests/.test(String(err && err.code)) ? "too_many" : "error_generic"), "err"); }
    finally { btn.disabled = false; }
  }

  async function onSubmit(e) {
    e.preventDefault();
    const email = document.getElementById("a-email").value.trim();
    const pass = document.getElementById("a-pass").value;
    const name = document.getElementById("a-name").value.trim();
    const btn = document.getElementById("a-submit");
    btn.disabled = true;
    try {
      if (mode === "in") await window.Store.signInEmail(email, pass);
      else {
        if (pass.length < 6) { UI.toast(t("weak_pass"), "err"); btn.disabled = false; return; }
        await window.Store.signUpEmail(email, pass, name);
        try { await window.Store.sendVerifyEmail(); UI.toast(t("verify_sent"), "ok"); } catch (e) {}
      }
      afterAuth();
    } catch (err) {
      const code = String(err && err.code || err && err.message || "");
      const msg = /email-already-in-use/.test(code) ? t("email_in_use")
        : /weak-password/.test(code) ? t("weak_pass")
        : mode === "in" ? t("login_err") : t("signup_err");
      UI.toast(msg, "err");
    } finally { btn.disabled = false; }
  }

  function afterAuth() {
    // only pages of this site: a link must not be able to send people elsewhere or run a script
    const next = UI.qs("next") || "";
    location.href = /^[a-z0-9-]+\.html(\?[^#\s]*)?$/i.test(next) ? next : "dashboard.html";
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
