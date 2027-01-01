/* Add / edit project */
(function () {
  const { t, esc } = window.UI;
  let editing = null;
  let tools = [];
  let logo = "";
  let images = [];
  let taxonomy = { categories: [], tools: [] };

  async function boot() {
    await window.Store.init();
    UI.mountHeader("add");
    UI.mountFooter();
    if (window.Store.DEMO) { const b = document.getElementById("demo-banner"); b.className = "demo-banner"; b.textContent = t("demo_banner"); }

    const u = window.Store.user();
    document.getElementById("gate-login").href = "login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search);
    if (!u) {
      document.getElementById("auth-gate").classList.remove("hidden");
      document.getElementById("project-form").classList.add("hidden");
      return;
    }
    document.getElementById("project-form").classList.remove("hidden");
    if (!window.Store.DEMO && !u.emailVerified && !window.Store.isAdmin()) {
      document.getElementById("project-form").classList.add("hidden");
      document.getElementById("verify-gate").classList.remove("hidden");
      document.getElementById("verify-resend").onclick = async () => {
        try { await window.Store.sendVerifyEmail(); UI.toast(t("verify_sent"), "ok"); }
        catch (e) { UI.toast(t("error_generic"), "err"); }
      };
      document.getElementById("verify-check").onclick = async () => {
        const nu = await window.Store.refreshAuthUser();
        if (nu && nu.emailVerified) { UI.toast(t("verify_done"), "ok"); setTimeout(() => location.reload(), 900); }
        else UI.toast(t("verify_still"), "err");
      };
      return;
    }

    taxonomy = await window.Store.getTaxonomy();
    fillSelects();

    const id = UI.qs("id");
    if (id) {
      editing = await window.Store.getProject(id);
      if (!editing || (editing.ownerId !== u.uid && !window.Store.isAdmin())) { editing = null; UI.toast(t("error_generic"), "err"); }
      else {
        editing.ownerEmail = (await window.Store.getContactEmail(id)) || editing.ownerEmail || "";
        fillForm(editing);
      }
    }
    document.getElementById("p-owner").value = document.getElementById("p-owner").value || (u.displayName || "");
    // an admin editing someone else's project must not put their own email on it
    if (!editing || editing.ownerId === u.uid) document.getElementById("p-email").value = document.getElementById("p-email").value || (u.email || "");

    wire();
    document.addEventListener("ais:lang", () => {
      // rebuilding the lists must not lose what was chosen
      const ids = ["p-type", "p-city", "p-year"];
      const chosen = ids.map((x) => document.getElementById(x).value);
      fillSelects();
      ids.forEach((x, i) => { document.getElementById(x).value = chosen[i]; });
      renderTools();
    });
  }

  function fillSelects() {
    const typeSel = document.getElementById("p-type");
    typeSel.innerHTML = taxonomy.categories.map((c) => `<option value="${esc(c.id)}">${esc(UI.lang === "ar" ? c.ar : (c.en || c.ar))}</option>`).join("");
    const citySel = document.getElementById("p-city");
    citySel.innerHTML = window.Store.CITIES.map((c) => `<option value="${esc(c)}">${esc(UI.cityLabel(c))}</option>`).join("");
    const yearSel = document.getElementById("p-year");
    const y = new Date().getFullYear();
    let opts = "";
    for (let i = y; i >= 2020; i--) opts += `<option value="${i}">${i}</option>`;
    yearSel.innerHTML = opts;
    document.getElementById("tools-list").innerHTML = taxonomy.tools.map((x) => `<option value="${esc(x.name)}">`).join("");
  }

  function fillForm(p) {
    document.getElementById("form-title").textContent = t("f_update");
    document.getElementById("submit-btn").textContent = t("f_update");
    document.getElementById("p-name").value = p.name || "";
    document.getElementById("p-url").value = p.url || "";
    document.getElementById("p-tagline").value = p.tagline || "";
    document.getElementById("p-desc").value = p.desc || "";
    document.getElementById("p-services").value = p.services || "";
    document.getElementById("p-type").value = p.type || "";
    document.getElementById("p-city").value = p.city || "";
    document.getElementById("p-year").value = p.year || "";
    document.getElementById("p-owner").value = p.ownerName || "";
    document.getElementById("p-email").value = p.ownerEmail || "";
    document.getElementById("p-twitter").value = (p.socials || {}).twitter || "";
    document.getElementById("p-linkedin").value = (p.socials || {}).linkedin || "";
    document.getElementById("p-instagram").value = (p.socials || {}).instagram || "";
    document.getElementById("p-confirm").checked = true;
    tools = (p.tools || []).slice();
    logo = p.logo || "";
    images = (p.images || []).slice();
    renderTools(); renderLogo(); renderImages(); updateCount();
  }

  function renderTools() {
    document.getElementById("tool-chips").innerHTML = tools.map((x, i) =>
      `<span class="chip">${esc(x)} <button type="button" data-i="${i}" class="rm-tool" style="border:0;background:none;cursor:pointer;color:inherit;padding:0 0 0 4px">×</button></span>`).join("");
    document.querySelectorAll(".rm-tool").forEach((b) => { b.onclick = () => { tools.splice(+b.dataset.i, 1); renderTools(); }; });
  }
  function renderLogo() {
    document.getElementById("logo-preview").innerHTML = logo
      ? `<div class="t"><img src="${esc(logo)}"><button type="button" id="rm-logo">×</button></div>` : "";
    const b = document.getElementById("rm-logo"); if (b) b.onclick = () => { logo = ""; renderLogo(); };
  }
  function renderImages() {
    document.getElementById("img-preview").innerHTML = images.map((src, i) =>
      `<div class="t"><img src="${esc(src)}"><button type="button" class="rm-img" data-i="${i}">×</button></div>`).join("");
    document.querySelectorAll(".rm-img").forEach((b) => { b.onclick = () => { images.splice(+b.dataset.i, 1); renderImages(); }; });
  }
  function updateCount() {
    const v = document.getElementById("p-desc").value.length;
    document.getElementById("desc-count").textContent = v + " / 2500";
  }

  function wire() {
    document.getElementById("p-desc").addEventListener("input", updateCount);
    document.getElementById("p-tools").addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === ",") {
        e.preventDefault();
        const v = e.target.value.trim().replace(/,$/, "");
        if (v && !tools.some((x) => x.toLowerCase() === v.toLowerCase()) && tools.length < 8) tools.push(v);
        e.target.value = ""; renderTools();
      }
    });
    document.getElementById("logo-drop").onclick = () => document.getElementById("p-logo").click();
    document.getElementById("img-drop").onclick = () => document.getElementById("p-images").click();
    document.getElementById("p-logo").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { logo = await window.Store.compressImage(f, 420, 0.8); renderLogo(); }
      catch (err) { UI.toast(t("error_generic"), "err"); }
    });
    document.getElementById("p-images").addEventListener("change", async (e) => {
      const files = Array.from(e.target.files).slice(0, 3 - images.length);
      for (const f of files) {
        try { images.push(await window.Store.compressImage(f, 820, 0.72)); } catch (err) { UI.toast(t("error_generic"), "err"); }
      }
      renderImages();
    });
    document.getElementById("project-form").onsubmit = onSubmit;
  }

  function invalid(el, on) { el.closest(".field").classList.toggle("invalid", on); }

  async function onSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("p-name");
    const url = document.getElementById("p-url");
    const tagline = document.getElementById("p-tagline");
    const desc = document.getElementById("p-desc");
    const owner = document.getElementById("p-owner");
    const email = document.getElementById("p-email");
    let ok = true;
    [name, tagline, desc, owner].forEach((el) => { const bad = !el.value.trim(); invalid(el, bad); if (bad) ok = false; });
    const urlOk = /^https?:\/\/.+\..+/.test(url.value.trim());
    invalid(url, !urlOk); if (!urlOk) ok = false;
    const emailOk = !email.value.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
    invalid(email, !emailOk); if (!emailOk) ok = false;
    const confirm = document.getElementById("p-confirm").checked;
    document.getElementById("confirm-err").style.display = confirm ? "none" : "block";
    if (!confirm) ok = false;
    if (!ok) { UI.toast(t("f_required"), "err"); return; }

    const btn = document.getElementById("submit-btn");
    btn.disabled = true;
    const u = window.Store.user();
    const data = {
      name: name.value.trim(),
      url: url.value.trim(),
      tagline: tagline.value.trim(),
      desc: desc.value.trim(),
      services: document.getElementById("p-services").value.trim(),
      type: document.getElementById("p-type").value,
      city: document.getElementById("p-city").value,
      year: document.getElementById("p-year").value,
      tools: tools.slice(),
      ownerName: owner.value.trim(),
      ownerEmail: email.value.trim(),
      socials: {
        twitter: document.getElementById("p-twitter").value.trim(),
        linkedin: document.getElementById("p-linkedin").value.trim(),
        instagram: document.getElementById("p-instagram").value.trim()
      },
      logo, images,
      ownerId: editing ? editing.ownerId : u.uid,
      status: "pending"
    };
    if (editing) { data.rejectionReason = ""; data.resubmittedAt = Date.now(); }

    try {
      await window.Store.saveProject(editing ? editing.id : null, data);
      UI.toast(editing ? t("f_saved") : t("f_sent"), "ok");
      setTimeout(() => { location.href = "dashboard.html"; }, 1200);
    } catch (err) {
      console.error(err);
      UI.toast(t("error_generic") + " (" + (err && err.code || "") + ")", "err");
      btn.disabled = false;
    }
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
