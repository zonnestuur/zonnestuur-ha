/* Interactieve tekening per apparaat (0.121). Productbeeld: licht, schaduw en materiaal, zonder omlijning (0.133).
   zsBeeld.html(d, s, {groot}) geeft de tekening; zsBeeld.bind(el, d, s, {mode}) maakt de onderdelen aantikbaar:
   een tik op een onderdeel (buitenunit, vat, display, trommel, stekker …) toont wat er nu gebeurt, met een knop om bij te sturen.
   De tekening beweegt mee met het echte apparaat: ventilator draait, water stroomt, trommel draait, stroom loopt door de kabel. */
(function () {
  const CSS = `
.zb{position:relative;width:100%;max-width:520px;margin:0 auto;-webkit-tap-highlight-color:transparent}
.zb svg{display:block;width:100%;height:auto;overflow:visible}
.zb .rand{stroke:#0f172a;stroke-opacity:.13;stroke-width:1}
.zb .vloer{fill:var(--zs-ink,#1f2937);opacity:.05}
.zb .snoer{fill:none;stroke:#7b8796;stroke-width:3;stroke-linecap:round}
.zb .buis{fill:none;stroke:#59646f;stroke-width:9;stroke-linecap:round;stroke-linejoin:round} .zb .buis.dun{stroke:#c98a5b;stroke-width:4.5} .zb .buis.dun.koel{stroke:#8ea0b3}
.zb .warm{stroke:#ff9a4d} .zb .koud{stroke:#63c3f5} .zb .vloei{fill:none;stroke-width:3.4;stroke-linecap:round;stroke-dasharray:2 12;opacity:0}
.zb .disptekst{fill:#eaf6ff;font:650 13px/1 "Inter Tight",Inter,system-ui,sans-serif;letter-spacing:.01em}
.zb .hot .raak{fill:transparent} .zb .hot .ring{fill:var(--zs-kaart,#fff);fill-opacity:.55;stroke:var(--zs-ink,#1f2937);stroke-opacity:.28;stroke-width:1;transition:fill-opacity .2s}
.zb .hot .kern{fill:var(--zs-amber,#f59e0b)} .zb .hot:hover .ring,.zb .hot:focus-visible .ring,.zb .hot.open .ring{fill-opacity:1;stroke:var(--zs-amber,#f59e0b);stroke-opacity:1;stroke-width:1.8}
.zb .led{fill:#8793a1} .zb.erin .led{fill:#4db8f5} .zb.aan .led{fill:#34d17a;animation:zbGloei 1.4s ease-in-out infinite}
.zb .cel{fill:#2cc3a5} .zb .cel.leeg{fill:#fff;fill-opacity:.09} .zb.aan .cel.top{animation:zbGloei 1.6s ease-in-out infinite}
.zb .mast{fill:none;stroke:var(--zs-ink2,#64748b);stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}
.zb.aan .vloei{opacity:.9;animation:zbVloei 1.1s linear infinite}
.zb .blad{transform-box:fill-box;transform-origin:center}
.zb.aan .blad{animation:zbDraai var(--zb-snel,1.4s) linear infinite}
.zb.aan .trommel{transform-box:fill-box;transform-origin:center;animation:zbDraai 2.4s linear infinite}
.zb .gloei{opacity:.18;transition:opacity .6s} .zb.aan .gloei{opacity:1;animation:zbGloei 1.8s ease-in-out infinite}
.zb .damp{opacity:0} .zb.aan .damp{animation:zbDamp 3s ease-in infinite} .zb.aan .damp.b{animation-delay:1s} .zb.aan .damp.c{animation-delay:2s}
.zb .vonk{opacity:0} .zb.aan .vonk{opacity:1;animation:zbVonk 1.6s linear infinite}
.zb .lucht{opacity:0} .zb.aan .lucht{animation:zbLucht 2.2s ease-in-out infinite} .zb.aan .lucht.b{animation-delay:.7s} .zb.aan .lucht.c{animation-delay:1.4s}
.zb .label{font:700 15px/1 "Inter Tight",Inter,system-ui,sans-serif;fill:var(--zs-ink,#1f2937)}
.zb .klein{font:600 11px/1 Inter,system-ui,sans-serif;fill:var(--zs-ink2,#475569)}
.zb .hot{cursor:pointer;outline:none}
.zb-bel{position:absolute;z-index:5;max-width:min(300px,86%);padding:12px 14px 12px;border-radius:16px;background:var(--zs-kaart,#fff);color:var(--zs-ink,#1f2937);
  box-shadow:0 12px 34px -12px rgba(15,23,42,.45),0 0 0 1px var(--zs-lijn,rgba(0,0,0,.08));font-size:14px;line-height:1.4;animation:zbIn .22s cubic-bezier(.2,.9,.3,1.2)}
.zb-bel b{display:block;font-size:15px;margin-bottom:3px}
.zb-bel .zb-knoppen{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.zb-bel button{font:600 13px Inter,system-ui,sans-serif;padding:7px 11px;border-radius:99px;border:0;background:var(--zs-vlak2,#eef1f4);color:inherit;cursor:pointer}
.zb-bel button.hoofd{background:var(--zs-knop,#f59e0b);color:var(--zs-knop-tekst,#1f1300)}
.zb-bel .dicht{position:absolute;top:6px;right:8px;background:none;padding:4px 6px;font-size:16px;line-height:1}
.zb-hint{position:absolute;left:50%;bottom:-16px;z-index:2;padding:2px 9px;border-radius:99px;background:var(--zs-kaart,#fff);box-shadow:0 0 0 1px var(--zs-lijn,rgba(0,0,0,.08));translate:-50% 0;font-size:12px;color:var(--zs-ink2,#475569);white-space:nowrap;pointer-events:none;opacity:.85}
@keyframes zbDraai{to{transform:rotate(360deg)}}
@keyframes zbVloei{to{stroke-dashoffset:-14}}
@keyframes zbGloei{0%,100%{opacity:.75}50%{opacity:1}}
@keyframes zbDamp{0%{opacity:0;transform:translateY(6px)}30%{opacity:.7}100%{opacity:0;transform:translateY(-18px)}}
@keyframes zbVonk{0%{offset-distance:0%}100%{offset-distance:100%}}
@keyframes zbLucht{0%{opacity:0;transform:translateY(-4px)}40%{opacity:.8}100%{opacity:0;transform:translateY(14px)}}
@keyframes zbIn{from{opacity:0;transform:translateY(6px) scale(.97)}}
.zb .accu-vol{fill:var(--e-auto,#8b5cf6)} .zb.aan .accu-vol{animation:zbGloei 2.2s ease-in-out infinite}
.zb .bliksem{opacity:0} .zb.aan .bliksem{opacity:1;animation:zbGloei 1.4s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.zb *,.zb-bel{animation:none!important}}
`;
  function stijl() {
    if (document.getElementById("zsBeeldCss")) return;
    const s = document.createElement("style");
    s.id = "zsBeeldCss"; s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nl = (v, n = 0) => Number(v).toLocaleString("nl-NL", { minimumFractionDigits: n, maximumFractionDigits: n });
  const tijd = (iso) => (iso ? String(iso).slice(11, 16) : "");
  const hoofd = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : "");

  function soortVan(d) {
    const n = (d.name || "").toLowerCase();
    if (d.kind === "heatpump") return "warmtepomp";
    if (d.kind === "ev") return "laadpaal";
    if (d.kind === "boiler" || /boiler|warm water|water/.test(n)) return "boiler";
    if (/droog|droger/.test(n)) return "droger";
    if (/vaat/.test(n)) return "vaat";
    if (/was/.test(n)) return "was";
    if (/airco|koel/.test(n)) return "airco";
    return "stekker";
  }
  // kleur van het water: koel blauw → heet oranje
  function waterKleur(t) {                // koel blauw, lauw geel, heet oranje (nooit groen)
    t = t == null ? 45 : t;
    if (t < 36) return "#7dd3fc";
    const f = Math.max(0, Math.min(1, (t - 36) / 26)), a = [252, 211, 77], b = [249, 115, 22];
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(",")})`;
  }
  function hot(id, x, y, label) {
    return `<g class="hot" data-hot="${id}" tabindex="0" role="button" aria-label="${esc(label)}"><circle class="raak" cx="${x}" cy="${y}" r="15"/><circle class="ring" cx="${x}" cy="${y}" r="6"/><circle class="kern" cx="${x}" cy="${y}" r="2.7"/></g>`;
  }

  // ---------- teksten bij de onderdelen ----------
  function info(d, s) {
    const aan = !!(d.on && (d.power_w || 0) > 30) || !!d.on;
    const kw = (d.power_w || 0) / 1000;
    const nu = aan ? (kw > 0.05 ? `Gebruikt nu ${nl(kw, 1)} kW.` : "Staat aan.") : "Staat nu uit.";
    const reden = d.reason ? hoofd(d.reason) + "." : "";
    const klaar = d.next_ready ? `Klaar om ${tijd(d.next_ready)}${d.next_ready_ok ? " (gelukt)" : ""}.` : "";
    const slim = d.slim || {};
    const plan = slim.zin || (d.best_hours && d.best_hours.length ? `Gepland in de goedkoopste uren: ${d.best_hours.slice(0, 3).map((h) => String(h).padStart(2, "0") + ":00").join(", ")}.` : "");
    const weer = s && s.huis && s.huis.weer, buiten = weer && weer.t != null ? weer.t : null;
    return { aan, kw, nu, reden, klaar, plan, buiten };
  }
  function delen(d, s) {
    const i = info(d, s), soort = soortVan(d), w = d.water_c, doel = d.doel_c || (d.opwarm && d.opwarm.doel);
    const o = d.opwarm;
    const water = w != null ? `Het water is ${nl(w)} °C${doel ? `, doel ${nl(doel)} °C` : ""}.` : "De watertemperatuur meet Zonnestuur hier niet.";
    const opw = o ? (o.need_min > 0 ? ` Nog ± ${o.need_min >= 90 ? nl(o.need_min / 60, 1) + " uur" : o.need_min + " min"} opwarmen.` : " Warm genoeg.") : "";
    const L = d.legionella;
    const leg = L ? (L.laatst ? `Wekelijks heet gehaald: ${nl(L.temp || L.doel)} °C.` : `Wekelijks gaat hij één keer naar ${nl(L.doel)} °C tegen legionella.`) : "";
    const knoppen = [["Terug naar slim", "auto", null, true], ["2 uur uit", "off", 2]];
    if (d.kind !== "heatpump" && d.kind !== "ev") knoppen.push(["1 uur aan", "on", 1]);
    const k = {
      warmtepomp: {
        unit: ["Buitenunit", `${i.nu} ${i.reden}${i.buiten != null ? ` Buiten is het ${nl(i.buiten)} °C: hoe kouder, hoe meer stroom per beetje warmte.` : ""}`, knoppen],
        vat: ["Het vat", water + opw, null],
        pijp: ["Wat hij van plan is", i.plan || i.klaar || "Zonnestuur kiest zelf de goedkoopste uren om bij te warmen.", null],
      },
      boiler: {
        vat: ["De boiler", water + opw + (i.klaar ? " " + i.klaar : ""), null],
        element: ["Verwarming", `${i.nu} ${i.reden}`, knoppen],
        kraan: ["Wekelijks heet", leg || "Zonnestuur warmt bij in de goedkoopste uren of met eigen zonnestroom.", null],
        plan: ["Wat hij van plan is", i.plan || "Zonnestuur kiest zelf het beste moment.", null],
      },
      machine: {
        display: ["Wanneer hij start", (d.next_ready ? `Moet klaar zijn om ${tijd(d.next_ready)}. ` : "") + (i.plan || "Zet hem klaar en kies 'Start op afstand'; Zonnestuur start hem op het goedkoopste moment."), null],
        deur: [soort === "vaat" ? "Vaatwasser" : soort === "droger" ? "Trommel" : "Trommel", `${i.nu} ${i.reden}`, knoppen],
        stekker: ["Stroom", i.aan ? `Gebruikt nu ${nl(i.kw, 2)} kW.` : "Gebruikt nu geen stroom.", null],
      },
      airco: {
        unit: ["Airco", `${i.nu} ${i.reden}`, knoppen],
        plan: ["Wat hij van plan is", i.plan || "Zonnestuur kiest zelf het beste moment.", null],
      },
      stekker: {
        stekker: ["Stopcontact", `${i.nu} ${i.reden}`, knoppen],
        apparaat: ["Wat hij van plan is", i.plan || i.klaar || "Zonnestuur zet hem aan bij eigen zonnestroom of in de goedkoopste uren.", null],
      },
    };
    return k[soort === "was" || soort === "droger" || soort === "vaat" ? "machine" : soort];
  }

  // ---------- tekeningen (0.133): productbeeld zonder omlijning, licht van linksboven (viewBox 320×160, grond op 146) ----------
  // kleurverlopen per tekening; p = eigen voorvoegsel, zodat tekeningen elkaars verlopen niet lenen
  const vid = (d) => "zb" + String(d.id || "x").replace(/[^a-z0-9]/gi, "");
  const lg = (id, stops, xy) => `<linearGradient id="${id}" ${xy || 'x1="0" y1="0" x2="1" y2="0"'}>${stops.map(([o, k, a]) => `<stop offset="${o}" stop-color="${k}"${a != null ? ` stop-opacity="${a}"` : ""}/>`).join("")}</linearGradient>`;
  const NEER = 'x1="0" y1="0" x2="0" y2="1"', SCHUIN = 'x1="0" y1="0" x2="1" y2="1"';
  const verf = (p) => lg(p + "W", [[0, "#e6eaef"], [.18, "#ffffff"], [.62, "#f3f5f8"], [1, "#c6ced8"]])
    + lg(p + "V", [[0, "#ffffff"], [1, "#d3dae2"]], NEER)
    + lg(p + "D", [[0, "#38414e"], [1, "#161b23"]], NEER)
    + lg(p + "G", [[0, "#46586b"], [.45, "#222d3a"], [1, "#141b24"]], SCHUIN)
    + lg(p + "C", [[0, "#f8fafc"], [.5, "#aab4c0"], [1, "#e7ebf0"]], SCHUIN)
    + `<radialGradient id="${p}S"><stop offset="0" stop-color="#05080d" stop-opacity=".42"/><stop offset="1" stop-color="#05080d" stop-opacity="0"/></radialGradient>`;
  const schaduw = (p, cx, rx, y) => `<ellipse class="vloer" cx="${cx}" cy="${y || 146}" rx="${rx}" ry="${Math.max(4, rx * .055).toFixed(1)}"/><ellipse cx="${cx}" cy="${y || 146}" rx="${rx}" ry="${Math.max(4, rx * .055).toFixed(1)}" fill="url(#${p}S)"/>`;
  const contact = (p, x, y) => `<rect x="${x - 15}" y="${y - 15}" width="30" height="30" rx="7" fill="url(#${p}V)" class="rand"/><circle cx="${x}" cy="${y}" r="9.5" fill="#dfe4ea"/><circle cx="${x}" cy="${y}" r="9.5" fill="none" class="rand"/><circle cx="${x - 3.8}" cy="${y}" r="1.7" fill="#39424e"/><circle cx="${x + 3.8}" cy="${y}" r="1.7" fill="#39424e"/>`;
  const snoer = (pad) => `<path d="${pad}" class="snoer"/>`;
  const zonnetje = (p, x, y, r, dim) => `<g${dim ? ` opacity="${dim}"` : ""}><defs><radialGradient id="${p}Z"><stop offset="0" stop-color="#ffd45c" stop-opacity=".55"/><stop offset="1" stop-color="#ffd45c" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="url(#${p}Z)"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffc53d"/><circle cx="${x - r * .28}" cy="${y - r * .3}" r="${r * .55}" fill="#ffe08a" opacity=".55"/></g>`;
  const damp = (x, y) => ["", " b", " c"].map((k, i) => `<path class="damp${k}" d="M${x + i * 11} ${y}q-4-6 0-11t0-11" fill="none" stroke="var(--zs-ink2,#94a3b8)" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>`).join("");

  // vat of boiler: wit geëmailleerd, met een kijkglas dat laat zien hoe vol warm water hij zit
  function vat(p, x, y, w, h, t, f, aan) {
    const mx = x + w / 2, gy = y + 24, gh = h - 48, wy = gy + gh * (1 - f), kleur = waterKleur(t);
    return `<defs><clipPath id="${p}K"><rect x="${x + 13}" y="${gy}" width="9" height="${gh}" rx="4.5"/></clipPath>${lg(p + "H", [[0, kleur], [1, kleur, .72]], `gradientUnits="userSpaceOnUse" x1="0" y1="${gy}" x2="0" y2="${gy + gh * 1.5}"`)}</defs>
<path d="M${x + 14} ${y + h - 6}v10M${x + w - 14} ${y + h - 6}v10" stroke="#6b7684" stroke-width="5" stroke-linecap="round"/>
<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="20" fill="url(#${p}W)" class="rand"/>
<path d="M${x + 1} ${y + 17}H${x + w - 1}M${x + 1} ${y + h - 17}H${x + w - 1}" stroke="#0f172a" stroke-opacity=".08" stroke-width="1.2"/>
<rect x="${x + 13}" y="${gy}" width="9" height="${gh}" rx="4.5" fill="#1b2430"/>
<g clip-path="url(#${p}K)"><rect class="peil" x="${x + 13}" y="${wy.toFixed(1)}" width="9" height="${(gy + gh - wy + 2).toFixed(1)}" fill="url(#${p}H)"/></g>
<rect x="${mx - 8}" y="${y + h * .3}" width="${w / 2}" height="22" rx="7" fill="url(#${p}G)"/><text class="disptekst" x="${mx - 8 + w / 4}" y="${y + h * .3 + 15.5}" text-anchor="middle">${t != null ? nl(t) + "°" : "–"}</text>
<circle class="gloei" cx="${mx - 8 + w / 4}" cy="${y + h * .3 + 36}" r="3" fill="#ff8a3d"/>`;
  }

  function warmtepomp(d, s) {
    const i = info(d, s), p = vid(d), w = d.water_c, f = w != null ? Math.max(.12, Math.min(.95, (w - 15) / 45)) : .55;
    const snel = i.kw > 0.1 ? Math.max(.35, 1.6 - i.kw * .35) : 1.4;
    const heen = "M124 84H166Q178 84 178 72Q178 60 190 60H210", terug = "M210 124H190Q178 124 178 116Q178 108 166 108H124";
    return `<svg viewBox="0 0 320 160" style="--zb-snel:${snel.toFixed(2)}s"><defs>${verf(p)}</defs>
${schaduw(p, 72, 72)}${schaduw(p, 245, 52)}
<path d="${heen}" class="buis"/><path d="${terug}" class="buis"/>
<path class="vloei warm" d="${heen}"/><path class="vloei koud" d="${terug}"/>
<path d="M32 138v7M112 138v7" stroke="#4b5563" stroke-width="8" stroke-linecap="round"/>
<rect x="16" y="52" width="112" height="89" rx="10" fill="url(#${p}V)" class="rand"/>
<path d="M17 64H127" stroke="#0f172a" stroke-opacity=".08"/>
<circle cx="62" cy="101" r="34" fill="url(#${p}D)"/>
<g class="blad">${[0, 120, 240].map((a) => `<path transform="rotate(${a} 62 101)" d="M62 98C56 88 58 74 70 72C80 74 78 90 65 99Z" fill="#8c98a7"/>`).join("")}<circle cx="62" cy="101" r="30" fill="none"/></g>
<circle cx="62" cy="101" r="6" fill="#cbd3dc"/>
<g fill="none" stroke="#e9edf2" stroke-opacity=".34" stroke-width="1.1"><circle cx="62" cy="101" r="13"/><circle cx="62" cy="101" r="20"/><circle cx="62" cy="101" r="27"/></g><circle cx="62" cy="101" r="34" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.6"/>
${[76, 84, 92, 100, 108, 116, 124].map((y) => `<path d="M105 ${y}h14" stroke="#0f172a" stroke-opacity=".2" stroke-width="2.2" stroke-linecap="round"/>`).join("")}
${i.buiten != null ? `<text class="klein" x="17" y="42">${nl(i.buiten)} °C buiten</text>` : ""}
${damp(236, 20)}
${vat(p, 208, 24, 74, 118, w, f, i.aan)}
${hot("unit", 116, 62, "Buitenunit")}${hot("vat", 270, 38, "Het vat")}${hot("pijp", 178, 72, "Wat hij van plan is")}
</svg>`;
  }

  function boiler(d, s) {
    const i = info(d, s), p = vid(d), w = d.water_c, f = w != null ? Math.max(.12, Math.min(.95, (w - 15) / 50)) : .6;
    const zon = /zon/.test(d.reason || ""), pad = zon ? "M70 58C92 84 104 104 126 108" : "M73 112C94 112 104 112 126 112";
    return `<svg viewBox="0 0 320 160"><defs>${verf(p)}</defs>
${schaduw(p, 168, 64)}
<path d="M156 18V6H262" class="buis dun"/><path d="M182 18V13H262" class="buis dun koel"/>
${snoer(pad)}<circle class="vonk" r="3.4" fill="#ffc53d" style="offset-path:path('${pad}')"/><circle class="vonk" r="3.4" fill="#ffc53d" style="offset-path:path('${pad}');animation-delay:.8s"/>
${zon ? zonnetje(p, 56, 42, 15) : contact(p, 58, 112)}
${vat(p, 126, 16, 86, 126, w, f, i.aan)}
${hot("vat", 198, 32, "De boiler")}${hot("element", 198, 122, "Verwarming")}${hot("kraan", 250, 10, "Wekelijks heet")}${hot("plan", 58, zon ? 74 : 86, "Wat hij van plan is")}
</svg>`;
  }

  function machine(d, s) {
    const i = info(d, s), p = vid(d), soort = soortVan(d), vaat = soort === "vaat", droog = soort === "droger";
    const disp = i.aan ? "AAN" : d.next_ready ? tijd(d.next_ready) : "KLAAR";
    const pad = "M262 118C246 134 236 132 216 128";
    return `<svg viewBox="0 0 320 160"><defs>${verf(p)}<radialGradient id="${p}T" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="#5a7288"/><stop offset=".55" stop-color="#25323f"/><stop offset="1" stop-color="#121920"/></radialGradient><clipPath id="${p}R"><circle cx="160" cy="92" r="27"/></clipPath></defs>
${schaduw(p, 160, 82)}
${snoer(pad)}<circle class="vonk" r="3.2" fill="#ffc53d" style="offset-path:path('${pad}')"/>${contact(p, 274, 106)}
<path d="M112 140v5M208 140v5" stroke="#4b5563" stroke-width="7" stroke-linecap="round"/>
<rect x="102" y="12" width="116" height="131" rx="9" fill="url(#${p}W)" class="rand"/>
<path d="M102.5 40H217.5" stroke="#0f172a" stroke-opacity=".12"/>
<circle cx="117" cy="26" r="7" fill="url(#${p}C)" class="rand"/><path d="M117 21v4" stroke="#475569" stroke-width="1.6" stroke-linecap="round"/>
<rect x="134" y="17" width="58" height="18" rx="5" fill="url(#${p}G)"/><text class="disptekst" x="163" y="30.5" text-anchor="middle">${esc(disp)}</text>
<circle class="stand" cx="205" cy="26" r="3" fill="${i.aan ? "#22c55e" : "#aeb7c2"}"/>
${vaat ? `<rect x="110" y="46" width="100" height="84" rx="6" fill="url(#${p}V)" class="rand"/><rect x="128" y="54" width="64" height="6" rx="3" fill="url(#${p}C)" class="rand"/>
<g fill="none" stroke="#38a9e8" stroke-width="2.6" stroke-linecap="round" opacity=".8"><path class="lucht" d="M140 84q10-9 20 0t20 0"/><path class="lucht b" d="M140 98q10-9 20 0t20 0"/><path class="lucht c" d="M140 112q10-9 20 0t20 0"/></g><path d="M110 134H210" stroke="#0f172a" stroke-opacity=".1"/>`
      : `<circle cx="160" cy="92" r="38" fill="url(#${p}C)" class="rand"/><circle cx="160" cy="92" r="31" fill="#10161d"/><circle cx="160" cy="92" r="28" fill="url(#${p}T)"/>
<g clip-path="url(#${p}R)"><g class="trommel"><circle cx="160" cy="92" r="28" fill="none"/><path d="M136 100C140 88 152 94 158 98S176 94 184 102C182 116 170 121 160 121S140 114 136 100Z" fill="${droog ? "#e9a15b" : "#6f8fd8"}"/><path d="M144 108C152 98 162 106 170 103S182 108 178 114C170 121 152 122 144 108Z" fill="${droog ? "#f4d9b0" : "#e7ecf5"}"/></g>${droog ? "" : `<path d="M130 106q8-4 15 0t15 0t15 0t15 0V124H130Z" fill="#59b7ee" opacity=".38"/>`}</g>
<path d="M139 82A24 24 0 0 1 156 68" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3.4" stroke-linecap="round"/><rect x="191" y="84" width="6" height="16" rx="3" fill="#8f9ba9"/>${droog ? damp(230, 60) : ""}`}
${hot("display", 218, 13, "Wanneer hij start")}${hot("deur", vaat ? 202 : 187, vaat ? 57 : 65, "Het apparaat")}${hot("stekker", 288, 92, "Stroom")}
</svg>`;
  }

  function airco(d, s) {
    const p = vid(d);
    return `<svg viewBox="0 0 320 160"><defs>${verf(p)}</defs>
<ellipse cx="160" cy="88" rx="92" ry="7" fill="url(#${p}S)" opacity=".6"/>
<rect x="66" y="24" width="188" height="58" rx="14" fill="url(#${p}V)" class="rand"/><path d="M67 62H253" stroke="#0f172a" stroke-opacity=".09"/>
<rect x="84" y="69" width="152" height="6" rx="3" fill="url(#${p}D)"/>
<rect x="204" y="38" width="34" height="14" rx="5" fill="url(#${p}G)"/><circle cx="230" cy="45" r="2.4" fill="${d.on ? "#22c55e" : "#8c98a7"}"/>
<g fill="none" stroke="#4fb4ec" stroke-width="2.8" stroke-linecap="round">${[106, 142, 178, 214].map((x, k) => `<path class="lucht${["", " b", " c", ""][k]}" d="M${x} 94q-8 12 0 22t0 20"/>`).join("")}</g>
${hot("unit", 244, 32, "Airco")}${hot("plan", 78, 34, "Wat hij van plan is")}
</svg>`;
  }

  function stekker(d, s) {
    const i = info(d, s), p = vid(d), pad = "M108 86C158 86 150 122 208 118";
    return `<svg viewBox="0 0 320 160"><defs>${verf(p)}</defs>
${schaduw(p, 250, 58)}
<rect x="32" y="52" width="68" height="68" rx="14" fill="url(#${p}V)" class="rand"/><circle cx="66" cy="86" r="23" fill="#dbe1e8"/><circle cx="66" cy="86" r="23" fill="none" class="rand"/>
${snoer(pad)}<rect x="52" y="70" width="58" height="32" rx="12" fill="url(#${p}W)" class="rand"/><circle class="gloei" cx="66" cy="86" r="3.4" fill="#22c55e"/>
<circle class="vonk" r="3.4" fill="#ffc53d" style="offset-path:path('${pad}')"/><circle class="vonk" r="3.4" fill="#ffc53d" style="offset-path:path('${pad}');animation-delay:.8s"/>
<rect x="206" y="54" width="88" height="90" rx="14" fill="url(#${p}W)" class="rand"/><rect x="216" y="64" width="68" height="24" rx="7" fill="url(#${p}G)"/><text class="disptekst" x="250" y="80.5" text-anchor="middle">${i.aan ? nl(i.kw, 2) + " kW" : "uit"}</text>
<path d="M254 97l-13 19h9l-3 15 14-20h-9z" fill="${i.aan ? "#ffb52e" : "#c3ccd6"}"/>
${hot("stekker", 94, 56, "Stopcontact")}${hot("apparaat", 286, 58, "Wat hij van plan is")}
</svg>`;
  }

  // ---------- de auto met laadpaal (viewBox 400×160, past in het laadbeeld) ----------
  // i = {naam, soc, doel, km, laadt, erin, kw, klaar, plan[], need_kwh, prijs, zon, wie}
  function wiel(p, x, r) {
    if (r) return `<g transform="translate(${x} ${147 - 21 * r}) scale(${r}) translate(-126 -126)">${wiel(p, 126)}</g>`;
    return `<circle cx="${x}" cy="126" r="21" fill="#12161c"/><circle cx="${x}" cy="126" r="20.4" fill="none" stroke="#56616f" stroke-width=".9"/><circle cx="${x}" cy="126" r="15" fill="#20272f"/>
<g fill="url(#${p}C)">${[0, 72, 144, 216, 288].map((a) => `<path transform="rotate(${a} ${x} 126)" d="M${x - 2.2} 123L${x - 4.6} 112.4A14.4 14.4 0 0 1 ${x + 4.6} 112.4L${x + 2.2} 123Z"/>`).join("")}<circle cx="${x}" cy="126" r="4.4"/></g><circle cx="${x}" cy="126" r="14.4" fill="none" stroke="#c4ccd6" stroke-width="1.3"/><circle cx="${x}" cy="126" r="1.7" fill="#3a434f"/>`;
  }
  // drie vormen (gewoon, klein, hoog) uit één tekening: de carrosserie rekt mee, de wielen blijven rond
  const LAK = { wit: ["#f4f6f9", "#eef1f5", "#d3dae3", "#a9b4c2"], blauw: ["#6f9ad4", "#4a7abb", "#34609c", "#234573"], rood: ["#dd6a6e", "#c0393f", "#9c2a31", "#701c23"],
    antraciet: ["#76828f", "#4b5662", "#363f49", "#232a32"], groen: ["#86ab96", "#587f6b", "#436453", "#2e473a"], zilver: ["#dfe4e9", "#c2c9d1", "#9fa8b3", "#77818d"] };
  const VORM = { "": [1, 1, 1], klein: [.86, .98, .93], hoog: [1.02, 1.1, 1.09] };
  function auto(i) {
    const [vx, vy, vw] = VORM[i.vorm || ""] || VORM[""], lak = LAK[i.kleur] || LAK.wit, donker = ["blauw", "rood", "antraciet", "groen"].includes(i.kleur);
    const X = (x) => +(107 + (x - 107) * vx).toFixed(1), Y = (y) => +(134 + (y - 134) * vy).toFixed(1), cx = X(137), cy = Y(99);
    const soc = i.soc != null ? Math.max(0, Math.min(100, i.soc)) : null, p = "zbAuto" + String(i.naam || "").replace(/[^a-z0-9]/gi, "");
    const kabel = i.erin ? `M44 98C44 152 104 158 ${cx} ${cy}` : "M44 98C44 132 62 132 60 108C59 96 60 92 60 88";
    const romp = "M117 133C110 131 107 124 107 114C107 104 109 97 113 90C119 78 129 66 142 58C154 51 170 48 198 47C232 46 258 52 281 67L305 83C331 86 355 91 368 98C378 104 381 112 381 121C381 129 378 133 370 134L350 134A24 24 0 1 0 302 134L183 134A24 24 0 1 0 135 134Z";
    return `<svg viewBox="0 0 400 160"><defs>${verf(p)}${lg(p + "L", [[0, lak[0]], [.42, lak[1]], [.62, lak[2]], [1, lak[3]]], NEER)}${lg(p + "R", [[0, "#3c4c5d"], [.5, "#1a232e"], [1, "#0f151c"]], NEER)}</defs>
${schaduw(p, X(244), 156 * vx, 147)}<ellipse cx="44" cy="147" rx="24" ry="4" fill="url(#${p}S)"/>
${i.zon ? zonnetje(p, 44, 22, 10) : ""}
<!-- laadpaal -->
<rect x="39" y="96" width="10" height="51" rx="3" fill="url(#${p}D)"/>
<rect x="24" y="46" width="40" height="58" rx="11" fill="url(#${p}V)" class="rand"/><rect x="29" y="51" width="30" height="48" rx="8" fill="url(#${p}G)"/>
<rect class="led" x="36" y="58" width="16" height="3.4" rx="1.7"/><path class="bliksem" d="M46 69l-7.5 11h5.4l-2 9 8-12h-5.4z" fill="#ffc53d"/>
<!-- auto -->
<g transform="translate(107 134) scale(${vx} ${vy}) translate(-107 -134)">
<path d="M135 134A24 24 0 0 1 183 134ZM302 134A24 24 0 0 1 350 134Z" fill="#0d1116"/>
<path d="${romp}" fill="url(#${p}L)" class="rand"/>
<path d="M181 125H304C303 128 302 131 302 134H183C183 131 182 128 181 125Z" fill="#1b222b"/>
<path d="M107.5 118C108 129 112 133 118 133.500L135 134C135 130 136 126 137.5 123C127 123 117 122 107.5 118ZM381 119C370 123 358 124 347 123C349 126 350 130 350 134L370 134C378 133 381 129 381 119Z" fill="#1b222b"/>
<path d="M137 82C141 71 149 63 160 58.500C171 54.5 184 53 200 53C230 53 252 58 272 70.500L291 83.500C290 84.5 288 85 285 85H141C138 85 136.5 84 137 82Z" fill="url(#${p}R)"/>
<path d="M214 53H221L223 85H214ZM168 55.500L173 54.500L166 85H161Z" fill="#0b0f14"/>
<path d="M228 54C246 56 259 62 272 70.500L291 83.500H276C262 70 246 60 228 54Z" fill="#fff" opacity=".13"/><path d="M178 54L198 53L184 85H170Z" fill="#fff" opacity=".09"/>
<path d="M150 57C168 48 200 46 226 48.500C250 51 268 59 284 70" fill="none" stroke="#fff" stroke-opacity="${donker ? .5 : .9}" stroke-width="1.6" stroke-linecap="round"/>
<path d="M112 101C170 93 300 93 374 105" fill="none" stroke="#fff" stroke-opacity="${donker ? .38 : .8}" stroke-width="1.4"/><path d="M184 116C220 110 270 110 300 116" fill="none" stroke="#5b6776" stroke-opacity=".35" stroke-width="1.4"/>
<path d="M218 86V124M294 86C299 98 299 106 297 112M161 86C163 98 172 104 180 116" fill="none" stroke="#475569" stroke-opacity=".42" stroke-width=".9"/>
<rect x="224" y="93" width="15" height="3" rx="1.5" fill="#7c8897"/><rect x="169" y="93" width="15" height="3" rx="1.5" fill="#7c8897"/>
<path d="M277 84C277 77 283 75 289 77C292 78 292 83 289 85H280Z" fill="#161c24"/>
<path d="M345 94.500C357 97 368 101 374 108C365 108 354 104 345 94.500Z" fill="#26313d"/><path d="M349 96.500C359 98.5 367 102 372 106.5" fill="none" stroke="#f3f8ff" stroke-width="1.9" stroke-linecap="round"/>
<path d="M111 94L128 92C127 97 124 100 119 101L108.5 102C109 99 110 96 111 94Z" fill="#d9363e"/><path d="M111 96.500L125 95" stroke="#ff9a9a" stroke-width="1.2" stroke-linecap="round"/>
</g>
${wiel(p, X(159), vw)}${wiel(p, X(326), vw)}
<!-- accu in de bodem -->
<rect x="${X(242) - 52}" y="128" width="104" height="4" rx="2" fill="#39434f"/>${soc != null ? `<rect class="accu-vol" x="${X(242) - 52}" y="128" width="${(104 * soc / 100).toFixed(1)}" height="4" rx="2"/>` : ""}
<!-- kabel -->
${i.erin ? `<rect x="${cx - 6}" y="${cy - 7}" width="13" height="11" rx="4" fill="#1b222b"/>` : ""}
<path d="${kabel}" fill="none" stroke="#0f141b" stroke-width="4.4" stroke-linecap="round"/><path d="${kabel}" fill="none" stroke="#6b7787" stroke-width="1.4" stroke-linecap="round" stroke-opacity=".7"/>
${i.erin ? `<path d="M${cx - 5} ${cy + 6}L${cx + 2} ${cy - 4}" stroke="#e7ebf0" stroke-width="5" stroke-linecap="round"/>` : `<rect x="56" y="82" width="8" height="13" rx="3" fill="#e7ebf0" class="rand"/>`}
${[0, .55, 1.1].map((t) => `<circle class="vonk" r="3.2" fill="#ffc53d" style="offset-path:path('${kabel}');animation-delay:${t}s"/>`).join("")}
${hot("auto", X(252), Y(57), "De auto")}${hot("accu", X(242), 130, "De accu")}${hot("paal", 60, 50, "De laadpaal")}${hot("plan", 84, 138, "Wanneer hij laadt")}
</svg>`;
  }
  function autoDelen(i) {
    const nlp = (v) => Math.round(v) + "%";
    const plan = (i.plan || []).length ? `Laadt in de goedkoopste uren: ${i.plan.length > 2 ? i.plan[0] + " tot " + i.plan[i.plan.length - 1] : i.plan.join(" en ")}.` : "";
    const stuurt = i.wie ? `${i.wie} stuurt het laden; Zonnestuur kijkt mee en rekent uit wat het zelf had gedaan.` : "";
    return {
      auto: [i.naam || "De auto", (i.soc != null ? `De accu is ${nlp(i.soc)} vol` + (i.km ? `, genoeg voor ± ${Math.round(i.km)} km.` : ".") : "Het percentage van de accu is niet bekend.")
        + (i.doel != null && i.klaar ? ` Doel: ${nlp(i.doel)} om ${i.klaar}.` : ""), null],
      accu: ["De accu", i.doel != null && i.soc != null && i.doel > i.soc
        ? `Het gestreepte stuk moet er nog bij: van ${nlp(i.soc)} naar ${nlp(i.doel)}${i.need_kwh ? `, ± ${nl(i.need_kwh, 1)} kWh` : ""}. Het streepje is het doel.`
        : i.soc != null ? "Vol genoeg voor je volgende rit." : "Zodra de auto zijn percentage doorgeeft, staat het hier.", null],
      paal: ["De laadpaal", i.laadt ? `Laadt nu met ${nl(i.kw || 0, 1)} kW${i.zon ? " op je eigen zonnestroom" : ""}.` + (i.prijs != null ? ` Stroom kost nu ${nl(i.prijs * 100, 0)} cent per kWh.` : "")
        : i.erin ? "De stekker zit erin. Hij wacht op een goedkoop uur of op zon." : "De stekker zit er niet in.", null],
      plan: ["Wanneer hij laadt", stuurt || plan || (i.klaar ? `Zonnestuur zorgt dat hij om ${i.klaar} vol genoeg is, in de goedkoopste uren of met zon.` : "Zeg wanneer je wegrijdt; Zonnestuur zorgt dat hij dan vol genoeg is."), null],
    };
  }
  function autoHtml(i, o) {
    stijl();
    o = o || {};
    let hint = "";
    try { if (o.hint !== false && !localStorage.getItem("zs_zb_hint")) hint = `<div class="zb-hint">Tik op een bolletje</div>`; } catch (e) { /* geen opslag */ }
    return `<div class="zb auto${i.laadt ? " aan" : ""}${i.erin ? " erin" : ""}" role="group" aria-label="Tekening van ${esc(i.naam || "de auto")} bij de laadpaal">${auto(i)}${hint}</div>`;
  }
  function bindAuto(root, i) { bind(root, { id: "auto", name: i.naam }, null, { delen: autoDelen(i) }); }

  // ---------- thuisbatterij (0.123): kast met cellen; stroom van zon of net erin, naar het huis of net eruit ----------
  // b = batterij uit /api/status (soc, power_w, action, capacity_kwh, kwh, min_soc, target_soc, next, observing, leverancier, gemeten)
  function batInfo(b, s) {
    const pw = b.power_w || 0, laadt = pw > 30, levert = pw < -30;
    // zelfde uitleg als de kaart eronder: 'charge' = van het net, anders van de zon (als er panelen zijn)
    const bron = laadt ? (b.action === "charge" || !(s && s.has_panels) ? "net" : "zon") : null;
    const naar = levert ? (b.action === "export" ? "net" : "huis") : null;
    return { pw, laadt, levert, bron, naar, kw: Math.abs(pw) / 1000, soc: b.soc == null ? null : Math.max(0, Math.min(100, b.soc)) };
  }
  function batterij(b, s) {
    const i = batInfo(b, s), soc = i.soc == null ? 0 : i.soc, n = 5, vol = Math.round(soc / 100 * n * 2) / 2;
    const cellen = Array.from({ length: n }, (_, k) => { const j = n - 1 - k, y = 33 + k * 20.5;
      const f = Math.max(0, Math.min(1, vol - j)), top = f > 0 && f < 1 || (f === 1 && Math.ceil(vol) - 1 === j);
      return `<rect class="cel leeg" x="144" y="${y}" width="32" height="15" rx="3.5"/>${f > 0 ? `<rect class="cel${top ? " top" : ""}" x="144" y="${y + 15 * (1 - f)}" width="32" height="${15 * f}" rx="3.5"/>` : ""}`; }).join("");
    const zonPad = "M72 52Q112 52 134 76", netPad = "M74 118Q106 118 134 104", huisPad = "M186 92Q220 92 244 104", p = vid({ id: "b" + b.id });
    const vonk = (pad, terug) => [0, .5, 1].map((t) => `<circle class="vonk" r="3.4" fill="#ffc53d" style="offset-path:path('${pad}');animation-delay:${t}s${terug ? ";animation-direction:reverse" : ""}"/>`).join("");
    const lijn = (pad, aan) => `<path d="${pad}" class="snoer" stroke-opacity="${aan ? 1 : .3}"/>`;
    const actief = (i.laadt && i.bron === "zon") || (i.levert && i.naar === "huis") || (i.laadt && i.bron === "net") || (i.levert && i.naar === "net");
    return `<svg viewBox="0 0 320 160"><defs>${verf(p)}</defs>
${schaduw(p, 160, 50)}${schaduw(p, 276, 44)}
${zonnetje(p, 58, 44, 13, i.bron === "zon" ? 1 : .45)}
<!-- net: hoogspanningsmast -->
<g opacity="${i.bron === "net" || i.naar === "net" ? 1 : .5}"><path class="mast" d="M48 146L58 96L68 146M51 130H65M54 114H62M44 104H72M47 96H69M58 96V88M51 130L62 114M65 130L54 114"/></g>
${lijn(zonPad, i.bron === "zon")}${lijn(netPad, i.bron === "net" || i.naar === "net")}${lijn(huisPad, i.naar === "huis")}
${i.laadt && i.bron === "zon" ? vonk(zonPad) : ""}${i.laadt && i.bron === "net" ? vonk(netPad) : ""}${i.levert && i.naar === "net" ? vonk(netPad, true) : ""}${i.levert && i.naar === "huis" ? vonk(huisPad) : ""}
<!-- batterijkast -->
<rect x="130" y="18" width="60" height="127" rx="11" fill="url(#${p}W)" class="rand"/><rect x="139" y="27" width="42" height="109" rx="7" fill="url(#${p}G)"/>
${cellen}
<text class="label" x="160" y="12" text-anchor="middle">${i.soc == null ? "?" : nl(i.soc) + "%"}</text>
<!-- huis -->
<path d="M246 146V98L276 76L306 98V146Z" fill="url(#${p}V)" class="rand"/><path d="M240 100L276 72L312 100" fill="none" stroke="#c0563f" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><rect x="280" y="116" width="16" height="30" rx="2" fill="url(#${p}D)"/>
<rect x="255" y="108" width="17" height="15" rx="2" fill="${i.naar === "huis" ? "#ffd05c" : "#8fa3b8"}"/>
${actief ? `<text class="klein" x="${i.naar === "huis" ? 214 : 104}" y="${i.naar === "huis" ? 84 : i.bron === "zon" ? 48 : 134}" text-anchor="middle">${nl(i.kw, 1)} kW</text>` : ""}
${hot("accu", 182, 24, "De batterij")}${hot("stroom", i.naar === "huis" ? 222 : 100, i.naar === "huis" ? 96 : i.bron === "net" || i.naar === "net" ? 116 : 62, "Wat hij nu doet")}${hot("plan", 302, 80, "Wat hij van plan is")}
</svg>`;
  }
  function batDelen(b, s) {
    const i = batInfo(b, s), wie = b.observing ? (b.leverancier || "Je leverancier") : "Zonnestuur";
    const BACT = { auto: "zelf gebruiken", save: "vasthouden voor de dure uren", charge: "laden van het net", export: "stroom verkopen", idle: "wachten op de middagzon", manual: "met de hand bediend" };
    const kwh = b.kwh != null ? ` Er zit ± ${nl(b.kwh, 1)} van de ${nl(b.capacity_kwh || 0, 1)} kWh in.` : "";
    const gm = b.gemeten || {};
    const geleerd = gm.cap ? ` Gemeten: ± ${nl(gm.cap, 1)} kWh bruikbaar${gm.eff ? `, rendement ${Math.round(gm.eff * 100)}%` : ""}.` : " Zonnestuur meet bij elke volle lading hoeveel er echt in past.";
    const nu = i.laadt ? `Laadt ${nl(i.kw, 1)} kW ${i.bron === "net" ? "van het net, omdat de stroom nu goedkoop is" : "van je eigen zonnestroom, die anders het net op gaat"}.`
      : i.levert ? (i.naar === "net" ? `Verkoopt ${nl(i.kw, 1)} kW aan het net, omdat de stroom nu veel oplevert.` : `Levert ${nl(i.kw, 1)} kW aan je huis, zodat je minder stroom koopt.`)
      : b.action === "save" ? "Houdt de stroom vast voor de dure uren straks." : "Rust: laden of leveren levert nu niets op.";
    const nx = b.next;
    const plan = nx ? `${b.observing ? "Zonnestuur zou" : "Straks"} om ${nx.start}: ${BACT[nx.action] || nx.action}${nx.action === "charge" && nx.soc ? ` tot ${Math.round(nx.soc)}%` : ""}${nx.why ? ` (${nx.why})` : ""}.`
      : "De komende uren gewoon zelf gebruiken: laden of vasthouden levert nu te weinig op.";
    return {
      accu: [b.name || "Thuisbatterij", (i.soc == null ? "Het laadniveau is niet bekend." : `${nl(i.soc)}% vol.`) + kwh + (b.min_soc ? ` Zonnestuur laat hem nooit onder ${Math.round(b.min_soc)}% zakken.` : "") + geleerd, null],
      stroom: ["Wat hij nu doet", (b.observing ? `${wie} stuurt. ` : "") + nu, null],
      plan: ["Wat hij van plan is", plan, null],
    };
  }
  function batHtml(b, s, o) {
    stijl();
    o = o || {};
    const i = batInfo(b, s);
    let hint = "";
    try { if (o.hint !== false && !localStorage.getItem("zs_zb_hint")) hint = `<div class="zb-hint">Tik op een bolletje</div>`; } catch (e) { /* geen opslag */ }
    return `<div class="zb bat${i.laadt || i.levert ? " aan" : ""}" role="group" aria-label="Tekening van ${esc(b.name || "de thuisbatterij")}">${batterij(b, s)}${hint}</div>`;
  }
  function bindBat(root, b, s) { bind(root, { id: "bat-" + b.id, name: b.name }, s, { delen: batDelen(b, s) }); }

  // laadpaal zonder gekoppelde auto: dezelfde tekening, zonder percentage
  const paalInfo = (d, s) => ({ naam: "De auto", soc: null, laadt: !!d.on && (d.power_w || 0) > 50, erin: d.plugged !== false && !!d.on, kw: (d.power_w || 0) / 1000,
    klaar: d.next_ready ? tijd(d.next_ready) : null, prijs: s && s.price_now, zon: /zon/.test(d.reason || "") });
  function html(d, s, o) {
    stijl();
    o = o || {};
    const soort = soortVan(d);
    if (soort === "laadpaal") return autoHtml(paalInfo(d, s), o);
    const svg = soort === "warmtepomp" ? warmtepomp(d, s) : soort === "boiler" ? boiler(d, s)
      : soort === "airco" ? airco(d, s) : soort === "stekker" ? stekker(d, s) : machine(d, s);
    const aan = !!d.on;
    let hint = "";
    try { if (o.hint !== false && !localStorage.getItem("zs_zb_hint")) hint = `<div class="zb-hint">Tik op een bolletje</div>`; } catch (e) { /* geen opslag */ }
    return `<div class="zb${aan ? " aan" : ""}${o.groot ? " groot" : ""}" data-zb="${esc(d.id)}" role="group" aria-label="Tekening van ${esc(d.name)}">${svg}${hint}</div>`;
  }

  const OPEN = {};
  function bind(root, d, s, opts) {
    opts = opts || {};
    const el = root.matches && root.matches(".zb") ? root : root.querySelector(".zb");
    if (!el || el._zb) return;
    el._zb = true;
    // de kaart wordt elke paar seconden opnieuw getekend: onthoud per apparaat welk wolkje open stond
    const host = OPEN, sleutel = String(d.id);
    const dl = opts.delen || (soortVan(d) === "laadpaal" ? autoDelen(paalInfo(d, s)) : delen(d, s)) || {};
    const sluit = () => { delete host[sleutel]; el.querySelectorAll(".zb-bel").forEach((b) => b.remove()); el.querySelectorAll(".hot.open").forEach((h) => h.classList.remove("open")); };
    const open = (h, stil) => {
      const was = h.classList.contains("open");
      sluit();
      if (was) return;
      const deel = dl[h.dataset.hot];
      if (!deel) return;
      try { localStorage.setItem("zs_zb_hint", "1"); } catch (e) { /* geen opslag */ }
      const hint = el.querySelector(".zb-hint"); if (hint) hint.remove();
      h.classList.add("open");
      const [titel, tekst, knoppen] = deel;
      const bel = document.createElement("div");
      bel.className = "zb-bel"; bel.setAttribute("role", "dialog"); bel.setAttribute("aria-label", titel);
      bel.innerHTML = `<button class="dicht" aria-label="Sluiten">×</button><b>${esc(titel)}</b>${esc(tekst)}` +
        (knoppen && opts.mode ? `<div class="zb-knoppen">${knoppen.map(([t, m, u, h1]) => `<button data-m="${m}" data-u="${u || ""}" class="${h1 && d.mode !== "auto" ? "hoofd" : ""}">${esc(t)}</button>`).join("")}</div>` : "");
      if (stil) bel.style.animation = "none";
      el.appendChild(bel);
      host[sleutel] = h.dataset.hot;
      // plaats bij het bolletje, binnen de tekening
      const r = el.getBoundingClientRect(), c = h.querySelector(".ring").getBoundingClientRect();
      const bw = bel.offsetWidth, bh = bel.offsetHeight;
      let x = c.left - r.left + c.width / 2 - bw / 2, y = c.top - r.top + c.height + 8;
      x = Math.max(0, Math.min(r.width - bw, x));
      if (y + bh > r.height + 40) y = Math.max(0, c.top - r.top - bh - 8);
      bel.style.left = x + "px"; bel.style.top = y + "px";
      bel.querySelector(".dicht").onclick = (e) => { e.stopPropagation(); sluit(); };
      bel.querySelectorAll("[data-m]").forEach((b) => b.onclick = async (e) => {
        e.stopPropagation();
        b.disabled = true;
        try { await opts.mode(b.dataset.m, b.dataset.u ? Number(b.dataset.u) : null); } finally { sluit(); }
      });
    };
    el.addEventListener("click", (e) => {
      const h = e.target.closest(".hot");
      if (h) { e.stopPropagation(); open(h); }
      else if (!e.target.closest(".zb-bel")) sluit();
    });
    el.addEventListener("keydown", (e) => {
      const h = e.target.closest && e.target.closest(".hot");
      if (h && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(h); }
      if (e.key === "Escape") sluit();
    });
    const weer = host[sleutel] && el.querySelector(`.hot[data-hot="${host[sleutel]}"]`);
    if (weer) requestAnimationFrame(() => open(weer, true));      // na verversen: zelfde wolkje weer open, met de nieuwe cijfers
  }

  window.zsBeeld = { html, bind, soortVan, autoHtml, bindAuto, batHtml, bindBat };
})();
