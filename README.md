# Bauingenieurassistent

Der Bauingenieurassistent hilft bei der frühen Planung von Gebäuden. Der erste Bereich ist „Dach“.
Er berechnet, wie viele Pfosten, Sparren und Pfetten ein Dach braucht.
Der zweite Bereich „Dachgeschoss“ bemisst Ringbalken, Drempelstützen und Stürze aus Stahlbeton vor.
Dazu kommen „OG und EG“ (Decken, Unterzüge, Stützen, Stürze, Fundamente) und „Mengen“ (Beton und Holz je Bauteil).
Zur Auswahl stehen Satteldach, Pultdach, Walmdach und Zeltdach. Für die Sparren schlägt er einen Querschnitt nach Eurocode vor.

## Starten
1. Den Ordner vollständig entpacken.
2. `index.html` doppelklicken. Das Programm öffnet sich im Browser (Chrome, Edge, Firefox oder Safari in aktueller Version).

Es muss nichts installiert werden, und es braucht kein Internet.

## Benutzen
Dachform wählen und die Maße eintragen. Die Ergebnisse ändern sich sofort.
Unter jeder Anzahl steht der Rechenweg, darunter die Zeichnungen. Die Isometrie lässt sich mit gedrückter Maustaste um 360° drehen, mit den Knöpfen um 90°.
Im Bereich Dachgeschoss trägt man Drempel, Fenster und Türen ein. Gebäudemaße und Lasten übernimmt das Programm aus dem Bereich Dach.

## Tests starten
`tests.html` doppelklicken. Die Testfälle sind in `TESTS.md` beschrieben.

## Aufbau
| Datei | Aufgabe |
|---|---|
| `index.html` | Seite mit den Eingabefeldern |
| `stil.css` | Aussehen |
| `berechnung.js` | Eingaben prüfen und Bauteile berechnen |
| `eurocode.js` | Lasten und Vorbemessung der Sparren |
| `stahlbeton.js` | Biegung, Querkraft und Stabauswahl für Stahlbeton |
| `dachgeschoss.js` | Ringbalken, Drempelstützen und Stürze berechnen |
| `geschosse.js` | Decken, Unterzüge, Stützen, Stürze und Fundamente berechnen |
| `holz.js` | Pfetten und Pfosten bemessen, Holzvolumen |
| `mengen.js` | Betonvolumen je Bauteil |
| `oberflaeche-dachgeschoss.js`, `oberflaeche-geschosse.js`, `oberflaeche-mengen.js` | Diese Bereiche anzeigen |
| `start.js` | Bereiche wechseln, alles der Reihe nach berechnen |
| `isometrie.js` | Räumliche Ansicht zeichnen |
| `zeichnung.js` | Querschnitt und Draufsicht zeichnen |
| `oberflaeche.js` | Eingaben lesen und Ergebnisse anzeigen |
| `tests.html`, `tests.js` | Automatische Tests |
| `CLAUDE.md` | Planung und Vorgaben für den KI-Agenten |
| `TESTS.md` | Testfälle mit Ergebnissen und Änderungen |

Es werden keine Bibliotheken verwendet.

## Annahmen und Grenzen
- Alle Dächer werden als Pfettendach gerechnet. Fußpfetten liegen auf der Wand, die anderen Pfetten stehen auf Pfosten.
- Gerechnet wird mit Achsmaßen. Holzdicken, Verschnitt und Stöße langer Pfetten sind nicht berücksichtigt.
- Die voreingestellten Höchstabstände (Sparren 0,80 m, Pfosten 3,50 m, Stützweite 4,50 m) sind Annahmen und können geändert werden.
- Die Anzahl der Bauteile folgt aus der Geometrie. Die Querschnitte von Pfetten und Pfosten stehen im Bereich Mengen.
- Dachaufbau 0,85 kN/m² ist eine Annahme: etwa 0,55 für Ziegel mit Lattung und 0,30 für Dämmung und Verkleidung.
- Die Windwerte gelten bis 10 m Gebäudehöhe. Bei höheren Gebäuden zeigt das Programm keine Vorbemessung.
- Durchbiegung: Für Sparren wäre teilweise weniger streng erlaubt. Hier gelten l/300 und l/200.
- Dachgeschoss: nur Satteldach. Der Wind auf eine Dachseite geht ganz in den Ringbalken dieser Seite. Schnee und Wind wirken voll zusammen.
- Drempelstützen sind unten in der Decke eingespannt. Die senkrechten Lasten trägt die Drempelwand.
- Über einem Sturz lastet das Mauerwerk im Dreieck unter 60°. Pfetten, die dort hineinwirken, zählen mit voller Last in Feldmitte.
- OG und EG: Unterzüge liegen auf den beiden Außenachsen und in der Mitte. Die Decke spannt quer über zwei gleiche Felder.
- Stützen: Es zählt nur der Beton. Bei Randstützen sind 20 % Ausmitte angenommen. Der Sohlwiderstand 200 kN/m² ist eine Annahme.
- Das Programm ersetzt keinen statischen Nachweis.

## Normen
Verwendet werden die Ausgaben, die in Hessen bauaufsichtlich gelten (H-VV TB, Stand November 2025):

| Norm | Wofür |
|---|---|
| DIN EN 1990:2010-12 mit NA:2010-12 | Lastkombinationen und Sicherheitsbeiwerte |
| DIN EN 1991-1-1:2010-12 mit NA:2010-12 und NA/A1:2015-05 | Eigenlast |
| DIN EN 1991-1-3:2010-12 mit A1:2015-12 und NA:2019-04 | Schnee |
| DIN EN 1991-1-4:2010-12 mit NA:2010-12 | Wind |
| DIN EN 1992-1-1:2011-01 mit A1:2015-03, NA:2013-04 und NA/A1:2015-12 | Stahlbeton |
| DIN EN 1997-1:2009-09 mit NA:2010-12 und DIN 1054:2021-04 | Gründung |
| DIN EN 1995-1-1:2010-12 mit A2:2014-07 und NA:2013-08 | Holzbau |

Bei DIN Media ist seit September 2026 eine neue Ausgabe von DIN EN 1995-1-1 erschienen. Sie ist hier nicht verwendet.

Die Zahlenwerte wurden in frei zugänglichen Sekundärquellen nachgeschlagen, nicht im Normtext selbst:
- Schnee: https://www.dlubal.com/de/support-und-schulungen/support/knowledge-base/001530
- Wind: https://www.dlubal.com/de/support-und-schulungen/support/knowledge-base/001554
- Holz: Leporello „Bemessung von Bauteilen nach EC5“, Hochschule Bielefeld (2020)
- Sturz und Lastdreieck: https://www.mbaec.de/fileadmin/documents/mb-news/2023/mb-news_S310de.pdf
- Gültige Ausgaben: H-VV TB, https://wirtschaft.hessen.de
