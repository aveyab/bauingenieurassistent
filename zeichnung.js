// Zeichnung: Querschnitt und Draufsicht als SVG.

// Zahl für die Anzeige: Dezimalkomma, zwei Nachkommastellen.
function m(zahl) {
  return zahl.toFixed(2).replace(".", ",");
}

// Kleine Helfer für die Zeichnung.
function linie(art, x1, y1, x2, y2) {
  return `<line class="${art}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
}
function quadrat(art, x, y, groesse) {
  return `<rect class="${art}" x="${x - groesse / 2}" y="${y - groesse / 2}" width="${groesse}" height="${groesse}"/>`;
}
function text(x, y, inhalt) {
  return `<text x="${x}" y="${y}">${inhalt}</text>`;
}

// Querschnitt: Schnitt quer durch die Mitte des Gebäudes. px = Pixel pro Meter, damit alles maßstäblich ist.
function querschnittZeichnen(e, d) {
  const px = 480 / (e.breite + 2 * e.traufe);
  const mitte = 280;
  const pult = d.seiten === 1;
  const links = mitte - e.breite / 2 * px, rechts = mitte + e.breite / 2 * px;
  const firstX = links + d.grundmass * px;      // beim Pultdach liegt der First über der rechten Wand
  const hoch = pult ? e.traufe * px * Math.tan(e.neigung * Math.PI / 180) : 0;   // Überstand oben
  const first = 40 + hoch, boden = first + d.firsthoehe * px;
  const ueber = e.traufe * px, tief = ueber * Math.tan(e.neigung * Math.PI / 180);
  const unten = boden + Math.max(tief, 50) + 10;

  let bild = linie("wand", links, boden, rechts, boden) +
    linie("wand", links, boden, links, unten) + linie("wand", rechts, boden, rechts, unten);

  bild += linie("pfosten", firstX, first, firstX, boden);
  for (const p of d.mittelpfetten) {
    const y = boden - p.hoehe * px;
    for (const x of pult ? [links + p.abstand * px] : [links + p.abstand * px, rechts - p.abstand * px]) {
      bild += linie("pfosten", x, y, x, boden) + quadrat("pfette", x, y, 9);
    }
  }
  if (pult) {
    bild += linie("sparren", links - ueber, boden + tief, rechts + ueber, first - hoch);
  } else {
    bild += linie("sparren", mitte, first, links - ueber, boden + tief) +
      linie("sparren", mitte, first, rechts + ueber, boden + tief) + quadrat("pfette", rechts, boden, 9);
  }
  bild += quadrat("pfette", firstX, first, 9) + quadrat("pfette", links, boden, 9);
  bild += text(mitte, 22, `Firsthöhe ${m(d.firsthoehe)} m`) + text(mitte, boden + 24, `Breite ${m(e.breite)} m`);

  const svg = document.getElementById("querschnitt");
  svg.setAttribute("viewBox", `0 0 560 ${unten + 10}`);
  svg.innerHTML = bild;
}

// Draufsicht: Blick von oben. "p" rechnet Meter in Bildpunkte um, der Nullpunkt ist die Dachecke oben links.
function draufsichtZeichnen(e, d) {
  const dachbreite = e.breite + 2 * e.traufe;
  const px = Math.min(500 / d.dachlaenge, 420 / dachbreite);
  const links = (560 - d.dachlaenge * px) / 2, oben = 30;
  const p = {
    linie: (art, x1, y1, x2, y2) => linie(art, links + x1 * px, oben + y1 * px, links + x2 * px, oben + y2 * px),
    pfosten: (x, y) => quadrat("pfosten", links + x * px, oben + y * px, 7)
  };

  const ueberGiebel = d.seiten ? e.ortgang : e.traufe;
  const wand = `<rect class="wand" x="${links + ueberGiebel * px}" y="${oben + e.traufe * px}" width="${e.laenge * px}" height="${e.breite * px}"/>`;
  const holz = d.seiten ? giebeldachVonOben(e, d, p, dachbreite) : walmdachVonOben(e, d, p, dachbreite);

  const svg = document.getElementById("draufsicht");
  svg.setAttribute("viewBox", `0 0 560 ${oben + dachbreite * px + 15}`);
  svg.innerHTML = wand + holz + text(280, 18, `Dachlänge ${m(d.dachlaenge)} m`);
}

function giebeldachVonOben(e, d, p, dachbreite) {
  const pult = d.seiten === 1;
  const first = e.traufe + d.grundmass;   // Lage des Firsts, vom unteren Dachrand gemessen
  let bild = "";
  for (let i = 0; i < d.sparrenJeSeite; i++) {
    const x = i * d.sparrenAbstandIst;
    if (pult) bild += p.linie("sparren", x, 0, x, dachbreite);
    else bild += p.linie("sparren", x, 0, x, first) + p.linie("sparren", x, first, x, dachbreite);
  }

  // Nur First- und Mittelpfetten bekommen Pfosten.
  const mitPfosten = [first];
  for (const mp of d.mittelpfetten) {
    mitPfosten.push(e.traufe + mp.abstand);
    if (!pult) mitPfosten.push(dachbreite - e.traufe - mp.abstand);
  }
  const fuss = pult ? [e.traufe] : [e.traufe, dachbreite - e.traufe];
  for (const y of [...fuss, ...mitPfosten]) bild += p.linie("pfette", 0, y, d.dachlaenge, y);
  for (const y of mitPfosten) {
    for (let i = 0; i < d.pfostenJePfette; i++) bild += p.pfosten(e.ortgang + i * d.pfostenAbstandIst, y);
  }
  return bild;
}

function walmdachVonOben(e, d, p, dachbreite) {
  const laenge = d.dachlaenge, ecke = d.eckbreite;   // ecke = Abstand Dachrand bis First
  const firstEnde = ecke + d.firstlaenge;
  let bild = "";

  // Normalsparren an den Längsseiten und in der Mitte der Walmseiten
  for (let i = 0; i < d.sparrenJeSeite; i++) {
    const x = ecke + (d.firstFelder > 0 ? i * d.firstlaenge / d.firstFelder : 0);
    bild += p.linie("sparren", x, 0, x, ecke) + p.linie("sparren", x, ecke, x, dachbreite);
  }
  bild += p.linie("sparren", 0, ecke, ecke, ecke) + p.linie("sparren", firstEnde, ecke, laenge, ecke);

  // Schifter: t ist der Abstand von der Dachecke und zugleich die Länge im Grundriss.
  for (let i = 1; i <= d.schifterJeEcke; i++) {
    const t = i * ecke / d.eckFelder;
    for (const x of [t, laenge - t]) {
      bild += p.linie("sparren", x, 0, x, t) + p.linie("sparren", x, dachbreite, x, dachbreite - t);
    }
    for (const y of [t, dachbreite - t]) {
      bild += p.linie("sparren", 0, y, t, y) + p.linie("sparren", laenge, y, laenge - t, y);
    }
  }

  // Pfetten: Fußpfetten auf der Wand (Einzug 0), Mittelpfetten als Ringe weiter innen
  for (const einzug of [0, ...d.ringe.map(r => r.abstand)]) {
    const a = e.traufe + einzug, x2 = laenge - a, y2 = dachbreite - a;
    bild += p.linie("pfette", a, a, x2, a) + p.linie("pfette", a, y2, x2, y2) +
      p.linie("pfette", a, a, a, y2) + p.linie("pfette", x2, a, x2, y2);
  }
  if (d.firstlaenge > 0) bild += p.linie("pfette", ecke, ecke, firstEnde, ecke);

  // Gratsparren von den Ecken zum First
  bild += p.linie("sparren grat", 0, 0, ecke, ecke) + p.linie("sparren grat", 0, dachbreite, ecke, ecke) +
    p.linie("sparren grat", laenge, 0, firstEnde, ecke) + p.linie("sparren grat", laenge, dachbreite, firstEnde, ecke);

  // Pfosten unter dem First und rund um jeden Ring
  for (let i = 0; i <= d.firstPfostenFelder; i++) {
    bild += p.pfosten(ecke + (i > 0 ? i * d.firstlaenge / d.firstPfostenFelder : 0), ecke);
  }
  for (const r of d.ringe) {
    const a = e.traufe + r.abstand, x2 = laenge - a, y2 = dachbreite - a;
    for (let i = 0; i <= r.felderLang; i++) {        // lange Seiten mit Ecken
      const x = a + i * r.lang / r.felderLang;
      bild += p.pfosten(x, a) + p.pfosten(x, y2);
    }
    for (let i = 1; i < r.felderKurz; i++) {         // kurze Seiten ohne Ecken
      const y = a + i * r.kurz / r.felderKurz;
      bild += p.pfosten(a, y) + p.pfosten(x2, y);
    }
  }
  return bild;
}
