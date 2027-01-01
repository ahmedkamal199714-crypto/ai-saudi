/* Home page */
(function () {
  const { t, esc, fmtNum, icon, projectCard } = window.UI;
  const STATS_FROM = 10;   // show live figures once this many projects are published
  const POPULAR_FROM = 9;  // below this, "most visited" would only repeat the latest list
  const ROW = 4;
  const $ = (id) => document.getElementById(id);

  async function boot() {
    await window.Store.init();
    UI.mountHeader("home");
    UI.mountFooter();
    if (window.Store.DEMO) {
      const b = $("demo-banner");
      b.className = "demo-banner";
      b.textContent = t("demo_banner");
    }
    document.querySelectorAll("[data-icon]").forEach((el) => { el.innerHTML = icon(el.dataset.icon, el.dataset.size || 24); });
    $("hero-search").onsubmit = (e) => {
      e.preventDefault();
      const q = $("hero-q").value.trim();
      location.href = "projects.html" + (q ? "?q=" + encodeURIComponent(q) : "");
    };
    await render();
    document.addEventListener("ais:lang", render);
  }

  /* fills the rest of a short first row with an invitation to add a project */
  function invite(count) {
    const free = ROW - count;
    if (free < 1) return "";
    return `<a class="invite" href="submit.html" style="grid-column:span ${free}">${icon("plus", 34)}<b>${t("invite_t")}</b><span>${t("cta_lead")}</span></a>`;
  }

  async function render() {
    const [featured, latest, popular, tx, ads] = await Promise.all([
      window.Store.listProjects({ status: "approved", featured: true }),
      window.Store.listProjects({ status: "approved", sort: "newest" }),
      window.Store.listProjects({ status: "approved", sort: "views" }),
      window.Store.getTaxonomy(),
      window.Store.listAds().catch(() => [])
    ]);
    const all = latest.rows;

    // ads (no prices, admin managed)
    $("ads-strip").innerHTML = ads.map((a) => `<div class="ad">
        <span class="tag">${t("ad_badge")}</span>
        <div class="grow"><h3>${esc(a.title)}</h3>${a.body ? `<p>${esc(a.body)}</p>` : ""}</div>
        ${/^https?:\/\//i.test(a.url || "") ? `<a href="${esc(a.url)}" target="_blank" rel="noopener nofollow">${t("visit")}</a>` : ""}
      </div>`).join("");

    $("cat-grid").innerHTML = `<a class="cat on" href="projects.html">${icon("grid", 26)}${t("cat_all")}</a>` + tx.categories.map((c) =>
      `<a class="cat" href="projects.html?type=${encodeURIComponent(c.id)}">${icon(c.id, 26) || icon("grid", 26)}${esc(UI.lang === "ar" ? c.ar : (c.en || c.ar))}</a>`).join("");

    // figures: facts about the directory at first, live numbers once there are enough projects
    const cities = {};
    all.forEach((p) => { if (p.city) cities[p.city] = (cities[p.city] || 0) + 1; });
    const live = latest.total >= STATS_FROM;
    const facts = [
      ["grid", fmtNum(tx.categories.length), t("fact_types")],
      live ? ["layers", fmtNum(latest.total), t("stat_projects")] : ["clock", t("fact_days"), t("fact_review")],
      ["pin", fmtNum(live ? Object.keys(cities).length : window.Store.CITIES.length - 1), t(live ? "stat_cities" : "fact_cities")]
    ];
    $("facts").innerHTML = facts.map(([i, v, k]) => `<div>${icon(i, 24)}<b>${v}</b><span>${k}</span></div>`).join("");

    $("featured-section").classList.toggle("hidden", !featured.rows.length);
    $("featured-grid").innerHTML = featured.rows.slice(0, ROW).map((p) => projectCard(p)).join("");

    $("latest-grid").innerHTML = all.slice(0, 8).map((p) => projectCard(p)).join("") + invite(all.length);

    $("popular-section").classList.toggle("hidden", latest.total < POPULAR_FROM);
    $("popular-grid").innerHTML = popular.rows.slice(0, ROW).map((p) => projectCard(p)).join("");
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
