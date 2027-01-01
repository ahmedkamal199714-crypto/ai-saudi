/* Painted Najdi doors and pattern panels, drawn from a seed.
   The same seed always gives the same drawing, so every category keeps its door
   and every project without a picture keeps its own pattern. */
(function () {
  const WOOD = "#063D2C", RED = "#0B6B60", YEL = "#CFE6DB", TUR = "#2E9C74", CREAM = "#F1F5F3", INK = "#12201B", BLUE = "#14263D", GREEN = "#00573C";
  // [leaf, pattern 1, pattern 2, line]
  const PAINTS = [
    [TUR, CREAM, RED, INK], [WOOD, YEL, CREAM, RED], [RED, CREAM, YEL, INK], [BLUE, YEL, CREAM, RED],
    [CREAM, RED, GREEN, INK], [GREEN, YEL, CREAM, RED], [YEL, RED, INK, TUR], [INK, TUR, YEL, CREAM]
  ];
  const KINDS = ["tri", "dia", "ros", "zig", "chk", "arc"];

  function rng(seed) {
    let h = 2166136261;
    for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
  }
  const r1 = (n) => Math.round(n * 10) / 10;

  /* one horizontal band of repeated shapes */
  function band(kind, x, y, w, h, [, a, b, line]) {
    const n = Math.max(2, Math.round(w / h)), s = w / n;
    let out = "";
    for (let i = 0; i < n; i++) {
      const l = r1(x + i * s), c = r1(x + (i + .5) * s), e = r1(x + (i + 1) * s), m = r1(y + h / 2), bt = r1(y + h);
      if (kind === "tri") out += `<path fill="${a}" d="M${l} ${bt}L${c} ${y}L${e} ${bt}z"/><path fill="${b}" d="M${r1(c - s * .22)} ${bt}L${c} ${r1(y + h * .55)}L${r1(c + s * .22)} ${bt}z"/>`;
      if (kind === "dia") out += `<path fill="${a}" d="M${l} ${m}L${c} ${y}L${e} ${m}L${c} ${bt}z"/><path fill="${b}" d="M${r1(c - s * .24)} ${m}L${c} ${r1(m - h * .24)}L${r1(c + s * .24)} ${m}L${c} ${r1(m + h * .24)}z"/>`;
      if (kind === "ros") {
        const r = Math.min(s, h) * .46;
        out += `<circle cx="${c}" cy="${m}" r="${r1(r)}" fill="${a}"/>`;
        for (let k = 0; k < 6; k++) out += `<ellipse cx="${c}" cy="${r1(m - r * .5)}" rx="${r1(r * .2)}" ry="${r1(r * .46)}" fill="${b}" transform="rotate(${k * 60} ${c} ${m})"/>`;
        out += `<circle cx="${c}" cy="${m}" r="${r1(r * .16)}" fill="${line}"/>`;
      }
      if (kind === "zig") for (let k = 0; k < 3; k++) { const o = y + h * (.08 + k * .3); out += `<path fill="none" stroke="${[a, b, a][k]}" stroke-width="${r1(h * .13)}" d="M${l} ${r1(o + h * .26)}L${c} ${r1(o)}L${e} ${r1(o + h * .26)}"/>`; }
      if (kind === "chk") out += `<path fill="${a}" d="M${l} ${y}H${c}V${m}H${l}zM${c} ${m}H${e}V${bt}H${c}z"/><path fill="${b}" d="M${c} ${y}H${e}V${m}H${c}z"/>`;
      if (kind === "arc") out += `<path fill="${a}" d="M${l} ${bt}A${r1(s / 2)} ${r1(h)} 0 0 1 ${e} ${bt}z"/><path fill="${b}" d="M${r1(c - s * .24)} ${bt}A${r1(s * .24)} ${r1(h * .5)} 0 0 1 ${r1(c + s * .24)} ${bt}z"/>`;
    }
    return out;
  }

  function pick(seed, count, paint) {
    const r = rng(seed), start = Math.floor(r() * KINDS.length), step = r() < .5 ? 1 : 5;
    const kinds = Array.from({ length: count }, (_, i) => KINDS[(start + i * step) % KINDS.length]);
    return { paint: PAINTS[paint === undefined ? Math.floor(r() * PAINTS.length) : paint % PAINTS.length], kinds };
  }

  /* a door, 120 x 200. state: "", "ajar" or "open" (see .door in app.css) */
  function door(seed, paint, state) {
    const { paint: p, kinds } = pick(seed, 4, paint);
    const studs = (y) => [18, 39, 60, 81, 102].map((x) => `<circle cx="${x}" cy="${y}" r="2.1" fill="${YEL}" stroke="${INK}" stroke-width=".6"/>`).join("");
    const rows = kinds.map((k, i) => band(k, 14, 21 + i * 45, 92, 26, p)).join("");
    return `<svg class="door ${state || ""}" viewBox="0 0 120 200" aria-hidden="true">
      <path fill="#8A5734" d="M0 0H120V200H0z"/><path fill="#6E4226" d="M0 0H120L112 8H8L8 200H0z"/>
      <path fill="#FFD36B" d="M8 8H112V200H8z"/><path fill="#F0A93A" d="M8 200L52 150H112V200z"/>
      <g class="leaf"><path fill="${p[0]}" d="M8 8H112V200H8z"/>
        <path stroke="${INK}" stroke-opacity=".28" d="M34 8V200M60 8V200M86 8V200"/>
        ${rows}
        ${[13, 56, 101, 146, 191].map((y) => `<path fill="${WOOD}" d="M8 ${y - 4}H112V${y + 4}H8z"/>${studs(y)}`).join("")}
        <path fill="${INK}" d="M95 96h9v17h-9z"/><path fill="${YEL}" d="M97.500 101h4v7h-4z"/>
        <path fill="${INK}" fill-opacity=".2" d="M8 8H112V12H13V200H8z"/></g></svg>`;
  }

  /* a pattern panel that fills its box */
  function tile(seed) {
    const { paint: p, kinds } = pick(seed, 3);
    return `<svg class="tile" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="${p[0]}" d="M0 0H320V200H0z"/>
      ${band(kinds[0], 0, 10, 320, 40, p)}${band(kinds[1], 0, 62, 320, 76, p)}${band(kinds[2], 0, 150, 320, 40, p)}
      <path stroke="${p[3]}" stroke-width="3" d="M0 56H320M0 144H320"/></svg>`;
  }

  window.Art = { door, tile };
  const paint = () => document.querySelectorAll("[data-door]").forEach((el) => {
    const [seed, color, state] = el.dataset.door.split(",");
    el.innerHTML = door(seed, Number(color), state);
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", paint); else paint();
})();
