// Zonnestuur op de Nest Hub: wat het scherm zelf kan (0.140), zonder Google.
//   stem     de pagina praat zelf. Laat je Google iets zeggen, dan verdwijnt het scherm; hier loopt alles door en gaat de radio even zachter.
//            Volgens de Cast-richtlijn mag er één <audio>/<video> tegelijk spelen, maar wel meer geluid via de Web Audio API: daarom spreekt de
//            stem (en de kookwekker) via een AudioContext en blijft de radio in zijn eigen element.
//   praatje  je dag in gewone zinnen: weer, stroomprijs, wat Zonnestuur regelt, container, agenda
//   keuken   kookwekkers en de boodschappenlijst
//   foto     je eigen foto's, met de tijd en de stroomprijs erbij
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // ------------------------------------------------------------------------------------------------ geluid
  var AC = null;
  function ctx() { if (!AC) { var K = window.AudioContext || window.webkitAudioContext; if (!K) return null; AC = new K(); } return AC; }
  // Mag er geluid uit? Een gewone browser wil eerst een tik; op de Hub mag het meteen.
  function wakker() {
    var c = ctx(); if (!c) return Promise.resolve(null);
    if (c.state === "running") return Promise.resolve(c);
    return Promise.race([c.resume().catch(function () {}), new Promise(function (r) { setTimeout(r, 1200); })]).then(function () { return c.state === "running" ? c : null; });
  }
  function toon(c, t0, f, duur, hard) {
    var o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.value = f; o.connect(g); g.connect(c.destination);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(hard, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t0 + duur); o.start(t0); o.stop(t0 + duur + 0.05);
  }
  function bel(soort) {
    return wakker().then(function (c) {
      if (!c) return false;
      var t = c.currentTime + 0.05;
      (soort === "wekker" ? [[0, 880], [0.22, 1109], [0.44, 1319], [0.95, 880], [1.17, 1109], [1.39, 1319]] : [[0, 659], [0.18, 988]]).forEach(function (x) { toon(c, t + x[0], x[1], 0.6, soort === "wekker" ? 0.45 : 0.25); });
      return true;
    });
  }
  // Welke stem? Eerst de natuurlijke stem van de koppelmotor, dan een stem in huis zelf (piper), dan de andere; een stem met een daglimiet als laatste.
  function rang(e) { var n = (e.engine_id + " " + (e.name || "")).toLowerCase(); return /cloud/.test(n) ? 0 : /piper/.test(n) ? 1 : /translate/.test(n) ? 2 : /google_ai|gemini|openai/.test(n) ? 4 : 3; }
  function stemmen(h, keus) {
    return h.callWS({ type: "tts/engine/list", language: "nl", country: "NL" }).then(function (r) {
      return ((r && r.providers) || []).filter(function (e) { return !e.deprecated && (e.supported_languages || []).length; })
        .map(function (e) { var l = e.supported_languages; return { id: e.engine_id, taal: l.filter(function (x) { return /^nl[-_]NL$/i.test(x); })[0] || l[0], r: e.engine_id === keus ? -1 : rang(e) }; })
        .sort(function (a, b) { return a.r - b.r; });
    }).then(function (l) { return Promise.all(l.map(function (x) { return eigenStem(h, x); })); }).then(function (l) { return l.filter(Boolean); });
  }
  // Een stem in huis (piper) kijkt niet naar de taal: zonder naam erbij praat hij met zijn eigen standaardstem, en die is vaak Amerikaans. Dan
  // klinkt Nederlands onverstaanbaar. Daarom altijd een Nederlandse stem bij naam vragen; is die er niet, dan doet hij niet mee.
  function eigenStem(h, x) {
    if (!/piper/i.test(x.id) && !/_/.test(x.taal)) return Promise.resolve(x);
    return h.callWS({ type: "tts/engine/voices", engine_id: x.id, language: x.taal }).then(function (r) {
      var v = ((r && r.voices) || []).map(function (y) { return y.voice_id; }).filter(function (y) { return /^nl/i.test(y); });
      function punt(y) { return (/ronnie|pim|alex|nathalie/i.test(y) ? 0 : 2) + (/low/i.test(y) ? 1 : 0) + (/mls/i.test(y) ? 4 : 0); }
      v.sort(function (a, b) { return punt(a) - punt(b); });
      if (!v.length) return null;
      x.stem = v[0]; return x;
    }).catch(function () { return null; });
  }
  var bron = null, beurt = 0;
  function stil() { beurt++; if (bron) { try { bron.stop(); } catch (e) { /* was al klaar */ } bron = null; } }
  function halen(h, tekst, lijst, i) {
    if (i >= lijst.length || i > (lijst.eerst || 0) + 2) return Promise.reject(new Error("geen stem"));
    return h.callApi("POST", "tts_get_url", Object.assign({ engine_id: lijst[i].id, message: tekst, language: lijst[i].taal, cache: true }, lijst[i].stem ? { options: { voice: lijst[i].stem } } : {}))
      .then(function (r) { return fetch(h.hassUrl ? h.hassUrl(r.path) : r.url); })
      .then(function (r) { if (!r.ok) throw new Error("" + r.status); return r.arrayBuffer(); })
      .then(function (b) { return ctx().decodeAudioData(b); })
      .then(function (b) { lijst.eerst = i; return b; })                              // zelfde stem voor de rest van het bericht
      .catch(function () { return halen(h, tekst, lijst, i + 1); });
  }
  // Een lang bericht gaat in stukken: een kort begin (dan klinkt hij snel), de rest wordt opgehaald terwijl hij al praat. Eén groot stuk
  // duurde op een echt scherm langer dan 15 seconden, en dan dacht de afzender dat het scherm niet luisterde.
  function delen(t) {
    var uit = [];
    zinnen(t).forEach(function (z) { var i = uit.length - 1; if (i >= 0 && uit[i].length + z.t.length < (i ? 240 : 100)) uit[i] += " " + z.t; else uit.push(z.t); });
    return uit;
  }
  // Spreekt de tekst uit. o.voor(seconden) vlak voor het begin, o.start(seconden, van, tot) bij elk stuk (van/tot = deel van de tekst, 0-1),
  // o.eind(gelukt) als alles gezegd is.
  function spreek(h, tekst, o) {
    o = o || {}; stil();
    var mijn = beurt, klaar = false, eind = function (ok) { if (!klaar) { klaar = true; if (o.eind) o.eind(ok); } return ok; };
    var D = delen(tekst), som = D.reduce(function (s, x) { return s + x.length; }, 0), P = [], L;
    if (!h || !h.callWS || !h.callApi || !D.length) return Promise.resolve(eind(false));
    function haal(i) {
      if (i >= D.length || mijn !== beurt) return Promise.resolve(null);
      if (!P[i]) {
        P[i] = halen(h, D[i], L, L.eerst || 0).catch(function (f) { if (!i) throw f; return halen(h, D[i], L, L.eerst || 0).catch(function () { return null; }); });
        P[i].then(function () { haal(i + 1); }, function () { /* het eerste stuk lukt niet: dan niet beginnen */ });
      }
      return P[i];
    }
    function speel(c, i, van) {
      return haal(i).then(function (buf) {
        if (mijn !== beurt) return false;
        if (i >= D.length) return true;
        var tot = van + D[i].length / som;
        if (!buf) return speel(c, i + 1, tot);
        return Promise.resolve(!i && o.voor ? o.voor(buf.duration) : 0).then(function () { return new Promise(function (ok) {
          if (mijn !== beurt) { ok(false); return; }
          var s = c.createBufferSource(); s.buffer = buf; s.connect(c.destination); bron = s;
          s.onended = function () { if (bron === s) bron = null; ok(mijn === beurt); };
          s.start(); if (o.start) o.start(buf.duration, van, tot);
        }); }).then(function (ok) { return ok && speel(c, i + 1, tot); });
      });
    }
    return wakker().then(function (c) {
      if (!c) return eind(false);
      return stemmen(h, o.stem).then(function (l) { L = l; return speel(c, 0, 0); }).then(eind);
    }).catch(function () { return eind(false); });
  }

  // ------------------------------------------------------------------------------------------------ het praatje
  function geld(v) { var c = Math.round(Math.abs(v) * 100), e = Math.floor(c / 100), r = c % 100; return (v < 0 && c ? "min " : "") + (e ? e + " euro" + (r ? " " + r : "") : c + " cent"); }
  function tijd(s) { var m = /^(\d{1,2}):(\d\d)/.exec(s || ""); return m ? +m[1] + " uur" + (+m[2] ? " " + +m[2] : "") : s; }
  function dag(d) { return d.toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" }); }
  // d = {nu: Date, wie, weer: {t, woord, regen}, goedkoop: {aan, tot, prijs, van, straks, prijs2}, plan: [{n, w, s, morgen, nu}], afval: [{naam, dagen}], agenda: {b, s}, klaar: [..], boodschappen: n}
  // Geeft losse zinnen: {i: soort, t: tekst}
  function praatje(d) {
    var u = d.nu.getHours(), z = [], g = d.goedkoop || {}, w = d.weer;
    z.push({ i: "dag", t: (u < 6 ? "Goedenacht" : u < 12 ? "Goedemorgen" : u < 18 ? "Goedemiddag" : "Goedenavond") + (d.wie ? ", " + d.wie : "") + ". Het is " + dag(d.nu) + "." });
    if (w && w.t != null) z.push({ i: "weer", t: "Buiten is het " + (w.t < 0 ? "min " + -w.t : w.t) + " graden" + (w.woord ? " en " + w.woord : "") + (w.regen ? ", " + w.regen.replace(/(\d{1,2}):(\d\d)/g, function (x) { return tijd(x); }) : "") + "." });
    if (g.aan) z.push({ i: "prijs", t: "Stroom is nu goedkoop, tot " + tijd(g.tot) + (g.prijs != null ? ". Het kost " + geld(g.prijs) + " per kilowattuur" : "") + "." });
    else if (g.van) z.push({ i: "prijs", t: "Stroom is " + (g.morgen ? "morgen" : "vandaag") + " het goedkoopst vanaf " + tijd(g.van) + (g.prijs2 != null && g.prijs != null ? ": dan " + geld(g.prijs2) + ", nu " + geld(g.prijs) : "") + "." });
    var gez = {}, pl = (d.plan || []).filter(function (x) { return !gez[x.n] && (gez[x.n] = 1); }).slice(0, 3), bz = pl.filter(function (x) { return x.nu; }).map(function (x) { return x.n; });
    if (bz.length) z.push({ i: "plan", t: (bz.length > 1 ? bz.slice(0, -1).join(", ") + " en " + bz[bz.length - 1] + " zijn" : bz[0] + " is") + " nu bezig, dat heb ik geregeld." });
    pl.filter(function (x) { return !x.nu; }).slice(0, 2).forEach(function (x) {
      z.push({ i: "plan", t: "Ik zet " + x.n + " " + (x.morgen ? "morgen " : "") + "om " + tijd(x.s) + " aan." }); });
    (d.klaar || []).forEach(function (n) { z.push({ i: "was", t: n + "." }); });
    (d.afval || []).filter(function (x) { return x.dagen <= 1; }).slice(0, 2).forEach(function (x) {
      z.push({ i: "afval", t: x.naam + (x.dagen === 0 ? " wordt vandaag opgehaald." : u >= 12 ? ": zet hem vanavond aan de weg." : " wordt morgen opgehaald.") }); });
    if (d.agenda) z.push({ i: "agenda", t: "In je agenda: " + d.agenda.b + (/\d:\d\d/.test(d.agenda.s) ? ", " + d.agenda.s.replace("vandaag ", "om ").replace(/(\d{1,2}):(\d\d)/, function (x) { return tijd(x); }) : ", " + d.agenda.s) + "." });
    if (d.boodschappen) z.push({ i: "lijst", t: "Er " + (d.boodschappen === 1 ? "staat 1 ding" : "staan " + d.boodschappen + " dingen") + " op de boodschappenlijst." });
    return z;
  }
  var PI = { bericht: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5zM15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.5 7.5 0 0 1 0 10.4"/>', dag: '<circle cx="12" cy="12" r="4.2"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>', weer: '<path d="M7 18.5h10a4 4 0 0 0 0-8 6 6 0 0 0-11.4 1.8A3.1 3.1 0 0 0 7 18.5z"/>', prijs: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6l1-8z"/>',
    plan: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', was: '<rect x="4.5" y="3" width="15" height="18" rx="2.5"/><circle cx="12" cy="13" r="4.5"/>', afval: '<path d="M6 8h12l-1.2 12.5H7.2zM4.5 8h15M9.5 8V5h5v3"/>', agenda: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', lijst: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>' };
  function praatHtml(z, nu, stem) {
    var ver = z.length > 6 && stem !== "uit";                                          // lang bericht: wat gezegd is schuift weg
    return '<div class="praat' + (z.length > 6 ? " veel" : "") + '" role="dialog" aria-label="Het scherm vertelt"><div class="pz">' + z.map(function (x, i) { return '<p data-z="' + i + '" class="' + (stem === "uit" || i === nu ? "nu" : "") + (ver && i < Math.min(nu - 1, z.length - 6) ? " oud" : "") + '"><svg viewBox="0 0 24 24">' + (PI[x.i] || PI.dag) + "</svg><span>" + esc(x.t) + "</span></p>"; }).join("")
      + '</div><small>' + (stem === "uit" ? "Voorlezen lukt nu niet, maar je kunt het hier lezen. " : "") + "Tik om te sluiten</small></div>";
  }

  // Een gesproken bericht in zinnen, zodat het scherm kan meelezen. Een punt in een getal of afkorting is geen einde.
  function zinnen(t) {
    var l = String(t || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().match(/.+?(?:[.!?…]+(?=\s+[A-ZÀ-Ý0-9"'‘“])|$)/g) || [], uit = [];
    l.forEach(function (x) { x = x.trim(); if (!x) return; if (uit.length && uit[uit.length - 1].length < 18) uit[uit.length - 1] += " " + x; else uit.push(x); });
    return uit.map(function (x) { return { i: "bericht", t: x }; });
  }

  // ------------------------------------------------------------------------------------------------ radio
  var SW = "https://playerservices.streamtheworld.com/api/livestream-redirect/";
  var ZEND = [["Radio 10", SW + "RADIO10.mp3"], ["Qmusic", "https://stream.qmusic.nl/qmusic/mp3"], ["Radio 538", SW + "RADIO538.mp3"], ["Sky Radio", SW + "SKYRADIO.mp3"], ["NPO Radio 2", "https://icecast.omroep.nl/radio2-bb-mp3"],
    ["Joe", "https://stream.joe.nl/joe/mp3"], ["Radio Veronica", SW + "VERONICA.mp3"], ["NPO Radio 1", "https://icecast.omroep.nl/radio1-bb-mp3"], ["NPO Klassiek", "https://icecast.omroep.nl/radio4-bb-mp3"]].map(function (x) { return { naam: x[0], url: x[1] }; });
  function kaal(u) { return String(u || "").replace(/^builtin:\/\/radio\//, "").split("?")[0].toLowerCase(); }
  // De zenders op het scherm: de eigen zender voorop, dan de lijst uit de instellingen of anders de bekende
  function zenders(c) {
    var l = (Array.isArray(c.zenders) && c.zenders.length ? c.zenders : ZEND).filter(function (x) { return x && /^https:\/\//.test(x.url || ""); });
    if (c.radio_stream && !l.some(function (x) { return kaal(x.url) === kaal(c.radio_stream); })) l = [{ naam: c.radio_name || "Jouw zender", url: c.radio_stream }].concat(l);
    return l.slice(0, 12);
  }
  // d = {lijst, url, aan, naam, stand, vol (0-1)}
  function radio(d) {
    var pct = Math.round(d.vol * 100), st = !d.aan ? "Kies een zender" : d.stand === "speelt" ? "Speelt nu" : d.stand === "tik" ? "Tik op de zender om te starten" : "Even verbinden…";
    return '<div class="radiopan"><section class="rnu"><h2>Radio</h2><div class="rwie"><b>' + (d.aan ? esc(d.naam) : "Uit") + "</b><span>" + st + '</span></div>'
      + '<div class="rvol"><button type="button" data-vol="-1" aria-label="Zachter"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button><div role="img" aria-label="Volume ' + pct + ' procent"><i style="width:' + pct + '%"></i></div><button type="button" data-vol="1" aria-label="Harder"><svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg></button></div>'
      + (d.aan ? '<button type="button" class="ruit" data-radio="uit">Radio uit</button>' : "") + '</section><section class="rlijst">'
      + d.lijst.map(function (x) { var is = d.aan && kaal(x.url) === kaal(d.url); return '<button type="button" data-zender="' + esc(x.url) + '"' + (is ? ' class="is" aria-pressed="true"' : "") + ">" + esc(x.naam) + "</button>"; }).join("") + "</section></div>";
  }

  // ------------------------------------------------------------------------------------------------ keuken
  var WEK = [["Thee", 3], ["Ei", 6], ["Pasta", 10], ["Rijst", 12], ["Oven", 20], ["Aardappel", 25]], MIN = [1, 5, 15, 30, 60];
  function rest(s) { s = Math.max(0, Math.ceil(s)); var u = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (u ? u + ":" + ("0" + m).slice(-2) : m) + ":" + ("0" + s % 60).slice(-2); }
  function wekkers(W) {
    return W.map(function (w) {
      var r = (w.eind - Date.now()) / 1000, f = Math.max(0, Math.min(1, r / w.duur));
      return '<div class="kw" data-wk="' + w.id + '"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="53"/><circle class="b" cx="60" cy="60" r="53" pathLength="100" stroke-dasharray="' + (f * 100).toFixed(1) + ' 100"/></svg>'
        + '<div><b data-rest>' + rest(r) + "</b><span>" + esc(w.naam) + '</span></div><p><button type="button" data-wekker="+1" data-id="' + w.id + '">1 min erbij</button><button type="button" data-wekker="weg" data-id="' + w.id + '">Stop</button></p></div>';
    }).join("");
  }
  // L = {open: [{uid, summary}], vaak: [..]} of null (geen lijst gekoppeld)
  function keuken(W, L) {
    var kn = function (n, m) { return '<button type="button" data-wekker="' + m + '" data-naam="' + esc(n) + '"><b>' + (/^\d/.test(n) ? n : esc(n)) + "</b>" + (/^\d/.test(n) ? "" : "<span>" + m + " min</span>") + "</button>"; };
    var links = '<section class="kwek"><h2>Kookwekker</h2>' + (W.length ? '<div class="kws n' + W.length + '">' + wekkers(W) + "</div>" : "")
      + (W.length < 3 ? '<div class="kkn' + (W.length ? " klein" : "") + '">' + WEK.map(function (x) { return kn(x[0], x[1]); }).join("") + "</div>" + '<div class="kmin">' + MIN.map(function (m) { return kn(m + " min", m); }).join("") + "</div>" : "") + "</section>";
    if (!L) return '<div class="keuken alleen">' + links + "</div>";
    var o = L.open || [];
    return '<div class="keuken">' + links + '<section class="klijstje"><h2>Boodschappen' + (o.length ? " <em>" + o.length + "</em>" : "") + "</h2>"
      + (o.length ? '<ul tabindex="0">' + o.slice(0, 40).map(function (x) { return '<li><button type="button" data-klaar="' + esc(x.uid) + '"><i></i>' + esc(x.summary) + "</button></li>"; }).join("") + "</ul>" : '<p class="kleeg">' + (L.laden ? "Even ophalen…" : "De lijst is leeg.") + "</p>")
      + ((L.vaak || []).length ? '<div class="kvaak"><span>Weer nodig?</span>' + L.vaak.slice(0, 5).map(function (x) { return '<button type="button" data-weer="' + esc(x.uid) + '">' + esc(x.summary) + "</button>"; }).join("") + "</div>" : "") + "</section></div>";
  }

  // ------------------------------------------------------------------------------------------------ fotolijst
  var FM = "media-source://media_source/local/.";
  function fotos(h) {
    return h.callWS({ type: "media_source/browse_media", media_content_id: FM }).then(function (r) {
      return ((r && r.children) || []).filter(function (x) { return /^zonnestuur-foto-/.test(x.title || ""); }).map(function (x) { return x.media_content_id; });
    });
  }
  function fotoUrl(h, id) { return h.callWS({ type: "media_source/resolve_media", media_content_id: id, expires: 86400 }).then(function (r) { return h.hassUrl ? h.hassUrl(r.url) : r.url; }); }
  // elke dag een andere volgorde, en elke foto komt één keer langs voor de eerste terugkomt
  function beurtFoto(n, t) { var d = Math.floor(t / 864e5), i = Math.floor(t / 6e4) % n, l = [], s = d * 7919 + 17; for (var k = 0; k < n; k++) l.push(k); for (k = n - 1; k > 0; k--) { s = (s * 1103515245 + 12345) % 2147483648; var j = s % (k + 1), x = l[k]; l[k] = l[j]; l[j] = x; } return l[i]; }
  function foto(url, staand, zin, klok) {
    return '<div class="fotos' + (staand ? " staand" : "") + '"><div class="fimg" style="background-image:url(\'' + String(url).replace(/[()\\'"<>\s]/g, function (c) { return "%" + ("0" + c.charCodeAt(0).toString(16)).slice(-2); }).replace(/&/g, "&amp;") + '\')" role="img" aria-label="Eigen foto"></div><div class="fband"><b>' + klok + "</b><p>" + zin + "</p></div></div>";
  }

  var CSS = `
  .top .wpil { font: 700 2.9vh/1 Inter, sans-serif; font-size: calc(2.9 * var(--u)); display: inline-flex; align-items: center; gap: .45em; min-height: 44px; padding: 0 .9em; border: 0; border-radius: 99px; background: #ffb547; color: #1f1503; font-variant-numeric: tabular-nums; cursor: pointer; }
  .top .wpil svg { width: 1.1em; height: 1.1em; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; }
  .rknop, .brand .groet { white-space: nowrap; } .brand { min-width: 0; } .brand .groet { overflow: hidden; text-overflow: ellipsis; }
  .standen .vertel { margin-right: 4px; } .standen .vertel.is { background: #ffb547; color: #1f1503; }
  .praat { position: absolute; inset: 0; z-index: 6; background: #10233d; color: #fff; padding: 6vh 6vw 4vh; display: flex; flex-direction: column; overflow: hidden; }
  .pz { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; gap: 2.5vh; }
  .praat p { display: grid; grid-template-columns: 1.3em minmax(0, 1fr); gap: .7em; align-items: start; margin: 0; font: 620 4.7vh/1.24 "Inter Tight", Inter, sans-serif; font-size: calc(4.7 * var(--u)); letter-spacing: -.015em; color: #a9bbd3; }
  .praat p.nu { color: #fff; } .praat p svg { width: 1.15em; height: 1.15em; margin-top: .04em; fill: none; stroke: #7e93af; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; } .praat p.nu svg { stroke: #ffb547; }
  .praat.veel p { font-size: 4.2vh; font-size: calc(4.2 * var(--u)); } .praat p.oud { display: none; }
  .praat small { font-size: 2.4vh; font-size: calc(2.4 * var(--u)); color: #b9c8db; }
  .moment.lang h2 { font-size: 9vh; font-size: calc(9 * var(--u)); max-width: 15em; letter-spacing: -.035em; line-height: 1.08; } .moment.m-brief { background: #fff3cf; color: #2b2107; } .moment.m-wekker { background: #c8321f; }

  .keuken { grid-row: 2 / 4; display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 2vw; min-height: 0; } .keuken.alleen { grid-template-columns: minmax(0, 1fr); }
  .keuken section { background: var(--vlak); border-radius: 28px; padding: 3vh 2.2vw; box-shadow: var(--schaduw), 0 0 0 1px var(--lijn); display: flex; flex-direction: column; min-height: 0; min-width: 0; }
  .keuken h2 { font: 720 4.4vh/1 "Inter Tight", Inter, sans-serif; font-size: calc(4.4 * var(--u)); letter-spacing: -.03em; margin: 0 0 2.4vh; } .keuken h2 em { font-style: normal; color: var(--ink2); font-weight: 600; }
  .keuken button { font: 650 2.8vh/1.1 Inter, sans-serif; font-size: calc(2.8 * var(--u)); color: var(--ink); background: var(--bg); border: 0; border-radius: 18px; box-shadow: 0 0 0 1px var(--lijn); cursor: pointer; min-height: 48px; -webkit-tap-highlight-color: transparent; } .keuken button:active { transform: scale(.97); }
  .kkn { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-rows: minmax(48px, 1fr); gap: 1.4vh 1vw; } .kkn b { display: block; font-size: 1.18em; overflow: hidden; text-overflow: ellipsis; } .kkn span { display: block; margin-top: .35em; color: var(--ink2); font-weight: 550; font-size: .86em; }
  .kkn.klein { flex: none; grid-template-columns: repeat(6, minmax(0, 1fr)); } .kkn.klein button { padding: 0 .2em; } .kkn.klein b { font-size: .82em; } .kkn.klein span { font-size: .74em; }
  .kmin { display: flex; gap: 1vw; margin-top: 1.4vh; } .kmin button { flex: 1; min-width: 0; padding: 0; } .kmin b { font-size: .92em; }
  .kws { flex: 1; min-height: 0; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 1.4vw; align-items: center; margin-bottom: 1.6vh; }
  .kw { display: grid; justify-items: center; position: relative; } .kw svg { width: 100%; max-width: 38vh; max-width: calc(38 * var(--u)); transform: rotate(-90deg); fill: none; stroke: var(--lijn); stroke-width: 7; } .kw svg .b { stroke: #f08c00; stroke-linecap: round; }
  .kw > div { position: absolute; top: 0; width: 100%; aspect-ratio: 1; max-height: 38vh; max-height: calc(38 * var(--u)); display: grid; place-content: center; text-align: center; } .kw > div b { font: 740 8.6vh/1 "Inter Tight", Inter, sans-serif; font-size: calc(8.6 * var(--u)); letter-spacing: -.045em; font-variant-numeric: tabular-nums; } .kws.n2 .kw > div b { font-size: calc(6.2 * var(--u)); } .kws.n3 .kw > div b { font-size: calc(4.8 * var(--u)); } .kw > div span { color: var(--ink2); font-size: 2.7vh; margin-top: .4em; }
  .kw p { display: flex; gap: .5em; margin: 1.4vh 0 0; } .kw p button { padding: 0 .8em; font-size: 2.3vh; font-size: calc(2.3 * var(--u)); white-space: nowrap; }
  .klijstje ul { list-style: none; margin: 0 -.6vw; padding: 0 .6vw; flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: none; -webkit-mask-image: linear-gradient(#000 88%, transparent); mask-image: linear-gradient(#000 88%, transparent); } .klijstje ul::-webkit-scrollbar { display: none; }
  .klijstje li button { display: flex; align-items: center; gap: .7em; width: 100%; text-align: left; background: none; box-shadow: none; border-radius: 0; border-bottom: 1px solid var(--lijn); padding: .3em 0; font-weight: 580; } .klijstje li i { flex: none; width: 1.05em; height: 1.05em; border-radius: 50%; border: 2px solid var(--ink2); } .klijstje li button.weg { color: var(--ink2); text-decoration: line-through; } .klijstje li button.weg i { background: var(--groen); border-color: var(--groen); }
  .kvaak { display: flex; flex-wrap: wrap; gap: .5em; align-items: center; padding-top: 1.8vh; max-height: 17vh; overflow: hidden; } .kvaak span { width: 100%; color: var(--ink2); font-size: 2.3vh; font-size: calc(2.3 * var(--u)); } .kvaak button { border-radius: 99px; padding: 0 .9em; font-size: 2.4vh; font-size: calc(2.4 * var(--u)); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .radiopan { grid-row: 2 / 4; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr); gap: 2vw; min-height: 0; }
  .radiopan section { background: var(--vlak); border-radius: 28px; padding: 3vh 2.2vw; box-shadow: var(--schaduw), 0 0 0 1px var(--lijn); min-height: 0; min-width: 0; } .rnu { display: flex; flex-direction: column; }
  .radiopan h2 { font: 720 4.4vh/1 "Inter Tight", Inter, sans-serif; font-size: calc(4.4 * var(--u)); letter-spacing: -.03em; margin: 0; }
  .rwie { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 1.2vh; min-height: 0; } .rwie b { font: 760 8.6vh/1.02 "Inter Tight", Inter, sans-serif; font-size: calc(8.6 * var(--u)); letter-spacing: -.045em; overflow-wrap: anywhere; } .rwie span { color: var(--ink2); font-size: 3vh; font-size: calc(3 * var(--u)); }
  .radiopan button { font: 650 3.2vh/1.15 Inter, sans-serif; font-size: calc(3.2 * var(--u)); color: var(--ink); background: var(--bg); border: 0; border-radius: 18px; box-shadow: 0 0 0 1px var(--lijn); cursor: pointer; min-height: 56px; padding: 0 .5em; -webkit-tap-highlight-color: transparent; } .radiopan button:active { transform: scale(.97); }
  .rvol { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 1.2vw; align-items: center; } .rvol button { width: 64px; height: 64px; border-radius: 50%; padding: 0; } .rvol svg { width: 1.3em; height: 1.3em; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; vertical-align: middle; }
  .rvol > div { height: 14px; border-radius: 99px; background: var(--lijn); overflow: hidden; } .rvol i { display: block; height: 100%; border-radius: 99px; background: #f08c00; } .radiopan .ruit { margin-top: 2.4vh; }
  .rlijst { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-rows: minmax(56px, 1fr); gap: 1.4vh 1vw; } .radiopan .rlijst .is { background: #ffb547; color: #1f1503; box-shadow: none; }
  button.radio { border: 0; font-family: inherit; min-height: 44px; cursor: pointer; }

  .fotos, .fimg { position: absolute; inset: 0; } .fotos { background: #0c1118; overflow: hidden; } .fimg { background-size: cover; background-position: center 38%; background-repeat: no-repeat; } .fotos.staand .fimg { background-size: contain; background-position: center; }
  .fband { position: absolute; inset: auto 0 0 0; padding: 16vh 4.6vw 4.4vh; display: flex; align-items: flex-end; gap: 2.4vw; color: #fff; background: linear-gradient(transparent, rgba(6,10,18,.82)); } .fband b { font: 640 15vh/.84 "Inter Tight", Inter, sans-serif; font-size: calc(15 * var(--u)); letter-spacing: -.055em; font-variant-numeric: tabular-nums; } .fband p { margin: 0; font: 600 3.5vh/1.3 Inter, sans-serif; font-size: calc(3.5 * var(--u)); max-width: 20em; } .fband p b { font: inherit; font-weight: 750; letter-spacing: 0; } .fband b.g { color: #7ff0b8; } .fband b.r { color: #ffb3a5; }
  button.chip { font-family: inherit; text-align: left; color: inherit; border: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; } button.chip:active { transform: scale(.97); }
  `;
  window.zsExtra = { spreek: spreek, stil: stil, bel: bel, praatje: praatje, praatHtml: praatHtml, keuken: keuken, rest: rest, fotos: fotos, fotoUrl: fotoUrl, beurtFoto: beurtFoto, foto: foto, stemmen: stemmen, zinnen: zinnen, delen: delen, zenders: zenders, kaal: kaal, radio: radio, css: CSS };
})();
