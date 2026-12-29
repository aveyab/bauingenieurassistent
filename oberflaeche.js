// Oberfläche: Eingaben lesen und Ergebnisse anzeigen.

const formular = document.getElementById("eingaben");
let dach = null;   // letztes gültiges Dach { e, d }, die anderen Bereiche rechnen damit weiter

function aktualisieren() {
  const e = {
    dachform: formular.elements.dachform.value,
    schneezone: formular.elements.schneezone.value,
    windzone: formular.elements.windzone.value,
    schneefang: formular.elements.schneefang.checked
  };
  for (const feld in EINGABEN) e[feld] = zahlLesen(formular.elements[feld].value);
  const lage = formular.elements.mittelpfette.value;
  e.mittelpfette = lage.trim() === "" ? null : zahlLesen(lage);

  // Felder, die es bei einer Dachform nicht gibt, ausblenden und fest belegen.
  document.getElementById("feld-laenge").hidden = e.dachform === "zeltdach";
  const hatGiebel = e.dachform === "satteldach" || e.dachform === "pultdach";
  document.getElementById("feld-ortgang").hidden = !hatGiebel;
  document.getElementById("feld-mittelpfette").hidden = e.dachform !== "satteldach";
  if (e.dachform === "zeltdach") e.laenge = e.breite;    // quadratischer Grundriss
  if (!hatGiebel) e.ortgang = 0;                         // kein Giebel

  const fehler = eingabenPruefen(e);
  for (const feld of [...Object.keys(EINGABEN), "mittelpfette"]) {
    formular.elements[feld].classList.toggle("falsch", fehler.some(f => f.feld === feld));
  }
  const liste = document.getElementById("fehler");
  liste.innerHTML = fehler.map(f => `<li>${f.text}</li>`).join("");
  liste.hidden = fehler.length === 0;
  document.getElementById("ausgabe").hidden = fehler.length > 0;
  dach = null;
  if (fehler.length > 0) return;   // mit falschen Eingaben wird nicht gerechnet

  const d = dachBerechnen(e);
  dach = { e, d };
  kartenZeigen(e, d);
  eurocodeZeigen(e, d);
  isometrieZeichnen(e, d);
  querschnittZeichnen(e, d);
  draufsichtZeichnen(e, d);
}

// Beschreibt ein Bauteil, zum Beispiel "40 Schifter, 0,87 bis 4,33 m lang".
function teilText(t, wort) {
  const mass = m(t.von) === m(t.bis) ? m(t.von) : `${m(t.von)} bis ${m(t.bis)}`;
  return `${t.anzahl} ${t.name}, ${mass} m ${wort}`;
}

// Eine Ergebniskarte: Anzahl, wichtige Maße und Rechenweg.
function karte(art, titel, anzahl, angaben, rechenweg) {
  return `<article class="karte ${art}"><h2>${titel}</h2><div class="zahl">${anzahl}</div>
    <ul>${angaben.map(t => `<li>${t}</li>`).join("")}</ul>
    <h3>Rechenweg</h3><ol>${rechenweg.map(t => `<li>${t}</li>`).join("")}</ol></article>`;
}

function kartenZeigen(e, d) {
  const weg = d.seiten ? rechenwegGiebeldach(e, d) : rechenwegWalmdach(e, d);   // nur Giebeldächer haben "seiten"
  const pfostenAngaben = d.pfosten.map(t => teilText(t, "hoch"));
  if (d.pfostenAbstandIst > 0) pfostenAngaben.push(`Größter Abstand: ${m(d.pfostenAbstandIst)} m`);

  document.getElementById("karten").innerHTML =
    karte("pfosten", "Pfosten", d.pfostenAnzahl, pfostenAngaben, weg.pfosten) +
    karte("sparren", "Sparren", d.sparrenAnzahl,
      [...d.sparren.map(t => teilText(t, "lang")), `Größter Abstand: ${m(d.sparrenAbstandIst)} m`], weg.sparren) +
    karte("pfetten", "Pfetten", d.pfettenAnzahl, d.pfetten.map(t => teilText(t, "lang")), weg.pfetten);
}

// Dieser Teil des Rechenwegs ist bei allen Dachformen gleich.
function wegSparrenlaenge(e, d) {
  return `Länge: (${m(d.grundmass)} + ${m(d.ueberstaende)}) ÷ cos ${String(e.neigung).replace(".", ",")}° = ${m(d.sparrenLaenge)} m.`;
}
function wegMittelpfetten(e, d) {
  const schraege = `Schräge von der Wand bis zum First: ${m(d.grundmass)} ÷ cos ${String(e.neigung).replace(".", ",")}° = ${m(d.schraegeLaenge)} m.`;
  if (mittelpfetteVorgegeben(e)) {
    return [schraege, `Die Mittelpfette liegt ${m(e.mittelpfette)} m neben der Wandachse. Das längste Sparrenfeld ist ${m(d.laengstesFeld)} m, erlaubt sind ${m(e.stuetzweite)} m.`];
  }
  return d.stuetzFelder === 1
    ? [schraege, `Das ist höchstens ${m(e.stuetzweite)} m, also keine Mittelpfetten nötig.`]
    : [schraege, `Das ist mehr als ${m(e.stuetzweite)} m, also ${d.stuetzFelder} Stützfelder. Dafür braucht jede Dachseite ${d.stuetzFelder - 1} Mittelpfette(n).`];
}

function rechenwegGiebeldach(e, d) {
  const mittel = d.seiten * d.mittelpfetten.length;
  const pfettenMitPfosten = 1 + mittel;
  return {
    pfosten: [
      `${m(e.laenge)} m ÷ ${m(e.pfostenabstand)} m, aufgerundet: ${d.pfostenFelder} Felder.`,
      `${d.pfostenFelder} + 1 = ${d.pfostenJePfette} Pfosten je Pfette.`,
      `Pfosten stehen unter ${pfettenMitPfosten} Pfette(n): ${d.pfostenJePfette} × ${pfettenMitPfosten} = ${d.pfostenAnzahl}.`,
      `Fußpfetten liegen auf der Wand und brauchen keine Pfosten.`],
    sparren: [
      `Dachlänge: ${m(e.laenge)} + 2 × ${m(e.ortgang)} = ${m(d.dachlaenge)} m.`,
      `${m(d.dachlaenge)} m ÷ ${m(e.sparrenabstand)} m, aufgerundet: ${d.sparrenFelder} Felder.`,
      `${d.sparrenFelder} + 1 = ${d.sparrenJeSeite} je Seite, mal ${d.seiten} Seite(n) = ${d.sparrenAnzahl}.`,
      wegSparrenlaenge(e, d)],
    pfetten: [
      ...wegMittelpfetten(e, d),
      `1 First + ${d.seiten} Fuß + ${mittel} Mittel = ${d.pfettenAnzahl} Pfetten.`,
      `Länge = Dachlänge mit Überstand = ${m(d.dachlaenge)} m.`]
  };
}

function rechenwegWalmdach(e, d) {
  const zelt = e.dachform === "zeltdach";
  const ringPfosten = d.ringe.map(r =>
    `Ring aus Mittelpfetten: 2 × (${r.felderLang} + ${r.felderKurz}) Felder = ${2 * (r.felderLang + r.felderKurz)} Pfosten. Eckpfosten zählen nur einmal.`);
  const firstPfette = zelt ? 0 : 1;
  return {
    pfosten: [
      zelt ? `Unter der Spitze steht 1 Pfosten.`
           : `First: ${m(d.firstlaenge)} m ÷ ${m(e.pfostenabstand)} m, aufgerundet ${d.firstPfostenFelder}, plus 1 = ${d.firstPfostenFelder + 1} Pfosten.`,
      ...ringPfosten,
      `Zusammen ${d.pfostenAnzahl}. Die Fußpfetten liegen auf der Wand und brauchen keine Pfosten.`],
    sparren: [
      zelt ? `Normalsparren: 1 in der Mitte jeder Seite = 4.`
           : `First: ${m(e.laenge)} − ${m(e.breite)} = ${m(d.firstlaenge)} m. Geteilt durch ${m(e.sparrenabstand)} m, aufgerundet: ${d.firstFelder} Felder.`,
      ...(zelt ? [] : [`Normalsparren: 2 × (${d.firstFelder} + 1) an den Längsseiten + 2 an den Walmseiten = ${d.sparren[0].anzahl}.`]),
      wegSparrenlaenge(e, d),
      `Gratsparren: 1 je Ecke = 4.`,
      `Schifter: ${m(d.eckbreite)} m ÷ ${m(e.sparrenabstand)} m, aufgerundet ${d.eckFelder} Felder, minus 1 = ${d.schifterJeEcke}. An 4 Ecken auf je 2 Seiten: 8 × ${d.schifterJeEcke} = ${8 * d.schifterJeEcke}.`],
    pfetten: [
      ...wegMittelpfetten(e, d),
      `${firstPfette} First + 4 Fuß + ${4 * d.ringe.length} Mittel = ${d.pfettenAnzahl} Pfetten.`]
  };
}

// Vorbemessung der Sparren: Ergebnis, Nachweise und Rechenweg mit Quellen.
function eurocodeZeigen(e, d) {
  if (d.gebaeudehoehe > GRENZE_WINDHOEHE) {
    document.getElementById("eurocode").innerHTML = `<h2>Vorbemessung der Sparren nach Eurocode</h2>
      <p class="nicht-ok">Das Gebäude ist ${m(d.gebaeudehoehe)} m hoch. Die Windwerte im Programm gelten nur bis ${GRENZE_WINDHOEHE} m, deshalb gibt es hier keine Vorbemessung. Die Anzahl der Bauteile stimmt trotzdem.</p>`;
    return;
  }
  const p = sparrenBemessen(e, d);
  const prozent = x => `${Math.ceil(x * 100)} %`;
  const zeile = zellen => `<tr>${zellen.map(z => `<td>${z}</td>`).join("")}</tr>`;
  const nachweis = (name, wert, grenze, einheit, ausnutzung) =>
    zeile([name, `${m(wert)} ${einheit}`, `${m(grenze)} ${einheit}`,
      `<span class="${ausnutzung <= 1 ? "" : "nicht-ok"}">${prozent(ausnutzung)}</span>`]);
  const kopf = zellen => `<tr>${zellen.map(z => `<th>${z}</th>`).join("")}</tr>`;
  const name = `${p.b / 10}/${p.h / 10} cm`;

  document.getElementById("eurocode").innerHTML = `
    <h2>Vorbemessung der Sparren nach Eurocode</h2>
    ${p.passt ? `<div class="zahl">${name}</div><p>Kleinster Querschnitt der Liste aus Nadelholz C24, der alle fünf Nachweise erfüllt.</p>`
              : `<p class="nicht-ok">Kein Querschnitt der Liste reicht aus. Verkleinere den Sparrenabstand, die Stützweite oder den Überstand. Unten steht das Ergebnis für ${name}.</p>`}
    <table>${kopf(["Nachweis", "Vorhanden", "Erlaubt", "Ausnutzung"])}
      ${nachweis("Biegung", p.biegung.sigma, p.biegung.fmd, "N/mm²", p.ausnutzung.biegung)}
      ${nachweis("Schub", p.schub.tau, p.schub.fvd, "N/mm²", p.ausnutzung.schub)}
      ${nachweis("Durchbiegung am Anfang", p.wInst, p.grenzeInst, "mm", p.ausnutzung.anfang)}
      ${nachweis("Durchbiegung aus Eigenlast mit Kriechen", p.wNet, p.grenzeNet, "mm", p.ausnutzung.dauer)}
      ${nachweis("Durchbiegung am Ende", p.wFin, p.grenzeFin, "mm", p.ausnutzung.ende)}</table>
    <details><summary>Rechenweg und Normen</summary>
    <table>${kopf(["Schritt", "Rechnung", "Quelle"])}${[
      ["Schnee am Boden", `Zone ${e.schneezone}, ${m(e.gelaendehoehe)} m: s<sub>k</sub> = ${m(p.schnee.sk)} kN/m²`, "DIN EN 1991-1-3/NA"],
      ["Schnee auf dem Dach", `s = μ × s<sub>k</sub> = ${m(p.schnee.mu)} × ${m(p.schnee.sk)} = ${m(p.schnee.s)} kN/m²`, "DIN EN 1991-1-3, 5.3"],
      ["Winddruck", `w = q<sub>p</sub> × c<sub>pe</sub> = ${m(p.wind.qp)} × ${m(p.wind.cpe)} = ${m(p.wind.w)} kN/m²`, "DIN EN 1991-1-4 mit NA"],
      ["Last je Meter Sparren", `Eigenlast ${m(p.g)}, Schnee ${m(p.s)}, Wind ${m(p.w)} kN/m, rechtwinklig zum Sparren bei ${m(p.abstand)} m Abstand`, "DIN EN 1991-1-1 und Geometrie"],
      ["Bemessungslast", `${p.biegung.name}: q<sub>d</sub> = ${m(p.biegung.q)} kN/m (Eigenlast × 1,35, Schnee und Wind × 1,5, Begleitlast abgemindert)`, "DIN EN 1990 mit NA"],
      ["Biegemoment", `M = q<sub>d</sub> × l² ÷ 8 mit l = ${m(p.l)} m, mindestens Kragarm: ${m(p.biegung.M)} kNm`, "Statik, Einfeldträger"],
      ["Biegung", `σ = M ÷ W = ${m(p.biegung.sigma)} N/mm², Restquerschnitt ${p.b} × ${p.hRest} mm`, "DIN EN 1995-1-1, 6.1.6"],
      ["Schub", `τ = 1,5 × V ÷ (0,5 × b × h) = ${m(p.schub.tau)} N/mm² mit V = ${m(p.schub.V)} kN`, "DIN EN 1995-1-1, 6.1.7 mit NA"],
      ["Festigkeit", `f<sub>d</sub> = k<sub>mod</sub> × f<sub>k</sub> ÷ 1,3 mit k<sub>mod</sub> = ${m(p.biegung.kmod)}`, "DIN EN 1995-1-1, 2.4.1 und 3.1.3"],
      ["Durchbiegung", `w = 5 × q × l⁴ ÷ (384 × E × I). Grenzen: l/300 am Anfang, l/300 aus Eigenlast mit Kriechen (k<sub>def</sub> = 0,8), l/200 am Ende mit allen Lasten`, "DIN EN 1995-1-1, 7.2 mit NA"]
    ].map(zeile).join("")}</table></details>
    <p class="hinweis">Nicht geprüft: Pfetten, Pfosten, Gratsparren, Verbindungen, Windsog, Innendruck, Schneeverwehung, Schneeüberhang an der Traufe, Mannlast, Normalkraft, Durchbiegung des Überstands, Kippen, Brandschutz und Aussteifung. Gilt für Gebäude bis 10 m Höhe im Binnenland. Die Sonderregel für Schnee im Norddeutschen Tiefland fehlt.</p>`;
}

// Isometrie drehen: mit der Maus stufenlos, mit den Knöpfen um 90 Grad
mausdrehungEinrichten(document.getElementById("isometrie"));
document.getElementById("links-drehen").addEventListener("click", () => ansichtDrehen(-90));
document.getElementById("rechts-drehen").addEventListener("click", () => ansichtDrehen(90));

formular.addEventListener("input", () => { aktualisieren(); dachgeschossZeigen(); });
formular.addEventListener("submit", ereignis => ereignis.preventDefault());
aktualisieren();
