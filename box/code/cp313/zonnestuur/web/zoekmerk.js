/* Zoeken naar een merk of apparaat zoals mensen het noemen (0.136): "droger", "kachel", "ID.3", "daikn".
   zsZoek.vind(lijst, vraag, naam) → rijen op volgorde; zsZoek.hoeftNiet(vraag) → uitleg als koppelen niet nodig is;
   zsZoek.soort(vraag) → de categorie die bij de woorden past; zsZoek.ANDERS → de rij voor 'mijn merk staat er niet bij'. */
(function () {
  // woorden → [categorie, merk dat dan bovenaan hoort]
  var SYN = [
    [/^model ?[3ysx]\b/, "Elektrische auto", "Tesla"],
    [/^(elektrische )?(straal|ventilator|terras|bij)?kachel(tje)?$|olieradiator|heater|bijverwarming/, "Ventilatie en overig klimaat", "Elektrische kachel"],
    [/close.?in|keukenboiler|boilertje|kokend.?water/, "Warm water", "Close-in boiler (5 tot 15 liter)"],
    [/^boiler$|warmwaterboiler|elektrische boiler|geiser/, "Warm water", "Generiek (relais/contactor)"],
    [/doorstrom/, "Warm water", "Doorstromer"],
    [/zonneboiler/, "Warm water", "Zonneboiler met elektrische naverwarming"],
    [/^(was)?droger$|wasmachine|vaatwas|afwasmachine|wasautomaat|^was$|wasdroogcombinatie/, "Witgoed", "Niet-verbonden witgoed (algemeen)"],
    [/^(elektrische )?auto$|^ev$|hybride auto|plug.?in|phev/, "Elektrische auto", "Plug-in hybride (elk merk)"],
    [/laadpaal|laadstation|wallbox|laadpunt|wandlader/, "Laadpaal", "Generiek OCPP 1.6J"],
    [/laadkabel|stekkerlader|noodlader|mobiele lader|granny/, "Laadpaal", "Laadkabel op het stopcontact"],
    [/zonnepane|^panelen$|omvormer|^pv$|zonnestroom|balkon.*zon|plug.?and.?play.*zon/, "Omvormer", "Ander merk omvormer"],
    [/thuisbatterij|thuisaccu|stekkerbatterij|^batterij$|^accu$|home ?battery/, "Thuisbatterij", "Ander merk thuisbatterij"],
    [/warmtepomp|hybride.*pomp|bodemwarmte/, "Warmtepomp", "Ander merk warmtepomp"],
    [/airco|split.?unit/, "Airco", "Andere airco met afstandsbediening"],
    [/thermostaat|cv.?ketel|^ketel$|^cv$|vloerverwarming|radiatorknop|radiatorkraan/, "CV-ketel en thermostaat", "Aan/uit-thermostaat zonder app"],
    [/ventilat|^wtw$|mechanische|afzuiging|^mv.?box$/, "Ventilatie en overig klimaat", ""],
    [/handdoek/, "Ventilatie en overig klimaat", "Handdoekradiator (elektrisch)"],
    [/infrarood ?(paneel|panelen|verwarming)|^ir.?paneel/, "Ventilatie en overig klimaat", "Infraroodpanelen (Herschel, Welltherm, Eurom, Qlima)"],
    [/sfeerhaard|elektrische haard|^haard$/, "Ventilatie en overig klimaat", "Elektrische sfeerhaard"],
    [/ontvochtig|luchtontvochtiger/, "Ventilatie en overig klimaat", "Ontvochtigers (Midea/Comfee/Inventor)"],
    [/bubbelbad|jacuzzi|hot.?tub|^spa$/, "Overig verbruik", "Hottub of bubbelbad"],
    [/zwembad/, "Overig verbruik", "Zwembadpomp"],
    [/sauna/, "Overig verbruik", "Sauna"],
    [/fiets|e.?bike/, "Overig verbruik", "E-bike laders"],
    [/scoot|step\b|brommer/, "Overig verbruik", "E-scooter / e-step / speed-pedelec"],
    [/vijver/, "Overig verbruik", "Vijverpomp / vijverfilter"],
    [/grasmaai|robotmaaier/, "Overig verbruik", "Overige robotmaaiers"],
    [/robotstofzuiger/, "Overig verbruik", "Robotstofzuiger"],
    [/vriezer|diepvries/, "Overig verbruik", "Losse vriezer / koel-vriescombinatie"],
    [/waterbed/, "Overig verbruik", "Waterbedverwarming"],
    [/slimme meter|^p1$|^meter$|energiemeter|elektriciteitsmeter|stroommeter/, "Slimme meter / P1", "DSMR P1-poort (generiek)"],
    [/draaischijf|oude meter/, "Slimme meter / P1", "Oude meter zonder P1-poort"],
    [/stekker|stopcontact|tussenschakelaar|tijdschakelaar/, "Slimme stekker en relais", "Shelly Gen2/Gen3"]
  ];
  // 'mijn merk staat er niet bij': de rij die dan altijd werkt
  var ANDERS = { "Laadpaal": "Generiek OCPP 1.6J", "Omvormer": "Ander merk omvormer", "Thuisbatterij": "Ander merk thuisbatterij", "Warmtepomp": "Ander merk warmtepomp",
    "Warm water": "Generiek (relais/contactor)", "Witgoed": "Niet-verbonden witgoed (algemeen)", "Airco": "Andere airco met afstandsbediening",
    "Elektrische auto": "Ander merk auto", "CV-ketel en thermostaat": "Aan/uit-thermostaat zonder app", "Ventilatie en overig klimaat": "Elektrische radiator of convector",
    "Slimme meter / P1": "DSMR P1-poort (generiek)", "Slimme stekker en relais": "Installatierelais / magneetschakelaar", "Overig verbruik": "Zwembadpomp" };
  // wat je níet hoeft te koppelen, met de reden
  var NIET = [
    [/koelkast|koel.?vries/, "Een koelkast hoef je niet te koppelen", "Hij moet altijd aan blijven en gebruikt weinig: ongeveer 0,5 kWh per dag. Zonnestuur telt hem vanzelf mee via je slimme meter."],
    [/^(inductie|kook)|oven|magnetron|airfryer|frituur|fornuis|combimagnetron|grill|gourmet/, "Koken hoef je niet te koppelen", "Dat doe je als je honger hebt, niet als de stroom goedkoop is. Zonnestuur telt het vanzelf mee en leert hoe laat jullie meestal koken."],
    [/waterkoker|koffie|senseo|nespresso|broodrooster|tosti|blender|mixer/, "Kleine keukenapparaten hoef je niet te koppelen", "Ze staan maar een paar minuten aan. Zonnestuur telt ze vanzelf mee via je slimme meter."],
    [/^tv$|televisie|playstation|xbox|speaker|geluid|sonos|decoder|soundbar/, "Een tv of speaker hoef je niet te koppelen", "Die gebruikt weinig en je zet hem aan wanneer je wilt kijken. Zonnestuur telt hem vanzelf mee."],
    [/^lamp|verlichting|^led$|^licht$|kerstboom/, "Lampen hoef je niet te koppelen", "Ledlampen gebruiken zo weinig dat schuiven niets oplevert. Zonnestuur telt ze vanzelf mee."],
    [/computer|laptop|^pc$|printer|router|modem|wifi/, "Een computer of router hoef je niet te koppelen", "Die moet gewoon aan kunnen. Zonnestuur ziet het verbruik via je slimme meter en waarschuwt als het sluipverbruik stijgt."],
    [/f(ö|o)hn|strijk|^stofzuiger|scheer|naaimachine/, "Dit hoef je niet te koppelen", "Je gebruikt het kort en op het moment dat het jou uitkomt. Zonnestuur telt het vanzelf mee."],
    [/alarm|camera|deurbel|babyfoon|rookmelder|cpap|zuurstof|traplift|aquariumverwarm|medisch/, "Dit kun je beter niet laten schakelen", "Dit moet altijd stroom hebben. Koppel het niet: Zonnestuur telt het verbruik vanzelf mee."],
    [/afzuigkap|garagedeur|zonwering|rolluik|screens?$/, "Dit hoef je niet te koppelen", "Het gebruikt bijna geen stroom. Zonnestuur telt het vanzelf mee."]
  ];
  function schoon(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ø/g, "o").replace(/[’'`]/g, "").trim(); }
  function plat(t) { return schoon(t).replace(/[^a-z0-9]+/g, ""); }
  // aantal letters verschil, stopt zodra het meer dan max is
  function verschil(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var v = [], vv = [], i, j; for (j = 0; j <= b.length; j++) v[j] = j;
    for (i = 1; i <= a.length; i++) {
      var w = [i], laag = i;
      for (j = 1; j <= b.length; j++) {
        w[j] = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? vv[j - 2] + 1 : 99;      // twee letters omgedraaid
        w[j] = Math.min(w[j], v[j] + 1, w[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (w[j] < laag) laag = w[j];
      }
      if (laag > max) return max + 1; vv = v; v = w;
    }
    return v[b.length];
  }
  var LEEG = /^(de|het|een|mijn|onze|merk|voor|van|met|en|of|in|koppelen|toevoegen|apparaat)$/;
  function woorden(q) { return schoon(q).split(/[\s,/+]+/).filter(function (w) { return w && !LEEG.test(w) && w.length > 1; }); }
  function raak(q) {
    var t = schoon(q), ws = woorden(q);
    return SYN.filter(function (s) { return s[0].test(t) || ws.some(function (w) { return s[0].test(w); }); });
  }
  var BREED = /^(Overig|Ventilatie|Hub|Energie)/;     // bonte categorieën: daar zegt de soort niets over de andere merken
  function vind(lijst, q, naam, min) {
    var ws = woorden(q), syn = raak(q), orde = { groot: 0, middel: 1, klein: 2 };
    if (!ws.length) return [];
    var uit = [];
    lijst.forEach(function (r) {
      var merk = schoon(r.merk + " " + (naam ? naam(r) : "")), mp = plat(r.merk), prod = schoon(r.producten), pp = plat(r.producten), cat = schoon(r.categorie);
      var delen = merk.split(/[^a-z0-9]+/).filter(Boolean), som = 0, alles = true;
      ws.forEach(function (w) {
        var p = plat(w), s = 0, soort = syn.some(function (x) { return x[1] === r.categorie && x[0].test(w) && (!x[2] || !BREED.test(r.categorie)); });
        if (delen.indexOf(w) >= 0) s = 100;
        else if (p.length > 1 && delen.some(function (d) { return d.indexOf(p) === 0; })) s = 70;
        else if (p.length > 2 && mp.indexOf(p) >= 0) s = 50;
        else if (p.length === 2 ? (" " + prod.replace(/[^a-z0-9]+/g, " ")).indexOf(" " + p) >= 0 : p.length > 1 && (prod.indexOf(w) >= 0 || (p.length > 2 && pp.indexOf(p) >= 0))) s = 40;
        else if (soort) s = 12;
        else if (p.length > 3 && !BREED.test(r.categorie) && cat.indexOf(w) >= 0) s = 10;
        else if (p.length > 3 && delen.some(function (d) { return d.length > 3 && verschil(p, d, p.length > 6 ? 2 : 1) <= (p.length > 6 ? 2 : 1); })) s = 20;
        if (!s) alles = false; som += s;
      });
      var top = syn.some(function (x) { return x[2] === r.merk && x[1] === r.categorie; });
      if (top) { som += ws.length === 1 || !alles ? 90 : 30; alles = true; }
      if (alles && som >= (min || 1)) uit.push([som - (orde[r.aandeel_nl] == null ? 3 : orde[r.aandeel_nl]) * 3, r]);
    });
    uit.sort(function (a, b) { return b[0] - a[0] || a[1].merk.localeCompare(b[1].merk); });
    return uit.map(function (x) { return x[1]; });
  }
  function hoeftNiet(q) {
    var t = schoon(q), ws = woorden(q);
    if (/3d/.test(t)) return null;
    var x = NIET.find(function (n) { return n[0].test(t) || ws.some(function (w) { return n[0].test(w); }); });
    return x ? { titel: x[1], tekst: x[2] } : null;
  }
  window.zsZoek = { vind: vind, hoeftNiet: hoeftNiet, soort: function (q) { var s = raak(q)[0]; return s ? s[1] : ""; }, ANDERS: ANDERS, SYN: SYN };
})();
