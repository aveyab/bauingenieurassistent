// Isometrie: das Dachtragwerk schräg von oben, ohne Bibliothek gezeichnet.
// Die Lage der Bauteile kommt aus derselben Funktion wie bei der Draufsicht. Hier kommt nur die Höhe dazu.

let drehung = 0;         // Drehwinkel in Grad, geändert mit der Maus oder den Knöpfen
let gezeigt = null;      // zuletzt gezeichnetes Dach, damit beim Drehen nichts neu berechnet wird

// Macht aus einem Punkt im Raum einen Punkt auf dem Bildschirm.
// In der Isometrie liegen beide waagerechten Achsen unter 30 Grad, die Höhe geht senkrecht nach oben.
function isoPunkt(x, y, z) {
  const winkel = 30 * Math.PI / 180;
  return { x: (x - y) * Math.cos(winkel), y: (x + y) * Math.sin(winkel) - z };
}

// Höhe der Dachfläche über der Wand an der Stelle (x, y). Nullpunkt ist die Dachecke wie in der Draufsicht.
function dachhoehe(e, d, x, y) {
  const dachbreite = e.breite + 2 * e.traufe;
  let vomRand = y;                                                        // Pultdach: steigt nur in eine Richtung
  if (d.seiten !== 1) vomRand = Math.min(y, dachbreite - y);              // Satteldach: der nähere Rand zählt
  if (!d.seiten) vomRand = Math.min(vomRand, x, d.dachlaenge - x);        // Walm- und Zeltdach: alle vier Ränder
  return (vomRand - e.traufe) * Math.tan(e.neigung * Math.PI / 180);
}

// Dreht einen Punkt im Grundriss um den Nullpunkt (Winkel in Grad).
function drehen(x, y, grad) {
  const winkel = grad * Math.PI / 180;
  return [x * Math.cos(winkel) - y * Math.sin(winkel), x * Math.sin(winkel) + y * Math.cos(winkel)];
}

function isometrieZeichnen(e, d) {
  gezeigt = { e, d };
  const dachbreite = e.breite + 2 * e.traufe;
  const grad = drehung + (d.seiten === 1 ? 180 : 0);            // beim Pultdach liegt die niedrige Seite zuerst vorn
  // Gedreht wird um die Mitte des Dachs, deshalb wird sie vorher in den Nullpunkt geschoben.
  const punkt = (x, y, z) => isoPunkt(...drehen(x - d.dachlaenge / 2, y - dachbreite / 2, grad), z);

  // Alle Bauteile sammeln, zuerst in Metern.
  const teile = [];
  const p = {
    linie: (art, x1, y1, x2, y2) =>
      teile.push({ art, a: punkt(x1, y1, dachhoehe(e, d, x1, y1)), b: punkt(x2, y2, dachhoehe(e, d, x2, y2)) }) && "",
    pfosten: (x, y) =>
      teile.push({ art: "pfosten", a: punkt(x, y, 0), b: punkt(x, y, dachhoehe(e, d, x, y)) }) && ""
  };
  if (d.seiten) giebeldachVonOben(e, d, p, dachbreite);
  else walmdachVonOben(e, d, p, dachbreite);

  // Vier Wände. Sichtbar sind die zwei, die vor der Gebäudemitte liegen.
  const x1 = d.seiten ? e.ortgang : e.traufe, x2 = x1 + e.laenge, y1 = e.traufe, y2 = y1 + e.breite;
  const ecken = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
  const mitte = punkt((x1 + x2) / 2, (y1 + y2) / 2, 0);
  const waende = ecken.map((ecke, i) => {
    const naechste = ecken[(i + 1) % 4];
    return {
      mass: i % 2 === 0 ? e.laenge : e.breite,
      punkte: [punkt(...ecke, 0), punkt(...naechste, 0), punkt(...naechste, -e.wandhoehe), punkt(...ecke, -e.wandhoehe)]
    };
  }).filter(w => (w.punkte[0].y + w.punkte[1].y) / 2 > mitte.y + 0.001);

  // Maßstab: Das Bild muss in jeder Drehung passen. Dafür reicht der Kreis um den Grundriss.
  // Er wird in der Isometrie zu einer Ellipse. So bleibt die Größe beim Drehen gleich.
  const radius = Math.hypot(d.dachlaenge, dachbreite) / 2;
  const halbBreit = radius * Math.sqrt(2) * Math.cos(Math.PI / 6);
  const halbHoch = radius * Math.sqrt(2) * Math.sin(Math.PI / 6);
  const steigung = Math.tan(e.neigung * Math.PI / 180);
  const hoechster = d.firsthoehe + (d.seiten === 1 ? e.traufe * steigung : 0);
  const tiefster = Math.max(e.wandhoehe, e.traufe * steigung);
  const bildhoehe = 2 * halbHoch + hoechster + tiefster;
  const px = Math.min(450 / halbBreit, 520 / bildhoehe);
  const X = q => 500 + q.x * px, Y = q => 15 + (q.y + halbHoch + hoechster) * px;

  let bild = "";
  for (const w of waende) {
    bild += `<polygon class="wandflaeche" points="${w.punkte.map(q => `${X(q)},${Y(q)}`).join(" ")}"/>`;
    const unten = { x: (w.punkte[2].x + w.punkte[3].x) / 2, y: (w.punkte[2].y + w.punkte[3].y) / 2 };
    const seite = 45 * Math.max(-1, Math.min(1, (unten.x - mitte.x) * px / 60));   // Maß neben die Wand rücken
    bild += text(X(unten) + seite, Y(unten) + 26, `${m(w.mass)} m`);
  }
  // Reihenfolge: Pfosten, dann Pfetten, dann Sparren obenauf
  for (const art of ["pfosten", "pfette", "sparren"]) {
    for (const t of teile.filter(t => t.art.startsWith(art))) bild += linie(t.art, X(t.a), Y(t.a), X(t.b), Y(t.b));
  }

  const svg = document.getElementById("isometrie");
  svg.setAttribute("viewBox", `0 0 1000 ${bildhoehe * px + 45}`);
  svg.innerHTML = bild;
}

// Dreht die Ansicht weiter und zeichnet nur die Isometrie neu.
function ansichtDrehen(grad) {
  drehung = (drehung + grad + 360) % 360;
  if (gezeigt) isometrieZeichnen(gezeigt.e, gezeigt.d);
}

// Drehen mit gedrückter Maustaste oder mit dem Finger: 2 Bildpunkte sind 1 Grad.
function mausdrehungEinrichten(svg) {
  let letztesX = null;                                 // null bedeutet: Es wird gerade nicht gezogen
  svg.addEventListener("pointerdown", ereignis => {
    // Nur die linke Maustaste dreht. Strg-Klick öffnet auf dem Mac das Kontextmenü.
    if (ereignis.button !== 0 || ereignis.ctrlKey) return;
    letztesX = ereignis.clientX;
    svg.setPointerCapture(ereignis.pointerId);         // zieht weiter, auch wenn die Maus das Bild verlässt
  });
  svg.addEventListener("pointermove", ereignis => {
    if (ereignis.buttons === 0) letztesX = null;       // Loslassen wurde verpasst, zum Beispiel außerhalb des Fensters
    if (letztesX === null) return;
    ansichtDrehen((letztesX - ereignis.clientX) / 2 % 360);
    letztesX = ereignis.clientX;
  });
  for (const ende of ["pointerup", "pointercancel", "lostpointercapture"]) {
    svg.addEventListener(ende, () => { letztesX = null; });
  }
}
