/* My projects */
(function () {
  const { t, esc, fmtNum, fmtDate } = window.UI;

  async function boot() {
    await window.Store.init();
    UI.mountHeader("dashboard");
    UI.mountFooter();
    if (window.Store.DEMO) { const b = document.getElementById("demo-banner"); b.className = "demo-banner"; b.textContent = t("demo_banner"); }
    await render();
    document.addEventListener("ais:lang", render);
  }

  async function render() {
    const u = window.Store.user();
    const gate = document.getElementById("gate");
    const host = document.getElementById("mine");
    if (!u) { gate.classList.remove("hidden"); host.innerHTML = ""; return; }
    gate.classList.add("hidden");

    const res = await window.Store.listProjects({ ownerId: u.uid, status: "all", sort: "newest" });
    if (!res.rows.length) {
      host.innerHTML = `<div class="empty"><b>${t("empty_mine")}</b><a class="btn" href="submit.html" style="margin-top:14px">${t("add_project")}</a></div>`;
      return;
    }
    host.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr>
            <th>${t("th_project")}</th><th>${t("th_status")}</th><th>${t("th_views")}</th><th>${t("th_date")}</th><th>${t("th_actions")}</th>
          </tr></thead>
          <tbody>
          ${res.rows.map((p) => `
            <tr>
              <td>
                <div class="row" style="gap:10px">
                  <div style="width:38px;height:38px;border-radius:8px;overflow:hidden;background:var(--green-soft);display:grid;place-items:center;flex:none">
                    ${p.logo ? `<img src="${esc(p.logo)}" style="width:100%;height:100%;object-fit:cover">` : `<span style="color:var(--green);opacity:.6">${esc((p.name || "?").slice(0, 1))}</span>`}
                  </div>
                  <div>
                    <a href="project.html?id=${encodeURIComponent(p.id)}" style="font-weight:500">${esc(p.name)}</a>
                    <div class="tiny muted">${esc(p.tagline || "")}</div>
                  </div>
                </div>
              </td>
              <td>${UI.statusChip(p.status)}${p.status === "rejected" && p.rejectionReason ? `<div class="tiny" style="color:var(--red);margin-top:4px">${t("reason")}: ${esc(p.rejectionReason)}</div>` : ""}</td>
              <td>${fmtNum(p.views || 0)}</td>
              <td class="tiny muted">${fmtDate(p.createdAt)}</td>
              <td>
                <div class="actions">
                  <a class="btn ghost sm" href="submit.html?id=${encodeURIComponent(p.id)}">${t("edit")}</a>
                  <button class="btn ghost sm del" data-id="${esc(p.id)}">${t("delete")}</button>
                </div>
              </td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>`;

    host.querySelectorAll(".del").forEach((b) => {
      b.onclick = async () => {
        if (!confirm(t("delete_confirm"))) return;
        await window.Store.deleteProject(b.dataset.id);
        UI.toast(t("save"), "ok");
        render();
      };
    });
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
