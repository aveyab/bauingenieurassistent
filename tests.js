// Automatische Tests. Die erwarteten Werte sind in TESTS.md von Hand hergeleitet.
let bestanden = 0, gesamt = 0;

function pruefe(test, was, erwartet, berechnet) {
  const ok = typeof erwartet === "number" ? Math.abs(erwartet - berechnet) < 0.005 : erwartet === berechnet;
  gesamt++;
  if (ok) bestanden++;
  document.getElementById("zeilen").insertAdjacentHTML("beforeend",
    `<tr><td>${test}</td><td>${was}</td><td>${erwartet}</td><td>${typeof berechnet === "number" ? +berechnet.toFixed(3) : berechnet}</td>
     <td class="${ok ? "ok" : "falsch"}">${ok ? "bestanden" : "FEHLER"}</td></tr>`);
}

const standard = { dachform: "satteldach", laenge: 10, breite: 8, neigung: 35, traufe: 0.5, ortgang: 0.3,
                   sparrenabstand: 0.8, pfostenabstand: 3.5, stuetzweite: 4.5,
                   schneezone: "1", windzone: "1", wandhoehe: 2.5, gelaendehoehe: 100, dachlast: 0.85, schneefang: false };

// Test 1: Satteldach, Wohnhaus mit Mittelpfetten
let d = dachBerechnen(standard);
pruefe(1, "Sparren", 30, d.sparrenAnzahl);
pruefe(1, "Sparrenlänge in m", 5.49, d.sparrenLaenge);
pruefe(1, "Pfetten", 5, d.pfettenAnzahl);
pruefe(1, "Pfosten", 12, d.pfostenAnzahl);
pruefe(1, "Firsthöhe in m", 2.80, d.firsthoehe);

// Test 2: Walmdach
d = dachBerechnen({ ...standard, dachform: "walmdach", laenge: 12, neigung: 30, ortgang: 0 });
pruefe(2, "Normalsparren", 14, d.sparren[0].anzahl);
pruefe(2, "Gratsparren", 4, d.sparren[1].anzahl);
pruefe(2, "Schifter", 40, d.sparren[2].anzahl);
pruefe(2, "Länge Normalsparren in m", 5.20, d.sparren[0].von);
pruefe(2, "Länge Gratsparren in m", 6.87, d.sparren[1].von);
pruefe(2, "Pfetten", 9, d.pfettenAnzahl);
pruefe(2, "Pfosten", 13, d.pfostenAnzahl);

// Test 3: Zeltdach
d = dachBerechnen({ ...standard, dachform: "zeltdach", laenge: 6, breite: 6, neigung: 25, ortgang: 0 });
pruefe(3, "Sparren gesamt", 40, d.sparrenAnzahl);
pruefe(3, "Länge Gratsparren in m", 5.21, d.sparren[1].von);
pruefe(3, "Pfetten", 4, d.pfettenAnzahl);
pruefe(3, "Pfosten", 1, d.pfostenAnzahl);

// Test 4: Falsche Eingaben werden erkannt
const falsch = eingabenPruefen({ ...standard, laenge: zahlLesen(""), breite: zahlLesen("-8"), neigung: zahlLesen("95") });
pruefe(4, "Gemeldete Felder", "laenge, breite, neigung", falsch.map(f => f.feld).join(", "));
pruefe(4, "Dezimalkomma 10,5", 10.5, zahlLesen("10,5"));

// Test 5: Abstand geht genau auf (4,2 m ÷ 0,7 m = 6 Felder, nicht 7)
d = dachBerechnen({ ...standard, laenge: 3.6, sparrenabstand: 0.7 });
pruefe(5, "Sparren", 14, d.sparrenAnzahl);
pruefe(5, "Tatsächlicher Abstand in m", 0.7, d.sparrenAbstandIst);

// Test 6: Pultdach
d = dachBerechnen({ ...standard, dachform: "pultdach", laenge: 6, breite: 5, neigung: 10, traufe: 0.4 });
pruefe(6, "Sparren", 10, d.sparrenAnzahl);
pruefe(6, "Sparrenlänge in m", 5.89, d.sparrenLaenge);
pruefe(6, "Pfetten", 3, d.pfettenAnzahl);
pruefe(6, "Pfosten", 6, d.pfostenAnzahl);
pruefe(6, "Firsthöhe in m", 0.88, d.firsthoehe);

// Test 7: Vorbemessung der Sparren nach Eurocode
const ort = { ...standard, neigung: 30, stuetzweite: 5, schneezone: "2", windzone: "2", gelaendehoehe: 300 };
let p = sparrenBemessen(ort, dachBerechnen(ort));
pruefe(7, "Schneelast am Boden in kN/m²", 0.89, p.schnee.sk);
pruefe(7, "Winddruck in kN/m²", 0.455, p.wind.w);
pruefe(7, "Querschnitt in mm", "80 x 200", `${p.b} x ${p.h}`);
pruefe(7, "Bemessungslast in kN/m", 1.748, p.biegung.q);
pruefe(7, "Biegemoment in kNm", 4.66, p.biegung.M);
pruefe(7, "Ausnutzung Biegung", 0.728, p.ausnutzung.biegung);
pruefe(7, "Ausnutzung Schub", 0.402, p.ausnutzung.schub);
pruefe(7, "Ausnutzung Durchbiegung Anfang", 0.805, p.ausnutzung.anfang);
pruefe(7, "Ausnutzung Durchbiegung aus Eigenlast mit Kriechen", 0.727, p.ausnutzung.dauer);
pruefe(7, "Ausnutzung Durchbiegung Ende", 0.752, p.ausnutzung.ende);
pruefe(7, "Nächstkleinerer Querschnitt 80 x 180 passt", false, querschnittPruefen(ort, dachBerechnen(ort), 80, 180).passt);

// Test 8: Grenzfälle der Vorbemessung
pruefe(8, "Schneelast bei 60° in kN/m²", 0, schneelast({ ...ort, neigung: 60 }).s);
pruefe(8, "Schneelast bei 60° mit Schneefang", 0.712, schneelast({ ...ort, neigung: 60, schneefang: true }).s);
const schwer = { ...ort, neigung: 15, stuetzweite: 6, breite: 11.5, sparrenabstand: 1.2, schneezone: "3", gelaendehoehe: 800 };
pruefe(8, "Zu große Last: ein Querschnitt passt", false, sparrenBemessen(schwer, dachBerechnen(schwer)).passt);

// Test 9: Isometrie
const bildpunkt = isoPunkt(2, 1, 3);
pruefe(9, "Bildpunkt von (2, 1, 3): waagerecht", 0.866, bildpunkt.x);
pruefe(9, "Bildpunkt von (2, 1, 3): senkrecht", -1.5, bildpunkt.y);
const gedreht = drehen(1, 0, 90), ganzeRunde = drehen(3, 2, 360);
pruefe(9, "(1, 0) um 90° gedreht: x", 0, gedreht[0]);
pruefe(9, "(1, 0) um 90° gedreht: y", 1, gedreht[1]);
pruefe(9, "(3, 2) um 360° gedreht: x", 3, ganzeRunde[0]);
pruefe(9, "(3, 2) um 360° gedreht: y", 2, ganzeRunde[1]);
d = dachBerechnen(standard);
pruefe(9, "Satteldach: Höhe am First in m", 2.80, dachhoehe(standard, d, 5, 4.5));
pruefe(9, "Satteldach: Höhe über der Wand in m", 0, dachhoehe(standard, d, 5, 0.5));
const walm = { ...standard, dachform: "walmdach", laenge: 12, neigung: 30, ortgang: 0 };
pruefe(9, "Walmdach: Höhe an der Dachecke in m", -0.289, dachhoehe(walm, dachBerechnen(walm), 0, 0));

// Bauteile in einer Zeichnung zählen und mit dem Ergebnis vergleichen
function zeichnungStimmt(id, d) {
  const zaehle = art => document.querySelectorAll(`#${id} .${art}`).length;
  return zaehle("pfosten") === d.pfostenAnzahl && zaehle("sparren") === d.sparrenAnzahl && zaehle("pfette") === d.pfettenAnzahl;
}

// Test 9, zweiter Teil: vier Dachformen in 24 Drehungen zu je 15 Grad
let falscheAnsichten = 0;
for (const dachform of ["satteldach", "pultdach", "walmdach", "zeltdach"]) {
  const haus = { ...standard, dachform, laenge: dachform === "zeltdach" ? 8 : 13, ortgang: dachform === "satteldach" || dachform === "pultdach" ? 0.3 : 0 };
  isometrieZeichnen(haus, dachBerechnen(haus));
  for (let i = 0; i < 24; i++) {
    ansichtDrehen(15);
    if (!zeichnungStimmt("isometrie", dachBerechnen(haus))) falscheAnsichten++;
  }
}
pruefe(9, "Ansichten mit falscher Bauteilzahl (von 96)", 0, falscheAnsichten);

// Test 10: Punkte aus der unabhängigen Prüfung
const schwererAufbau = { ...standard, stuetzweite: 5, dachlast: 1.2 };
p = sparrenBemessen(schwererAufbau, dachBerechnen(schwererAufbau));
pruefe(10, "Schwerer Dachaufbau: Querschnitt in mm", "80 x 220", `${p.b} x ${p.h}`);
const kleiner = querschnittPruefen(schwererAufbau, dachBerechnen(schwererAufbau), 80, 200);
pruefe(10, "8/20: Durchbiegung aus Eigenlast mit Kriechen in mm", 18.156, kleiner.wNet);
pruefe(10, "8/20: erlaubt sind l/300 in mm", 16.277, kleiner.grenzeNet);
pruefe(10, "Winddruck bei 5° in kN/m²", 0.1, windlast({ ...standard, neigung: 5 }).w);
pruefe(10, "Gebäudehöhe bei 20 m Breite und 60° in m", 19.821, dachBerechnen({ ...standard, breite: 20, neigung: 60 }).gebaeudehoehe);
pruefe(10, "Zeltdach ohne Breite: gemeldete Felder", "breite",
  eingabenPruefen({ ...standard, dachform: "zeltdach", laenge: NaN, breite: NaN }).map(f => f.feld).join(", "));
pruefe(10, "Walmdach 8,01 m x 8 m: gemeldete Felder", "laenge",
  eingabenPruefen({ ...standard, dachform: "walmdach", laenge: 8.01 }).map(f => f.feld).join(", "));

// Test 11: 3000 zufällige Dächer. Der Startwert ist fest, deshalb sind es bei jedem Start dieselben.
let zufallszahl = 1;
function zufall() {
  zufallszahl = zufallszahl * 48271 % 2147483647;
  return zufallszahl / 2147483647;
}
let daecher = 0, abstandZuGross = 0, falscheDraufsicht = 0;
while (daecher < 3000) {
  const e = { dachform: ["satteldach", "pultdach", "walmdach", "zeltdach"][daecher % 4] };
  for (const feld in EINGABEN) {
    const regel = EINGABEN[feld];
    e[feld] = Math.round((regel.min + zufall() * (regel.max - regel.min)) * 100) / 100;
  }
  if (e.dachform === "zeltdach") e.laenge = e.breite;
  if (e.dachform === "walmdach" || e.dachform === "zeltdach") e.ortgang = 0;
  if (eingabenPruefen(e).length > 0) continue;         // ungültige Mischung, neu würfeln
  daecher++;
  const dach = dachBerechnen(e);
  if (dach.sparrenAbstandIst > e.sparrenabstand + 0.0001 || dach.pfostenAbstandIst > e.pfostenabstand + 0.0001 ||
      dach.schraegeLaenge / dach.stuetzFelder > e.stuetzweite + 0.0001) abstandZuGross++;
  draufsichtZeichnen(e, dach);
  if (!zeichnungStimmt("draufsicht", dach)) falscheDraufsicht++;
}
pruefe(11, "Dächer mit zu großem Abstand (von 3000)", 0, abstandZuGross);
pruefe(11, "Dächer mit falscher Draufsicht (von 3000)", 0, falscheDraufsicht);

// Test 12: Lage der Mittelpfette selbst festlegen
const mitLage = { ...standard, mittelpfette: 2.5 };
d = dachBerechnen(mitLage);
pruefe(12, "Längstes Sparrenfeld in m", 3.052, d.laengstesFeld);
pruefe(12, "Höhe der Mittelpfette in m", 1.751, d.mittelpfetten[0].hoehe);
pruefe(12, "Pfetten", 5, d.pfettenAnzahl);
pruefe(12, "Mittelpfette bei 3,8 m: gemeldete Felder", "mittelpfette", eingabenPruefen({ ...standard, mittelpfette: 3.8 }).map(f => f.feld).join(", "));
pruefe(12, "Leeres Feld: Mittelpfette in der Mitte in m", 2, dachBerechnen({ ...standard, mittelpfette: null }).mittelpfetten[0].abstand);

// Test 13: Ringbalken und Drempelstützen
const geschoss = {
  drempel: 1.2, wanddicke: 30, stuetzenabstand: 4, wandwichte: 18, beton: "C25/30", ringGiebel: false,
  oeffnungen: [{ ort: "giebel1", breite: 2.01, hoehe: 1.26, bruestung: 0.9, abstand: 1.8 },
               { ort: "innen", breite: 0.885, hoehe: 2.01, dicke: 11.5, anzahl: 4 }]
};
let r = dachgeschossBerechnen(mitLage, d, geschoss);
pruefe(13, "Waagerechte Bemessungslast in kN/m", 1.965, r.wd);
pruefe(13, "Drempelstützen", 8, r.stuetze.anzahl);
pruefe(13, "Moment Ringbalken in kNm", 2.730, r.ring.biegung.M);
pruefe(13, "Moment Drempelstütze in kNm", 7.862, r.stuetze.biegung.M);
pruefe(13, "Nötige Bewehrung Drempelstütze in cm²", 0.769, r.stuetze.biegung.asStatik);
pruefe(13, "Mindestbewehrung Drempelstütze in cm²", 0.903, r.stuetze.biegung.asMin);
pruefe(13, "Beton Ringbalken in m³", 1.236, r.ring.volumen);
pruefe(13, "Beton Drempelstützen in m³", 0.6, r.stuetze.volumen);

// Test 14: Stürze
const sturz = r.stuerze[0];
pruefe(14, "Dachlast in kN/m²", 2.693, r.last.qd);
pruefe(14, "Pfetten über dem Fenster in kN", 30.397, sturz.balken.P);
pruefe(14, "Sturzhöhe in m", 0.25, sturz.balken.h);
pruefe(14, "Moment in kNm", 26.858, sturz.balken.biegung.M);
pruefe(14, "Nötige Bewehrung in cm²", 3.600, sturz.balken.biegung.asStatik);
pruefe(14, "Sturz passt unter die Dachschräge", false, sturz.unterDach);
pruefe(14, "Innentüren: Beton für 4 Stürze in m³", 0.118, r.stuerze[1].volumen);

// Test 15: Falsche Eingaben im Dachgeschoss
pruefe(15, "Anzahl der Meldungen", 2, dachgeschossPruefen(mitLage, { ...geschoss, drempel: NaN,
  oeffnungen: [{ ort: "giebel1", breite: 2, hoehe: 1, bruestung: 0, abstand: 7 }] }).length);
pruefe(15, "Ringbalken im Giebel wird vom Fenster durchschnitten", true,
  dachgeschossBerechnen(mitLage, d, { ...geschoss, ringGiebel: true }).ring.unterbrochen);

// Test 16: Decke, Unterzüge und Stützen
const geschossplan = {
  hoeheOG: 2.8, hoeheEG: 3, stuetzenabstand: 4, deckeMin: 18, ausbau: 1.5, nutzlast: 1.5, trennwand: 0.8, innenwand: 24,
  treppeLaenge: 4, treppeBreite: 2.2, bodenplatte: 20, gruendung: 1, sohlwiderstand: 200,
  streifenBreite: null, mitteBreite: null, mitteHoehe: null, mitteStreifen: false,
  oeffnungen: [{ geschoss: "OG", ort: "aussen", breite: 1.51, oberkante: 2.16, dicke: 30, anzahl: 4 }]
};
const g = geschosseBerechnen(mitLage, d, geschoss, r, geschossplan);
pruefe(16, "Deckendicke in m", 0.2, g.og.decke.h);
pruefe(16, "Deckenlast in kN/m²", 12.225, g.og.decke.p);
pruefe(16, "Mittelpfosten auf der Decke in kN", 44.881, g.PMittel);
pruefe(16, "Moment der Decke über der Mitte in kNm/m", 40.991, g.og.decke.MStuetze);
pruefe(16, "Moment der Decke im Feld in kNm/m", 31.694, g.og.decke.MFeld);
pruefe(16, "Moment Unterzug außen, OG in kNm", 57.059, g.og.aussen.biegung.M);
pruefe(16, "Moment Unterzug Mitte, OG in kNm", 89.818, g.og.mitte.biegung.M);
pruefe(16, "Höhe Unterzug Mitte in m", 0.35, g.og.mitte.h);
pruefe(16, "Stütze außen, EG in kN", 411.079, g.eg.stuetzeAussen.N);
pruefe(16, "Stütze Mitte, EG in kN", 703.368, g.eg.stuetzeMitte.N);
pruefe(16, "Stütze Mitte, EG: Breite in m", 0.3, g.eg.stuetzeMitte.b);
pruefe(16, "Stütze Mitte, EG: Tragfähigkeit in kN", 984.099, g.eg.stuetzeMitte.NRd);

// Test 17: Gründung
pruefe(17, "Breite Streifen unter Traufwänden in m", 0.9, g.fundamente.traufe.b);
pruefe(17, "Last auf Streifen unter Giebelwänden in kN/m", 102.431, g.fundamente.giebel.q);
pruefe(17, "Breite Streifen unter Giebelwänden in m", 0.6, g.fundamente.giebel.b);
pruefe(17, "Seite Einzelfundament in m", 2.2, g.fundamente.mitte.b);
const eigeneMasse = geschosseBerechnen(mitLage, d, geschoss, r, { ...geschossplan, streifenBreite: 50, mitteStreifen: true, mitteBreite: 150, mitteHoehe: 50 }).fundamente;
pruefe(17, "Eigene Maße: nötig unter Traufwänden in kN/m²", 317.388, eigeneMasse.traufe.noetig);
pruefe(17, "Eigene Maße: nötig in der Mitte in kN/m²", 169.213, eigeneMasse.mitte.noetig);
pruefe(17, "Eigene Maße reichen bei 200 kN/m²", false, eigeneMasse.passt);

// Test 18: Pfetten und Pfosten
const holz = holzBerechnen(mitLage, d, r);
const mittelpfette = holz.find(t => t.name === "Mittelpfetten"), mittelpfosten = holz.find(t => t.name === "Mittelpfosten");
pruefe(18, "Mittelpfette in mm", "160 x 200", `${mittelpfette.b} x ${mittelpfette.h}`);
pruefe(18, "Moment Mittelpfette in kNm", 15.335, mittelpfette.M);
pruefe(18, "Ausnutzung Mittelpfette (Durchbiegung Anfang)", 0.966, mittelpfette.ausnutzung);
pruefe(18, "Mittelpfosten in mm", 140, mittelpfosten.b);
pruefe(18, "Ausnutzung Mittelpfosten (Druck quer zur Faser)", 0.949, mittelpfosten.ausnutzung);

// Test 19: Mengen
const beton = betonmengen(mitLage, geschoss, r, geschossplan, g), gruppen = gruppensummen(beton);
pruefe(19, "Decken in m³", 30.676, gruppen.Decken);
pruefe(19, "Unterzüge in m³", 2.163, gruppen["Unterzüge"]);
pruefe(19, "Stützen in m³", 4.687, gruppen["Stützen"]);
pruefe(19, "Bodenplatte in m³", 17.098, gruppen.Bodenplatte);
pruefe(19, "Fundamente in m³", 41.44, gruppen.Fundamente);
pruefe(19, "Sparren in m³", 2.109, holz[0].volumen);

// Test 20: Falsche Eingaben im Bereich OG und EG
pruefe(20, "Leere Nutzlast und zu breite Treppe: Meldungen", 2,
  geschossePruefen(mitLage, { ...geschossplan, nutzlast: NaN, treppeBreite: 4.5 }).length);

document.getElementById("summe").textContent = `${bestanden} von ${gesamt} Prüfungen bestanden.`;
