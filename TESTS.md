# Tests und Änderungen

Die Tests 1 bis 11 hat der KI-Agent am 25.12.2026 durchgeführt, die Tests 12 bis 20 am 29.12.2026, im Browser Chromium mit `index.html` und `tests.html`.
Meine eigenen Tests stehen weiter unten.
Ergebnis von `tests.html`: 111 von 111 Prüfungen bestanden.

Wenn nichts anderes angegeben ist, gelten die Voreinstellungen: Überstand Traufe 0,5 m, Überstand Giebel 0,3 m,
Sparrenabstand höchstens 0,8 m, Pfostenabstand höchstens 3,5 m, Stützweite höchstens 4,5 m,
Wandhöhe 2,5 m, Schneelastzone 1, Windzone 1, Höhe 100 m, Dachaufbau 0,85 kN/m², kein Schneefanggitter.

## Test 1: Satteldach
**Ausprobiert:** Länge 10 m, Breite 8 m, Neigung 35°.

**Erwartet (Handrechnung):**
- Dachlänge 10 + 2 × 0,3 = 10,6 m. 10,6 ÷ 0,8 = 13,25, also 14 Felder und 15 Sparren je Seite: **30 Sparren**.
- Sparrenlänge (4 + 0,5) ÷ cos 35° = **5,49 m**.
- Schräge 4 ÷ cos 35° = 4,88 m, mehr als 4,5 m, also eine Mittelpfette je Seite: 1 + 2 + 2 = **5 Pfetten**.
- 10 ÷ 3,5 = 2,86, also 3 Felder und 4 Pfosten je Pfette. Unter First- und 2 Mittelpfetten: **12 Pfosten**.

**Beobachtet:** 30 Sparren mit 5,49 m, 5 Pfetten, 12 Pfosten. **Bestanden.**

## Test 2: Walmdach
**Ausprobiert:** Länge 12 m, Breite 8 m, Neigung 30°.

**Erwartet (Handrechnung):**
- First 12 − 8 = 4 m. 4 ÷ 0,8 = 5 Felder, also 6 Sparren je Längsseite. 2 × 6 + 2 an den Walmseiten = 14 Normalsparren.
- 4 Gratsparren. Eckbereich 4 + 0,5 = 4,5 m, 4,5 ÷ 0,8 = 5,6, also 6 Felder und 5 Schifter. 8 × 5 = 40 Schifter. Zusammen **58 Sparren**.
- Gratsparren: Höhe 4,5 × tan 30° = 2,598 m, Länge √(4,5² + 4,5² + 2,598²) = **6,87 m**.
- Schräge 4 ÷ cos 30° = 4,62 m, also ein Ring aus Mittelpfetten: 1 + 4 + 4 = **9 Pfetten**.
- First: 4 ÷ 3,5, also 2 Felder und 3 Pfosten. Ring 8 m × 4 m: 2 × (3 + 2) = 10 Pfosten. Zusammen **13 Pfosten**.

**Beobachtet:** 58 Sparren, Gratsparren 6,87 m, 9 Pfetten, 13 Pfosten. **Bestanden.**

## Test 3: Zeltdach
**Ausprobiert:** Breite 6 m, Neigung 25°.

**Erwartet (Handrechnung):**
- Das Feld „Länge“ verschwindet, weil der Grundriss quadratisch ist.
- 4 Normalsparren und 4 Gratsparren. Eckbereich 3,5 ÷ 0,8 = 4,4, also 5 Felder und 4 Schifter: 8 × 4 = 32. Zusammen **40 Sparren**.
- Schräge 3 ÷ cos 25° = 3,31 m, also keine Mittelpfetten: **4 Pfetten**, **1 Pfosten** unter der Spitze.

**Beobachtet:** 40 Sparren, 4 Pfetten, 1 Pfosten, Feld „Länge“ ausgeblendet. **Bestanden.**

## Test 4: Falsche Eingaben
**Ausprobiert:** Satteldach mit leerer Länge, Breite −8 und Neigung 95°.

**Erwartet:** Drei verständliche Meldungen und keine Ergebnisse.

**Beobachtet:** Drei Meldungen (Länge, Breite, Neigung), die Felder sind rot, Ergebnisse und Zeichnung sind ausgeblendet. **Bestanden.**

## Test 5: Abstand geht genau auf
**Ausprobiert:** Satteldach, Länge 3,6 m, Sparrenabstand 0,7 m.

**Erwartet:** Dachlänge 4,2 m, 4,2 ÷ 0,7 = genau 6 Felder, also 2 × 7 = **14 Sparren**. Der Computer rechnet hier
6,000000000000001 und darf trotzdem nicht auf 7 Felder aufrunden.

**Beobachtet:** 14 Sparren, Abstand 0,70 m. **Bestanden.**

## Test 6: Pultdach
**Ausprobiert:** Länge 6 m, Breite 5 m, Neigung 10°, Überstand Traufe 0,4 m.

**Erwartet (Handrechnung):**
- Dachlänge 6,6 m, 6,6 ÷ 0,8 = 8,25, also 9 Felder: **10 Sparren**. Länge (5 + 2 × 0,4) ÷ cos 10° = **5,89 m**.
- Schräge 5 ÷ cos 10° = 5,08 m, also eine Mittelpfette: 1 + 1 + 1 = **3 Pfetten**.
- 6 ÷ 3,5, also 2 Felder und 3 Pfosten je Pfette, unter 2 Pfetten: **6 Pfosten**.

**Beobachtet:** 10 Sparren mit 5,89 m, 3 Pfetten, 6 Pfosten. **Bestanden.**

## Test 7: Vorbemessung der Sparren nach Eurocode
**Ausprobiert:** Satteldach, Länge 10 m, Breite 8 m, Neigung 30°, Stützweite höchstens 5 m, Schneelastzone 2, Windzone 2, Höhe 300 m.

**Erwartet (Handrechnung für Sparren 8/20 cm, C24):**
- Sparrenabstand 10,6 ÷ 14 = 0,757 m, Stützweite l = 4 ÷ cos 30° = 4,619 m.
- Schnee: sk = 0,25 + 1,91 × (440 ÷ 760)² = 0,890 kN/m², s = 0,8 × 0,890 = 0,712 kN/m².
- Wind: w = 0,65 × 0,7 = 0,455 kN/m².
- Je Meter Sparren, rechtwinklig: Eigenlast (0,85 × 0,757 + 0,08 × 0,20 × 4,2) × cos 30° = 0,616 kN/m,
  Schnee 0,712 × 0,757 × cos² 30° = 0,404 kN/m, Wind 0,455 × 0,757 = 0,345 kN/m.
- Schnee führt: qd = 1,35 × 0,616 + 1,5 × 0,404 + 1,5 × 0,6 × 0,345 = **1,748 kN/m**.
- M = 1,748 × 4,619² ÷ 8 = **4,66 kNm**. W = 80 × 170² ÷ 6 = 385 333 mm³ (200 mm minus 30 mm Kerve).
  σ = 12,09 N/mm², fd = 0,9 × 24 ÷ 1,3 = 16,62 N/mm²: **73 %**.
- V = 0,625 × 1,748 × 4,619 = 5,05 kN. τ = 1,5 × 5045 ÷ (0,5 × 80 × 170) = 1,11 N/mm², fd = 0,9 × 4 ÷ 1,3 = 2,77 N/mm²: **40 %**.
- Durchbiegung am Anfang 12,4 mm, erlaubt l/300 = 15,4 mm: **80,5 %**.
  Aus Eigenlast mit Kriechen 0,616 × 1,8 = 1,108 kN/m, das ergibt 11,2 mm, erlaubt l/300 = 15,4 mm: **72,7 %**. Am Ende 17,4 mm, erlaubt l/200 = 23,1 mm: **75,2 %**.
- 8/18 cm reicht nicht, weil sich der Sparren am Anfang zu stark durchbiegt (16,9 mm).

**Beobachtet:** Das Programm schlägt 8/20 cm vor, alle Werte stimmen überein. **Bestanden.**

## Test 8: Grenzfälle der Vorbemessung
**Ausprobiert:**
- Eingaben wie in Test 7, aber 60° Neigung, einmal ohne und einmal mit Schneefanggitter.
- Schweres Dach: Satteldach, Länge 10 m, Breite 11,5 m, Neigung 15°, Stützweite höchstens 6 m, Sparrenabstand höchstens 1,2 m,
  Schneelastzone 3, Windzone 2, Höhe 800 m.

**Erwartet:** Ohne Gitter keine Schneelast, mit Gitter 0,8 × 0,890 = 0,712 kN/m². Beim schweren Dach passt kein Querschnitt der Liste.

**Beobachtet:** Wie erwartet. Beim schweren Dach erscheint die Meldung, dass kein Querschnitt ausreicht. **Bestanden.**

## Test 9: Isometrie
**Ausprobiert:** Alle vier Dachformen anzeigen und in 15°-Schritten einmal ganz herum drehen. Mit gedrückter Maustaste ziehen. Dazu einzelne Punkte nachrechnen.

**Erwartet:**
- Der Punkt (2 | 1 | 3) liegt im Bild bei (2 − 1) × cos 30° = 0,866 und (2 + 1) × sin 30° − 3 = −1,5.
- Beim Satteldach aus Test 1 ist der First 4 × tan 35° = 2,80 m hoch, über der Wand ist die Höhe 0.
- Beim Walmdach aus Test 2 liegt die Dachecke 0,5 × tan 30° = 0,289 m unter der Wandoberkante.
- Der Punkt (1 | 0) liegt nach 90° Drehung bei (0 | 1). Nach 360° ist jeder Punkt wieder am Anfang.
- 720 Bildpunkte mit der Maus ziehen ergibt 360°, das Bild ist danach wieder gleich. Ohne gedrückte Taste dreht sich nichts.
- In jeder Ansicht sind genauso viele Bauteile gezeichnet, wie in den Ergebnissen stehen.

**Beobachtet:** Alle Werte und die Anzahl der Bauteile stimmen in allen 96 Ansichten. **Bestanden.**

## Test 10: Punkte aus der unabhängigen Prüfung
**Ausprobiert und erwartet:**
- Satteldach 10 m × 8 m, 35°, Stützweite höchstens 5 m, Dachaufbau 1,2 kN/m²: Bei 8/20 cm biegt sich der Sparren aus
  Eigenlast mit Kriechen 18,2 mm durch, erlaubt sind 4883 ÷ 300 = 16,3 mm. Das Programm muss **8/22 cm** vorschlagen.
- Neigung 5°, Windzone 1: Winddruck 0,50 × 0,2 = **0,10 kN/m²**.
- Breite 20 m, Neigung 60°, Wandhöhe 2,5 m: Höhe 2,5 + 10 × tan 60° = **19,82 m**. Statt der Vorbemessung erscheint eine Warnung.
- Zeltdach ohne Breite: nur eine Meldung zur Breite, keine zur ausgeblendeten Länge.
- Walmdach 8,01 m × 8 m: Meldung, dass die Länge mindestens 0,5 m größer sein muss, mit Hinweis auf das Zeltdach.

**Beobachtet:** Alles wie erwartet. **Bestanden.**

## Test 11: Zufällige Dächer
**Ausprobiert:** 3000 zufällige gültige Eingaben über alle vier Dachformen. Das Programm dafür steht am Ende von `tests.js`.

**Erwartet:** Kein Abstand ist größer als der eingegebene Höchstabstand. Die Draufsicht zeigt genauso viele Bauteile wie die Ergebnisse.

**Beobachtet:** Keine Abweichung. **Bestanden.**

## Test 12: Lage der Mittelpfette
**Ausprobiert:** Dach aus Test 1, Mittelpfette 2,5 m neben der Wandachse. Danach 3,8 m und ein leeres Feld.

**Erwartet (Handrechnung):**
- Längstes Sparrenfeld 2,5 ÷ cos 35° = **3,05 m**, Höhe der Mittelpfette 2,5 × tan 35° = **1,75 m**, weiterhin 5 Pfetten.
- 3,8 m liegt zu nah am First: eine Meldung. Leeres Feld: Mittelpfette in der Mitte bei 2 m, wie bisher.

**Beobachtet:** Wie erwartet. **Bestanden.**

## Test 13: Ringbalken und Drempelstützen
**Ausprobiert:** Dach aus Test 12, Drempel 1,2 m, Außenwand 30 cm, Drempelstützen höchstens 4 m auseinander, C25/30.

**Erwartet (Handrechnung):**
- Wind auf das Dach 0,7 × 0,50 × 2,80 = 0,980 kN/m, auf den halben Drempel 1,1 × 0,50 × 1,2 ÷ 2 = 0,330 kN/m.
  Bemessungslast 1,5 × 1,310 = **1,965 kN/m**.
- 10 ÷ 4 = 2,5, also 3 Felder zu 3,33 m und 2 × 4 = **8 Stützen**.
- Ringbalken 30/20 cm: M = 1,965 × 3,33² ÷ 8 = **2,73 kNm**. Länge 2 × (10 + 0,3) = 20,6 m, Beton 20,6 × 0,3 × 0,2 = **1,236 m³**.
- Drempelstütze 25/30 cm: M = 1,965 × 3,33 × 1,2 = **7,86 kNm**, d = 30 − 6 = 24 cm.
  μ = 0,00786 ÷ (0,25 × 0,24² × 14,17) = 0,0385, As = **0,77 cm²**.
  Mindestbewehrung 2,6 × 0,25 × 0,3² ÷ 6 ÷ (0,9 × 0,24 × 500) = **0,90 cm²**. Beton 8 × 0,25 × 0,3 × 1,0 = **0,60 m³**.

**Beobachtet:** Alle Werte stimmen überein. **Bestanden.**

## Test 14: Stürze
**Ausprobiert:** Wie Test 13. Giebelfenster 2,01 m × 1,26 m, Brüstung 0,9 m, 1,8 m neben der Achse, dazu 4 Innentüren 0,885 m × 2,01 m in 11,5 cm dicken Wänden.

**Erwartet (Handrechnung):**
- Dach: 1,35 × 1,124 + 1,5 × (0,433 + 0,35) = **2,693 kN/m²**.
- Einflusslänge der Pfetten 3,33 ÷ 2 + 0,3 + 0,3² ÷ (2 × 3,33) = 1,980 m.
  Mittelpfette (2,693 × 4 + 0,27) × 1,980 = 21,86 kN, Firstpfette (2,693 × 1,5 + 0,27) × 1,980 = 8,53 kN, zusammen **30,40 kN**.
- Sturz 30/25 cm, Stützweite 2,01 + 0,2 = 2,21 m. Mauerwerk 1,35 × 18 × 0,3 × 1,914 = 13,95 kN/m, Sturz 1,35 × 25 × 0,3 × 0,25 = 2,53 kN/m.
  M = 16,48 × 2,21² ÷ 8 + 30,40 × 2,21 ÷ 4 = **26,86 kNm**, d = 19 cm, As = **3,60 cm²**.
- Mit 20 cm Höhe wäre l/d = 2,21 ÷ 0,14 = 15,8, erlaubt sind 14. Deshalb **25 cm**.
- Das Auflager endet 1,6 m neben der Achse. Dort ist das Dach 1,2 + 1,6 × tan 35° = 2,32 m hoch, die Oberkante des Sturzes liegt bei 2,41 m. Es muss eine **Warnung** kommen.
- Innentüren: 4 × 1,285 × 0,115 × 0,2 = **0,118 m³**.

**Beobachtet:** Alle Werte stimmen überein, die Warnung erscheint. **Bestanden.**

## Test 15: Falsche Eingaben im Dachgeschoss
**Ausprobiert:** Leere Drempelhöhe und ein 2 m breites Fenster, das 7 m neben der Achse beginnt (Giebel 8 m breit). Danach Ringbalken auch im Giebel, mit dem Fenster aus Test 14.

**Erwartet:** Zwei Meldungen. Danach die Warnung, dass das Fenster den Ringbalken durchschneidet.

**Beobachtet:** Wie erwartet. **Bestanden.**

## Test 16: Decke, Unterzüge und Stützen
**Ausprobiert:** Gebäude aus Test 14. Geschosshöhen 2,8 m und 3 m, Stützen höchstens 4 m auseinander, Fußboden 1,5, Nutzlast 1,5 und Trennwände 0,8 kN/m², Mittelwand 24 cm.

**Erwartet (Handrechnung):**
- Decke 20 cm: 1,35 × (25 × 0,2 + 1,5) + 1,5 × 2,3 = **12,225 kN/m²**, Stützweite 4 m. Mit 18 cm wäre l/d = 26,7, erlaubt sind 26.
- Mittelpfosten: 1,25 × 3,33 × 2,693 × 4 = **44,88 kN**, 2,5 m neben der Achse. Mitwirkende Breite 0,2 + 2,5 × 2,5 × (1 − 2,5 ÷ 4) = 2,54 m.
  Moment 44,88 × 2,5 × 1,5 ÷ 4 ÷ 2,54 = 16,54 kNm/m.
- Decke über der Mitte: 12,225 × 4² ÷ 8 + 16,54 = **40,99 kNm/m**. Im Feld (0,0703 × 8,775 + 0,0957 × 3,45) × 4² + 16,54 = **31,69 kNm/m**.
- Unterzug außen 30/30 cm: Decke 24,45 + Drempelwand 8,75 + Fußpfette 4,85 + Eigengewicht 3,04 = 41,08 kN/m, M = 41,08 × 3,33² ÷ 8 = **57,06 kNm**.
- Unterzug Mitte 30/35 cm: 1,25 × 12,225 × 4 + 3,54 = 64,67 kN/m, M = **89,82 kNm**.
- Stützen im EG: außen **411,1 kN**, Mitte **703,4 kN**. Mitte 30/30 cm: λ = 30,6, Ausmitte 2,66 + 0,76 cm,
  0,3 × (0,3 − 2 × 0,0342) × 14,17 = **984 kN**. Mit 25/25 cm wären es nur 556 kN.

**Beobachtet:** Alle Werte stimmen überein. **Bestanden.**

## Test 17: Gründung
**Ausprobiert:** Wie Test 16, Bodenplatte 20 cm, Sohle 1 m tief, Sohlwiderstand 200 kN/m².

**Erwartet (Handrechnung):** Nötiger Sohlwiderstand = Last ÷ Breite + 33,75 kN/m³ × Höhe. Die kleinste Breite in 10-cm-Schritten, die reicht, zählt.
- Traufwände 145,2 kN/m: 0,8 m braucht 208,5 kN/m² und ist zu schmal, 0,9 m braucht 188,3 kN/m². Also **0,9 m**.
- Giebelwände: Wand 7,29 × 9,80 m = 71,45, zwei Deckenstreifen 24,45, Pfetten 52,26 ÷ 8 = 6,53, zusammen **102,4 kN/m**. 0,6 m braucht 197,7 kN/m². Also **0,6 m**.
- Mitte 761,7 kN: 2,1 m (90 cm hoch) braucht 203,1 kN/m², 2,2 m (100 cm hoch) braucht 191,1 kN/m². Also **2,2 m**.
- Eigene Maße: Streifen außen 50 cm, Mitte als Streifen 150 cm breit und 50 cm hoch. Außen nötig 145,2 ÷ 0,5 + 27 = **317,4 kN/m²**,
  Mitte 761,7 ÷ (3,33 × 1,5) + 16,9 = **169,2 kN/m²**. Bei 200 kN/m² muss eine Warnung kommen.

**Beobachtet:** Wie erwartet. **Bestanden.**

## Test 18: Pfetten und Pfosten aus Holz
**Ausprobiert:** Dach aus Test 12, Pfostenabstand 3,33 m.

**Erwartet (Handrechnung):**
- Mittelpfette: q = 2,693 × 4 + 0,27 = 11,04 kN/m, M = **15,34 kNm**. Bei 16/20 cm: σ = 14,38 N/mm² (erlaubt 16,62), Durchbiegung am Anfang 10,7 mm (erlaubt 11,1), also **96,6 %**.
- Mittelpfosten: N = 1,25 × 11,04 × 3,33 = 46,0 kN. 14/14 cm, Druck quer zur Faser 46 006 ÷ (140 × 200) = 1,64 N/mm² (erlaubt 1,73), also **94,9 %**.

**Beobachtet:** Alle Werte stimmen überein. **Bestanden.**

## Test 19: Mengen
**Ausprobiert:** Wie Test 16 und 17, Treppenöffnung 4 m × 2,2 m.

**Erwartet (Handrechnung):**
- Decken: 2 × 0,2 × (10,3 × 8,3 − 8,8) = **30,68 m³**.
- Unterzüge unter der Decke: 2 × 10,3 × 0,3 × (2 × 0,10 + 0,15) = **2,16 m³**.
- Stützen: 8 × 0,25 × 0,3 × (2,5 + 2,7) + 4 × 0,25² × 2,45 + 4 × 0,3² × 2,65 = **4,69 m³**.
- Bodenplatte 0,2 × 85,49 = **17,10 m³**. Fundamente 2 × 0,9 × 0,8 × 10 + 2 × 0,6 × 0,8 × 8 + 4 × 2,2² × 1,0 = **41,44 m³**.
- Sparren 30 × 5,49 × 0,08 × 0,16 = **2,11 m³**.

**Beobachtet:** Alle Werte stimmen überein. **Bestanden.**

## Test 20: Falsche Eingaben im Bereich OG und EG
**Ausprobiert:** Leere Nutzlast und eine 4,5 m breite Treppenöffnung, das Deckenfeld ist nur 4 m breit.

**Erwartet:** Zwei Meldungen.

**Beobachtet:** Zwei Meldungen. **Bestanden.**

## Meine eigenen Tests
Diese drei Tests habe ich selbst im Programm durchgeführt. Die Rechenwege stehen oben bei Test 1, Test 4 und Test 7.

### Eigener Test 1: Satteldach
- **Datum:** 25.12.2026
- **Ausprobiert:** Satteldach, Länge 10 m, Breite 8 m, Neigung 35°, alle anderen Felder wie voreingestellt.
- **Erwartet:** 30 Sparren mit 5,49 m Länge, 5 Pfetten, 12 Pfosten.
- **Beobachtet:** Die Ergebnisse stimmen mit den erwarteten Werten überein.
- **Bestanden (ja/nein):** ja

### Eigener Test 2: Falsche Eingaben
- **Datum:** 25.12.2026
- **Ausprobiert:** Satteldach mit leerer Länge, Breite −8 und Neigung 95°.
- **Erwartet:** Drei verständliche Meldungen zu Länge, Breite und Neigung, keine Ergebnisse und keine Zeichnung.
- **Beobachtet:** Das Programm verhält sich wie erwartet.
- **Bestanden (ja/nein):** ja

### Eigener Test 3: Vorbemessung nach Eurocode
- **Datum:** 25.12.2026
- **Ausprobiert:** Satteldach, Länge 10 m, Breite 8 m, Neigung 30°, Stützweite höchstens 5 m, Schneelastzone 2, Windzone 2,
  Höhe 300 m, alle anderen Felder wie voreingestellt.
- **Erwartet:** Querschnitt 8/20 cm. Biegung etwa 73 % und Schub etwa 40 % ausgenutzt. Durchbiegung am Anfang 12,4 mm (erlaubt 15,4 mm),
  aus Eigenlast mit Kriechen etwa 11,2 mm (erlaubt 15,4 mm), am Ende 17,4 mm (erlaubt 23,1 mm).
- **Beobachtet:** Die Ergebnisse stimmen mit den erwarteten Werten überein.
- **Bestanden (ja/nein):** ja

## Änderungen

### 25.12.2026: Dachform auswählbar
- **Vorher:** Das Programm konnte nur ein Satteldach berechnen.
- **Auftrag an den Agenten:** „Ich will, man kann selbst auswählen, welche Dach man will, zum Beispiel Satteldach, Nordach, Zeltdach oder Walmdach. Also man wählt das selbst aus.“ Auf Rückfrage wurde die unklare Form als Pultdach festgelegt.
- **Nachher:** Man wählt zwischen Satteldach, Pultdach, Walmdach und Zeltdach. Die kleinste erlaubte Neigung wurde von 10° auf 5° gesenkt, weil Pultdächer oft flach sind.
- **Grund:** Nicht jedes Gebäude hat ein Satteldach. Bei jeder Dachform ergeben sich andere Bauteile, zum Beispiel Gratsparren und Schifter beim Walmdach.

### 25.12.2026: Vorbemessung der Sparren nach Eurocode
- **Vorher:** Das Programm rechnete nur Geometrie. Die Höchstabstände waren Annahmen ohne Norm.
- **Auftrag an den Agenten:** „Mit welchen Formeln hast du diese Berechnungen gemacht? Welche Normen hast du genommen? Zum Beispiel, wir sind in Deutschland, wir brauchen Eurocode.“
- **Nachher:** Schnee, Wind und Eigenlast werden nach Eurocode mit deutschem Nationalen Anhang berechnet. Das Programm schlägt einen Sparrenquerschnitt vor und nennt zu jedem Schritt die Norm.
- **Grund:** Die Anzahl der Sparren allein sagt nicht, ob sie die Last tragen.

### 25.12.2026: Isometrie
- **Vorher:** Es gab nur Querschnitt und Draufsicht.
- **Auftrag an den Agenten:** „Ich will, dass man kann auch Isometrie in diesem Browser, in diesem Programm sehen.“
- **Nachher:** Eine isometrische Ansicht zeigt Pfosten, Sparren und Pfetten räumlich. Man kann sie in Vierteldrehungen drehen.
- **Grund:** In der Isometrie sieht man auf einen Blick, wie die Bauteile zusammenhängen.

### 25.12.2026: Isometrie mit der Maus drehen
- **Vorher:** Die Isometrie ließ sich nur mit Knöpfen in Schritten von 90° drehen.
- **Auftrag an den Agenten:** „Ich will das, ich kann das mit meinem Maus selbst so drehen und dass mein Gebäude wird auch gedreht. Das sollte 360 Grad umdrehen.“
- **Nachher:** Mit gedrückter Maustaste dreht man das Gebäude stufenlos um 360°. Die Knöpfe sind geblieben. Die Größe des Bilds bleibt beim Drehen gleich.
- **Grund:** So kann man das Dach von jeder Seite ansehen.

### 25.12.2026: Fehler aus einer unabhängigen Prüfung behoben
- **Vorher:** Eine zweite Prüfung durch einen KI-Agenten hat Fehler im Eurocode-Teil und in den Tests gefunden.
- **Auftrag an den Agenten:** „Ja, mach das.“ auf die Frage, ob alle gefundenen Punkte behoben werden sollen.
- **Nachher:**
  - Die Durchbiegung aus Eigenlast mit Kriechen wird geprüft (l/300). Vorher war der Sparren manchmal eine Stufe zu klein.
  - Unter 15° Neigung wird mit einem Druckbeiwert von 0,2 gerechnet, vorher war der Wind bei flachen Satteldächern zu klein.
  - Neue Eingabe „Wandhöhe“. Über 10 m Gebäudehöhe erscheint eine Warnung statt einer Vorbemessung.
  - Zeltdach und Walmdach melden unpassende Eingaben richtig.
  - Die Isometrie bleibt nicht mehr an der Maus hängen, wenn das Loslassen verpasst wird.
  - Test 8 nennt alle Eingaben, und die Zufallstests stehen im Projektordner.
- **Grund:** Der Sparrenquerschnitt soll alle Nachweise erfüllen, und jeder soll die Tests wiederholen können.

### 25.12.2026: Neuer Name „Bauingenieurassistent“
- **Vorher:** Das Programm hieß „Dachplaner“.
- **Auftrag an den Agenten:** „Mir gefällt Dachplaner-Name nicht. Nenne das jetzt Bauingenieurassistent. Ich will mein Projekt weiterentwickeln und nicht nur Dachmanager, sondern auch alle anderen.“
- **Nachher:** Das Programm heißt „Bauingenieurassistent“. Die Dachberechnung ist sein erster Bereich „Dach“. An der Berechnung hat sich nichts geändert.
- **Grund:** Das Programm soll später mehr können als Dächer, dazu passt der alte Name nicht.

### 29.12.2026: Neuer Bereich „Dachgeschoss“
- **Vorher:** Das Programm berechnete nur das Dach aus Holz.
- **Auftrag an den Agenten:** „ich will, dass mein Dachplaner alles was ich fürs Projekt brauche berechnen kann, wie zb Drempelstütze, Ringbalken, sämtliche Stütze usw.“
- **Nachher:** Ein zweiter Bereich bemisst Ringbalken, Drempelstützen und Stürze nach Eurocode 2 vor und nennt das Betonvolumen. Er warnt, wenn ein Fenster nicht unter die Dachschräge passt.
  Im Bereich Dach kann man beim Satteldach die Lage der Mittelpfette eingeben. Bleibt das Feld leer, sind alle Ergebnisse wie vorher.
- **Grund:** Für ein ganzes Gebäude braucht man auch die Bauteile aus Stahlbeton. In einem Entwurf liegt die Mittelpfette oft nicht genau in der Mitte.

### 29.12.2026: Neue Bereiche „OG und EG“ und „Mengen“
- **Vorher:** Das Programm endete beim Dachgeschoss, und Holz- und Betonmengen fehlten.
- **Auftrag an den Agenten:** derselbe wie beim Bereich Dachgeschoss: alles berechnen, was man für ein Bauprojekt braucht.
- **Nachher:** Decken, Unterzüge, Stützen, Stürze und Fundamente werden vorbemessen. Der Bereich „Mengen“ nennt das Volumen je Bauteil und die Summen für Beton und Holz.
  Pfetten und Pfosten bekommen einen Querschnitt. Das Wechseln der Bereiche steht jetzt in `start.js`.
- **Grund:** Für einen Entwurf braucht man die Abmessungen und Mengen des ganzen Gebäudes.

### 29.12.2026: Fundamente genauer berechnet
- **Vorher:** Die Streifen unter den Giebelwänden waren so breit wie unter den Traufwänden, obwohl dort weniger Last ankommt. Fundamentmaße aus einem Plan konnte man nicht eingeben.
- **Auftrag an den Agenten:** die Fundamentmenge noch einmal mit der Zeichnung vergleichen (Hinweis aus einer Prüfung durch einen KI-Agenten).
- **Nachher:** Giebel- und Traufwände werden getrennt berechnet. Das Eigengewicht der Einzelfundamente zählt mit ihrer wirklichen Höhe.
  Man kann eigene Maße und einen Streifen in der Mitte eingeben. Das Programm nennt dann den Sohlwiderstand, den der Boden dafür haben muss.
- **Grund:** Die Betonmenge der Fundamente hängt stark vom Boden ab. Sind die Fundamente schon gezeichnet, zählen deren Maße.
