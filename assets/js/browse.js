/* Browse / filter page */
(function () {
  const { t, esc, fmtNum, projectCard } = window.UI;
  const PER = 12;
  let state = { q: "", type: "", city: "", tool: "", sort: "newest", page: 1 };
  let taxonomy = { categories: [], tools: [] };

  async function boot() {
    await window.Store.init();
    UI.mountHeader("projects");
    UI.mountFooter();
    if (window.Store.DEMO) { const b = document.getElementById("demo-banner"); b.className = "demo-banner"; b.textContent = t("demo_banner"); }

    taxonomy = await window.Store.getTaxonomy();
    const qs = new URLSearchParams(location.search);
    state.q = qs.get("q") || "";
    state.type = qs.get("type") || "";
    state.city = qs.get("city") || "";
    state.tool = qs.get("tool") || "";
    state.sort = qs.get("sort") || "newest";

    fillSelects();
    document.getElementById("f-q").value = state.q;
    document.getElementById("f-q").addEventListener("input", UI.debounce((e) => { state.q = e.target.value; state.page = 1; render(); }, 250));
    ["f-type", "f-city", "f-tool", "f-sort"].forEach((id) => {
      document.getElementById(id).addEventListener("change", (e) => {
        const k = id.replace("f-", "");
        state[k] = e.target.value; state.page = 1; render();
      });
    });
    document.getElementById("f-reset").onclick = () => {
      state = { q: "", type: "", city: "", tool: "", sort: "newest", page: 1 };
      document.getElementById("f-q").value = "";
      fillSelects(); render();
    };
    document.getElementById("prev").onclick = () => { if (state.page > 1) { state.page--; render(); scrollTo({ top: 260, behavior: "smooth" }); } };
    document.getElementById("next").onclick = () => { state.page++; render(); scrollTo({ top: 260, behavior: "smooth" }); };

    await render();
    document.addEventListener("ais:lang", () => { fillSelects(); render(); });
  }

  function fillSelects() {
    const tSel = document.getElementById("f-type");
    tSel.innerHTML = `<option value="">${t("type")}: ${t("all")}</option>` +
      taxonomy.categories.map((c) => `<option value="${esc(c.id)}" ${state.type === c.id ? "selected" : ""}>${esc(UI.lang === "ar" ? c.ar : (c.en || c.ar))}</option>`).join("");
    const cSel = document.getElementById("f-city");
    cSel.innerHTML = `<option value="">${t("city")}: ${t("all")}</option>` +
      window.Store.CITIES.map((c) => `<option value="${esc(c)}" ${state.city === c ? "selected" : ""}>${esc(UI.cityLabel(c))}</option>`).join("");
    const toolSel = document.getElementById("f-tool");
    toolSel.innerHTML = `<option value="">${t("ai_tools")}: ${t("all")}</option>` +
      taxonomy.tools.map((x) => `<option value="${esc(x.name)}" ${state.tool.toLowerCase() === x.name.toLowerCase() ? "selected" : ""}>${esc(x.name)}</option>`).join("");
    document.getElementById("f-sort").value = state.sort;
  }

  async function render() {
    const res = await window.Store.listProjects({
      status: "approved", q: state.q, type: state.type, city: state.city,
      tool: state.tool, sort: state.sort, page: state.page, per: PER
    });
    const host = document.getElementById("results");
    const filtered = state.q || state.type || state.city || state.tool;
    const emptyHtml = res.total === 0 && !filtered
      ? `<div class="empty" style="grid-column:1/-1"><b>${t("empty_directory")}</b><span>${t("empty_directory_hint")}</span><a class="btn" href="submit.html" style="margin-top:16px">${t("add_project")}</a></div>`
      : `<div class="empty" style="grid-column:1/-1"><b>${t("no_projects")}</b><span>${t("no_projects_hint")}</span></div>`;
    host.innerHTML = res.rows.length ? res.rows.map((p) => projectCard(p)).join("") : emptyHtml;
    document.getElementById("result-count").textContent = res.total ? UI.projectCount(res.total) : "";

    const pages = Math.ceil(res.total / PER);
    const pager = document.getElementById("pager");
    pager.classList.toggle("hidden", pages <= 1);
    document.getElementById("page-info").textContent = `${state.page} / ${pages || 1}`;
    document.getElementById("prev").disabled = state.page <= 1;
    document.getElementById("next").disabled = state.page >= pages;
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
