// Berechnung für den Bereich OG und EG: Decken, Unterzüge, Stützen, Stürze, Bodenplatte und Fundamente.
// Tragwerk: Drei Unterzüge laufen längs, auf den beiden Außenachsen und in der Mitte. Darunter stehen Stützen.
// Die Decke spannt quer über zwei gleiche Felder, von der Außenachse bis zur Mitte.

const EINGABEN_GESCHOSSE = {
  hoeheOG:       { name: "Geschosshöhe OG",                 einheit: "m",     min: 2.2, max: 5 },
  hoeheEG:       { name: "Geschosshöhe EG",                 einheit: "m",     min: 2.2, max: 5 },
  stuetzenabstand: { name: "Größter Abstand der Stützen",   einheit: "m",     min: 1.5, max: 8 },
  deckeMin:      { name: "Kleinste Deckendicke",            einheit: "cm",    min: 16,  max: 30 },
  ausbau:        { name: "Fußbodenaufbau",                  einheit: "kN/m²", min: 0,   max: 5 },
  nutzlast:      { name: "Nutzlast",                        einheit: "kN/m²", min: 1.5, max: 5 },
  trennwand:     { name: "Zuschlag für leichte Trennwände", einheit: "kN/m²", min: 0,   max: 3 },
  innenwand:     { name: "Dicke der Mittelwand",            einheit: "cm",    min: 0,   max: 40 },
  treppeLaenge:  { name: "Treppenöffnung, Länge",           einheit: "m",     min: 0,   max: 8 },
  treppeBreite:  { name: "Treppenöffnung, Breite",          einheit: "m",     min: 0,   max: 5 },
  bodenplatte:   { name: "Dicke der Bodenplatte",           einheit: "cm",    min: 15,  max: 50 },
  gruendung:     { name: "Tiefe der Fundamentsohle",        einheit: "m",     min: 0.8, max: 3 },
  sohlwiderstand:{ name: "Sohlwiderstand des Bodens",       einheit: "kN/m²", min: 80,  max: 1000 }
};
// Eigene Fundamentmaße, zum Beispiel aus einem Plan. Leere Felder (null) berechnet das Programm.
const EINGABEN_FUNDAMENT = {
  streifenBreite: { name: "Breite der Streifen außen",  einheit: "cm", min: 30, max: 300 },
  mitteBreite:    { name: "Breite des Fundaments Mitte", einheit: "cm", min: 30, max: 500 },
  mitteHoehe:     { name: "Höhe des Fundaments Mitte",  einheit: "cm", min: 30, max: 200 }
};
const EINGABEN_WANDOEFFNUNG = {
  breite:    { name: "Breite",              einheit: "m",     min: 0.4,  max: 5 },
  oberkante: { name: "Oberkante über Boden", einheit: "m",    min: 0.5,  max: 4 },
  dicke:     { name: "Wanddicke",           einheit: "cm",    min: 11.5, max: 50 },
  anzahl:    { name: "Anzahl",              einheit: "Stück", min: 1,    max: 50 }
};

const DECKENDICKEN = [0.16, 0.18, 0.2, 0.22, 0.24, 0.26, 0.28, 0.3];
const UNTERZUGHOEHEN = [0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.7, 0.8];
const STUETZENBREITEN = [0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6];
const DURCHLAUF = 1.25;      // größter Zuschlag auf die Auflagerkraft eines Durchlaufträgers (Zweifeldträger)

function geschossePruefen(e, gs) {
  const fehler = [];
  for (const feld in EINGABEN_GESCHOSSE) fehler.push(zahlPruefen(gs[feld], EINGABEN_GESCHOSSE[feld]));
  for (const feld in EINGABEN_FUNDAMENT) if (gs[feld] !== null) fehler.push(zahlPruefen(gs[feld], EINGABEN_FUNDAMENT[feld]));
  gs.oeffnungen.forEach((o, i) => {
    for (const feld in EINGABEN_WANDOEFFNUNG) fehler.push(zahlPruefen(o[feld], EINGABEN_WANDOEFFNUNG[feld], `Öffnung ${i + 1}, `));
    if (Number.isFinite(o.anzahl) && !Number.isInteger(o.anzahl)) fehler.push(`Öffnung ${i + 1}: Die Anzahl muss eine ganze Zahl sein.`);
  });
  if (gs.treppeLaenge > e.laenge || gs.treppeBreite > e.breite / 2) fehler.push("Die Treppenöffnung ist größer als ein Deckenfeld.");
  return fehler.filter(f => f !== null);
}

// Decke: 1 m breiter Streifen über zwei gleiche Felder mit der Stützweite l.
// pfosten = { P, x }: Ein Dachpfosten steht auf der Decke, x m neben der Außenachse. Ohne Pfosten ist P = 0.
function deckeBemessen(l, gs, beton, pfosten) {
  const fck = BETON[beton].fck;
  let ergebnis = null;
  for (const h of DECKENDICKEN.filter(x => x >= gs.deckeMin / 100 - 0.000001)) {
    const g = 1.35 * (BETONWICHTE * h + gs.ausbau), q = 1.5 * (gs.nutzlast + gs.trennwand);
    const p = g + q, d = h - 0.03;                                  // Rand 2 cm und halber Stab, innen
    // Einzellast: Die Decke trägt mit einer größeren Breite mit. Quelle: DAfStb Heft 240
    const { P, x } = pfosten;
    const nah = Math.min(x, l - x);                                 // Abstand zum nächsten Auflager
    const breiteM = 0.2 + 2.5 * x * (1 - x / l), breiteV = 0.2 + 0.5 * nah;
    const MP = P * x * (l - x) / l / breiteM, VP = P * (l - nah) / l / breiteV;
    const MStuetze = p * l ** 2 / 8 + MP;                           // oben über dem mittleren Unterzug
    const MFeld = (0.0703 * g + 0.0957 * q) * l ** 2 + MP;          // unten, Nutzlast nur in einem Feld
    const oben = biegung(MStuetze, 1, h, 0.02, beton), unten = biegung(MFeld, 1, h, 0.02, beton);
    const V = 0.625 * p * l + VP;
    // Querkraft ohne Bügel. Quelle: DIN EN 1992-1-1/NA, 6.2.2
    const k = Math.min(2, 1 + Math.sqrt(0.2 / d));
    const rho = Math.min(0.02, (oben.as || 0) / 1e4 / d);
    const VRdc = Math.max(0.1 * k * (100 * rho * fck) ** (1 / 3), 0.035 * k ** 1.5 * Math.sqrt(fck)) * d * 1000;
    // l/d höchstens 26 beim Endfeld, wenn die Bewehrung nicht über 0,5 % liegt. Quelle: DIN EN 1992-1-1, Tabelle 7.4N
    const schlankheit = l / d;
    ergebnis = { l, h, d, g, q, p, P, x, breiteM, MP, VP, MStuetze, MFeld, oben, unten, V, VRdc, schlankheit, rho,
                 stahlOben: mattenWahl(oben.as, h), stahlUnten: mattenWahl(unten.as, h),
                 passt: oben.passt && unten.passt && V <= VRdc && schlankheit <= 26 && rho <= 0.005 };
    if (ergebnis.passt) return ergebnis;
  }
  return ergebnis;
}

// Stäbe je Meter Decke. Größter Abstand: Deckendicke, aber 15 bis 25 cm. Quelle: DIN EN 1992-1-1/NA, 9.3.1.1
function mattenWahl(as, h) {
  let beste = null;
  for (const durchmesser of [8, 10, 12, 14]) {
    for (const abstand of [0.25, 0.2, 0.175, 0.15, 0.125, 0.1]) {
      if (abstand > Math.min(0.25, Math.max(0.15, h)) + 0.000001) continue;
      const flaeche = Math.PI * (durchmesser / 10) ** 2 / 4 / abstand;
      if (flaeche >= as && (!beste || flaeche < beste.flaeche)) beste = { durchmesser, abstand, flaeche };
    }
  }
  return beste;
}

// Stütze b x t mit der Druckkraft N. Sie ist oben und unten gehalten, Knicklänge = lichte Höhe.
// Der Beton trägt allein, die Bewehrung bleibt als Reserve. ausmitte = Anteil der Dicke, um den die Kraft neben der Mitte liegt.
function stuetzeBemessen(N, hoehe, t, ausmitte, beton) {
  let ergebnis = null;
  for (const b of STUETZENBREITEN) {
    const dicke = t || b;                                           // innen quadratisch, außen so dick wie die Wand
    const klein = Math.min(b, dicke);
    const lambda = hoehe / (klein / Math.sqrt(12));                 // Schlankheit
    const n = N / (b * dicke * fcd(beton) * 1000);
    const grenze = n >= 0.41 ? 25 : 16 / Math.sqrt(n);              // darunter knickt die Stütze nicht aus, 5.8.3.1/NA
    // Ausmitte: Mindestwert 6.1 (4), Schiefstellung 5.2 und bei schlanken Stützen die Verformung.
    const e0 = Math.max(0.02, dicke / 30, ausmitte * dicke) + hoehe / 400;
    // Verfahren mit Nennkrümmung, 5.8.8: e2 = K1 × Krümmung × l² ÷ 10
    const kruemmung = 2 * FYD / 200000 / (0.9 * (klein - 0.05));
    const e2 = lambda > grenze ? Math.min(1, lambda / 10 - 2.5) * kruemmung * hoehe ** 2 / 10 : 0;
    const NRd = Math.max(0, b * (dicke - 2 * (e0 + e2)) * fcd(beton) * 1000);
    const as = 0.15 * N / 1000 / FYD * 1e4;                         // Mindestbewehrung 9.5.2/NA
    const durchmesser = [12, 14, 16, 20, 25].find(x => Math.PI * (x / 10) ** 2 >= as) || 25;
    ergebnis = { N, b, t: dicke, hoehe, e0, e2, NRd, lambda, grenze, as, staebe: { anzahl: 4, durchmesser },
                 buegel: Math.floor(Math.min(12 * durchmesser / 10, klein * 100, 30)) / 100,
                 passt: N <= NRd };
    if (ergebnis.passt) return ergebnis;
  }
  return ergebnis;
}

// Ein Geschoss: Decke darüber, Unterzüge und Stützen darunter.
// oben = Lasten von weiter oben: { pfosten, wandAussen, wandMitte, NAussen, NMitte, mitteFeld }
function geschossBerechnen(gs, dg, l, abstand, felder, hoehe, oben) {
  const t = dg.wanddicke / 100;
  const decke = deckeBemessen(l, gs, dg.beton, oben.pfosten);
  const hoehen = UNTERZUGHOEHEN.filter(h => h >= decke.h + 0.1 - 0.000001);
  const balken = { l: abstand, b: t, durchlauf: felder > 1, beton: dg.beton, hoehen };
  const qAussen = 0.5 * decke.p * l + oben.wandAussen;              // Decke: halbes Feld
  const qMitte = DURCHLAUF * decke.p * l + oben.wandMitte;          // Decke: zwei halbe Felder mit Zuschlag
  const aussen = balkenBemessen({ ...balken, q: qAussen, P: oben.feldAussen, rand: RAND.aussen });
  const mitte = balkenBemessen({ ...balken, q: qMitte, P: oben.feldMitte, rand: RAND.innen });

  // Stützen: Auflagerkraft des Unterzugs, Lasten von oben und Eigengewicht
  const faktor = felder > 1 ? DURCHLAUF : 0.5;
  const eigen = 1.35 * BETONWICHTE * hoehe * t * 0.4;               // Schätzung mit 40 cm Breite
  const NAussen = faktor * aussen.qGesamt * abstand + oben.NAussen + eigen;
  const NMitte = faktor * mitte.qGesamt * abstand + oben.NMitte + eigen;
  return { decke, aussen, mitte, qAussen, qMitte, hoehe,
           stuetzeAussen: stuetzeBemessen(NAussen, hoehe - aussen.h, t, 0.2, dg.beton),   // Annahme: Randstützen 20 % ausmittig
           stuetzeMitte: stuetzeBemessen(NMitte, hoehe - mitte.h, null, 0, dg.beton) };
}

function geschosseBerechnen(e, d, dg, rDg, gs) {
  const l = e.breite / 2, t = dg.wanddicke / 100;
  const felder = felderZaehlen(e.laenge, gs.stuetzenabstand), abstand = e.laenge / felder;
  const mauer = 1.35 * dg.wandwichte;
  const qDach = rDg.last.qd, ersteLage = d.mittelpfetten.length ? d.mittelpfetten[0].abstand : l;

  // Lasten aus dem Dach. Mittelpfosten stehen auf der Decke, Firstpfosten über dem mittleren Unterzug.
  const lp = d.pfostenAbstandIst;
  const letzte = d.mittelpfetten.length ? d.mittelpfetten[d.mittelpfetten.length - 1].abstand : 0;
  const PMittel = d.mittelpfetten.length ? DURCHLAUF * lp * qDach * rDg.giebel.breiteMittel : 0;
  const PFirst = DURCHLAUF * lp * qDach * (l - letzte);
  const x = d.mittelpfetten.length ? ersteLage : l / 2;
  // Der Mittelpfosten verteilt sich auf die Außenachse und die Mitte. In der Mitte kommen beide Dachseiten zusammen.
  const PAussen = PMittel * (l - x) / l, PMitte = 2 * PMittel * x / l + PFirst;
  // Stehen die Pfosten genau über den Stützen, bekommt der Unterzug davon kein Moment.
  const ueberStuetze = Math.abs(lp - abstand) < 0.01;
  const u = e.traufe;
  const fusspfette = qDach * (ersteLage / 2 + u + u ** 2 / (2 * ersteLage));

  const og = geschossBerechnen(gs, dg, l, abstand, felder, gs.hoeheOG, {
    pfosten: { P: PMittel, x },
    wandAussen: mauer * t * dg.drempel + fusspfette, wandMitte: 0,
    feldAussen: ueberStuetze ? 0 : PAussen, feldMitte: ueberStuetze ? 0 : PMitte,
    NAussen: PAussen, NMitte: PMitte });
  const eg = geschossBerechnen(gs, dg, l, abstand, felder, gs.hoeheEG, {
    pfosten: { P: 0, x: l / 2 },
    wandAussen: mauer * t * gs.hoeheOG, wandMitte: mauer * gs.innenwand / 100 * gs.hoeheOG,
    feldAussen: 0, feldMitte: 0,
    NAussen: og.stuetzeAussen.N, NMitte: og.stuetzeMitte.N });
  const fundamente = fundamenteBerechnen(e, d, dg, rDg, gs, felder, abstand, og, eg, mauer);
  const stuerze = gs.oeffnungen.map(o => geschosssturz(dg, gs, o, o.geschoss === "OG" ? og : eg));
  return { l, felder, abstand, og, eg, PMittel, PFirst, x, fusspfette, ueberStuetze, fundamente, stuerze };
}

// Sturz im OG oder EG: Mauerwerk im Dreieck unter 60°. In der Außenwand kommt 1 m Deckenstreifen dazu.
function geschosssturz(dg, gs, o, geschoss) {
  const aussen = o.ort === "aussen", b = o.dicke / 100, l = o.breite + AUFLAGER;
  const q = 1.35 * dg.wandwichte * b * l / 2 * TAN60 + (aussen ? geschoss.decke.p : 0);
  const balken = balkenBemessen({ l, b, q, P: 0, durchlauf: false, rand: aussen ? RAND.aussen : RAND.innen,
                                  beton: dg.beton, hoehen: STURZHOEHEN });
  const laenge = o.breite + 2 * AUFLAGER;
  return { o, balken, laenge, volumen: o.anzahl * laenge * b * balken.h,
           platz: o.oberkante + balken.h <= geschoss.hoehe - geschoss.decke.h + 0.000001 };
}

// Fundamente: Streifen unter Traufwänden und Giebelwänden. In der Mitte Einzelfundamente unter den Stützen oder ein Streifen.
// Breite = Last ÷ Sohlwiderstand. Der Sohlwiderstand (Bemessungswert) kommt aus dem Baugrundgutachten, DIN 1054.
// Sind eigene Maße eingegeben, werden sie übernommen, und "noetig" zeigt, welchen Sohlwiderstand der Boden dafür braucht.
function fundamenteBerechnen(e, d, dg, rDg, gs, felder, abstand, og, eg, mauer) {
  const t = dg.wanddicke / 100, dicke = gs.gruendung - gs.bodenplatte / 100;    // Fundament unter der Bodenplatte
  const eigen = hoehe => 1.35 * BETONWICHTE * hoehe;                            // Eigengewicht des Fundaments je m²
  const eigene = x => x === null ? null : x / 100;                              // cm in m, leer bleibt leer
  // Kleinste Breite in 10-cm-Schritten, bei der Last und Eigengewicht den Sohlwiderstand nicht überschreiten
  const breiteSuchen = (start, noetig) => {
    let b = Math.ceil(start * 10 - 0.000001) / 10;
    while (noetig(b) > gs.sohlwiderstand && b < 5) b = Math.round(b * 10 + 1) / 10;
    return b;
  };

  // Traufwände: Stützenlasten gleichmäßig verteilt und Wand im EG
  const qTraufe = eg.stuetzeAussen.N / abstand + mauer * t * gs.hoeheEG;
  // Giebelwände: Wand bis zum First, 1 m Deckenstreifen je Geschoss und die Pfetten, über die Breite verteilt
  const pfetten = rDg.giebel.pfetten.reduce((summe, p) => summe + p.P, 0);
  const qGiebel = mauer * t * (gs.hoeheEG + gs.hoeheOG + dg.drempel + d.firsthoehe) + og.decke.p + eg.decke.p + pfetten / e.breite;
  const streifen = (q, vorgabe) => {
    const noetig = b => q / b + eigen(dicke);
    const b = vorgabe ?? breiteSuchen(t + 0.1, noetig);
    return { q, b, noetig: noetig(b) };
  };
  const traufe = streifen(qTraufe, eigene(gs.streifenBreite)), giebel = streifen(qGiebel, eigene(gs.streifenBreite));

  // Mitte: Last einer Stütze mit ihrer Mittelwand. Unbewehrt breitet sie sich mit etwa 45° aus, daraus folgt die Höhe.
  const N = eg.stuetzeMitte.N + mauer * gs.innenwand / 100 * gs.hoeheEG * abstand;
  const hoeheZu = b => eigene(gs.mitteHoehe) ?? Math.max(0.4, Math.ceil((b - eg.stuetzeMitte.b) / 2 * 10 - 0.000001) / 10);
  const flaeche = b => b * (gs.mitteStreifen ? abstand : b);
  const noetigMitte = b => N / flaeche(b) + eigen(hoeheZu(b));
  const bMitte = eigene(gs.mitteBreite) ?? breiteSuchen(0.5, noetigMitte);
  const mitte = { N, b: bMitte, h: hoeheZu(bMitte), noetig: noetigMitte(bMitte), streifen: gs.mitteStreifen,
                  anzahl: gs.mitteStreifen ? 1 : felder + 1, laenge: gs.mitteStreifen ? e.laenge - giebel.b : bMitte };

  const noetig = Math.max(traufe.noetig, giebel.noetig, mitte.noetig);
  return { dicke, traufe, giebel, mitte, noetig, passt: dicke >= 0.4 && noetig <= gs.sohlwiderstand + 0.000001,
           plattenflaeche: (e.laenge + t) * (e.breite + t) };
}
