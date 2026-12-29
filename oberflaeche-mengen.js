// Oberfläche für den Bereich Mengen: Beton und Holz je Bauteil und als Summe.

const kubik = v => `${v.toFixed(2).replace(".", ",")} m³`;

function mengenZeigen() {
  const ausgabe = document.getElementById("ausgabe-mengen");
  if (!geschosse) {
    ausgabe.innerHTML = `<ul class="fehlerliste"><li>Der Bereich OG und EG hat noch kein Ergebnis. Bitte dort zuerst die Eingaben prüfen.</li></ul>`;
    return;
  }
  const { e, d } = dach, { dg, r: rDg } = dachgeschoss, { gs, r } = geschosse;
  const beton = betonmengen(e, dg, rDg, gs, r), holz = holzBerechnen(e, d, rDg);
  const summen = gruppensummen(beton);
  const summeBeton = beton.reduce((s, z) => s + z.volumen, 0), summeHolz = holz.reduce((s, z) => s + z.volumen, 0);
  const zahl = (titel, wert, art) => `<article class="karte ${art}"><h2>${titel}</h2><div class="zahl">${wert}</div></article>`;
  const kopf = zellen => `<tr>${zellen.map(z => `<th>${z}</th>`).join("")}</tr>`;
  // Zwei Maße sind Dicke und Fläche, drei Maße sind Breite, Höhe und Länge.
  const massText = x => x.length === 2 ? `${cm(x[0])} cm dick, ${m(x[1])} m²` : `${cm(x[0])}/${cm(x[1])} cm, ${m(x[2])} m`;
  // Eine Warnung, wenn irgendwo ein Querschnitt nicht reicht. Dann stimmen auch die Mengen nicht.
  const alles = [rDg.ring, rDg.stuetze, ...rDg.stuerze.map(s => s.balken), ...r.stuerze.map(s => s.balken), r.fundamente, ...holz,
    ...[r.og, r.eg].flatMap(g => [g.decke, g.aussen, g.mitte, g.stuetzeAussen, g.stuetzeMitte])];

  ausgabe.innerHTML = `
    ${alles.every(x => x.passt) ? "" : achtung("Mindestens ein Bauteil reicht mit diesen Eingaben nicht aus. Bitte die roten Hinweise in den anderen Bereichen prüfen, sonst können die Mengen zu klein sein.")}
    <section class="karten drei">${zahl("Stahlbeton", kubik(summeBeton), "beton")}${zahl("davon Deckenbeton", kubik(summen.Decken), "beton")}${zahl("Holz", kubik(summeHolz), "beton")}</section>
    <section class="kasten"><h2>Gesamtmengen Stahlbeton</h2><table>${kopf(["Gruppe", "Beton"])}
      ${Object.entries(summen).map(([name, v]) => `<tr><td>${name}</td><td>${kubik(v)}</td></tr>`).join("")}
      <tr class="summe"><td>Zusammen</td><td>${kubik(summeBeton)}</td></tr></table></section>
    <section class="kasten"><h2>Stahlbeton je Bauteil</h2><table>${kopf(["Bauteil", "Anzahl", "Abmessung", "Je Stück", "Zusammen"])}
      ${beton.map(z => `<tr><td>${z.name}</td><td>${z.anzahl}</td><td>${massText(z.mass)}</td><td>${z.volumen === 0 ? "–" : (z.volumen / z.anzahl).toFixed(3).replace(".", ",") + " m³"}</td><td>${kubik(z.volumen)}</td></tr>`).join("")}</table>
      <p class="hinweis">Nichts zählt doppelt: Die Decke geht durch, der Unterzug zählt ab Unterkante Decke und die Stütze bis Unterkante Unterzug. Die Treppenöffnung ist abgezogen, die Treppe selbst fehlt.</p></section>
    <section class="kasten"><h2>Holz je Bauteil</h2><table>${kopf(["Bauteil", "Anzahl", "Querschnitt", "Länge", "Ausnutzung", "Zusammen"])}
      ${holz.map(z => `<tr><td>${z.name}</td><td>${z.anzahl}</td><td>${z.b / 10}/${z.h / 10} cm</td><td>${m(z.von)} m</td>
        <td class="${z.passt ? "" : "nicht-ok"}">${z.ausnutzung ? Math.ceil(z.ausnutzung * 100) + " %" : z.name.startsWith("Fuß") ? "liegt auf" : "siehe Dach"}</td><td>${kubik(z.volumen)}</td></tr>`).join("")}
      <tr class="summe"><td colspan="5">Zusammen</td><td>${kubik(summeHolz)}</td></tr></table>
      <p class="hinweis">Nadelholz C24 nach DIN EN 1995-1-1 mit NA. Pfetten: Biegung, Schub und Durchbiegung zwischen den Pfosten. Pfosten: Knicken und Druck quer zur Faser der Pfette. Kopfbänder, Zangen, Verschnitt, Stöße und Verbindungen fehlen.</p></section>`;
}
