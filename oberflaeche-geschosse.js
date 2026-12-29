// Oberfläche für den Bereich OG und EG.

const formularGs = document.getElementById("eingaben-gs");
let geschosse = null;        // letztes gültiges Ergebnis { gs, r }

// Beispiel beim Start, als Text wie eingetippt.
const wandoeffnungen = [
  { geschoss: "OG", ort: "aussen", breite: "1,51", oberkante: "2,16", dicke: "30", anzahl: "4" },
  { geschoss: "OG", ort: "innen", breite: "0,885", oberkante: "2,01", dicke: "11,5", anzahl: "5" },
  { geschoss: "EG", ort: "aussen", breite: "1,51", oberkante: "2,26", dicke: "30", anzahl: "4" },
  { geschoss: "EG", ort: "innen", breite: "0,885", oberkante: "2,01", dicke: "11,5", anzahl: "5" }
];

function wandoeffnungenZeigen() {
  const auswahl = (i, feld, werte, aktuell) => `<select data-nr="${i}" data-feld="${feld}">${Object.entries(werte)
    .map(([wert, name]) => `<option value="${wert}" ${wert === aktuell ? "selected" : ""}>${name}</option>`).join("")}</select>`;
  document.getElementById("wandoeffnungen").innerHTML = wandoeffnungen.map((o, i) => `
    <fieldset class="oeffnung"><legend>Öffnung ${i + 1}</legend>
      <label>Geschoss <span>${auswahl(i, "geschoss", { OG: "OG", EG: "EG" }, o.geschoss)}</span></label>
      <label>Wand <span>${auswahl(i, "ort", { aussen: "Außenwand", innen: "Innenwand" }, o.ort)}</span></label>
      ${Object.entries(EINGABEN_WANDOEFFNUNG).map(([feld, regel]) =>
        `<label>${regel.name} <span><input data-nr="${i}" data-feld="${feld}" value="${o[feld].replace(/"/g, "&quot;")}" inputmode="decimal"> ${regel.einheit}</span></label>`).join("")}
      <button type="button" data-loeschen="${i}">Entfernen</button></fieldset>`).join("");
}

function geschosseZeigen() {
  geschosse = null;
  const gs = {};
  for (const feld in EINGABEN_GESCHOSSE) gs[feld] = zahlLesen(formularGs.elements[feld].value);
  for (const feld in EINGABEN_FUNDAMENT) {
    const wert = formularGs.elements[feld].value;
    gs[feld] = wert.trim() === "" ? null : zahlLesen(wert);
  }
  gs.mitteStreifen = formularGs.elements.mitteStreifen.checked;
  gs.oeffnungen = wandoeffnungen.map(o => {
    const zahlen = { geschoss: o.geschoss, ort: o.ort };
    for (const feld in EINGABEN_WANDOEFFNUNG) zahlen[feld] = zahlLesen(o[feld]);
    return zahlen;
  });
  const fehler = dachgeschoss ? geschossePruefen(dach.e, gs)
    : ["Der Bereich Dachgeschoss hat noch kein Ergebnis. Bitte dort zuerst die Eingaben prüfen."];
  const liste = document.getElementById("fehler-gs"), ausgabe = document.getElementById("ausgabe-gs");
  liste.innerHTML = fehler.map(f => `<li>${f}</li>`).join("");
  liste.hidden = fehler.length === 0;
  ausgabe.hidden = fehler.length > 0;
  if (fehler.length > 0) return;

  const r = geschosseBerechnen(dach.e, dach.d, dachgeschoss.dg, dachgeschoss.r, gs);
  geschosse = { gs, r };
  ausgabe.innerHTML = geschossTabelle("OG", r.og, r) + geschossTabelle("EG", r.eg, r) + geschossStuerze(r) + fundamentTabelle(r, gs) +
    `<section class="zeichnungen">${querschnittGebaeude(dach.e, dach.d, dachgeschoss, gs, r)}${deckenplan(dach.e, dachgeschoss.dg, gs, r)}</section>
    <p class="hinweis">Nicht geprüft: Treppe und Ränder der Treppenöffnung, Durchstanzen, Rissbreite, Verankerung, genaue Durchbiegung, Momente in den Randstützen (angenommen sind 20 % Ausmitte),
    Aussteifung gegen Wind und Erdbeben, Setzungen, Bewehrung der Bodenplatte und Fundamente, Brandschutz und Schallschutz.</p>`;
}

// Tabelle eines Geschosses mit Abmessung, Bewehrung und Rechenweg.
function geschossTabelle(name, g, r) {
  const k = g.decke, je = s => s ? `Ø ${s.durchmesser} alle ${cm(s.abstand)} cm` : "passt nicht";
  const zeile = (teil, mass, stahl, last, moment, passt) =>
    `<tr><td>${teil}</td><td>${mass}</td><td>${stahl}</td><td>${last}</td><td>${moment}</td><td class="${passt ? "" : "nicht-ok"}">${passt ? "reicht" : "reicht nicht"}</td></tr>`;
  const balken = (teil, b) => zeile(teil, `${cm(b.b)}/${cm(b.h)} cm`, `${stabText(b.staebe)} oben und unten, Bügel ${buegelText(b.querkraft)}`,
    `${m(b.qGesamt)} kN/m`, `${m(b.biegung.M)} kNm`, b.passt);
  const stuetze = (teil, s) => zeile(teil, `${cm(s.b)}/${cm(s.t)} cm`, `${stabText(s.staebe)}, Bügel Ø 8 alle ${cm(s.buegel)} cm`, `${m(s.N)} kN`, "", s.passt);
  const momente = r.felder > 1 ? "" : " (ein Feld)";
  return `<section class="kasten"><h2>${name === "OG" ? "Obergeschoss" : "Erdgeschoss"}</h2>
    <table><tr>${["Bauteil", "Abmessung", "Bewehrung", "Bemessungslast", "Moment", "Ergebnis"].map(t => `<th>${t}</th>`).join("")}</tr>
    ${zeile(`Decke über ${name}`, `${cm(k.h)} cm dick`, `unten ${je(k.stahlUnten)}, oben über der Mitte ${je(k.stahlOben)}`, `${m(k.p)} kN/m²`, `${m(k.MFeld)} / ${m(k.MStuetze)} kNm/m`, k.passt)}
    ${balken("Unterzug außen, 2 Stück", g.aussen)}${balken("Unterzug Mitte", g.mitte)}
    ${stuetze(`Stützen außen, ${2 * (r.felder + 1)} Stück`, g.stuetzeAussen)}${stuetze(`Stützen Mitte, ${r.felder + 1} Stück`, g.stuetzeMitte)}</table>
    <details><summary>Rechenweg und Normen</summary><ol>
      <li>Decke: Eigenlast und Fußboden × 1,35 = ${m(k.g)}, Nutzlast und Trennwände × 1,5 = ${m(k.q)}, zusammen ${m(k.p)} kN/m². DIN EN 1990 und 1991-1-1 mit NA</li>
      ${k.P ? `<li>Auf der Decke steht ein Mittelpfosten mit ${m(k.P)} kN, ${m(k.x)} m neben der Achse. Er verteilt sich auf ${m(k.breiteM)} m Breite, das gibt ${m(k.MP)} kNm/m dazu. DAfStb Heft 240</li>` : ""}
      <li>Moment über der Mitte: ${m(k.p)} × ${m(k.l)}² ÷ 8${k.P ? ` + ${m(k.MP)}` : ""} = ${m(k.MStuetze)} kNm/m, nötig ${m(k.oben.as || 0)} cm²/m. Im Feld ${m(k.MFeld)} kNm/m, nötig ${m(k.unten.as || 0)} cm²/m.</li>
      <li>Querkraft der Decke ${m(k.V)} kN/m, ohne Bügel erlaubt ${m(k.VRdc)} kN/m. Schlankheit l/d = ${m(k.schlankheit)}, erlaubt 26. DIN EN 1992-1-1, 6.2.2 und 7.4.2</li>
      <li>Unterzug außen: halbes Deckenfeld ${m(0.5 * k.p * k.l)} + Wand${name === "OG" ? " und Dach" : ""} ${m(g.qAussen - 0.5 * k.p * k.l)} + Eigengewicht = ${m(g.aussen.qGesamt)} kN/m.</li>
      <li>Unterzug Mitte: 1,25 × ${m(k.p)} × ${m(k.l)} = ${m(DURCHLAUF * k.p * k.l)}${name === "EG" ? ` + Mittelwand ${m(g.qMitte - DURCHLAUF * k.p * k.l)}` : ""} + Eigengewicht = ${m(g.mitte.qGesamt)} kN/m.</li>
      <li>Unterzüge${momente}: M = q × l² ÷ 8 mit l = ${m(r.abstand)} m. Das deckt Feld und Stütze ab. Nötig sind außen ${m(g.aussen.biegung.as || 0)} cm² und in der Mitte ${m(g.mitte.biegung.as || 0)} cm².${name === "OG" && !r.ueberStuetze ? " Die Dachpfosten stehen nicht über den Stützen, ihre Last zählt deshalb in Feldmitte." : ""}</li>
      <li>Stützen: Auflagerkraft des Unterzugs, ${name === "OG" ? "Dachpfosten" : "Stütze aus dem OG"} und Eigengewicht. Tragfähigkeit nur aus Beton: außen ${m(g.stuetzeAussen.NRd)} kN, Mitte ${m(g.stuetzeMitte.NRd)} kN. Schlankheit ${m(g.stuetzeAussen.lambda)} und ${m(g.stuetzeMitte.lambda)}. DIN EN 1992-1-1, 5.8 und 6.1</li>
    </ol></details></section>`;
}

function geschossStuerze(r) {
  return `<section class="kasten"><h2>Stürze</h2>
    <table><tr>${["Nr.", "Geschoss", "Wand", "Anzahl", "Breite/Höhe", "Länge", "Stäbe unten", "Bügel", "Moment"].map(t => `<th>${t}</th>`).join("")}</tr>
    ${r.stuerze.map((s, i) => `<tr><td>${i + 1}</td><td>${s.o.geschoss}</td><td>${s.o.ort === "aussen" ? "Außenwand" : "Innenwand"}</td><td>${s.o.anzahl}</td>
      <td>${cm(s.balken.b)}/${cm(s.balken.h)} cm</td><td>${m(s.laenge)} m</td><td>${stabText(s.balken.staebe)}</td><td>${buegelText(s.balken.querkraft)}</td><td>${m(s.balken.biegung.M)} kNm</td></tr>
      ${s.balken.passt && s.platz ? "" : `<tr><td></td><td colspan="8" class="nicht-ok">${s.balken.passt ? "" : "Kein Querschnitt der Liste reicht aus. "}${s.platz ? "" : "Der Sturz passt nicht unter die Decke."}</td></tr>`}`).join("")}</table>
    <p class="hinweis">Last: Mauerwerk im Dreieck unter 60° und in Außenwänden 1 m Deckenstreifen. Liegt eine Öffnung direkt unter einem Unterzug, kann der Unterzug den Sturz ersetzen.</p></section>`;
}

function fundamentTabelle(r, gs) {
  const f = r.fundamente, k = f.mitte;
  const zeile = (name, mass, last, noetig) => `<tr><td>${name}</td><td>${mass}</td><td>${last}</td><td class="${noetig > gs.sohlwiderstand + 0.000001 ? "nicht-ok" : ""}">${m(noetig)} kN/m²</td></tr>`;
  const aussen = (name, s) => zeile(name, `${cm(s.b)} cm breit, ${cm(f.dicke)} cm hoch`, `${m(s.q)} kN/m`, s.noetig);
  return `<section class="kasten"><h2>Gründung</h2>
    <table><tr><th>Bauteil</th><th>Abmessung</th><th>Last</th><th>Nötiger Sohlwiderstand</th></tr>
    <tr><td>Bodenplatte</td><td>${cm(gs.bodenplatte / 100)} cm dick</td><td>nicht bemessen</td><td></td></tr>
    ${aussen("Streifen unter den Traufwänden", f.traufe)}${aussen("Streifen unter den Giebelwänden", f.giebel)}
    ${zeile(k.streifen ? "Streifen in der Mitte" : `Einzelfundamente Mitte, ${k.anzahl} Stück`,
      k.streifen ? `${cm(k.b)} cm breit, ${cm(k.h)} cm hoch` : `${m(k.b)} × ${m(k.b)} m, ${cm(k.h)} cm hoch`, `${m(k.N)} kN je Stütze`, k.noetig)}</table>
    ${f.dicke < 0.4 ? achtung("Die Fundamentsohle liegt zu hoch.") : ""}
    ${f.noetig > gs.sohlwiderstand + 0.000001 ? achtung(`Diese Maße brauchen einen Boden mit mindestens ${Math.ceil(f.noetig)} kN/m². Eingegeben sind ${m(gs.sohlwiderstand)} kN/m².`) : ""}
    <p class="hinweis">Nötiger Sohlwiderstand = Last ÷ Fläche + Eigengewicht des Fundaments (× 1,35). DIN EN 1997-1 mit DIN 1054. Leere Maßfelder berechnet das Programm. Die Höhe in der Mitte gilt für unbewehrten Beton, bewehrte Fundamente sind flacher.</p></section>`;
}

// Querschnitt durch das ganze Gebäude, maßstäblich.
function querschnittGebaeude(e, d, { dg, r: rDg }, gs, r) {
  const t = dg.wanddicke / 100, hoch = gs.hoeheEG + gs.hoeheOG;
  const oben = hoch + dg.drempel + d.firsthoehe, breite = e.breite + 2 * e.traufe + 0.4;
  const unten = Math.max(gs.gruendung, gs.bodenplatte / 100 + r.fundamente.mitte.h);      // tiefster Punkt
  const px = Math.min(520 / breite, 620 / (oben + unten));
  const X = x => 280 + (x - e.breite / 2) * px, Y = z => 15 + (oben - z) * px;
  // Rechteck mit der Mitte x, der Unterkante z, der Breite b und der Höhe h
  const kasten = (art, x, z, b, h) => `<rect class="${art}" x="${X(x - b / 2)}" y="${Y(z + h)}" width="${b * px}" height="${h * px}"/>`;
  const f = r.fundamente, mitte = e.breite / 2;
  let bild = kasten("fundament", mitte, -gs.bodenplatte / 100, e.breite + t, gs.bodenplatte / 100);
  for (const x of [0, e.breite]) bild += kasten("fundament", x, -gs.gruendung, f.traufe.b, f.dicke);
  bild += kasten("fundament", mitte, -gs.bodenplatte / 100 - f.mitte.h, f.mitte.b, f.mitte.h);
  let boden = 0;
  for (const g of [r.eg, r.og]) {
    const ok = boden + g.hoehe;                                     // Oberkante der Decke darüber
    for (const [x, balken, stuetze, dicke] of [[0, g.aussen, g.stuetzeAussen, t], [e.breite, g.aussen, g.stuetzeAussen, t], [mitte, g.mitte, g.stuetzeMitte, g.stuetzeMitte.b]]) {
      bild += kasten("stuetze", x, boden, dicke, stuetze.hoehe) + kasten("unterzug", x, ok - balken.h, balken.b, balken.h);
    }
    bild += kasten("decke", mitte, ok - g.decke.h, e.breite + t, g.decke.h);
    bild += text(X(e.breite * 0.25), Y(boden + g.hoehe * 0.45), `${m(g.hoehe)} m`);
    boden = ok;
  }
  for (const x of [0, e.breite]) {
    bild += kasten("stuetze", x, boden, t, rDg.stuetze.hoehe) + kasten("unterzug", x, boden + rDg.stuetze.hoehe, t, rDg.ring.h);
  }
  const dachPunkt = x => boden + dg.drempel + Math.min(x, e.breite - x) * Math.tan(e.neigung * Math.PI / 180);
  for (const p of rDg.giebel.pfetten) bild += linie("pfosten", X(p.x), Y(boden), X(p.x), Y(dachPunkt(p.x)));
  for (const x of [-e.traufe, e.breite + e.traufe]) bild += linie("sparren", X(mitte), Y(dachPunkt(mitte)), X(x), Y(dachPunkt(x)));
  return `<figure><figcaption>Querschnitt des Gebäudes</figcaption><svg viewBox="0 0 560 ${Y(-unten) + 15}" role="img" aria-label="Querschnitt des Gebäudes">${bild}</svg></figure>`;
}

// Draufsicht auf eine Decke mit Unterzügen, Stützen und Treppenöffnung.
function deckenplan(e, dg, gs, r) {
  const t = dg.wanddicke / 100, px = Math.min(500 / (e.breite + t), 620 / (e.laenge + t));
  const X = x => 280 + (x - e.breite / 2) * px, Y = y => 20 + (y + t / 2) * px;
  let bild = `<rect class="wandflaeche" x="${X(-t / 2)}" y="${Y(-t / 2)}" width="${(e.breite + t) * px}" height="${(e.laenge + t) * px}"/>`;
  if (gs.treppeLaenge && gs.treppeBreite) {
    bild += `<rect class="treppe" x="${X(t / 2)}" y="${Y(t / 2)}" width="${gs.treppeBreite * px}" height="${gs.treppeLaenge * px}"/>` +
      text(X(t / 2 + gs.treppeBreite / 2), Y(t / 2 + gs.treppeLaenge / 2), "Treppe");
  }
  for (const [x, balken] of [[0, r.og.aussen], [e.breite / 2, r.og.mitte], [e.breite, r.og.aussen]]) {
    bild += `<rect class="unterzug" x="${X(x - balken.b / 2)}" y="${Y(-t / 2)}" width="${balken.b * px}" height="${(e.laenge + t) * px}"/>`;
    const s = x === e.breite / 2 ? r.og.stuetzeMitte : r.og.stuetzeAussen, quer = x === e.breite / 2 ? s.b : s.t;
    for (let i = 0; i <= r.felder; i++) {
      bild += `<rect class="stuetze" x="${X(x - quer / 2)}" y="${Y(i * r.abstand - s.b / 2)}" width="${quer * px}" height="${s.b * px}"/>`;
    }
  }
  return `<figure><figcaption>Decke über OG, Unterzüge und Stützen</figcaption><svg viewBox="0 0 560 ${Y(e.laenge) + 45}" role="img" aria-label="Plan der Decke über dem OG">${bild}
    ${text(280, Y(e.laenge) + 38, `${m(e.breite)} × ${m(e.laenge)} m, Stützen alle ${m(r.abstand)} m`)}</svg></figure>`;
}

formularGs.addEventListener("input", ereignis => {
  const { nr, feld } = ereignis.target.dataset;
  if (nr !== undefined) wandoeffnungen[nr][feld] = ereignis.target.value;
  allesZeigen();
});
formularGs.addEventListener("submit", ereignis => ereignis.preventDefault());
formularGs.addEventListener("click", ereignis => {
  const nr = ereignis.target.dataset.loeschen;
  if (nr !== undefined) wandoeffnungen.splice(nr, 1);
  else if (ereignis.target.id === "wandoeffnung-neu") wandoeffnungen.push({ geschoss: "OG", ort: "aussen", breite: "1,01", oberkante: "2,16", dicke: "30", anzahl: "1" });
  else return;
  wandoeffnungenZeigen();
  allesZeigen();
});
