/*
 * Zonnestuur-kaarten voor het dashboard.
 *
 * Alle kaarten lezen sensor.zonnestuur (die Zonnestuur elke paar minuten bijwerkt) en volgen het thema van
 * het dashboard (licht of donker). Tik op een kaart om Zonnestuur te openen.
 *
 *   type: custom:zonnestuur-card            Nu: oordeel, besparing en tips
 *   type: custom:zonnestuur-besparing-card  Alleen de besparing (klein)
 *   type: custom:zonnestuur-prijs-card      Prijs per uur en wat er gepland is
 *   type: custom:zonnestuur-auto-card       Laadkaart van de auto (optioneel: device: <id>)
 *   type: custom:zonnestuur-apparaten-card  Wat elk apparaat nu doet
 *
 * Optioneel bij elke kaart: entity: sensor.zonnestuur
 */
const ZS_VERSION = "1.22.0";
// Waar dit bestand vandaan kwam (bij het laden uit de foutmelding-stapel gelezen: werkt ook als script-module)
const ZS_SRC = (() => { try { throw new Error("zs"); } catch (e) { const m = String(e.stack || "").match(/(https?:\/\/[^\s)"']*?zonnestuur-cards\.js)/); return m ? m[1] : ""; } })();

const ZS_CSS = `
  :host { --zs-sun: #ffb000; --zs-save: #08654a; --zs-cheap: #16733e; --zs-dear: #e34948; --zs-mid: #8a9199; --zs-warn: #c2410c;
          --zs-ink: var(--primary-text-color, #0e151c); --zs-ink2: var(--secondary-text-color, #47525e);
          --zs-line: var(--divider-color, rgba(0,0,0,.08)); --zs-chip: color-mix(in srgb, var(--zs-ink) 6%, transparent); }
  :host(.dark) { --zs-save: #3ddc97; --zs-warn: #fb923c; --zs-cheap: #34d399; --zs-dear: #e66767; --zs-mid: #6a7280; }
  ha-card { padding: 18px 18px 16px; cursor: pointer; overflow: hidden; height: 100%; box-sizing: border-box; }
  * { box-sizing: border-box; }
  .num { font-variant-numeric: tabular-nums; letter-spacing: -.02em; }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
  .title { font-size: 15px; font-weight: 600; color: var(--zs-ink); letter-spacing: -.01em; }
  .brand { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--zs-ink2); }
  .brand i { width: 8px; height: 8px; border-radius: 50%; background: var(--zs-sun); }
  .verdict { display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px 6px 9px; border-radius: 999px; font-weight: 600; font-size: 14px; }
  .verdict svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
  .goed { background: color-mix(in srgb, var(--zs-save) 15%, transparent); color: var(--zs-save); }
  .neutraal { background: var(--zs-chip); color: var(--zs-ink2); }
  .wachten { background: color-mix(in srgb, var(--zs-warn) 14%, transparent); color: var(--zs-warn); }
  .why { color: var(--zs-ink2); font-size: 13.5px; margin: 8px 0 0; line-height: 1.4; }
  .big { font-size: 40px; font-weight: 650; letter-spacing: -.04em; line-height: 1; color: var(--zs-save); }
  .lbl { color: var(--zs-ink2); font-size: 13px; margin-top: 4px; }
  .row3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--zs-line); }
  .row3 span { display: block; font-size: 11.5px; color: var(--zs-ink2); }
  .row3 b { font-size: 15px; font-weight: 600; color: var(--zs-ink); }
  .save { margin-top: 14px; }
  .tips { display: grid; gap: 6px; margin-top: 12px; }
  .tip { display: grid; grid-template-columns: 26px 1fr auto; gap: 10px; align-items: center; padding: 9px 10px; border-radius: 12px; background: var(--zs-chip); font-size: 13.5px; color: var(--zs-ink); }
  .tip .ic { width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; background: color-mix(in srgb, var(--zs-sun) 22%, transparent); }
  .tip .ic svg { width: 15px; height: 15px; fill: none; stroke: var(--zs-ink); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .tip .g { color: var(--zs-save); font-weight: 600; font-size: 12.5px; white-space: nowrap; }
  .bars { position: relative; display: flex; align-items: flex-end; gap: 2px; height: 86px; margin-top: 4px; }
  .bars i { flex: 1; border-radius: 3px 3px 1px 1px; min-height: 3px; background: var(--zs-mid); opacity: .9; }
  .bars i.cheap { background: var(--zs-cheap); } .bars i.dear { background: var(--zs-dear); background-image: repeating-linear-gradient(45deg, rgba(255,255,255,.4) 0 2px, transparent 2px 5px); }
  .bars i.past { opacity: .35; } .bars i.now { outline: 2px solid var(--zs-ink); outline-offset: 1px; }
  .bars i.pl { box-shadow: inset 0 -5px 0 var(--zs-sun); }
  .axis { position: relative; height: 16px; font-size: 11px; color: var(--zs-ink2); margin-top: 4px; }
  .axis span { position: absolute; transform: translateX(-50%); white-space: nowrap; } .axis span.d { font-weight: 600; color: var(--zs-ink); transform: none; }
  .pnow { display: flex; align-items: baseline; gap: 10px; margin-bottom: 6px; }
  .pnow b { font-size: 26px; font-weight: 650; letter-spacing: -.03em; color: var(--zs-ink); }
  .pnow span { font-size: 12.5px; color: var(--zs-ink2); }
  .plan { display: grid; gap: 0; margin-top: 10px; }
  .plan div { display: grid; grid-template-columns: 88px 1fr auto; gap: 8px; padding: 7px 0; border-top: 1px solid var(--zs-line); font-size: 13px; color: var(--zs-ink); }
  .plan div:first-child { border-top: 0; }
  .plan .t { color: var(--zs-ink2); font-variant-numeric: tabular-nums; }
  .plan .c { color: var(--zs-ink2); font-variant-numeric: tabular-nums; }
  .plan .nw { color: var(--zs-save); font-weight: 600; }
  .devs { display: grid; gap: 0; }
  .dev { display: grid; grid-template-columns: 34px 1fr auto; gap: 12px; align-items: center; padding: 9px 0; border-top: 1px solid var(--zs-line); }
  .dev:first-child { border-top: 0; padding-top: 2px; }
  .dev .ic { width: 34px; height: 34px; border-radius: 11px; display: grid; place-items: center; background: var(--zs-chip); color: var(--zs-ink); }
  .dev.on .ic { background: color-mix(in srgb, var(--zs-sun) 26%, transparent); }
  .dev .ic svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .dev b { display: block; font-size: 14px; font-weight: 600; color: var(--zs-ink); }
  .dev span { display: block; font-size: 12.5px; color: var(--zs-ink2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dev .kw { font-size: 15px; font-weight: 600; color: var(--zs-ink); font-variant-numeric: tabular-nums; }
  .empty { color: var(--zs-ink2); font-size: 13.5px; padding: 6px 0; }
  /* laadkaart (lijntekening) */
  .ev svg { width: 100%; height: auto; display: block; overflow: visible; }
  .ev .ln { fill: none; stroke: var(--zs-ink); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  .ev .thin { stroke-width: 1.1; opacity: .7; } .ev .ground { stroke-width: 1.2; opacity: .45; }
  .ev .hub { fill: var(--zs-ink); } .ev .tl { fill: none; stroke: #d93d3d; stroke-width: 2; stroke-linecap: round; }
  .ev .cable { fill: none; stroke: var(--zs-ink); stroke-width: 1.6; stroke-linecap: round; }
  .ev .dots { fill: none; stroke: var(--zs-sun); stroke-width: 3.4; stroke-linecap: round; stroke-dasharray: 0 9; opacity: 0; }
  .ev .port { fill: var(--card-background-color, #fff); stroke: var(--zs-ink); stroke-width: 1.4; }
  .ev .led { fill: var(--zs-ink2); }
  .ev .sbg { stroke: color-mix(in srgb, var(--zs-ink) 16%, transparent); stroke-width: 2.6; stroke-linecap: round; }
  .ev .sfg { stroke: var(--zs-save); stroke-width: 2.6; stroke-linecap: round; }
  .ev .mk { stroke-width: 1.3; stroke-linecap: round; } .ev .tgt { stroke: var(--zs-ink); } .ev .mn { stroke: var(--zs-warn); }
  .ev.plugged .cable { stroke: var(--zs-sun); stroke-width: 2; } .ev.plugged .dots { opacity: 1; filter: drop-shadow(0 0 2.5px var(--zs-sun)); }
  .ev.plugged .port { stroke: var(--zs-sun); fill: color-mix(in srgb, var(--zs-sun) 20%, transparent); } .ev.plugged .led { fill: var(--zs-sun); }
  .ev.charging .dots { animation: zsflow .7s linear infinite; } .ev.charging .sfg { stroke: var(--zs-sun); filter: drop-shadow(0 0 3px var(--zs-sun)); }
  .ev.charging .led { animation: zsblink 1.4s ease-in-out infinite; }
  @keyframes zsflow { to { stroke-dashoffset: -9; } } @keyframes zsblink { 50% { opacity: .35; } }
  @media (prefers-reduced-motion: reduce) { .ev .dots, .ev .led { animation: none !important; } }
  .evst { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-top: 6px; }
  .evst .pct { font-size: 32px; font-weight: 650; letter-spacing: -.04em; color: var(--zs-ink); }
  .evst .pct small { font-size: 14px; color: var(--zs-ink2); font-weight: 500; letter-spacing: 0; margin-left: 6px; }
  .evst .st { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; color: var(--zs-ink2); }
  .evst .st i { width: 8px; height: 8px; border-radius: 50%; background: var(--zs-ink2); }
  .evst .st.on i { background: var(--zs-sun); box-shadow: 0 0 0 4px color-mix(in srgb, var(--zs-sun) 25%, transparent); }
  .evplan { font-size: 13px; color: var(--zs-ink2); margin-top: 4px; }
  .evplan b { color: var(--zs-ink); font-weight: 600; }
`;

const ZS_ICON = {
  goed: '<path d="M5 12.5l4.2 4.2L19 7"/>', neutraal: '<path d="M6 12h12"/>', wachten: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  zon: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  prijs: '<path d="M4 17l5-5 4 4 7-8"/><path d="M15 8h5v5"/>', weer: '<path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/>',
  tip: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  boiler: '<path d="M12 2.5c3 4 6.5 7.5 6.5 11.5a6.5 6.5 0 0 1-13 0c0-4 3.5-7.5 6.5-11.5z"/>',
  ev: '<path d="M5 16V11l2-5h10l2 5v5M3.5 16h17M7 16v2M17 16v2M6 11h12"/>',
  heatpump: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="10" cy="12" r="4"/><path d="M17 9v6"/>',
  generic: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><circle cx="12" cy="13" r="4.5"/><path d="M8 6.5h2"/>',
  batt: '<rect x="6" y="5" width="12" height="16" rx="2.5"/><path d="M10 3h4M12 9l-2 4h4l-2 4"/>',
};

const zsEur = (v) => v == null ? "–" : (v < -0.004 ? "−" : "") + "€\u00a0" + Math.abs(v).toFixed(2).replace(".", ",");
const zsEsc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const zsKw = (w) => (Math.abs(w || 0) / 1000).toFixed(1).replace(".", ",");

class ZonnestuurBase extends HTMLElement {
  setConfig(config) { this._config = Object.assign({ entity: "sensor.zonnestuur" }, config || {}); this._key = null; }
  set hass(hass) {
    this._hass = hass;
    const st = hass.states[this._config.entity];
    const key = st ? st.last_updated + (hass.themes && hass.themes.darkMode) : "none";
    if (key === this._key) return;
    this._key = key;
    this.classList.toggle("dark", !!(hass.themes && hass.themes.darkMode));
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.addEventListener("click", (e) => { if (!e.target.closest("[data-noopen]")) this._open(); });
    }
    const a = st ? st.attributes : null;
    this.shadowRoot.innerHTML = `<style>${ZS_CSS}</style><ha-card>${a && a.moment ? this.render(a) : `<div class="empty">Zonnestuur is nog niet bereikbaar. Staat de add-on aan?</div>`}</ha-card>`;
  }
  _open() {
    const a = this._hass && this._hass.states[this._config.entity];
    const url = (a && a.attributes.url) || "";
    if (!url) return;
    history.pushState(null, "", url);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  }
  getCardSize() { return 4; }
  static getStubConfig() { return { entity: "sensor.zonnestuur" }; }
}

class ZonnestuurCard extends ZonnestuurBase {
  render(a) {
    const m = a.moment || {}, lvl = m.level || "neutraal", S = a.save || {};
    const tips = (a.tips || []).map((t) => `<div class="tip"><span class="ic"><svg viewBox="0 0 24 24">${ZS_ICON[t.kind] || ZS_ICON.tip}</svg></span><span>${zsEsc(t.t)}</span>${t.eur_year ? `<span class="g">+ € ${Math.round(t.eur_year)}/jaar</span>` : "<span></span>"}</div>`).join("");
    return `<div class="head"><span class="verdict ${lvl}"><svg viewBox="0 0 24 24">${ZS_ICON[lvl] || ZS_ICON.neutraal}</svg>${zsEsc(m.word || "")}</span><span class="brand"><i></i>Zonnestuur</span></div>
      ${m.text ? `<p class="why">${zsEsc(m.text)}</p>` : ""}
      ${this._config.besparing === false ? "" : `<div class="save"><div class="big num">${zsEur(S.month)}</div><div class="lbl">bespaard deze maand${S.pace ? ` · in dit tempo ± € ${S.pace} per jaar` : ""}</div>
      <div class="row3"><div><span>Vandaag</span><b class="num">${zsEur(S.today)}</b></div><div><span>Dit jaar</span><b class="num">${zsEur(S.year)}</b></div><div><span>Totaal</span><b class="num">${zsEur(S.total)}</b></div></div></div>`}
      ${this._config.tips === false || !tips ? "" : `<div class="tips">${tips}</div>`}`;
  }
  getCardSize() { return 6; }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }
}

class ZonnestuurBesparingCard extends ZonnestuurBase {
  render(a) {
    const S = a.save || {};
    return `<div class="head"><span class="title">Bespaard</span><span class="brand"><i></i>Zonnestuur</span></div>
      <div class="big num">${zsEur(S.month)}</div><div class="lbl">deze maand · vandaag ${zsEur(S.today)}</div>`;
  }
  getCardSize() { return 2; }
  getGridOptions() { return { columns: 6, rows: 2, min_columns: 3 }; }
}

class ZonnestuurPrijsCard extends ZonnestuurBase {
  render(a) {
    const P = a.price || {}, H = P.h || [];
    if (!H.length) return `<div class="head"><span class="title">Stroomprijs</span></div><div class="empty">Geen prijzen (vast contract of nog niet opgehaald).</div>`;
    const now = Date.now() / 1000, ps = H.map((r) => r[1] || 0), hi = Math.max(0.05, ...ps), lo = Math.min(0, ...ps);
    const bars = H.map((r) => {
      const h = Math.max(4, ((r[1] - lo) / (hi - lo)) * 100);
      const cls = [r[2], r[0] + 3600 <= now ? "past" : "", now >= r[0] && now < r[0] + 3600 ? "now" : "", r[3] ? "pl" : ""].join(" ");
      return `<i class="${cls}" style="height:${h.toFixed(0)}%" title="${new Date(r[0] * 1000).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })} ${zsEur(r[1])}"></i>`;
    }).join("");
    const hh = (ts) => new Date(ts * 1000).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
    const plan = (a.plan || []).map((p) => `<div><span class="t">${zsEsc(p.s)}–${zsEsc(p.e)}${p.day ? " " + p.day : ""}</span><span>${p.now ? '<span class="nw">nu</span> ' : ""}<b>${zsEsc(p.n)}</b> ${zsEsc(p.w)}</span><span class="c">${p.eur ? "± " + zsEur(p.eur) : ""}</span></div>`).join("");
    return `<div class="head"><span class="title">Stroomprijs en planning</span><span class="brand"><i></i>Zonnestuur</span></div>
      <div class="pnow"><b class="num">${zsEur(P.now).replace(/(\d),(\d\d)$/, "$1,$2")}</b><span>per kWh nu${P.avg ? ` · gemiddeld ${zsEur(P.avg)}` : ""}</span></div>
      <div class="bars" role="img" aria-label="Stroomprijs per uur">${bars}</div>
      <div class="axis">${H.map((r, i) => { const h = new Date(r[0] * 1000).getHours(); const left = (i / H.length * 100).toFixed(1);
        return h === 0 ? `<span class="d" style="left:${left}%">${i === 0 ? "vandaag" : "morgen"}</span>` : h === 12 || h === 18 ? `<span style="left:${left}%">${h}:00</span>` : ""; }).join("")}</div>
      ${this._config.planning === false ? "" : plan ? `<div class="plan">${plan}</div>` : `<div class="empty" style="margin-top:8px">Niets gepland de komende 24 uur.</div>`}`;
  }
  getCardSize() { return 5; }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }
}

function zsCar(ev, charging) {
  const plugged = ev.plug === true || (ev.plug == null && charging), x0 = 160, w = 96, f = Math.max(0, Math.min(100, ev.soc ?? 0)) / 100;
  const cable = plugged ? "M34 90 C34 124 74 128 94 114 S114 92 119 86" : "M34 90 C34 116 46 122 58 118";
  const mx = (x0 + w * (ev.min || 20) / 100).toFixed(1), tx = (x0 + w * (ev.target || 80) / 100).toFixed(1);
  return `<div class="ev ${plugged ? "plugged" : ""} ${charging ? "charging" : ""}"><svg viewBox="0 0 360 140" role="img" aria-label="${zsEsc(ev.car)} ${ev.soc ?? "?"}%">
    <path class="ln ground" d="M8 127.5 H352"/>
    <path class="ln" d="M24 34 h20 a10 10 0 0 1 10 10 v36 a10 10 0 0 1 -10 10 h-20 a10 10 0 0 1 -10 -10 v-36 a10 10 0 0 1 10 -10 z M26 44 h16"/><circle class="led" cx="34" cy="62" r="2.6"/>
    <path class="cable" d="${cable}"/><path class="dots" d="${cable}"/>
    ${plugged ? "" : `<path class="ln" d="M58 113.5 h9 a3.5 3.5 0 0 1 3.5 3.5 v3 a3.5 3.5 0 0 1 -3.5 3.5 h-9 z M70.5 116 h6 M70.5 121 h6"/>`}
    <path class="ln" d="M108 108 C100 108 97 104 97 98 L97 88 C97 82 100 79 106 77 L118 74 C130 62 146 52 166 48 C190 43 218 42 236 44 C252 46 266 56 280 64 C300 66 321 69 332 74 C338 77 341 82 341 90 L341 100 C341 105 338 108 333 108 L304 108 A22 22 0 0 0 260 108 L152 108 A22 22 0 0 0 108 108 Z"/>
    <path class="ln thin" d="M148 64 C158 55.5 177 50.5 200 49.5 L237 50 C249 52 259 57.5 267 64 Z M204 49.8 L202 64 M201 67 C203 82 203 95 201 107 M150 67 L147 103 M120 76 C170 72 260 70 330 75 M180 72 h9 M228 72 h9"/>
    <path class="ln" d="M323 74 C331 74.5 336 77 339 81"/><path class="tl" d="M99 82 L109 80"/>
    <circle class="ln" cx="130" cy="108" r="18.5"/><circle class="ln thin" cx="130" cy="108" r="8"/><circle class="hub" cx="130" cy="108" r="1.8"/>
    <circle class="ln" cx="282" cy="108" r="18.5"/><circle class="ln thin" cx="282" cy="108" r="8"/><circle class="hub" cx="282" cy="108" r="1.8"/>
    <circle class="port" cx="119" cy="86" r="3.4"/>
    <path class="sbg" d="M${x0} 101 H${x0 + w}"/>
    ${ev.soc != null ? `<path class="sfg" d="M${x0} 101 H${(x0 + w * f).toFixed(1)}"/><path class="mk mn" d="M${mx} 98 V104"/><path class="mk tgt" d="M${tx} 97 V105"/>` : ""}
  </svg></div>`;
}

class ZonnestuurAutoCard extends ZonnestuurBase {
  render(a) {
    const d = (a.devices || []).find((x) => x.ev && (!this._config.device || x.id === this._config.device));
    if (!d) return `<div class="head"><span class="title">Auto laden</span><span class="brand"><i></i>Zonnestuur</span></div><div class="empty">Nog geen auto gekoppeld. Koppel hem in Zonnestuur.</div>`;
    const e = d.ev, charging = d.on && d.w > 50, plugged = e.plug === true || (e.plug == null && d.on);
    const st = charging ? `Laadt · ${zsKw(d.w)} kW` : plugged ? "Stekker erin" : e.plug === false ? "Stekker eruit" : "Wacht";
    return `<div class="head"><span class="title">${zsEsc(d.name)}</span><span class="brand"><i></i>Zonnestuur</span></div>
      ${zsCar(e, charging)}
      <div class="evst"><span class="pct num">${e.soc != null ? e.soc + "%" : "–"}<small>${zsEsc(e.car)}${e.km != null ? ` · ${e.km} km` : ""}</small></span><span class="st ${plugged ? "on" : ""}"><i></i>${st}</span></div>
      <div class="evplan">${e.plan ? `Gepland <b>${zsEsc(e.plan)}</b>${e.eur ? ` · <b>${zsEur(e.eur)}</b>` : ""} · tot ${e.target}%` : `Doel ${e.target}% · minimum ${e.min}%`}</div>`;
  }
  getCardSize() { return 5; }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }
}

class ZonnestuurApparatenCard extends ZonnestuurBase {
  render(a) {
    const rows = (a.devices || []).map((d) => `<div class="dev ${d.on ? "on" : ""}"><span class="ic"><svg viewBox="0 0 24 24">${ZS_ICON[d.kind] || ZS_ICON.generic}</svg></span>
      <span><b>${zsEsc(d.name)}</b><span>${d.on ? "Aan" : "Uit"} · ${zsEsc(d.why || "")}</span></span><span class="kw">${d.on && d.w ? zsKw(d.w) + " kW" : ""}</span></div>`);
    for (const b of a.batteries || []) rows.push(`<div class="dev ${Math.abs(b.w) > 30 ? "on" : ""}"><span class="ic"><svg viewBox="0 0 24 24">${ZS_ICON.batt}</svg></span>
      <span><b>${zsEsc(b.name || "Thuisbatterij")}</b><span>${b.soc != null ? b.soc + "%" : ""}${b.action ? " · " + zsEsc({ auto: "zelf gebruiken", save: "vasthouden", charge: "laden van het net", export: "verkopen aan het net" }[b.action] || b.action) : ""}</span></span><span class="kw">${b.w ? zsKw(b.w) + " kW" : ""}</span></div>`);
    return `<div class="head"><span class="title">Apparaten</span><span class="brand"><i></i>Zonnestuur</span></div>
      <div class="devs">${rows.join("") || '<div class="empty">Nog geen apparaten.</div>'}</div>`;
  }
  getCardSize() { return 4; }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }
}

// ------------------------------------------------------------------ Nest Hub / wandscherm: groot en rustig, leesbaar van de bank
const ZS_HUB_CSS = `
  /* ===== Zonnestuur op de Nest Hub: Daglicht (kaarten 1.11, Zonnestuur 0.102.0) =====
     Overdag licht papier, na zonsondergang warm zwart, 's nachts gedimd en warm. Eén hoofdboodschap groot in een eigen vlak;
     de rest rustig. Basis werkt op de oude Cast-browser (Chrome 90): vaste kleuren en vh. Waar het kan: container queries. */
  :host { display: block; }
  .hub { --u: 1vh; --w: 1vw;
    --bg: #edf3fa; --vlak: #ffffff; --vlak2: #e3ebf4; --ink: #0f1720; --ink2: #475363; --ink3: #5b6777; --lijn: rgba(15,35,65,.10);
    --schaduw: 0 1px 2px rgba(15,35,65,.06), 0 14px 30px -22px rgba(15,35,65,.36);
    --zon: #ffab1f; --knop: #ffb02e; --knop-ink: #1a1203; --groen: #0b7a4b; --rood: #b4301f; --net: #2468d2; --bat: #0b7f86; --auto: #6b4ce0;
    --held: #ffffff; --held-ink: #0f1720; --held-acc: #0b7a4b;
    --bar: rgba(15,35,65,.14); --bar-ch: #7cc9a3; --bar-blk: #0b7a4b; --bar-dr: #e3998c;
    --lucht-a: #8ec9f0; --lucht-b: #dcefff;
    position: relative; overflow: hidden; box-sizing: border-box; height: var(--zs-hub-h, 100vh); min-height: 360px;
    background: var(--bg); color: var(--ink); font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    padding: 4.4vh 4.6vw 3.8vh; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; grid-template-columns: minmax(0, 1fr); gap: 2.2vh;
    -webkit-font-smoothing: antialiased; transition: background-color 1.2s ease, color 1.2s ease; }
  @supports (height: 1cqh) { .hub { container-type: size; --u: 1cqh; --w: 1cqw; } }
  .hub.donker { --bg: #0b0f16; --vlak: #151a23; --vlak2: #1d2430; --ink: #f1f4f8; --ink2: #b1b8c2; --ink3: #8f98a4; --lijn: rgba(255,255,255,.08);
    --schaduw: inset 0 1px 0 rgba(255,255,255,.04), 0 18px 40px -28px rgba(0,0,0,.9);
    --zon: #ffb547; --knop: #ffb547; --groen: #45d69a; --rood: #ff7a66; --net: #8bbcff; --bat: #4fd1c5; --auto: #b9a3ff;
    --held: #151a23; --held-ink: #f1f4f8; --held-acc: #45d69a;
    --bar: rgba(255,255,255,.12); --bar-ch: #2f8f63; --bar-blk: #45d69a; --bar-dr: #9b4136; --lucht-a: #1d2d57; --lucht-b: #0e1630; }
  .hub.f-schemer { --lucht-a: #3b3f78; --lucht-b: #e39a6b; }
  .hub.f-bewolkt { --lucht-a: #9fb0be; --lucht-b: #dfe6ec; }
  /* de toestand bepaalt het hoofdvlak: goedkoop = groen, duur = rood, wachten = rustig */
  .hub.goed { --held: #dcf4e7; --held-ink: #0b3a25; --held-acc: #0b7a4b; }
  .hub.piek { --held: #f9e2dc; --held-ink: #4a1209; --held-acc: #b4301f; }
  .hub.donker.goed { --held: #10281d; --held-ink: #e6f7ee; --held-acc: #45d69a; }
  .hub.donker.piek { --held: #2b1612; --held-ink: #fbe9e5; --held-acc: #ff7a66; }
  .hub > * { position: relative; min-width: 0; }
  .num, .clock, .h, .prijs b { font-variant-numeric: tabular-nums; }

  /* kopregel */
  .top { display: flex; justify-content: space-between; align-items: center; gap: 2vw; z-index: 3; font-size: 2.9vh; font-size: calc(2.9 * var(--u)); }
  .brand { display: inline-flex; align-items: center; gap: .55em; font: 700 1em/1 "Inter Tight", Inter, sans-serif; letter-spacing: -.01em; color: var(--ink); min-width: 0; white-space: nowrap; }
  .brand .logo { width: 1.55em; height: 1.55em; flex: none; }
  .brand .sv { font: 600 .82em/1 Inter, sans-serif; color: var(--groen); background: rgba(17,119,74,.11); padding: .45em .8em; border-radius: 99px; margin-left: .3em; }
  .hub.donker .brand .sv { background: rgba(69,214,154,.13); }
  .groet { color: var(--ink); }
  .tr { display: flex; align-items: center; gap: 1.4vw; }
  .clock { font: 650 1.25em/1 "Inter Tight", Inter, sans-serif; letter-spacing: -.02em; color: var(--ink); }
  .rknop { display: inline-flex; align-items: center; gap: .5em; min-height: 48px; padding: 0 1.05em; border-radius: 99px; border: 0; font: 650 .9em/1 Inter, sans-serif;
    cursor: pointer; -webkit-tap-highlight-color: transparent; transition: transform .15s ease; }
  .rknop.aan { background: var(--vlak); color: var(--ink); box-shadow: var(--schaduw), 0 0 0 1px var(--lijn); }
  .rknop.aan svg { color: var(--zon); }
  .rknop.uit { background: var(--vlak2); color: var(--ink); }
  .rknop:active { transform: scale(.95); }
  .rknop svg { width: 1em; height: 1em; }
  .radio { display: inline-flex; align-items: center; gap: .55em; padding: .45em .9em; border-radius: 99px; background: var(--vlak2); color: var(--ink); font-size: .85em; font-weight: 600; }
  .radio.tik { background: var(--knop); color: var(--knop-ink); cursor: pointer; }
  .eq { display: inline-flex; align-items: flex-end; gap: 2px; height: .9em; }
  .eq i { width: 3px; height: 35%; border-radius: 1px; background: var(--zon); }
  .radio.tik .eq i { background: var(--knop-ink); }
  .radio.speelt .eq i { animation: zseq 1.1s ease-in-out infinite; }
  .radio.speelt .eq i:nth-child(2) { animation-delay: -.4s; } .radio.speelt .eq i:nth-child(3) { animation-delay: -.8s; }
  @keyframes zseq { 0%, 100% { height: 30%; } 50% { height: 100%; } }
  .rv { position: fixed; right: 0; bottom: 0; width: 4px; height: 4px; opacity: .02; pointer-events: none; }

  /* midden: links de boodschap, rechts het huis in de lucht van nu */
  .mid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 52%); gap: 3vw; align-items: stretch; min-height: 0; }
  .mid.zonder-huis { grid-template-columns: minmax(0, 1fr); }
  .links { display: flex; flex-direction: column; justify-content: center; gap: 1.6vh; gap: calc(1.6 * var(--u)); min-height: 0; }
  .held { background: var(--held); color: var(--held-ink); border-radius: 26px; padding: 2.8vh 2.6vw 3vh; padding: calc(2.8 * var(--u)) calc(2.6 * var(--w)) calc(3 * var(--u));
    box-shadow: var(--schaduw); transition: background-color 1s ease; min-width: 0; }
  .status { display: flex; align-items: center; gap: .5em; font-size: 2.9vh; font-size: calc(2.9 * var(--u)); font-weight: 650; color: var(--held-acc); }
  .status i { width: .62em; height: .62em; border-radius: 50%; background: currentColor; flex: none; }
  .hub.goed:not(.lite) .status i { animation: zspuls 2.4s ease-in-out infinite; }
  @keyframes zspuls { 0%, 100% { box-shadow: 0 0 0 0 rgba(17,119,74,.45); } 50% { box-shadow: 0 0 0 .45em rgba(17,119,74,0); } }
  .h { font: 780 12.5vh/.92 "Inter Tight", Inter, sans-serif; font-size: calc(12.5 * var(--u)); letter-spacing: -.05em; margin-top: .9vh; white-space: nowrap; }
  .sub { margin-top: 1vh; font-size: 3.2vh; font-size: calc(3.2 * var(--u)); font-weight: 600; opacity: .78; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .prijs { margin-top: 1.8vh; display: flex; align-items: baseline; flex-wrap: wrap; gap: .25em .55em; font-size: 2.6vh; font-size: calc(2.6 * var(--u)); }
  .prijs b { font: 700 1.6em/1 "Inter Tight", Inter, sans-serif; letter-spacing: -.03em; }
  .prijs span { opacity: .75; }
  .prijs em { font-style: normal; font-weight: 650; font-size: .9em; padding: .3em .7em; border-radius: 99px; background: rgba(17,119,74,.13); color: var(--groen); }
  .hub.donker .prijs em { background: rgba(69,214,154,.14); }
  .prijs em.duur { background: rgba(180,48,31,.12); color: var(--rood); }
  .hub.donker .prijs em.duur { background: rgba(255,122,102,.14); }
  .do { display: flex; align-items: center; gap: .6em; font-size: 2.7vh; font-size: calc(2.7 * var(--u)); color: var(--ink); font-weight: 550; }
  .do span { display: inline-grid; place-items: center; width: 1.8em; height: 1.8em; border-radius: 30%; background: var(--vlak); box-shadow: var(--schaduw); color: var(--groen); flex: none; }
  .do svg, .status svg { width: 1em; height: 1em; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .regelt { font-size: 2.5vh; font-size: calc(2.5 * var(--u)); color: var(--ink2); display: flex; gap: .45em 1.1em; flex-wrap: wrap; overflow: hidden; max-height: 1.5em; line-height: 1.5; }
  .regelt b { color: var(--ink); font-weight: 650; margin-right: .3em; font-variant-numeric: tabular-nums; }
  .regelt .pl { color: var(--ink3); }
  .regelt span { white-space: nowrap; }

  .hubhuis { position: relative; min-height: 0; display: flex; align-items: flex-end; justify-content: flex-end; }
  /* de lucht van het moment, zonder kader: loopt naar alle kanten weg in de achtergrond */
  .hubhuis::before { content: ""; position: absolute; inset: -6% -8% 2% -4%; pointer-events: none; border-radius: 50%;
    background: radial-gradient(closest-side, var(--lucht-b), rgba(220,239,255,0)); opacity: .9; }
  .hub.donker .hubhuis::before { background: radial-gradient(closest-side, var(--lucht-a), rgba(29,45,87,0)); opacity: .85; }
  .hub.f-schemer .hubhuis::before { background: radial-gradient(closest-side, rgba(227,154,107,.55), rgba(59,63,120,0)); }
  .hstage { position: relative; height: 100%; max-height: 100%; aspect-ratio: 436 / 204; max-width: 100%; }
  .hstage .hz { width: 100%; height: 100%; display: block; overflow: visible;
    -webkit-mask-image: linear-gradient(180deg, #000 82%, transparent); mask-image: linear-gradient(180deg, #000 82%, transparent); }
  .hstage .hz .hz-labels, .hstage .hz > rect[fill="none"] { display: none; }
  .hch { position: absolute; display: flex; align-items: center; gap: .45em; padding: .32em .75em .32em .32em; border-radius: 14px; background: var(--vlak); color: var(--ink);
    box-shadow: var(--schaduw), 0 0 0 1px var(--lijn); font-size: 2.6vh; font-size: calc(2.6 * var(--u)); line-height: 1.15; z-index: 2; }
  .hch .i { width: 1.9em; height: 1.9em; border-radius: 10px; display: grid; place-items: center; background: var(--vlak2); color: var(--k); }
  .hch .i svg { width: 1.15em; height: 1.15em; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .hch small { display: block; font-size: .78em; color: var(--ink2); font-weight: 550; }
  .hch b { display: block; font: 700 1em/1.1 "Inter Tight", Inter, sans-serif; white-space: nowrap; }
  .hch.zon { --k: var(--zon); left: -3%; top: 4%; } .hch.bat { --k: var(--bat); left: -3%; top: 30%; }
  .hch.net { --k: var(--net); left: -3%; bottom: 6%; } .hch.net.terug { --k: var(--groen); } .hch.auto { --k: var(--auto); right: 2%; bottom: 6%; }

  /* onder: tegels, prijs per uur, nieuws */
  .onder { display: flex; flex-direction: column; gap: 1.6vh; gap: calc(1.6 * var(--u)); min-width: 0; }
  .mid, .onder { zoom: var(--zs-zoom, 1); }
  .info { display: flex; gap: 1.4vw; flex-wrap: wrap; overflow: hidden; height: 9.6vh; height: calc(9.6 * var(--u)); }
  .chip { height: 100%; box-sizing: border-box; white-space: nowrap; display: flex; align-items: center; gap: .7em; padding: 0 1.1em 0 .8em; border-radius: 18px;
    background: var(--vlak); box-shadow: var(--schaduw), 0 0 0 1px var(--lijn); font-size: 2.3vh; font-size: calc(2.3 * var(--u)); }
  .chip b { display: block; font-size: 1.08em; font-weight: 680; letter-spacing: -.01em; line-height: 1.15; }
  .chip span { display: block; color: var(--ink2); font-size: .9em; line-height: 1.2; }
  .chip.nu { box-shadow: var(--schaduw), inset 0 0 0 2px var(--bin, var(--zon)); }
  .chip.nu span { color: var(--ink); }
  .bin { width: 1.7em; height: auto; flex: none; }
  .wx { width: 1.8em; height: 1.8em; flex: none; fill: none; stroke: var(--ink); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .wx .sun { stroke: var(--zon); } .wx .rain { stroke: var(--net); }

  .strip { position: relative; display: flex; align-items: flex-end; gap: .35vw; height: 9.5vh; height: calc(9.5 * var(--u)); }
  .strip.met-label { margin-top: 3.4vh; margin-top: calc(3.4 * var(--u)); }
  .strip i { flex: 1; border-radius: 5px 5px 2px 2px; background: var(--bar); min-height: 4px; transition: height .6s ease; }
  .strip i.ch { background: var(--bar-ch); }
  .strip i.blk { background: var(--bar-blk); }
  .strip i.dr { background: var(--bar-dr); }
  .strip i.past { opacity: .35; }
  .strip i.now { box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--ink); }
  .blklab { position: absolute; top: -.5em; transform: translate(-50%, -100%); white-space: nowrap; font-size: 2vh; font-size: calc(2 * var(--u)); font-weight: 680;
    color: #fff; background: var(--bar-blk); padding: .25em .7em; border-radius: 99px; }
  .hub.donker .blklab { color: #06150e; }
  /* 1.13: ook het duurste uur dat nog komt krijgt een label, en de prijs staat erbij (leesbaar vanaf de bank) */
  .blklab.duur { background: var(--bar-dr); color: #fff; }
  .hub.donker .blklab.duur { color: #1c0906; }
  .blklab b { font-weight: 800; }
  @supports (corner-shape: squircle) { .held, .hch, .tegel, .nws { corner-shape: squircle; } .held { border-radius: 38px; } }
  .ax { position: relative; height: 1.3em; color: var(--ink3); font-size: 1.9vh; font-size: calc(1.9 * var(--u)); margin-top: -.4vh; font-variant-numeric: tabular-nums; }
  .ax span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
  .ax span.d { transform: none; color: var(--ink2); font-weight: 650; }
  .plijn { position: relative; height: 9vh; }
  .plijn svg { width: 100%; height: 100%; display: block; overflow: visible; }
  .plijn path[stroke] { stroke: var(--groen); } .plijn stop { stop-color: var(--groen); }
  .plijn .nu { position: absolute; top: 0; bottom: 0; width: 0; border-left: 2px dashed var(--ink3); }
  .plijn .nu i { position: absolute; left: -7px; width: 12px; height: 12px; border-radius: 50%; background: var(--ink); box-shadow: 0 0 0 3px var(--bg); transform: translateY(-50%); }
  .plijn .blkl { position: absolute; top: 0; bottom: 0; border-radius: 10px; background: rgba(17,119,74,.12); }
  .plijn .blkl b { position: absolute; top: -.2em; left: 50%; transform: translate(-50%, -100%); white-space: nowrap; font-size: 1.9vh; color: #fff; font-weight: 650; background: var(--bar-blk); padding: .2em .6em; border-radius: 99px; }

  .news { position: relative; overflow: hidden; display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 1.6vw;
    padding: 1.4vh 1.6vw; border-radius: 18px; background: var(--vlak); box-shadow: var(--schaduw), 0 0 0 1px var(--lijn); }
  .news .src { display: grid; justify-items: start; gap: 4px; }
  .news .src b { font-size: 1.9vh; font-size: calc(1.9 * var(--u)); font-weight: 800; letter-spacing: .06em; color: var(--bg); background: var(--nc, var(--ink)); padding: .25em .6em; border-radius: 7px; }
  .news .src time { font-size: 1.8vh; font-size: calc(1.8 * var(--u)); color: var(--ink3); white-space: nowrap; }
  .news .kop { font: 620 3vh/1.25 "Inter Tight", Inter, sans-serif; font-size: calc(3 * var(--u)); letter-spacing: -.01em; color: var(--ink);
    display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
  .news .kop.in { animation: zsfade .9s ease; }
  .news .np { position: absolute; left: 0; bottom: 0; height: 3px; width: 100%; background: var(--zon); opacity: .7; transform-origin: left; animation: zsnp 15s linear forwards; }
  @keyframes zsnp { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  @keyframes zsfade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
  .empty { align-self: center; font-size: 22px; color: var(--ink2); }

  /* dichtbij: na een tik 30 seconden meer (wat Zonnestuur regelt, per apparaat), daarna weer rustig */
  .meer { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.2vh 1.4vw; }
  .meer .rij { display: flex; align-items: center; gap: .8em; padding: 1.3vh 1.2vw; border-radius: 18px; background: var(--vlak); box-shadow: var(--schaduw), 0 0 0 1px var(--lijn);
    font-size: 2.4vh; font-size: calc(2.4 * var(--u)); }
  .meer .rij b { font: 700 1.15em/1 "Inter Tight", Inter, sans-serif; font-variant-numeric: tabular-nums; min-width: 3.2em; }
  .meer .rij span { color: var(--ink2); } .meer .rij strong { color: var(--ink); font-weight: 650; display: block; }
  .meer .rij.nu b { color: var(--groen); }
  .meer.met-doe { grid-template-columns: repeat(auto-fill, minmax(380px, 1fr)); }
  .meer .rij.doe > div:nth-child(2) { flex: 1 1 auto; min-width: 0; }
  .meer .rij.doe strong, .meer .rij.doe span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .meer .rij.doe b { min-width: 2.2em; }
  .meer .doe-k { display: flex; gap: .5em; flex: none; }
  .meer .doe-k button { font: 650 .78em/1 Inter, sans-serif; color: var(--ink); background: var(--bg); border: 0; border-radius: 99px; padding: .7em .85em; min-height: 44px; box-shadow: 0 0 0 1px var(--lijn); cursor: pointer; white-space: nowrap; }
  .meer .doe-k button:active { transform: scale(.96); }
  .meer .doe-ok { font-style: normal; font-weight: 650; color: var(--groen); white-space: nowrap; }
  .meer-kop { display: flex; justify-content: space-between; align-items: baseline; font-size: 2.4vh; font-size: calc(2.4 * var(--u)); color: var(--ink2); }
  .meer-kop b { color: var(--ink); font-weight: 700; }
  .hub.dicht .meer { animation: zsfade .4s ease; }

  /* nacht: gedimd en warm, alleen de klok en wanneer het goedkoop is (zoals een nachtklok) */
  .hub.nacht { --bg: #000; --ink: #c0553a; --ink2: #8a3e2b; --vlak2: #140806; --knop: #5a2416; --knop-ink: #f1b8a3; }
  .nmid { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
  .nklok { font: 300 26vh/1 "Inter Tight", Inter, system-ui, sans-serif; letter-spacing: -.04em; font-variant-numeric: tabular-nums; color: var(--ink); }
  .nreg { margin-top: 2vh; font-size: 3.4vh; color: var(--ink2); }
  .hub.nacht .brand, .hub.nacht .clock { color: var(--ink2); } .hub.nacht .brand .logo { opacity: .5; }

  /* kleinere schermen (Nest Hub 1024×600) en staand */
  @media (max-height: 640px) { .brand .sv { display: none; } }
  @container (max-height: 640px) { .brand .sv { display: none; } }
  @container (max-width: 760px) { .mid { grid-template-columns: minmax(0, 1fr); } .hubhuis { display: none; } }
  @media (max-aspect-ratio: 1/1) { .mid { grid-template-columns: minmax(0, 1fr); } .hubhuis { display: none; } }
  /* Licht (Nest Hub, oud tablet): geen bewegende dingen; een te zware pagina laat de Hub vallen */
  .lite .radio.speelt .eq i { animation: none; height: 70%; }
  .lite .news .np, .lite .kop.in, .hub.lite.dicht .meer { animation: none; }
  .lite .news .np { display: none; }
  @media (prefers-reduced-motion: reduce) { .hub *, .hub { animation: none !important; transition: none !important; } }
  @supports (text-wrap: balance) { .news .kop { text-wrap: balance; } }

  /* Sfeerbeeld (1.12): een getekend landschap met het huis bovenin, dat met de zon meegaat (dag, zonsondergang, nacht).
     Het loopt naar links en naar onderen weg in de achtergrond; de tegels, prijzen en het nieuws staan op een rustige band. */
  .sfeerbeeld { position: absolute; z-index: 0; top: 0; right: 0; width: 82%; height: 72%; overflow: hidden;
    -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 38%), linear-gradient(0deg, transparent 0, #000 22%);
    -webkit-mask-composite: source-in; mask-image: linear-gradient(90deg, transparent 0, #000 38%), linear-gradient(0deg, transparent 0, #000 22%);
    mask-composite: intersect; pointer-events: none; }
  .hub.sfeer > *:not(.sfeerbeeld) { z-index: 1; }
  .hub.sfeer .hubhuis::before { display: none; }
  .sfeerbeeld .hz { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: 0; } .sfeerbeeld .hz .hz-labels { display: none; }
  .hub.sfeer .onder { background: var(--bg); margin: 0 -4.6vw -3.8vh; padding: 2vh 4.6vw 3.8vh; border-radius: 28px 28px 0 0;
    box-shadow: 0 -18px 40px -26px rgba(40,30,10,.45); }
  .hub.sfeer.donker .onder { box-shadow: 0 -18px 40px -22px rgba(0,0,0,.9); }
  .hub.sfeer .regelt { text-shadow: 0 0 12px var(--bg), 0 0 4px var(--bg); }
  .hub.sfeer .clock { background: var(--vlak); padding: .38em .7em; border-radius: 99px; text-shadow: none; }
  .hub.sfeer .brand { text-shadow: 0 0 14px var(--bg), 0 0 4px var(--bg); }
  .sfeerbeeld.strook { width: 74%; height: 44%; } .sfeerbeeld.strook svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .hub.metlucht:not(.vol) > *:not(.sfeerbeeld):not(.moment) { position: relative; z-index: 1; } .hub.metlucht:not(.vol) .clock { background: var(--vlak); padding: .38em .7em; border-radius: 99px; }
  .hub.sfeer.dicht .sfeerbeeld { height: 62%; }
`;
const ZS_HUB_ICON = {
  bolt: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6l1-8z"/>',
  wait: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  wash: '<rect x="4.5" y="3" width="15" height="18" rx="2.5"/><circle cx="12" cy="13" r="4.5"/><path d="M8 6.5h2"/>',
};

const ZS_BIN_KLEUR = { gft: "#3f9b3a", groente: "#3f9b3a", papier: "#2f6fe0", pmd: "#f08c00", plastic: "#f08c00", restafval: "#8b95a3", rest: "#8b95a3", glas: "#14a38b", textiel: "#9b5de5" };
const ZS_BIN_NAAM = { gft: "GFT", groente: "GFT", papier: "Papier", pmd: "PMD", plastic: "Plastic", restafval: "Restafval", rest: "Restafval", glas: "Glas", textiel: "Textiel" };
function zsBin(c) {
  return `<svg class="bin" viewBox="0 0 40 48" aria-hidden="true"><path d="M7 12h26l-2.6 29a3 3 0 0 1-3 2.7H12.6a3 3 0 0 1-3-2.7z" fill="${c}"/>
    <path d="M7 12h26l-.4 4.5H7.4z" fill="#000" opacity=".18"/><rect x="4" y="7" width="32" height="6" rx="2" fill="${c}"/><rect x="4" y="7" width="32" height="6" rx="2" fill="#000" opacity=".28"/>
    <rect x="15" y="4" width="10" height="4" rx="1.5" fill="${c}"/><path d="M14 20v17M20 20v17M26 20v17" stroke="#000" stroke-opacity=".16" stroke-width="2" stroke-linecap="round"/>
    <circle cx="12" cy="44" r="3.4" fill="#1b1f24" stroke="#fff" stroke-opacity=".35"/></svg>`;
}
const ZS_WX = {
  sunny: '<circle class="sun" cx="12" cy="12" r="4.2"/><path class="sun" d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
  partlycloudy: '<circle class="sun" cx="9" cy="9" r="3.4"/><path class="sun" d="M9 2.5v1.6M2.5 9h1.6M4.4 4.4l1.1 1.1M13.6 4.4l-1.1 1.1"/><path d="M8.5 19.5h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.4 1.6A2.7 2.7 0 0 0 8.5 19.5z"/>',
  cloudy: '<path d="M7 18.5h10a4 4 0 0 0 0-8 6 6 0 0 0-11.4 1.8A3.1 3.1 0 0 0 7 18.5z"/>',
  rainy: '<path d="M7 15h10a4 4 0 0 0 0-8 6 6 0 0 0-11.4 1.8A3.1 3.1 0 0 0 7 15z"/><path class="rain" d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5"/>',
  night: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
};
ZS_WX.pouring = ZS_WX.rainy; ZS_WX.lightning = ZS_WX["lightning-rainy"] = ZS_WX.rainy; ZS_WX.snowy = ZS_WX["snowy-rainy"] = ZS_WX.rainy; ZS_WX.fog = ZS_WX.windy = ZS_WX["windy-variant"] = ZS_WX.cloudy; ZS_WX["clear-night"] = ZS_WX.night;
const ZS_WX_NL = { sunny: "zonnig", "clear-night": "helder", partlycloudy: "half bewolkt", cloudy: "bewolkt", rainy: "regen", pouring: "flinke regen", lightning: "onweer", "lightning-rainy": "onweer", snowy: "sneeuw", "snowy-rainy": "natte sneeuw", fog: "mist", windy: "veel wind", "windy-variant": "veel wind", hail: "hagel" };

// sensor.zonnestuur (compact) → wat de huistekening verwacht (zoals /api/status)
function zsHuisStatus(a) {
  const h = a.huis || {};
  return {
    huis: h.z, huis_naam: h.naam, contract: h.contract, has_panels: a.panels, inverter: { pv_w: h.pv }, grid_w: h.net,
    devices: (a.devices || []).map((d) => ({ name: d.name, kind: d.kind, on: d.on, power_w: d.w, ev: d.ev ? { soc: d.ev.soc, plug: d.ev.plug } : null })),
    batteries: (a.batteries || []).map((b) => ({ soc: b.soc, power_w: b.w })),
    waarnemen: (a.waarnemen || []).map((w) => ({ naam: w.name, power_w: w.w, soc: w.soc, wie: w.wie, plug: w.plug })),
  };
}

// Het volgende goedkope blok. Alle uren boven het gemiddelde? Dan toch de goedkoopste drie uur die nog komen (zelf: true).
function zsVolgende(C, H) {
  if (C.next) return C.next;
  const kom = H.filter((r) => r[0] + 3600 > Date.now() / 1000), hm = (d) => d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
  let best = null;
  for (let i = 0; i + 3 <= kom.length; i++) { const g = (kom[i][1] + kom[i + 1][1] + kom[i + 2][1]) / 3; if (!best || g < best.g - 1e-6) best = { g, i }; }
  if (!best) return undefined;
  const v = new Date(kom[best.i][0] * 1000), t = new Date((kom[best.i + 2][0] + 3600) * 1000);
  return { from: hm(v), until: hm(t), from_ts: kom[best.i][0], until_ts: kom[best.i + 2][0] + 3600, min: Math.min(kom[best.i][1], kom[best.i + 1][1], kom[best.i + 2][1]),
    day: v.toDateString() !== new Date().toDateString(), zelf: true };
}

class ZonnestuurHubCard extends HTMLElement {
  setConfig(config) { this._config = Object.assign({ entity: "sensor.zonnestuur", tip: "Zet nu de was of vaatwasser aan", radio_cast_only: true }, config || {}); this._key = null; }
  set hass(hass) {
    this._hass = hass;
    this._radioSync();
    const st = hass.states[this._config.entity];
    const slot = Math.floor(Date.now() / 15000);
    const dicht = this._dicht && Date.now() < this._dicht;
    if (st && st.attributes.moment) this._momenten(st.attributes);
    if (window.zsExtra) this._eigen(st && st.attributes.moment ? st.attributes : null);
    if (window.zsThuis) this._deurKijk();
    const stand = this._standNu();
    const key = (st ? st.last_updated : "none") + new Date().getMinutes() + this._radioState() + (dicht ? "d" : "") + stand + (this._mom ? this._mom.t + (this._mom.id || "") : "") + this._eigenSleutel(stand);
    if (key === this._key) {
      // Alleen de nieuwskop wisselt: dan alleen die balk vervangen, niet het hele scherm opnieuw opbouwen.
      if (slot !== this._nslot && this._c) {
        this._nslot = slot;
        const old = this._c.querySelector(".news"), html = this._nieuws();
        if (old && html) { const t = document.createElement("div"); t.innerHTML = html; old.replaceWith(t.firstElementChild); }
      }
      return;
    }
    this._key = key; this._nslot = slot;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      // Vegen: naar de volgende of vorige stand (een veeg is geen tik)
      this.shadowRoot.addEventListener("pointerdown", (e) => { this._p0 = [e.clientX, e.clientY]; });
      this.shadowRoot.addEventListener("pointerup", (e) => {
        if (!this._p0) return;
        const dx = e.clientX - this._p0[0], dy = e.clientY - this._p0[1]; this._p0 = null;
        if (Math.abs(dx) < 60 || Math.abs(dx) < 1.5 * Math.abs(dy) || !window.zsStanden) return;
        this._geveegd = Date.now();
        if (this._praat || this._mom) return;
        const v = this._volg(), i = v.indexOf(this._standNu());
        this._kiesStand(v[(i + (dx < 0 ? 1 : v.length - 1)) % v.length]);
      });
      this.shadowRoot.addEventListener("click", (e) => {
        if (this._geveegd && Date.now() - this._geveegd < 400) return;
        if (this._mom && this._mom.k === "deur") { this._momWeg(); return; }
        if (this._praat) { this._praatStop(); return; }
        if (this._mom) { this._momWeg(); return; }
        if (window.zsThuis && this._thuisTik(e)) return;
        if (window.zsExtra && this._eigenTik(e)) return;
        const sk = e.target.closest("[data-stand]");
        if (sk) { this._kiesStand(sk.dataset.stand); return; }
        const her = e.target.closest("[data-her]");
        if (her) {
          const h = this._hass, a = ((h && h.states[this._config.entity]) || {}).attributes || {};
          if (a.actie && h.callService) h.callService("input_text", "set_value", { entity_id: a.actie, value: `herinner:${her.dataset.her}|${her.dataset.at || "weg"}||${Date.now() % 100000}` });
          this._herWacht = { s: her.dataset.her, at: +her.dataset.at || null, t: Date.now() };
          this._kiesStand("wanneer"); return;
        }
        const k = e.target.closest("[data-radio]");
        if (k) { this._radioKnop(k.dataset.radio === "aan"); return; }
        // Bijsturen vanaf het scherm: de opdracht gaat via een tekstveld in de koppelmotor naar Zonnestuur
        const doe = e.target.closest("[data-doe]");
        if (doe) {
          const h = this._hass, ent = h && (h.states["sensor.zonnestuur"] || {}).attributes && h.states["sensor.zonnestuur"].attributes.actie;
          if (ent && h.callService) {
            h.callService("input_text", "set_value", { entity_id: ent, value: `${doe.dataset.id}|${doe.dataset.doe}|${doe.dataset.uur || ""}|${Date.now() % 100000}` });
            this._doe = { id: doe.dataset.id, t: Date.now(), tekst: doe.dataset.zeg || "Doorgegeven" };
          }
          this._dicht = Date.now() + 30000; this._key = null; this._hass && (this.hass = this._hass);
          return;
        }
        if (e.target.closest(".radio") && this._audio) { if (this._rs === "tik") this._audio.play().catch(() => {}); if (window.zsExtra && this._config.radio_entity) this._kiesStand("radio"); return; }
        if (["keuken", "auto", "warm", "week"].includes(this._standNu())) return;            // naast een knop tikken: gewoon blijven staan
        // In de andere standen: een tik = terug naar Vandaag
        if (this._standNu() !== "vandaag") { this._kiesStand("vandaag"); return; }
        // Dichtbij: een tik ergens op het scherm toont 30 seconden meer; nog een tik = weer rustig
        this._dicht = this._dicht && Date.now() < this._dicht ? 0 : Date.now() + 30000;
        this._key = null; this._hass && (this.hass = this._hass);
      });
      zsLettertypen();
      zsMeldBrowser(hass);
      setTimeout(() => this._leeft(), 20000); this._tl = setInterval(() => this._leeft(), 1800e3);
      this._t = setInterval(() => { this._hass && (this.hass = this._hass); }, 5000);
    }
    if (!this._c) {
      this.shadowRoot.innerHTML = `<style>${ZS_HUB_CSS}${window.zsStanden ? window.zsStanden.css : ""}${window.zsExtra ? window.zsExtra.css : ""}${window.zsThuis ? window.zsThuis.css : ""}</style><div id="c"></div>`;
      this._c = this.shadowRoot.getElementById("c");
      if (this._audio) this.shadowRoot.appendChild(this._audio);
    }
    const html = st && st.attributes.moment ? this.render(st.attributes) : `<div class="hub"><div></div><div class="empty">Zonnestuur is nog niet bereikbaar.</div><div></div></div>`;
    this._html = html;
    const teken = () => {
      if (this._html !== html) return;                      // het overvloeien begint later: intussen kan er al een nieuwer beeld staan
      this._c.innerHTML = html;
      const db = this._deurBeeld && this._c.querySelector("[data-deurbeeld]");
      if (db) db.replaceChildren(this._deurBeeld);
      const hz = this._c.querySelector(".sfeerbeeld svg.hz, .hubhuis svg.hz, .dhuis svg");
      if (hz && window.zsHuis) {
        if (!this.shadowRoot.getElementById("hzcss")) {
          const c = document.createElement("style"); c.id = "hzcss"; c.textContent = window.zsHuis.css; this.shadowRoot.appendChild(c);
        }
        try { window.zsHuis.teken(hz, zsHuisStatus(st.attributes), null); } catch (e) { console.warn("zonnestuur huis", e); }
      }
      if (this._config.height) this._c.querySelector(".hub").style.setProperty("--zs-hub-h", this._config.height);
    };
    // Wisselt de toestand (goedkoop/duur, dag/avond, tik voor meer), dan zacht overvloeien met View Transitions als de browser dat kan
    const toestand = (html.match(/class="(hub[^"]*)"/) || [])[1] || "";
    const wissel = this._toestand && this._toestand !== toestand && document.startViewTransition && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    this._toestand = toestand;
    if (wissel) { try { document.startViewTransition(teken); } catch (e) { teken(); } } else teken();
  }
  // Welke stand staat er op het scherm? Zelf gekozen telt drie minuten, daarna weer de vaste keuze of vanzelf wisselen.
  _standNu() {
    const S = window.zsStanden, c = this._config;
    if (!S) return "vandaag";
    if (this._stand && Date.now() < this._standTot) return this._stand;
    if (this._dicht && Date.now() < this._dicht) return "vandaag";
    if (this._volg().includes(c.stand)) return c.stand;
    return S.vanzelf(new Date(), (this._fotos || []).length > 0);
  }
  // Welke standen heeft dit scherm? De fotolijst alleen als er foto's op staan.
  _volg() { const c = this._config; return window.zsStanden.volg.filter((k) => k === "foto" ? c.fotos !== false && (this._fotos || []).length && this._fotoNu : k === "week" ? !!window.zsThuis && this._agIds().length > 0 : k === "keuken" ? !!window.zsExtra && c.keuken !== false : true); }
  _kiesStand(s) { this._stand = s; this._standTot = Date.now() + (s === "keuken" ? 600e3 : ["radio", "menu", "auto", "warm"].includes(s) ? 60e3 : 180e3); this._dicht = 0; if (s === "keuken" && this._hass) this._lijstLees(); this._key = null; this._hass && (this.hass = this._hass); }
  // Momenten: vergelijk met de vorige keer kijken en laat hoogstens één ding tegelijk 45 seconden groot zien
  _momenten(a) {
    const S = window.zsStanden, c = this._config, t = Date.now() / 1000;
    if (!S || c.momenten === false) return;
    if (this._mom && Date.now() > this._mom.tot) this._mom = null;
    if (this._mom && (this._mom.k === "wekker" || this._mom.k === "deur")) return;
    this._her = this._her || {};
    for (const x of a.wanneer || []) { if (x.her) this._her[x.s] = { n: x.n, at: x.her }; else if (this._her[x.s] && this._her[x.s].at > t + 120) delete this._her[x.s]; }
    if (this._herWacht) { const w = this._herWacht, x = (a.wanneer || []).find((y) => y.s === w.s); if (w.at && x) this._her[w.s] = { n: x.n, at: w.at }; else delete this._her[w.s]; if (Date.now() - w.t > 60e3) this._herWacht = null; }
    const auto = (a.devices || []).filter((d) => d.ev && d.ev.soc != null), C = a.cheap || {};
    const nu = { t, on: !!C.on, tot: C.until, prijs: C.price ?? (a.price || {}).now, klaar: this._witgoed().filter((w) => w.nu).map((w) => w.b), her: Object.values(this._her),
      autos: auto.map((d) => d.ev.car), vol: auto.filter((d) => d.ev.plug !== false && d.ev.soc >= d.ev.target).map((d) => d.ev.car) };
    const nieuw = S.nieuw(this._momOud, nu, new Date().getHours());
    this._momOud = nu;
    if (nieuw.length && !zsNacht(c.nacht_van, c.nacht_tot)) {
      if (this._mom && this._mom.k === "brief") return;                              // een briefje van huisgenoten blijft staan tot het gelezen is
      this._mom = Object.assign(nieuw[0], { tot: Date.now() + 45e3 });
      if (c.hardop && window.zsExtra) this._zeg(nieuw[0].t + ". " + nieuw[0].s);
    }
  }

  // ---------------------------------------------------------------- wat het scherm zelf kan (hub-extra.js): stem, briefje, keuken, foto's
  _eigenSleutel(stand) {
    const h = this._hass, t = (Array.isArray(this._config.tegels) ? this._config.tegels : []).map((x) => (h && h.states[x.entity] || {}).state).join();
    return "|" + t + "|" + (this._wek || []).map((w) => w.id + w.eind).join() + "|" + (this._praat ? "p" + (this._praat.stem || "") : "") + "|" + (stand === "keuken" ? this._lijstV || 0 : stand === "radio" ? this._radioUrl() + this._vol() : "") + "|" + this._thuisSleutel(stand) + "|" + (stand === "foto" ? (this._fotoNu || {}).url : (this._fotos || []).length ? "f" : "");
  }
  _opnieuw() { this._key = null; this._hass && (this.hass = this._hass); }
  _eigen(a) {
    const X = window.zsExtra, c = this._config, h = this._hass, nu = Date.now(), d = new Date();
    if (!this._wek) { try { this._wek = (JSON.parse(localStorage.getItem("zs_wekkers") || "[]") || []).filter((w) => w && w.eind > nu - 120e3); } catch (e) { this._wek = []; } this._wekTik(); }
    // kookwekker af: groot in beeld en geluid tot je tikt (hoogstens twee minuten)
    const af = this._wek.find((w) => w.eind <= nu);
    if (af && !(this._mom && this._mom.k === "wekker")) {
      this._wek = this._wek.filter((w) => w !== af); this._wekBewaar();
      if (this._praat) this._praatStop(true);
      const m = this._mom = { k: "wekker", t: /^\d/.test(af.naam) ? "Tijd is om" : af.naam + " is klaar", s: "De kookwekker is afgelopen.", tot: nu + 120e3 };
      const lui = () => { if (this._mom !== m || Date.now() > m.tot || !this.isConnected) { this._demp(false); return; } this._demp(true); X.bel("wekker"); setTimeout(lui, 3200); };
      lui();
    }
    // elke dag op een vaste tijd je dag voorlezen
    const hm = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2), dag = d.toDateString();
    if (a && c.praat_om === hm && this._praatDag !== dag && (c.praat_weekend || (d.getDay() + 6) % 7 < 5) && !(this._mom && this._mom.k === "wekker")) {
      let al = ""; try { al = localStorage.getItem("zs_praat_dag") || ""; localStorage.setItem("zs_praat_dag", dag); } catch (e) { /* dan alleen in het geheugen */ }
      this._praatDag = dag; if (al !== dag) this._praatje();
    }
    // een briefje dat iemand met de telefoon stuurde: blijft staan tot er getikt wordt
    const b = a && a.brief, nacht = zsNacht(c.nacht_van, c.nacht_tot);
    if (this._briefWeg === undefined) { try { this._briefWeg = localStorage.getItem("zs_brief_weg") || ""; } catch (e) { this._briefWeg = ""; } }
    if (this._mom && this._mom.k === "brief" && (!b || b.id !== this._mom.id)) this._mom = null;                // in de app weggehaald
    if (b && b.id !== this._briefWeg && !nacht && !this._mom && !this._praat) {
      this._mom = { k: "brief", id: b.id, t: b.t, s: b.van ? "Van " + b.van : "Briefje voor thuis", tot: Infinity };
      if (this._briefGezegd !== b.id) { this._briefGezegd = b.id; if (b.zeg) this._zeg((b.van ? "Een briefje van " + b.van + ". " : "Een briefje. ") + b.t, true); else X.bel("kort"); }
    }
    // foto's: de lijst elk kwartier, elke minuut een andere
    if (h.callWS && c.fotos !== false) {
      if (!this._fotoT || nu - this._fotoT > 900e3) { this._fotoT = nu; X.fotos(h).then((l) => { this._fotos = l; if (!l.length) this._fotoNu = null; else if (this._hass) this.hass = this._hass; }).catch(() => { this._fotos = this._fotos || []; }); }
      const l = this._fotos || [], id = l.length ? l[X.beurtFoto(l.length, nu)] : null;
      if (id && (!this._fotoNu || this._fotoNu.id !== id) && this._fotoBezig !== id) {
        this._fotoBezig = id;
        X.fotoUrl(h, id).then((url) => new Promise((ok, fout) => { const i = new Image(); i.onload = () => ok({ id, url, staand: i.naturalHeight > i.naturalWidth }); i.onerror = fout; i.src = url; }))
          .then((f) => { this._fotoNu = f; this._opnieuw(); }).catch(() => {}).then(() => { setTimeout(() => { if (this._fotoBezig === id) this._fotoBezig = null; }, 20e3); });
      }
    }
    if (this._standNu() === "keuken") this._lijstLees();
    this._zegLuister();
  }
  // ---- stem
  _demp(aan) {
    const v = this._audio, doel = this._rdoel();
    if (!!this._zacht === aan) return;
    this._zacht = aan; if (!v || !v.src || !this._radioUrl()) return;
    clearInterval(this._fade);
    const van = v.volume, naar = aan ? doel * 0.15 : doel, t0 = Date.now(), ms = aan ? 350 : 1800;
    this._fade = setInterval(() => { const f = Math.min(1, (Date.now() - t0) / ms); v.volume = Math.max(0, Math.min(1, van + (naar - van) * f)); if (f >= 1) clearInterval(this._fade); }, 60);
    if (!aan && v.paused) v.play().catch(() => {});                                  // mocht het scherm de radio toch stilgezet hebben
  }
  // Hoe hard? Met `speler` is dat het volume van het apparaat zelf, anders alleen dat van de radio in dit scherm.
  _rdoel() {
    if (this._rv === undefined) { try { this._rv = parseFloat(localStorage.getItem("zs_radio_vol")); } catch (e) { this._rv = NaN; } }
    return Math.max(0, Math.min(1, this._speler() || isNaN(this._rv) ? +(this._config.radio_volume ?? 1) : this._rv));
  }
  _speler() { const e = this._config.speler, s = e && this._hass && this._hass.states[e]; return s && s.attributes.volume_level != null ? s : null; }
  _vol() { const s = this._speler(); return this._volW && Date.now() - this._volW.t < 4000 ? this._volW.v : s ? s.attributes.volume_level : this._rdoel(); }
  _volZet(v) {
    v = Math.round(Math.max(0, Math.min(1, v)) * 100) / 100; this._volW = { v, t: Date.now() };
    if (this._speler()) return Promise.resolve(this._hass.callService("media_player", "volume_set", { entity_id: this._config.speler, volume_level: v })).catch(() => {});
    this._rv = v; try { localStorage.setItem("zs_radio_vol", v); } catch (e) { /* alleen in het geheugen */ }
    if (this._audio && !this._zacht) { clearInterval(this._fade); this._audio.volume = v; }
    return Promise.resolve();
  }
  // Voor een gesproken bericht even harder, daarna precies terug. Het oude volume staat ook in de opslag, voor als het scherm halverwege herstart.
  _luid(v) {
    const s = this._speler(); if (!s || !(v > 0)) return Promise.resolve();
    if (!this._volTerug) { this._volTerug = this._vol(); try { localStorage.setItem("zs_vol_terug", JSON.stringify({ v: this._volTerug, t: Date.now() })); } catch (e) { /* geen opslag */ } }
    return this._volZet(v);
  }
  _luidTerug() {
    const v = this._volTerug; this._volTerug = 0; try { localStorage.removeItem("zs_vol_terug"); } catch (e) { /* geen opslag */ }
    return v ? this._volZet(v) : Promise.resolve();
  }
  // Gesproken berichten van de koppelmotor: een melding (persistent_notification) met als kenmerk 'zonnestuur_zeg|<id>|<volume>|<speler>' en de
  // tekst als bericht. Het scherm antwoordt in het actieveld met 'gezegd:<id>|begint|klaar|mislukt'. Geen eigen gebeurtenissen: een
  // Cast-scherm is in nieuwe koppelmotoren geen beheerder en mag die niet lezen en niet sturen.
  _zegLuister() {
    const h = this._hass, c = this._config, k = h && h.connection;
    if (this._zegSub || !k || !k.subscribeMessage || !(/CrKey/i.test(navigator.userAgent) || c.spreek)) return;
    this._zegSub = true;
    try {
      const o = JSON.parse(localStorage.getItem("zs_vol_terug") || "null");
      if (o) { localStorage.removeItem("zs_vol_terug"); if (Date.now() - o.t < 600e3 && this._speler()) this._volZet(o.v); }
    } catch (e) { /* geen opslag */ }
    // mislukt het, dan niet blijven proberen: dat vult alleen het logboek
    k.subscribeMessage((m) => {
      if (!m || (m.type !== "current" && m.type !== "added")) return;
      Object.values(m.notifications || {}).forEach((n) => {
        const d = String(n.notification_id || "").split("|");
        if (d[0] !== "zonnestuur_zeg" || !d[1] || Math.abs(Date.now() - new Date(n.created_at)) > 12e3) return;
        this._zegBericht({ id: d[1], volume: d[2], speler: d[3], tekst: n.message });
      });
    }, { type: "persistent_notification/subscribe" }).then((af) => { this._zegAf = af; }).catch(() => {});
  }
  // Elke 6 uur: ik sta aan, met deze versie. Zo merkt de dagelijkse controle dat een scherm is uitgevallen.
  _leeft() {
    const h = this._hass; if (!h || !this.isConnected || !(/CrKey/i.test(navigator.userAgent) || this._config.spreek)) return;
    const veld = ((h.states[this._config.entity] || {}).attributes || {}).actie, nu = Date.now(); let id = "1";
    if (!veld || !h.states[veld] || (h.states[veld].state || "").trim()) return;           // er staat al een opdracht klaar: straks weer
    try {
      if (nu - +(localStorage.getItem("zs_leeft") || 0) < 6 * 3600e3 && localStorage.getItem("zs_leeft_v") === ZS_VERSION) return;
      id = localStorage.getItem("zs_id") || Math.random().toString(36).slice(2, 8);
      localStorage.setItem("zs_id", id); localStorage.setItem("zs_leeft", nu); localStorage.setItem("zs_leeft_v", ZS_VERSION);
    } catch (e) { return; }
    Promise.resolve(h.callService("input_text", "set_value", { entity_id: veld, value: `leeft:${ZS_VERSION}|${id}` })).catch(() => {});
  }
  _zegBericht(d) {
    const X = window.zsExtra, h = this._hass, id = String(d.id || ""), wacht = (ms) => new Promise((r) => setTimeout(r, ms));
    const veld = ((h.states[this._config.entity] || {}).attributes || {}).actie;
    if (!veld || !id || !d.tekst || this._zegLaatst === id || !this.isConnected || (d.speler && this._config.speler && d.speler !== this._config.speler)) return;
    this._zegLaatst = id;
    const meld = (stand) => Promise.resolve(h.callService("input_text", "set_value", { entity_id: veld, value: `gezegd:${id}|${stand}` })).catch(() => {});
    if (this._praat) this._praatStop(true);
    if (this._mom && this._mom.k === "wekker") this._mom = null;
    let begonnen = false; const z = X.zinnen(d.tekst), t0 = Date.now();
    this._vertel(z, String(d.tekst).replace(/<[^>]*>/g, " "), {
      voor: () => { begonnen = true; this._demp(true); return wacht(400).then(() => { meld(`begint|${Date.now() - t0}`); return this._luid(+d.volume); }).then(() => wacht(this._volTerug ? 900 : 200)); },
      eind: (ok) => { if (!begonnen) { if (this._praat) this._praatStop(); meld("mislukt"); return 0; } return this._luidTerug().then(() => wacht(900)).then(() => { meld("klaar"); }); },
    });
  }
  _zeg(tekst, bel, o) {
    const X = window.zsExtra, op = o || {}, id = this._zegId = (this._zegId || 0) + 1, klaar = (ok) => { Promise.resolve(op.eind ? op.eind(ok) : 0).then(() => { if (this._zegId === id) this._demp(false); }); };
    const praat = () => X.spreek(this._hass, tekst, { stem: this._config.stem, voor: op.voor, start: (s, van, tot) => { if (this._zegId === id) this._demp(true); if (op.start) op.start(s, van, tot); }, eind: klaar });
    return bel ? X.bel("kort").then(() => new Promise((r) => setTimeout(r, 700))).then(() => this._zegId === id ? praat() : false) : praat();
  }
  _praatje() {
    const st = this._hass && this._hass.states[this._config.entity]; if (!st) return;
    const z = window.zsExtra.praatje(this._praatData(st.attributes));
    this._vertel(z, z.map((x) => x.t).join(" "));
  }
  // Voorlezen met de zinnen in beeld
  _vertel(z, tekst, o) {
    const op = o || {}, P = this._praat = { z, nu: -1, stem: "" };
    this._opnieuw();
    this._zeg(tekst, false, {
      voor: op.voor,
      start: (duur, van = 0, tot = 1) => {                                              // de zin die nu gezegd wordt licht op
        if (this._praat !== P) return;
        const n = z.reduce((s, x) => s + x.t.length, 0); let t = 0;
        const licht = (i) => { P.nu = i; if (this._praat === P && this._c) this._c.querySelectorAll(".praat p").forEach((p, j) => { p.classList.toggle("nu", j === i); if (z.length > 6) p.classList.toggle("oud", j < Math.min(i - 1, z.length - 6)); }); };
        P.tik = (P.tik || []).concat(z.map((x, i) => {                              // alleen de zinnen van dit stuk; de volgende komen met hun eigen tijd
          const w = t / n; t += x.t.length; if (w < van - 0.01 || w >= tot - 0.01) return 0;
          return setTimeout(() => licht(i), Math.max(0, (w - van) / (tot - van) * duur * 1000));
        }));
      },
      eind: (ok) => {
        const na = op.eind ? op.eind(ok) : 0;
        if (this._praat !== P) return na;
        if (ok) { P.klaar = setTimeout(() => { if (this._praat === P) this._praatStop(); }, 2500); return na; }
        P.stem = "uit"; P.klaar = setTimeout(() => { if (this._praat === P) this._praatStop(); }, 30e3); this._opnieuw();
        return na;
      },
    });
  }
  _praatStop(stil) { const P = this._praat; this._praat = null; if (P) { (P.tik || []).forEach(clearTimeout); clearTimeout(P.klaar); } window.zsExtra.stil(); if (!this._volTerug) this._demp(false); if (!stil) this._opnieuw(); }
  _praatData(a) {
    const C = a.cheap || {}, P = a.price || {}, nx = C.on ? null : zsVolgende(C, P.h || []), w = this._weer(), ag = this._agenda();
    const WO = { sunny: "zonnig", "clear-night": "helder", partlycloudy: "half bewolkt", cloudy: "bewolkt", rainy: "regenachtig", pouring: "erg nat", lightning: "onweersachtig", "lightning-rainy": "onweersachtig", snowy: "winters, met sneeuw", "snowy-rainy": "winters, met natte sneeuw", fog: "mistig", windy: "winderig", "windy-variant": "winderig" };
    const lijst = this._lijstEnt(), n = lijst ? +this._hass.states[lijst].state : 0, z = ((a.huis || {}).z || {}).weer || {};
    return { nu: new Date(), wie: this._config.wie || "", weer: w ? { t: w.t, woord: WO[w.s] || "", regen: w.regen ? w.regen.t : "" } : z.t != null ? { t: Math.round(z.t), woord: z.woord === "regen" ? "nat" : z.woord || "" } : null,
      goedkoop: { aan: !!C.on, tot: C.until, prijs: C.price ?? P.now, van: nx && nx.from, morgen: !!(nx && nx.day), prijs2: nx && nx.min },
      plan: (a.plan || []).map((x) => ({ n: x.n, w: x.w, s: x.s, morgen: !!x.day, nu: !!x.now })), klaar: this._witgoed().filter((x) => x.nu).map((x) => x.b),
      afval: this._afval().map((x) => ({ naam: x.naam, dagen: x.days })), agenda: ag, boodschappen: n > 0 ? n : 0 };
  }
  _wekPil() { const W = this._wek || []; return !W.length || this._standNu() === "keuken" ? "" : `<button type="button" class="wpil" aria-label="Kookwekker"><svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.6 1.6"/></svg><b>${window.zsExtra.rest((Math.min(...W.map((w) => w.eind)) - Date.now()) / 1000)}</b></button>`; }
  _overheen() { return this._mom && this._mom.k === "deur" ? window.zsThuis.deur(this._mom) : this._praat ? window.zsExtra.praatHtml(this._praat.z, this._praat.nu, this._praat.stem) : this._mom && window.zsStanden ? window.zsStanden.moment(this._mom) : ""; }
  _momWeg() {
    const m = this._mom, st = this._hass && this._hass.states[this._config.entity], ent = st && st.attributes.actie;
    this._mom = null; window.zsExtra && window.zsExtra.stil(); if (m && m.k === "deur") this._deurStop();
    if (m && m.k === "brief") {
      this._briefWeg = m.id; try { localStorage.setItem("zs_brief_weg", m.id); } catch (e) { /* alleen in het geheugen */ }
      if (ent && this._hass.callService) this._hass.callService("input_text", "set_value", { entity_id: ent, value: `brief:${m.id}|gelezen||${Date.now() % 100000}` });
    }
    this._opnieuw();
  }
  // ---------------------------------------------------------------- wat je in huis regelt (hub-thuis.js): auto, warmte, week, deurbel
  _kanDoen() { const h = this._hass, a = ((h && h.states[this._config.entity]) || {}).attributes || {}; return a.actie && h.states[a.actie] && h.callService ? a.actie : ""; }
  _opdracht(tekst) { const e = this._kanDoen(); if (e) this._hass.callService("input_text", "set_value", { entity_id: e, value: `${tekst}|${Date.now() % 100000}` }); }
  _autos() { const h = this._hass, a = ((h && h.states[this._config.entity]) || {}).attributes || {}; return this._config.auto === false ? [] : (a.devices || []).filter((d) => d.ev && "vast" in d.ev); }
  _kamers() { const h = this._hass, c = this._config, a = ((h && h.states[c.entity]) || {}).attributes || {}; return c.warmte === false || !h ? [] : window.zsThuis.kamers(h.states, a.warm, c.warmte); }
  _agIds() { const c = this._config, h = this._hass; return c.agenda === false || !h || !h.callApi ? [] : Array.isArray(c.agenda) ? c.agenda : Object.keys(h.states).filter((e) => e.startsWith("calendar.") && !/afval|waste|twentemilieu|cyclus|rova|hvc/i.test(e)); }
  _deuren() { const c = this._config; return c.deurbel === false || !this._hass ? [] : window.zsThuis.deuren(this._hass.states, c.deurbel); }
  _camera() { const h = this._hass, e = (this._config.deurbel || {}).camera; if (e && h.states[e] && h.states[e].state !== "unavailable") return e; const d = this._deuren().find((x) => x.camera && h.states[x.camera] && h.states[x.camera].state !== "unavailable"); return d ? d.camera : ""; }
  _menuLijst() {
    const T = window.zsThuis, l = [], c = this._config, a = this._autos(), k = this._kamers(), nu = new Date();
    if (a.length) { const e = a[0].ev, t = (e.weg || e.vast || 0) * 1000; l.push({ k: "auto", n: "Auto", s: e.ander ? e.car : t ? `Klaar ${T.dagNaam(new Date(t), nu)} om ${new Date(t).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}` : e.soc != null ? `${e.car} · ${e.soc}%` : e.car }); }
    if (k.length) l.push({ k: "warmte", n: "Warmte", s: k[0].t != null ? `${T.graden(k[0].t)} ${k.length > 1 ? "in " + k[0].n : "binnen"}` : "Warmer of kouder" });
    if (this._agIds().length) l.push({ k: "week", n: "De week", s: "Afspraken, weer en stroom" });
    if (this._volg().includes("foto")) l.push({ k: "foto", n: "Foto's", s: "Je eigen fotolijst" });
    if (c.radio_entity && c.radio_knop !== false && window.zsExtra) l.push({ k: "radio", n: "Radio", s: this._radioAan() ? this._radioName() : "Kies een zender" });
    if (this._camera()) l.push({ k: "deur", n: "Voordeur", s: "Kijk wie er staat" });
    return l;
  }
  _thuisSleutel(stand) {
    if (stand === "auto") return JSON.stringify([this._ak, this._aBezig && Date.now() - this._aBezig.t < 9000 ? this._aBezig : 0]);
    if (stand === "warm") return JSON.stringify([this._kamers(), this._wv]);
    if (stand === "week") return "w" + (this._weekV || 0);
    return stand === "menu" ? JSON.stringify(this._menuLijst()) : "";
  }
  _autoKeus() {
    const l = this._autos(), k = this._ak || {}, nr = Math.min(k.nr || 0, l.length - 1);
    if (!this._ak || k.id !== l[nr].id || Date.now() - k.t > 120e3) this._ak = Object.assign({ nr, id: l[nr].id, t: Date.now() }, window.zsThuis.voorstel(l[nr].ev, new Date()));
    return this._ak;
  }
  _thuisTik(e) {
    const T = window.zsThuis, q = (s) => e.target.closest(s), nu = new Date();
    if (q("[data-deur]")) { this._deurOpen("Voordeur", this._camera(), 120e3); return true; }
    const an = q("[data-anr]"), ad = q("[data-adag]"), am = q("[data-amin]"), ap = q("[data-apct]");
    if (an || ad || am || ap || q("[data-azet]") || q("[data-aweg]")) {
      if (!this._autos().length) return true;
      if (an) this._ak = { nr: +an.dataset.anr };
      const k = this._autoKeus(); k.t = Date.now();
      if (ad) k.at = T.naarDag(k.at, +ad.dataset.adag, nu);
      if (am) k.at = T.schuif(k.at, +am.dataset.amin, nu);
      if (ap) k.pct = +ap.dataset.apct;
      if (q("[data-azet]")) { this._opdracht(`auto:${k.id}|${Math.round(k.at / 1000)}|${k.pct}`); this._aBezig = { t: Date.now(), z: "Doorgegeven, Zonnestuur rekent het uit." }; }
      if (q("[data-aweg]")) { this._opdracht(`auto:${k.id}|weg|`); this._aBezig = { t: Date.now(), z: "De gewone tijd geldt weer." }; this._ak = null; }
      this._kiesStand("auto"); return true;
    }
    const w = q("[data-warm]"), ws = q("[data-wslim]");
    if (w) {
      const r = this._kamers().find((x) => x.id === w.dataset.warm); if (!r) return true;
      const V = this._wv = this._wv || {}, oud = V[r.id] != null ? V[r.id] : r.d;
      V[r.id] = Math.max(r.lo, Math.min(r.hi, Math.round((oud + +w.dataset.d) * 2) / 2));
      // pas doorgeven als er even niet meer getikt wordt
      this._wt = this._wt || {}; clearTimeout(this._wt[r.id]);
      this._wt[r.id] = setTimeout(() => {
        const v = V[r.id];
        if (r.slim) this._opdracht(`${r.id}|${v}|`);
        else Promise.resolve(this._hass.callService("climate", "set_temperature", { entity_id: r.id, temperature: v })).catch(() => {});
        this._wt[r.id] = setTimeout(() => { delete V[r.id]; this._opnieuw(); }, 9000);                // daarna geldt weer wat de thermostaat zelf zegt
      }, 1200);
      this._kiesStand("warm"); return true;
    }
    if (ws) { this._opdracht(`${ws.dataset.wslim}|slim|`); if (this._wv) delete this._wv[ws.dataset.wslim]; this._kiesStand("warm"); return true; }
    return false;
  }
  // De afspraken van zeven dagen, elke tien minuten opnieuw zolang de week in beeld is
  _weekLees() {
    const h = this._hass, ids = this._agIds(), id = this._weerId();
    if (id && !this._dagSub && h.connection && h.connection.subscribeMessage && h.states[id] && ((h.states[id].attributes.supported_features || 0) & 1)) {
      this._dagSub = h.connection.subscribeMessage((m) => { this._dagen = (m && m.forecast) || []; this._weekV = (this._weekV || 0) + 1; if (this._standNu() === "week") this._opnieuw(); }, { type: "weather/subscribe_forecast", entity_id: id, forecast_type: "daily" }).catch(() => {});
    }
    if (this._weekT && Date.now() - this._weekT < 600e3) return;
    this._weekT = Date.now();
    const a = new Date(), b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 7), KL = ["#4f8df7", "#e8833a", "#2faa6a", "#b069db", "#e0567f", "#2aa7b8"];
    const dag = (x) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(x || ""); return m ? new Date(+m[1], m[2] - 1, +m[3]).getTime() : Date.parse(x); };
    Promise.all(ids.map((c, i) => h.callApi("GET", `calendars/${c}?start=${encodeURIComponent(a.toISOString())}&end=${encodeURIComponent(b.toISOString())}`)
      .then((l) => (l || []).map((e) => ({ t: e.summary, s: dag(e.start.dateTime || e.start.date), e: dag(e.end.dateTime || e.end.date), allday: !e.start.dateTime, c: KL[i % KL.length] })).filter((e) => e.t && !isNaN(e.s) && !isNaN(e.e))).catch(() => [])))
      .then((r) => { this._week = [].concat(...r); this._weekV = (this._weekV || 0) + 1; if (this._standNu() === "week") this._opnieuw(); });
  }
  _weekHtml(a) {
    const T = window.zsThuis, nu = new Date(), weer = {}, afval = {}, prijs = {};
    this._weekLees();
    for (const f of this._dagen || []) weer[T.sleutel(new Date(f.datetime))] = { s: f.condition, t: f.temperature };
    for (const x of this._afval()) { const k = T.sleutel(new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + x.days)); (afval[k] = afval[k] || []).push(x); }
    for (const x of a.dagen || []) prijs[x.d] = x;
    return T.week({ nu, dagen: T.perDag(this._week || [], nu), weer, afval, prijs, ic: ZS_WX, laden: !this._week });
  }
  // Wordt er aangebeld? Dan het beeld van de deurbel, een minuut lang of tot er getikt wordt
  _deurKijk() {
    const S = this._hass.states, t = Date.now(), B = this._belStand = this._belStand || {};
    if (this._mom && this._mom.k === "deur" && t > this._mom.tot) { this._mom = null; this._deurStop(); }
    for (const d of this._deuren()) {
      const nu = S[d.bel].state, oud = B[d.bel]; B[d.bel] = nu;
      if (!window.zsThuis.gebeld(oud, nu, t) || (this._belT && t - this._belT < 5000)) continue;
      this._belT = t;
      const c = this._config, stil = zsNacht(c.nacht_van, c.nacht_tot);
      this._deurOpen("Er wordt aangebeld", d.camera && S[d.camera] && S[d.camera].state !== "unavailable" ? d.camera : "", 60e3);
      if (!stil && window.zsExtra && !this._praat) { if (c.hardop) this._zeg("Er wordt aangebeld.", !!(c.deurbel || {}).geluid); else if ((c.deurbel || {}).geluid) window.zsExtra.bel("kort"); }
    }
  }
  _deurOpen(titel, camera, ms) {
    this._deurStop();
    this._mom = { k: "deur", id: Date.now(), t: titel, s: new Date().toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" }), beeld: !!camera, camera, tot: Date.now() + ms };
    this._opnieuw(); if (camera) this._deurHaal(this._mom);
  }
  _deurStop() { clearTimeout(this._deurW); this._deurBeeld = null; }
  // Telkens een nieuw plaatje zodra het vorige binnen is: werkt met elke camera, ook als hij traag is
  _deurHaal(m) {
    const h = this._hass, st = h && h.states[m.camera], p = st && st.attributes.entity_picture;
    const weer = (ms) => { this._deurW = setTimeout(() => { if (this._mom === m && this.isConnected) this._deurHaal(m); }, ms); };
    if (!p) { weer(2000); return; }
    const i = new Image(); i.alt = "Beeld van de deurbel"; let af = false;
    const klaar = (ok) => {
      if (af) return; af = true; clearTimeout(t);
      if (this._mom !== m) return;
      if (ok) { this._deurBeeld = i; const v = this._c && this._c.querySelector("[data-deurbeeld]"); if (v) v.replaceChildren(i); }
      weer(ok ? 500 : 2000);
    };
    const t = setTimeout(() => klaar(false), 12e3);
    i.onload = () => klaar(true); i.onerror = () => klaar(false);
    i.src = (h.hassUrl ? h.hassUrl(p) : p) + (p.includes("?") ? "&" : "?") + "zs=" + Date.now();
  }
  // ---- kookwekkers en boodschappen
  _wekBewaar() { try { localStorage.setItem("zs_wekkers", JSON.stringify(this._wek)); } catch (e) { /* alleen in het geheugen */ } this._wekTik(); }
  _wekTik() {
    clearInterval(this._wekI); this._wekI = null;
    if (!(this._wek || []).length) return;
    // elke seconde alleen de cijfers, niet het hele scherm
    this._wekI = setInterval(() => {
      if (!this._c || !this.isConnected) return;
      for (const w of this._wek) {
        const s = (w.eind - Date.now()) / 1000, k = this._c.querySelector(`[data-wk="${w.id}"]`);
        if (s <= 0) { this._opnieuw(); return; }
        if (k) { k.querySelector("[data-rest]").textContent = window.zsExtra.rest(s); k.querySelector(".b").setAttribute("stroke-dasharray", (Math.max(0, Math.min(1, s / w.duur)) * 100).toFixed(1) + " 100"); }
      }
      const p = this._c.querySelector(".wpil b"), e = Math.min(...this._wek.map((w) => w.eind));
      if (p) p.textContent = window.zsExtra.rest((e - Date.now()) / 1000);
    }, 1000);
  }
  _lijstEnt() {
    const c = this._config, h = this._hass;
    if (c.lijst === false || !h) return null;
    return c.lijst && h.states[c.lijst] ? c.lijst : Object.keys(h.states).filter((e) => /^todo\..*(boodschap|shopping|supermarkt)/.test(e))[0] || null;
  }
  _lijstLees(nu) {
    const e = this._lijstEnt(), h = this._hass; if (!e || !h.callWS) { this._lijst = null; return; }
    const v = h.states[e].state + (h.states[e].last_updated || "");
    if (!nu && this._lijstVan === v && Date.now() - this._lijstT < 60e3) return;
    this._lijstVan = v; this._lijstT = Date.now();
    h.callWS({ type: "todo/item/list", entity_id: e }).then((r) => {
      const l = (r && r.items) || [], open = l.filter((x) => x.status !== "completed"), op = new Set(open.map((x) => x.summary.toLowerCase()));
      const L = { open, vaak: l.filter((x) => x.status === "completed" && !op.has(x.summary.toLowerCase())).reverse() }, k = JSON.stringify(L);
      if (k !== this._lijstK) { this._lijstK = k; this._lijst = L; this._lijstV = (this._lijstV || 0) + 1; if (this._standNu() === "keuken") this._opnieuw(); }
    }).catch(() => {});
  }
  // een tik op een van deze knoppen; geeft true als hij afgehandeld is
  _eigenTik(e) {
    const h = this._hass, X = window.zsExtra;
    if (e.target.closest("[data-vertel]")) { this._praatje(); return true; }
    if (e.target.closest(".wpil")) { this._kiesStand("keuken"); return true; }
    const zd = e.target.closest("[data-zender]"), vo = e.target.closest("[data-vol]");
    if (zd) { try { localStorage.setItem("zs_radio_keus", zd.dataset.zender); } catch (x) { /* alleen nu */ } this._radioKies(zd.dataset.zender); return true; }
    if (vo) { this._volZet(this._vol() + (+vo.dataset.vol) * 0.05); this._kiesStand("radio"); return true; }
    if (e.target.closest(".radiopan section") && !e.target.closest("[data-radio]")) return true;
    const w = e.target.closest("[data-wekker]");
    if (w) {
      const v = w.dataset.wekker, x = this._wek.find((y) => y.id === w.dataset.id);
      if (v === "weg") this._wek = this._wek.filter((y) => y !== x);
      else if (v === "+1") { if (x) { x.eind += 60e3; x.duur += 60; } }
      else if (this._wek.length < 3) { this._wek.push({ id: "w" + Date.now() % 1e8, naam: w.dataset.naam, duur: +v * 60, eind: Date.now() + +v * 60e3 }); X.bel("kort"); }      // de tik maakt meteen het geluid wakker
      this._wekBewaar(); this._kiesStand("keuken"); return true;
    }
    const k = e.target.closest("[data-klaar],[data-weer]"), ent = this._lijstEnt();
    if (k) {
      const uid = k.dataset.klaar || k.dataset.weer;
      if (ent && h.callService && !k.classList.contains("weg")) {
        k.classList.add("weg");
        Promise.resolve(h.callService("todo", "update_item", { entity_id: ent, item: uid, status: k.dataset.klaar ? "completed" : "needs_action" })).catch(() => k.classList.remove("weg")).then(() => setTimeout(() => this._lijstLees(true), 900));
      }
      this._standTot = Date.now() + 600e3; return true;
    }
    const t = e.target.closest("[data-tik]");
    if (t) { h.callService("homeassistant", "toggle", { entity_id: t.dataset.tik }); return true; }
    return !!e.target.closest(".klijstje ul");                                       // naast een regel tikken: niets doen
  }
  // Radio in het scherm: zo speelt de muziek door terwijl het scherm in beeld is (een Nest Hub draait maar één cast-app).
  // radio_entity: een input_text met een stream-URL (of een Music Assistant-id "builtin://radio/<url>"); leeg = geen radio.
  _radioUrl() {
    const c = this._config, h = this._hass;
    let u = c.radio || "";
    if (c.radio_entity && h) { const st = h.states[c.radio_entity]; u = st && !["unknown", "unavailable", ""].includes(st.state) ? st.state : ""; }
    // net op "Radio aan" getikt en de koppelmotor heeft het nog niet doorgegeven
    if (this._wacht && Date.now() < this._wacht.tot) u = this._wacht.u;
    u = u.replace(/^builtin:\/\/radio\//, "");
    if (!/^https?:\/\//.test(u)) return "";
    if (c.radio_cast_only && !/CrKey/i.test(navigator.userAgent)) return "";
    return u;
  }
  _radioSync() {
    const u = this._radioUrl();
    if (!u) { if (this._audio && this._audio.src) { this._audio.pause(); this._audio.removeAttribute("src"); this._audio.dataset.u = ""; this._audio.load(); this._rs = ""; } return; }
    if (!this._audio) {
      // Als <video> en zichtbaar in de pagina: een Nest Hub zet bij alleen geluid na een paar minuten de fotolijst eroverheen.
      const a = this._audio = document.createElement(this._config.radio_als_video === false ? "audio" : "video");
      a.preload = "none"; a.playsInline = true; a.setAttribute("playsinline", ""); a.className = "rv";
      if (this.shadowRoot) this.shadowRoot.appendChild(a);
      const upd = (st) => { if (this._rs !== st) { this._rs = st; this._key = null; this._hass && (this.hass = this._hass); } };
      a.addEventListener("playing", () => {
        upd("speelt");
        // Zacht laten opkomen: nooit in één keer hard.
        const doel = this._rdoel(), t0 = Date.now();
        clearInterval(this._fade);
        this._fade = setInterval(() => { const f = Math.min(1, (Date.now() - t0) / 6000); a.volume = doel * f * f * (this._zacht ? 0.15 : 1); if (f >= 1) clearInterval(this._fade); }, 100);
      });
      a.addEventListener("pause", () => upd(this._audio.src ? "pauze" : ""));
      const retry = () => { upd("laden"); clearTimeout(this._rt); this._rt = setTimeout(() => { if (this._audio.src) { this._audio.volume = 0; this._audio.load(); this._audio.play().catch(() => upd("tik")); } }, 5000); };
      a.addEventListener("error", retry); a.addEventListener("stalled", retry); a.addEventListener("ended", retry);
    }
    if (this._audio.dataset.u !== u) {
      this._laatste = u; try { localStorage.setItem("zs_radio_laatst", u); } catch (e) {}
      this._audio.dataset.u = u; this._audio.volume = 0; this._audio.src = u; this._rs = "laden";
      this._audio.play().catch(() => { this._rs = "tik"; this._key = null; });
    }
  }
  _radioState() { return (this._rs || "") + (this._radioAan() ? "1" : "0"); }
  // Staat de radio aan volgens de koppelmotor? (los van of dit scherm hem zelf afspeelt)
  _radioAan() {
    const c = this._config, h = this._hass;
    if (!c.radio_entity || !h) return !!this._radioUrl();
    const st = h.states[c.radio_entity], v = st ? st.state : "";
    if (this._wacht && Date.now() < this._wacht.tot) return true;
    return /^(https?:\/\/|builtin:\/\/radio\/)/.test(v);
  }
  // Knop: uit zet de input_text op "uit" (dan start een automatisering hem die dag niet vanzelf opnieuw),
  // aan zet de zender terug. De zender komt uit radio_stream, anders de laatst gespeelde.
  _radioKnop(aan) {
    const c = this._config, h = this._hass;
    if (!c.radio_entity || !h) return;
    if (aan) {
      const u = this._keus() || c.radio_stream || this._laatste || (() => { try { return localStorage.getItem("zs_radio_laatst"); } catch (e) { return ""; } })();
      if (!u) return;
      this._radioKies(u);
    } else {
      this._wacht = null;
      h.callService("input_text", "set_value", { entity_id: c.radio_entity, value: "uit" });
      if (this._audio) this._audio.pause();
    }
    this._key = null;
  }
  _keus() { try { return localStorage.getItem("zs_radio_keus") || ""; } catch (e) { return ""; } }
  _radioKies(u) {
      const c = this._config;
      this._hass.callService("input_text", "set_value", { entity_id: c.radio_entity, value: u });
      // Tik = gebruikersgebaar: meteen hier starten (dan mag afspelen ook zonder autoplay), niet wachten op de koppelmotor.
      this._wacht = { u, tot: Date.now() + 8000 };
      this._radioSync();
      this._kiesStand("radio");
  }
  _radioKnopHtml() {
    const c = this._config;
    if (!c.radio_entity || c.radio_knop === false) return "";
    const aan = this._radioAan();
    const heeftZender = c.radio_stream || this._laatste || (() => { try { return localStorage.getItem("zs_radio_laatst"); } catch (e) { return ""; } })();
    if (!aan && !heeftZender) return "";
    return aan
      ? `<button class="rknop uit" data-radio="uit" aria-label="Radio uit"><svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>Radio uit</button>`
      : `<button class="rknop aan" data-radio="aan" aria-label="Radio aan"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>Radio aan</button>`;
  }
  _radioName() {
    const c = this._config, X = window.zsExtra, u = this._radioUrl(), z = X && u ? X.zenders(c).find((x) => X.kaal(x.url) === X.kaal(u)) : null;
    if (z) return z.naam;
    if (c.radio_name && (!u || !c.radio_stream)) return c.radio_name;
    try { const h = new URL(this._audio.dataset.u).hostname.split(".").filter((x) => !["stream", "streams", "icecast", "www", "live", "nl", "com", "net", "fm"].includes(x)); return h.length ? h[0].charAt(0).toUpperCase() + h[0].slice(1) : "Radio"; } catch (e) { return "Radio"; }
  }
  _radioPill() {
    if (!this._rs) return "";
    const txt = this._rs === "tik" ? "Tik voor de radio" : this._rs === "laden" ? `${zsEsc(this._radioName())} · laden` : zsEsc(this._radioName());
    return `<button type="button" class="radio ${this._rs}" aria-label="Zender en volume kiezen"><span class="eq"><i></i><i></i><i></i></span>${txt}</button>`;
  }
  disconnectedCallback() { if (this._zegAf) { try { Promise.resolve(this._zegAf()).catch(() => {}); } catch (e) { /* verbinding al weg */ } } this._zegAf = null; this._zegSub = null; if (this._fcSub) { this._fcSub.then((u) => u && u()).catch(() => {}); this._fcSub = null; } if (this._dagSub) { this._dagSub.then((u) => u && u()).catch(() => {}); this._dagSub = null; } clearTimeout(this._deurW); clearInterval(this._t); clearInterval(this._tl); this._t = null; this._key = null; clearInterval(this._wekI); this._wekI = null; if (this._praat) this._praatStop(true); if (this._audio) { this._audio.pause(); this._audio.removeAttribute("src"); this._audio.dataset.u = ""; this._rs = ""; } }
  connectedCallback() { if (!this._t && this._hass) { this._t = setInterval(() => { this.hass = this._hass; }, 5000); this._key = null; if (window.zsExtra) this._wekTik(); this.hass = this._hass; } }
  // Afval: welke container deze week aan de weg moet. Vindt zelf de sensoren van "Afvalbeheer" (…_gft, …_papier, …_pmd, …_restafval),
  // of geef ze op: afval: [{ entity, naam, kleur }]. afval: false zet het uit.
  _afval() {
    const c = this._config, h = this._hass;
    if (c.afval === false || !h) return [];
    let list = Array.isArray(c.afval) ? c.afval : Object.keys(h.states).filter((e) => /^sensor\..*afval.*_(gft|groente|papier|pmd|plastic|restafval|rest|glas|textiel)$/.test(e)).map((entity) => ({ entity }));
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const out = [];
    for (const x of list) {
      const st = h.states[x.entity]; if (!st) continue;
      const m = String(st.state).match(/(\d{1,2})-(\d{1,2})-(\d{4})/) || String(st.state).match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (!m) continue;
      const d = m[1].length === 4 ? new Date(+m[1], m[2] - 1, +m[3]) : new Date(+m[3], m[2] - 1, +m[1]);
      const days = Math.round((d - today) / 864e5);
      if (days < 0 || days > (c.afval_dagen ?? 7)) continue;
      const k = (x.entity.match(/_([a-z]+)$/) || [])[1] || "";
      out.push({ days, naam: x.naam || ZS_BIN_NAAM[k] || (st.attributes.friendly_name || k), kleur: x.kleur || ZS_BIN_KLEUR[k] || "#8a93a0",
                 wd: d.toLocaleDateString("nl-NL", { weekday: "long" }) });
    }
    return out.sort((p, q) => p.days - q.days).slice(0, 3);
  }
  // Nieuws: koppen van een RSS-feed (integratie Feedreader, event.*). nieuws: event.x of [event.x, event.y]. Wisselt elke 15 s.
  // Nieuws: koppen van nieuwsfeeds (integratie Feedreader, event.*). nieuws: event.x, [event.x, event.y] of [{entity, label}]. Wisselt elke 15 s.
  _nieuws() {
    const c = this._config, h = this._hass;
    if (!c.nieuws || !h) return "";
    const src = [].concat(c.nieuws).map((x) => typeof x === "string" ? { entity: x, label: c.nieuws_label } : x);
    const lab = (x) => x.label || ((h.states[x.entity] || {}).attributes || {}).friendly_name || "Nieuws";
    this._news = this._news || [];
    for (const x of src) {
      const st = h.states[x.entity]; const t = st && st.attributes.title;
      if (t && !this._news.some((n) => n.t === t)) this._news.unshift({ t, l: lab(x), ts: Date.parse(st.state) || Date.now() });
    }
    if (!this._newsHist && h.callWS) {
      this._newsHist = true;
      h.callWS({ type: "history/history_during_period", start_time: new Date(Date.now() - 12 * 3600e3).toISOString(), entity_ids: src.map((x) => x.entity),
                 minimal_response: false, no_attributes: false, significant_changes_only: false })
        .then((r) => { for (const x of src) for (const y of (r && r[x.entity]) || []) { const t = y.a && y.a.title; if (t && !this._news.some((n) => n.t === t)) this._news.push({ t, l: lab(x), ts: (y.lu || 0) * 1000 }); }
                       this._news.sort((p, q) => q.ts - p.ts); this._key = null; })
        .catch(() => {});
    }
    this._news.sort((p, q) => q.ts - p.ts);
    this._news = this._news.slice(0, c.nieuws_aantal || 12);
    if (!this._news.length) return "";
    const slot = Math.floor(Date.now() / 15000), n = this._news[slot % this._news.length];
    const nieuw = this._slot !== slot; this._slot = slot;
    const min = Math.round((Date.now() - n.ts) / 60e3);
    const ago = !n.ts || min < 0 ? "" : min < 2 ? "net binnen" : min < 60 ? `${min} min geleden` : min < 24 * 60 ? `${Math.round(min / 60)} uur geleden` : "";
    const kleur = (src.find((x) => (x.label || "") === n.l) || {}).kleur;
    return `<div class="news" ${kleur ? `style="--nc:${zsEsc(kleur)}"` : ""}><div class="src"><b>${zsEsc(n.l)}</b>${ago ? `<time>${ago}</time>` : ""}</div>
      <div class="kop ${nieuw ? "in" : ""}">${zsEsc(n.t)}</div>${this._news.length > 1 ? `<i class="np" style="animation-delay:-${((Date.now() % 15000) / 1000).toFixed(1)}s"></i>` : ""}</div>`;
  }
  _weerId() {
    const c = this._config, h = this._hass;
    return c.weer || Object.keys(h.states).filter((e) => e.startsWith("weather.")).sort((p, q) => /forecast|home|thuis/.test(q) - /forecast|home|thuis/.test(p))[0];
  }
  _weer() {
    const c = this._config, h = this._hass;
    if (c.weer === false || !h) return null;
    const id = this._weerId(), st = id && h.states[id];
    if (!st || st.attributes.temperature == null) return null;
    // Verwachting per uur (voor "droog tot …"): één abonnement, de koppelmotor stuurt updates zelf.
    if (!this._fcSub && h.connection && h.connection.subscribeMessage) {
      this._fcSub = h.connection.subscribeMessage((m) => { this._fc = (m && m.forecast) || []; }, { type: "weather/subscribe_forecast", entity_id: id, forecast_type: "hourly" })
        .catch(() => {});
    }
    return { t: Math.round(st.attributes.temperature), s: st.state, regen: this._regen(st.state) };
  }
  _regen(nu) {
    const fc = (this._fc || []).filter((f) => Date.parse(f.datetime) > Date.now() - 3600e3).slice(0, 12);
    if (!fc.length) return null;
    const nat = (f) => (f.precipitation || 0) >= 0.3 || ["rainy", "pouring", "lightning-rainy", "snowy-rainy"].includes(f.condition);
    const hm = (f) => new Date(f.datetime).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
    const nuNat = ["rainy", "pouring", "lightning-rainy"].includes(nu) || nat(fc[0]);
    const i = fc.findIndex((f) => nat(f) !== nuNat);
    if (nuNat) return { nat: true, t: i < 0 ? "nog uren regen" : `regen tot ${hm(fc[i])}` };
    return { nat: false, t: i < 0 ? "komende uren droog" : `droog tot ${hm(fc[i])}` };
  }
  // Witgoed: "klaar om 17:39" tijdens het programma, "Was is klaar" (oplichtend) als hij klaar is. Werkt met Miele en andere
  // integraties die een status (in_use / program_ended) en een eindtijd of resterende tijd geven. witgoed: [sensor.x] of false.
  _witgoed() {
    const c = this._config, h = this._hass;
    if (c.witgoed === false || !h) return [];
    const ids = Array.isArray(c.witgoed) ? c.witgoed : ["sensor.wasmachine", "sensor.droger", "sensor.wasdroger", "sensor.vaatwasser"].filter((e) => h.states[e]);
    const out = [];
    for (const x of ids) {
      const id = typeof x === "string" ? x : x.entity, st = h.states[id]; if (!st) continue;
      const v = String(st.state).toLowerCase(), naam = (typeof x === "object" && x.naam) || (st.attributes.friendly_name || id).replace(/ status$/i, "");
      const was = /was/i.test(id) && !/droog|droger/i.test(id) ? "Was" : /vaat/i.test(id) ? "Vaat" : naam;
      if (/program_ended|finished|end|klaar|done/.test(v)) out.push({ nu: true, b: `${was} is klaar`, s: "even uitruimen" });
      else if (/in_use|running|run|bezig|drying|rinsing|spinning/.test(v)) {
        const fin = h.states[id + "_finish"] || h.states[id + "_eindtijd"], rest = h.states[id + "_remaining_time"];
        let t = fin && Date.parse(fin.state) ? new Date(Date.parse(fin.state)) : rest && !isNaN(+rest.state) ? new Date(Date.now() + +rest.state * 60e3) : null;
        out.push({ nu: false, b: naam, s: t ? `klaar om ${t.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}` : "draait" });
      }
    }
    return out;
  }
  // Agenda: de eerstvolgende afspraak van vandaag. agenda: [calendar.x] of false; standaard alle agenda's behalve afval.
  _agenda() {
    const c = this._config, h = this._hass;
    if (c.agenda === false || !h || !h.callApi) return null;
    const ids = Array.isArray(c.agenda) ? c.agenda : Object.keys(h.states).filter((e) => e.startsWith("calendar.") && !/afval|waste|twentemilieu|cyclus|rova|hvc/i.test(e));
    if (!ids.length) return null;
    if (!this._agT || Date.now() - this._agT > 10 * 60e3) {
      this._agT = Date.now();
      const s0 = new Date(), e0 = new Date(); e0.setHours(23, 59, 59, 0);
      Promise.all(ids.map((id) => h.callApi("GET", `calendars/${id}?start=${encodeURIComponent(s0.toISOString())}&end=${encodeURIComponent(e0.toISOString())}`).catch(() => [])))
        .then((r) => { this._ag = r.flat().map((e) => ({ t: e.summary, s: Date.parse(e.start.dateTime || e.start.date), allday: !e.start.dateTime, e: Date.parse(e.end.dateTime || e.end.date) }))
                         .filter((e) => e.t && e.e > Date.now()).sort((p, q) => p.s - q.s); this._key = null; });
    }
    const e = (this._ag || []).find((x) => x.e > Date.now());
    if (!e) return null;
    const hm = new Date(e.s).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
    return { b: e.t, s: e.allday ? "vandaag" : e.s <= Date.now() ? "nu bezig" : `vandaag ${hm}`, nu: !e.allday && e.s - Date.now() < 3600e3 };
  }
  _info(a) {
    const chips = [];
    const icon = (d) => `<svg class="wx" viewBox="0 0 24 24">${d}</svg>`;
    for (const w of this._witgoed()) chips.push({ p: w.nu ? 0 : 3, h: `<div class="chip ${w.nu ? "nu" : ""}" style="--bin:#3ee08f">${icon('<rect x="4.5" y="3" width="15" height="18" rx="2.5"/><circle cx="12" cy="13" r="4.5"/><path d="M8 6.5h2"/>')}<div><b>${zsEsc(w.b)}</b><span>${zsEsc(w.s)}</span></div></div>` });
    for (const b of this._afval()) {
      const when = b.days === 0 ? "vandaag opgehaald" : b.days === 1 ? (new Date().getHours() >= 12 ? "vanavond buiten zetten" : "morgen opgehaald") : `${b.wd} aan de weg`;
      chips.push({ p: b.days <= 1 ? 1 : 5, h: `<div class="chip ${b.days <= 1 ? "nu" : ""}" style="--bin:${b.kleur}">${zsBin(b.kleur)}<div><b>${zsEsc(b.naam)}</b><span>${when}</span></div></div>` });
    }
    const ag = this._agenda(), wk = window.zsThuis ? 'button type="button" data-stand="week"' : "div";
    if (ag) chips.push({ p: ag.nu ? 2 : 4.5, h: `<${wk} class="chip ${ag.nu ? "nu" : ""}" style="--bin:#7aa7ff">${icon('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>')}<div><b>${zsEsc(ag.b)}</b><span>${zsEsc(ag.s)}</span></div></${wk.split(" ")[0]}>` });
    const w = this._weer();
    if (w) chips.push({ p: 4, h: `<div class="chip">${icon(ZS_WX[w.s] || ZS_WX.cloudy)}<div><b class="num">${w.t}°</b><span>${w.regen ? w.regen.t : ZS_WX_NL[w.s] || "buiten"}</span></div></div>` });
    for (const d of (this._config.auto === false ? [] : (a.devices || []).filter((x) => x.ev))) {
      const e = d.ev, laadt = d.on && d.w > 50, plug = e.plug === true || (e.plug == null && d.on);
      const kn = window.zsThuis && "vast" in e ? 'button type="button" data-stand="auto"' : "div";
      chips.push({ p: laadt ? 3 : 7, h: `<${kn} class="chip">${icon('<path d="M5 16V11l2-5h10l2 5v5M3.5 16h17M7 16v2M17 16v2M6 11h12"/>')}<div><b class="num">${zsEsc(e.car)}${e.soc != null ? ` · ${e.soc}%` : ""}</b><span>${laadt ? "laadt nu" + (e.target ? " tot " + e.target + "%" : "") : e.plan ? "laadt vanaf " + zsEsc(String(e.plan).split(/[–-]/)[0]) + (e.target ? " tot " + e.target + "%" : "") : plug ? "stekker erin" : "niet aan de stekker"}</span></div></${kn.split(" ")[0]}>` });
    }
    const km = window.zsThuis ? this._kamers()[0] : null;
    if (km && km.t != null) chips.push({ p: 4.1, h: `<button type="button" data-stand="warm" class="chip">${icon(window.zsThuis.ic.warmte)}<div><b class="num">${window.zsThuis.graden(km.t)}</b><span>${km.st ? "verwarmt nu" : "binnen"}</span></div></button>` });
    // Wat er nu draait: apparaten die Zonnestuur aanzet, de thuisbatterij, en laden dat een leverancier doet.
    const kwT = (w) => (w / 1000).toLocaleString("nl-NL", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " kW";
    for (const d of (a.devices || []).filter((x) => !x.ev && x.on && x.w >= 100))
      chips.push({ p: 2.5, h: `<div class="chip nu" style="--bin:#ffb224">${icon(ZS_ICON[d.kind] || ZS_ICON.generic)}<div><b>${zsEsc(d.name)}</b><span>aan · ${kwT(d.w)}</span></div></div>` });
    for (const w of a.waarnemen || []) {
      const laadt = w.w >= 300;
      chips.push({ p: laadt ? 2.6 : 7, h: `<div class="chip ${laadt ? "nu" : ""}" style="--bin:#3ee08f">${icon('<path d="M5 16V11l2-5h10l2 5v5M3.5 16h17M7 16v2M17 16v2M6 11h12"/>')}<div><b class="num">${zsEsc(w.name)}${w.soc != null ? ` · ${w.soc}%` : ""}</b><span>${laadt ? "laadt " + kwT(w.w) : w.plug === false ? "niet aan de stekker" : "laadt niet"}</span></div></div>` });
    }
    for (const b of a.batteries || []) {
      if (b.soc == null) continue;
      const t = b.w >= 100 ? "laadt " + kwT(b.w) : b.w <= -100 ? "levert " + kwT(-b.w) : "in rust";
      chips.push({ p: Math.abs(b.w) >= 100 ? 2.7 : 8, h: `<div class="chip" style="--bin:#7aa7ff">${icon('<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9.5 1.5h5M12 8.5l-2.5 4h5L12 16.5"/>')}<div><b class="num">Batterij · ${b.soc}%</b><span>${t}</span></div></div>` });
    }
    // Eigen tegels: wat jij op het scherm wilt zien (temperatuur boven, luchtvochtigheid, een lamp, …)
    for (const t of (Array.isArray(this._config.tegels) ? this._config.tegels : []).slice(0, 4)) {
      const st = this._hass && this._hass.states[t.entity]; if (!st) continue;
      const u = st.attributes.unit_of_measurement || "", n = t.naam || st.attributes.friendly_name || t.entity;
      let v = st.state;
      if (v === "on") v = "aan"; else if (v === "off") v = "uit";
      else if (!isNaN(+v) && v !== "") v = (+v).toLocaleString("nl-NL", { maximumFractionDigits: Math.abs(+v) >= 100 ? 0 : 1 });
      const kan = /^(light|input_boolean|switch)\./.test(t.entity) && !/was|droog|droger|vaat|dish|wash|dry/i.test(t.entity), el = kan ? "button" : "div";     // een lamp zet je hier zelf aan; witgoed nooit (dat breekt een programma af)
      chips.push({ p: kan ? 2.8 : 6, h: `<${el} class="chip${kan && st.state === "on" ? " nu" : ""}" style="--bin:var(--g)"${kan ? ` type="button" data-tik="${zsEsc(t.entity)}"` : ""}>${icon(/°|K$/.test(u) ? '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0zM12 9v7"/>' : /^light\./.test(t.entity) ? '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>' : u === "%" ? '<path d="M12 3.5s-6 6.6-6 11a6 6 0 0 0 12 0c0-4.4-6-11-6-11z"/>' : '<path d="M4 16a8 8 0 0 1 16 0M12 16l4-5"/>')}<div><b class="num">${kan ? zsEsc(n) : zsEsc(v) + (u ? " " + zsEsc(u) : "")}</b><span>${kan ? zsEsc(v) : zsEsc(n)}</span></div></${el}>` });
    }
    // 's Avonds: wanneer is het morgen het goedkoopst? (handig om de was te plannen)
    const tm = (a.tips || []).find((t) => t.kind === "prijs" && /morgen/i.test(t.t || ""));
    if (tm && new Date().getHours() >= 17) {
      const tijd = (String(tm.t).match(/\d{1,2}:\d\d\s*[–-]\s*\d{1,2}:\d\d/) || [""])[0];
      if (tijd) chips.push({ p: 4.2, h: `<div class="chip" style="--bin:var(--g)">${icon(ZS_WX.sunny)}<div><b class="num">${zsEsc(tijd.replace(/\s/g, ""))}</b><span>morgen goedkoopst</span></div></div>` });
    }
    chips.sort((p, q) => p.p - q.p);
    return chips.length ? `<div class="info">${chips.map((x) => x.h).join("")}</div>` : "";
  }
  render(a) {
    const C = a.cheap || {}, P = a.price || {}, H = P.h || [], now = Date.now() / 1000;
    const on = !!C.on;
    // Geen 'goedkoop' blok (alle uren boven het gemiddelde van vandaag)? Dan toch het goedkoopste blok van 3 uur dat nog komt
    const nx = on ? C.next : zsVolgende(C, H);
    const clock = new Date().toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
    const pnow = C.price ?? P.now;
    const under = on && C.avg ? Math.round((1 - pnow / C.avg) * 100) : null;
    const blkFrom = on ? C.from_ts : nx && nx.from_ts, blkTo = on ? C.until_ts : nx && nx.until_ts;
    const ps = H.map((r) => r[1] || 0), hi = Math.max(0.05, ...ps), lo = Math.min(0, ...ps);
    const bars = H.map((r) => {
      const h = Math.max(5, ((r[1] - lo) / (hi - lo)) * 100);
      const cls = [r[0] >= blkFrom && r[0] < blkTo ? "blk" : r[2] === "cheap" ? "ch" : r[2] === "dear" ? "dr" : "", r[0] + 3600 <= now ? "past" : "", now >= r[0] && now < r[0] + 3600 ? "now" : ""].join(" ");
      return `<i class="${cls}" style="height:${h.toFixed(0)}%"></i>`;
    }).join("");
    const ax = H.length && this._config.prijs !== false ? `<div class="ax">${H.map((r, i) => { const h = new Date(r[0] * 1000).getHours(), l = ((i + 0.5) / H.length * 100).toFixed(2);
      return h === 0 ? `<span class="d" style="left:${(i / H.length * 100).toFixed(2)}%">${i === 0 ? "vandaag" : "morgen"}</span>` : h % 6 === 0 ? `<span style="left:${l}%">${h}:00</span>` : ""; }).join("")}</div>` : "";
    const uurNu = new Date().getHours();
    const nuRij = H.find((r) => now >= r[0] && now < r[0] + 3600), piek = !on && nuRij && nuRij[2] === "dear";
    // Advies: alleen als het past bij het uur (geen wasmachine midden in de nacht)
    const tip = uurNu < 6 ? "" : uurNu >= 22 ? "Start de vaatwasser voor je gaat slapen" : this._config.tip;
    const cf = this._config, lite = cf.licht ?? /CrKey|Fuchsia/i.test(navigator.userAgent);
    const dicht = this._dicht && Date.now() < this._dicht;
    // Hoofdvlak: één boodschap groot (goedkoop tot / goedkoop vanaf / wachten), met de prijs van nu erbij
    let status, groot, sub;
    if (on) { status = "Stroom is nu goedkoop"; groot = `tot ${zsEsc(C.until)}`; sub = zsHubLeft(C.until_ts - now); }
    else if (nx) {
      // In gewone woorden: "Goedkope stroom vandaag / 10:00 / van 10:00 tot 13:00 / dan € 0,34 per kWh, nu € 0,40"
      status = piek ? `Nu duur · ${nx.zelf ? "goedkoopste uren" : "goedkope stroom"}${nx.day ? " morgen" : " vandaag"}`
        : (nx.zelf ? "Goedkoopste uren" : "Goedkope stroom") + (nx.day ? " morgen" : " vandaag");
      groot = zsEsc(nx.from); sub = `van ${zsEsc(nx.from)} tot ${zsEsc(nx.until)}`;
    } else { status = piek ? "Stroom is nu duur" : "Nog even wachten"; groot = "Wacht even"; sub = "De prijzen van morgen komen rond 13:00"; }
    const avg = C.avg || P.avg, over = !on && avg && pnow ? Math.round((pnow / avg - 1) * 100) : null;
    const prijsHtml = !on && nx && nx.min != null
      ? `<div class="prijs"><b>${zsEur(nx.min)}</b><span>per kWh dan, nu ${zsEur(pnow)}</span></div>`
      : `<div class="prijs"><b>${zsEur(pnow)}</b><span>per kWh${on ? "" : " nu"}</span>${under != null && under > 0 ? `<em>${under}% onder gemiddeld</em>`
      : over != null && over >= 10 ? `<em class="duur">${over}% boven gemiddeld</em>` : ""}</div>`;
    const held = `<div class="held"><div class="status"><i></i>${status}</div><div class="h">${groot}</div><div class="sub">${sub}</div>${prijsHtml}</div>`;
    const doTip = on && !this._witgoed().some((w) => !w.nu) && tip ? `<div class="do"><span><svg viewBox="0 0 24 24">${ZS_HUB_ICON.wash}</svg></span>${zsEsc(tip)}</div>` : "";
    // Wat Zonnestuur straks doet (per apparaat de eerste keer), zodat je ziet dat het geregeld is
    const gezien = new Set(), plan = (a.plan || []).filter((x) => !gezien.has(x.n) && gezien.add(x.n));
    const wanneer = (x) => x.now ? "nu" : (x.day ? "morgen " : "") + zsEsc(x.s);
    const regelt = plan.length && cf.plan !== false && !doTip ? `<div class="regelt"><span class="pl">Zonnestuur regelt</span>${plan.slice(0, 2).map((x) =>
      `<span><b>${wanneer(x)}</b>${zsEsc(x.n)} ${zsEsc(x.w)}</span>`).join("")}</div>` : "";
    // Thema: volgt de zon (zoals de app), tenzij vast gekozen
    const z = (a.huis || {}).z || {}, fase = (z.zon || {}).fase || (uurNu >= 8 && uurNu < 17 ? "dag" : "nacht"), wolken = (z.weer || {}).wolken;
    const donker = cf.thema === "donker" || (cf.thema !== "licht" && fase !== "dag");
    const acc = ZS_ACCENT[cf.accent] && on ? ZS_ACCENT[cf.accent] : null;
    const stijl = [acc ? `--held-acc:${acc[0]}` : "", `--zs-zoom:${({ groot: 1.15, extra: 1.3 })[cf.tekst] || 1}`].filter(Boolean).join(";");
    // Het huis in zijn landschap, bovenin over de volle breedte; het loopt naar links en onderen weg in de achtergrond. Eén tekening voor heel
    // Zonnestuur (huis.js), stilstaand. Met sfeer: false staat het huis er zonder landschap.
    const sfeer = cf.sfeer !== false && cf.huis !== false;
    const sfeerLaag = (k) => k ? `<div class="sfeerbeeld"><svg class="hz" data-los="1" data-land="-300,.74" data-hemel="1" data-stil="1" data-breed="1" data-molens="rechts" data-zon="338,78" data-maan="338,58" data-pop="2.1" viewBox="-274 -46 718 370" preserveAspectRatio="xMaxYMax slice" role="img" aria-label="Je huis"></svg></div>` : "";
    const klas = ["hub", donker ? "donker" : "licht", on ? "goed" : piek ? "piek" : "wacht", "f-" + (fase === "dag" && wolken >= 75 ? "bewolkt" : fase),
      sfeer ? "sfeer" : "", lite ? "lite" : "", dicht ? "dicht" : ""].filter(Boolean).join(" ");
    const uur = new Date().getHours();
    const groet = cf.begroeting ? `<span class="groet">${uur < 6 ? "Goedenacht" : uur < 12 ? "Goedemorgen" : uur < 18 ? "Goedemiddag" : "Goedenavond"}${cf.wie ? ", " + zsEsc(cf.wie) : ""}</span>` : "";
    const logo = `<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="zslg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffcf5c"/><stop offset="1" stop-color="#ff8a00"/></linearGradient></defs><circle cx="16" cy="16" r="7" fill="url(#zslg)"/><path d="M16 3v3M16 26v3M3 16h3M26 16h3M6.8 6.8l2.1 2.1M23.1 23.1l2.1 2.1M6.8 25.2l2.1-2.1M23.1 8.9l2.1-2.1" fill="none" stroke="#f79a1c" stroke-width="2.2" stroke-linecap="round"/></svg>`;
    const top = `<div class="top"><span class="brand">${logo}${groet || "Zonnestuur"}${(a.save || {}).month > 0.5 && cf.besparing !== false && !this._rs && !(this._wek || []).length ? `<em class="sv">${zsEur(a.save.month)} bespaard deze maand</em>` : ""}</span><span class="tr">${(this._wek || []).length && this._rs !== "tik" ? "" : this._radioPill()}${this._radioKnopHtml()}${this._wekPil()}${window.zsStanden ? window.zsStanden.knoppen(this._standNu(), this._volg(), !!window.zsExtra && cf.voorlezen !== false, !!window.zsThuis && this._menuLijst().length > 0) : ""}<span class="clock">${clock}</span></span></div>`;
    const zelf = this._stand && this._stand !== "vandaag" && Date.now() < this._standTot;     // 's nachts toch iets gekozen: dan dat even laten zien
    if (zsNacht(cf.nacht_van, cf.nacht_tot) && !zelf) {
      // Nachtstand: gedimd en warm, alleen de klok en wanneer het goedkoop is.
      return `<div class="hub donker nacht${lite ? " lite" : ""}" style="${stijl}">${top}
        <div class="mid nmid"><div class="nklok">${clock}</div><div class="nreg">${on ? `Goedkoop tot ${zsEsc(C.until)} · ${zsEur(pnow)}` : nx ? `Goedkope stroom ${nx.day ? "morgen " : ""}van ${zsEsc(nx.from)} tot ${zsEsc(nx.until)}` : ""}</div></div><div></div>${this._overheen()}</div>`;
    }
    const S = window.zsStanden, stand = this._standNu();
    if (S && (stand !== "vandaag" || this._mom || this._praat)) {
      const ctx = { tijd: clock, uur, held, on, piek, tot: C.until, van: nx ? (nx.day ? "morgen " : "") + nx.from : "", kanDoen: !!(a.actie && this._hass && this._hass.states[a.actie]) };
      const mom = this._overheen(), kl = klas.replace(" sfeer", "").replace(" dicht", "") + (sfeer ? " metlucht" : "");
      // ook achter de andere standen: hetzelfde landschap, rustig bovenin
      const lu = sfeer && window.zsHuis && window.zsHuis.land ? `<div class="sfeerbeeld strook"><svg viewBox="330 96 694 330" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${window.zsHuis.land((a.huis || {}).z, { id: "st", uur, lucht: true, breedLucht: true, molens: "geen", zon: [820, 62], maan: [820, 40] }).achter}</svg></div>` : "";
      if (stand === "klok" || stand === "doek") return `<div class="${kl} vol s-${stand}" style="${stijl}">${S[stand](a, ctx)}${top}${mom}</div>`;
      if (stand === "wanneer") {
        const w = this._herWacht, b = w ? Object.assign({}, a, { wanneer: (a.wanneer || []).map((x) => x.s === w.s ? Object.assign({}, x, { her: w.at }) : x) }) : a;
        return `<div class="${kl} s-wanneer" style="${stijl}">${lu}${top}${S.wanneer(b, ctx)}${mom}</div>`;
      }
      if (window.zsThuis && ["menu", "auto", "warm", "week"].includes(stand)) {
        const T = window.zsThuis, au = stand === "auto" ? this._autos() : [];
        const in_ = stand === "week" ? this._weekHtml(a) : stand === "warm" ? T.warmte(this._kamers(), this._wv || {}, !!this._kanDoen())
          : au.length ? T.auto({ autos: au, nr: this._autoKeus().nr, keus: this._ak, kan: !!this._kanDoen(), bezig: this._aBezig && Date.now() - this._aBezig.t < 9000 ? this._aBezig.z : "" }) : T.menu(this._menuLijst());
        return `<div class="${kl} s-${stand}" style="${stijl}">${lu}${top}${in_}${mom}</div>`;
      }
      if (stand === "radio") return `<div class="${kl} s-radio" style="${stijl}">${lu}${top}${window.zsExtra.radio({ lijst: window.zsExtra.zenders(cf), url: this._radioUrl(), aan: this._radioAan(), naam: this._radioName(), stand: this._rs, vol: this._vol() })}${mom}</div>`;
      if (stand === "keuken") return `<div class="${kl} s-keuken" style="${stijl}">${lu}${top}${window.zsExtra.keuken(this._wek || [], this._lijst || (this._lijstEnt() ? { open: [], laden: true } : null))}${mom}</div>`;
      if (stand === "foto" && this._fotoNu) return `<div class="${kl.replace(/\blicht\b/, "donker")} vol s-foto" style="${stijl}">${window.zsExtra.foto(this._fotoNu.url, this._fotoNu.staand, S.verhaal(a, ctx), clock)}${top}${mom}</div>`;
      this._momHtml = mom;
    } else this._momHtml = "";
    const duurLab = zsDuurLabel(H, now, blkFrom, blkTo);
    const metLabel = (!!blkFrom && H.some((r) => r[0] >= blkFrom)) || !!duurLab;
    const prijsDeel = bars && cf.prijs !== false ? (cf.prijs_stijl === "lijn" ? zsPrijsLijn(H, now, blkFrom, blkTo) : `<div class="strip${metLabel ? " met-label" : ""}" role="img" aria-label="Stroomprijs per uur">${zsBlokLabel(H, blkFrom, blkTo)}${duurLab}${bars}</div>`) + ax : "";
    let onder;
    if (dicht) {
      // Dichtbij: alles wat Zonnestuur vandaag regelt, per apparaat, en wat de rest doet
      const rijen = plan.slice(0, 6).map((x) => `<div class="rij${x.now ? " nu" : ""}"><b>${wanneer(x)}</b><div><strong>${zsEsc(x.n)}</strong><span>${zsEsc(x.w)}</span></div></div>`);
      // Bijsturen: per apparaat even uit, even aan, of terug naar slim (alleen als Zonnestuur het tekstveld kon aanmaken)
      const kanDoen = !!(a.actie && this._hass && this._hass.states[a.actie]);
      const bezig = this._doe && Date.now() - this._doe.t < 12000 ? this._doe : null;
      const knoppen = (d) => !kanDoen ? "" : bezig && bezig.id === d.id ? `<em class="doe-ok">${zsEsc(bezig.tekst)}</em>`
        : d.mode && d.mode !== "auto" ? `<button type="button" data-doe="auto" data-id="${zsEsc(d.id)}" data-zeg="Weer op slim">Terug naar slim</button>`
        : `<button type="button" data-doe="off" data-uur="2" data-id="${zsEsc(d.id)}" data-zeg="2 uur uit">2 uur uit</button>${d.kind === "ev" || d.kind === "heatpump" ? "" : `<button type="button" data-doe="on" data-uur="1" data-id="${zsEsc(d.id)}" data-zeg="1 uur aan">1 uur aan</button>`}`;
      const apparaten = (a.devices || []).slice(0, 3);
      if (kanDoen) rijen.length = Math.min(rijen.length, Math.max(1, 4 - apparaten.length));   // met knoppen zijn de rijen breder: hoogstens vier
      for (const d of (kanDoen ? apparaten : (a.devices || []).filter((d) => !gezien.has(d.name))).slice(0, Math.max(0, 6 - rijen.length)))
        rijen.push(`<div class="rij${d.on ? " nu" : ""}${kanDoen ? " doe" : ""}"><b>${d.on ? "aan" : "uit"}</b><div><strong>${zsEsc(d.name)}</strong><span>${zsEsc(d.mode === "off" ? `door jou uitgezet${d.tot ? " tot " + d.tot : ""}` : d.mode === "on" ? `door jou aangezet${d.tot ? " tot " + d.tot : ""}` : d.why || (d.on ? "draait" : "wacht"))}</span></div>${kanDoen ? `<div class="doe-k">${knoppen(d)}</div>` : ""}</div>`);
      onder = `<div class="meer-kop"><b>Wat Zonnestuur regelt</b><span>tik om te sluiten</span></div><div class="meer${kanDoen ? " met-doe" : ""}">${rijen.join("") || `<div class="rij"><b>—</b><div><strong>Niets gepland</strong><span>Zonnestuur wacht op zon of een goedkoop moment</span></div></div>`}</div>${prijsDeel}`;
    } else {
      const delen = { info: this._info(a), prijs: prijsDeel, nieuws: this._nieuws() };
      const volg = (Array.isArray(cf.volgorde) && cf.volgorde.length ? cf.volgorde : ["info", "prijs", "nieuws"]).filter((k) => k in delen);
      for (const k of ["info", "prijs", "nieuws"]) if (!volg.includes(k)) volg.push(k);
      onder = volg.map((k) => delen[k]).join("");
    }
    // Het huis van nu (dezelfde tekening als op Vandaag), vrij in de lucht van het moment
    const huis = cf.huis !== false && a.huis && a.huis.z && window.zsHuis;
    return `<div class="${klas}" style="${stijl}">${sfeerLaag(sfeer && huis)}${top}
      <div class="mid${huis ? "" : " zonder-huis"}"><div class="links">${held}${doTip}${regelt}</div>
        ${huis ? `<div class="hubhuis"><div class="hstage">${sfeer ? "" : `<svg class="hz" data-los="1" data-pop="2.3" viewBox="4 66 436 204" role="img" aria-label="Je huis"></svg>`}${zsHubChips(a)}</div></div>` : ""}</div>
      <div class="onder">${onder}</div>${this._momHtml}
    </div>`;
  }
  getCardSize() { return 12; }
  getGridOptions() { return { columns: 12, rows: "auto" }; }
  static getStubConfig() { return { entity: "sensor.zonnestuur" }; }
}
// Prijs per uur als vloeiende lijn (zoals in de app), met het goedkoopste blok en een stip op nu
function zsPrijsLijn(H, now, van, tot) {
  if (!H.length) return "";
  const W = 1000, Hh = 100, ps = H.map((r) => r[1] || 0), hi = Math.max(...ps) + 0.01, lo = Math.min(0, ...ps);
  const x = (i) => (i + 0.5) / H.length * W, y = (v) => 6 + (Hh - 10) * (1 - (v - lo) / (hi - lo));
  const pts = H.map((r, i) => [x(i), y(r[1] || 0)]);
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`; }
  const ni = H.findIndex((r) => now >= r[0] && now < r[0] + 3600);
  const bi = van ? H.findIndex((r) => r[0] >= van) : -1, be = tot ? H.findIndex((r) => r[0] >= tot) : -1;
  const pct = (i) => (i / H.length * 100).toFixed(2);
  const hm = (t) => new Date(t * 1000).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
  return `<div class="plijn" role="img" aria-label="Stroomprijs per uur">
    ${bi >= 0 ? `<span class="blkl" style="left:${pct(bi)}%;width:${(((be < 0 ? H.length : be) - bi) / H.length * 100).toFixed(2)}%"><b>goedkoop ${hm(van)}–${hm(tot)}</b></span>` : ""}
    <svg viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="zsplv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2dd4bf" stop-opacity=".4"/><stop offset="1" stop-color="#2dd4bf" stop-opacity="0"/></linearGradient></defs>
      <path d="${d} L${pts[pts.length - 1][0].toFixed(1)},${Hh} L${pts[0][0].toFixed(1)},${Hh} Z" fill="url(#zsplv)"/>
      <path d="${d}" fill="none" stroke="#2dd4bf" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
    ${ni >= 0 ? `<span class="nu" style="left:${(x(ni) / W * 100).toFixed(2)}%"><i style="top:${(y(H[ni][1] || 0) / Hh * 100).toFixed(1)}%"></i></span>` : ""}</div>`;
}
// Label boven het goedkoopste blok in de prijsblokjes
function zsBlokLabel(H, van, tot) {
  if (!van || !H.length) return "";
  const bi = H.findIndex((r) => r[0] >= van), be = H.findIndex((r) => r[0] >= tot);
  if (bi < 0) return "";
  const e = be < 0 ? H.length : be, hm = (t) => new Date(t * 1000).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
  const pr = H.slice(bi, e).map((r) => r[1]).filter((v) => v != null), gem = pr.length ? pr.reduce((a, b) => a + b, 0) / pr.length : null;
  return `<span class="blklab" style="left:${((bi + e) / 2 / H.length * 100).toFixed(2)}%">goedkoop ${hm(van)}–${hm(tot)}${gem != null ? ` · <b>${Math.round(gem * 100)} ct</b>` : ""}</span>`;
}
// Label boven het duurste uur dat nog komt (alleen als het niet tegen het goedkoop-label aan staat)
function zsDuurLabel(H, now, van, tot) {
  let di = -1;
  H.forEach((r, i) => { if (r[0] + 3600 > now && r[2] === "dear" && (di < 0 || r[1] > H[di][1])) di = i; });
  if (di < 0) return "";
  const bi = H.findIndex((r) => r[0] >= van), be = H.findIndex((r) => r[0] >= tot);
  const midden = bi < 0 ? -99 : (bi + (be < 0 ? H.length : be)) / 2;
  if (Math.abs(di + 0.5 - midden) / H.length < 0.22) return "";
  const links = Math.min(92, Math.max(8, (di + 0.5) / H.length * 100));
  return `<span class="blklab duur" style="left:${links.toFixed(2)}%">duurst ${new Date(H[di][0] * 1000).getHours()}:00 · <b>${Math.round(H[di][1] * 100)} ct</b></span>`;
}
function zsLucht(z) {
  const f = (z && z.zon && z.zon.fase) || "dag";
  return f === "nacht" ? "#0b1630" : f === "schemer" ? "#3a4a7a" : "#9fd0f0";
}
// Zwevende labels bij het huis: zon, net, batterij en auto
function zsHubChips(a) {
  const h = a.huis || {}, out = [], kw = (w) => (Math.abs(w || 0) / 1000).toLocaleString("nl-NL", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " kW";
  const ic = { zon: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
    net: '<path d="M12 2.5 7 21.5M12 2.5l5 19M5 8.5h14M4 14.5h16M9 2.5h6"/>', bat: '<rect x="7" y="4.5" width="10" height="16" rx="2.5"/><path d="M10 2.5h4"/><path d="M12.5 8.5l-2 4h3l-2 4"/>',
    auto: '<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3.5 16h17v3h-17z"/><path d="M6 11h12"/>' };
  const c = (k, l, v) => `<div class="hch ${k}"><span class="i"><svg viewBox="0 0 24 24">${ic[k.split(" ")[0]]}</svg></span><span><small>${zsEsc(l)}</small><b>${zsEsc(v)}</b></span></div>`;
  const nacht = h.z && h.z.zon && h.z.zon.fase === "nacht";
  if (a.panels && h.pv != null && (h.pv > 50 || !nacht)) out.push(c("zon", "Zonnepanelen", kw(h.pv)));
  const b = (a.batteries || [])[0];
  if (b && b.soc != null) out.push(c("bat", "Batterij", Math.abs(b.w || 0) >= 100 ? (b.w > 0 ? "+" : "−") + kw(b.w) : b.soc + "%"));
  if (h.net != null) out.push(c(h.net < -30 ? "net terug" : "net", h.net < -30 ? "Terugleveren" : "Van het net", kw(h.net)));
  const ev = (a.devices || []).find((d) => d.ev), w = (a.waarnemen || [])[0];
  if (ev && ev.on && ev.w > 300) out.push(c("auto", "Auto laden", kw(ev.w)));
  else if (w && w.w >= 300) out.push(c("auto", (w.name || "Auto") + " laadt", kw(w.w)));
  else if (ev && ev.ev && ev.ev.soc != null) out.push(c("auto", ev.ev.car || "Auto", ev.ev.soc + "%"));
  else if (w && w.soc != null) out.push(c("auto", w.name || "Auto", w.soc + "%"));
  return out.join("");
}
const ZS_ACCENT = { groen: ["#3ee08f", "#0f5f3b"], blauw: ["#5b9dff", "#173a7a"], oranje: ["#ff9a3c", "#6a3200"], paars: ["#b18cff", "#3d2577"], roze: ["#ff7ab8", "#6d1f47"] };
// Valt nu binnen de nachtstand (bijv. 23:00 tot 06:30, ook over middernacht)?
function zsNacht(van, tot) {
  if (!/^\d\d:\d\d$/.test(van || "") || !/^\d\d:\d\d$/.test(tot || "")) return false;
  const d = new Date(), m = d.getHours() * 60 + d.getMinutes(), a = +van.slice(0, 2) * 60 + +van.slice(3), b = +tot.slice(0, 2) * 60 + +tot.slice(3);
  return a <= b ? m >= a && m < b : m >= a || m < b;
}
// Inter en Inter Tight (zoals de app) vanaf dezelfde plek als dit bestand: /local/zonnestuur/fonts of de Box /cards/fonts
// De map waar dit bestand vandaan kwam (/local/zonnestuur/ of de Box /cards/): de lettertypen staan ernaast
function zsBase() {
  if (window.__zsBase) return window.__zsBase;
  let src = ZS_SRC;
  try { src = src || (performance.getEntriesByType("resource").map((x) => x.name).find((n) => /zonnestuur-cards\.js/.test(n))) || ""; } catch (e) {}
  return (window.__zsBase = src ? src.replace(/zonnestuur-cards\.js.*$/, "") : "/local/zonnestuur/");
}
function zsLettertypen() {
  if (window.__zsFont || !window.FontFace || !document.fonts) return;
  window.__zsFont = 1;
  const base = zsBase();
  for (const [fam, f] of [["Inter", "inter.woff2"], ["Inter Tight", "inter-tight.woff2"]]) {
    try { new FontFace(fam, `url(${base}fonts/${f})`, { weight: "100 900", display: "swap" }).load().then((x) => document.fonts.add(x)).catch(() => {}); } catch (e) {}
  }
}
// Eén keer per kaartversie in het logboek van de koppelmotor: welke browser dit scherm heeft (zo weten we welke techniek er echt
// draait). Als waarschuwing, want gewone meldingen bewaart de koppelmotor standaard niet.
function zsMeldBrowser(hass) {
  try {
    const dag = ZS_VERSION;
    if (!hass || !hass.callService || localStorage.getItem("zs_hub_ua") === dag) return;
    localStorage.setItem("zs_hub_ua", dag);
    const kan = (p, v) => { try { return CSS.supports(p, v) ? 1 : 0; } catch (e) { return 0; } };
    const msg = `Zonnestuur-scherm ${ZS_VERSION}: ${navigator.userAgent} | ${innerWidth}x${innerHeight} | cq=${kan("container-type", "size")} mix=${kan("color", "color-mix(in srgb, red, blue)")} vt=${document.startViewTransition ? 1 : 0}`;
    hass.callService("system_log", "write", { message: msg, level: "warning", logger: "zonnestuur.hub" }).catch(() => {});
  } catch (e) {}
}
function zsHubLeft(sec) {
  const m = Math.max(0, Math.round(sec / 60));
  if (m < 60) return `nog ${m} minuten`;
  const h = Math.floor(m / 60), r = m % 60;
  return `nog ${h} uur${r >= 10 ? ` en ${r} min` : ""}`;
}

const ZS_CARDS = [
  ["zonnestuur-card", ZonnestuurCard, "Zonnestuur: nu", "Is dit een goed moment, wat Zonnestuur bespaarde en de tips van vandaag."],
  ["zonnestuur-besparing-card", ZonnestuurBesparingCard, "Zonnestuur: besparing", "Wat Zonnestuur deze maand bespaarde (klein)."],
  ["zonnestuur-prijs-card", ZonnestuurPrijsCard, "Zonnestuur: prijs en planning", "Stroomprijs per uur en wat er de komende 24 uur gepland is."],
  ["zonnestuur-auto-card", ZonnestuurAutoCard, "Zonnestuur: auto laden", "Laadkaart: stekker, laden en accu van je auto."],
  ["zonnestuur-apparaten-card", ZonnestuurApparatenCard, "Zonnestuur: apparaten", "Wat elk apparaat en de thuisbatterij nu doen, en waarom."],
  ["zonnestuur-hub-card", ZonnestuurHubCard, "Zonnestuur: groot scherm", "Schermvullend voor een Nest Hub of wandtablet: is stroom nu goedkoop, tot wanneer, en de prijs per uur."],
];
window.customCards = window.customCards || [];
for (const [tag, cls, name, description] of ZS_CARDS) {
  if (!customElements.get(tag)) customElements.define(tag, cls);
  if (!window.customCards.some((c) => c.type === tag)) window.customCards.push({ type: tag, name, description, preview: true, documentationURL: "https://github.com/zonnestuur/zonnestuur-ha" });
}
console.info(`%c ZONNESTUUR %c kaarten ${ZS_VERSION} `, "background:#ffb000;color:#1b1200;font-weight:700", "background:#0e151c;color:#fff");
