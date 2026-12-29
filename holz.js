// Vorbemessung von Pfetten und Pfosten aus Nadelholz C24 nach DIN EN 1995-1-1 mit NA.
// Einheiten wie in eurocode.js: kN, m, N/mm² und mm. Lasten und Festigkeiten kommen von dort.

const PFETTEN = [[120, 160], [140, 160], [140, 200], [160, 200], [160, 240], [180, 240], [200, 240], [200, 280], [200, 320], [240, 320]];
const PFOSTEN = [120, 140, 160, 180, 200, 240];
const FUSSPFETTE = [140, 140];        // Annahme: liegt überall auf dem Ringbalken auf
const DRUCK = { fc0: 21, fc90: 2.5, E05: 7400, beta: 0.2 };    // C24 nach DIN EN 338, beta für Vollholz

// Pfette über den Pfosten, Last qd (Bemessung) und g, v (Eigenlast und veränderliche Last ohne Beiwerte) in kN/m.
function pfetteBemessen(l, qd, g, v) {
  let ergebnis = null;
  const fmd = HOLZ.kmodKurz * HOLZ.fm / HOLZ.gammaM, fvd = HOLZ.kmodKurz * HOLZ.fv / HOLZ.gammaM;
  for (const [b, h] of PFETTEN) {
    const M = qd * l ** 2 / 8, V = 0.625 * qd * l;                  // deckt Ein- und Mehrfeldträger ab
    const sigma = M * 1e6 / (b * h ** 2 / 6), tau = 1.5 * V * 1e3 / (HOLZ.kcr * b * h);
    const I = b * h ** 3 / 12, w = q => 5 * q * (l * 1000) ** 4 / (384 * HOLZ.E * I);
    const nachweise = { biegung: sigma / fmd, schub: tau / fvd, anfang: w(g + v) / (l * 1000 / 300),
                        ende: w(g * (1 + HOLZ.kdef) + v) / (l * 1000 / 200) };
    const ausnutzung = Math.max(...Object.values(nachweise));
    ergebnis = { b, h, M, V, sigma, tau, nachweise, ausnutzung, passt: ausnutzung <= 1 };
    if (ergebnis.passt) return ergebnis;
  }
  return ergebnis;
}

// Quadratischer Pfosten: Knicken (6.3.2) und Druck quer zur Faser der Pfette (6.1.5, je 30 mm mehr Länge auf beiden Seiten).
function pfostenBemessen(N, hoehe, breitePfette) {
  let ergebnis = null;
  const fc0d = HOLZ.kmodKurz * DRUCK.fc0 / HOLZ.gammaM, fc90d = HOLZ.kmodKurz * DRUCK.fc90 / HOLZ.gammaM;
  for (const a of PFOSTEN) {
    const lambda = hoehe * 1000 / (a / Math.sqrt(12));
    const rel = lambda / Math.PI * Math.sqrt(DRUCK.fc0 / DRUCK.E05);
    const k = 0.5 * (1 + DRUCK.beta * (rel - 0.3) + rel ** 2);
    const kc = Math.min(1, 1 / (k + Math.sqrt(Math.max(0, k ** 2 - rel ** 2))));
    const knicken = N * 1e3 / (a * a) / (kc * fc0d);
    const quer = N * 1e3 / (Math.min(a, breitePfette) * (a + 60)) / fc90d;
    ergebnis = { b: a, h: a, N, kc, knicken, quer, ausnutzung: Math.max(knicken, quer), passt: knicken <= 1 && quer <= 1 };
    if (ergebnis.passt) return ergebnis;
  }
  return ergebnis;
}

// Alle Holzbauteile des Dachs mit Querschnitt und Volumen.
function holzBerechnen(e, d, rDg) {
  const last = rDg.last, l = d.pfostenAbstandIst;
  const sparren = sparrenBemessen(e, d);
  const letzte = d.mittelpfetten.length ? d.mittelpfetten[d.mittelpfetten.length - 1].abstand : 0;
  const pfette = breite => ({ breite, ...pfetteBemessen(l, last.qd * breite + 1.35 * 0.2, last.g * breite + 0.2, (last.s + last.w) * breite) });
  const first = pfette(d.grundmass - letzte);
  const mittel = d.mittelpfetten.length ? pfette(rDg.giebel.breiteMittel) : null;
  const kraft = p => DURCHLAUF * (last.qd * p.breite + 1.35 * 0.2) * l;

  const teile = d.sparren.map(t => ({ ...t, b: sparren.b, h: sparren.h, passt: sparren.passt }));
  const wahl = name => name.startsWith("First") ? first : mittel;
  for (const t of d.pfetten) {
    if (t.name.startsWith("Fuß")) teile.push({ ...t, b: FUSSPFETTE[0], h: FUSSPFETTE[1], passt: true });
    else teile.push({ ...t, ...wahl(t.name) });
  }
  for (const t of d.pfosten) teile.push({ ...t, ...pfostenBemessen(kraft(wahl(t.name)), t.von, wahl(t.name).b) });
  for (const t of teile) t.volumen = t.anzahl * t.von * t.b * t.h / 1e6;
  return teile;
}
