// Berechnung für den Bereich Dachgeschoss: Ringbalken, Drempelstützen und Stürze.
// Gilt für das Satteldach. Maße und Lasten kommen aus dem Bereich Dach (e = Eingaben, d = Ergebnis).

const EINGABEN_DG = {
  drempel:         { name: "Drempelhöhe",                       einheit: "m",     min: 0.4,  max: 2 },
  wanddicke:       { name: "Dicke der Außenwand",               einheit: "cm",    min: 20,   max: 50 },
  stuetzenabstand: { name: "Größter Abstand der Drempelstützen", einheit: "m",    min: 1,    max: 6 },
  wandwichte:      { name: "Gewicht des Mauerwerks",            einheit: "kN/m³", min: 5,    max: 24 }
};
const EINGABEN_OEFFNUNG = {
  breite:   { name: "Breite",             einheit: "m",  min: 0.4, max: 5 },
  hoehe:    { name: "Höhe",               einheit: "m",  min: 0.3, max: 3.5 },
  bruestung:{ name: "Brüstung",           einheit: "m",  min: 0,   max: 3,  nurAussen: true },
  abstand:  { name: "Abstand zur Achse",  einheit: "m",  min: 0,   max: 50, nurAussen: true },
  dicke:    { name: "Wanddicke",          einheit: "cm", min: 11.5, max: 50, nurInnen: true },
  anzahl:   { name: "Anzahl",             einheit: "Stück", min: 1, max: 50, nurInnen: true }
};

const AUFLAGER = 0.2;                                      // Annahme: Der Sturz liegt auf jeder Seite 20 cm auf
const STURZHOEHEN = [0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6];
const TAN60 = Math.sqrt(3);

// Außendruck +0,8 und Innensog 0,3 zusammen. Quelle: DIN EN 1991-1-4, Tabelle 7.1 mit NA und 7.2.9
const WINDBEIWERT_WAND = 0.8 + 0.3;
// Druck auf die Dachfläche. Mit 0,7 ist auch der Sog auf der anderen Dachseite abgedeckt, weil sich beide Seiten die Last teilen.
const WINDBEIWERT_DACH = 0.7;

// Prüft eine Zahl gegen ihren erlaubten Bereich. Ergebnis: Fehlertext oder null.
function zahlPruefen(wert, regel, vorsatz = "") {
  const zahl = x => String(x).replace(".", ",");
  if (Number.isFinite(wert) && wert >= regel.min && wert <= regel.max) return null;
  return `${vorsatz}${regel.name}: Erlaubt sind ${zahl(regel.min)} bis ${zahl(regel.max)} ${regel.einheit}.`;
}

function dachgeschossPruefen(e, dg) {
  const fehler = [];
  for (const feld in EINGABEN_DG) fehler.push(zahlPruefen(dg[feld], EINGABEN_DG[feld]));
  dg.oeffnungen.forEach((o, i) => {
    for (const feld in EINGABEN_OEFFNUNG) {
      const regel = EINGABEN_OEFFNUNG[feld];
      if (o.ort === "innen" ? regel.nurAussen : regel.nurInnen) continue;
      fehler.push(zahlPruefen(o[feld], regel, `Öffnung ${i + 1}, `));
    }
    if (o.ort === "innen" && !Number.isInteger(o.anzahl)) fehler.push(`Öffnung ${i + 1}: Die Anzahl muss eine ganze Zahl sein.`);
    if (o.ort !== "innen" && o.abstand + o.breite > e.breite) fehler.push(`Öffnung ${i + 1} ist breiter als der Rest der Giebelwand.`);
  });
  return fehler.filter(f => f !== null);
}

// Lasten aus dem Dach auf einen m² Grundfläche. Alle Lasten wirken voll zusammen, das liegt auf der sicheren Seite.
function dachlastBerechnen(e, d) {
  const sparren = sparrenBemessen(e, d);
  const cos = Math.cos(e.neigung * Math.PI / 180);
  const g = (e.dachlast + sparren.b * sparren.h / 1e6 * HOLZ.wichte / d.sparrenAbstandIst) / cos;
  const s = sparren.schnee.s, w = sparren.wind.w;
  return { g, s, w, qd: 1.35 * g + 1.5 * (s + w) };        // DIN EN 1990 mit NA
}

// Pfetten, die auf der Giebelwand aufliegen, mit ihrer Bemessungslast P in kN.
function pfettenAufGiebel(e, d, last, drempel) {
  // Eine einzelne Mittelpfette bekommt höchstens die ganze Dachseite. Liegt sie weit unten, wirkt der Sparren
  // wie eine Wippe: Ohne Stütze am First ist die Last dann G² ÷ (2 × c).
  const G = d.grundmass;
  const breiteMittel = d.mittelpfetten.length === 1 ? Math.max(G, G ** 2 / (2 * d.mittelpfetten[0].abstand)) : G;
  const letztes = d.mittelpfetten.length ? d.mittelpfetten[d.mittelpfetten.length - 1].abstand : 0;

  // Die Pfette trägt bis zur Mitte des ersten Felds und dazu den Überstand als Kragarm.
  const l = d.pfostenAbstandIst, u = e.ortgang;
  const laenge = l / 2 + u + u ** 2 / (2 * l);
  const kraft = lastbreite => (last.qd * lastbreite + 1.35 * 0.2) * laenge;     // 0,2 kN/m: Gewicht der Pfette, Annahme

  // Zur Firstpfette tragen beide Dachseiten je das halbe oberste Sparrenfeld bei.
  const pfetten = [{ name: "Firstpfette", x: G, z: drempel + d.firsthoehe, P: kraft(G - letztes) }];
  for (const p of d.mittelpfetten) {
    for (const x of [p.abstand, e.breite - p.abstand]) {
      pfetten.push({ name: "Mittelpfette", x, z: drempel + p.hoehe, P: kraft(breiteMittel) });
    }
  }
  return { pfetten, laenge, breiteMittel };
}

// Bemisst den Sturz über einer Öffnung.
function sturzBerechnen(e, d, dg, o, pfetten) {
  const innen = o.ort === "innen";
  const b = (innen ? o.dicke : dg.wanddicke) / 100;
  const l = o.breite + AUFLAGER;                           // Stützweite: bis zur Mitte der beiden Auflager
  // Über dem Sturz bildet das Mauerwerk ein Gewölbe. Es lastet nur das Dreieck unter 60°. Quelle: DIN EN 1996-1-1 und Fachliteratur
  // Gerechnet wird mit der vollen Dreieckshöhe über die ganze Länge, das ist mehr als das Dreieck.
  const mauerhoehe = l / 2 * TAN60;
  const q = 1.35 * dg.wandwichte * b * mauerhoehe;

  // Lasten von Pfetten breiten sich im Mauerwerk unter 60° aus. Trifft das den Sturz, zählt die ganze Last.
  const oben = innen ? 0 : o.bruestung + o.hoehe;
  const darueber = innen ? [] : pfetten.filter(p => {
    const reichweite = Math.max(0, p.z - oben) / TAN60 + AUFLAGER / 2;
    return p.z > oben && p.x > o.abstand - reichweite && p.x < o.abstand + o.breite + reichweite;
  });
  const P = darueber.reduce((summe, p) => summe + p.P, 0);
  const balken = balkenBemessen({ l, b, q, P, durchlauf: false, rand: innen ? RAND.innen : RAND.aussen,
                                  beton: dg.beton, hoehen: STURZHOEHEN });

  // Passt der Sturz unter die Dachschräge? Entscheidend ist sein Ende, das näher an der Traufe liegt.
  const rand = innen ? 0 : Math.min(o.abstand, e.breite - o.abstand - o.breite) - AUFLAGER;
  const dachhoehe = dg.drempel + rand * Math.tan(e.neigung * Math.PI / 180);
  const anzahl = innen ? o.anzahl : 1, laenge = o.breite + 2 * AUFLAGER;
  return { o, balken, mauerhoehe, darueber, oben, dachhoehe, anzahl, laenge,
           unterDach: innen || oben + balken.h <= dachhoehe + 0.000001,
           volumen: anzahl * laenge * b * balken.h };
}

function dachgeschossBerechnen(e, d, dg) {
  const t = dg.wanddicke / 100;
  const last = dachlastBerechnen(e, d);

  // Waagerechte Windlast auf 1 m Ringbalken: Wind auf eine Dachseite und auf die obere Hälfte der Drempelwand
  const qp = WINDDRUCK[e.windzone];
  const windDach = WINDBEIWERT_DACH * qp * d.firsthoehe;
  const windWand = WINDBEIWERT_WAND * qp * dg.drempel / 2;
  const wd = 1.5 * (windDach + windWand);

  // Drempelstützen stehen an beiden Traufseiten, auch an den Ecken.
  const felder = felderZaehlen(e.laenge, dg.stuetzenabstand);
  const abstand = e.laenge / felder, anzahl = 2 * (felder + 1);

  // Ringbalken: liegt auf der Wand und trägt waagerecht von Stütze zu Stütze. Seine Höhe ist deshalb hier die Breite.
  let ring = null;
  for (const h of [0.2, 0.25, 0.3, 0.4]) {
    const m = biegung(wd * abstand ** 2 / 8, h, t, RAND.aussen, dg.beton);
    const v = querkraft(0.625 * wd * abstand, h, t, RAND.aussen, dg.beton);
    const staebe = m.passt ? staebeWaehlen(m.as, h, RAND.aussen) : null;
    ring = { b: t, h, biegung: m, querkraft: v, staebe, passt: m.passt && v.passt && staebe !== null };
    if (ring.passt) break;
  }
  // Rundum zählen die Achsmaße. Nur an den Traufseiten reicht er bis zur Außenkante der Ecken.
  ring.laenge = dg.ringGiebel ? 2 * (e.laenge + e.breite) : 2 * (e.laenge + t);
  // Eine Öffnung im Giebel darf den umlaufenden Ringbalken nicht durchschneiden.
  ring.unterbrochen = dg.ringGiebel && dg.oeffnungen.some(o =>
    o.ort !== "innen" && o.bruestung < dg.drempel && o.bruestung + o.hoehe > dg.drempel - ring.h);
  ring.volumen = ring.laenge * ring.b * ring.h;

  // Drempelstütze: unten in der Decke eingespannt, oben drückt der Ringbalken waagerecht.
  const kraft = wd * abstand;
  let stuetze = null;
  for (const b of [0.25, 0.3, 0.35, 0.4, 0.5]) {           // mindestens 20 cm nach DIN EN 1992-1-1/NA, 9.5.1
    const m = biegung(kraft * dg.drempel, b, t, RAND.aussen, dg.beton);
    const v = querkraft(kraft, b, t, RAND.aussen, dg.beton);
    const staebe = m.passt ? staebeWaehlen(m.as, b, RAND.aussen, 12) : null;   // Stützen: mindestens Ø 12 mm, NA 9.5.2
    v.abstand = Math.min(v.abstand, 0.14);                 // Bügel in Stützen: höchstens 12 × Stabdurchmesser, 9.5.3
    stuetze = { b, t, biegung: m, querkraft: v, staebe, passt: m.passt && v.passt && staebe !== null };
    if (stuetze.passt) break;
  }
  stuetze.hoehe = dg.drempel - ring.h;                     // darüber liegt der Ringbalken
  stuetze.anzahl = anzahl;
  stuetze.volumen = anzahl * stuetze.b * t * stuetze.hoehe;

  const giebel = pfettenAufGiebel(e, d, last, dg.drempel);
  const stuerze = dg.oeffnungen.map(o => sturzBerechnen(e, d, dg, o, giebel.pfetten));
  return { last, qp, windDach, windWand, wd, felder, abstand, kraft, ring, stuetze, giebel, stuerze,
           sturzVolumen: stuerze.reduce((summe, s) => summe + s.volumen, 0) };
}
