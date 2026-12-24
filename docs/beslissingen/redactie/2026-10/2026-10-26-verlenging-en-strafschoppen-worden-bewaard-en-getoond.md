# Verlenging en strafschoppen worden bewaard en getoond

- **Datum:** 26 oktober 2026
- **Besluit:** de import bewaart bij een bekerwedstrijd of er verlenging was en wat de strafschoppen waren, en `Match` toont dat met afkortingen ("n.v.", "(4–2 n.s.)"), met de volle woorden voor een schermlezer.
  De kleur van de uitkomst volgt de strafschoppen als die er zijn.
- **Opslag:** `matches` krijgt `extra_time` (standaard `false`), `penalties_for` en `penalties_against`, met een migratie (`0015_add_extra_time_and_penalties`).
  Drie CHECK-constraints houden ze heel: verlenging alleen bij een gespeelde bekerwedstrijd, strafschoppen in een paar, en strafschoppen alleen na verlenging en bij een gelijke stand.
  `goals_for` en `goals_against` blijven de stand uit `score`, zonder de strafschoppen.
- **Inlezen:** een gevuld `aet` is verlenging (op de pagina van de beker 2025/26 altijd `J`), en `penaltyscore` is "N – N" met team 1 eerst, omgezet naar de kant van sc Heerenveen.
  Een wedstrijd zonder score is nooit in verlenging, ook niet als `aet` er al staat.
- **Toon:** "n.v." en "(4–3 n.s.)" staan direct achter de uitslag, op de regel met de clubs: "sc Heerenveen 3–3 (5–3 n.s.) Proefstad SV".
  Ze horen bij de uitslag en zijn geen bijzaak, dus ze staan niet bij de competitie.
  De score van de strafschoppen staat in de volgorde van de clubs op de regel, tussen haakjes, en is lichter gedrukt dan de doelpunten.
  Beide zijn een `abbr` met een `title`, en voor de ogen alleen (`aria-hidden`).
  Een schermlezer hoort de volle woorden achter de uitslag: "1 tegen 1, na strafschoppen 4 tegen 3".
  Bij strafschoppen staat alleen "n.s.", want strafschoppen komen na verlenging.
  Onder een lijst met zulke wedstrijden staat wat de afkortingen betekenen ("n.v. na verlenging, n.s. na strafschoppen"), alleen van de afkortingen die in de lijst staan, voor wie geen muis heeft (WCAG 3.1.4).
- **Kleur:** bij strafschoppen is de uitkomst die van de strafschoppen, anders die van de stand.
  Een gelijke stand zonder strafschoppen blijft neutraal, ook als de strafschoppen nog niet op de pagina staan.
- **Waarom:** zonder dat staat een ronde die op strafschoppen is beslist, als een gelijkspel, en weet de supporter niet wie er doorging.
  Het staat op de pagina van de beker in aparte velden (`aet`, `penaltyscore`), dus inlezen is geen gokwerk, en de gewone `score` blijft zoals ze was.
- **Alternatieven:** het niet bewaren (dan blijft een gelijke stand in de beker vaag); de strafschoppen als gewone doelpunten bij de stand optellen (verkeerd: 1–1 wordt dan 5–3); de volle woorden "na verlenging" en "na strafschoppen" in beeld (de projecteigenaar koos op 26 oktober 2026 voor afkortingen, omdat de volle woorden de regel drukker maken).
  Daarom staan de volle woorden wel voor een schermlezer en in de `title`, want een schermlezer leest een afkorting slecht.
- **Later:** zie _De stand na 90 minuten komt uit het eerste paar van `half time score`_: is die stand bekend, dan staat er bij strafschoppen ook "n.v.", als "3–3 n.v. (2–2), 5–3 n.s.".
