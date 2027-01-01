/* Project detail page */
(function () {
  const { t, esc, fmtNum, fmtDate, typeLabel, typeInfo, projectCard } = window.UI;
  let project = null;

  async function boot() {
    await window.Store.init();
    UI.mountHeader("projects");
    UI.mountFooter();
    if (window.Store.DEMO) { const b = document.getElementById("demo-banner"); b.className = "demo-banner"; b.textContent = t("demo_banner"); }
    const id = UI.qs("id");
    // a missing or unpublished project is refused by the rules: show "not found", not endless loading
    project = id ? await window.Store.getProject(id).catch(() => null) : null;
    const mine = project && window.Store.user() && project.ownerId === window.Store.user().uid;
    if (!project || (project.status !== "approved" && !mine && !window.Store.isAdmin())) {
      document.getElementById("page").innerHTML = `<div class="container" style="padding:70px 20px">
        <div class="empty"><b>${t("not_found")}</b><a class="btn ghost" href="projects.html" style="margin-top:14px">${t("browse_all")}</a></div></div>`;
      return;
    }
    if (project.status === "approved") window.Store.incView(project.id);
    document.title = project.name + " — AI Saudi";
    const canon = document.createElement("link");
    canon.rel = "canonical";
    canon.href = window.AI_SAUDI_CONFIG.siteUrl + "project.html?id=" + encodeURIComponent(project.id);
    document.head.appendChild(canon);
    const desc = document.querySelector('meta[name="description"]');
    if (desc && project.tagline) desc.content = project.tagline;
    render();
    document.addEventListener("ais:lang", render);
  }

  async function render() {
    const p = project;
    const socials = p.socials || {};
    const links = Object.entries(socials).filter(([, v]) => v).map(([k, v]) => {
      const label = { twitter: "X / Twitter", linkedin: "LinkedIn", instagram: "Instagram" }[k] || k;
      const href = /^https?:/.test(v) ? v : "https://" + v.replace(/^@/, k === "instagram" ? "instagram.com/" : k === "twitter" ? "x.com/" : "linkedin.com/in/");
      return `<a class="chip" href="${esc(href)}" target="_blank" rel="noopener nofollow">${esc(label)}</a>`;
    }).join("");

    const similar = (await window.Store.listProjects({ status: "approved", type: p.type })).rows.filter((x) => x.id !== p.id).slice(0, 3);

    document.getElementById("page").innerHTML = `
      <section class="detail-head">
        <div class="container">
          <div class="detail-hero">
            <div class="detail-logo">${p.logo ? `<img src="${esc(p.logo)}" alt="${esc(p.name)}">` : `<span style="font-size:34px;color:var(--green);opacity:.55">${esc((p.name || "?").slice(0, 1))}</span>`}</div>
            <div class="grow">
              <div class="row wrap" style="gap:8px;margin-bottom:6px">
                ${p.featured ? `<span class="chip">${t("featured_badge")}</span>` : ""}
                <span class="chip green">${UI.icon(p.type, 14)} ${esc(typeLabel(p.type))}</span>
                ${p.city ? `<span class="chip">${esc(UI.cityLabel(p.city))}</span>` : ""}
                ${p.status !== "approved" ? UI.statusChip(p.status) : ""}
              </div>
              <h1>${esc(p.name)}</h1>
              <p class="muted" style="margin-top:8px;max-width:60ch">${esc(p.tagline || "")}</p>
              <div class="row wrap" style="gap:10px;margin-top:16px">
                ${/^https?:\/\//i.test(p.url || "") ? `<a class="btn" href="${esc(p.url)}" target="_blank" rel="noopener nofollow">${t("visit")} ↗</a>` : ""}
                <a class="btn ghost" href="projects.html">${t("back")}</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div class="container">
        <div class="detail-body">
          <div class="stack" style="gap:26px">
            <div>
              <h2 style="margin-bottom:12px">${t("about_project")}</h2>
              <div class="prose">${esc(p.desc || "")}</div>
            </div>
            ${(p.images && p.images.length) ? `<div>
              <h2 style="margin-bottom:12px">${t("f_images")}</h2>
              <div class="gallery">${p.images.map((src) => `<img src="${esc(src)}" alt="">`).join("")}</div>
            </div>` : ""}
            ${(p.services && String(p.services).trim()) ? `<div>
              <h2 style="margin-bottom:12px">${t("services")}</h2>
              <ul class="services">${String(p.services).split(/\n+/).map((s) => s.trim()).filter(Boolean).map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
            </div>` : ""}
            ${links ? `<div><h2 style="margin-bottom:12px">${t("social")}</h2><div class="row wrap" style="gap:8px">${links}</div></div>` : ""}
          </div>

          <aside class="side-card">
            <div class="kv"><span>${t("owner")}</span><b>${esc(p.ownerName || "—")}</b></div>
            <div class="kv"><span>${t("type")}</span><b>${esc(typeLabel(p.type))}</b></div>
            <div class="kv"><span>${t("city")}</span><b>${esc(UI.cityLabel(p.city) || "—")}</b></div>
            ${p.year ? `<div class="kv"><span>${t("year")}</span><b>${esc(p.year)}</b></div>` : ""}
            <div class="kv"><span>${t("published")}</span><b>${fmtDate(p.createdAt)}</b></div>
            <div class="kv"><span>${t("views")}</span><b>${fmtNum(p.views || 0)}</b></div>
            <div>
              <div class="tiny muted" style="margin-bottom:6px">${t("ai_tools")}</div>
              <div class="row wrap" style="gap:6px">${(p.tools || []).map((x) => `<span class="chip">${esc(x)}</span>`).join("") || "—"}</div>
            </div>
          </aside>
        </div>
      </div>

      ${similar.length ? `<section class="section tight">
        <div class="container">
          <div class="section-head"><h2>${t("similar")}</h2></div>
          <div class="grid-cards">${similar.map(projectCard).join("")}</div>
        </div>
      </section>` : ""}`;
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
