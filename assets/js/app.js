/* Shared UI: language, header, footer, cards, toasts, formatting. */
(function () {
  const LSKEY = "ais.lang";
  const CONTACT = (window.AI_SAUDI_CONFIG && window.AI_SAUDI_CONFIG.contactEmail) || "hello@getaisaudi.com";
  let lang = localStorage.getItem(LSKEY) || (window.AI_SAUDI_CONFIG && window.AI_SAUDI_CONFIG.defaultLang) || "ar";

  const t = (k) => {
    const d = window.I18N[lang] || window.I18N.ar;
    return (k in d) ? d[k] : (window.I18N.ar[k] !== undefined ? window.I18N.ar[k] : k);
  };

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const fmtNum = (n) => {
    n = Number(n || 0);
    if (lang === "ar") {
      if (n >= 1000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + " ألف";
      return String(n);
    }
    if (n >= 1000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + "k";
    return String(n);
  };

  /* "0 projects" wording: Arabic has its own plural forms. */
  const projectCount = (n) => {
    n = Number(n || 0);
    if (lang !== "ar") return n === 0 ? "No projects" : n === 1 ? "1 project" : fmtNum(n) + " projects";
    if (n === 0) return "لا توجد مشاريع";
    if (n === 1) return "مشروع واحد";
    if (n === 2) return "مشروعان";
    const r = n % 100;
    return fmtNum(n) + (n < 1000 && r >= 3 && r <= 10 ? " مشاريع" : n < 1000 && r >= 11 ? " مشروعاً" : " مشروع");
  };

  /* Cities are stored in Arabic; English is display only. */
  const CITY_EN = {
    "الرياض": "Riyadh", "جدة": "Jeddah", "مكة المكرمة": "Makkah", "المدينة المنورة": "Madinah",
    "الدمام": "Dammam", "الخبر": "Khobar", "الظهران": "Dhahran", "الأحساء": "Al-Ahsa",
    "الجبيل": "Jubail", "القطيف": "Qatif", "الطائف": "Taif", "أبها": "Abha",
    "خميس مشيط": "Khamis Mushait", "بريدة": "Buraydah", "عنيزة": "Unaizah", "الرس": "Ar Rass",
    "تبوك": "Tabuk", "حائل": "Hail", "جازان": "Jazan", "نجران": "Najran", "الباحة": "Al Bahah",
    "ينبع": "Yanbu", "سكاكا": "Sakaka", "عرعر": "Arar", "الخرج": "Al Kharj", "بيشة": "Bisha",
    "القريات": "Qurayyat", "رابغ": "Rabigh", "أخرى": "Other"
  };
  const cityLabel = (c) => (lang === "en" && CITY_EN[c]) || c;

  const fmtDate = (ts) => {
    if (!ts) return "";
    const d = new Date(ts);
    const loc = lang === "ar" ? "ar-SA" : "en-GB";
    try { return d.toLocaleDateString(loc, { year: "numeric", month: "short", day: "numeric" }); }
    catch (e) { return d.toISOString().slice(0, 10); }
  };

  const typeInfo = (id) => (window.Store.TYPES.find((x) => x.id === id) || { ar: id || "—", en: id || "—", icon: "•" });
  const typeLabel = (id) => { const x = typeInfo(id); return lang === "ar" ? x.ar : x.en; };

  const statusMeta = (s) => ({
    pending: { cls: "chip", key: "st_pending" },
    approved: { cls: "chip green", key: "st_approved" },
    rejected: { cls: "chip red", key: "st_rejected" },
    suspended: { cls: "chip dark", key: "st_suspended" }
  }[s] || { cls: "chip", key: "st_pending" });

  function applyStaticText(root) {
    (root || document).querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    (root || document).querySelectorAll("[data-i18n-ph]").forEach((el) => { el.setAttribute("placeholder", t(el.dataset.i18nPh)); });
    (root || document).querySelectorAll("[data-i18n-title]").forEach((el) => { el.setAttribute("title", t(el.dataset.i18nTitle)); });
  }

  function applyLang(next) {
    if (next) { lang = next; localStorage.setItem(LSKEY, lang); }
    document.documentElement.lang = lang;
    document.documentElement.dir = t("dir");
    applyStaticText(document);
    document.querySelectorAll("[data-lang-btn]").forEach((b) => { b.textContent = lang === "ar" ? "EN" : "العربية"; });
    document.dispatchEvent(new CustomEvent("ais:lang", { detail: { lang } }));
  }

  function toggleLang() { applyLang(lang === "ar" ? "en" : "ar"); }

  /* ---------------------------------------------------------------- toast */
  function toast(msg, kind) {
    let host = document.querySelector(".toast-host");
    if (!host) { host = document.createElement("div"); host.className = "toast-host"; document.body.appendChild(host); }
    const el = document.createElement("div");
    el.className = "toast " + (kind || "");
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transition = ".3s"; setTimeout(() => el.remove(), 320); }, 4200);
  }


  /* --------------------------------------------------------------- icons */
  const ICON_PATHS = {
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5"/><path d="M3 16.5l9 5 9-5"/>',
    pin: '<path d="M12 21.5c4.7-4.8 7-8.500 7-11.500a7 7 0 0 0-14 0c0 3 2.300 6.700 7 11.500z"/><circle cx="12" cy="10" r="2.500"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.500l3.500 2"/>',
    shield: '<path d="M12 2.800l7.500 2.700v6c0 4.700-3 8-7.500 9.700-4.500-1.700-7.500-5-7.500-9.700v-6z"/><path d="M8.800 12l2.300 2.300 4.200-4.600"/>',
    plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    palm: '<path d="M11 21c.200-4.500.400-8 1-11.500"/><path d="M12 9.500C10 5.500 6.500 4.500 3.500 7c3.500-.500 6 .300 8.500 2.500z"/><path d="M12 9.500c2-4 5.500-5 8.500-2.500-3.500-.500-6 .300-8.500 2.500z"/><path d="M12 9.500c-4-.800-6.500 1.200-7 4.700 2-2.700 4-4 7-4.700z"/><path d="M12 9.500c4-.800 6.500 1.200 7 4.700-2-2.700-4-4-7-4.700z"/><path d="M7.500 21h8"/>',
    arrow: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
    search: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.800-4 3.700-6 7.500-6s6.700 2 7.500 6"/>',
    down: '<path d="M6 9.500l6 6 6-6"/>',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
    website: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 2.5 15.4 0 18-2.5-2.6-2.5-15.4 0-18z"/>',
    store: '<path d="M3 9l1.6-5h14.8L21 9"/><path d="M4.5 9v10.5h15V9"/><path d="M9.5 19.5V14h5v5.5"/>',
    mobile: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/>',
    webapp: '<rect x="3" y="3.5" width="18" height="17" rx="2.2"/><path d="M3 9h18"/><path d="M9 9v11.5"/>',
    saas: '<path d="M7 18.5a4.2 4.2 0 0 1-.4-8.4A5.6 5.6 0 0 1 17.3 11a3.8 3.8 0 0 1 .4 7.5H7z"/>',
    system: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8.5 20h7"/><path d="M12 16v4"/>',
    ai_tool: '<path d="M12 3.2l1.9 4.9 4.9 1.9-4.9 1.9L12 16.8l-1.9-4.9L5.2 10l4.9-1.9z"/><path d="M18.5 16.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
    service: '<path d="M13 2.5L4.5 14H11l-1 7.5L19.5 10H13z"/>'
  };
  function icon(name, size) {
    const p = ICON_PATHS[name];
    if (!p) return "";
    const s = size || 18;
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  }

  /* --------------------------------------------------------------- header */
  let cats = null;   // the admin can add categories, so the menu follows the stored list
  function headerHtml(active) {
    cats = cats || window.Store.TYPES;
    const u = window.Store.user();
    const admin = window.Store.isAdmin();
    const nav = [
      ["index.html", "nav_home", "home"],
      ["projects.html", "nav_projects", "projects"],
      ["#types", "nav_categories", "categories"],
      ["#cities", "nav_cities", "cities"],
      ["index.html#why", "nav_about", "about"],
      ["submit.html", "nav_add", "add"]
    ];
    const drop = { "#types": () => cats.map((c) => ["type", c.id, lang === "ar" ? c.ar : (c.en || c.ar)]), "#cities": () => window.Store.CITIES.map((c) => ["city", c, cityLabel(c)]) };
    const navHtml = nav.map(([href, key, id]) => drop[href]
      ? `<details><summary>${t(key)}${icon("down", 16)}</summary><div class="dd${id === "cities" ? " two" : ""}">${drop[href]().map(([k, v, name]) => `<a href="projects.html?${k}=${encodeURIComponent(v)}">${esc(name)}</a>`).join("")}</div></details>`
      : `<a href="${href}" class="${active === id ? "active" : ""}${id === "add" ? " only-m" : ""}">${t(key)}</a>`).join("");

    const userArea = u
      ? `<div class="menu">
           <button class="user-chip" id="user-menu-btn" aria-label="${t("nav_dashboard")}">
             <span class="avatar">${esc((u.displayName || u.email || "?").slice(0, 1).toUpperCase())}</span>
             <span class="tiny">${esc((u.displayName || u.email || "").split("@")[0].slice(0, 14))}</span>
           </button>
           <div class="menu-pop hidden" id="user-menu">
             <a href="dashboard.html">${t("nav_dashboard")}</a>
             <a href="submit.html">${t("add_project")}</a>
             <button id="logout-btn">${t("logout")}</button>
           </div>
         </div>`
      : `<a class="btn ghost sm" href="login.html">${icon("user", 20)}${t("login")}</a>
         <a class="btn sm" href="submit.html">${t("add_project")}</a>`;

    return `
      <div class="container header-in">
        <a class="brand" href="index.html">
          <img src="assets/img/logo.svg" alt="">
          <span>${t("brand")}<small>${t("tagline")}</small></span>
        </a>
        <nav class="nav" id="main-nav">${navHtml}</nav>
        <form class="head-search" action="projects.html" role="search"><button aria-label="${t("search")}">${icon("search", 20)}</button><input name="q" type="search" placeholder="${t("search_ph")}" aria-label="${t("search_ph")}"></form>
        <div class="header-actions">
          <button class="lang-btn" data-lang-btn onclick="UI.toggleLang()">${lang === "ar" ? "EN" : "العربية"}</button>
          ${userArea}
          <button class="mobile-toggle" id="mobile-toggle" aria-label="menu"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" stroke-width="2.4" d="M2 6h20M2 12h20M2 18h20"/></svg></button>
        </div>
      </div>`;
  }

  function mountHeader(active) {
    const host = document.getElementById("site-header");
    if (!host) return;
    const render = () => {
      host.innerHTML = headerHtml(active);
      const mb = document.getElementById("mobile-toggle");
      if (mb) mb.onclick = () => document.getElementById("main-nav").classList.toggle("open");
      const umb = document.getElementById("user-menu-btn");
      if (umb) umb.onclick = (e) => { e.stopPropagation(); document.getElementById("user-menu").classList.toggle("hidden"); };
      const lo = document.getElementById("logout-btn");
      if (lo) lo.onclick = async () => { await window.Store.signOut(); location.href = "index.html"; };
      document.addEventListener("click", () => { const m = document.getElementById("user-menu"); if (m) m.classList.add("hidden"); }, { once: true });
    };
    render();
    window.Store.getTaxonomy().then((x) => { if (x.categories.length) { cats = x.categories; render(); } }).catch(() => {});
    document.addEventListener("click", (e) => { host.querySelectorAll("details[open]").forEach((m) => { if (!m.contains(e.target)) m.open = false; }); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") host.querySelectorAll("details[open]").forEach((m) => { m.open = false; }); });
    document.addEventListener("ais:lang", render);
    window.Store.onAuth(render);
  }

  /* --------------------------------------------------------------- footer */
  function mountFooter() {
    const host = document.getElementById("site-footer");
    if (!host) return;
    const render = () => {
      host.className = "site-footer";
      const cta = !document.getElementById("project-form") && !document.getElementById("auth-form");
      host.innerHTML = `
        ${cta ? `<div class="container foot-cta"><div class="cta-box">
          <div><h2>${t("cta_title")}</h2><p>${t("cta_lead")}</p></div>
          <a class="btn white" href="submit.html">${icon("plus", 20)}${t("add_project")}</a>
        </div></div>` : ""}
        <div class="foot-base"><div class="container">
          <div class="cols">
            <div>
              <a class="brand" href="index.html"><img src="assets/img/logo.svg" alt=""> <span>${t("brand")}</span></a>
              <p>${t("footer_about")}</p>
            </div>
            <div>
              <h4>${t("footer_links")}</h4>
              <a href="projects.html">${t("nav_projects")}</a>
              <a href="submit.html">${t("nav_add")}</a>
              <a href="login.html">${t("login")}</a>
            </div>
            <div>
              <h4>${t("footer_types")}</h4>
              <a href="projects.html?type=website">${typeLabel("website")}</a>
              <a href="projects.html?type=store">${typeLabel("store")}</a>
              <a href="projects.html?type=mobile">${typeLabel("mobile")}</a>
              <a href="projects.html?type=saas">${typeLabel("saas")}</a>
            </div>
            <div>
              <h4>${t("footer_contact")}</h4>
              <a href="mailto:${esc(CONTACT)}">${esc(CONTACT)}</a>
              <a href="privacy.html">${t("privacy")}</a>
              <a href="terms.html">${t("terms")}</a>
            </div>
          </div>
          <div class="bottom">© ${new Date().getFullYear()} ${t("brand")}${lang === "ar" ? "، " : ", "}${t("rights")}</div>
        </div></div>`;
      // the wall's top edge sits above the footer, on the page background
      if (cta && !host.previousElementSibling.classList.contains("footer-wall")) host.insertAdjacentHTML("beforebegin", '<div class="footer-wall"></div>');
    };
    render();
    document.addEventListener("ais:lang", render);
  }

  /* ---------------------------------------------------------------- cards */
  /* picture of a project: its first image, else its name (and logo) on a colour of its own */
  const COVERS = ["#14263D", "#0B6B60", "#2E2160", "#00573C", "#5B2A3C", "#3D4A1F"];
  const coverOf = (s) => COVERS[[...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % COVERS.length];
  function thumb(p) {
    const img = p.images && p.images[0];
    if (img) return `<div class="thumb"><img class="shot" src="${esc(img)}" alt="" loading="lazy"></div>`;
    return `<div class="thumb"><div class="cover" style="background:${coverOf(p.id || p.name)}">${p.logo ? `<img src="${esc(p.logo)}" alt="" loading="lazy">` : ""}<span aria-hidden="true">${esc(p.name)}</span></div></div>`;
  }

  function projectCard(p, lead) {
    return `
      <a class="pcard${lead === true ? " lead" : ""}" href="project.html?id=${encodeURIComponent(p.id)}">
        ${p.featured ? `<span class="badge-featured">${t("featured_badge")}</span>` : ""}
        ${thumb(p)}
        <div class="pbody">
          <div class="ptop"><h3>${esc(p.name)}</h3>${p.status === "approved" ? `<span class="ok">${icon("check", 14)}${t("reviewed")}</span>` : ""}</div>
          <div class="desc">${esc(p.tagline || p.desc || "")}</div>
          <div class="meta"><span class="kind">${esc(typeLabel(p.type))}</span>${p.city ? `<span class="where">${icon("pin", 16)}${esc(cityLabel(p.city))}</span>` : ""}<span class="go flip">${icon("arrow", 18)}</span></div>
        </div>
      </a>`;
  }
  function statusChip(s) { const m = statusMeta(s); return `<span class="${m.cls}">${t(m.key)}</span>`; }

  function qs(name) { return new URLSearchParams(location.search).get(name); }

  function debounce(fn, ms) { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => fn(...a), ms); }; }

  window.UI = { t, esc, icon, fmtNum, projectCount, cityLabel, fmtDate, typeLabel, typeInfo, applyLang, toggleLang, applyStaticText, toast, mountHeader, mountFooter, thumb, projectCard, statusChip, qs, debounce, get lang() { return lang; } };

  document.addEventListener("DOMContentLoaded", () => { applyLang(); });
})();
