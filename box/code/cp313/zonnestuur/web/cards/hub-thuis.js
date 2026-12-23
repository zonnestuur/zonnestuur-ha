// Zonnestuur op de Nest Hub: wat je er in huis mee doet (0.142).
//   menu    alles wat niet in de knoppenbalk past, met grote tegels
//   auto    hoe laat weg, en hoe vol moet hij zijn
//   warmte  een half graadje warmer of kouder, drie uur lang
//   week    de komende zeven dagen: afspraken, weer, container en de goedkoopste uren
//   deur    er wordt aangebeld: het beeld van de deurbel
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function svg(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>"; }
  function hm(t) { return new Date(t).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" }); }
  function gr(v) { return v == null || isNaN(v) ? "–" : (Math.round(v * 2 * 10) / 20).toLocaleString("nl-NL", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "°"; }
  function sleutel(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function dagErbij(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function dagNaam(d, nu) { var k = sleutel(d); return k === sleutel(nu) ? "vandaag" : k === sleutel(dagErbij(nu, 1)) ? "morgen" : d.toLocaleDateString("nl-NL", { weekday: "long" }); }
  var MIN = '<path d="M5 12h14"/>', PLUS = '<path d="M5 12h14M12 5v14"/>';
  var IC = {
    auto: '<path d="M5 16V11l2-5h10l2 5v5M3.5 16h17v3h-17zM6 11h12"/>', warmte: '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0zM12 9v7"/>',
    week: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', foto: '<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.4"/>',
    radio: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>', deur: '<path d="M6 21V3.5h12V21M3.5 21h17M14.5 12.5h.01"/>',
    menu: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
  };

  // ------------------------------------------------------------------------------------------------ menu
  // l = [{k, n, s}]: soort, naam en één regel met hoe het er nu voor staat
  function menu(l) {
    return '<div class="tmenu n' + l.length + '">' + l.map(function (x) {
      return '<button type="button" ' + (x.k === "deur" ? "data-deur" : 'data-stand="' + (x.k === "warmte" ? "warm" : x.k) + '"') + ' class="k-' + x.k + '"><i>' + svg(IC[x.k]) + "</i><b>" + esc(x.n) + "</b><span>" + esc(x.s) + "</span></button>";
    }).join("") + "</div>";
  }

  // ------------------------------------------------------------------------------------------------ hoe laat weg
  // Begin met wat er al staat: de gekozen tijd, anders de vaste klaar-tijd, anders morgen half acht
  function vertrekVoorstel(ev, nu) {
    var t = (ev.weg || ev.vast || 0) * 1000;
    if (t > nu.getTime()) return { at: t, pct: ev.pct || ev.target || 80 };
    var d = dagErbij(nu, 1); d.setHours(7, 30, 0, 0); return { at: d.getTime(), pct: ev.target || 80 };
  }
  // Kwartieren verschuiven; nooit naar het verleden en hoogstens zes dagen vooruit
  function schuif(at, min, nu) {
    var n = Math.round((at + min * 60e3) / 900e3) * 900e3, lo = Math.ceil((nu.getTime() + 60e3) / 900e3) * 900e3, d = dagErbij(nu, 6); d.setHours(23, 45, 0, 0);
    return Math.max(lo, Math.min(d.getTime(), n));
  }
  function naarDag(at, n, nu) { var o = new Date(at), d = dagErbij(nu, n); d.setHours(o.getHours(), o.getMinutes(), 0, 0); return schuif(d.getTime(), 0, nu); }
  // d = {autos: [{id, ev}], nr, keus: {at, pct}, kan, bezig: tekst}
  function auto(d) {
    var A = d.autos[d.nr] || d.autos[0], e = A.ev, nu = new Date(), k = d.keus, at = new Date(k.at), vast = e.weg && e.weg * 1000 > nu.getTime(), zelfde = vast && Math.abs(e.weg * 1000 - k.at) < 60e3 && (e.pct || e.target) === k.pct;
    var tabs = d.autos.length > 1 ? '<div class="ttabs">' + d.autos.map(function (x, i) { return '<button type="button" data-anr="' + i + '"' + (x === A ? ' class="is" aria-pressed="true"' : "") + ">" + esc(x.ev.car) + "</button>"; }).join("") + "</div>" : "";
    var soc = e.soc == null ? "" : '<div class="taccu" role="img" aria-label="Accu ' + e.soc + ' procent, doel ' + k.pct + ' procent"><i style="width:' + e.soc + '%"></i><u style="left:' + e.soc + "%;width:" + Math.max(0, k.pct - e.soc) + '%"></u></div><p class="tnu"><b>' + e.soc + "%</b> nu" + (e.km ? ", ongeveer " + e.km + " km" : "") + "</p>";
    var stand = d.bezig ? d.bezig : e.kort != null && vast ? "Dat is krap: hij komt tot ongeveer " + e.kort + "%." : e.plan ? "Laadt " + e.plan.replace(/[–-]/, " tot ") + (e.eur != null ? ", kost ongeveer €\u00a0" + Number(e.eur).toFixed(2).replace(".", ",") : "") : e.plug === false ? "De stekker zit er niet in." : e.soc != null && e.soc >= (e.target || 80) ? "Hij is vol genoeg." : "";
    var kop = '<section class="tauto"><h2>' + esc(e.car) + "</h2>" + tabs + soc + (stand ? '<p class="tzin">' + esc(stand) + "</p>" : "") + "</section>";
    if (e.ander || !d.kan) return '<div class="tpan t-auto">' + kop + '<section class="tkies"><h2>Hoe laat weg?</h2><p class="tleeg">' + (e.ander ? esc(e.ander) + " stuurt deze auto. De vertrektijd kies je daar." : "Dit kan nu alleen in de app.") + "</p></section></div>";
    var dagen = [0, 1, 2, 3].map(function (n) { var x = dagErbij(nu, n); return '<button type="button" data-adag="' + n + '"' + (sleutel(x) === sleutel(at) ? ' class="is" aria-pressed="true"' : "") + ">" + dagNaam(x, nu) + "</button>"; }).join("");
    return '<div class="tpan t-auto">' + kop + '<section class="tkies"><h2>Hoe laat weg?</h2><div class="trij n4">' + dagen + '</div><div class="ttijd"><button type="button" data-amin="-15" aria-label="Kwartier eerder">' + svg(MIN) + "</button><b>" + hm(k.at) + '</b><button type="button" data-amin="15" aria-label="Kwartier later">' + svg(PLUS) + "</button></div>"
      + '<div class="trij n4" role="group" aria-label="Hoe vol">' + [50, 70, 80, 100].map(function (p) { return '<button type="button" data-apct="' + p + '"' + (p === k.pct ? ' class="is" aria-pressed="true"' : "") + ">" + p + "%</button>"; }).join("") + "</div>"
      + '<div class="tonder">' + (vast ? '<button type="button" data-aweg>Toch niet</button>' : "") + '<button type="button" class="groot" data-azet' + (zelfde ? " disabled" : "") + ">" + (zelfde ? "Staat klaar voor " + dagNaam(at, nu) + " " + hm(k.at) : "Zet klaar") + "</button></div></section></div>";
  }

  // ------------------------------------------------------------------------------------------------ warmte
  var NIET = /koelkast|vries|fridge|freez|oven|boiler|water|auto\b|car\b|zwembad|pool|aquarium/i;
  // Ruimtes die Zonnestuur regelt, en de andere thermostaten in huis. keus = lijst van climate.x of {entity, naam}, of leeg = zelf zoeken
  function kamers(states, warm, keus) {
    var uit = (warm || []).map(function (r) { return { id: "warm:" + r.id, n: r.n, t: r.t, d: r.d, st: r.st, kan: r.kan, tot: r.tot, lo: 14, hi: 25, stap: 0.5, slim: true }; });
    var heeft = (warm || []).map(function (r) { return r.c; });
    var l = Array.isArray(keus) ? keus.map(function (x) { return typeof x === "string" ? { entity: x } : x; }) : Object.keys(states).filter(function (e) { return /^climate\./.test(e); }).map(function (e) { return { entity: e }; });
    l.forEach(function (x) {
      var s = states[x.entity], a = s && s.attributes; if (!s || heeft.indexOf(x.entity) >= 0) return;
      var naam = x.naam || String(a.friendly_name || x.entity).replace(/\s*(thermostaat|thermostat)$/i, "");
      if (!Array.isArray(keus) && (NIET.test(naam + " " + x.entity) || !(a.max_temp <= 35))) return;
      if (a.temperature == null || /^(off|unavailable|unknown)$/.test(s.state)) return;
      uit.push({ id: x.entity, n: naam, t: a.current_temperature, d: +a.temperature, st: a.hvac_action === "heating", koel: a.hvac_action === "cooling", kan: true, tot: null, lo: Math.max(10, a.min_temp || 10), hi: Math.min(25, a.max_temp || 25), stap: Math.max(0.5, a.target_temp_step || 0.5), slim: false });
    });
    return uit.slice(0, 6);
  }
  // w = {id: nieuwe waarde} die net getikt is
  function warmte(l, w, kan) {
    return '<div class="twarm n' + l.length + '">' + l.map(function (r) {
      var v = w[r.id] != null ? w[r.id] : r.d, mag = r.kan && (kan || !r.slim) && v != null;
      var zin = !r.kan ? "Zonnestuur regelt deze kamer nu niet" : r.tot ? "Zo tot " + r.tot + ", daarna weer slim" : r.st ? "Verwarmt nu" : r.koel ? "Koelt nu" : r.t != null && v != null && r.t >= v ? "Warm genoeg" : "";
      return '<section class="' + (r.st ? "stookt" : "") + '"><h2>' + esc(r.n) + '</h2><div class="tgraad">' + gr(r.t) + "</div><p>" + (zin || "&nbsp;") + "</p>"
        + (mag ? '<div class="tdoel"><button type="button" data-warm="' + esc(r.id) + '" data-d="' + -r.stap + '" aria-label="Kouder"' + (v <= r.lo ? " disabled" : "") + ">" + svg(MIN) + "</button><span><b>" + gr(v) + '</b>gewenst</span><button type="button" data-warm="' + esc(r.id) + '" data-d="' + r.stap + '" aria-label="Warmer"' + (v >= r.hi ? " disabled" : "") + ">" + svg(PLUS) + "</button></div>"
          + (r.tot ? '<button type="button" class="tslim" data-wslim="' + esc(r.id) + '">Terug naar slim</button>' : "") : v != null ? '<div class="tdoel"><span><b>' + gr(v) + "</b>gewenst</span></div>" : "") + "</section>";
    }).join("") + (l.length ? "" : '<p class="tleeg">Er is nog geen thermostaat gekoppeld.</p>') + "</div>";
  }

  // ------------------------------------------------------------------------------------------------ de week
  // Afspraken per dag. Een afspraak over meer dagen staat op elke dag; het einde van een hele dag telt niet mee.
  function perDag(l, nu) {
    var uit = []; for (var i = 0; i < 7; i++) {
      var d = dagErbij(nu, i), a = d.getTime(), b = dagErbij(nu, i + 1).getTime();
      uit.push({ d: d, k: sleutel(d), ev: l.filter(function (e) { return e.s < b && (e.e > a || (e.s === e.e && e.s >= a)) && e.e > nu.getTime(); }).map(function (e) { return { t: e.t, c: e.c, w: e.allday || (e.s < a && e.e >= b) ? "" : e.s < a ? "tot " + hm(e.e) : hm(e.s), s: e.allday ? 0 : e.s }; })
        .filter(function (e, i2, x) { return x.findIndex(function (y) { return y.t === e.t && y.w === e.w; }) === i2; }).sort(function (p, q) { return p.s - q.s; }) });
    }
    return uit;
  }
  // d = {nu, dagen: perDag(), weer: {dag: {s, t}}, afval: {dag: [{naam, kleur}]}, prijs: {dag: {van, tot, ct, v}}, ic: weerplaatjes, laden}
  function week(d) {
    var w = function (x) { var y = d.weer[x.k]; return y ? '<span class="dw">' + svg(d.ic[y.s] || d.ic.cloudy) + (y.t == null ? "" : Math.round(y.t) + "°") + "</span>" : ""; };
    var p = function (x, kort) { var y = d.prijs[x.k]; return y ? '<span class="dp' + (y.v ? " v" : "") + '">' + (kort ? svg('<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6l1-8z"/>') : (y.v ? "Waarschijnlijk goedkoop " : "Goedkoop ")) + y.van + "–" + y.tot + (kort ? "" : ", " + y.ct + " ct") + "</span>" : ""; };
    var bak = function (x) { return (d.afval[x.k] || []).map(function (b) { return '<span class="db"><i style="background:' + esc(b.kleur) + '"></i>' + esc(b.naam) + "</span>"; }).join(""); };
    var groot = d.dagen.slice(0, 2).map(function (x, i) {
      var n = (d.afval[x.k] || []).length ? 6 : 7;
      return '<section class="dg"><header><h2>' + (i ? "Morgen" : "Vandaag") + "</h2><small>" + x.d.toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "") + "</small>" + w(x) + "</header>"
        + '<div class="de">' + (x.ev.length ? x.ev.slice(0, x.ev.length > n ? n - 1 : n).map(function (e) { return '<div><i style="background:' + e.c + '"></i><time>' + (e.w || "hele dag") + "</time><b>" + esc(e.t) + "</b></div>"; }).join("") + (x.ev.length > n ? "<em>en nog " + (x.ev.length - n + 1) + "</em>" : "") : '<p class="tleeg">' + (d.laden ? "Even ophalen…" : i ? "Niets gepland" : "Verder niets vandaag") + "</p>") + "</div>"
        + '<footer>' + bak(x) + p(x) + "</footer></section>";
    }).join("");
    return '<div class="tweek">' + groot + '<section class="dr">' + d.dagen.slice(2).map(function (x) {
      return '<div class="drij"><div class="dd"><b>' + x.d.toLocaleDateString("nl-NL", { weekday: "short" }).replace(".", "") + "</b><small>" + x.d.getDate() + '</small></div><div class="di">' + (x.ev.length ? '<b><i style="background:' + x.ev[0].c + '"></i>' + esc(x.ev[0].t) + "</b>" + (x.ev.length > 1 ? "<em>+" + (x.ev.length - 1) + "</em>" : "") : "<b class=\"vrij\">niets</b>")
        + '<p>' + (x.ev.length && x.ev[0].w ? "<time>" + x.ev[0].w + "</time>" : "") + p(x, true) + (d.afval[x.k] || []).map(function (b) { return '<i class="bk" style="background:' + esc(b.kleur) + '" role="img" aria-label="' + esc(b.naam) + '"></i>'; }).join("") + "</p></div>" + w(x) + "</div>";
    }).join("") + "</section></div>";
  }

  // ------------------------------------------------------------------------------------------------ de deurbel
  var BEL = /doorbell|deurbel|_ding$|_chime$|visitor|bezoeker/;
  function stam(e) { return e.split(".")[1]; }
  function gelijk(a, b) { var i = 0; while (i < a.length && a[i] === b[i]) i++; return i; }
  // Welke bel en welke camera? c = {bel, camera} zelf aangewezen, anders zoeken. Een camera binnen telt niet als voordeur.
  function deuren(states, c) {
    c = c && typeof c === "object" ? c : {};
    var ids = Object.keys(states), cams = ids.filter(function (e) { return /^camera\./.test(e); });
    var bellen = c.bel ? [c.bel] : ids.filter(function (e) { return /^(event|binary_sensor)\./.test(e) && (((states[e].attributes || {}).device_class === "doorbell") || BEL.test(e)) && !/indoor|binnen|batter|motion|beweging/i.test(e); });
    return bellen.filter(function (b) { return states[b]; }).map(function (b) {
      var best = cams.map(function (k) { return { k: k, n: gelijk(stam(k), stam(b)) }; }).sort(function (x, y) { return y.n - x.n; })[0];
      return { bel: b, camera: c.camera || (best && best.n >= 4 ? best.k : (cams.filter(function (k) { return /deur|door|bel/i.test(k); })[0] || (cams.length === 1 && !/indoor|binnen/i.test(cams[0]) ? cams[0] : ""))) };
    });
  }
  // Is er net gebeld? oud = de vorige stand. Een gebeurtenis heeft als stand het tijdstip; dat mag niet van vóór een storing zijn.
  function gebeld(oud, nu, t) {
    if (oud === undefined || nu === oud || !nu || /^(unavailable|unknown)$/.test(nu)) return false;
    if (nu === "on") return oud === "off";
    var x = Date.parse(nu); return !isNaN(x) && t - x < 60e3 && t - x > -60e3;
  }
  function deur(m) {
    return '<div class="tdeur' + (m.beeld ? "" : " zonder") + '" role="alertdialog" aria-label="' + esc(m.t) + '"><div class="dbeeld" data-deurbeeld>' + (m.beeld ? "<p>Het beeld komt eraan…</p>" : svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2.5h-15zM10 21h4"/>')) + '</div><div class="dband"><h2>' + esc(m.t) + "</h2><span>" + esc(m.s) + "</span><small>Tik om te sluiten</small></div></div>";
  }

  var CSS = `
  .tpan, .twarm, .tweek, .tmenu { grid-row: 2 / 4; min-height: 0; display: grid; gap: 2vw; }
  .tpan section, .twarm section, .tweek section { background: var(--vlak); border-radius: 28px; padding: 3vh 2.2vw; box-shadow: var(--schaduw), 0 0 0 1px var(--lijn); min-width: 0; min-height: 0; display: flex; flex-direction: column; }
  .tpan h2, .twarm h2, .tweek h2 { font: 720 4.4vh/1 "Inter Tight", Inter, sans-serif; font-size: calc(4.4 * var(--u)); letter-spacing: -.03em; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.15; }
  .tpan button, .twarm button { font: 650 3vh/1.1 Inter, sans-serif; font-size: calc(3 * var(--u)); color: var(--ink); background: var(--bg); border: 0; border-radius: 18px; box-shadow: 0 0 0 1px var(--lijn); cursor: pointer; min-height: 52px; padding: 0 .4em; -webkit-tap-highlight-color: transparent; } .tpan button:active, .twarm button:active, .tmenu button:active { transform: scale(.97); } .tpan button:disabled, .twarm button:disabled { color: var(--ink2); cursor: default; }
  .tpan button.is { background: #ffb547; color: #1f1503; box-shadow: none; } .tleeg { color: var(--ink2); font-size: 3vh; font-size: calc(3 * var(--u)); line-height: 1.4; margin: 1.5vh 0 0; }
  .t-auto { grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr); } .tauto { justify-content: center; } .tauto h2 { font-size: 7vh; font-size: calc(7 * var(--u)); white-space: normal; }
  .taccu { position: relative; height: 5.4vh; border-radius: 99px; background: var(--lijn); overflow: hidden; margin-top: 4vh; } .taccu i, .taccu u { position: absolute; inset: 0 auto 0 0; background: var(--groen); } .taccu u { opacity: .32; } .tnu { margin: 1.6vh 0 0; font-size: 3vh; font-size: calc(3 * var(--u)); color: var(--ink2); } .tnu b { color: var(--ink); font-weight: 720; } .tzin { margin: 2.4vh 0 0; font-size: 3vh; font-size: calc(3 * var(--u)); line-height: 1.35; }
  .ttabs { display: flex; gap: .5em; margin-top: 2vh; }
  .tkies { gap: 2vh; } .trij { display: grid; gap: 1vw; } .trij.n4 { grid-template-columns: repeat(4, minmax(0, 1fr)); } .trij button { overflow: hidden; text-overflow: ellipsis; }
  .ttijd { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: space-between; } .ttijd b { font: 740 17vh/1 "Inter Tight", Inter, sans-serif; font-size: calc(17 * var(--u)); letter-spacing: -.055em; font-variant-numeric: tabular-nums; } .ttijd button { width: 76px; height: 76px; border-radius: 50%; padding: 0; }
  .ttijd svg, .tdoel svg { width: 1.3em; height: 1.3em; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; vertical-align: middle; }
  .tonder { display: flex; gap: 1vw; } .tonder button { flex: 1; min-height: 60px; } .tonder .groot { flex: 2; background: var(--knop); color: var(--knop-ink); box-shadow: none; } .tonder .groot:disabled { background: none; color: var(--groen); box-shadow: 0 0 0 1px var(--lijn); }

  .twarm { grid-template-columns: repeat(3, minmax(0, 1fr)); } .twarm.n1 { grid-template-columns: minmax(0, 56vw); justify-content: center; } .twarm.n2, .twarm.n4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } .twarm section > .tgraad { margin-top: auto; } .twarm section > p { margin: 1.2vh 0 auto !important; }
  .tgraad { font: 740 15vh/1 "Inter Tight", Inter, sans-serif; font-size: calc(15 * var(--u)); letter-spacing: -.055em; font-variant-numeric: tabular-nums; } .twarm .stookt .tgraad { color: var(--stook, #b84a00); } .hub.donker .stookt { --stook: #ffb060; } .twarm section > p { margin: 0; color: var(--ink2); font-size: 2.7vh; font-size: calc(2.7 * var(--u)); }
  .tdoel { display: flex; align-items: center; justify-content: space-between; gap: .6em; } .tdoel button { flex: none; width: 72px; height: 72px; border-radius: 50%; padding: 0; } .tdoel span { flex: 1; text-align: center; color: var(--ink2); font-size: 2.5vh; font-size: calc(2.5 * var(--u)); } .tdoel span b { display: block; color: var(--ink); font: 720 5.6vh/1.1 "Inter Tight", Inter, sans-serif; font-size: calc(5.6 * var(--u)); letter-spacing: -.035em; font-variant-numeric: tabular-nums; }
  .twarm.n4 section, .twarm.n5 section, .twarm.n6 section { padding: 1.8vh 1.8vw; } .twarm.n4 .tgraad, .twarm.n5 .tgraad, .twarm.n6 .tgraad { font-size: 8vh; font-size: calc(8 * var(--u)); } .twarm.n4 .tdoel button, .twarm.n5 .tdoel button, .twarm.n6 .tdoel button { width: 54px; height: 54px; } .twarm.n4 .tslim, .twarm.n5 .tslim, .twarm.n6 .tslim { display: none; } .twarm.n4 h2, .twarm.n5 h2, .twarm.n6 h2 { font-size: calc(3.6 * var(--u)); } .twarm.n4 .tdoel span b, .twarm.n5 .tdoel span b, .twarm.n6 .tdoel span b { font-size: calc(4.2 * var(--u)); }

  .tweek { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.5vw; } .tweek section { padding: 2.6vh 1.7vw; }
  .dg header { display: flex; align-items: baseline; gap: .5em; } .dg header small { color: var(--ink2); font-size: 2.4vh; font-size: calc(2.4 * var(--u)); white-space: nowrap; } .dw { margin-left: auto; display: inline-flex; align-items: center; gap: .25em; font-weight: 680; font-size: 3vh; font-size: calc(3 * var(--u)); font-variant-numeric: tabular-nums; flex: none; } .dw svg { width: 1.35em; height: 1.35em; fill: none; stroke: var(--ink2); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .de { flex: 1; min-height: 0; overflow: hidden; display: flex; flex-direction: column; gap: 1.7vh; padding: 2.6vh 0 1vh; } .de div { display: grid; grid-template-columns: 5px minmax(0, 1fr); column-gap: .7em; } .de div i { grid-row: 1 / 3; border-radius: 3px; } .de time { color: var(--ink2); font-size: 2.35vh; font-size: calc(2.35 * var(--u)); font-variant-numeric: tabular-nums; } .de b { font-weight: 640; font-size: 3vh; font-size: calc(3 * var(--u)); line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .de em { font-style: normal; color: var(--ink2); font-size: calc(2.4 * var(--u)); }
  .dg footer { display: grid; gap: 1.2vh; font-size: 2.35vh; font-size: calc(2.35 * var(--u)); font-weight: 600; } .db { display: flex; align-items: center; gap: .5em; } .db i { width: .85em; height: .85em; border-radius: 4px; flex: none; } .dp { color: var(--groen); font-weight: 680; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .dp.v { font-weight: 560; } .dp svg { width: .95em; height: .95em; fill: currentColor; vertical-align: -.12em; margin-right: .2em; } 
  .tweek .dr { justify-content: space-between; padding: 1.4vh 1.7vw; } .drij { flex: 1; min-height: 0; display: flex; align-items: center; gap: 1vw; border-bottom: 1px solid var(--lijn); } .drij:last-child { border: 0; } .dd { flex: none; width: 2.1em; font-size: 3vh; font-size: calc(3 * var(--u)); } .dd b { display: block; font-weight: 720; } .dd small { color: var(--ink2); font-size: .82em; } .di { flex: 1; min-width: 0; font-size: 2.6vh; font-size: calc(2.6 * var(--u)); display: grid; grid-template-columns: minmax(0, 1fr) auto; } .di b { font-weight: 620; line-height: 1.18; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; } .di time { color: var(--ink2); } .di b.vrij { color: var(--ink2); font-weight: 500; } .di b i { display: inline-block; width: 5px; height: .9em; border-radius: 3px; margin-right: .45em; vertical-align: -.1em; } .di em { font-style: normal; color: var(--ink2); padding-left: .4em; } .di p:empty { display: none; } .di p { grid-column: 1 / -1; margin: .25em 0 0; white-space: nowrap; font-size: .88em; display: flex; gap: .5em; align-items: center; } .bk { width: .85em; height: .85em; border-radius: 4px; }

  .tmenu { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.6vw; } .tmenu.n1, .tmenu.n2, .tmenu.n4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tmenu button { background: var(--vlak); color: var(--ink); border: 0; border-radius: 28px; box-shadow: var(--schaduw), 0 0 0 1px var(--lijn); padding: 3vh 2vw; display: flex; flex-direction: column; justify-content: flex-end; align-items: flex-start; text-align: left; cursor: pointer; min-width: 0; font-family: Inter, sans-serif; -webkit-tap-highlight-color: transparent; }
  .tmenu i { margin-bottom: auto; width: 9vh; height: 9vh; border-radius: 3vh; display: grid; place-items: center; background: var(--c, #5b9dff); color: #fff; } .tmenu i svg { width: 58%; height: 58%; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
  .tmenu b { font: 720 4.6vh/1.15 "Inter Tight", Inter, sans-serif; font-size: calc(4.6 * var(--u)); letter-spacing: -.03em; } .tmenu span { color: var(--ink2); font-size: 2.6vh; font-size: calc(2.6 * var(--u)); margin-top: .3em; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tmenu .k-auto { --c: #6d4fd0; } .tmenu .k-warmte { --c: #c2500a; } .tmenu .k-week { --c: #2659c4; } .tmenu .k-foto { --c: #0b7285; } .tmenu .k-radio { --c: #b0306f; } .tmenu .k-deur { --c: #16733e; }

  .tdeur { position: absolute; inset: 0; z-index: 7; background: #0c1118; color: #fff; overflow: hidden; } .dbeeld { position: absolute; inset: 0; display: grid; place-items: center; } .dbeeld img { width: 100%; height: 100%; object-fit: contain; } .dbeeld p { font-size: 3.4vh; font-size: calc(3.4 * var(--u)); color: #b9c8db; } .dbeeld > svg { width: 34vh; height: 34vh; fill: none; stroke: #ffb547; stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; margin-bottom: 14vh; }
  .dband { position: absolute; inset: auto 0 0 0; padding: 12vh 4vw 4vh; display: flex; align-items: baseline; gap: 1.6vw; background: linear-gradient(transparent, rgba(6,10,18,.86)); } .dband h2 { font: 760 8.4vh/1 "Inter Tight", Inter, sans-serif; font-size: calc(8.4 * var(--u)); letter-spacing: -.045em; margin: 0; } .dband span { font-size: 3.6vh; font-size: calc(3.6 * var(--u)); font-variant-numeric: tabular-nums; } .dband small { margin-left: auto; color: #cfd9e6; font-size: 2.5vh; font-size: calc(2.5 * var(--u)); }
  @media (max-aspect-ratio: 1/1) { .t-auto, .tweek, .twarm, .twarm.n2 { grid-template-columns: minmax(0, 1fr); } }
  `;
  window.zsThuis = { menu: menu, auto: auto, voorstel: vertrekVoorstel, schuif: schuif, naarDag: naarDag, kamers: kamers, warmte: warmte, perDag: perDag, week: week, sleutel: sleutel, deuren: deuren, gebeld: gebeld, deur: deur, graden: gr, dagNaam: dagNaam, ic: IC, css: CSS };
})();
