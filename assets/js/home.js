/* Home page */
(function () {
  const { t, esc, fmtNum, projectCard } = window.UI;
  const STATS_FROM = 10; // show the figures once this many projects are published

  async function boot() {
    await window.Store.init();
    UI.mountHeader("home");
    UI.mountFooter();
    if (window.Store.DEMO) {
      const b = document.getElementById("demo-banner");
      b.className = "demo-banner";
      b.textContent = t("demo_banner");
    }
    document.getElementById("hero-search").onsubmit = (e) => {
      e.preventDefault();
      const q = document.getElementById("hero-q").value.trim();
      location.href = "projects.html" + (q ? "?q=" + encodeURIComponent(q) : "");
    };
    await render();
    document.addEventListener("ais:lang", render);
  }

  async function render() {
    const [featured, latest, popular, all, tx] = await Promise.all([
      window.Store.listProjects({ status: "approved", featured: true }),
      window.Store.listProjects({ status: "approved", sort: "newest" }),
      window.Store.listProjects({ status: "approved", sort: "views" }),
      window.Store.listProjects({ status: "approved" }),
      window.Store.getTaxonomy()
    ]);

    // ads (no prices, admin managed)
    const ads = await window.Store.listAds().catch(() => []);
    const adHost = document.getElementById("ads-strip");
    if (adHost) {
      adHost.innerHTML = ads.map((a) => `<div class="ad" style="margin-bottom:16px">
        <span class="tag">${t("ad_badge")}</span>
        <div class="grow"><h3>${esc(a.title)}</h3>${a.body ? `<p>${esc(a.body)}</p>` : ""}</div>
        ${a.url ? `<a href="${esc(a.url)}" target="_blank" rel="noopener nofollow">${t("visit")} ↗</a>` : ""}
      </div>`).join("");
    }

    // stats
    const users = await window.Store.listUsers().catch(() => []);
    const cities = new Set(all.rows.map((p) => p.city).filter(Boolean));
    const views = all.rows.reduce((s, p) => s + (p.views || 0), 0);
    document.getElementById("stats-section").classList.toggle("hidden", all.total < STATS_FROM);
    document.getElementById("stats-strip").innerHTML = [
      [all.total, t("stat_projects")],
      [users.length, t("stat_users")], // visitors may not list users, so this is 0 for them
      [views, t("stat_views")],
      [cities.size, t("stat_cities")]
    ].filter(([v]) => v > 0).map(([v, l]) => `<div class="stat"><b>${fmtNum(v)}</b><span>${esc(l)}</span></div>`).join("");

    // categories
    const counts = {};
    all.rows.forEach((p) => { counts[p.type] = (counts[p.type] || 0) + 1; });
    document.getElementById("cat-grid").innerHTML = tx.categories
      .map((c) => `<a class="cat" href="projects.html?type=${encodeURIComponent(c.id)}">
          <span class="ico" style="color:var(--green)">${UI.icon(c.id, 22)}</span>
          <b>${esc(UI.lang === "ar" ? c.ar : (c.en || c.ar))}</b>
          ${counts[c.id] ? `<span>${UI.projectCount(counts[c.id])}</span>` : ""}
        </a>`).join("");

    const featuredGrid = document.getElementById("featured-grid");
    const featRows = featured.rows.slice(0, 6);
    document.getElementById("featured-section").classList.toggle("hidden", featRows.length === 0);
    featuredGrid.innerHTML = featRows.map(projectCard).join("");

    const isEmpty = all.total === 0;
    document.getElementById("latest-grid").innerHTML = latest.rows.slice(0, 6).map(projectCard).join("")
      || `<div class="empty" style="grid-column:1/-1"><b>${t("empty_directory")}</b><span>${t("empty_directory_hint")}</span>
            <a class="btn" href="submit.html" style="margin-top:16px">${t("add_project")}</a></div>`;

    document.getElementById("popular-grid").innerHTML = popular.rows.slice(0, 6).map(projectCard).join("")
      || `<div class="empty" style="grid-column:1/-1"><b>${t("no_projects")}</b><span>${t("no_projects_hint")}</span></div>`;
    document.getElementById("popular-section").classList.toggle("hidden", isEmpty);
    document.getElementById("featured-section").classList.toggle("hidden", isEmpty || featured.rows.length === 0);

    // cities
    const cityCounts = {};
    all.rows.forEach((p) => { if (p.city) cityCounts[p.city] = (cityCounts[p.city] || 0) + 1; });
    const cityEntries = Object.entries(cityCounts);
    document.getElementById("city-row").innerHTML = (cityEntries.length ? cityEntries : ["الرياض","جدة","الخبر","الدمام","مكة المكرمة","المدينة المنورة"].map((c) => [c, 0]))
      .sort((a, b) => b[1] - a[1]).slice(0, 14)
      .map(([c, n]) => `<a class="chip" href="projects.html?city=${encodeURIComponent(c)}" style="padding:7px 14px;font-size:13.5px">${esc(UI.cityLabel(c))}${n ? " · " + fmtNum(n) : ""}</a>`).join("");
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
