// Vorbemessung der Sparren nach Eurocode mit deutschem Nationalen Anhang (NA).
// Einheiten: Lasten in kN und m, Spannungen in N/mm², Querschnitte und Durchbiegungen in mm.
//
// Vereinfachung: Jedes Sparrenfeld wird als Einfeldträger zwischen zwei Pfetten gerechnet.
// Der Querschnitt ist überall um die Kerve geschwächt. Beides liegt auf der sicheren Seite.

// Schneelast am Boden: sk = faktor * (a + b * ((Höhe + 140) / 760)²), aber mindestens "min".
// Quelle: DIN EN 1991-1-3/NA
const SCHNEEZONEN = {
  "1":  { faktor: 1,    a: 0.19, b: 0.91, min: 0.65 },
  "1a": { faktor: 1.25, a: 0.19, b: 0.91, min: 0.81 },
  "2":  { faktor: 1,    a: 0.25, b: 1.91, min: 0.85 },
  "2a": { faktor: 1.25, a: 0.25, b: 1.91, min: 1.06 },
  "3":  { faktor: 1,    a: 0.31, b: 2.91, min: 1.10 }
};

// Winddruck in kN/m² für Gebäude bis 10 m Höhe im Binnenland. Quelle: DIN EN 1991-1-4/NA, vereinfachtes Verfahren
const GRENZE_WINDHOEHE = 10;
const WINDDRUCK = { "1": 0.50, "2": 0.65, "3": 0.80, "4": 0.95 };

// Größter Druckbeiwert cpe,10 auf geneigten Dächern, zwischen den Neigungen wird geradlinig gemittelt.
// Quelle: DIN EN 1991-1-4, Tabellen 7.3a und 7.4a. Es zählt immer der größte Bereich des Dachs, und er gilt für den ganzen Sparren.
// Bis 15° ist das 0,2: bei 5° im Bereich J hinter dem First eines Satteldachs, bei 15° an der Traufe (F und G).
// Für die anderen Dachformen liegt der Wert unter 15° auf der sicheren Seite.
const DRUCKBEIWERTE = [[5, 0.2], [15, 0.2], [30, 0.7], [60, 0.7]];

// Nadelholz C24, Nutzungsklasse 2. Quelle: DIN EN 1995-1-1 mit NA, Festigkeiten aus DIN EN 338
const HOLZ = {
  fm: 24, fv: 4.0, E: 11000,          // Biegefestigkeit, Schubfestigkeit, E-Modul in N/mm²
  wichte: 4.2,                        // kN/m³, DIN EN 1991-1-1, Tabelle A.3
  gammaM: 1.3,                        // Teilsicherheitsbeiwert
  kmodStaendig: 0.6, kmodKurz: 0.9,   // Schnee bis 1000 m und Wind wirken kurz
  kdef: 0.8,                          // Kriechen
  kcr: 0.5                            // Risse: 2,0 / fv,k
};

const KERVE = 30;   // Annahme: Einschnitt am Auflager in mm

// Sparrenquerschnitte Breite x Höhe in mm, vom kleinsten zum größten.
const QUERSCHNITTE = [[80, 160], [80, 180], [80, 200], [80, 220], [80, 240], [100, 220], [100, 240]];

function schneelast(e) {
  const z = SCHNEEZONEN[e.schneezone];
  const sk = Math.max(z.min, z.faktor * (z.a + z.b * ((e.gelaendehoehe + 140) / 760) ** 2));
  let mu = 0.8;                                                                 // bis 30° oder mit Schneefanggitter
  if (!e.schneefang && e.neigung > 30) mu = 0.8 * (60 - e.neigung) / 30;        // steile Dächer: Schnee rutscht ab
  return { sk, mu, s: mu * sk };
}

function windlast(e) {
  let cpe = 0;
  for (let i = 1; i < DRUCKBEIWERTE.length; i++) {
    const [w1, c1] = DRUCKBEIWERTE[i - 1], [w2, c2] = DRUCKBEIWERTE[i];
    if (e.neigung >= w1 && e.neigung <= w2) cpe = c1 + (c2 - c1) * (e.neigung - w1) / (w2 - w1);
  }
  const qp = WINDDRUCK[e.windzone];
  return { qp, cpe, w: qp * cpe };
}

// Prüft einen Querschnitt b x h. Eine Ausnutzung bis 1 bedeutet: Nachweis erfüllt.
function querschnittPruefen(e, d, b, h) {
  const cos = Math.cos(e.neigung * Math.PI / 180);
  const abstand = d.sparrenAbstandIst;
  const l = d.schraegeLaenge / d.stuetzFelder;     // Stützweite entlang der Schräge
  const kragarm = e.traufe / cos;                  // Dachüberstand entlang der Schräge
  const schnee = schneelast(e), wind = windlast(e);

  // Lasten rechtwinklig zum Sparren in kN je Meter Sparren
  const g = (e.dachlast * abstand + b * h / 1e6 * HOLZ.wichte) * cos;
  const s = schnee.s * abstand * cos * cos;        // Schnee ist auf die Grundfläche bezogen, daher cos²
  const w = wind.w * abstand;                      // Wind wirkt schon rechtwinklig

  // Tragfähigkeit: drei Lastkombinationen nach DIN EN 1990 mit NA (psi0: Schnee 0,5 und Wind 0,6)
  const kombinationen = [
    { name: "nur Eigenlast",       q: 1.35 * g,                       kmod: HOLZ.kmodStaendig },
    { name: "Schnee führt",        q: 1.35 * g + 1.5 * s + 1.5 * 0.6 * w, kmod: HOLZ.kmodKurz },
    { name: "Wind führt",          q: 1.35 * g + 1.5 * w + 1.5 * 0.5 * s, kmod: HOLZ.kmodKurz }
  ];
  const hRest = h - KERVE;
  const W = b * hRest ** 2 / 6;                    // Widerstandsmoment in mm³
  for (const k of kombinationen) {
    k.M = Math.max(k.q * l ** 2 / 8, k.q * kragarm ** 2 / 2);      // kNm
    k.V = Math.max(0.625 * k.q * l, k.q * kragarm);                // kN, 0,625 deckt durchlaufende Sparren ab
    k.sigma = k.M * 1e6 / W;                                       // Biegespannung
    k.tau = 1.5 * k.V * 1e3 / (HOLZ.kcr * b * hRest);              // Schubspannung
    k.fmd = k.kmod * HOLZ.fm / HOLZ.gammaM;                        // Bemessungsfestigkeiten
    k.fvd = k.kmod * HOLZ.fv / HOLZ.gammaM;
    k.biegung = k.sigma / k.fmd;
    k.schub = k.tau / k.fvd;
  }
  const biegung = kombinationen.reduce((a, k) => k.biegung > a.biegung ? k : a);
  const schub = kombinationen.reduce((a, k) => k.schub > a.schub ? k : a);

  // Durchbiegung mit einfachen Lasten. Eigenlast kriecht: Faktor (1 + kdef).
  const I = b * h ** 3 / 12;                       // Trägheitsmoment in mm⁴
  const durchbiegung = q => 5 * q * (l * 1000) ** 4 / (384 * HOLZ.E * I);   // q in kN/m = N/mm
  const veraenderlich = Math.max(s + 0.6 * w, w + 0.5 * s);
  const wInst = durchbiegung(g + veraenderlich);
  const wNet = durchbiegung(g * (1 + HOLZ.kdef));  // quasi-ständig: Schnee und Wind zählen nicht (psi2 = 0)
  const wFin = durchbiegung(g * (1 + HOLZ.kdef) + veraenderlich);
  const grenzeInst = l * 1000 / 300, grenzeNet = l * 1000 / 300, grenzeFin = l * 1000 / 200;

  const ausnutzung = {
    biegung: biegung.biegung, schub: schub.schub, anfang: wInst / grenzeInst,
    dauer: wNet / grenzeNet, ende: wFin / grenzeFin
  };
  return {
    b, h, hRest, l, abstand, cos, schnee, wind, g, s, w, W, I, biegung, schub, veraenderlich,
    wInst, wNet, wFin, grenzeInst, grenzeNet, grenzeFin, ausnutzung,
    passt: Math.max(...Object.values(ausnutzung)) <= 1
  };
}

// Nimmt den kleinsten Querschnitt, der alle Nachweise erfüllt. Reicht keiner, wird der größte mit passt = false gezeigt.
function sparrenBemessen(e, d) {
  const geprueft = QUERSCHNITTE.map(([b, h]) => querschnittPruefen(e, d, b, h));
  return geprueft.find(p => p.passt) || geprueft[geprueft.length - 1];
}
