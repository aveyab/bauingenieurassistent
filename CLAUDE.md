# Bauingenieurassistent

Der erste Bereich ist „Dach“. Am 29.12.2026 kamen „Dachgeschoss“, „OG und EG“ und „Mengen“ dazu.

Diese Datei wurde vor dem Programmieren geschrieben. Die Auswahl der Dachform, die
Vorbemessung nach Eurocode und die Isometrie kamen am 25.12.2026 dazu
(siehe „Änderungen“ in `TESTS.md`). Die Datei sagt dem KI-Agenten, was gebaut werden soll.

## Für wen?
Für Studierende im Bauwesen und für Bauherren, die früh in der Planung wissen möchten,
wie viel Holz ein Dach ungefähr braucht. Vorwissen über Dachkonstruktionen ist nicht nötig.

## Was soll man damit tun können?
- Die Dachform auswählen: Satteldach, Pultdach, Walmdach oder Zeltdach.
- Gebäudelänge, Gebäudebreite, Dachneigung, Überstände und Abstände eingeben.
- Sofort sehen, wie viele Pfosten, Sparren und Pfetten gebraucht werden und wie lang sie sind.
- Für die Sparren einen Querschnitt nach Eurocode vorbemessen (Deutschland, mit Nationalem Anhang).
- Zu jedem Ergebnis den Rechenweg mit den eigenen Zahlen lesen.
- Im Dachgeschoss Ringbalken, Drempelstützen und Stürze aus Stahlbeton vorbemessen und ihr Betonvolumen sehen.
- Im OG und EG Decken, Unterzüge, Stützen, Stürze und Fundamente vorbemessen.
- Beton- und Holzmengen je Bauteil und als Summe für das ganze Gebäude sehen.
- Das Dach in einer maßstäblichen Zeichnung (Querschnitt und Draufsicht) und als Isometrie sehen, die man mit der Maus um 360° drehen kann.

## Woran erkenne ich, dass es seinen Zweck erfüllt?
1. Für ein Beispielgebäude stimmen alle Ergebnisse mit einer Handrechnung überein.
2. Der tatsächliche Abstand der Sparren und Pfosten ist nie größer als der eingegebene Höchstabstand.
3. Ungültige Eingaben (leer, negativ, unsinnig groß) ergeben eine verständliche Meldung und keine falschen Zahlen.
4. Die Zeichnung zeigt genauso viele Bauteile, wie in den Ergebnissen stehen.
5. Das Programm startet ohne Installation und ohne Internet.

6. Der vorgeschlagene Sparrenquerschnitt stimmt mit einer Handrechnung nach Eurocode überein.
7. Alle Bauteile aus Stahlbeton, die Pfetten und die Pfosten stimmen mit einer Handrechnung überein.
8. In den Mengen zählt kein Beton doppelt.

## Vorgaben für den Agenten
- Alle Dachformen werden als Pfettendach gerechnet.
- Walmdach: alle vier Seiten gleich geneigt. Zeltdach: quadratischer Grundriss.
- Pultdach: eine geneigte Fläche. Die Pfette an der hohen Seite steht auf Pfosten.
- Fußpfetten liegen auf der Wand oder Decke. Pfosten stehen nur unter First- und Mittelpfetten.
- Mittelpfetten kommen dazu, wenn die Sparren sonst zu weit frei spannen würden.
- Vorbemessung der Sparren in `eurocode.js`, Stahlbeton in `stahlbeton.js` (DIN EN 1992-1-1:2011-01 mit A1:2015-03, NA:2013-04 und NA/A1:2015-12). Neben jeder Formel steht die Norm.
- Normen in der Ausgabe, die in Hessen bauaufsichtlich gilt (H-VV TB, November 2025): DIN EN 1990:2010-12, DIN EN 1991-1-1:2010-12 mit NA/A1:2015-05,
  DIN EN 1991-1-3:2010-12 mit A1:2015-12 und NA:2019-04, DIN EN 1991-1-4:2010-12, DIN EN 1995-1-1:2010-12 mit A2:2014-07 und NA:2013-08.
- Vereinfachungen müssen auf der sicheren Seite liegen oder im Programm genannt werden.
- HTML, CSS und JavaScript ohne Bibliotheken.
- Die Berechnung steht getrennt von der Oberfläche in `berechnung.js`, damit man sie einzeln testen kann.
- Jeder Bereich hat eine eigene Datei für die Berechnung und eine für die Oberfläche.
- Einfacher Code, deutsche Namen und Kommentare. Ich muss jede Zeile erklären können.
- Oberfläche auf Deutsch, Maße in Metern, Dezimalkomma erlaubt.
- Keine personenbezogenen Daten.
- Bei jeder Änderung `TESTS.md` pflegen: Testergebnisse und Abschnitt „Änderungen“ mit Datum und Grund.

## Grenzen
Das Programm zählt Bauteile und bemisst sie überschlägig vor. Gratsparren, Verbindungen, Treppe, Durchstanzen, Bewehrung der Fundamente,
Windsog und Aussteifung prüft es nicht. Es ersetzt keinen statischen Nachweis. Dieser Hinweis muss im Programm sichtbar sein.
