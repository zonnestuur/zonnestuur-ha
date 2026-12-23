// Zonnestuur op de Nest Hub: de standen van het scherm (0.139). Komt in hetzelfde bestand als zonnestuur-cards.js (app.kaarten_js).
//   klok     de zonneklok: 24 uur rond, 12 uur 's middags bovenaan, dus de zon komt links op en gaat rechts onder, net als buiten
//   doek     een levend schilderij: je huis in het echte weer, met de zon of maan waar hij nu staat en een lantaarn in de kleur van de prijs
//   wanneer  wat kost een was, droogbeurt, vaat of oven nu, en wanneer is het voordeliger
//   moment   het hele scherm zegt even iets: de was is klaar, stroom is nu goedkoop, de auto is vol
// Alles is één stilstaande tekening die elke minuut ververst: bewegende achtergronden laten een Nest Hub vallen.
(function () {
  "use strict";
  var KL = { zon: "#ffb547", ev: "#a78bfa", boiler: "#ff9a5c", heatpump: "#ff9a5c", battery: "#4fd1c5", batt: "#4fd1c5", generic: "#8bbcff" };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function eur(v) { return "€\u00a0" + Number(v || 0).toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function hm(ts) { return new Date(ts * 1000).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" }); }
  function uurVan(s) { var m = /^(\d\d):(\d\d)/.exec(s || ""); return m ? +m[1] + m[2] / 60 : null; }
  function mix(a, b, f) {
    var p = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }, x = p(a), y = p(b);
    return "#" + x.map(function (v, i) { return ("0" + Math.round(v + (y[i] - v) * Math.max(0, Math.min(1, f))).toString(16)).slice(-2); }).join("");
  }

  // ------------------------------------------------------------------------------------------------ de zonneklok
  function punt(uur, r) { var h = (uur - 12) * 15 * Math.PI / 180; return [300 + r * Math.sin(h), 300 - r * Math.cos(h)]; }
  function f1(v) { return v.toFixed(1); }
  function taart(u0, u1, r0, r1) {
    var a = punt(u0, r0), b = punt(u0, r1), c = punt(u1, r1), d = punt(u1, r0), g = u1 - u0 > 12 ? 1 : 0;
    return "M" + f1(a[0]) + "," + f1(a[1]) + "L" + f1(b[0]) + "," + f1(b[1]) + "A" + r1 + "," + r1 + " 0 " + g + " 1 " + f1(c[0]) + "," + f1(c[1])
      + "L" + f1(d[0]) + "," + f1(d[1]) + "A" + r0 + "," + r0 + " 0 " + g + " 0 " + f1(a[0]) + "," + f1(a[1]) + "Z";
  }
  function boog(u0, u1, r) {
    var a = punt(u0, r), b = punt(u1, r);
    return "M" + f1(a[0]) + "," + f1(a[1]) + "A" + r + "," + r + " 0 " + (u1 - u0 > 12 ? 1 : 0) + " 1 " + f1(b[0]) + "," + f1(b[1]);
  }
  // de komende 24 uur op de wijzerplaat (elk uur één keer; wat nog niet bekend is, blijft leeg)
  function uren24(H, nu) {
    var uit = {}, begin = Math.floor(nu / 3600) * 3600;
    (H || []).forEach(function (r) {
      if (r[1] == null) return;
      var u = new Date(r[0] * 1000).getHours();
      if (r[0] >= begin && r[0] < begin + 86400) uit[u] = { u: u, ts: r[0], p: r[1] };
      else if (r[0] < begin && !uit[u]) uit[u] = { u: u, ts: r[0], p: r[1], oud: true };
    });
    var l = Object.keys(uit).map(function (k) { return uit[k]; }), kom = l.filter(function (x) { return !x.oud; });
    var ps = kom.map(function (x) { return x.p; }).sort(function (a, b) { return a - b; });
    if (ps.length) {
      var q = function (f) { return ps[Math.min(ps.length - 1, Math.floor(f * ps.length))]; }, lo = q(0.25), hi = q(0.75), vlak = ps[ps.length - 1] - ps[0] < 0.03;
      l.forEach(function (x) { x.k = vlak ? "" : x.p <= lo ? "ch" : x.p >= hi ? "dr" : ""; });
    }
    return l;
  }
  function soortKleur(naam, a) {
    var d = (a.devices || []).filter(function (x) { return x.name === naam; })[0], k = d ? (d.ev ? "ev" : d.kind) : /batterij/i.test(naam) ? "battery" : /auto|laadpaal|laden/i.test(naam) ? "ev" : "generic";
    return KL[k] || KL.generic;
  }
  function plannen(a, nu) {
    return (a.plan || []).filter(function (x) { return x.ts && x.te && x.te > nu && x.ts < nu + 23.5 * 3600; })
      .map(function (x) { return { n: x.n, w: x.w, van: Math.max(x.ts, nu), ts: x.ts, te: Math.min(x.te, nu + 23.9 * 3600), nu: x.ts <= nu, c: soortKleur(x.n, a) }; });
  }
  function klok(a, c) {
    var d = new Date(), nu = d.getTime() / 1000, uur = d.getHours() + d.getMinutes() / 60, z = (a.huis || {}).z || {}, zon = z.zon || {};
    var op = uurVan(zon.op), on = uurVan(zon.onder), licht = op != null && uur > op && uur < on;
    var H = uren24((a.price || {}).h, nu), ps = H.map(function (x) { return x.p; }), hi = Math.max.apply(null, ps.concat([0.05])), lo = Math.min.apply(null, ps.concat([hi]));
    var s = '<defs><clipPath id="zkb"><circle cx="300" cy="300" r="150"/></clipPath>'
      + '<linearGradient id="zkd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f9be0"/><stop offset="1" stop-color="#c9e6fa"/></linearGradient>'
      + '<linearGradient id="zkn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2a5e"/><stop offset="1" stop-color="#0d1533"/></linearGradient>'
      + '<radialGradient id="zkg"><stop offset="0" stop-color="#ffd27a" stop-opacity=".95"/><stop offset=".45" stop-color="#ffb547" stop-opacity=".35"/><stop offset="1" stop-color="#ffb547" stop-opacity="0"/></radialGradient></defs>';
    // binnenin: boven de horizon de dag, eronder de nacht. De horizon ligt precies tussen zon op en zon onder.
    var hor = op != null ? punt(op, 150)[1] : 300, hor2 = on != null ? punt(on, 150)[1] : hor;
    s += '<circle cx="300" cy="300" r="150" fill="url(#zkn)"/><path clip-path="url(#zkb)" d="M140,' + f1(hor) + "L460," + f1(hor2) + 'L460,140L140,140Z" fill="url(#zkd)" opacity="' + (licht ? 1 : 0.42) + '"/>'
      + '<path clip-path="url(#zkb)" d="M140,' + f1(hor) + "L460," + f1(hor2) + '" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>';
    // de prijsblokjes
    H.forEach(function (x) {
      var len = 16 + 50 * (hi > lo ? (x.p - lo) / (hi - lo) : 0.3), nuu = !x.oud && x.ts <= nu && nu < x.ts + 3600;
      s += '<path class="blok ' + (x.k || "") + (x.oud ? " oud" : "") + (nuu ? " nu" : "") + '" d="' + taart(x.u + 0.1, x.u + 0.9, 218, 218 + len) + '"/>';
      x.r = 218 + len;
    });
    // tijden op de plaat
    [[12, "12"], [18, "18"], [0, "0"], [6, "6"]].forEach(function (t) { var p = punt(t[0], 203); s += '<text class="uur" x="' + f1(p[0]) + '" y="' + f1(p[1] + 6) + '">' + t[1] + "</text>"; });
    for (var i = 0; i < 24; i++) if (i % 6) { var p0 = punt(i, 200), p1 = punt(i, 206); s += '<path class="streep" d="M' + f1(p0[0]) + "," + f1(p0[1]) + "L" + f1(p1[0]) + "," + f1(p1[1]) + '"/>'; }
    // wat Zonnestuur gepland heeft: een boog per apparaat, in twee banen als ze overlappen
    var P = plannen(a, nu), baan = [0, 0];
    P.sort(function (x, y) { return x.van - y.van; }).forEach(function (x) {
      var b = x.van >= baan[0] ? 0 : 1; baan[b] = x.te;
      var u0 = new Date(x.van * 1000), a0 = u0.getHours() + u0.getMinutes() / 60, a1 = a0 + Math.max(0.25, (x.te - x.van) / 3600);
      s += '<path d="' + boog(a0, a1, b ? 165 : 182) + '" fill="none" stroke="' + x.c + '" stroke-width="11" stroke-linecap="round"/>';
    });
    // de wijzer: de zon of de maan, op zijn eigen baan
    var w0 = punt(uur, 150), w1 = punt(uur, 214);
    s += '<path class="wijzer" d="M' + f1(w0[0]) + "," + f1(w0[1]) + "L" + f1(w1[0]) + "," + f1(w1[1]) + '"/>';
    s += licht ? '<circle cx="' + f1(w0[0]) + '" cy="' + f1(w0[1]) + '" r="46" fill="url(#zkg)"/><circle cx="' + f1(w0[0]) + '" cy="' + f1(w0[1]) + '" r="17" fill="#ffc04d" stroke="#fff3d6" stroke-width="3"/>'
      : '<circle cx="' + f1(w0[0]) + '" cy="' + f1(w0[1]) + '" r="16" fill="#e9edf8" stroke="#aab6da" stroke-width="3"/><circle cx="' + f1(w0[0] - 4) + '" cy="' + f1(w0[1] - 3) + '" r="3" fill="#c3cce4"/>';
    // midden
    s += '<text class="tijd" x="300" y="308">' + c.tijd + '</text><text class="dag" x="300" y="346">' + esc(d.toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" })) + "</text>";
    if ((z.weer || {}).t != null) s += '<text class="dag" x="300" y="236">' + Math.round(z.weer.t) + "° " + esc(z.weer.woord || "") + "</text>";
    // rechts: de boodschap en wat er gebeurt
    var rij = P.slice(0, 4).map(function (x) {
      return '<li><i style="background:' + x.c + '"></i><b>' + (x.nu ? "nu" : hm(x.ts)) + "</b><span>" + esc(x.n) + " <small>" + esc(x.w) + (x.nu ? " tot " + hm(x.te) : "") + "</small></span></li>";
    }).join("");
    return '<div class="klokstand"><svg class="plaat" viewBox="10 10 580 580" role="img" aria-label="Zonneklok: de stroomprijs en je apparaten in de komende 24 uur">' + s + "</svg>"
      + '<div class="kzij">' + c.held + (rij ? '<ul class="klijst" aria-label="Wat Zonnestuur regelt">' + rij + "</ul>" : '<p class="kleeg">Vandaag staat er niets meer gepland.</p>')
      + '<p class="kuitleg"><i class="ch"></i>goedkoop <i class="dr"></i>duur</p></div></div>';
  }

  // ------------------------------------------------------------------------------------------------ het levende schilderij
  var LUCHT = [[-12, "#070d22", "#121c40", "#22305c"], [-5, "#1c2352", "#5b4a7d", "#d9805f"], [1, "#2f4a86", "#a98aa6", "#ffb46b"], [8, "#3f7fc4", "#a5cdea", "#ffe3b8"], [18, "#4b9be2", "#93caf2", "#dff1fc"]];
  function lucht(h) {
    if (h <= LUCHT[0][0]) return LUCHT[0].slice(1);
    for (var i = 1; i < LUCHT.length; i++) if (h <= LUCHT[i][0]) {
      var a = LUCHT[i - 1], b = LUCHT[i], f = (h - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(function (k) { return mix(a[k], b[k], f); });
    }
    return LUCHT[LUCHT.length - 1].slice(1);
  }
  function wolk(x, y, s, kleur, o) {
    return '<g transform="translate(' + x + "," + y + ") scale(" + s + ')" fill="' + kleur + '" opacity="' + o + '"><ellipse cx="0" cy="0" rx="86" ry="20"/><circle cx="-34" cy="-12" r="26"/><circle cx="6" cy="-26" r="36"/><circle cx="44" cy="-10" r="24"/></g>';
  }
  function boom(x, y, s, m, dn, sneeuw) {
    var kaal = m >= 11 || m <= 3, kleur = sneeuw ? "#e8eef4" : m === 10 ? "#c97b35" : m <= 5 ? "#8fc06a" : "#4f8f4c", stam = mix("#6b4a34", "#0c1330", dn);
    var t = '<g transform="translate(' + x + "," + y + ") scale(" + s + ')"><path d="M0,0V-46M0,-22L-15,-44M0,-28L14,-50M0,-40L-8,-62M0,-44L9,-66" stroke="' + stam + '" stroke-width="5" stroke-linecap="round" fill="none"/>';
    if (kaal && !sneeuw) t += '<path d="M-15,-44L-22,-58M-15,-44L-12,-60M14,-50L22,-62M14,-50L12,-66M-8,-62L-12,-74M9,-66L10,-78" stroke="' + stam + '" stroke-width="2.6" stroke-linecap="round" fill="none"/>';
    else { var k = mix(kleur, "#0c1330", dn), k2 = mix(k, "#ffffff", 0.14); t += '<circle cx="0" cy="-66" r="32" fill="' + k + '"/><circle cx="-20" cy="-50" r="22" fill="' + k + '"/><circle cx="21" cy="-52" r="21" fill="' + k + '"/><circle cx="-8" cy="-76" r="17" fill="' + k2 + '"/>'; }
    return t + "</g>";
  }
  function doek(a, c) {
    var d = new Date(), z = (a.huis || {}).z || {}, zon = z.zon || {}, w = z.weer || {}, h = zon.hoogte == null ? (c.uur > 8 && c.uur < 18 ? 25 : -20) : zon.hoogte, az = zon.azimut == null ? 180 : zon.azimut;
    var L = lucht(h), wolken = w.wolken == null ? 20 : w.wolken, dn = Math.max(0, Math.min(0.78, (8 - h) / 18)), dicht = Math.max(0, (wolken - 55) / 45), m = d.getMonth() + 1;
    var nat = (w.regen || 0) >= 0.2, sneeuw = nat && w.t != null && w.t <= 1;
    if (dicht > 0) { var g = h > 0 ? ["#7f93a6", "#a9b8c4", "#d5dde3"] : ["#0d1326", "#1b2338", "#2c3550"]; L = L.map(function (x, i) { return mix(x, g[i], dicht * 0.85); }); }
    var s = '<defs><linearGradient id="dkl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + L[0] + '"/><stop offset=".45" stop-color="' + L[1] + '"/><stop offset=".78" stop-color="' + L[2] + '"/></linearGradient>'
      + '<radialGradient id="dkz"><stop offset="0" stop-color="#fff1c9"/><stop offset=".2" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></radialGradient>';
    var lamp = c.on ? "#4ade9b" : c.piek ? "#ff6b55" : "#ffd27a";
    s += '<radialGradient id="dkp"><stop offset="0" stop-color="' + lamp + '" stop-opacity=".85"/><stop offset=".3" stop-color="' + lamp + '" stop-opacity=".32"/><stop offset="1" stop-color="' + lamp + '" stop-opacity="0"/></radialGradient></defs>';
    s += '<rect width="1024" height="600" fill="url(#dkl)"/>';
    // sterren
    if (h < -4 && wolken < 75) for (var i = 0; i < 46; i++) { var sx = (i * 197.3) % 1024, sy = (i * 83.7) % 300; s += '<circle cx="' + f1(sx) + '" cy="' + f1(sy) + '" r="' + (i % 7 ? 1.1 : 2) + '" fill="#fff" opacity="' + ((0.35 + (i % 5) * 0.13) * (1 - dicht)).toFixed(2) + '"/>'; }
    // zon (op zijn echte plek: oost links, west rechts) of maan
    if (h > -3) { var x = 60 + (az - 60) / 240 * 904, y = 400 - Math.max(-3, h) * 5.1; x = Math.max(40, Math.min(984, x)); if (x < 580) y = Math.max(y, 285); s += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="150" fill="url(#dkz)" opacity="' + (1 - dicht * 0.8).toFixed(2) + '"/>' + (dicht < 0.7 ? '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="30" fill="#fff6df"/>' : ""); }
    else if (wolken < 90) {
      var f = a.huis && z.maan != null ? z.maan : 0.5, mx = 850, my = 120, R = 32, k = Math.cos(2 * Math.PI * f), wax = f < 0.5;      // verlicht deel als sikkel
      s += '<circle cx="' + mx + '" cy="' + my + '" r="' + R + '" fill="#fff" opacity=".09"/><path d="M' + mx + "," + (my - R) + "A" + R + "," + R + " 0 0 " + (wax ? 1 : 0) + " " + mx + "," + (my + R)
        + "A" + f1(Math.abs(k) * R + 0.01) + "," + R + " 0 0 " + ((k > 0) === wax ? 0 : 1) + " " + mx + "," + (my - R) + 'Z" fill="#f3efdc"/>';
    }
    // wolken: meer en donkerder naarmate het bewolkter is
    var wk = mix(h > 0 ? "#ffffff" : "#33406b", "#8a97a5", h > 0 ? dicht * 0.55 : 0), n = Math.round(wolken / 16), WP = [[30, 118, 1.1], [270, 168, .85], [150, 232, .7], [390, 250, .8], [90, 300, .6], [230, 100, .75]];
    for (i = 0; i < Math.min(6, n); i++) s += wolk(570 + (WP[i][0] + d.getMinutes() * 1.6 + d.getHours() * 9) % 440, WP[i][1], WP[i][2], wk, (0.62 + dicht * 0.3).toFixed(2));
    // land
    var gr = sneeuw ? ["#dfe8f0", "#eef3f7", "#f8fafc", "#e4ebf1"] : m >= 12 || m <= 2 ? ["#8ea58d", "#7f9e6d", "#6f9159", "#5b7d4b"] : m >= 10 ? ["#9aa583", "#94a062", "#7f9450", "#667f43"] : ["#93b69a", "#86b46a", "#6ea556", "#558f49"];
    gr = gr.map(function (v) { return mix(v, "#0b1230", dn); });
    s += '<path d="M0,392C150,352 300,372 460,384S780,346 1024,378V600H0Z" fill="' + mix(gr[0], L[2], 0.45) + '"/>';
    // windmolens aan de horizon; ze staan zo gedraaid als het nu waait
    [[150, 384, .8], [214, 380, .62], [956, 372, .7]].forEach(function (t, j) {
      var wit = mix("#ffffff", "#2a3560", dn * 0.9), hk = (d.getMinutes() * 37 + j * 40 + (w.wind || 0) * 3) % 120;
      s += '<g transform="translate(' + t[0] + "," + t[1] + ") scale(" + t[2] + ')" stroke="' + wit + '" stroke-linecap="round"><path d="M0,0V-96" stroke-width="4"/><g transform="translate(0,-96) rotate(' + hk + ')" stroke-width="5"><path d="M0,0V-46M0,0L40,23M0,0L-40,23"/></g></g>';
    });
    s += '<path d="M0,428C180,392 330,424 520,414S860,396 1024,424V600H0Z" fill="' + gr[1] + '"/>';
    s += boom(96, 436, .9, m, dn, sneeuw) + boom(300, 424, .62, m, dn, sneeuw) + boom(988, 440, 1.05, m, dn, sneeuw);
    s += '<path d="M0,474C220,436 420,470 640,462S900,452 1024,470V600H0Z" fill="' + gr[2] + '"/>';
    s += '<path d="M0,548C140,520 300,515 470,516H1024V600H0Z" fill="' + gr[3] + '"/>';
    // de lantaarn: groen = goedkope stroom, rood = duur
    var paal = mix("#2b2f38", "#0a0e1c", dn * 0.6);
    var L2 = '<circle cx="392" cy="360" r="' + (h < 4 ? 120 : 70) + '" fill="url(#dkp)"/><path d="M392,520V376" stroke="' + paal + '" stroke-width="7" stroke-linecap="round"/><path d="M376,520h32" stroke="' + paal + '" stroke-width="9" stroke-linecap="round"/>'
      + '<path d="M378,376h28l-5,-32h-18z" fill="' + lamp + '" stroke="' + paal + '" stroke-width="4" stroke-linejoin="round"/><path d="M376,344h32l-16,-13z" fill="' + paal + '" stroke="' + paal + '" stroke-width="4" stroke-linejoin="round"/>';
    // regen of sneeuw
    var N = "";
    if (nat) for (i = 0; i < (sneeuw ? 70 : 60 + Math.min(50, w.regen * 20)); i++) { var rx = (i * 151.7 + d.getMinutes() * 31) % 1060 - 10, ry = (i * 97.3) % 600; N += sneeuw ? '<circle cx="' + f1(rx) + '" cy="' + f1(ry) + '" r="' + (2 + i % 3) + '"/>' : "M" + f1(rx) + "," + f1(ry) + "l-7,24"; }
    if (nat) N = sneeuw ? '<g fill="#fff" opacity=".9">' + N + "</g>" : '<path d="' + N + '" stroke="#dcebf8" stroke-width="2" stroke-linecap="round" opacity=".5"/>';
    var donkerTekst = h > 6 && !(dicht > 0.6 && h < 12);
    return '<div class="doek ' + (donkerTekst ? "tdonker" : "tlicht") + '"><svg class="dlucht" viewBox="0 0 1024 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + s + L2 + "</svg>"
      + '<div class="dhuis"><svg class="hz" data-los="1" data-lucht="0" data-pop="1.5" viewBox="4 66 436 204" role="img" aria-label="Je huis"></svg></div>'
      + (N ? '<svg class="dlucht dvoor" viewBox="0 0 1024 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + N + "</svg>" : "")
      + '<div class="dtekst"><div class="dtijd">' + c.tijd + '</div><p class="dzin">' + verhaal(a, c) + "</p></div></div>";
  }
  // één zin over nu, in gewone woorden
  function verhaal(a, c) {
    var aan = (a.devices || []).filter(function (x) { return x.on && x.w >= 100; }), h = a.huis || {}, w = (h.z || {}).weer || {}, uit = [];
    if (aan.length) uit.push(esc(aan[0].name) + (aan.length > 1 ? " en " + esc(aan[1].name) + " draaien" : " draait") + (h.pv > 300 && a.panels && !(h.net > 150) ? " op je zon" : ""));
    else (a.waarnemen || []).forEach(function (x) { if (x.w >= 300 && !uit.length) uit.push(esc(x.name) + " laadt"); });
    if (!uit.length && h.net < -200) uit.push("Je hebt zon over");
    if (!uit.length && w.t != null) uit.push(Math.round(w.t) + "° " + (w.woord ? "en " + esc(w.woord) : "buiten"));
    uit.push(c.on ? '<b class="g">goedkope stroom tot ' + esc(c.tot) + "</b>" : c.piek ? '<b class="r">stroom is nu duur</b>' : c.van ? "goedkope stroom " + esc(/^morgen /.test(c.van) ? c.van.replace("morgen ", "morgen vanaf ") : "vanaf " + c.van) : "");
    return uit.filter(Boolean).join(", ") + ".";
  }

  // ------------------------------------------------------------------------------------------------ wat kost het nu?
  var IC = {
    was: '<rect x="4.5" y="3" width="15" height="18" rx="2.5"/><circle cx="12" cy="13.5" r="4.4"/><path d="M8 6.5h2.5M9 14.2c1-.9 2-.9 3 0s2 .9 3 0"/>',
    droger: '<rect x="4.5" y="3" width="15" height="18" rx="2.5"/><circle cx="12" cy="13.5" r="4.4"/><path d="M8 6.5h2.5M10.6 11.8c.8.8-.8 1.8 0 3.4M13.4 11.8c.8.8-.8 1.8 0 3.4"/>',
    vaat: '<rect x="4.5" y="3" width="15" height="18" rx="2.5"/><path d="M4.5 8h15M8 5.5h2.5M8 18a4 4 0 0 1 8 0M12 11v3"/>',
    oven: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M4 9h16M7.5 6.5h.01M11 6.5h.01M14.5 6.5h2"/><rect x="7" y="11.5" width="10" height="5.5" rx="1"/>',
  };
  function wanneer(a, c) {
    var l = a.wanneer || [], nu = Date.now() / 1000;
    var k = l.map(function (x) {
      var goed = x.at <= nu + 600 || x.nu - x.b < 0.05, her = x.her && x.her > nu;
      return '<div class="wk ' + (goed ? "goed" : "") + '"><div class="wkop"><svg viewBox="0 0 24 24">' + (IC[x.s] || IC.was) + "</svg><b>" + esc(x.n) + '</b></div><div class="wnu"><b>' + eur(x.nu) + "</b><span>als je hem nu aanzet</span></div>"
        + (goed ? "" : '<div class="wbal"><i style="width:100%"></i><i class="b" style="width:' + Math.max(6, Math.round(100 * Math.max(0, x.b) / Math.max(x.nu, 0.01))) + '%"></i></div>')
        + (goed ? '<p class="wt"><b>Goed moment.</b> Veel goedkoper wordt het niet.</p>'
          : '<p class="wt">Om <b>' + hm(x.at) + "</b>" + (new Date(x.at * 1000).toDateString() !== new Date().toDateString() ? " (morgen)" : "") + " kost het <b>" + eur(x.b) + "</b></p>"
            + (c.kanDoen ? '<button type="button" class="wknop' + (her ? " aan" : "") + '" data-her="' + esc(x.s) + '" data-at="' + (her ? "" : x.at) + '">' + (her ? "Herinnering om " + hm(x.her) : "Herinner me") + "</button>" : "")) + "</div>";
    }).join("");
    return '<div class="wstand"><h2>Wat kost het als ik nu begin?</h2><div class="wrij">' + (k || '<p class="kleeg">Er zijn nog geen prijzen bekend.</p>') + "</div></div>";
  }

  // ------------------------------------------------------------------------------------------------ een moment
  var MI = { brief: '<path d="M5 4h14v10l-5.5 6H5zM13.5 20v-6H19M8 8.5h8M8 12h4"/>',  was: IC.was, goed: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6l1-8z"/>', auto: '<path d="M5 16V11l2-5h10l2 5v5M3.5 16h17v3h-17zM6 11h12"/>', herinner: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.6 1.6M4.5 5.5l3-2.5M19.5 5.5l-3-2.5"/>' }; MI.wekker = MI.herinner;
  function moment(m) {
    return '<div class="moment m-' + m.k + (String(m.t).length > 34 ? " lang" : "") + '"><span class="mic"><svg viewBox="0 0 24 24">' + (MI[m.k] || MI.goed) + '</svg></span><h2>' + esc(m.t) + "</h2><p>" + esc(m.s) + "</p><small>" + (m.k === "brief" ? "Tik als je het gelezen hebt" : m.k === "wekker" ? "Tik om hem stil te zetten" : "Tik om te sluiten") + "</small></div>";
  }
  // Wat is er veranderd sinds de vorige keer dat het scherm keek? (alleen echte veranderingen, nooit bij het openen)
  function nieuweMomenten(oud, nu, uur) {
    if (!oud) return [];
    var uit = [], stil = uur < 7 || uur >= 22;
    nu.her.forEach(function (h) { if (h.at - 60 <= nu.t && h.at + 900 > nu.t && oud.t < h.at - 60) uit.push({ k: "herinner", t: h.n + " aanzetten", s: "Dit is het moment waar je op wachtte." }); });
    if (stil) return uit;
    nu.klaar.forEach(function (n) { if (oud.klaar.indexOf(n) < 0) uit.push({ k: "was", t: n, s: "Even uitruimen, dan blijft het fris." }); });
    nu.vol.forEach(function (n) { if (oud.vol.indexOf(n) < 0 && oud.autos.indexOf(n) >= 0) uit.push({ k: "auto", t: n + " is klaar", s: "Hij is geladen tot waar jij hem wilde hebben." }); });
    if (nu.prijs != null && oud.prijs != null && nu.prijs <= 0 && oud.prijs > 0) uit.push({ k: "goed", t: "Stroom is nu gratis", s: "Zet aan wat je nog wilde aanzetten." });
    else if (nu.on && !oud.on) uit.push({ k: "goed", t: "Stroom is nu goedkoop", s: "Tot " + nu.tot + ". Een goed moment voor de was of de vaatwasser." });
    return uit;
  }

  var CSS = `
  .hub { user-select: none; -webkit-user-select: none; touch-action: pan-y; }
  .hub.vol { padding: 0; display: block; }
  .hub.vol > .top { position: absolute; z-index: 4; right: 3.4vw; top: 3.4vh; left: auto; }
  .hub.vol > .top .brand, .hub.vol > .top .clock { display: none; }
  .standen { display: inline-flex; gap: 2px; padding: 4px; border-radius: 99px; background: var(--vlak); box-shadow: 0 0 0 1px var(--lijn); }
  .standen button { width: 48px; height: 44px; display: grid; place-items: center; border: 0; border-radius: 99px; background: none; color: var(--ink2); cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .standen button svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .standen button.is { background: var(--knop); color: var(--knop-ink); }

  .klokstand { height: 100%; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 3.4vw; align-items: center; padding: 0 3.4vw 0 2.4vw; box-sizing: border-box; }
  .plaat { height: 97vh; height: calc(97 * var(--u)); width: auto; aspect-ratio: 1; display: block; }
  .plaat .blok { fill: var(--bar); stroke: var(--bar); stroke-width: 5; stroke-linejoin: round; }
  .plaat .blok.ch { fill: var(--groen); stroke: var(--groen); } .plaat .blok.dr { fill: var(--bar-dr); stroke: var(--bar-dr); }
  .plaat .blok.oud { opacity: .28; } .plaat .blok.nu { stroke: var(--ink); stroke-width: 5; }
  .plaat .uur { font: 700 19px Inter, sans-serif; fill: var(--ink2); text-anchor: middle; } .plaat .streep { stroke: var(--ink3); stroke-width: 2; opacity: .5; }
  .plaat .wijzer { stroke: var(--ink); stroke-width: 4; stroke-linecap: round; }
  .plaat .tijd { font: 700 86px "Inter Tight", Inter, sans-serif; letter-spacing: -4px; fill: #fff; text-anchor: middle; font-variant-numeric: tabular-nums; paint-order: stroke; stroke: rgba(8,16,44,.34); stroke-width: 7px; stroke-linejoin: round; }
  .plaat .dag { font: 600 17px Inter, sans-serif; fill: #fff; text-anchor: middle; paint-order: stroke; stroke: rgba(8,16,44,.5); stroke-width: 4px; stroke-linejoin: round; }
  .kzij { min-width: 0; padding-top: 9vh; } .kzij .held { background: none; box-shadow: none; padding: 0; }
  .hub.vol .kzij .h { font-size: 11vh; font-size: calc(10.5 * var(--u)); color: var(--ink); } .hub.vol .kzij .sub { color: var(--ink2); opacity: 1; white-space: normal; } .hub.vol .kzij .prijs { color: var(--ink); }
  .klijst { list-style: none; margin: 3vh 0 0; padding: 2vh 0 0; border-top: 1px solid var(--lijn); display: grid; gap: 1.7vh; font-size: 2.6vh; font-size: calc(2.6 * var(--u)); }
  .klijst li { display: grid; grid-template-columns: .8em 2.9em minmax(0, 1fr); gap: .5em; align-items: baseline; } .klijst i { width: .7em; height: .7em; border-radius: 50%; }
  .klijst b { font-variant-numeric: tabular-nums; } .klijst span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; } .klijst small { font-size: .88em; font-weight: 500; color: var(--ink2); }
  .kleeg { color: var(--ink2); font-size: 2.7vh; }
  .kuitleg { display: flex; align-items: center; gap: .5em; color: var(--ink2); font-size: 2.2vh; font-size: calc(2.2 * var(--u)); margin: 3vh 0 0; } .kuitleg i { width: .8em; height: .8em; border-radius: 3px; } .kuitleg .ch { background: var(--groen); } .kuitleg .dr { background: var(--bar-dr); margin-left: .8em; }

  .doek { position: absolute; inset: 0; overflow: hidden; } .dlucht { position: absolute; inset: 0; width: 100%; height: 100%; display: block; } .dvoor { z-index: 2; pointer-events: none; }
  .dhuis { position: absolute; right: 3%; bottom: 9%; width: 58%; } .dhuis .hz { width: 100%; height: auto; display: block; overflow: visible; }
  .dhuis .hz .hz-labels, .dhuis .hz > rect[fill="none"] { display: none; }
  .dtekst { position: absolute; z-index: 3; left: 4.6vw; top: 4.6vh; max-width: 62%; color: #fff; } .doek.tdonker .dtekst { color: #0d1f38; }
  .dtijd { font: 640 25vh/.86 "Inter Tight", Inter, sans-serif; font-size: calc(25 * var(--u)); letter-spacing: -.06em; font-variant-numeric: tabular-nums; margin-left: -.04em; }
  .dzin { font: 600 3.7vh/1.3 Inter, sans-serif; font-size: calc(3.7 * var(--u)); margin: 2.4vh 0 0; max-width: 21em; }
  .dzin b { font-weight: 750; } .doek.tlicht .dzin b.g { color: #7ff0b8; } .doek.tlicht .dzin b.r { color: #ffb3a5; } .doek.tdonker .dzin b.g { color: #064a2c; } .doek.tdonker .dzin b.r { color: #8a1c0f; }
  .doek.tlicht .dtekst { text-shadow: 0 1px 18px rgba(5,10,30,.45); }

  .wstand { grid-row: 2 / 4; display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 2.6vh; } .wstand h2 { font: 720 5.6vh/1.05 "Inter Tight", Inter, sans-serif; font-size: calc(5.6 * var(--u)); letter-spacing: -.035em; margin: 1vh 0 0; }
  .wrij { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1.5vw; }
  .wk { display: flex; flex-direction: column; background: var(--vlak); border-radius: 28px; padding: 3vh 1.8vw; box-shadow: var(--schaduw), 0 0 0 1px var(--lijn); font-size: 2.7vh; font-size: calc(2.7 * var(--u)); }
  .wk.goed { background: #dff1e6; color: #0d3a25; } .hub.donker .wk.goed { background: #10281d; color: #e6f7ee; }
  .wkop { display: flex; align-items: center; gap: .5em; } .wkop svg { width: 1.7em; height: 1.7em; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; flex: none; } .wkop b { font-weight: 680; overflow: hidden; text-overflow: ellipsis; }
  .wnu { margin: auto 0; } .wnu b { display: block; font: 760 3.3em/1 "Inter Tight", Inter, sans-serif; letter-spacing: -.05em; white-space: nowrap; font-variant-numeric: tabular-nums; } .wnu span { display: block; margin-top: .5em; font-size: .9em; opacity: .8; }
  .wbal { display: grid; gap: 7px; margin: 0 0 2.4vh; } .wbal i { display: block; height: 2.6vh; border-radius: 8px; background: var(--bar-dr); } .wbal .b { background: var(--groen); }
  .wt { margin: 0; min-height: 2.7em; line-height: 1.35; } .wt b { font-weight: 720; }
  .wknop { margin-top: 1.6vh; min-height: 52px; border: 0; border-radius: 99px; background: var(--knop); color: var(--knop-ink); font: 680 .92em/1.1 Inter, sans-serif; cursor: pointer; padding: 0 .6em; } .wknop.aan { background: var(--vlak2); color: var(--ink); }

  .moment { position: absolute; inset: 0; z-index: 6; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; padding: 0 7vw; color: #fff; background: #0f6b43; overflow: hidden; }
  .moment.m-was { background: #1f56b3; } .moment.m-auto { background: #5b3cc4; } .moment.m-herinner { background: #ffb547; color: #1f1503; }
  .moment .mic { position: absolute; right: -4vw; bottom: -14vh; width: 78vh; height: 78vh; opacity: .16; } .moment .mic svg { width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
  .moment h2 { font: 780 15vh/.98 "Inter Tight", Inter, sans-serif; font-size: calc(15 * var(--u)); letter-spacing: -.05em; margin: 0; max-width: 9em; text-wrap: balance; } .moment p { font-size: 4.2vh; font-size: calc(4.2 * var(--u)); margin: 3vh 0 0; max-width: 24em; line-height: 1.3; } .moment small { font-size: 2.4vh; margin-top: 5vh; opacity: .85; }
  .hub:not(.lite) .moment { animation: zsmom .55s cubic-bezier(.2,.9,.25,1); } @keyframes zsmom { from { clip-path: circle(0 at 80% 80%); } to { clip-path: circle(150% at 80% 80%); } }
  @media (max-aspect-ratio: 1/1) { .klokstand { grid-template-columns: 1fr; align-content: center; } .plaat { width: 92vw; height: auto; } .kzij { padding: 0 4vw; } .wrij { grid-template-columns: 1fr 1fr; } .dhuis { width: 92%; } .dtekst { max-width: 90%; top: 12vh; } .dtijd { font-size: 24vw; } .kzij { padding-top: 0; } }
  `;
  var KNOP = [["vandaag", "Vandaag", '<path d="M4 11.5 12 5l8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>'], ["klok", "Zonneklok", '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/>'],
    ["doek", "Schilderij", '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M4 16.5l4.5-5 4 4 2.5-2.5 5 4"/><circle cx="15.5" cy="9" r="1.3"/>'], ["wanneer", "Wat kost het nu?", IC.was],
    ["keuken", "Keuken: kookwekker en boodschappen", '<path d="M6 3v7a2.5 2.5 0 0 0 5 0V3M8.5 12.5V21M17 21v-7M17 14c-2 0-2.5-2-2.5-5S15.5 3 17 3z"/>'], ["week", "De week", ""], ["foto", "Eigen foto's", '<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.4"/>']];
  // De fotolijst, de week en wat je in huis regelt staan achter de knop 'Meer' (en vegen kan ook)
  var MEER = ["week", "foto", "auto", "warm", "radio", "menu"];
  function knoppen(nu, volg, vertel, meer) { return (vertel ? '<span class="standen"><button type="button" class="vertel" data-vertel aria-label="Vertel me mijn dag"><svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg></button></span>' : "") + '<span class="standen" role="group" aria-label="Scherm kiezen">' + KNOP.filter(function (k) { return MEER.indexOf(k[0]) < 0 && (!volg || volg.indexOf(k[0]) >= 0); }).map(function (k) { return '<button type="button" data-stand="' + k[0] + '" class="' + (k[0] === nu ? "is" : "") + '" aria-pressed="' + (k[0] === nu) + '" aria-label="' + k[1] + '"><svg viewBox="0 0 24 24">' + k[2] + "</svg></button>"; }).join("")
    + (meer ? '<button type="button" data-stand="menu" class="' + (MEER.indexOf(nu) >= 0 ? "is" : "") + '" aria-pressed="' + (MEER.indexOf(nu) >= 0) + '" aria-label="Meer"><svg viewBox="0 0 24 24">' + window.zsThuis.ic.menu + "</svg></button>" : "") + "</span>"; }
  // Vanzelf: overdag elke vijf minuten een andere, 's ochtends en rond het eten gewoon Vandaag, 's avonds rustig
  function vanzelf(d, foto) {
    var u = d.getHours(), b = Math.floor(d.getMinutes() / 5);
    if ((u >= 6 && u < 9) || (u >= 17 && u < 19)) return b % 4 === 3 ? "klok" : "vandaag";
    if (u >= 21 || u < 6) return b % 3 === 2 ? "klok" : foto && b % 3 === 1 ? "foto" : "doek";
    return foto ? ["vandaag", "klok", "foto", "doek"][b % 4] : ["vandaag", "klok", "doek"][b % 3];
  }
  window.zsStanden = { klok: klok, doek: doek, wanneer: wanneer, moment: moment, nieuw: nieuweMomenten, knoppen: knoppen, vanzelf: vanzelf, css: CSS, verhaal: verhaal, volg: KNOP.map(function (k) { return k[0]; }), uren24: uren24 };
})();
