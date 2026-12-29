// Vorbemessung von Stahlbeton nach DIN EN 1992-1-1 (Eurocode 2) mit deutschem Nationalen Anhang (NA).
// Einheiten: Längen in m, Kräfte in kN, Momente in kNm, Festigkeiten in N/mm² = MN/m², Bewehrung in cm².

// fck = Druckfestigkeit, fctm = mittlere Zugfestigkeit. Quelle: DIN EN 1992-1-1, Tabelle 3.1
const BETON = {
  "C20/25": { fck: 20, fctm: 2.2 },
  "C25/30": { fck: 25, fctm: 2.6 },
  "C30/37": { fck: 30, fctm: 2.9 }
};
const FYK = 500, FYD = 500 / 1.15;     // Betonstahl B500: Streckgrenze und Bemessungswert in N/mm²
const BETONWICHTE = 25;                // kN/m³ mit Bewehrung, DIN EN 1991-1-1, Tabelle A.1
const BUEGEL = 1.005;                  // cm², zwei Schenkel eines Bügels Ø 8 mm

// Abstand vom Betonrand bis zu den Längsstäben in m: Betondeckung + Bügel Ø 8 mm.
// Außen 4,0 cm (XC4) + 0,8 cm, innen 2,0 cm (XC1) + 0,8 cm, jeweils aufgerundet. Quelle: DIN EN 1992-1-1/NA, 4.4.1
const RAND = { aussen: 0.05, innen: 0.035 };

// Bemessungswert der Betondruckfestigkeit: 0,85 × fck ÷ 1,5. Quelle: DIN EN 1992-1-1/NA, 3.1.6
function fcd(beton) {
  return 0.85 * BETON[beton].fck / 1.5;
}

// Biegebemessung eines Rechtecks b x h. Ergebnis: nötige Bewehrung auf der Zugseite in cm².
// mu ist das bezogene Moment. Über 0,296 bräuchte man Druckbewehrung, das lassen wir nicht zu.
function biegung(M, b, h, rand, beton) {
  const d = h - rand - 0.01;                                       // statische Höhe bis zur Mitte der Stäbe
  const mu = M / 1000 / (b * d ** 2 * fcd(beton));
  if (!(mu <= 0.296)) return { M, d, mu, passt: false };
  const omega = 1 - Math.sqrt(1 - 2 * mu);                         // rechteckiger Spannungsblock
  const asStatik = omega * b * d * fcd(beton) / FYD * 1e4;
  // Mindestbewehrung: Der Stahl muss das Rissmoment aufnehmen. Quelle: DIN EN 1992-1-1/NA, 9.2.1.1
  const asMin = BETON[beton].fctm * b * h ** 2 / 6 / (0.9 * d * FYK) * 1e4;
  return { M, d, mu, asStatik, asMin, as: Math.max(asStatik, asMin), passt: true };
}

// Querkraft eines Rechtecks: Druckstrebe und Bügel. Quelle: DIN EN 1992-1-1/NA, 6.2.3 mit cot θ = 1,2 und ν1 = 0,75
function querkraft(V, b, h, rand, beton) {
  const d = h - rand - 0.01;
  const z = Math.min(0.9 * d, d - rand - 0.03);                    // innerer Hebelarm nach NA
  const VRdmax = b * z * 0.75 * fcd(beton) / (1.2 + 1 / 1.2) * 1000;
  const aswStatik = V / 1000 / (z * FYD * 1.2) * 1e4;              // cm² je m
  const aswMin = 0.16 * BETON[beton].fctm / FYK * b * 1e4;         // 9.2.2 (5)
  const asw = Math.max(aswStatik, aswMin);
  // Bügelabstand: höchstens die halbe Bauteilhöhe, abgerundet auf ganze cm
  const abstand = Math.floor(Math.min(BUEGEL / asw, 0.5 * h, 0.3) * 100 + 0.000001) / 100;
  return { V, z, VRdmax, asw, abstand, passt: V <= VRdmax && abstand >= 0.06 };
}

// Sucht die kleinste Stabauswahl, die genug Querschnitt hat und nebeneinander in die Breite passt.
function staebeWaehlen(as, b, rand, kleinster = 10) {
  let beste = null;
  for (const durchmesser of [10, 12, 14, 16, 20, 25].filter(x => x >= kleinster)) {
    for (let anzahl = 2; anzahl <= 5; anzahl++) {
      const flaeche = anzahl * Math.PI * (durchmesser / 10) ** 2 / 4;
      const platz = 2 * rand + anzahl * durchmesser / 1000 + (anzahl - 1) * Math.max(0.02, durchmesser / 1000);
      if (flaeche >= as && platz <= b + 0.000001 && (!beste || flaeche < beste.flaeche)) beste = { anzahl, durchmesser, flaeche };
    }
  }
  return beste;                                                    // null: Die Stäbe passen nicht hinein
}

// Bemisst einen Balken mit Rechteckquerschnitt und nimmt die kleinste passende Höhe.
// t = { l, b, q, P, durchlauf, rand, beton, hoehen }. q und P sind Bemessungslasten ohne Eigenlast des Balkens.
// Das Moment ist das des Einfeldträgers. Bei gleichen Feldern deckt es auch die Stütze eines Durchlaufträgers ab.
function balkenBemessen(t) {
  let ergebnis = null;
  for (const h of t.hoehen) {
    const q = t.q + 1.35 * BETONWICHTE * t.b * h;
    const M = q * t.l ** 2 / 8 + t.P * t.l / 4;                    // Einzellast ungünstig in Feldmitte
    const V = (t.durchlauf ? 0.625 : 0.5) * q * t.l + t.P;         // Einzellast ungünstig direkt am Auflager
    const m = biegung(M, t.b, h, t.rand, t.beton), v = querkraft(V, t.b, h, t.rand, t.beton);
    const staebe = m.passt ? staebeWaehlen(m.as, t.b, t.rand) : null;
    // Schlankheit l/d für hoch beanspruchten Beton. Quelle: DIN EN 1992-1-1, Tabelle 7.4N
    const schlankheit = t.l / m.d, grenze = t.durchlauf ? 18 : 14;
    ergebnis = { ...t, h, qGesamt: q, biegung: m, querkraft: v, staebe, schlankheit, grenze,
                 passt: m.passt && v.passt && staebe !== null && schlankheit <= grenze };
    if (ergebnis.passt) return ergebnis;
  }
  return ergebnis;                                                 // passt = false: Auch die größte Höhe reicht nicht
}
