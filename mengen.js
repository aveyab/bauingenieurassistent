// Mengen: Betonvolumen je Bauteil für das ganze Gebäude. Jeder Kubikmeter wird nur einmal gezählt:
// Die Decke geht durch, der Unterzug zählt ab Unterkante Decke, die Stütze bis Unterkante Unterzug.

function betonmengen(e, dg, rDg, gs, r) {
  const t = dg.wanddicke / 100, liste = [];
  const zeile = (gruppe, name, anzahl, mass, volumen) => liste.push({ gruppe, name, anzahl, mass, volumen });
  const f = r.fundamente, deckenflaeche = f.plattenflaeche - gs.treppeLaenge * gs.treppeBreite;
  const laenge = e.laenge + t, reihe = r.felder + 1;

  zeile("Dachgeschoss", "Drempelstützen", rDg.stuetze.anzahl, [rDg.stuetze.b, rDg.stuetze.t, rDg.stuetze.hoehe], rDg.stuetze.volumen);
  zeile("Dachgeschoss", "Ringbalken", 1, [rDg.ring.b, rDg.ring.h, rDg.ring.laenge], rDg.ring.volumen);
  rDg.stuerze.forEach(s => zeile("Stürze", "Sturz DG", s.anzahl, [s.balken.b, s.balken.h, s.laenge], s.volumen));

  for (const [name, g] of [["OG", r.og], ["EG", r.eg]]) {
    zeile("Decken", `Decke über ${name}`, 1, [g.decke.h, deckenflaeche], g.decke.h * deckenflaeche);
    const unterzug = (lage, anzahl, k) => zeile("Unterzüge", `Unterzug ${lage}, ${name}`, anzahl, [k.b, k.h - g.decke.h, laenge],
      anzahl * k.b * (k.h - g.decke.h) * laenge);
    unterzug("außen", 2, g.aussen);
    unterzug("Mitte", 1, g.mitte);
    const stuetze = (lage, anzahl, k) => zeile("Stützen", `Stütze ${lage}, ${name}`, anzahl, [k.b, k.t, k.hoehe], anzahl * k.b * k.t * k.hoehe);
    stuetze("außen", 2 * reihe, g.stuetzeAussen);
    stuetze("Mitte", reihe, g.stuetzeMitte);
  }
  r.stuerze.forEach(s => zeile("Stürze", `Sturz ${s.o.geschoss}`, s.o.anzahl, [s.balken.b, s.balken.h, s.laenge], s.volumen));
  zeile("Bodenplatte", "Bodenplatte", 1, [gs.bodenplatte / 100, f.plattenflaeche], gs.bodenplatte / 100 * f.plattenflaeche);
  zeile("Fundamente", "Streifen unter Traufwänden", 2, [f.traufe.b, f.dicke, e.laenge], 2 * f.traufe.b * f.dicke * e.laenge);
  zeile("Fundamente", "Streifen unter Giebelwänden", 2, [f.giebel.b, f.dicke, e.breite], 2 * f.giebel.b * f.dicke * e.breite);
  zeile("Fundamente", f.mitte.streifen ? "Streifen in der Mitte" : "Einzelfundament Mitte", f.mitte.anzahl,
    [f.mitte.b, f.mitte.h, f.mitte.laenge], f.mitte.anzahl * f.mitte.b * f.mitte.h * f.mitte.laenge);
  return liste;
}

// Summen je Gruppe, in der Reihenfolge der Liste.
function gruppensummen(liste) {
  const summen = {};
  for (const z of liste) summen[z.gruppe] = (summen[z.gruppe] || 0) + z.volumen;
  return summen;
}
