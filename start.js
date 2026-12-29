// Start des Programms: Bereiche wechseln und alles der Reihe nach berechnen.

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

// Jeder Bereich baut auf dem vorigen auf, deshalb ist die Reihenfolge wichtig.
function allesZeigen() {
  aktualisieren();            // Dach
  dachgeschossZeigen();
  geschosseZeigen();
  mengenZeigen();
}

bereichZeigen("dach");
oeffnungenZeigen();
wandoeffnungenZeigen();
allesZeigen();
