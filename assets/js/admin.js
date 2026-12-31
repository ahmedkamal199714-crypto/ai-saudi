/* Admin panel */
(function () {
  const { t, esc, fmtNum, fmtDate, typeLabel } = window.UI;
  let tab = "stats";
  let taxonomy = { categories: [], tools: [] };
  let cache = { projects: [], users: [], settings: {} };

  async function boot() {
    await window.Store.init();
    UI.mountHeader("admin");
    UI.mountFooter();
    if (window.Store.DEMO) { const b = document.getElementById("demo-banner"); b.className = "demo-banner"; b.textContent = t("demo_banner"); }

    const u = window.Store.user();
    if (!u) {
      document.getElementById("gate").classList.remove("hidden");
      document.getElementById("gate-title").textContent = t("admin_login");
      document.getElementById("gate-sub").textContent = t("admin_only");
      return;
    }
    if (!window.Store.isAdmin()) {
      document.getElementById("gate").classList.remove("hidden");
      document.getElementById("gate-title").textContent = t("admin_only");
      document.getElementById("gate-sub").textContent = t("admin_lead");
      document.querySelector("#gate a").classList.add("hidden");
      return;
    }
    document.getElementById("shell").classList.remove("hidden");
    await load();
    document.addEventListener("ais:lang", () => { renderNav(); renderPanel(); });
  }

  async function load() {
    const [projects, users, tx, settings] = await Promise.all([
      window.Store.listProjects({ status: "all", sort: "newest" }),
      window.Store.listUsers().catch(() => []),
      window.Store.getTaxonomy(),
      window.Store.getSettings()
    ]);
    cache = { projects: projects.rows, users, settings };
    taxonomy = tx;
    renderNav(); renderPanel();
  }

  function counts() {
    const p = cache.projects;
    return {
      pending: p.filter((x) => x.status === "pending").length,
      total: p.length
    };
  }

  function renderNav() {
    const c = counts();
    const tabs = [
      ["stats", t("a_stats"), ""],
      ["review", t("a_review"), c.pending ? `<span class="count">${c.pending}</span>` : ""],
      ["projects", t("a_projects"), `<span class="count">${c.total}</span>`],
      ["users", t("a_users"), `<span class="count">${cache.users.length}</span>`],
      ["taxonomy", t("a_taxonomy"), ""],
      ["settings", t("a_settings"), ""]
    ];
    document.getElementById("admin-nav").innerHTML = tabs.map(([id, label, badge]) =>
      `<button data-tab="${id}" class="${tab === id ? "active" : ""}"><span>${esc(label)}</span>${badge}</button>`).join("");
    document.querySelectorAll("#admin-nav button").forEach((b) => {
      b.onclick = () => { tab = b.dataset.tab; renderNav(); renderPanel(); };
    });
  }

  function renderPanel() {
    const host = document.getElementById("panel");
    if (tab === "stats") host.innerHTML = statsHtml();
    if (tab === "review") host.innerHTML = reviewHtml();
    if (tab === "projects") host.innerHTML = projectsHtml();
    if (tab === "users") host.innerHTML = usersHtml();
    if (tab === "taxonomy") host.innerHTML = taxonomyHtml();
    if (tab === "settings") host.innerHTML = settingsHtml();
    wirePanel();
  }

  /* ------------------------------------------------------------- overview */
  function statsHtml() {
    const p = cache.projects;
    const approved = p.filter((x) => x.status === "approved");
    const s = [
      [t("a_total"), p.length], [t("a_published"), approved.length],
      [t("a_pending"), p.filter((x) => x.status === "pending").length],
      [t("a_rejected"), p.filter((x) => x.status === "rejected").length],
      [t("a_users_count"), cache.users.length],
      [t("a_views"), approved.reduce((n, x) => n + (x.views || 0), 0)]
    ];
    const recent = p.slice(0, 8).map((x) => `<tr>
        <td><a href="project.html?id=${encodeURIComponent(x.id)}">${esc(x.name)}</a></td>
        <td>${UI.statusChip(x.status)}</td><td class="tiny muted">${fmtDate(x.createdAt)}</td></tr>`).join("");
    return `
      <h2 style="margin-bottom:16px">${t("a_stats")}</h2>
      <div class="stat-grid">${s.map(([l, v]) => `<div class="stat"><b>${fmtNum(v)}</b><span>${esc(l)}</span></div>`).join("")}</div>
      <h3 style="margin:26px 0 12px">${t("latest")}</h3>
      <div class="table-wrap"><table><thead><tr><th>${t("th_project")}</th><th>${t("th_status")}</th><th>${t("th_date")}</th></tr></thead><tbody>${recent}</tbody></table></div>`;
  }

  /* --------------------------------------------------------------- review */
  function reviewHtml() {
    const pending = cache.projects.filter((x) => x.status === "pending");
    if (!pending.length) return `<h2 style="margin-bottom:16px">${t("a_review")}</h2><div class="empty"><b>${t("no_pending")}</b></div>`;
    return `<h2 style="margin-bottom:16px">${t("a_review")} <span class="chip">${pending.length}</span></h2>
      <div class="stack">${pending.map((p) => `
        <div class="review-item">
          <div class="head">
            <div>
              <div class="row wrap" style="gap:8px">
                <b style="font-size:17px">${esc(p.name)}</b>
                <span class="chip green">${esc(typeLabel(p.type))}</span>
                <span class="chip">${esc(p.city || "—")}</span>
              </div>
              <div class="small muted" style="margin-top:4px">${esc(p.tagline || "")}</div>
            </div>
            <a class="btn ghost sm" href="${esc(p.url)}" target="_blank" rel="noopener nofollow">${t("visit")} ↗</a>
          </div>
          <div class="small" style="color:var(--ink-2);max-height:120px;overflow:auto;white-space:pre-wrap">${esc(p.desc || "")}</div>
          <div class="row wrap" style="gap:6px">
            ${(p.tools || []).map((x) => `<span class="chip">${esc(x)}</span>`).join("")}
            <span class="chip">${esc(p.ownerName || "")}</span>
            <span class="chip">${esc(p.ownerEmail || "")}</span>
          </div>
          <div class="actions">
            <button class="btn sm approve" data-id="${esc(p.id)}">${t("approve")}</button>
            <button class="btn ghost sm reject" data-id="${esc(p.id)}">${t("reject")}</button>
            <a class="btn ghost sm" href="submit.html?id=${encodeURIComponent(p.id)}">${t("edit")}</a>
            <a class="btn ghost sm" href="project.html?id=${encodeURIComponent(p.id)}">${t("details")}</a>
          </div>
        </div>`).join("")}</div>`;
  }

  /* ------------------------------------------------------------- projects */
  function projectsHtml() {
    return `<h2 style="margin-bottom:16px">${t("a_projects")}</h2>
      <div class="filters" style="margin-bottom:14px">
        <input id="ap-q" placeholder="${t("a_search")}">
        <select id="ap-status">
          <option value="all">${t("all")}</option>
          <option value="approved">${t("st_approved")}</option>
          <option value="pending">${t("st_pending")}</option>
          <option value="rejected">${t("st_rejected")}</option>
          <option value="suspended">${t("st_suspended")}</option>
        </select>
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th>${t("th_project")}</th><th>${t("th_status")}</th><th>${t("th_views")}</th><th>${t("th_date")}</th><th>${t("th_actions")}</th></tr></thead>
        <tbody id="ap-body"></tbody>
      </table></div>`;
  }

  function renderProjectRows() {
    const q = (document.getElementById("ap-q").value || "").toLowerCase();
    const st = document.getElementById("ap-status").value;
    const rows = cache.projects.filter((p) =>
      (st === "all" || p.status === st) &&
      (!q || (p.name + " " + (p.ownerName || "") + " " + (p.ownerEmail || "")).toLowerCase().includes(q)));
    document.getElementById("ap-body").innerHTML = rows.map((p) => `
      <tr>
        <td><a href="project.html?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a>
          <div class="tiny muted">${esc(p.ownerName || "")}${p.featured ? ` · <span style="color:var(--gold)">${t("featured_badge")}</span>` : ""}</div></td>
        <td>${UI.statusChip(p.status)}</td>
        <td>${fmtNum(p.views || 0)}</td>
        <td class="tiny muted">${fmtDate(p.createdAt)}</td>
        <td><div class="actions">
          ${p.status === "pending" ? `<button class="btn sm approve" data-id="${esc(p.id)}">${t("approve")}</button><button class="btn ghost sm reject" data-id="${esc(p.id)}">${t("reject")}</button>` : ""}
          ${p.status === "approved" ? `<button class="btn ghost sm suspend" data-id="${esc(p.id)}">${t("suspend")}</button>` : ""}
          ${(p.status === "suspended" || p.status === "rejected") ? `<button class="btn ghost sm approve" data-id="${esc(p.id)}">${t("restore")}</button>` : ""}
          <button class="btn ghost sm feat" data-id="${esc(p.id)}" data-on="${p.featured ? 1 : 0}">${p.featured ? t("unfeatured_toggle") : t("featured_toggle")}</button>
          <a class="btn ghost sm" href="submit.html?id=${encodeURIComponent(p.id)}">${t("edit")}</a>
          <button class="btn ghost sm delp" data-id="${esc(p.id)}">${t("delete")}</button>
        </div></td>
      </tr>`).join("") || `<tr><td colspan="5" class="muted">${t("no_projects")}</td></tr>`;
    wireRows();
  }

  /* ---------------------------------------------------------------- users */
  function usersHtml() {
    return `<h2 style="margin-bottom:16px">${t("a_users")}</h2>
      <div class="table-wrap"><table>
        <thead><tr><th>${t("name")}</th><th>${t("email")}</th><th>${t("th_project")}</th><th>${t("user_since")}</th><th>${t("th_actions")}</th></tr></thead>
        <tbody>${cache.users.map((u) => {
          const n = cache.projects.filter((p) => p.ownerId === u.uid).length;
          return `<tr>
            <td>${esc(u.displayName || "—")} ${u.role === "admin" ? `<span class="chip">${t("nav_admin")}</span>` : ""} ${u.status === "suspended" ? `<span class="chip red">${t("st_suspended")}</span>` : ""}</td>
            <td class="tiny">${esc(u.email || "")}</td>
            <td>${n}</td>
            <td class="tiny muted">${fmtDate(u.createdAt)}</td>
            <td><div class="actions">
              <button class="btn ghost sm usr" data-uid="${esc(u.uid)}" data-status="${u.status === "suspended" ? "active" : "suspended"}">
                ${u.status === "suspended" ? t("activate_user") : t("suspend_user")}</button>
              <button class="btn ghost sm role" data-uid="${esc(u.uid)}" data-role="${u.role === "admin" ? "user" : "admin"}">
                ${u.role === "admin" ? "→ user" : "→ admin"}</button>
            </div></td></tr>`;
        }).join("") || `<tr><td colspan="5" class="muted">${t("no_users")}</td></tr>`}</tbody>
      </table></div>`;
  }

  /* ------------------------------------------------------------- taxonomy */
  function taxonomyHtml() {
    return `<h2 style="margin-bottom:16px">${t("a_taxonomy")}</h2>
      <div class="card-panel" style="margin-bottom:18px">
        <h3 style="margin-bottom:12px">${t("categories")}</h3>
        <div class="stack" style="gap:8px">
          ${taxonomy.categories.map((c, i) => `<div class="row between" style="border-bottom:1px solid var(--line-2);padding-bottom:8px">
            <span>${esc(c.icon || "•")} ${esc(c.ar)} <span class="tiny muted">${esc(c.en || "")}</span></span>
            <button class="btn ghost sm rmcat" data-i="${i}">${t("delete")}</button></div>`).join("")}
        </div>
        <div class="row wrap" style="margin-top:14px;gap:8px">
          <input id="new-cat-ar" placeholder="الاسم بالعربية" style="flex:1;min-width:140px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;font-family:inherit">
          <input id="new-cat-en" placeholder="English name" style="flex:1;min-width:140px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;font-family:inherit">
          <input id="new-cat-icon" placeholder="icon" style="width:80px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;font-family:inherit">
          <button class="btn sm" id="add-cat">${t("add_category")}</button>
        </div>
      </div>
      <div class="card-panel">
        <h3 style="margin-bottom:12px">${t("ai_tools")}</h3>
        <div class="row wrap" style="gap:8px">
          ${taxonomy.tools.map((x, i) => `<span class="chip">${esc(x.name)} <button class="rmtool" data-i="${i}" style="border:0;background:none;cursor:pointer;color:inherit;padding:0 0 0 4px">×</button></span>`).join("")}
        </div>
        <div class="row wrap" style="margin-top:14px;gap:8px">
          <input id="new-tool" placeholder="اسم الأداة" style="flex:1;min-width:160px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;font-family:inherit">
          <button class="btn sm" id="add-tool">${t("add_tool")}</button>
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------- settings */
  function settingsHtml() {
    const s = cache.settings || {};
    return `<h2 style="margin-bottom:16px">${t("a_settings")}</h2>
      <div class="card-panel">
        <div class="field"><label>${t("brand")}</label><input id="s-name" value="${esc(s.siteName || "AI Saudi")}"></div>
        <div class="field"><label>${t("f_email")} (${t("nav_admin")})</label>
          <input id="s-admins" value="${esc((s.adminEmails || []).join(", "))}" placeholder="you@example.com, second@example.com">
          <span class="hint">${t("admin_only")}: ${t("nav_admin")}</span></div>
        <div class="field"><label>${t("about_project")}</label><textarea id="s-about">${esc((s.about && s.about.ar) || "")}</textarea></div>
        <button class="btn" id="save-settings">${t("save")}</button>
      </div>
`;
  }

  /* ------------------------------------------------------------- actions */
  function wirePanel() {
    if (tab === "projects") {
      document.getElementById("ap-q").oninput = UI.debounce(renderProjectRows, 200);
      document.getElementById("ap-status").onchange = renderProjectRows;
      renderProjectRows();
    }
    document.querySelectorAll(".approve").forEach((b) => {
      b.onclick = async () => {
        await window.Store.adminUpdateProject(b.dataset.id, {
          status: "approved", rejectionReason: "",
          reviewedBy: window.Store.user().email, reviewedAt: Date.now(), approvedAt: Date.now()
        });
        UI.toast(t("st_approved"), "ok");
        await load();
      };
    });
    document.querySelectorAll(".reject").forEach((b) => {
      b.onclick = () => {
        const reason = prompt(t("rejection_ph"));
        if (reason === null) return;
        if (!reason.trim()) { UI.toast(t("rejection_reason"), "err"); return; }
        window.Store.adminUpdateProject(b.dataset.id, {
          status: "rejected", rejectionReason: reason.trim(),
          reviewedBy: window.Store.user().email, reviewedAt: Date.now()
        }).then(() => { UI.toast(t("st_rejected"), "ok"); load(); });
      };
    });
    document.querySelectorAll(".suspend").forEach((b) => {
      b.onclick = async () => {
        await window.Store.adminUpdateProject(b.dataset.id, { status: "suspended", reviewedBy: window.Store.user().email, reviewedAt: Date.now() });
        UI.toast(t("st_suspended"), "ok"); load();
      };
    });
    document.querySelectorAll(".feat").forEach((b) => {
      b.onclick = async () => {
        await window.Store.adminUpdateProject(b.dataset.id, { featured: b.dataset.on !== "1" });
        UI.toast(t("save"), "ok"); load();
      };
    });
    document.querySelectorAll(".delp").forEach((b) => {
      b.onclick = async () => {
        if (!confirm(t("delete_project_confirm"))) return;
        await window.Store.deleteProject(b.dataset.id);
        UI.toast(t("save"), "ok"); load();
      };
    });
    document.querySelectorAll(".usr").forEach((b) => {
      b.onclick = async () => {
        await window.Store.setUser(b.dataset.uid, { status: b.dataset.status });
        UI.toast(t("save"), "ok"); load();
      };
    });
    document.querySelectorAll(".role").forEach((b) => {
      b.onclick = async () => {
        await window.Store.setUser(b.dataset.uid, { role: b.dataset.role });
        UI.toast(t("save"), "ok"); load();
      };
    });
    document.querySelectorAll(".rmcat").forEach((b) => {
      b.onclick = async () => {
        taxonomy.categories.splice(+b.dataset.i, 1);
        await window.Store.saveTaxonomy(taxonomy); UI.toast(t("save"), "ok"); load();
      };
    });
    document.querySelectorAll(".rmtool").forEach((b) => {
      b.onclick = async () => {
        taxonomy.tools.splice(+b.dataset.i, 1);
        await window.Store.saveTaxonomy(taxonomy); UI.toast(t("save"), "ok"); load();
      };
    });
    const addCat = document.getElementById("add-cat");
    if (addCat) addCat.onclick = async () => {
      const ar = document.getElementById("new-cat-ar").value.trim();
      const en = document.getElementById("new-cat-en").value.trim();
      const icon = document.getElementById("new-cat-icon").value.trim() || "•";
      if (!ar) return;
      taxonomy.categories.push({ id: "c-" + Date.now().toString(36), ar, en: en || ar, icon });
      await window.Store.saveTaxonomy(taxonomy); UI.toast(t("save"), "ok"); load();
    };
    const addTool = document.getElementById("add-tool");
    if (addTool) addTool.onclick = async () => {
      const name = document.getElementById("new-tool").value.trim();
      if (!name) return;
      taxonomy.tools.push({ id: name.toLowerCase().replace(/\s+/g, "-"), name });
      await window.Store.saveTaxonomy(taxonomy); UI.toast(t("save"), "ok"); load();
    };
    const saveS = document.getElementById("save-settings");
    if (saveS) saveS.onclick = async () => {
      const adminEmails = document.getElementById("s-admins").value.split(",").map((x) => x.trim()).filter(Boolean);
      const about = { ar: document.getElementById("s-about").value.trim(), en: "" };
      await window.Store.saveSettings({ siteName: document.getElementById("s-name").value.trim() || "AI Saudi", adminEmails, about });
      UI.toast(t("settings_saved"), "ok"); await load();
    };
  }

  function wireRows() {
    document.querySelectorAll("#ap-body .approve, #ap-body .reject, #ap-body .suspend, #ap-body .feat, #ap-body .delp").forEach((b) => {
      const cls = b.className.split(" ").find((c) => ["approve", "reject", "suspend", "feat", "delp"].includes(c));
      b.dataset.cls = cls;
    });
    wirePanelActions();
  }

  function wirePanelActions() {
    document.querySelectorAll("#ap-body .approve").forEach((b) => {
      b.onclick = async () => {
        await window.Store.adminUpdateProject(b.dataset.id, { status: "approved", rejectionReason: "", reviewedBy: window.Store.user().email, reviewedAt: Date.now() });
        UI.toast(t("st_approved"), "ok"); load();
      };
    });
    document.querySelectorAll("#ap-body .reject").forEach((b) => {
      b.onclick = () => {
        const reason = prompt(t("rejection_ph"));
        if (reason === null) return;
        window.Store.adminUpdateProject(b.dataset.id, { status: "rejected", rejectionReason: reason.trim(), reviewedBy: window.Store.user().email, reviewedAt: Date.now() })
          .then(() => { UI.toast(t("st_rejected"), "ok"); load(); });
      };
    });
    document.querySelectorAll("#ap-body .suspend").forEach((b) => {
      b.onclick = async () => { await window.Store.adminUpdateProject(b.dataset.id, { status: "suspended" }); UI.toast(t("st_suspended"), "ok"); load(); };
    });
    document.querySelectorAll("#ap-body .feat").forEach((b) => {
      b.onclick = async () => { await window.Store.adminUpdateProject(b.dataset.id, { featured: b.dataset.on !== "1" }); UI.toast(t("save"), "ok"); load(); };
    });
    document.querySelectorAll("#ap-body .delp").forEach((b) => {
      b.onclick = async () => { if (!confirm(t("delete_project_confirm"))) return; await window.Store.deleteProject(b.dataset.id); UI.toast(t("save"), "ok"); load(); };
    });
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
