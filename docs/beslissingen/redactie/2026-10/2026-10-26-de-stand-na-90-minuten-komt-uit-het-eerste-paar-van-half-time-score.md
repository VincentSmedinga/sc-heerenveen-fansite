# De stand na 90 minuten komt uit het eerste paar van `half time score`

- **Datum:** 26 oktober 2026
- **Besluit:** bij een bekerwedstrijd met verlenging (`aet`) is het eerste getallenpaar van `half time score` de stand na 90 minuten, en `Match` toont die achter "n.v." tussen haakjes: "2–1 n.v. (1–1)".
  Ontbreekt hij of is hij niet te vertrouwen, dan staat er alleen "n.v.", en dat is geen fout.
  De stand bij de rust, het tweede paar, bewaart de import niet.
- **Opslag:** `matches` krijgt `after_ninety_for` en `after_ninety_against`, met een migratie (`0024_add_score_after_ninety`).
  Twee CHECK-constraints houden ze heel: ze zijn allebei leeg of allebei gevuld (`matches_after_ninety_in_a_pair`), en ze horen bij een wedstrijd met verlenging en zijn niet hoger dan de eindstand (`matches_after_ninety_within_extra_time`).
- **Inlezen:** de bekerpagina van 2025/26 heeft het in `half time score`, de oudere pagina's in de haakjes achter de score (zie _De bekerpagina's van eerdere seizoenen_).
  Een wedstrijd zonder `aet` heeft geen stand na 90 minuten, ook niet als er een komma in `half time score` staat.
  De import neemt het eerste paar alleen over als het tweede paar er niet boven ligt, want de rust kan niet later zijn dan minuut 90, en als het eerste paar niet boven de eindstand ligt.
  Een veld met één paar, een leeg veld of een veld dat we niet kunnen lezen geeft "niet bekend".
  Alleen de beker heeft het, zoals het issue vraagt; de play-offs voor de Conference League hebben dezelfde sjablonen, maar blijven buiten dit besluit.
- **Toon:** de stand staat tussen haakjes direct achter "n.v.", in de volgorde van de clubs, met een vaste spatie ertussen en voor "n.s.", zodat een smalle kaart de regel tussen de delen afbreekt.
  Bij strafschoppen volgt "3–3 n.v. (2–2), 5–3 n.s."; is de stand na 90 minuten niet bekend, dan blijft de vorm "3–3 (5–3 n.s.)".
  Een schermlezer hoort "2 tegen 1, na verlenging; na 90 minuten 1 tegen 1", en met strafschoppen "3 tegen 3, na verlenging; na 90 minuten 2 tegen 2; na strafschoppen 5 tegen 3".
  De kleur volgt de eindstand en de strafschoppen, zoals voorheen.
  De uitleg onder de lijst noemt "n.v." ook bij een wedstrijd met strafschoppen waar de stand na 90 minuten bij staat.
- **Waarom:** het veld heet "rust" maar bevat bij verlenging twee paren: de stand na 90 minuten en de rust.
  Dat blijkt uit de wedstrijden van 2025/26 waar we de eindstand en de strafschoppen naast kunnen leggen.
  De stand na 90 minuten zegt of een wedstrijd na reguliere tijd gelijk stond of al beslist leek.
- **De pagina is niet overal gelijk:** van de 25 wedstrijden met verlenging op de pagina (gelezen op 1 november 2026) hebben er 13 twee paren in de volgorde van het besluit, 6 hebben het veld niet of één paar, en 6 hebben de paren omgedraaid (de rust eerst, bijvoorbeeld "1 – 2, 3 – 3" bij een eindstand van 3 – 3).
  Bij 3 van de 13 is de stand na 90 minuten gelijk aan de eindstand, omdat de verlenging zonder doelpunt bleef.
  Het issue schreef dat hij nooit gelijk is; dat klopt dus niet, en de database eist het niet.
  Omgedraaide paren zijn aan de regel te herkennen, en dan blijft de stand onbekend.
- **Alternatieven:** de stand na 90 minuten uit de doelpunten (#297) uitrekenen (vraagt de minuten van elk doelpunt, die niet altijd kloppen); alleen "n.v." tonen (de supporter weet niet hoe het ervoor stond); omgedraaide paren omdraaien (dat is raden); een veld dat niet klopt als fout behandelen (de import van de hele pagina zou stoppen voor één verkeerd veld).
- **Later:** zie _De stand na 90 minuten geldt ook voor een play-offwedstrijd in één keer_: de play-offs voor de Conference League hebben hem nu ook, voor een ronde in één wedstrijd.
