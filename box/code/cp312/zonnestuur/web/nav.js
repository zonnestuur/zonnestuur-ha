/* Zonnestuur: één vaste balk met vijf tabbladen op elke pagina (Home, Apparaten, Planning, Inzichten, Meer).
   Op de telefoon onderin over de hele breedte, op een groot scherm in de kopregel naast het logo.
   Werkt ook binnen de app van de koppelmotor (ingesloten venster); niet in een voorbeeld binnen een eigen pagina. */
(function () {
  if (document.querySelector(".zs-tabs")) return;
  try { if (window.top !== window.self && window.parent.document.querySelector(".zs-tabs")) return; } catch (e) {}
  if (/[?&](kaal|voorbeeld)=1/.test(location.search)) return;
  // in de app van de koppelmotor staat er '/api/hassio_ingress/<sleutel>' voor: dat is Home, niet de paginanaam
  var pad = location.pathname.replace(/^.*\/hassio_ingress\/[^/]+/, "").replace(/^\/voorbeeld(?=\/|$)/, "").replace(/\/+$/, "").split("/").pop() || "";
  var zoek = location.search;
  var tab = (pad === "" || pad === "index.html") ? "home"
    : (pad === "apparaten" || pad === "koppelen" || pad === "apparaat" || pad === "verwarming" || pad === "warmtepomp" || (pad === "instellingen" && /[?&](apparaat|onderdeel)=/.test(zoek) && !/[?&]van=inst/.test(zoek))) ? "apparaten"
    : /^(planning|tarieven|sturing)$/.test(pad) ? "tarieven"
    : /^(inzicht|rekening|opbrengst|rapport|vergelijk|laadtijdlijn|brein|besluiten|benchmark|energielab|sluip)$/.test(pad) ? "inzicht" : "meer";
  var ICON = {
    home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
    apparaten: '<rect x="5" y="3.5" width="14" height="17" rx="3"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    tarieven: '<path d="M4 18l5-6 4 3 7-8"/><path d="M15 7h5v5"/><path d="M4 21h16"/>',
    inzicht: '<path d="M5 20V12M10 20V6M15 20v-9M20 20V9"/>',
    meer: '<circle cx="5.5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18.5" cy="12" r="1.5"/>'
  };
  var TABS = [["home", "./", "Home"], ["apparaten", "apparaten", "Apparaten"], ["tarieven", "planning", "Planning"], ["inzicht", "inzicht", "Inzichten"], ["meer", "meer", "Meer"]];
  // 0.138: pagina's die bij elkaar horen zijn één onderdeel met tabjes bovenaan; menu's wijzen alleen naar de eerste
  var GROEPEN = [
    [["rekening", "Rekening"], ["opbrengst", "Bespaard"], ["rapport", "Week"], ["benchmark", "Met en zonder"]],
    [["besluiten", "Keuzes"], ["brein", "Geleerd"]],
    [["vergelijk", "Leverancier"], ["energielab", "Batterij en contract"]],
    [["planning", "Plan"], ["tarieven", "Stroomprijzen"], ["sturing", "Slimme sturing"]],
    [["schermen", "Tablet en tv"], ["huisscherm", "Google Nest"]],
    [["hulp", "Hulp"], ["help", "Uitleg"]]
  ];
  function groep() {
    var g = GROEPEN.filter(function (x) { return x.some(function (y) { return y[0] === pad; }); })[0];
    var h = document.querySelector("main h1, h1");
    if (!g || !h || document.querySelector(".zs-groep")) return;
    var n = document.createElement("nav"); n.className = "zs-groep"; n.setAttribute("aria-label", "Hoort bij elkaar");
    n.innerHTML = g.map(function (x) { return '<a href="' + x[0] + '"' + (x[0] === pad ? ' aria-current="page"' : "") + ">" + x[1] + "</a>"; }).join("");
    var blok = h; while (blok.parentNode && blok.parentNode.nodeName !== "MAIN" && blok.parentNode !== document.body) blok = blok.parentNode;
    blok.parentNode.insertBefore(n, blok);
  }
  // 0.144: elke pagina dezelfde kopregel. Een hoofdonderdeel toont het merk, een pagina eronder toont op die plek de weg terug.
  var HOOFD = /^(|index\.html|apparaten|koppelen|planning|tarieven|sturing|inzicht|meer|kennismaking)$/;
  function kopregel() {
    var main = document.querySelector("main"); if (!main || HOOFD.test(pad)) return;
    var top = main.querySelector(":scope > header, :scope > .top"), los = document.querySelector("main .terug[href]");
    if (pad === "instellingen" || pad === "setup") {
      if (!los && !/[?&]onderdeel|[?&]apparaat/.test(zoek) && pad === "setup") return;
      if (!los && /[?&](onderdeel|apparaat|toevoegen)=/.test(zoek)) return;          // komt zo: de pagina tekent hem zelf
    }
    if (!top) { top = document.createElement("header"); main.insertBefore(top, main.firstChild); }
    if (top.querySelector(".zs-terug")) return;
    var naar = tab === "inzicht" ? ["inzicht", "Inzichten"] : tab === "apparaten" ? ["apparaten", "Apparaten"] : ["meer", "Meer"], a = document.createElement("a");
    if (los) naar = [los.getAttribute("href"), los.textContent.replace(/^\s*←\s*/, "")];
    else Array.prototype.forEach.call(top.querySelectorAll("a[href]"), function (x) {
      if (!/^\s*←/.test(x.textContent)) return;
      if (x.getAttribute("href") !== "./") naar = [x.getAttribute("href"), x.textContent.replace(/^\s*←\s*/, "")];
      x.remove();
    });
    a.className = "zs-terug"; a.href = naar[0];
    a.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
    a.appendChild(document.createTextNode(naar[1]));
    top.classList.add("top", "met-terug"); top.insertBefore(a, top.firstChild);
    document.body.classList.add("zs-heeft-terug");
  }
  var css = document.createElement("style");
  css.textContent = [
    /* 2027: zwevende balk van glas (alleen de navigatie is glas; de inhoud blijft effen en goed leesbaar) */
    ".zs-tabs{position:fixed!important;margin:0!important;overflow:visible!important;flex-wrap:nowrap!important;left:12px;right:12px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:50;display:flex;",
    "padding:6px;border-radius:28px;background:color-mix(in srgb,var(--zs-vlak,#0f1c2f) 72%,transparent);",
    "backdrop-filter:blur(22px) saturate(1.6);-webkit-backdrop-filter:blur(22px) saturate(1.6);",
    "box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 0 0 1px var(--zs-lijn,rgba(140,172,220,.18)),0 18px 40px -16px rgba(0,0,0,.6)}",
    "@media (prefers-reduced-transparency:reduce){.zs-tabs{background:var(--zs-vlak,#0f1c2f);backdrop-filter:none;-webkit-backdrop-filter:none}}",
    ".zs-tabs a{flex:1 1 0;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px 5px;border-radius:22px;text-decoration:none;",
    "color:var(--zs-ink2,#a6b5ca);font:600 11px/1.2 Inter,system-ui,sans-serif;min-height:52px;justify-content:center;position:relative;transition:background .2s ease,color .2s ease}",
    ".zs-tabs a svg{width:23px;height:23px}",
    ".zs-tabs a[aria-current=page]{color:var(--zs-ink,#eef3fa)}",
    /* 0.98: het gekozen tabblad is een losse pil, zodat hij bij het wisselen van pagina naar zijn nieuwe plek glijdt */
    ".zs-tabs .zs-pil{position:absolute;inset:0;border-radius:inherit;z-index:-1;background:color-mix(in srgb,var(--zs-knop,#ffb547) 20%,transparent);",
    "box-shadow:inset 0 1px 0 rgba(255,255,255,.07)}",
    ".zs-tabs a{isolation:isolate}",
    ".zs-tabs a:active svg{scale:.88}.zs-tabs a svg{transition:scale .4s var(--zs-veer,ease)}",
    /* glas met een lichtrand: bovenkant vangt licht, onderkant iets donkerder (Liquid Glass, maar rustig) */
    ".zs-tabs:not(.in-kop)::before{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;",
    "background:linear-gradient(180deg,rgba(255,255,255,.10),rgba(255,255,255,0) 38%,rgba(0,0,0,0) 70%,rgba(0,0,0,.10));mix-blend-mode:soft-light}",
    "@media (prefers-reduced-transparency:reduce){.zs-tabs::before{display:none}}",
    ".zs-tabs a[aria-current=page] svg{color:var(--zs-zonink,#ffb547)}",
    ".zs-tabs a:focus-visible{outline:2px solid var(--zs-knop,#2f7cf6);outline-offset:-2px}",
    "body.zs-met-tabs{padding-bottom:calc(96px + env(safe-area-inset-bottom))}",
    /* oude losse navigatie weg: alles loopt nu via de tabbladen */
    "body.zs-met-tabs #secnav,body.zs-met-tabs header.top a.link,body.zs-met-tabs header.top a.icon-btn[href]:not(.blijf),body.zs-met-tabs .naar-dash{display:none!important}",
    /* Daglicht (0.99) — computer: vaste menubalk aan de zijkant met logo, de vijf onderdelen en onderaan hulp */
    ".zs-tabs.rail{position:fixed!important;left:0;top:0;bottom:0;right:auto;width:248px;flex-direction:column;align-items:stretch;gap:4px;padding:26px 16px 22px;border-radius:0;",
    "background:var(--zs-dag,#0b0d11);box-shadow:1px 0 0 var(--zs-lijn,rgba(255,255,255,.08));backdrop-filter:none;-webkit-backdrop-filter:none}",
    ".zs-tabs.rail::before{display:none}",
    ".zs-tabs.rail .zs-merk{display:flex;align-items:center;gap:10px;margin:0 10px 26px;font:750 19px/1 'Inter Tight',Inter,sans-serif;letter-spacing:-.02em;color:var(--zs-ink,#f3efe8);text-decoration:none}",
    ".zs-tabs.rail .zs-merk img{width:28px;height:28px}",
    ".zs-tabs.rail a{flex:none;flex-direction:row;justify-content:flex-start;gap:12px;padding:11px 12px;min-height:44px;font-size:15px;font-weight:560;border-radius:14px}",
    ".zs-tabs.rail a svg{width:21px;height:21px}",
    ".zs-tabs.rail .zs-pil{background:var(--zs-vlak2,#1b1f27);box-shadow:none}",
    ".zs-tabs.rail a:hover:not([aria-current]){background:var(--zs-zacht,rgba(255,255,255,.05))}",
    ".zs-tabs.rail .zs-onder{margin-top:auto;display:flex;flex-direction:column;gap:2px}",
    ".zs-tabs.rail .zs-onder a{color:var(--zs-ink2,#a9adb4)}",
    ".zs-tabs:not(.rail) .zs-merk,.zs-tabs:not(.rail) .zs-onder{display:none}",
    "@media (min-width:1000px){body.zs-met-tabs{padding-bottom:0!important;padding-left:248px!important}",
    "body.zs-met-tabs header.top .brand,body.zs-met-tabs .top>.brand,body.zs-met-tabs .kop .brand{display:none!important}",
    ".testfase{margin-left:-248px;padding-left:calc(248px + 16px)!important}}",
    ".zs-groep{display:flex;gap:4px;width:fit-content;max-width:100%;overflow-x:auto;scrollbar-width:none;padding:4px;border-radius:999px;background:var(--zs-vlak2,rgba(127,140,160,.14));margin:0 0 18px}",
    ".zs-groep::-webkit-scrollbar{display:none}",
    ".zs-groep a{flex:none;display:inline-flex;align-items:center;min-height:40px;padding:0 16px;border-radius:999px;text-decoration:none;white-space:nowrap;font:600 14.5px/1 Inter,system-ui,sans-serif;color:var(--zs-ink2,#5c6470)}",
    ".zs-groep a[aria-current=page]{background:var(--zs-vlak,#fff);color:var(--zs-ink,#0e1116);box-shadow:0 1px 2px rgba(0,0,0,.12)}",
    ".zs-groep a:hover:not([aria-current]){color:var(--zs-ink,#0e1116)}",
    ".zs-groep a:focus-visible{outline:2px solid var(--zs-knop,#2f7cf6);outline-offset:-2px}",
    "@media print{.zs-tabs,.zs-groep{display:none}body.zs-met-tabs{padding-bottom:0}}"
  ].join("");
  document.head.appendChild(css);
  var nav = document.createElement("nav");
  nav.className = "zs-tabs"; nav.setAttribute("aria-label", "Hoofdmenu");
  nav.innerHTML = '<a class="zs-merk" href="./" aria-label="Zonnestuur, naar Home"><img src="zon.svg" alt="">Zonnestuur</a>' + TABS.map(function (t) {
    return '<a href="' + t[1] + '"' + (t[0] === tab ? ' aria-current="page"' : "") + '>' + (t[0] === tab ? '<span class="zs-pil" aria-hidden="true"></span>' : "") + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[t[0]] + "</svg><span>" + t[2] + "</span></a>";
  }).join("") + '<div class="zs-onder"><a href="hulp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/></svg><span>Hulp</span></a></div>';
  var mq = window.matchMedia ? window.matchMedia("(min-width: 1000px)") : null;
  function plaats() {
    var kop = document.querySelector("main > header.top, main > .top, header.top");
    var merk = kop && kop.querySelector(".brand");
    // Daglicht: op de computer altijd de zijbalk (ook zonder kopregel); op de telefoon de zwevende balk onderin
    if (nav.parentNode !== document.body) document.body.appendChild(nav);
    nav.classList.toggle("rail", !!(mq && mq.matches));
  }
  function zet() {
    document.body.appendChild(nav); plaats();
    if (mq) { if (mq.addEventListener) mq.addEventListener("change", plaats); else if (mq.addListener) mq.addListener(plaats); }
    document.body.classList.add("zs-met-tabs");
    groep();
    kopregel();
    // Instellingen en de apparaatpagina tekenen hun kop pas later: dan nog één keer
    if (!document.querySelector(".zs-terug") && /^(instellingen|setup)$/.test(pad) && window.MutationObserver) {
      var kijk = new MutationObserver(function () { if (document.querySelector("main .terug[href]")) { kopregel(); kijk.disconnect(); } });
      kijk.observe(document.querySelector("main") || document.body, { childList: true, subtree: true });
      setTimeout(function () { kijk.disconnect(); }, 15000);
    }
  }
  if (document.body) zet(); else document.addEventListener("DOMContentLoaded", zet);

  // 0.98: kleur van de statusbalk van de telefoon gelijk aan het gekozen thema (niet aan dat van de telefoon)
  function statusbalk() {
    try {
      var kleur = getComputedStyle(document.body).backgroundColor;
      var metas = document.querySelectorAll('meta[name="theme-color"]');
      for (var i = 0; i < metas.length; i++) metas[i].remove();
      var m = document.createElement("meta"); m.name = "theme-color"; m.content = kleur; document.head.appendChild(m);
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", statusbalk); else statusbalk();
  try { new MutationObserver(statusbalk).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); } catch (e) {}

  // 0.98: een tabblad alvast ophalen zodra je het aanraakt of erboven zweeft: de pagina staat er dan meteen
  try {
    if (HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules")) {
      var sr = document.createElement("script"); sr.type = "speculationrules";
      sr.textContent = JSON.stringify({ prefetch: [{ where: { selector_matches: ".zs-tabs a, .zs-groep a" }, eagerness: "moderate" }] });
      document.head.appendChild(sr);
    }
  } catch (e) {}

  // 0.111: getallen rollen naar hun nieuwe waarde in plaats van te verspringen. zsRol(elementen, sleutel): het eerste getal in
  // de eerste tekst van elk element; de vorige waarde wordt per sleutel onthouden. Niet bij 'minder beweging'.
  var rolVorig = {};
  window.zsRol = function (els, sleutel) {
    var rustig = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    Array.prototype.forEach.call(els || [], function (el, i) {
      var tn = el.firstChild; if (!tn || tn.nodeType !== 3) return;
      var m = /^(\D*?)(-?\d[\d.]*(?:,\d+)?)(.*)$/.exec(tn.nodeValue); if (!m) return;
      var doel = parseFloat(m[2].replace(/\./g, "").replace(",", ".")), dec = (m[2].split(",")[1] || "").length;
      var k = sleutel + ":" + i, van = rolVorig[k]; rolVorig[k] = doel;
      if (rustig || van == null || van === doel || !isFinite(doel) || document.hidden) return;
      var t0 = null, duur = 650, eind = tn.nodeValue;
      el.classList.add("rolt");
      function stap(t) {
        if (!tn.parentNode) return;
        if (t0 == null) t0 = t;
        var f = Math.min(1, (t - t0) / duur), e = 1 - Math.pow(1 - f, 3);
        if (f >= 1) { tn.nodeValue = eind; return; }
        tn.nodeValue = m[1] + (van + (doel - van) * e).toLocaleString("nl-NL", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3];
        requestAnimationFrame(stap);
      }
      requestAnimationFrame(stap);
    });
  };

  // 0.112: een rij of kaart van een apparaat groeit uit tot de kop van de apparaatpagina (view-transition-name zs-app; de
  // apparaatpagina geeft #appHeld dezelfde naam). Kent de browser het niet, of staat de kop er nog niet: gewone overgang.
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href*="apparaat?id="]');
    if (!a || ev.defaultPrevented || ev.metaKey || ev.ctrlKey) return;
    var oud = document.querySelectorAll('[style*="view-transition-name: zs-app"]');
    Array.prototype.forEach.call(oud, function (x) { x.style.viewTransitionName = ""; });
    var bron = a.classList.contains("dev-meer") ? (a.closest(".dev, .card, article") || a) : a;
    try { bron.style.viewTransitionName = "zs-app"; } catch (e) {}
  }, true);

  // 0.98: een kort tikje voelen bij schakelaars en tabbladen (alleen telefoons die trillen ondersteunen; niet bij 'minder beweging')
  var stil = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function tik(ms) { if (!stil && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }
  document.addEventListener("change", function (ev) {
    var t = ev.target;
    if (t && t.type === "checkbox" && t.closest && t.closest("label.check-row, .schakel, .sw")) tik(8);
  }, true);
  nav.addEventListener("click", function (ev) { var a = ev.target.closest && ev.target.closest("a"); if (a && !a.hasAttribute("aria-current")) tik(5); });
})();
