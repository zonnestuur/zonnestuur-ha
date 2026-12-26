/* Zonnestuur huis — een tekening van jouw huis van nu: het weer, de zon of de maan op de echte plek,
 * en binnen de apparaten die Zonnestuur kent. Een doorsnede zoals een bouwtekening (licht en schaduw, zonder omlijning; 0.133),
 * met een groen netkastje in de straat: zo gaat stroom in Nederland onder de grond naar je huis.
 * Gebruik: zsHuis.teken(svgElement, status, onderschriftElement). */
(function () {
  "use strict";
  var W = 440, H = 300, GR = 236;          // breedte, hoogte, grondlijn

  function nl(x, d) { return Number(x).toLocaleString("nl-NL", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function kw(w) { return nl(Math.abs(w || 0) / 1000, Math.abs(w || 0) >= 10000 ? 0 : 1); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ---------- kleuren per moment van de dag ----------
  function f1(v) { return Math.round(v * 10) / 10; }
  function mix(a, b, f) { var p = function (h, i) { return parseInt(h.substr(1 + i * 2, 2), 16); }; return "#" + [0, 1, 2].map(function (i) { return ("0" + Math.round(p(a, i) + (p(b, i) - p(a, i)) * f).toString(16)).slice(-2); }).join(""); }
  var KLEUR = {
    dag:     { lucht: ["#9fd0f0", "#e4f2fb"], grond: "#a9cc88", grond2: "#93ba72", inkt: "#13202b", steen: "#bd5f45", voeg: "#dcae97", muur: "#fbf7ef", kamer: "#f3ede2", licht: "#f3ede2", wolk: "#ffffff", ster: 0 },
    grijs:   { lucht: ["#b8c4ce", "#e2e8ec"], grond: "#b4c2a3", grond2: "#9fb08c", inkt: "#13202b", steen: "#ab5b46", voeg: "#cba594", muur: "#f6f3ec", kamer: "#ece7dd", licht: "#f3e6c8", wolk: "#f1f4f6", ster: 0 },
    schemer: { lucht: ["#3a4a7a", "#f2a66e"], grond: "#7f8f6c", grond2: "#6d7c5c", inkt: "#13202b", steen: "#a8513c", voeg: "#cf9a80", muur: "#efe6d8", kamer: "#e5d9c4", licht: "#ffd58a", wolk: "#d9c3c6", ster: 0.4 },
    nacht:   { lucht: ["#0b1630", "#26375f"], grond: "#2b3b33", grond2: "#24322b", inkt: "#0a111c", steen: "#6a3834", voeg: "#8a5a52", muur: "#b9a894", kamer: "#3a4458", licht: "#ffcf6e", wolk: "#55627a", ster: 1 }
  };

  function soortVan(d) {
    var n = (d.name || "").toLowerCase();
    if (d.kind === "ev") return "auto";
    if (d.kind === "heatpump") return "warmtepomp";
    if (d.kind === "boiler" || /boiler|water/.test(n)) return "boiler";
    if (/droog/.test(n)) return "droger";
    if (/vaat/.test(n)) return "vaat";
    if (/was/.test(n)) return "was";
    if (/airco|koel/.test(n)) return "airco";
    return "stekker";
  }

  // ---------- onderdelen ----------
  function wolk(x, y, s, kleur, inkt, i) {
    var d = "M" + (x - 34 * s) + " " + y + "a" + 14 * s + " " + 14 * s + " 0 0 1 " + 16 * s + " -" + 13 * s +
      "a" + 19 * s + " " + 19 * s + " 0 0 1 " + 34 * s + " -" + 4 * s + "a" + 13 * s + " " + 13 * s + " 0 0 1 " + 18 * s + " " + 17 * s + "z";
    return '<g class="hz-wolk" style="animation-duration:' + (46 + i * 13) + 's;animation-delay:-' + (i * 9) + 's"><path d="' + d +
      '" fill="' + kleur + '" opacity=".94"/></g>';
  }
  function maan(x, y, fase, inkt) {
    // verlicht deel: 0 nieuw, 0,5 vol
    var r = 11, k = Math.cos(fase * 2 * Math.PI), rechts = fase < 0.5;
    var rx = Math.abs(k) * r, sweep = k > 0 ? (rechts ? 0 : 1) : (rechts ? 1 : 0);
    var d = "M" + x + " " + (y - r) + "A" + r + " " + r + " 0 0 " + (rechts ? 1 : 0) + " " + x + " " + (y + r) +
      "A" + rx.toFixed(2) + " " + r + " 0 0 " + sweep + " " + x + " " + (y - r) + "z";
    return '<g><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#ffffff" opacity=".10"/>' +
      (fase > 0.03 && fase < 0.97 ? '<path d="' + d + '" fill="#fff3cf"/>' : "") + "</g>";
  }
  function sterren(n, op) {
    var h = "", x = 17;
    for (var i = 0; i < n; i++) {
      x = (x * 73 + 41) % 997;
      var sx = 12 + (x % 416), sy = 10 + ((x * 7) % 150);
      h += '<circle class="hz-ster" cx="' + sx + '" cy="' + sy + '" r="' + (i % 3 ? .9 : 1.4) + '" fill="#fff" opacity="' + op +
        '" style="animation-delay:-' + (i % 7) + 's"/>';
    }
    return h;
  }
  function regen(n, wind, sneeuw) {
    var h = '<g class="hz-regen' + (sneeuw ? " sneeuw" : "") + '"><g transform="skewX(' + (-clamp((wind || 0) / 2, 0, 24)).toFixed(0) + ')">', x = 5;
    for (var i = 0; i < n; i++) {
      x = (x * 61 + 29) % 991;
      var rx = 10 + (x % 470), ry = -40 + ((x * 3) % 260);
      h += sneeuw ? '<circle cx="' + rx + '" cy="' + ry + '" r="1.6"/>' : '<path d="M' + rx + " " + ry + 'v9"/>';
    }
    return h + "</g></g>";
  }

  // apparaten in de kamers (getekend op 0,0 = midden onder): wit met een zachte schaduwkant
  var RAND = ' stroke="#0f172a" stroke-opacity=".16" stroke-width=".8"';
  function kast(x, y, w, h, r) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="#fbfcfd"' + RAND + '/>' +
      '<path d="M' + (x + w * .66) + ' ' + (y + .4) + 'h' + (w * .34 - r) + 'q' + r + ' 0 ' + r + ' ' + r + 'v' + (h - 2 * r - .8) + 'q0 ' + r + ' ' + -r + ' ' + r + 'h' + -(w * .34 - r) + 'z" fill="#0f172a" opacity=".07"/>';
  }
  function icoon(soort, aan, inkt, extra) {
    var led = '<circle cx="8.5" cy="-24.6" r="1.1" fill="' + (aan ? "#22c55e" : "#aeb7c2") + '"/>';
    switch (soort) {
      case "boiler": {
        var lvl = aan ? 0.6 : 0.85;
        return '<path d="M-5 -3v4M5 -3v4" stroke="#6b7684" stroke-width="2" stroke-linecap="round"/>' + kast(-10.5, -40, 21, 38, 8) +
          '<rect x="-6" y="-34" width="4" height="26" rx="2" fill="#1b2430"/><rect x="-6" y="' + (-34 + 26 * (1 - lvl)) + '" width="4" height="' + (26 * lvl) + '" rx="2" fill="' + (aan ? "#ff9a4d" : "#63b3ee") + '"/>' +
          '<rect x="0" y="-31" width="7.5" height="5" rx="1.6" fill="#222d3a"/>' +
          (aan ? '<path class="hz-damp" d="M-4 -44c-3-3 3-5 0-8M4 -44c-3-3 3-5 0-8" stroke="#94a3b8" stroke-width="1.3" fill="none" stroke-linecap="round"/>' : "");
      }
      case "was": case "droger": case "vaat":
        return kast(-13, -28, 26, 28, 2.6) + '<path d="M-13 -21h26" stroke="#0f172a" stroke-opacity=".12" stroke-width=".8"/><rect x="-5" y="-26.3" width="9" height="3.4" rx="1.2" fill="#222d3a"/>' + led +
          (soort === "vaat" ? '<rect x="-10" y="-18.5" width="20" height="15" rx="1.8" fill="#e9edf2"' + RAND + '/><rect x="-6" y="-16.5" width="12" height="1.8" rx=".9" fill="#9aa6b4"/>' :
            '<circle cx="0" cy="-11" r="7.6" fill="#c3ccd6"/><circle cx="0" cy="-11" r="5.9" fill="#25323f"/>' +
            '<g class="' + (aan ? "hz-trommel" : "") + '"><circle cx="0" cy="-11" r="5.9" fill="none"/><path d="M-4.5 -9.5q4 -4 9 0q-1.5 4 -4.5 4t-4.5 -4z" fill="' + (soort === "droger" ? "#e9a15b" : "#6f8fd8") + '"/></g>' +
            '<path d="M-4 -13.5a5 5 0 0 1 3 -2" stroke="#fff" stroke-opacity=".6" stroke-width="1" fill="none" stroke-linecap="round"/>');
      case "warmtepomp":
        return '<path d="M-11 -1v1.5M11 -1v1.5" stroke="#4b5563" stroke-width="3"/>' + kast(-17, -25, 34, 24, 3) +
          '<circle cx="-4" cy="-13" r="9" fill="#2a333e"/>' +
          '<g class="' + (aan ? "hz-fan" : "") + '" style="transform-origin:-4px -13px"><path d="M-4 -13C-7 -17 -5 -21 -2 -20.5C0 -19 -1 -15 -4 -13ZM-4 -13C1 -13.5 4 -11 2.5 -8.5C0 -7 -3 -9.5 -4 -13ZM-4 -13C-6 -8.5 -10 -7.5 -11 -10C-11 -13 -8 -14 -4 -13Z" fill="#94a1b0"/></g><circle cx="-4" cy="-13" r="1.6" fill="#dfe4ea"/>' +
          '<path d="M8 -20h6M8 -16.5h6M8 -13h6M8 -9.5h6M8 -6h6" stroke="#0f172a" stroke-opacity=".22" stroke-width="1" stroke-linecap="round"/>';
      case "batterij": {
        var soc = clamp(extra == null ? 50 : extra, 0, 100);
        return kast(-9.5, -38, 19, 36, 3.4) + '<rect x="-5" y="-34" width="10" height="28" rx="2.2" fill="#222d3a"/>' +
          '<rect x="-3.6" y="' + (-32.6 + 25 * (1 - soc / 100)) + '" width="7.2" height="' + (25 * soc / 100) + '" rx="1.4" fill="#2cc3a5"/>';
      }
      case "airco":
        return kast(-17, -30, 34, 12, 3.4) + '<rect x="-13" y="-21" width="26" height="1.6" rx=".8" fill="#39434f"/>';
      default:
        return kast(-8.5, -22, 17, 20, 3.4) + '<circle cx="0" cy="-12" r="5.4" fill="#dfe4ea"/><circle cx="-2" cy="-12" r="1" fill="#39424e"/><circle cx="2" cy="-12" r="1" fill="#39424e"/>';
    }
  }
  function auto(x, kleur, inkt) {
    // zijaanzicht, neus naar links; 72 breed, staat op de grond (zelfde auto als op de laadkaart, gespiegeld)
    var w = function (cx) { return '<circle cx="' + cx + '" cy="126" r="21" fill="#12161c"/><circle cx="' + cx + '" cy="126" r="14" fill="#c9d1da"/><circle cx="' + cx + '" cy="126" r="9.5" fill="#39434f"/><circle cx="' + cx + '" cy="126" r="4" fill="#e3e8ed"/>'; };
    return '<g transform="translate(' + (x + 100) + ' ' + (GR + 1 - 147 * .262).toFixed(1) + ') scale(-.262 .262)">' +
      '<ellipse cx="244" cy="147" rx="150" ry="9" fill="#0b1016" opacity=".2"/><path d="M135 134A24 24 0 0 1 183 134ZM302 134A24 24 0 0 1 350 134Z" fill="#0d1116"/>' +
      '<path d="M117 133C110 131 107 124 107 114C107 104 109 97 113 90C119 78 129 66 142 58C154 51 170 48 198 47C232 46 258 52 281 67L305 83C331 86 355 91 368 98C378 104 381 112 381 121C381 129 378 133 370 134L350 134A24 24 0 1 0 302 134L183 134A24 24 0 1 0 135 134Z" fill="' + kleur + '"/>' +
      '<path d="M107.5 112C160 122 330 122 381 116C381 129 378 133 370 134L350 134A24 24 0 0 0 302 134L183 134A24 24 0 0 0 135 134L117 133C110 131 107.5 124 107.5 112Z" fill="#0f172a" opacity=".16"/>' +
      '<path d="M137 82C141 71 149 63 160 58.5C171 54.5 184 53 200 53C230 53 252 58 272 70.5L291 83.5C290 84.5 288 85 285 85H141C138 85 136.5 84 137 82Z" fill="#25313e"/><path d="M213 53h9l1 32h-10z" fill="' + kleur + '"/>' +
      '<path d="M345 94C357 97 368 101 374 109C362 109 352 104 345 94Z" fill="#fff6d8"/><path d="M111 94L128 92C127 98 123 101 108.5 103Z" fill="#d9363e"/>' + w(159) + w(326) + "</g>";
  }
  function chip(x, y, tekst, kleur, anker, id) {
    var w = Math.max(30, tekst.length * 6.3 + 16), x0 = anker === "end" ? x - w : anker === "middle" ? x - w / 2 : x;
    return '<g class="hz-chip"' + (id ? ' data-chip="' + id + '"' : "") + '><rect x="' + x0.toFixed(1) + '" y="' + (y - 13) + '" width="' + w.toFixed(1) +
      '" height="20" rx="10" fill="' + (kleur || "#ffffff") + '" fill-opacity=".94" stroke="#13202b" stroke-opacity=".14"/>' +
      '<text x="' + (x0 + w / 2).toFixed(1) + '" y="' + (y + 1) + '" text-anchor="middle">' + esc(tekst) + "</text></g>";
  }

  // ---------- de tekening ----------
  // Klusje: een poppetje dat iets doet dat bij het weer en het uur past (maaien, panelen poetsen, auto wassen,
  // paraplu, sneeuwpop; 's nachts slaapt hij boven). Elk uur kan hij iets anders kiezen.
  var POP_CSS = ".hz .hz-klus [fill][stroke]:not([fill=none]):not(g):not(text){stroke:none}" +
    "@keyframes hzPopHeen{0%{transform:translateX(0) scaleX(1)}47%{transform:translateX(var(--ver)) scaleX(1)}50%{transform:translateX(var(--ver)) scaleX(-1)}97%{transform:translateX(0) scaleX(-1)}100%{transform:translateX(0) scaleX(1)}}" +
    "@keyframes hzPopStap{from{transform:translateY(0)}to{transform:translateY(-1.2px)}}" +
    "@keyframes hzPopPoets{from{transform:rotate(-28deg)}to{transform:rotate(22deg)}}" +
    "@keyframes hzPopBel{0%{transform:translateY(0) scale(.6);opacity:0}30%{opacity:.9}100%{transform:translateY(-16px) scale(1.1);opacity:0}}" +
    "@keyframes hzPopZ{0%{transform:translate(0,0);opacity:0}30%{opacity:.85}100%{transform:translate(8px,-18px);opacity:0}}" +
    "@keyframes hzPopGras{0%{transform:translate(0,0);opacity:.9}100%{transform:translate(-7px,-5px);opacity:0}}" +
    ".hz .hz-pop-heen{transform-box:fill-box;transform-origin:center;animation:hzPopHeen 16s linear infinite}" +
    ".hz .hz-pop-stap{animation:hzPopStap .35s ease-in-out infinite alternate}" +
    ".hz .hz-pop-arm{transform-box:fill-box;transform-origin:0 0;animation:hzPopPoets .5s ease-in-out infinite alternate}" +
    ".hz .hz-pop-bel{transform-box:fill-box;transform-origin:center;animation:hzPopBel 2.2s ease-out infinite}" +
    ".hz .hz-pop-z{animation:hzPopZ 3s ease-out infinite}.hz .hz-pop-gras{animation:hzPopGras .7s linear infinite}" +
    "@keyframes hzPopDans{0%{transform:translateY(0) rotate(-8deg)}50%{transform:translateY(-3px) rotate(8deg)}100%{transform:translateY(0) rotate(-8deg)}}" +
    "@keyframes hzPopZeg{0%,55%{opacity:0;transform:translateY(3px)}62%,92%{opacity:1;transform:translateY(0)}100%{opacity:0}}" +
    ".hz .hz-pop-dans{transform-box:fill-box;transform-origin:50% 100%;animation:hzPopDans .6s ease-in-out infinite}" +
    ".hz .hz-pop-zeg{animation:hzPopZeg 9s ease-in-out infinite}.hz .pyjama rect{fill:#b18cff}.hz svg.hz,.hz{cursor:pointer}" +
    "@keyframes hzPopZwaai{from{transform:rotate(-10deg)}to{transform:rotate(12deg)}}@keyframes hzPopStuit{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}" +
    "@keyframes hzPopVal{0%{transform:translate(0,0) rotate(0);opacity:0}15%{opacity:1}100%{transform:translate(14px,70px) rotate(220deg);opacity:0}}" +
    "@keyframes hzPopDrup{0%{transform:translate(0,0);opacity:1}100%{transform:translate(3px,10px);opacity:0}}@keyframes hzPopFlits{0%,86%,100%{opacity:0}90%{opacity:1}}" +
    "@keyframes hzPopHup{0%,60%,100%{transform:translateY(0)}70%{transform:translateY(-4px)}80%{transform:translateY(0)}88%{transform:translateY(-3px)}}" +
    "@keyframes hzPopJong{0%{transform:translate(0,0)}25%{transform:translate(4px,-16px)}50%{transform:translate(8px,0)}75%{transform:translate(4px,-6px)}100%{transform:translate(0,0)}}" +
    "@keyframes hzPopFlik{0%{opacity:.9}20%{opacity:.4}40%{opacity:1}60%{opacity:.6}80%{opacity:.95}100%{opacity:.5}}@keyframes hzPopVuur{from{transform:scale(.85,.8)}to{transform:scale(1.08,1.15)}}" +
    "@keyframes hzPopGooi{0%{transform:translate(0,0);opacity:1}100%{transform:translate(60px,-6px);opacity:0}}@keyframes hzPopKnipper{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}" +
    "@keyframes hzPopSpring{0%,100%{transform:translateY(0)}40%{transform:translateY(-9px)}}@keyframes hzPopSpat{0%{transform:translate(0,0);opacity:0}30%{opacity:1}100%{transform:translate(var(--dx),-9px);opacity:0}}" +
    "@keyframes hzPopRij{0%{transform:translateX(0) scaleX(1)}48%{transform:translateX(var(--ver)) scaleX(1)}50%{transform:translateX(var(--ver)) scaleX(-1)}98%{transform:translateX(0) scaleX(-1)}100%{transform:translateX(0) scaleX(1)}}" +
    ".hz .hz-pop-zwaai{transform-box:fill-box;transform-origin:50% 100%;animation:hzPopZwaai 1.6s ease-in-out infinite alternate}.hz .hz-pop-stuit{animation:hzPopStuit .8s cubic-bezier(.3,0,.7,1) infinite}" +
    ".hz .hz-pop-val{animation:hzPopVal 4s linear infinite}.hz .hz-pop-drup{animation:hzPopDrup .6s linear infinite}.hz .hz-pop-flits{animation:hzPopFlits 3s linear infinite}" +
    ".hz .hz-pop-hup{animation:hzPopHup 2s ease-in-out infinite}.hz .hz-pop-jong{animation:hzPopJong 1.2s linear infinite}.hz .hz-pop-flik{animation:hzPopFlik 1.4s steps(5) infinite}" +
    ".hz .hz-pop-vuur{transform-box:fill-box;transform-origin:50% 100%;animation:hzPopVuur .35s ease-in-out infinite alternate}.hz .hz-pop-gooi{animation:hzPopGooi 1.4s ease-out infinite}" +
    ".hz .hz-pop-knip{transform-box:fill-box;transform-origin:center;animation:hzPopKnipper 3s linear infinite}.hz .hz-pop-spring{animation:hzPopSpring .9s ease-in-out infinite}" +
    ".hz .hz-pop-spat{animation:hzPopSpat .9s ease-out infinite}.hz .hz-pop-rij{transform-box:fill-box;transform-origin:center;animation:hzPopRij 14s linear infinite}" +
    "@keyframes hzPopVolg{0%{transform:translateX(0)}47%,50%{transform:translateX(var(--ver))}97%,100%{transform:translateX(0)}}.hz .hz-pop-volg{animation:hzPopVolg 16s linear infinite}" +
    "@media (prefers-reduced-motion: reduce){.hz [class*=hz-pop]{animation:none!important}}";

  var ALLE = ["maaien", "panelen", "auto", "zwaaien", "dansen", "hol", "vlieger", "harken", "gieter", "zonnen", "bbq", "hond", "voetbal", "fiets",
    "vogels", "jongleren", "selfie", "meter", "knuffel", "dak", "handstand", "stekker", "duur", "paraplu", "plassen", "eendje", "sneeuwpop", "sneeuwbal",
    "scheppen", "slapen", "sterren", "slaapwandelen", "tv", "zaklamp", "kampvuur", "uil"];
  var ZEG = {
    maaien: ["Gras kort, stroom goedkoop!", "Nog één baantje…", "Strak hè, die streepjes?"],
    panelen: ["Schone panelen = meer zon", "Niet naar beneden kijken…", "Glimmen moeten ze!"],
    auto: ["Blinkt als nieuw!", "Straks laden als het goedkoop is", "Wie heeft hier in de modder gereden?"],
    zwaaien: ["Hoi!", "Goed bezig met je stroom!", "Zie je mij?"],
    dansen: ["Goedkope stroom, feestje!", "Dit is mijn stroomdansje", "Laat de wasmachine maar draaien!"],
    hol: ["Hé, wacht even!", "Hij heeft te veel zonne-energie!", "Remmen! Waar zit de rem?"],
    vlieger: ["Wind = goedkope stroom!", "Hoger, hoger!", "Die molens draaien ook lekker"],
    harken: ["Herfst, hè", "Nog 3 miljoen blaadjes", "Bladeren op de panelen? Niet bij mij!"],
    gieter: ["Ook planten houden van zon", "Water geven, niet te veel", "Groeien jullie!"],
    zonnen: ["Even opladen…", "De panelen werken, ik niet", "Zon voor mij én het dak"],
    bbq: ["Wie wil er een worstje?", "Op houtskool, dus gratis stroom", "Bijna gaar!"],
    hond: ["Kom, Wattje!", "Hij snuffelt aan de laadpaal", "Even een rondje"],
    voetbal: ["Hoge bal!", "Hij is binnen!", "Niet tegen de panelen…"],
    fiets: ["Mijn eigen dynamo!", "Rondje om het huis", "Kijk, zonder handen! Eh, nee."],
    vogels: ["Piep piep!", "Wat kijk jij nou?", "Voor jullie, vogeltjes"],
    jongleren: ["Drie ballen, nul stroom", "Kijk mij nou!", "Oei, bijna…"],
    selfie: ["#zonnestuur", "Even met het huis op de foto", "Lach eens, huis!"],
    meter: ["Even de meter checken", "Alles klopt, keurig!", "Hmm, wie heeft er zoveel gebruikt?"],
    knuffel: ["Lieve warmtepomp ♥", "Wat ben je weer zuinig!", "Jij houdt ons warm"],
    dak: ["Wat een uitzicht!", "Ik zie je panelen al werken", "Hallo daar beneden!"],
    handstand: ["Alles op z'n kop!", "Kijk, ik sta op mijn handen", "Duizelig…"],
    stekker: ["Stekker erin, het is goedkoop!", "Nu laden!", "Zware stekker, hoor"],
    duur: ["Sst… stroom is nu duur", "Even niks aanzetten", "Daar gaat het geld!"],
    paraplu: ["Lekker weertje…", "Goed voor de planten", "Regen spoelt de panelen schoon"],
    plassen: ["Splash!", "Laarzen aan, dus het mag!", "Nog een plas!"],
    eendje: ["Kwak!", "Die eend heeft het wel naar zijn zin", "Eendjesweer!"],
    sneeuwpop: ["Hij heet Watt", "Een wortel als neus!", "Brrr, koud hè"],
    sneeuwbal: ["Raak!", "Sneeuwballengevecht!", "Pas op!"],
    scheppen: ["Sneeuw ruimen…", "De panelen zijn ook wit", "Pfff, zwaar werk"],
    slapen: ["Zonnestuur let wel op", "zzz… goedkope stroom… zzz", "Morgen weer"],
    sterren: ["Morgen weer zon?", "Kijk, een vallende ster!", "Ik zoek de zonnepanelen-ster"],
    slaapwandelen: ["Was ik de vaatwasser vergeten?", "Waar is de koelkast…", "Is het al goedkoop?"],
    tv: ["Nog één aflevering", "Tv op stroom van vanmiddag", "Spannend!"],
    zaklamp: ["Wie is daar?", "Even rondkijken", "Was dat een kat?"],
    kampvuur: ["Marshmallows!", "Lekker warm zo", "Vuurtje stoken zonder stroom"],
    uil: ["Oehoe!", "Oehoe… alles rustig", "Ik let op, hoor"]
  };
  function hussel(lijst, zaad) {
    var a = lijst.slice(), x = zaad % 2147483647 || 7;
    for (var i = a.length - 1; i > 0; i--) { x = (x * 48271) % 2147483647; var j = x % (i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // poppetje met de voeten op (0,0), ± 26 hoog; arm = de rechterarm (getekend vanaf de schouder)
  function poppetje(inkt, arm, stap) {
    var b = '<g' + (stap ? ' class="hz-pop-stap"' : "") + '>' +
      '<path d="M-2.5 0v-8M2.5 0v-8" stroke="' + inkt + '" stroke-width="2.4" stroke-linecap="round"/>' +
      '<rect x="-5" y="-18" width="10" height="11" rx="3" fill="#2659c4" stroke="' + inkt + '" stroke-width="1.2"/>' +
      '<path d="M-3 -15h6" stroke="#ffb224" stroke-width="1.6"/>' +
      '<path d="M-4.5 -15l-3 6" stroke="' + inkt + '" stroke-width="1.8" stroke-linecap="round"/>' +
      '<circle cx="0" cy="-22.5" r="4.4" fill="#f4c9a4" stroke="' + inkt + '" stroke-width="1.2"/>' +
      '<path d="M-4.6 -23.4a4.6 4.6 0 0 1 9.2 0h2.6" fill="#ffb224" stroke="' + inkt + '" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<circle cx="1.8" cy="-21.8" r=".7" fill="' + inkt + '"/>';
    return b + (arm || '<path d="M4.5 -15l4 5" stroke="' + inkt + '" stroke-width="1.8" stroke-linecap="round"/>') + "</g>";
  }
  function klusje(o) {
    var inkt = o.inkt, GRd = o.gr, nu = new Date(), uur = nu.getHours(), maand = nu.getMonth() + 1, keus = [];
    var warm = o.t == null || o.t >= 6;
    if (o.fase === "nacht") keus = ["slapen", "sterren", "slaapwandelen", "tv", "zaklamp", "kampvuur", "uil"];
    else if (o.sneeuw) keus = ["sneeuwpop", "sneeuwbal", "scheppen"];
    else if (o.nat) keus = ["paraplu", "plassen", "eendje"];
    else {
      keus = ["zwaaien", "hol", "vlieger", "gieter", "hond", "voetbal", "fiets", "vogels", "jongleren", "selfie", "dak", "handstand"];
      if (warm) keus.push("maaien");
      if (o.panelen && !o.links) keus.push("panelen");          // ladder alleen als er geen auto voor staat
      if (o.auto != null) keus.push("auto");
      if (o.goedkoop) keus.push("dansen", "stekker");            // goedkope stroom: feestje
      if (o.duur) keus.push("duur");
      if (maand >= 9 && maand <= 11) keus.push("harken");
      if (o.t != null && o.t >= 18) keus.push("zonnen");
      if (uur >= 16 && uur <= 21 && (o.t == null || o.t >= 10)) keus.push("bbq");
      if (o.wp != null) keus.push("knuffel");
      if (!o.twee) keus.push("meter");
    }
    // elke 3 minuten iets anders; per dag een andere volgorde, en eerst alles één keer voordat iets terugkomt.
    // Tik op het huis = het volgende (om alles te zien).
    var slot = Math.floor(nu.getTime() / 180000), dag = Math.floor(nu.getTime() / 86400000);
    var k = o.forceer != null ? ALLE[o.forceer % ALLE.length] : hussel(keus, dag * 31 + keus.length)[slot % keus.length];
    var zinnen = ZEG[k] || [""], zeg = zinnen[(o.forceer != null ? o.forceer : Math.floor(slot / keus.length)) % zinnen.length];
    var Z = o.schaal || 1.7, h = "", y = GRd + 11, S = " scale(" + Z + ")", M = " scale(-" + Z + " " + Z + ")", bx = null, by = null;
    var L = function (d, w, kl) { return '<path d="' + d + '" stroke="' + (kl || inkt) + '" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'; };
    var arm = function (d) { return L(d); };
    var lx0 = null, ly0 = null;
    var plek = function (x, inhoud, spiegel, yy) { lx0 = x; ly0 = yy == null ? y : yy; return '<g transform="translate(' + x + " " + (yy == null ? y : yy) + ")" + (spiegel ? M : S) + '">' + inhoud + "</g>"; };
    if (k === "slapen") {
      h = '<g transform="translate(214 ' + (o.dakY + 34) + ')" fill="' + inkt + '" font-weight="800">' +
        '<text class="hz-pop-z" x="0" y="0" style="font: 800 11px Inter, system-ui, sans-serif">z</text><text class="hz-pop-z" x="8" y="-6" style="font: 800 14px Inter, system-ui, sans-serif; animation-delay:1s">z</text>' +
        '<text class="hz-pop-z" x="17" y="-12" style="font: 800 17px Inter, system-ui, sans-serif; animation-delay:2s">Z</text></g>';
    } else if (k === "maaien") {
      // heen en weer over het gazon voor het huis, met de grasmaaier voor zich uit
      var maaier = '<path d="M6 -14l9 9" stroke="' + inkt + '" stroke-width="1.6" stroke-linecap="round"/>' +
        '<rect x="12" y="-7" width="13" height="6" rx="2" fill="#2fbf71" stroke="' + inkt + '" stroke-width="1.2"/>' +
        '<circle cx="15" cy="0" r="2.2" fill="' + inkt + '"/><circle cx="23" cy="0" r="2.2" fill="' + inkt + '"/>' +
        '<g fill="#5fae4a"><rect class="hz-pop-gras" x="11" y="-3" width="2" height="2"/><rect class="hz-pop-gras" x="10" y="-5" width="2" height="2" style="animation-delay:.3s"/></g>';
      h = '<g transform="translate(112 ' + y + ')' + S + '"><g class="hz-pop-heen" style="--ver:86px">' +
        poppetje(inkt, '<path d="M4.5 -15l3 3" stroke="' + inkt + '" stroke-width="1.8" stroke-linecap="round"/>', true) + maaier + "</g></g>";
    } else if (k === "panelen") {
      // op een ladder tegen de dakrand, met een wisser over de panelen
      var lx = o.links ? 66 : 300, tx = o.links ? 86 : 282, dir = o.links ? 1 : -1;
      h = '<g stroke="' + inkt + '" stroke-width="1.4" stroke-linecap="round"><path d="M' + lx + " " + GRd + "L" + tx + " " + (o.dakY - 2) + "M" + (lx + 7 * dir) + " " + GRd + "L" + (tx + 7 * dir) + " " + (o.dakY - 2) + '"/>';
      for (var r = 1; r < 6; r++) {
        var f = r / 6, ax = lx + (tx - lx) * f, ay = GRd + (o.dakY - 2 - GRd) * f;
        h += '<path d="M' + ax.toFixed(1) + " " + ay.toFixed(1) + "h" + 7 * dir + '"/>';
      }
      h += "</g>";
      var px = lx + (tx - lx) * 0.72 + 3 * dir, py = GRd + (o.dakY - 2 - GRd) * 0.72;
      var wisser = '<g class="hz-pop-arm" transform="translate(' + (4.5 * dir) + ' -15)"><path d="M0 0l' + 6 * dir + ' -6" stroke="' + inkt + '" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M' + 6 * dir + ' -6l' + 5 * dir + ' -5M' + 8 * dir + ' -13l' + 7 * dir + ' 3" stroke="' + inkt + '" stroke-width="1.6" stroke-linecap="round"/></g>';
      h += '<g transform="translate(' + px.toFixed(1) + " " + py.toFixed(1) + ")" + (o.links ? S : M) + '">' + poppetje(inkt, wisser) + "</g>";
      h += '<g transform="translate(' + (o.links ? 50 : 318) + " " + GRd + ')"><path d="M-5 0l1 -8h8l1 8z" fill="#8ab4e8" stroke="' + inkt + '" stroke-width="1.2"/></g>';
    } else if (k === "auto") {
      // met een spons voor de auto langs, met zeepbellen
      var cx = (o.auto != null ? o.auto : 290) + 30;
      var spons = '<g class="hz-pop-arm" transform="translate(4.5 -15)"><path d="M0 0l6 -4" stroke="' + inkt + '" stroke-width="1.8" stroke-linecap="round"/>' +
        '<rect x="5" y="-8" width="6" height="4" rx="1.4" fill="#ffd34d" stroke="' + inkt + '" stroke-width="1"/></g>';
      h = '<g transform="translate(' + cx + " " + GRd + ')' + M + '">' + poppetje(inkt, spons) +
        '<path d="M-14 0l1 -8h8l1 8z" fill="#8ab4e8" stroke="' + inkt + '" stroke-width="1.2"/>' +
        '<g fill="#fff" stroke="#8ab4e8" stroke-width=".8"><circle class="hz-pop-bel" cx="12" cy="-24" r="2.2"/><circle class="hz-pop-bel" cx="17" cy="-20" r="1.6" style="animation-delay:.7s"/>' +
        '<circle class="hz-pop-bel" cx="9" cy="-30" r="1.4" style="animation-delay:1.4s"/></g></g>';
    } else if (k === "paraplu") {
      var scherm = '<path d="M4.5 -15l3 -2" stroke="' + inkt + '" stroke-width="1.8" stroke-linecap="round"/><path d="M7 -17v-15" stroke="' + inkt + '" stroke-width="1.3"/>' +
        '<path d="M-6 -31a13 9 0 0 1 26 0q-3.3 -2 -6.5 0q-3.2 -2 -6.5 0q-3.3 -2 -6.5 0q-3.2 -2 -6.5 0z" fill="#e8553d" stroke="' + inkt + '" stroke-width="1.2" stroke-linejoin="round"/>';
      h = '<g transform="translate(112 ' + y + ')' + S + '"><g class="hz-pop-heen" style="--ver:86px;animation-duration:24s">' + poppetje(inkt, scherm, true) + "</g></g>";
    } else if (k === "sneeuwpop") {
      h = '<g transform="translate(320 ' + y + ')' + S + '">' + poppetje(inkt, '<path d="M4.5 -15l5 2" stroke="' + inkt + '" stroke-width="1.8" stroke-linecap="round"/>') +
        '<g transform="translate(22 0)" fill="#fff" stroke="' + inkt + '" stroke-width="1.2"><circle cx="0" cy="-7" r="7"/><circle cx="0" cy="-18" r="5"/>' +
        '<path d="M0 -18l4 1-4 1z" fill="#ff9a3d" stroke="none"/><circle cx="-1.5" cy="-19.5" r=".7" fill="' + inkt + '" stroke="none"/></g></g>';
    }
    if (k === "sterren") {
      // met een telescoop naar de sterren
      var kijker = '<path d="M4.5 -15l5 -3" stroke="' + inkt + '" stroke-width="1.8" stroke-linecap="round"/>';
      h = '<g transform="translate(330 ' + y + ')' + S + '">' + poppetje(inkt, kijker) +
        '<g stroke="' + inkt + '" stroke-width="1.2"><path d="M14 0l4 -12l4 12M18 -12v12" fill="none"/>' +
        '<rect x="6" y="-25" width="20" height="5" rx="2" transform="rotate(-30 16 -22)" fill="#8ab4e8"/></g>' +
        '<circle class="hz-pop-bel" cx="30" cy="-40" r="1.6" fill="#fff3cf" stroke="none"/></g>';
    } else if (k === "slaapwandelen") {
      // in pyjama, armen vooruit, met slaapmuts
      var armen = '<path d="M4.5 -15h8M-4.5 -15l-1 0" stroke="' + inkt + '" stroke-width="1.8" stroke-linecap="round"/>';
      h = '<g transform="translate(120 ' + y + ')' + S + '"><g class="hz-pop-heen" style="--ver:80px;animation-duration:30s"><g class="pyjama">' + poppetje(inkt, armen, true) + '</g>' +
        '<path d="M-4.6 -23.4l7 -8l3 6" fill="#e8553d" stroke="' + inkt + '" stroke-width="1"/><circle cx="2.4" cy="-31.4" r="1.6" fill="#fff"/>' +
        '<text class="hz-pop-z" x="6" y="-30" style="font: 800 8px Inter, system-ui, sans-serif" fill="' + inkt + '">z</text></g></g>';
    } else if (k === "dansen") {
      var dans = '<g class="hz-pop-arm"><path d="M4.5 -15l5 -7" stroke="' + inkt + '" stroke-width="1.8" stroke-linecap="round"/></g>';
      h = '<g transform="translate(150 ' + y + ')' + S + '"><g class="hz-pop-dans">' + poppetje(inkt, dans) + '</g>' +
        '<g fill="' + inkt + '"><g class="hz-pop-z"><circle cx="10" cy="-26" r="1.8"/><path d="M11.6 -26v-7l3 1.5" fill="none" stroke="' + inkt + '" stroke-width="1"/></g><g class="hz-pop-z" style="animation-delay:1.5s"><circle cx="-13" cy="-22" r="1.8"/><path d="M-11.4 -22v-7l3 1.5" fill="none" stroke="' + inkt + '" stroke-width="1"/></g></g></g>';
    } else if (k === "zwaaien") {
      var zwaai = '<g class="hz-pop-arm" transform="translate(4.5 -15)"><path d="M0 0l5 -8" stroke="' + inkt + '" stroke-width="1.8" stroke-linecap="round"/>' +
        '<circle cx="5.4" cy="-8.8" r="1.6" fill="#f4c9a4" stroke="' + inkt + '" stroke-width=".8"/></g>';
      h = '<g transform="translate(150 ' + y + ')' + S + '">' + poppetje(inkt, zwaai) + "</g>";
    } else if (k === "hol") {
      // de maaier is op hol geslagen: hij hangt er achteraan
      var mee = '<path d="M4.5 -15l8 2" stroke="' + inkt + '" stroke-width="1.8" stroke-linecap="round"/>';
      var maai = '<g transform="translate(-1 0)"><rect x="12" y="-7" width="13" height="6" rx="2" fill="#2fbf71" stroke="' + inkt + '" stroke-width="1.2"/>' +
        '<path d="M12 -13l2 6" stroke="' + inkt + '" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="15" cy="0" r="2.2" fill="' + inkt + '"/><circle cx="23" cy="0" r="2.2" fill="' + inkt + '"/></g>';
      h = '<g transform="translate(112 ' + y + ')' + S + '"><g class="hz-pop-heen" style="--ver:86px;animation-duration:5s"><g transform="rotate(18)">' +
        poppetje(inkt, mee, true) + '</g>' + maai + '<path d="M-8 -6h-6M-8 -2h-9M-8 2h-5" stroke="' + inkt + '" stroke-width="1" stroke-opacity=".5" stroke-linecap="round"/></g></g>';
    }
    var vx = o.leeg ? 330 : 150;                                 // vrije plek: voor het huis, of op de oprit zonder auto's
    if (k === "vlieger") {
      h = plek(150, poppetje(inkt, arm("M4.5 -15l4 -8")) + '<g class="hz-pop-zwaai">' + L("M9 -24C20 -50 30 -60 38 -78", 0.8) +
        '<path d="M38 -88l7 9l-7 9l-7 -9z" fill="#e8553d" stroke="' + inkt + '" stroke-width="1"/>' + L("M38 -70q-3 6 1 9q-4 4 0 8", 0.8) + "</g>");
      bx = 150;
    } else if (k === "harken") {
      h = plek(150, poppetje(inkt, arm("M4.5 -15l5 4")) + L("M2 -22l14 22", 1.4) + L("M12 0h8M13 0l-1 2M16 0v2M19 0l1 2", 1) +
        '<path d="M20 0q6 -9 12 0z" fill="#d9822b" stroke="' + inkt + '" stroke-width="1"/>');
      h += '<g fill="#d9822b"><path class="hz-pop-val" d="M24 190l4 -2l-1 4z"/><path class="hz-pop-val" style="animation-delay:1.3s" d="M36 196l4 -2l-1 4z" fill="#c8553d"/>' +
        '<path class="hz-pop-val" style="animation-delay:2.6s" d="M18 200l4 -2l-1 4z"/></g>';
      bx = 160;
    } else if (k === "gieter") {
      h = plek(vx, poppetje(inkt, arm("M4.5 -15l5 1")) + '<path d="M8 -16h7v6h-7z" fill="#8ab4e8" stroke="' + inkt + '" stroke-width="1"/>' + L("M15 -15l5 -3", 1.2) +
        '<g fill="#5b9dff"><circle class="hz-pop-drup" cx="20" cy="-16" r=".9"/><circle class="hz-pop-drup" style="animation-delay:.2s" cx="21" cy="-15" r=".9"/><circle class="hz-pop-drup" style="animation-delay:.4s" cx="19.5" cy="-14" r=".9"/></g>' +
        L("M22 0v-7M27 0v-9", 1, "#3f8f3a") + '<circle cx="22" cy="-8" r="2.2" fill="#ff7ab8" stroke="' + inkt + '" stroke-width=".8"/><circle cx="27" cy="-10" r="2.2" fill="#ffd34d" stroke="' + inkt + '" stroke-width=".8"/>');
      bx = vx;
    } else if (k === "zonnen") {
      h = '<g transform="translate(' + vx + " " + y + ')' + S + '"><path d="M-12 0l6 -8h18l3 8" stroke="' + inkt + '" stroke-width="1.2" fill="none"/><path d="M-6 -8l-6 -10" stroke="' + inkt + '" stroke-width="1.2"/>' +
        '<path d="M-10 -9h22v-3h-20z" fill="#ff7ab8" stroke="' + inkt + '" stroke-width="1"/>' +
        '<g transform="translate(2 -11) rotate(-75)">' + poppetje(inkt, arm("M4.5 -15l-2 -6")) + '</g><path d="M-16.5 -12.5h4" stroke="' + inkt + '" stroke-width="2"/></g>';
      bx = vx;
    } else if (k === "bbq") {
      h = plek(vx, poppetje(inkt, '<g class="hz-pop-arm" transform="translate(4.5 -15)">' + L("M0 0l6 2l5 -2") + "</g>") +
        '<path d="M12 -12h14a7 6 0 0 1 -14 0z" fill="' + inkt + '"/>' + L("M15 -7l-3 7M23 -7l3 7", 1.2) + '<path d="M14 -13h3M19 -13h3" stroke="#c8553d" stroke-width="2" stroke-linecap="round"/>' +
        '<g fill="#cfd6df"><circle class="hz-pop-bel" cx="17" cy="-18" r="2"/><circle class="hz-pop-bel" style="animation-delay:.8s" cx="21" cy="-20" r="2.4"/></g>');
      bx = vx;
    } else if (k === "hond") {
      var hond = '<g transform="translate(18 0)"><g class="hz-pop-stap"><ellipse cx="0" cy="-6" rx="6" ry="3.4" fill="#b07a4a" stroke="' + inkt + '" stroke-width="1"/>' +
        '<circle cx="6" cy="-9" r="3" fill="#b07a4a" stroke="' + inkt + '" stroke-width="1"/><path d="M5 -12l1 -3l2 3" fill="#7a4f2a"/>' + L("M-4 -3v3M4 -3v3", 1.2) +
        '<g class="hz-pop-zwaai">' + L("M-6 -7l-4 -4", 1.2) + "</g></g></g>";
      h = '<g transform="translate(112 ' + y + ')' + S + '"><g class="hz-pop-heen" style="--ver:80px;animation-duration:20s">' + poppetje(inkt, arm("M4.5 -15l4 3"), true) + L("M8.5 -12q5 4 13 1", .8) + hond + "</g></g>";
      bx = 160;
    } else if (k === "voetbal") {
      h = plek(150, poppetje(inkt, arm("M4.5 -15l4 5")) + '<g class="hz-pop-stuit"><circle cx="14" cy="-3" r="3" fill="#fff" stroke="' + inkt + '" stroke-width="1"/><path d="M14 -4.5l1.3 1l-.5 1.5h-1.6l-.5 -1.5z" fill="' + inkt + '"/></g>');
      bx = 160;
    } else if (k === "fiets") {
      var fiets = '<circle cx="-8" cy="-5" r="5" fill="none" stroke="' + inkt + '" stroke-width="1.3"/><circle cx="10" cy="-5" r="5" fill="none" stroke="' + inkt + '" stroke-width="1.3"/>' +
        L("M-8 -5l6 -9h10l2 9M-2 -14l4 9h6M-3 -16h3M8 -14l1 -4h3", 1.3, "#e8553d");
      h = '<g transform="translate(110 ' + y + ')' + S + '"><g class="hz-pop-rij" style="--ver:90px">' + fiets + '<g transform="translate(0 -8)">' + poppetje(inkt, arm("M4.5 -15l5 1")) + "</g></g></g>";
      bx = 170;
    } else if (k === "vogels") {
      var vogel = function (x, d) { return '<g class="hz-pop-hup" style="animation-delay:' + d + 's"><path d="M' + x + ' -1a3 2.4 0 1 1 5 0z" fill="#5b7fa8" stroke="' + inkt + '" stroke-width=".8"/><path d="M' + (x + 5) + ' -2.5l2 .6l-2 .6z" fill="#ff9a3d"/></g>'; };
      h = plek(150, poppetje(inkt, arm("M4.5 -15l5 4")) + '<g fill="#d9b26a"><circle cx="11" cy="-.5" r=".7"/><circle cx="14" cy="-.4" r=".7"/><circle cx="17" cy="-.6" r=".7"/></g>' + vogel(12, 0) + vogel(19, .7));
      bx = 160;
    } else if (k === "jongleren") {
      var bal = function (kl, d) { return '<g class="hz-pop-jong" style="animation-delay:' + d + 's"><circle cx="-4" cy="-30" r="2" fill="' + kl + '" stroke="' + inkt + '" stroke-width=".8"/></g>'; };
      h = plek(150, poppetje(inkt, arm("M4.5 -15l4 -4")) + L("M-4.5 -15l-3 -3") + bal("#e8553d", 0) + bal("#ffd34d", .4) + bal("#2fbf71", .8));
      bx = 160;
    } else if (k === "selfie") {
      h = plek(150, poppetje(inkt, arm("M4.5 -15l6 -9")) + '<rect x="9" y="-29" width="4" height="7" rx="1" fill="' + inkt + '"/>' +
        '<circle class="hz-pop-flits" cx="11" cy="-27" r="9" fill="#fff"/>');
      bx = 160;
    } else if (k === "meter") {
      h = plek(400, poppetje(inkt, arm("M4.5 -15l5 2")) + '<rect x="8" y="-19" width="6" height="8" rx="1" fill="#fff" stroke="' + inkt + '" stroke-width="1" transform="rotate(10 11 -15)"/>' +
        L("M9.5 -16h3M9.5 -14h3", .6), false);
      bx = 380;
    } else if (k === "knuffel") {
      var wx = o.wp != null ? o.wp : 76;
      h = plek(wx + 24, poppetje(inkt, arm("M4.5 -15l5 1")) + L("M-4.5 -15l5 1") +
        '<g fill="#ff5d7a"><path class="hz-pop-bel" d="M10 -28c-2 -3 -5 0 0 4c5 -4 2 -7 0 -4z"/><path class="hz-pop-bel" style="animation-delay:1.1s" d="M14 -32c-1.5 -2.4 -4 0 0 3c4 -3 1.5 -5.4 0 -3z"/></g>', true);
      bx = wx + 24;
    } else if (k === "dak") {
      h = plek(196, '<g class="hz-pop-spring">' + poppetje(inkt, arm("M4.5 -15l4 -8")) + L("M-4.5 -15l-4 -8") + "</g>", false, o.nok);
      bx = 196; by = o.nok - 66;
    } else if (k === "handstand") {
      h = '<g transform="translate(150 ' + y + ')' + S + '"><g class="hz-pop-zwaai"><g transform="rotate(180 0 -13.6)">' + poppetje(inkt, arm("M4.5 -15l1 9")) + L("M-4.5 -15l-1 9") + "</g></g></g>";
      bx = 150; by = y - 72;
    } else if (k === "stekker") {
      h = '<g transform="translate(112 ' + y + ')' + S + '"><g class="hz-pop-heen" style="--ver:86px;animation-duration:12s">' + poppetje(inkt, arm("M4.5 -15l6 -2"), true) +
        '<rect x="10" y="-22" width="9" height="11" rx="2.5" fill="#2fbf71" stroke="' + inkt + '" stroke-width="1"/>' + L("M13 -22v-4M16.5 -22v-4", 1.4) + L("M14.5 -11q-4 10 -26 11", 1.2) + "</g></g>";
      bx = 160;
    } else if (k === "duur") {
      h = plek(150, poppetje(inkt, arm("M4.5 -15l-2.5 -6")) +
        '<g class="hz-pop-bel"><text x="10" y="-28" style="font: 800 9px Inter, system-ui, sans-serif; fill: #e8553d">€</text></g>' +
        '<g class="hz-pop-bel" style="animation-delay:1s"><text x="15" y="-22" style="font: 800 7px Inter, system-ui, sans-serif; fill: #e8553d">€</text></g>');
      bx = 160;
    } else if (k === "plassen") {
      var spat = function (dx, d) { return '<circle class="hz-pop-spat" style="--dx:' + dx + 'px;animation-delay:' + d + 's" cx="0" cy="0" r="1" fill="#5b9dff"/>'; };
      h = plek(150, '<ellipse cx="0" cy="1" rx="13" ry="2.4" fill="#5b7fa8" opacity=".6"/><g class="hz-pop-spring">' + poppetje(inkt, arm("M4.5 -15l5 -5")) +
        '<path d="M-4.5 -2h4v2h-4zM.5 -2h4v2h-4z" fill="#ffd34d"/></g>' + spat(-8, 0) + spat(7, .1) + spat(-4, .2) + spat(10, .3));
      bx = 160;
    } else if (k === "eendje") {
      h = plek(150, poppetje(inkt, '<path d="M4.5 -15l3 -2" stroke="' + inkt + '" stroke-width="1.8" stroke-linecap="round"/><path d="M7 -17v-15" stroke="' + inkt + '" stroke-width="1.3"/>' +
        '<path d="M-6 -31a13 9 0 0 1 26 0z" fill="#2659c4" stroke="' + inkt + '" stroke-width="1.2"/>') +
        '<ellipse cx="22" cy="1" rx="11" ry="2.4" fill="#5b7fa8" opacity=".6"/><g class="hz-pop-zwaai"><path d="M18 -1a4 3 0 0 1 8 0z" fill="#ffd34d" stroke="' + inkt + '" stroke-width=".8"/>' +
        '<circle cx="25" cy="-3.5" r="2" fill="#ffd34d" stroke="' + inkt + '" stroke-width=".8"/><path d="M27 -3.6l2 .5l-2 .6z" fill="#ff9a3d"/></g>');
      bx = 170;
    } else if (k === "sneeuwbal") {
      h = plek(150, poppetje(inkt, '<g class="hz-pop-arm" transform="translate(4.5 -15)">' + L("M0 0l5 -6") + "</g>") +
        '<g class="hz-pop-gooi"><circle cx="10" cy="-22" r="2.2" fill="#fff" stroke="' + inkt + '" stroke-width=".8"/></g>');
      bx = 160;
    } else if (k === "scheppen") {
      h = plek(150, poppetje(inkt, arm("M4.5 -15l5 5")) + L("M0 -20l12 18", 1.3) + '<path d="M10 -2l6 -2l1 4h-6z" fill="#8ab4e8" stroke="' + inkt + '" stroke-width=".9"/>' +
        '<path d="M18 0q6 -10 13 0z" fill="#fff" stroke="' + inkt + '" stroke-width=".9"/>');
      bx = 160;
    } else if (k === "tv") {
      // binnen, beneden rechts: op de bank voor de tv
      var bank = '<path d="M-9 -2h18v-6h-18z" fill="#b18cff" stroke="' + inkt + '" stroke-width="1"/>';
      h = '<g transform="translate(206 ' + (GRd - 1) + ')' + S + '">' + bank + '<g transform="translate(0 -4)">' + poppetje(inkt, arm("M4.5 -15l5 3")) + "</g>" + bank.replace("-8h", "-5h") +
        '<rect x="20" y="-22" width="12" height="9" rx="1" fill="' + inkt + '"/><rect class="hz-pop-flik" x="21" y="-21" width="10" height="7" fill="#8fd0ff"/>' + L("M26 -13v4M22 -9h8", 1.2) + "</g>";
      bx = 214; by = o.dakY + 14;
    } else if (k === "zaklamp") {
      h = '<g transform="translate(112 ' + y + ')' + S + '"><g class="hz-pop-heen" style="--ver:86px;animation-duration:22s">' + poppetje(inkt, arm("M4.5 -15l5 1"), true) +
        '<path d="M9 -15l30 -10v20z" fill="#fff3cf" opacity=".45"/><rect x="7" y="-16.5" width="4" height="3" fill="#cfd6df" stroke="' + inkt + '" stroke-width=".6"/></g></g>';
      bx = 160;
    } else if (k === "kampvuur") {
      h = plek(vx, poppetje(inkt, arm("M4.5 -15l12 -3")) + L("M16 -18l3 -1", 1, "#fff") +
        '<path d="M14 0l10 -3M14 -3l10 3" stroke="#7a4f2a" stroke-width="2" stroke-linecap="round"/>' +
        '<g class="hz-pop-vuur"><path d="M19 -2c-5 -4 -2 -9 0 -12c1 4 5 5 3 10q-1 2 -3 2z" fill="#ff9a3d"/><path d="M19 -2c-2 -2 -1 -5 0 -6c1 2 2 4 0 6z" fill="#ffd34d"/></g>' +
        '<circle cx="19" cy="-8" r="12" fill="#ff9a3d" opacity=".12"/>');
      bx = vx;
    } else if (k === "uil") {
      // een uil in de boom; de klusjesman slaapt
      h = '<g transform="translate(30 ' + (GRd - 52) + ')' + S + '"><ellipse cx="0" cy="0" rx="5" ry="6.5" fill="#8a6a4a" stroke="' + inkt + '" stroke-width="1"/>' +
        '<path d="M-4 -5l1 -4l2 3M4 -5l-1 -4l-2 3" fill="#8a6a4a" stroke="' + inkt + '" stroke-width=".8"/><g class="hz-pop-knip"><circle cx="-2" cy="-2" r="1.8" fill="#ffd34d"/><circle cx="2" cy="-2" r="1.8" fill="#ffd34d"/>' +
        '<circle cx="-2" cy="-2" r=".7" fill="' + inkt + '"/><circle cx="2" cy="-2" r=".7" fill="' + inkt + '"/></g><path d="M-1 0l1 2l1 -2z" fill="#ff9a3d"/></g>';
      bx = 60; by = GRd - 100;
    }
    if (h && zeg) {
      // tekstwolkje boven het hoofd: [x, y van de voeten, hoe ver hij loopt, in hoeveel seconden, hoogte boven de voeten]
      var kop = 27 * Z, F;
      var LOOP = { maaien: [112, y, 86, 16], hol: [112, y, 86, 5], paraplu: [112, y, 86, 24], slaapwandelen: [120, y, 80, 30], hond: [112, y, 80, 20],
        fiets: [110, y - 8 * Z, 90, 14], stekker: [112, y, 86, 12], zaklamp: [112, y, 86, 22] };
      var VAST = { panelen: [typeof px === "number" ? px : 250, typeof py === "number" ? py : o.dakY], auto: [typeof cx === "number" ? cx : 320, GRd],
        sneeuwpop: [320, y], sterren: [330, y], dansen: [150, y - 3 * Z], zwaaien: [150, y], zonnen: [vx - 8 * Z, y, 0, 0, 14 * Z],
        tv: [206, GRd - 1 - 4 * Z], handstand: [150, y], uil: [30, GRd - 52, 0, 0, 8 * Z], slapen: [226, o.dakY + 30, 0, 0, 0] };
      F = LOOP[k] || VAST[k] || (lx0 != null ? [lx0, ly0] : [200, y]);
      var ver = (F[2] || 0) * Z, duur = F[3] || 0, boven = F[4] != null ? F[4] : kop;
      var bw = 12 + zeg.length * 6.4;
      var links = clamp(F[0] - bw / 2, 6, W - bw - 6 - ver), staart = clamp(F[0] - links, 12, bw - 12);
      var top = F[1] - boven - 27;
      h += '<g transform="translate(' + links.toFixed(1) + " " + top.toFixed(1) + ')">' + (ver ? '<g class="hz-pop-volg" style="--ver:' + ver.toFixed(1) + 'px;animation-duration:' + duur + 's">' : "<g>") +
        '<g class="hz-pop-zeg"><rect width="' + bw + '" height="20" rx="10" fill="#fff" stroke="' + inkt + '" stroke-width="1.1"/>' +
        '<path d="M' + (staart - 4) + ' 19.4l4 5l3 -5.4" fill="#fff" stroke="' + inkt + '" stroke-width="1.1" stroke-linejoin="round"/>' +
        '<text x="' + bw / 2 + '" y="14" text-anchor="middle" style="font: 700 12px Inter, system-ui, sans-serif; fill: ' + inkt + ' !important">' + esc(zeg) + "</text></g></g></g>";
    }
    return h ? '<style>' + POP_CSS + '</style><g class="hz-pop" aria-hidden="true">' + h + "</g>" : "";
  }


  // ---------------------------------------------------------------------------------------------- het landschap
  // Eén landschap voor alles: het schilderij en de eerste stand op het Google-scherm, Home, de website en het welkom.
  // Tekenvlak 1024 x 600; het gras vooraan begint op y = 516. Zon, maan, wolken, seizoen en weer zijn echt.
  var LUCHT = [[-12, "#070d22", "#121c40", "#22305c"], [-5, "#1c2352", "#5b4a7d", "#d9805f"], [1, "#2f4a86", "#a98aa6", "#ffb46b"], [8, "#3f7fc4", "#a5cdea", "#ffe3b8"], [18, "#4b9be2", "#93caf2", "#dff1fc"]];
  function lucht(h) {
    if (h <= LUCHT[0][0]) return LUCHT[0].slice(1);
    for (var i = 1; i < LUCHT.length; i++) if (h <= LUCHT[i][0]) {
      var a = LUCHT[i - 1], b = LUCHT[i], f = (h - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(function (k) { return mix(a[k], b[k], f); });
    }
    return LUCHT[LUCHT.length - 1].slice(1);
  }
  function lwolk(x, y, s, kleur, o) {
    return '<g transform="translate(' + x + "," + y + ") scale(" + s + ')" fill="' + kleur + '" opacity="' + o + '"><ellipse cx="0" cy="0" rx="86" ry="20"/><circle cx="-34" cy="-12" r="26"/><circle cx="6" cy="-26" r="36"/><circle cx="44" cy="-10" r="24"/></g>';
  }
  function lboom(x, y, s, m, dn, sneeuw) {
    var kaal = m >= 11 || m <= 3, kleur = sneeuw ? "#e8eef4" : m === 10 ? "#c97b35" : m <= 5 ? "#8fc06a" : "#4f8f4c", stam = mix("#6b4a34", "#0c1330", dn);
    var t = '<g transform="translate(' + x + "," + y + ") scale(" + s + ')"><path d="M0,0V-46M0,-22L-15,-44M0,-28L14,-50M0,-40L-8,-62M0,-44L9,-66" stroke="' + stam + '" stroke-width="5" stroke-linecap="round" fill="none"/>';
    if (kaal && !sneeuw) t += '<path d="M-15,-44L-22,-58M-15,-44L-12,-60M14,-50L22,-62M14,-50L12,-66M-8,-62L-12,-74M9,-66L10,-78" stroke="' + stam + '" stroke-width="2.6" stroke-linecap="round" fill="none"/>';
    else { var k = mix(kleur, "#0c1330", dn), k2 = mix(k, "#ffffff", 0.14); t += '<circle cx="0" cy="-66" r="32" fill="' + k + '"/><circle cx="-20" cy="-50" r="22" fill="' + k + '"/><circle cx="21" cy="-52" r="21" fill="' + k + '"/><circle cx="-8" cy="-76" r="17" fill="' + k2 + '"/>'; }
    return t + "</g>";
  }
  function land(z, o) {
    z = z || {}; o = o || {};
    var d = o.datum || new Date(), u = o.id || "dk", zon = z.zon || {}, w = z.weer || {}, uur = o.uur == null ? d.getHours() : o.uur;
    var h = zon.hoogte == null ? (zon.fase ? (zon.fase === "dag" ? 25 : zon.fase === "schemer" ? 1 : -20) : uur > 8 && uur < 18 ? 25 : -20) : zon.hoogte, az = zon.azimut == null ? 180 : zon.azimut;
    var L = lucht(h), wolken = w.wolken == null ? 20 : w.wolken, dn = Math.max(0, Math.min(0.78, (6 - h) / 18)), dicht = Math.max(0, (wolken - 55) / 45), m = d.getMonth() + 1, min = Math.floor(d.getMinutes() / 10) * 10;
    var nat = (w.regen || 0) >= 0.2, sneeuw = nat && w.t != null && w.t <= 1;
    if (dicht > 0) { var g = h > 0 ? ["#7f93a6", "#a9b8c4", "#d5dde3"] : ["#0d1326", "#1b2338", "#2c3550"]; L = L.map(function (x, i) { return mix(x, g[i], dicht * 0.85); }); }
    var s = '<defs><linearGradient id="' + u + 'l" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="600"><stop offset="0" stop-color="' + L[0] + '"/><stop offset=".45" stop-color="' + L[1] + '"/><stop offset=".78" stop-color="' + L[2] + '"/></linearGradient>'
      + '<radialGradient id="' + u + 'z"><stop offset="0" stop-color="#fff1c9"/><stop offset=".2" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></radialGradient>';
    if (o.lamp) s += '<radialGradient id="' + u + 'p"><stop offset="0" stop-color="' + o.lamp + '" stop-opacity=".85"/><stop offset=".3" stop-color="' + o.lamp + '" stop-opacity=".32"/><stop offset="1" stop-color="' + o.lamp + '" stop-opacity="0"/></radialGradient>';
    s += "</defs>";
    if (o.lucht) s += '<rect x="-600" y="-400" width="2224" height="1000" fill="url(#' + u + 'l)"/>';
    var i, tw = o.beweeg ? ' class="hz-ster"' : "";
    if (h < -4 && wolken < 75) for (i = 0; i < 46; i++) { var sx = (i * 197.3) % 1024, sy = (i * 83.7) % 300; s += "<circle" + tw + ' cx="' + f1(sx) + '" cy="' + f1(sy) + '" r="' + (i % 7 ? 1.1 : 2) + '" fill="#fff" opacity="' + ((0.35 + (i % 5) * 0.13) * (1 - dicht)).toFixed(2) + '"/>'; }
    // zon (op zijn echte plek: oost links, west rechts) of maan; met tekst linksboven blijft de zon daar weg
    if (h > -3) {
      var x = Math.max(40, Math.min(984, 60 + (az - 60) / 240 * 904)), y = 400 - Math.max(-3, h) * 5.1; if (o.tekstLinks && x < 580) y = Math.max(y, 285);
      if (o.zon) { x = o.zon[0]; y = o.zon[1]; }
      s += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="150" fill="url(#' + u + 'z)" opacity="' + (1 - dicht * 0.8).toFixed(2) + '"/>' + (dicht < 0.7 ? '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="30" fill="' + (h < 6 ? "#ffd08a" : "#fff4d2") + '"/>' : "");
    } else if (wolken < 90) {
      var f = z.maan != null ? z.maan : 0.5, mx = o.maan ? o.maan[0] : 850, my = o.maan ? o.maan[1] : 120, R = 32, k = Math.cos(2 * Math.PI * f), wax = f < 0.5;      // verlicht deel als sikkel
      s += '<circle cx="' + mx + '" cy="' + my + '" r="' + R + '" fill="#fff" opacity=".09"/><path d="M' + mx + "," + (my - R) + "A" + R + "," + R + " 0 0 " + (wax ? 1 : 0) + " " + mx + "," + (my + R)
        + "A" + f1(Math.abs(k) * R + 0.01) + "," + R + " 0 0 " + ((k > 0) === wax ? 0 : 1) + " " + mx + "," + (my - R) + 'Z" fill="#f3efdc"/>';
    }
    // wolken: meer en donkerder naarmate het bewolkter is
    var wk = mix(h > 0 ? "#ffffff" : "#33406b", "#8a97a5", h > 0 ? dicht * 0.55 : 0), n = Math.round(wolken / 16), WP = [[30, 118, 1.1], [270, 168, .85], [150, 232, .7], [390, 250, .8], [90, 300, .6], [230, 100, .75]];
    for (i = 0; i < Math.min(6, n); i++) {
      var wx = (WP[i][0] + min * 1.6 + uur * 9) % (o.breedLucht ? 960 : 440) + (o.breedLucht ? 30 : 570), W1 = lwolk(wx, WP[i][1], WP[i][2], wk, (0.62 + dicht * 0.3).toFixed(2));
      s += o.beweeg ? '<g class="hz-wolk" style="animation-duration:' + (46 + i * 13) + 's">' + W1 + "</g>" : W1;
    }
    // land
    var gr = sneeuw ? ["#dfe8f0", "#eef3f7", "#f8fafc", "#e4ebf1"] : m >= 12 || m <= 2 ? ["#8ea58d", "#7f9e6d", "#6f9159", "#5b7d4b"] : m >= 10 ? ["#9aa583", "#94a062", "#7f9450", "#667f43"] : ["#93b69a", "#86b46a", "#6ea556", "#558f49"];
    gr = gr.map(function (v) { return mix(v, "#0b1230", dn); });
    s += '<path d="M-600,392H0C150,352 300,372 460,384S780,346 1024,378H1624V600H-600Z" fill="' + mix(gr[0], L[2], 0.45) + '"/>';
    // windmolens aan de horizon; ze staan zo gedraaid als het nu waait
    [[150, 384, .8], [214, 380, .62], [956, 372, .7]].forEach(function (t, j) {
      if (o.molens === "geen" || (o.molens === "rechts" && t[0] < 500)) return;      // half achter een kaart is rommelig
      var wit = mix("#ffffff", "#2a3560", dn * 0.9), hk = (min * 37 + j * 40 + Math.round(w.wind || 0) * 3) % 120;
      s += '<g transform="translate(' + t[0] + "," + t[1] + ") scale(" + t[2] + ')" stroke="' + wit + '" stroke-linecap="round"><path d="M0,0V-96" stroke-width="4"/><g transform="translate(0,-96) rotate(' + hk + ')" stroke-width="5"><path d="M0,0V-46M0,0L40,23M0,0L-40,23"/></g></g>';
    });
    s += '<path d="M-600,428H0C180,392 330,424 520,414S860,396 1024,424H1624V600H-600Z" fill="' + gr[1] + '"/>';
    s += lboom(96, 436, .9, m, dn, sneeuw) + lboom(300, 424, .62, m, dn, sneeuw) + lboom(988, 440, 1.05, m, dn, sneeuw);
    s += '<path d="M-600,474H0C220,436 420,470 640,462S900,452 1024,470H1624V600H-600Z" fill="' + gr[2] + '"/>';
    s += '<path d="M-600,548H0C140,520 300,515 470,516H1624V1200H-600Z" fill="' + gr[3] + '"/>';
    // de lantaarn: groen = goedkope stroom, rood = duur
    if (o.lamp) {
      var paal = mix("#2b2f38", "#0a0e1c", dn * 0.6);
      s += '<circle cx="392" cy="360" r="' + (h < 4 ? 120 : 70) + '" fill="url(#' + u + 'p)"/><path d="M392,520V376" stroke="' + paal + '" stroke-width="7" stroke-linecap="round"/><path d="M376,520h32" stroke="' + paal + '" stroke-width="9" stroke-linecap="round"/>'
        + '<path d="M378,376h28l-5,-32h-18z" fill="' + o.lamp + '" stroke="' + paal + '" stroke-width="4" stroke-linejoin="round"/><path d="M376,344h32l-16,-13z" fill="' + paal + '" stroke="' + paal + '" stroke-width="4" stroke-linejoin="round"/>';
    }
    // regen of sneeuw
    var N = "";
    if (nat) for (i = 0; i < (sneeuw ? 70 : 60 + Math.min(50, w.regen * 20)); i++) { var rx = (i * 151.7 + min * 31) % 1060 - 10, ry = (i * 97.3) % 600; N += sneeuw ? '<circle cx="' + f1(rx) + '" cy="' + f1(ry) + '" r="' + (2 + i % 3) + '"/>' : "M" + f1(rx) + "," + f1(ry) + "l-7,24"; }
    if (nat) N = sneeuw ? '<g fill="#fff" opacity=".9">' + N + "</g>" : '<path d="' + N + '" stroke="#dcebf8" stroke-width="2" stroke-linecap="round" opacity=".5"/>';
    return { achter: s, voor: N, lucht: L, donker: dn, maand: m, sneeuw: sneeuw, licht: h > 6 && !(dicht > 0.6 && h < 12) };
  }

  function teken(svg, s, onder) {
    if (!svg || !s) return;
    var hz = s.huis || {}, zon = hz.zon || {}, wr = hz.weer || {}, pr = hz.prijs || {};
    var fase = zon.fase || "dag";
    var wolken = wr.wolken == null ? 30 : wr.wolken, nat = (wr.regen || 0) >= 0.1;
    var thema = fase === "dag" && (wolken >= 75 || nat) ? "grijs" : fase;
    var K = KLEUR[thema], inkt = K.inkt;
    var bat = (s.batteries || [])[0];
    var pv = s.inverter && s.inverter.pv_w != null ? s.inverter.pv_w : s.forecast_now_w;
    var g = s.grid_w;
    var devs = (s.devices || []).filter(function (d) { return d.kind !== "ev"; });
    var autos = [];
    (s.devices || []).forEach(function (d) {
      if (d.kind !== "ev") return;
      var ev = d.ev || {};
      autos.push({ naam: d.name, laadt: (d.power_w || 0) > 300, w: d.power_w, soc: ev.soc != null ? ev.soc : (ev.car && ev.car.soc), wie: "Zonnestuur", plug: ev.plug });
    });
    (s.waarnemen || []).forEach(function (w) {
      autos.push({ naam: w.naam, laadt: (w.power_w || 0) > 300, w: w.power_w, soc: w.soc, wie: w.wie, plug: w.plug });
    });
    // een auto staat er als hij laadt of aan de laadpaal hangt; is de stekker eruit, dan laten we hem weg
    autos = autos.filter(function (a) { return a.laadt || a.plug !== false; }).slice(0, 2);

    // plekken in het huis: boven links/rechts, beneden links/rechts
    var binnen = [], buiten = null;
    devs.forEach(function (d) {
      var so = soortVan(d);
      var item = { naam: d.name, soort: so, aan: (d.power_w || 0) > 40 || !!d.on, w: d.power_w };
      if (so === "warmtepomp" && !buiten) buiten = item; else binnen.push(item);
    });
    binnen.sort(function (a, b) { return (a.soort === "boiler" ? 0 : 1) - (b.soort === "boiler" ? 0 : 1); });
    var PLEK = [[157, 189], [212, 189], [160, 230], [209, 230], [126, 230]];
    binnen = binnen.slice(0, PLEK.length);

    var u = svg.id || "hz", h = "";
    h += '<defs><linearGradient id="' + u + 'L" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + K.lucht[0] + '"/><stop offset="1" stop-color="' + K.lucht[1] + '"/></linearGradient>' +
      '<radialGradient id="' + u + 'Z"><stop offset="0" stop-color="#ffe39a" stop-opacity=".95"/><stop offset=".45" stop-color="#ffd05c" stop-opacity=".5"/><stop offset="1" stop-color="#ffb224" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + u + 'G" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + K.grond + '" stop-opacity="0"/><stop offset=".18" stop-color="' + K.grond + '"/>' +
      '<stop offset=".82" stop-color="' + K.grond + '"/><stop offset="1" stop-color="' + K.grond + '" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="' + u + 'D" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (fase === "nacht" ? "#7c4038" : "#cf6a4c") + '"/><stop offset="1" stop-color="' + (fase === "nacht" ? "#5c2f2b" : "#a94c35") + '"/></linearGradient>' +
      '<pattern id="' + u + 'B" width="10" height="6" patternUnits="userSpaceOnUse"><rect width="10" height="6" fill="' + K.steen + '"/><path d="M5 0h5v3h-5z" fill="#fff" opacity=".07"/><path d="M0 3h4v3h-4z" fill="#0b1016" opacity=".07"/><path d="M0 3h10M0 6h10M5 0v3M0 3v3M10 3v3" stroke="' + K.voeg + '" stroke-width=".7" opacity=".75"/></pattern>' +
      '<pattern id="' + u + 'P" width="7" height="7.25" patternUnits="userSpaceOnUse" x="' + 122 + '" y="' + 90 + '"><path d="M0 5.4Q3.5 8.6 7 5.4" stroke="#0b1016" stroke-opacity=".22" stroke-width=".9" fill="none"/><path d="M7 0V5.4" stroke="#0b1016" stroke-opacity=".10" stroke-width=".7"/><path d="M1.6 1v4" stroke="#fff" stroke-opacity=".12" stroke-width="1"/></pattern>' +
      '<clipPath id="' + u + 'R"><rect width="' + W + '" height="' + H + '" rx="' + (svg.getAttribute && svg.getAttribute("data-los") === "1" ? 0 : 22) + '"/></clipPath></defs>';
    // vrijstaand (bijv. op de Nest Hub): geen eigen lucht en rand, de achtergrond van het scherm is de lucht
    var los = svg.getAttribute && svg.getAttribute("data-los") === "1";
    // data-lucht="0": alleen het huis zelf; de tekening eromheen heeft al zon, wolken, regen en gras (het schilderij op de Hub)
    var kaal = svg.getAttribute && svg.getAttribute("data-lucht") === "0";
    // data-land="x,schaal": het landschap hoort bij deze tekening (Home, Google-scherm, website); data-hemel="1" = met lucht erachter
    var lp = svg.getAttribute && svg.getAttribute("data-land"), LD = null, optie = function (n) { return svg.getAttribute("data-" + n); };
    if (lp) {
      var lx0 = parseFloat(lp), ls = parseFloat(lp.split(",")[1]) || .5, naarLand = function (v) { var q = v.split(",").map(Number); return [(q[0] - lx0) / ls, (q[1] - GR) / ls + 516]; };
      LD = land(hz, { id: u, lucht: optie("hemel") === "1", beweeg: optie("stil") !== "1", breedLucht: optie("breed") === "1", molens: optie("molens"), maan: optie("maan") ? naarLand(optie("maan")) : null, zon: optie("zon") ? naarLand(optie("zon")) : null, datum: svg._datum });
      los = true; kaal = true;
    }
    var M = LD || { donker: fase === "nacht" ? .78 : fase === "schemer" ? .4 : 0, maand: (svg._datum || new Date()).getMonth() + 1, sneeuw: nat && wr.t != null && wr.t <= 1 };
    h += LD ? '<g transform="translate(' + lx0 + " " + (GR - 516 * ls) + ") scale(" + ls + ')">' + LD.achter + "</g>" : "";
    h += LD ? "<g>" : '<g clip-path="url(#' + u + 'R)">';
    if (!los) h += '<rect width="' + W + '" height="' + GR + '" fill="url(#' + u + 'L)"/>';
    if (K.ster && !kaal) h += sterren(28, K.ster * (wolken > 80 ? .25 : 1));

    // zon of maan
    var zx = null, zy = null;
    if (kaal) { /* lucht staat al in de tekening */ }
    else if (zon.hoogte != null && zon.hoogte > -3) {
      zx = clamp(20 + ((zon.azimut || 180) - 90) / 180 * 400, 18, W - 18);
      zy = clamp(GR - 10 - zon.hoogte * 5.6, 36, GR - 4);
      var dek = wolken >= 85 || nat ? .35 : wolken >= 50 ? .7 : 1;
      h += '<g opacity="' + dek + '"><circle cx="' + zx.toFixed(0) + '" cy="' + zy.toFixed(0) + '" r="34" fill="url(#' + u + 'Z)" class="hz-gloed"/>' +
        '<circle cx="' + zx.toFixed(0) + '" cy="' + zy.toFixed(0) + '" r="13" fill="' + (zon.hoogte < 8 ? "#ff9a3d" : "#ffc53d") + '"/></g>';
    } else if (hz.maan != null) {
      h += maan(372, 48, hz.maan, inkt);
    }
    // wolken (na de zon: ze schuiven ervoor langs)
    var nW = wolken < 12 ? 0 : wolken < 40 ? 1 : wolken < 70 ? 2 : wolken < 90 ? 3 : 4;
    if (nat) nW = Math.max(nW, 3);
    if (kaal) nW = 0;
    var WP = [[300, 58, 1], [92, 40, .8], [205, 30, .9], [380, 92, .7], [40, 96, .75]];
    for (var i = 0; i < nW; i++) h += wolk(WP[i][0], WP[i][1], WP[i][2], nat ? (fase === "nacht" ? "#48546b" : "#d3dae0") : K.wolk, inkt, i);

    if (nat && !kaal) h += regen(Math.round(clamp(18 + (wr.regen || 0) * 14, 18, 70)), wr.wind, wr.t != null && wr.t <= 1);
    // grond, straat en bomen
    if (kaal) { /* geen eigen grond */ }
    else if (los) {                              // een zacht eilandje grond, zonder rechte randen
      var eil = "M2 " + GR + "H" + (W - 1) + "C" + (W - 2) + " " + (GR + 30) + " 360 " + (GR + 42) + " 220 " + (GR + 42) + "S4 " + (GR + 30) + " 2 " + GR + "z";
      h += '<path d="' + eil + '" fill="' + K.grond2 + '"/><path d="M2 ' + GR + 'H' + (W - 1) + 'C' + (W - 2) + ' ' + (GR + 18) + ' 360 ' + (GR + 26) + ' 220 ' + (GR + 26) + 'S4 ' + (GR + 18) + ' 2 ' + GR + 'z" fill="' + K.grond + '"/>';
    } else {
      h += '<path d="M0 ' + GR + 'H' + W + 'V' + H + 'H0z" fill="' + K.grond + '"/>';
      h += '<path d="M0 ' + (GR + 30) + 'H' + W + 'V' + H + 'H0z" fill="' + K.grond2 + '"/>';

    }
    // oprit
    h += '<path d="M262 ' + GR + 'H' + (autos.length > 1 ? 440 : 372) + 'l6 9H256z" fill="' + (fase === "nacht" ? "#3b4552" : fase === "schemer" ? "#8d8a8c" : "#c9ccd0") + '"/>';
    h += lboom(28, GR, .62, M.maand, M.donker, M.sneeuw);
    if (!buiten && !bat) h += lboom(70, GR, .45, M.maand, M.donker, M.sneeuw);

    // netkastje (groen, in de straat) en de kabel onder de grond
    var kx = 428;
    h += '<g><rect x="' + (kx - 8) + '" y="' + (GR - 30) + '" width="16" height="30" rx="2.5" fill="#4b8060"/><path d="M' + (kx + 2) + " " + (GR - 30) + 'h3.5q2.5 0 2.5 2.5v25q0 2.5 -2.5 2.5h-3.5z" fill="#0b1016" opacity=".14"/>' +
      '<path d="M' + (kx + 1) + " " + (GR - 24) + "l-3 7h5l-4 8" + '" stroke="#ffd34d" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>';
    var kabel = "M268 " + (GR + 1) + "V" + (GR + 16) + "H" + kx + "V" + GR;
    h += '<path d="' + kabel + '" stroke="' + inkt + '" stroke-opacity=".35" stroke-width="2" fill="none" stroke-dasharray="1 4" stroke-linecap="round"/>';
    if (g != null && Math.abs(g) > 30)
      h += '<path class="hz-stroom ' + (g < 0 ? "uit" : "in") + '" d="' + (g < 0 ? kabel : "M" + kx + " " + GR + "V" + (GR + 16) + "H268V" + (GR + 1)) +
        '" style="animation-duration:' + (Math.abs(g) > 2500 ? .5 : Math.abs(g) > 1000 ? .8 : 1.2) + 's"/>';

    // het huis: doorsnede met twee verdiepingen onder een zadeldak
    var dakL = 84, dakR = 284, dakY = 148, nokL = 122, nokR = 246, nokY = 90;
    var lamp = fase !== "dag", ruimte = lamp ? K.licht : K.kamer;
    h += '<path d="M227 ' + (nokY + 6) + 'v-24h16v40" fill="url(#' + u + 'B)"/><path d="M237 ' + (nokY - 18) + 'h6v30h-6z" fill="#0b1016" opacity=".16"/><rect x="225" y="' + (nokY - 21) + '" width="20" height="4" rx="1" fill="#59636f"/>';
    h += '<ellipse cx="184" cy="' + (GR + 1) + '" rx="114" ry="5" fill="#0b1016" opacity=".18"/>';
    // muren van rode baksteen, met een donkere plint; je kijkt in de kamers
    h += '<rect x="96" y="' + (dakY - 4) + '" width="176" height="' + (GR - dakY + 4) + '" fill="url(#' + u + 'B)"/>';
    h += '<path d="M96 ' + dakY + 'h176v7h-176z" fill="#0b1016" opacity=".22"/><path d="M266 ' + dakY + 'h6v' + (GR - dakY) + 'h-6z" fill="#0b1016" opacity=".12"/><path d="M96 ' + (GR - 4) + 'h176v4h-176z" fill="#4a4f58"/>';
    // twee verdiepingen: achterwand met een raam, vloer, plafondlamp met lichtkegel
    var ruit = fase === "nacht" ? "#1a2a52" : fase === "schemer" ? "#d98f6f" : thema === "grijs" ? "#c3d0da" : "#a9d5f3", bezet = binnen.length;
    var raam = function (x, y, w, hh) {
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" rx="1" fill="' + ruit + '" stroke="#fff" stroke-width="1.8"/><path d="M' + (x + w / 2) + " " + y + "v" + hh + '" stroke="#fff" stroke-width="1.2"/><rect x="' + (x - 2) + '" y="' + (y + hh + .6) + '" width="' + (w + 4) + '" height="1.8" rx=".9" fill="#fff"/>';
    };
    [[dakY + 7, 36], [dakY + 50, GR - dakY - 55]].forEach(function (v, vi) {
      [[107, 74], [187, 74]].forEach(function (k, ki) {
        h += '<rect x="' + (k[0] - 1.6) + '" y="' + (v[0] - 1.6) + '" width="' + (k[1] + 3.2) + '" height="' + (v[1] + 3.2) + '" rx="1.6" fill="' + K.muur + '"/><rect x="' + k[0] + '" y="' + v[0] + '" width="' + k[1] + '" height="' + v[1] + '" fill="' + ruimte + '"/>';
        if (!vi) h += ki ? raam(232, v[0] + 9, 17, 14) : raam(114, v[0] + 9, 17, 14);
        h += '<path d="M' + k[0] + " " + v[0] + "h" + k[1] + 'v3h' + -k[1] + 'z" fill="#0b1016" opacity=".09"/><rect x="' + k[0] + '" y="' + (v[0] + v[1] - 2.6) + '" width="' + k[1] + '" height="2.6" fill="#b48a5e" opacity="' + (fase === "nacht" ? .75 : .6) + '"/>';
        var lx = k[0] + k[1] - (vi ? 13 : ki ? 45 : 13), vl = v[0] + v[1] - 2.6;
        if (lamp) h += '<path d="M' + (lx - 3) + " " + (v[0] + 7) + "h6l9 " + (v[1] - 9.6) + 'h-24z" fill="#fff" opacity=".22"/>';
        h += '<path d="M' + lx + " " + v[0] + 'v4" stroke="#59636f" stroke-width=".9"/><path d="M' + (lx - 3.6) + " " + (v[0] + 7) + 'a3.6 3.6 0 0 1 7.2 0z" fill="' + (lamp ? "#fff7dc" : "#8c97a4") + '"/>';
        // meubels waar geen apparaat staat: bank rechtsonder, kast met planken linksonder
        if (vi && ki && bezet < 5) h += '<g transform="translate(241 ' + vl + ')"><path d="M-17 -11q0 -3 3 -3h28q3 0 3 3v8h-34z" fill="#5f86a8"/><path d="M-19 -8q0 -2 2 -2t2 2v4h30v-4q0 -2 2 -2t2 2v6h-38z" fill="#4c6f8f"/><path d="M-15 -1v1.4M15 -1v1.4" stroke="#3a4654" stroke-width="2"/><rect x="-10" y="-11.5" width="8" height="7" rx="1.6" fill="#ffc53d" transform="rotate(-8 -6 -8)"/></g>';
        if (vi && !ki && bezet < 3) h += '<g transform="translate(124 ' + vl + ')"><rect x="-11" y="-26" width="22" height="26" rx="1.2" fill="#b98a5e"/><path d="M-9 -24h18v6.5h-18zM-9 -15.500h18v6.500h-18zM-9 -7h18v5.500h-18z" fill="#8d6541"/><path d="M-8 -17.500v-5h2v5zM-5.500 -17.500v-4h2v4zM2 -17.500v-5.500h2v5.500zM-7 -9v-5h2v5zM3 -9v-4.500h2.500v4.500z" fill="#e6c36a"/><path d="M-3 -17.500v-5h1.800v5zM5 -17.500v-4h1.800v4zM-4 -9v-4h1.800v4z" fill="#6ea2c9"/></g>';
      });
    });
    // dak: verloop, pannenlijnen, goot
    h += '<path d="M' + dakL + " " + dakY + "L" + nokL + " " + nokY + "H" + nokR + "L" + dakR + " " + dakY + 'z" fill="url(#' + u + 'D)" stroke="url(#' + u + 'D)" stroke-width="3" stroke-linejoin="round"/>';
    h += '<path d="M' + dakL + " " + dakY + "L" + nokL + " " + nokY + "H" + nokR + "L" + dakR + " " + dakY + 'z" fill="url(#' + u + 'P)"/>';
    h += '<rect x="' + (nokL - 1) + '" y="' + (nokY - 2) + '" width="' + (nokR - nokL + 2) + '" height="3" rx="1.5" fill="#fff" opacity=".18"/><rect x="' + (dakL - 3) + '" y="' + (dakY - 1) + '" width="' + (dakR - dakL + 6) + '" height="4.4" rx="2.2" fill="' + (fase === "nacht" ? "#8791a0" : "#eef0f2") + '"/>';
    // zonnepanelen op het dak
    if (s.has_panels) {
      var zonAan = pv != null && pv > 50;
      var pp = "", glans = "", naad = "";
      for (var r = 0; r < 2; r++) for (var c = 0; c < 5; c++) {
        var y0 = nokY + 7 + r * 23, x0 = 128 + c * 23 - r * 2;
        pp += '<path d="M' + x0 + " " + y0 + "h20l1.5 20h-23z" + '" />';
        glans += "M" + (x0 + 1) + " " + (y0 + 1) + "h9l-6 18h-4.4z"; naad += "M" + (x0 + 10) + " " + y0 + "v20M" + (x0 - .8) + " " + (y0 + 10) + "h21.6";
      }
      h += '<g class="hz-paneel' + (zonAan ? " aan" : "") + '" fill="#1d3257" stroke="#c3cedb" stroke-opacity=".75" stroke-width=".7" stroke-linejoin="round">' + pp + '</g><path d="' + naad + '" stroke="#fff" stroke-opacity=".16" stroke-width=".6"/><path d="' + glans + '" fill="#fff" opacity=".10"/>';
      if (zonAan) h += '<path class="hz-stroom zon" d="M190 ' + (nokY + 48) + "V" + (dakY + 2) + '" style="animation-duration:' + (pv > 2500 ? .5 : pv > 1000 ? .8 : 1.2) + 's"/>';
    }
    // apparaten binnen
    binnen.forEach(function (d, i) {
      var p = PLEK[i];
      h += '<g transform="translate(' + p[0] + " " + (p[1] - 1) + ')">' + (d.aan ? '<circle class="hz-aan" cx="0" cy="-16" r="21"/>' : "") + (d.soort === "boiler" ? '<g transform="scale(.84)">' + icoon(d.soort, d.aan, inkt) + "</g>" : icoon(d.soort, d.aan, inkt)) + "</g>";
    });
    if (bat) {
      var bA = Math.abs(bat.power_w || 0) > 30;
      // aan de buitenmuur, links naast het huis
      h += '<g transform="translate(' + (buiten ? 88 : 90) + ' ' + (GR - 8) + ')">' + (bA ? '<circle class="hz-aan bat" cx="0" cy="-18" r="20"/>' : "") +
        icoon("batterij", bA, inkt, bat.soc) + '<path d="M9 -20h3" stroke="#59636f" stroke-width="2"/></g>';
    }
    if (buiten) h += '<g transform="translate(' + (bat ? 58 : 76) + ' ' + GR + ')">' + icoon("warmtepomp", buiten.aan, inkt) + "</g>";

    // oprit met auto's en laadpaal tegen de gevel
    var AX = [280, 350];
    autos.forEach(function (a, i) {
      var ax = AX[i];
      h += auto(ax, i === 0 ? "#f4f6f8" : "#ffcf57", inkt);
      var px = 268, py = GR - 30;
      if (i === 0) h += '<rect x="' + (px - 1) + '" y="' + (py - 8) + '" width="7" height="16" rx="2.4" fill="#fbfcfd"' + RAND + '/><rect x="' + (px + .8) + '" y="' + (py - 5) + '" width="3.4" height="2" rx="1" fill="' + (a.laadt ? "#34d17a" : "#4db8f5") + '"/>';
      if (a.laadt || a.plug) {
        var kab = i === 0 ? "M273 " + (py + 6) + "C274 " + (GR + 8) + " " + (ax + 52) + " " + (GR + 8) + " " + (ax + 63) + " " + (GR - 11)
          : "M274 " + (py + 4) + "C300 " + (GR + 2) + " " + (ax + 54) + " " + (GR + 9) + " " + (ax + 63) + " " + (GR - 11);
        h += '<path d="' + kab + '" stroke="#1b222b" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
        if (a.laadt) h += '<path class="hz-stroom laad" d="' + kab + '" style="animation-duration:' + ((a.w || 0) > 7000 ? .5 : .8) + 's"/>';
      }
    });

    if (s.poppetje !== false)
      h += '<g class="hz-klus">' + klusje({ inkt: inkt, gr: GR, dakY: dakY, fase: fase, nat: nat, sneeuw: nat && wr.t != null && wr.t <= 1, t: wr.t,
        panelen: !!s.has_panels, auto: autos.length === 1 ? AX[0] + 44 : null, links: autos.length > 0,
        goedkoop: pr.niveau === "goedkoop", duur: pr.niveau === "duur", forceer: svg._klus, schaal: parseFloat(svg.getAttribute && svg.getAttribute("data-pop")) || 1.7, twee: autos.length > 1, leeg: autos.length === 0,
        wp: buiten ? (bat ? 58 : 76) : null, nok: nokY }) + "</g>";
    // tik op het huis: de klusjesman doet iets anders (en na een minuut weer wat bij het moment past)
    if (!svg._klik && svg.addEventListener) {
      svg._klik = true;
      svg.addEventListener("click", function (ev) {
        ev.stopPropagation();
        svg._klus = svg._klus == null ? 0 : svg._klus + 1;
        clearTimeout(svg._klusT); svg._klusT = setTimeout(function () { svg._klus = null; if (svg._s) teken(svg, svg._s[0], svg._s[1]); }, 60000);
        if (svg._s) teken(svg, svg._s[0], svg._s[1]);
      });
    }
    if (LD && LD.voor) h += optie("stil") === "1" ? '<g transform="translate(' + lx0 + " " + (GR - 516 * ls) + ") scale(" + ls + ')">' + LD.voor + "</g>" : regen(Math.round(clamp(18 + (wr.regen || 0) * 14, 18, 70)), wr.wind, M.sneeuw);
    svg._lucht = LD ? LD.lucht : null;
    svg._s = [s, onder];
    // elke 3 minuten iets anders, ook als er niets aan de status verandert
    if (!svg._klusI && window.setInterval) svg._klusI = setInterval(function () { if (svg.isConnected && svg._s) teken(svg, svg._s[0], svg._s[1]); }, 30000);
    h += "</g>";
    if (!los) h += '<rect x=".5" y=".5" width="' + (W - 1) + '" height="' + (H - 1) + '" rx="22" fill="none" stroke="#13202b" stroke-opacity=".12"/>';
    var basis = h;
    // labels (los van de tekening, zodat bewegende wolken niet opnieuw beginnen als een getal verandert)
    h = "";
    var weer = [];
    if (wr.t != null) weer.push(nl(wr.t, Math.abs(wr.t) < 10 ? 1 : 0) + " °C");
    if (wr.woord) weer.push(wr.woord);
    if (weer.length) h += chip(14, 24, weer.join(" · "), "#ffffff", "start", "weer");
    if (pr.niveau && s.contract === "dynamic" && !los)
      h += chip(W - 14, 24, "Stroom " + pr.niveau + (pr.nu != null ? " · " + nl(pr.nu * 100) + " ct" : ""),
        pr.niveau === "goedkoop" ? "#d8e6ff" : pr.niveau === "duur" ? "#ffd9d2" : "#ffffff", "end", "prijs");
    if (s.has_panels && pv != null && (pv > 50 || fase === "dag")) h += chip(184, nokY - 12, "Zon " + kw(pv) + " kW", pv > 50 ? "#fff1c4" : "#ffffff", "middle", "zon");
    if (g != null) h += chip(kx + 2, GR + 32, (g < -30 ? "Terug " : "Net ") + kw(g) + " kW", g < -30 ? "#d6f5e3" : "#e3ecff", "end", "net");
    if (s.huis_naam) h += '<g class="hz-naam">' + chip(184, GR + 32, s.huis_naam.slice(0, 28), "#13202b", "middle", "naam") + "</g>";
    autos.forEach(function (a, i) {
      var t = (a.naam || "Auto") + (a.soc != null ? " " + Math.round(a.soc) + "%" : "");
      h += chip(AX[i] + 36, GR - 50, t, a.laadt ? "#fff1c4" : "#ffffff", "middle", "auto" + i);
    });

    var zin = zinVan(s, hz, pv, g, binnen, buiten, autos, bat);
    svg.setAttribute("aria-label", zin);
    if (svg._hz !== basis) { svg.innerHTML = basis + '<g class="hz-labels"></g>'; svg._hz = basis; }
    var lg = svg.querySelector(".hz-labels");
    if (lg && lg._h !== h) { lg.innerHTML = h; lg._h = h; }
    if (onder) onder.textContent = zin;
  }

  function zinVan(s, hz, pv, g, binnen, buiten, autos, bat) {
    var wr = hz.weer || {}, zon = hz.zon || {}, d = [];
    var buitenZin = [];
    if (wr.woord) buitenZin.push(wr.woord.charAt(0).toUpperCase() + wr.woord.slice(1));
    if (wr.t != null) buitenZin.push(nl(wr.t, Math.abs(wr.t) < 10 ? 1 : 0) + " °C");
    if (buitenZin.length) d.push(buitenZin.join(", ") + (zon.fase === "nacht" && zon.op ? " (zon op om " + zon.op + ")" : zon.fase !== "nacht" && zon.onder && zon.hoogte > 0 ? " (zon onder om " + zon.onder + ")" : "") + ".");
    if (s.has_panels && pv != null) d.push(pv > 50 ? "Je panelen leveren " + kw(pv) + " kW." : "Je panelen leveren nu niets.");
    var aan = binnen.concat(buiten ? [buiten] : []).filter(function (x) { return x.aan; }).map(function (x) { return x.naam; });
    if (aan.length) d.push((aan.length === 1 ? aan[0] + " staat aan" : aan.slice(0, -1).join(", ") + " en " + aan[aan.length - 1] + " staan aan") + ".");
    autos.forEach(function (a) {
      if (a.laadt) d.push(a.naam + " laadt" + (a.wie && a.wie !== "Zonnestuur" ? " via " + a.wie : "") + (a.soc != null ? " (" + Math.round(a.soc) + "%)" : "") + ".");
    });
    if (bat && Math.abs(bat.power_w || 0) > 30) d.push("De batterij " + (bat.power_w > 0 ? "laadt" : "levert stroom") + (bat.soc != null ? " (" + Math.round(bat.soc) + "%)" : "") + ".");
    if (g != null) d.push(g < -30 ? "Je levert " + kw(g) + " kW terug aan het net." : g > 30 ? "Je haalt " + kw(g) + " kW van het net." : "Je meter staat op nul.");
    return d.join(" ");
  }

  // stijl van de tekening (ook voor de Nest Hub-kaart, die in een eigen schaduw-DOM tekent)
  var CSS = ".hz { width: 100%; height: auto; border-radius: 22px; } .hz .hz-labels text { fill: #13202b !important; } .hz .hz-labels .hz-naam text { fill: #ffffff !important; } .hz text { font: 600 11.5px \"Inter\", system-ui, sans-serif; fill: #13202b; } .hz .hz-wolk { animation: hzDrijf 50s ease-in-out infinite alternate; } .hz .hz-boom { animation: hzWuif 3s ease-in-out infinite alternate; } .hz .hz-ster { animation: hzTwinkel 4s ease-in-out infinite alternate; } .hz .hz-regen { stroke: #5b7fa8; stroke-width: 1.4; stroke-linecap: round; opacity: .75; animation: hzVal .9s linear infinite; } .hz .hz-regen.sneeuw { fill: #fff; stroke: none; animation-duration: 5s; } .hz .hz-gloed { animation: hzGloed 4s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: center; } .hz .hz-stroom { fill: none; stroke-width: 3.2; stroke-linecap: round; stroke-dasharray: 2 12; animation: dash 1s linear infinite; } .hz .hz-stroom.zon { stroke: #ffb224; } .hz .hz-stroom.in { stroke: #2659c4; } .hz .hz-stroom.uit { stroke: #2fbf71; } .hz .hz-stroom.laad { stroke: #2bb673; } .hz .hz-straal { stroke: #ffd56b; stroke-width: 10; stroke-linecap: round; stroke-opacity: .35; fill: none; } .hz .hz-paneel.aan path { fill: #24467c; animation: hzGlans 3s ease-in-out infinite alternate; } .hz .hz-aan { fill: #ffd27a; opacity: .45; animation: hzAan 1.6s ease-in-out infinite alternate; } .hz .hz-aan.bat { fill: #8fe0b5; } .hz .hz-fan { animation: hzDraai 1s linear infinite; } .hz .hz-trommel { animation: hzDraai 1.4s linear infinite; transform-box: view-box; transform-origin: 0 -11px; } .hz .hz-damp { opacity: .6; animation: hzDamp 2.4s ease-in-out infinite; } @keyframes hzDrijf { from { transform: translateX(-22px); } to { transform: translateX(26px); } } @keyframes hzWuif { from { transform: rotate(calc(var(--a) * -1)); } to { transform: rotate(var(--a)); } } @keyframes hzTwinkel { from { opacity: .25; } to { opacity: 1; } } @keyframes hzVal { from { transform: translateY(0); } to { transform: translateY(40px); } } @keyframes hzGloed { from { transform: scale(.92); } to { transform: scale(1.08); } } @keyframes hzGlans { from { fill: #1d3257; } to { fill: #2d5590; } } @keyframes hzAan { from { opacity: .2; } to { opacity: .55; } } @keyframes hzDraai { to { transform: rotate(360deg); } } @keyframes hzDamp { 0% { transform: translateY(2px); opacity: 0; } 50% { opacity: .6; } 100% { transform: translateY(-6px); opacity: 0; } } @media (prefers-reduced-motion: reduce) { .hz * { animation: none !important; } } @keyframes dash { to { stroke-dashoffset: -16; } }";
  window.zsHuis = { teken: teken, land: land, lucht: lucht, klusjes: ALLE, soortVan: soortVan, css: CSS };
})();
