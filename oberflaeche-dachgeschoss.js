// Oberfläche für den Bereich Dachgeschoss und die Auswahl der Bereiche.

const formularDg = document.getElementById("eingaben-dg");
let dachgeschoss = null;     // letztes gültiges Ergebnis { dg, r }

// Beispiel beim Start. Jede Öffnung hat eine Zeile mit eigenen Eingabefeldern (als Text, wie eingetippt).
const oeffnungen = [
  { ort: "giebel1", breite: "1,51", hoehe: "1,26", bruestung: "0,9", abstand: "3,2", dicke: "11,5", anzahl: "1" },
  { ort: "giebel2", breite: "1,01", hoehe: "1,26", bruestung: "0,9", abstand: "2,5", dicke: "11,5", anzahl: "1" },
  { ort: "innen",   breite: "0,885", hoehe: "2,01", bruestung: "0", abstand: "0", dicke: "11,5", anzahl: "4" }
];
const ORTE = { giebel1: "Giebel vorn", giebel2: "Giebel hinten", innen: "Innenwand" };

// Zeichnet die Eingabezeilen. Felder, die es bei einer Wand nicht gibt, fehlen.
function oeffnungenZeigen() {
  document.getElementById("oeffnungen").innerHTML = oeffnungen.map((o, i) => {
    const felder = Object.entries(EINGABEN_OEFFNUNG)
      .filter(([, regel]) => !(o.ort === "innen" ? regel.nurAussen : regel.nurInnen))
      .map(([feld, regel]) => `<label>${regel.name} <span><input data-nr="${i}" data-feld="${feld}" value="${o[feld].replace(/"/g, "&quot;")}" inputmode="decimal"> ${regel.einheit}</span></label>`);
    const orte = Object.entries(ORTE).map(([wert, name]) => `<option value="${wert}" ${o.ort === wert ? "selected" : ""}>${name}</option>`);
    return `<fieldset class="oeffnung"><legend>Öffnung ${i + 1}</legend>
      <label>Wand <span><select class="ort" data-nr="${i}" data-feld="ort">${orte.join("")}</select></span></label>
      ${felder.join("")}<button type="button" data-loeschen="${i}">Entfernen</button></fieldset>`;
  }).join("");
}

function dachgeschossZeigen() {
  dachgeschoss = null;
  const dg = { beton: formularDg.elements.beton.value, ringGiebel: formularDg.elements.ringGiebel.checked };
  for (const feld in EINGABEN_DG) dg[feld] = zahlLesen(formularDg.elements[feld].value);
  dg.oeffnungen = oeffnungen.map(o => {
    const zahlen = { ort: o.ort };
    for (const feld in EINGABEN_OEFFNUNG) zahlen[feld] = zahlLesen(o[feld]);
    return zahlen;
  });

  let fehler = [];
  if (!dach) fehler = ["Im Bereich Dach stimmt eine Eingabe nicht. Bitte dort zuerst korrigieren."];
  else if (dach.e.dachform !== "satteldach") fehler = ["Das Dachgeschoss wird nur für das Satteldach berechnet. Bitte im Bereich Dach auswählen."];
  else if (dach.d.gebaeudehoehe > GRENZE_WINDHOEHE) fehler = [`Das Gebäude ist höher als ${GRENZE_WINDHOEHE} m. Dafür gelten die Windwerte im Programm nicht.`];
  else fehler = dachgeschossPruefen(dach.e, dg);

  const liste = document.getElementById("fehler-dg"), ausgabe = document.getElementById("ausgabe-dg");
  liste.innerHTML = fehler.map(f => `<li>${f}</li>`).join("");
  liste.hidden = fehler.length === 0;
  ausgabe.hidden = fehler.length > 0;
  if (fehler.length > 0) return;

  const r = dachgeschossBerechnen(dach.e, dach.d, dg);
  dachgeschoss = { dg, r };
  ausgabe.innerHTML = `<section class="karten">${ringKarte(r, dg)}${stuetzenKarte(r, dg)}</section>` +
    sturzTabelle(r, dg) + lastTabelle(dach.e, dach.d, dg, r) +
    `<section class="zeichnungen">${giebelZeichnen("giebel1", dach.e, dach.d, dg, r)}${giebelZeichnen("giebel2", dach.e, dach.d, dg, r)}${traufseiteZeichnen(dach.e, dg, r)}</section>
    <p class="hinweis">Nicht geprüft: Verankerung und Übergreifung der Stäbe, Rissbreite, Auflagerpressung im Mauerwerk, Sog und Abheben, Giebelwände unter Wind, Aussteifung, Brandschutz, Erdbeben.
    Die Drempelstützen müssen in der Decke eingespannt sein. Angenommen ist, dass die Drempelwand die senkrechten Lasten trägt.</p>`;
}

const cm = x => (Math.round(x * 1000) / 10).toString().replace(".", ",");      // Meter als Text in cm
const stabText = s => s ? `${s.anzahl} Ø ${s.durchmesser}` : "passt nicht";
const buegelText = v => `Ø 8 alle ${cm(v.abstand)} cm`;
const achtung = text => `<p class="nicht-ok">${text}</p>`;

function ringKarte(r, dg) {
  const k = r.ring;
  return karte("beton", "Ringbalken", `${cm(k.b)}/${cm(k.h)} cm`,
    [`${m(k.laenge)} m lang, ${m(k.volumen)} m³ Beton`, `Längsstäbe: ${stabText(k.staebe)} innen und außen`, `Bügel: ${buegelText(k.querkraft)}`,
     ...(k.passt ? [] : [achtung("Der Ringbalken reicht nicht aus. Verkleinere den Abstand der Drempelstützen.")]),
     ...(k.unterbrochen ? [achtung("Eine Öffnung im Giebel durchschneidet den Ringbalken.")] : [])],
    [`Wind auf das Dach: 0,7 × ${m(r.qp)} × ${m(dach.d.firsthoehe)} m Dachhöhe = ${m(r.windDach)} kN/m.`,
     `Wind auf den halben Drempel: 1,1 × ${m(r.qp)} × ${m(dg.drempel)} ÷ 2 = ${m(r.windWand)} kN/m.`,
     `Bemessungslast: 1,5 × (${m(r.windDach)} + ${m(r.windWand)}) = ${m(r.wd)} kN/m, waagerecht.`,
     `M = ${m(r.wd)} × ${m(r.abstand)}² ÷ 8 = ${m(k.biegung.M)} kNm.`,
     `Nötig je Seite: ${m(k.biegung.asStatik || 0)} cm², Mindestbewehrung ${m(k.biegung.asMin || 0)} cm².`]);
}

function stuetzenKarte(r, dg) {
  const s = r.stuetze;
  return karte("beton", "Drempelstützen", `${s.anzahl} Stück`,
    [`Querschnitt ${cm(s.b)}/${cm(s.t)} cm`, `${m(s.hoehe)} m hoch bis zum Ringbalken, zusammen ${m(s.volumen)} m³ Beton`,
     `Längsstäbe: ${stabText(s.staebe)} innen und außen`, `Bügel: ${buegelText(s.querkraft)}`,
     ...(s.passt ? [] : [achtung("Die Drempelstütze reicht nicht aus. Verkleinere ihren Abstand.")])],
    [`${m(dach.e.laenge)} m ÷ ${m(dg.stuetzenabstand)} m, aufgerundet: ${r.felder} Felder zu ${m(r.abstand)} m.`,
     `(${r.felder} + 1) × 2 Traufseiten = ${s.anzahl} Stützen.`,
     `Kraft vom Ringbalken: ${m(r.wd)} × ${m(r.abstand)} = ${m(r.kraft)} kN.`,
     `Unten eingespannt: M = ${m(r.kraft)} × ${m(dg.drempel)} m = ${m(s.biegung.M)} kNm.`,
     `Nötig je Seite: ${m(s.biegung.asStatik || 0)} cm², Mindestbewehrung ${m(s.biegung.asMin || 0)} cm².`]);
}

function sturzTabelle(r, dg) {
  const zeilen = r.stuerze.map((s, i) => {
    const k = s.balken, warnung = [];
    if (!k.passt) warnung.push("Kein Querschnitt der Liste reicht aus.");
    if (!s.unterDach) warnung.push(`Stößt an die Dachschräge: Oberkante Sturz ${m(s.oben + k.h)} m, dort ist das Dach nur ${m(s.dachhoehe)} m hoch.`);
    return `<tr><td>${i + 1}</td><td>${ORTE[s.o.ort]}</td><td>${s.anzahl}</td><td>${cm(k.b)}/${cm(k.h)} cm</td><td>${m(s.laenge)} m</td>
      <td>${stabText(k.staebe)}</td><td>${buegelText(k.querkraft)}</td><td>${m(k.biegung.M)} kNm</td><td>${s.volumen.toFixed(3).replace(".", ",")} m³</td></tr>
      ${warnung.length ? `<tr><td></td><td colspan="8" class="nicht-ok">${warnung.join(" ")}</td></tr>` : ""}`;
  });
  return `<section class="kasten"><h2>Stürze</h2>
    <table><tr>${["Nr.", "Wand", "Anzahl", "Breite/Höhe", "Länge", "Stäbe unten", "Bügel", "Moment", "Beton"].map(t => `<th>${t}</th>`).join("")}</tr>${zeilen.join("")}</table>
    <p>Zusammen ${m(r.sturzVolumen)} m³ Beton.</p>
    <details><summary>Rechenweg der Stürze</summary><ol>${r.stuerze.map(sturzWeg).join("")}</ol></details></section>`;
}

function sturzWeg(s) {
  const k = s.balken;
  const pfetten = s.darueber.length ? `Darüber liegt: ${s.darueber.map(p => `${p.name} mit ${m(p.P)} kN`).join(", ")}.` : "Darüber liegt keine Pfette.";
  return `<li>Stützweite ${m(s.o.breite)} + ${m(AUFLAGER)} = ${m(k.l)} m. Mauerwerk über dem Sturz bis ${m(s.mauerhoehe)} m Höhe (Dreieck unter 60°).
    ${pfetten} Last mit Eigengewicht ${m(k.qGesamt)} kN/m.
    M = ${m(k.qGesamt)} × ${m(k.l)}² ÷ 8${k.P ? ` + ${m(k.P)} × ${m(k.l)} ÷ 4` : ""} = ${m(k.biegung.M)} kNm.
    Nötig ${m(k.biegung.asStatik || 0)} cm², Mindestbewehrung ${m(k.biegung.asMin || 0)} cm².
    Schlankheit l/d = ${m(k.schlankheit)}, erlaubt ${k.grenze}.</li>`;
}

function lastTabelle(e, d, dg, r) {
  const zeilen = [
    ["Dach je m² Grundfläche", `1,35 × ${m(r.last.g)} + 1,5 × (${m(r.last.s)} Schnee + ${m(r.last.w)} Wind) = ${m(r.last.qd)} kN/m²`, "DIN EN 1990, 1991-1-1, 1991-1-3, 1991-1-4 mit NA"],
    ["Pfetten auf dem Giebel", `Pfostenabstand ${m(d.pfostenAbstandIst)} m und Überstand ${m(e.ortgang)} m ergeben ${m(r.giebel.laenge)} m Einflusslänge`, "Statik, Balken mit Kragarm"],
    ...r.giebel.pfetten.map(p => [p.name, `${m(p.x)} m neben der linken Wandachse, P = ${m(p.P)} kN`, ""]),
    ["Windbeiwerte", "Dach 0,7 (deckt Druck und Sog beider Seiten), Wand 0,8 + 0,3 = 1,1", "DIN EN 1991-1-4 mit NA"],
    ["Beton und Stahl", `${dg.beton}: f<sub>cd</sub> = 0,85 × ${BETON[dg.beton].fck} ÷ 1,5 = ${m(fcd(dg.beton))} N/mm², B500: f<sub>yd</sub> = ${m(FYD)} N/mm²`, "DIN EN 1992-1-1 mit NA"],
    ["Biegung", "μ = M ÷ (b × d² × f<sub>cd</sub>), ω = 1 − √(1 − 2μ), A<sub>s</sub> = ω × b × d × f<sub>cd</sub> ÷ f<sub>yd</sub>", "DIN EN 1992-1-1, 6.1"],
    ["Querkraft", "V<sub>Rd,max</sub> = b × z × 0,75 × f<sub>cd</sub> ÷ (1,2 + 1 ÷ 1,2), Bügel mit cot θ = 1,2", "DIN EN 1992-1-1/NA, 6.2.3"],
    ["Betondeckung", "außen 4 cm, innen 2 cm, dazu Bügel Ø 8", "DIN EN 1992-1-1/NA, 4.4.1"]];
  return `<section class="kasten"><details><summary>Lasten, Formeln und Normen</summary>
    <table>${zeilen.map(z => `<tr>${z.map(t => `<td>${t}</td>`).join("")}</tr>`).join("")}</table></details></section>`;
}

// Ansicht eines Giebels von außen: Dachlinie, Pfetten, Öffnungen und Stürze, alles im gleichen Maßstab.
function giebelZeichnen(ort, e, d, dg, r) {
  const px = 460 / e.breite, boden = 60 + (dg.drempel + d.firsthoehe) * px;
  const X = x => 50 + x * px, Y = z => boden - z * px;
  const kasten = (art, x, z, b, h) => `<rect class="${art}" x="${X(x)}" y="${Y(z + h)}" width="${b * px}" height="${h * px}"/>`;
  let bild = `<path class="wandflaeche" d="M${X(0)} ${Y(0)}V${Y(dg.drempel)}L${X(e.breite / 2)} ${Y(dg.drempel + d.firsthoehe)}L${X(e.breite)} ${Y(dg.drempel)}V${Y(0)}Z"/>`;
  r.stuerze.forEach((s, i) => {
    if (s.o.ort !== ort) return;
    bild += kasten("oeffnungsflaeche", s.o.abstand, s.o.bruestung, s.o.breite, s.o.hoehe) +
      kasten(s.unterDach ? "sturz" : "sturz falsch", s.o.abstand - AUFLAGER, s.oben, s.laenge, s.balken.h) +
      text(X(s.o.abstand + s.o.breite / 2), Y(s.o.bruestung + s.o.hoehe / 2) + 6, i + 1);
  });
  for (const p of r.giebel.pfetten) bild += quadrat("pfette", X(p.x), Y(p.z), 10);
  bild += text(280, 30, `Firsthöhe ${m(dg.drempel + d.firsthoehe)} m über Fußboden`) + text(280, boden + 28, `Breite ${m(e.breite)} m`);
  return `<figure><figcaption>${ORTE[ort]}</figcaption><svg viewBox="0 0 560 ${boden + 40}" role="img" aria-label="Ansicht ${ORTE[ort]}">${bild}</svg></figure>`;
}

// Ansicht einer Traufseite: Drempelstützen und Ringbalken.
function traufseiteZeichnen(e, dg, r) {
  const px = 1000 / (e.laenge + 1), t = dg.wanddicke / 100, boden = 20 + dg.drempel * px;
  let bild = `<rect class="wandflaeche" x="${50 - t / 2 * px}" y="20" width="${(e.laenge + t) * px}" height="${dg.drempel * px}"/>`;
  for (let i = 0; i <= r.felder; i++) {
    bild += `<rect class="drempelstuetze" x="${50 + (i * r.abstand - r.stuetze.b / 2) * px}" y="${20 + r.ring.h * px}" width="${r.stuetze.b * px}" height="${r.stuetze.hoehe * px}"/>`;
  }
  bild += `<rect class="ringbalken" x="${50 - t / 2 * px}" y="20" width="${(e.laenge + t) * px}" height="${r.ring.h * px}"/>`;
  bild += text(550, boden + 28, `Länge ${m(e.laenge)} m, Stützen alle ${m(r.abstand)} m`);
  return `<figure class="breit"><figcaption>Traufseite (zweimal vorhanden)</figcaption><svg viewBox="0 0 1100 ${boden + 40}" role="img" aria-label="Ansicht der Drempelwand">${bild}</svg></figure>`;
}

// Wechselt den sichtbaren Bereich.
function bereichZeigen(name) {
  for (const knopf of document.querySelectorAll("#bereiche button")) {
    const aktiv = knopf.dataset.bereich === name;
    document.getElementById(knopf.dataset.bereich).hidden = !aktiv;
    knopf.setAttribute("aria-current", aktiv);
    if (aktiv) document.getElementById("frage").textContent = knopf.dataset.frage;
  }
}
document.getElementById("bereiche").addEventListener("click", ereignis => {
  if (ereignis.target.dataset.bereich) bereichZeigen(ereignis.target.dataset.bereich);
});

// Eingaben: Die Öffnungen werden zuerst in die Liste übernommen, dann wird gerechnet.
formularDg.addEventListener("input", ereignis => {
  const { nr, feld } = ereignis.target.dataset;
  if (nr !== undefined) oeffnungen[nr][feld] = ereignis.target.value;
  if (feld === "ort") oeffnungenZeigen();
  dachgeschossZeigen();
});
formularDg.addEventListener("submit", ereignis => ereignis.preventDefault());
formularDg.addEventListener("click", ereignis => {
  const nr = ereignis.target.dataset.loeschen;
  if (nr !== undefined) oeffnungen.splice(nr, 1);
  else if (ereignis.target.id === "oeffnung-neu") oeffnungen.push({ ...oeffnungen[0] || { ort: "innen", breite: "0,885", hoehe: "2,01", bruestung: "0", abstand: "0", dicke: "11,5", anzahl: "1" } });
  else return;
  oeffnungenZeigen();
  dachgeschossZeigen();
});

bereichZeigen("dach");
oeffnungenZeigen();
dachgeschossZeigen();
