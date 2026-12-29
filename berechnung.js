// Berechnung für den Bereich Dach: Satteldach, Pultdach, Walmdach und Zeltdach als Pfettendach.
// Hier wird nur gerechnet. Anzeige und Zeichnung stehen in oberflaeche.js.

// Erlaubter Bereich für jede Eingabe.
const EINGABEN = {
  laenge:        { name: "Gebäudelänge",              einheit: "m", min: 2,   max: 50 },
  breite:        { name: "Gebäudebreite",             einheit: "m", min: 2,   max: 20 },
  neigung:       { name: "Dachneigung",               einheit: "°", min: 5,   max: 60 },
  traufe:        { name: "Überstand Traufe",          einheit: "m", min: 0,   max: 1.5 },
  ortgang:       { name: "Überstand Giebel",          einheit: "m", min: 0,   max: 1.5 },
  sparrenabstand:{ name: "Größter Sparrenabstand",    einheit: "m", min: 0.4, max: 1.2 },
  pfostenabstand:{ name: "Größter Pfostenabstand",    einheit: "m", min: 1,   max: 6 },
  stuetzweite:   { name: "Größte Sparren-Stützweite", einheit: "m", min: 2,   max: 6 },
  wandhoehe:     { name: "Wandhöhe",                  einheit: "m", min: 1,   max: 10 },
  gelaendehoehe: { name: "Geländehöhe",               einheit: "m", min: 0,   max: 800 },
  dachlast:      { name: "Eigenlast Dachaufbau",      einheit: "kN/m²", min: 0.2, max: 2 }
};

// Annahme: Ein Walmdach braucht mindestens so viel First in m, sonst ist es praktisch ein Zeltdach.
const KUERZESTER_FIRST = 0.5;

// Macht aus dem Text "10,5" die Zahl 10.5. Alles, was keine Zahl ist, ergibt NaN.
function zahlLesen(text) {
  const sauber = String(text).trim().replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(sauber) ? Number(sauber) : NaN;
}

// Prüft alle Eingaben. Ergebnis: Liste mit Fehlern, leer wenn alles stimmt.
function eingabenPruefen(e) {
  const fehler = [];
  for (const feld in EINGABEN) {
    // Beim Zeltdach gibt es kein Feld für die Länge, sie ist gleich der Breite.
    if (feld === "laenge" && e.dachform === "zeltdach") continue;
    const regel = EINGABEN[feld];
    const bereich = `${String(regel.min).replace(".", ",")} bis ${String(regel.max).replace(".", ",")} ${regel.einheit}`;
    if (!Number.isFinite(e[feld])) {
      fehler.push({ feld, text: `${regel.name}: Bitte eine Zahl eingeben (${bereich}).` });
    } else if (e[feld] < regel.min || e[feld] > regel.max) {
      fehler.push({ feld, text: `${regel.name}: Erlaubt sind ${bereich}.` });
    }
  }
  if (fehler.length === 0 && e.dachform === "walmdach" && e.laenge - e.breite < KUERZESTER_FIRST - 0.000001) {
    fehler.push({ feld: "laenge", text: "Beim Walmdach muss die Länge mindestens 0,5 m größer als die Breite sein, sonst bleibt kaum First übrig. Für ein quadratisches Gebäude passt das Zeltdach." });
  }
  if (fehler.length === 0 && mittelpfetteVorgegeben(e)) fehler.push(...mittelpfettePruefen(e));
  return fehler;
}

// Beim Satteldach darf man die Lage der Mittelpfette selbst festlegen (waagerecht ab der Achse der Außenwand).
// Ist das Feld leer, steht dort null, und das Programm verteilt die Mittelpfetten gleichmäßig.
function mittelpfetteVorgegeben(e) {
  return e.dachform === "satteldach" && e.mittelpfette !== null && e.mittelpfette !== undefined;
}
function mittelpfettePruefen(e) {
  const groesstes = e.breite / 2 - 0.5;
  if (!(e.mittelpfette >= 0.5 && e.mittelpfette <= groesstes)) {
    return [{ feld: "mittelpfette", text: `Lage der Mittelpfette: Erlaubt sind 0,5 bis ${groesstes.toFixed(2).replace(".", ",")} m, oder das Feld bleibt leer.` }];
  }
  const laengstes = Math.max(e.mittelpfette, e.breite / 2 - e.mittelpfette) / Math.cos(e.neigung * Math.PI / 180);
  if (laengstes > e.stuetzweite + 0.000001) {
    return [{ feld: "mittelpfette", text: `Mit dieser Lage der Mittelpfette spannt der Sparren ${laengstes.toFixed(2).replace(".", ",")} m weit. Das ist mehr als die größte Stützweite.` }];
  }
  return [];
}

// Wie viele Felder braucht man, damit kein Feld größer als "groesstes" wird?
// Es wird immer aufgerundet. Die winzige Zahl fängt Rundungsfehler des Computers ab:
// Er rechnet zum Beispiel (3,6 + 2 × 0,3) / 0,7 = 6,000000000000001 statt genau 6
// und würde sonst auf 7 aufrunden.
function felderZaehlen(strecke, groesstes) {
  return Math.ceil(strecke / groesstes - 0.000001);
}

// Ein Bauteil in der Ergebnisliste. "von" und "bis" sind die kürzeste und die längste Länge.
function teil(name, anzahl, von, bis = von) {
  return { name, anzahl, von, bis };
}

// Zählt alle Bauteile einer Liste zusammen.
function summe(teile) {
  return teile.reduce((zwischensumme, t) => zwischensumme + t.anzahl, 0);
}

// Wählt den passenden Rechenweg für die Dachform.
function dachBerechnen(e) {
  const g = grundlagenBerechnen(e);
  const hatGiebel = e.dachform === "satteldach" || e.dachform === "pultdach";
  const d = hatGiebel ? giebeldachBerechnen(e, g) : walmdachBerechnen(e, g);
  return {
    ...g, ...d,
    pfostenAnzahl: summe(d.pfosten),
    sparrenAnzahl: summe(d.sparren),
    pfettenAnzahl: summe(d.pfetten)
  };
}

// Was für alle Dachformen gleich ist: der Querschnitt.
function grundlagenBerechnen(e) {
  const winkel = e.neigung * Math.PI / 180;      // Grad in Bogenmaß
  const istPultdach = e.dachform === "pultdach";

  // Grundmaß: waagerechte Strecke von der unteren Wand bis zum First.
  // Beim Pultdach ist das die ganze Breite, sonst die halbe.
  const grundmass = istPultdach ? e.breite : e.breite / 2;
  // Das Pultdach steht unten und oben über, die anderen Dächer je Seite nur unten.
  const ueberstaende = istPultdach ? 2 * e.traufe : e.traufe;
  const schraegeLaenge = grundmass / Math.cos(winkel);
  const vorgegeben = mittelpfetteVorgegeben(e);
  const stuetzFelder = vorgegeben ? 2 : felderZaehlen(schraegeLaenge, e.stuetzweite);

  // Mittelpfetten teilen zu lange Sparren. "abstand" ist waagerecht von der Wand gemessen.
  const mittelpfetten = [];
  for (let i = 1; i < stuetzFelder; i++) {
    const abstand = vorgegeben ? e.mittelpfette : grundmass * i / stuetzFelder;
    mittelpfetten.push({ abstand, hoehe: abstand * Math.tan(winkel) });
  }

  // Längstes Sparrenfeld entlang der Schräge, dafür wird der Sparren bemessen.
  const laengstesFeld = vorgegeben
    ? Math.max(e.mittelpfette, grundmass - e.mittelpfette) / Math.cos(winkel)
    : schraegeLaenge / stuetzFelder;

  // Höchster Punkt über dem Boden. Beim Pultdach steigt der Überstand an der hohen Seite noch weiter.
  const firsthoehe = grundmass * Math.tan(winkel);
  const gebaeudehoehe = e.wandhoehe + firsthoehe + (istPultdach ? e.traufe * Math.tan(winkel) : 0);

  return {
    grundmass, ueberstaende, schraegeLaenge, stuetzFelder, laengstesFeld, mittelpfetten, firsthoehe, gebaeudehoehe,
    sparrenLaenge: (grundmass + ueberstaende) / Math.cos(winkel)
  };
}

// Satteldach (zwei geneigte Seiten) und Pultdach (eine geneigte Seite). An den Enden stehen Giebelwände.
function giebeldachBerechnen(e, g) {
  const seiten = e.dachform === "pultdach" ? 1 : 2;
  const dachlaenge = e.laenge + 2 * e.ortgang;   // Dach steht an beiden Giebeln über

  // Abstände zählen, dann +1, weil am Anfang und am Ende ein Sparren liegt.
  const sparrenFelder = felderZaehlen(dachlaenge, e.sparrenabstand);
  const sparrenJeSeite = sparrenFelder + 1;
  const pfostenFelder = felderZaehlen(e.laenge, e.pfostenabstand);
  const pfostenJePfette = pfostenFelder + 1;

  const pfosten = [teil("Firstpfosten", pfostenJePfette, g.firsthoehe)];
  const pfetten = [teil("Firstpfette", 1, dachlaenge), teil(seiten === 1 ? "Fußpfette" : "Fußpfetten", seiten, dachlaenge)];
  for (const p of g.mittelpfetten) {
    pfosten.push(teil("Mittelpfosten", seiten * pfostenJePfette, p.hoehe));
    pfetten.push(teil(seiten === 1 ? "Mittelpfette" : "Mittelpfetten", seiten, dachlaenge));
  }

  return {
    seiten, dachlaenge, sparrenFelder, sparrenJeSeite, pfostenFelder, pfostenJePfette,
    pfosten, pfetten,
    sparren: [teil("Sparren", seiten * sparrenJeSeite, g.sparrenLaenge)],
    sparrenAbstandIst: dachlaenge / sparrenFelder,
    pfostenAbstandIst: e.laenge / pfostenFelder
  };
}

// Walmdach: vier Seiten mit gleicher Neigung. Der First ist um die Gebäudebreite kürzer als das Haus.
// Zeltdach: das Gleiche mit Länge = Breite. Der First hat dann die Länge 0, es bleibt nur die Spitze.
function walmdachBerechnen(e, g) {
  const dachlaenge = e.laenge + 2 * e.traufe;
  const firstlaenge = e.laenge - e.breite;

  // Normalsparren gehen von der Traufe bis zum First: an beiden Längsseiten entlang des Firsts,
  // dazu einer in der Mitte jeder Walmseite.
  const firstFelder = felderZaehlen(firstlaenge, e.sparrenabstand);
  const sparrenJeSeite = firstFelder + 1;
  const normalsparren = 2 * sparrenJeSeite + 2;

  // Gratsparren gehen von den vier Ecken zum First. Im Grundriss laufen sie unter 45 Grad.
  // Ihre Länge folgt aus dem Satz des Pythagoras im Raum.
  const eckbreite = g.grundmass + e.traufe;
  const eckhoehe = eckbreite * Math.tan(e.neigung * Math.PI / 180);
  const gratLaenge = Math.sqrt(eckbreite ** 2 + eckbreite ** 2 + eckhoehe ** 2);

  // Schifter enden am Gratsparren und werden zur Ecke hin gleichmäßig kürzer.
  // Links und rechts von jedem der 4 Gratsparren liegt ein Eckbereich, also 8 Stück.
  const eckFelder = felderZaehlen(eckbreite, e.sparrenabstand);
  const schifterJeEcke = eckFelder - 1;
  const sparren = [teil("Normalsparren", normalsparren, g.sparrenLaenge), teil("Gratsparren", 4, gratLaenge)];
  if (schifterJeEcke > 0) {
    sparren.push(teil("Schifter", 8 * schifterJeEcke,
      g.sparrenLaenge / eckFelder, g.sparrenLaenge * schifterJeEcke / eckFelder));
  }

  const pfetten = [];
  if (firstlaenge > 0) pfetten.push(teil("Firstpfette", 1, firstlaenge));
  pfetten.push(teil("Fußpfetten", 4, e.breite, e.laenge));

  const firstPfostenFelder = felderZaehlen(firstlaenge, e.pfostenabstand);
  const pfosten = [teil("Firstpfosten", firstPfostenFelder + 1, g.firsthoehe)];

  // Mittelpfetten bilden einen Ring aus 4 Stück. An jeder Ecke des Rings steht ein gemeinsamer Pfosten,
  // deshalb gibt es im Ring genauso viele Pfosten wie Felder.
  const ringe = g.mittelpfetten.map(p => {
    const lang = e.laenge - 2 * p.abstand, kurz = e.breite - 2 * p.abstand;
    const felderLang = felderZaehlen(lang, e.pfostenabstand), felderKurz = felderZaehlen(kurz, e.pfostenabstand);
    pfetten.push(teil("Mittelpfetten", 4, kurz, lang));
    pfosten.push(teil("Mittelpfosten", 2 * (felderLang + felderKurz), p.hoehe));
    return { ...p, lang, kurz, felderLang, felderKurz };
  });

  return {
    dachlaenge, firstlaenge, firstFelder, sparrenJeSeite, eckbreite, eckFelder, schifterJeEcke,
    firstPfostenFelder, ringe, pfosten, sparren, pfetten,
    sparrenAbstandIst: Math.max(eckbreite / eckFelder, firstFelder > 0 ? firstlaenge / firstFelder : 0),
    pfostenAbstandIst: Math.max(firstPfostenFelder > 0 ? firstlaenge / firstPfostenFelder : 0,
      ...ringe.map(r => Math.max(r.lang / r.felderLang, r.kurz / r.felderKurz)))
  };
}
