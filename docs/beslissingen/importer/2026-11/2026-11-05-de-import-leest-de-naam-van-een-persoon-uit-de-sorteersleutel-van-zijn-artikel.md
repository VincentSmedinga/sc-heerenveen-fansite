# De import leest de naam van een persoon uit de sorteersleutel van zijn artikel

- **Datum:** 5 november 2026
- **Besluit:** de import leest de naam van een persoon uit hetzelfde verzoek waarmee hij de titel opvraagt (#715).
  Een nieuwe titel kost dus één verzoek, ook voor de naam.
  `lookUpTitles` bewaart de sorteersleutel van elk artikel dat het opvraagt, en `personNameOf` in `apps/importer/src/person-name.ts` maakt er de naam van.
  - **De sleutel past** als de achternaam in `{{DEFAULTSORT:Achternaam, Voornamen voorvoegsel}}` het eind van de titel is, zonder te letten op accenten, hoofdletters, punten en streepjes (`Anholt, Pele van` past op `Pelé van Anholt`, `St Juste, Jerry` op `Jerry St. Juste`, en `Basacikoglu` op `Başacıkoğlu`).
    De naam komt uit de titel, met accent, niet uit de sleutel.
    De kleine woorden vlak voor de achternaam, en die waarmee hij begint (`Van der Vaart`), zijn het voorvoegsel.
  - **De gok** geldt zonder sleutel of als de sleutel niet past: het laatste woord is de achternaam, de kleine woorden ervoor zijn het voorvoegsel, en een naam van één woord is een achternaam zonder voornaam.
    De kleine woorden zijn `al`, `bin`, `da`, `das`, `de`, `del`, `den`, `der`, `di`, `do`, `dos`, `du`, `el`, `ibn`, `la`, `le`, `te`, `ten`, `ter`, `van` en `von`.
  - **De lijst `personNames`** in `apps/importer/src/person-names.ts` zegt per titel de voornaam, het voorvoegsel en de achternaam.
    Die gaat voor alles, geeft `manual` en wordt nooit vervangen.
    Ze start leeg.
  - **Een persoon zonder naam**, uit de import van #714, krijgt zijn naam bij de eerstvolgende import van een seizoen met zijn titel: de import vraagt zijn artikel nog één keer op.
    Een tweede run schrijft niets en vraagt niets.
    Een persoon met een naam houdt hem, behalve dat een naam uit de lijst voorgaat.
  - **Het logboek** noemt per run hoeveel namen zijn bewaard, per bron, en schrijft een waarschuwing met `Persons:` vooraan voor elke gok, met de titel en de uitkomst.
    `pnpm run import:status` toont de aantallen per bron.
- **Waarom:** een naam uit een bron is beter dan een gok bij elk bezoek, en een gok die in het logboek staat kan met de lijst worden verbeterd.
  De sleutel staat in het artikel dat we toch al opvragen, dus de naam kost geen verzoek erbij voor een nieuwe titel.
- **Nadeel:** het eenmalig opvragen van het artikel van elke bestaande persoon kost ongeveer 680 verzoeken.
  Een artikel zonder pagina (een rode link) heeft nooit een sleutel, dus zijn naam is altijd een gok.
- **Alternatieven:** de naam bij het tonen raden (de huidige fout); Wikidata (de `robots.txt` weert ons); de sleutel laten gelden zonder te controleren of hij op de titel past (een foute sleutel geeft dan een foute naam zonder dat iemand het ziet).
- **Later:** zie _Wikidata is de bron voor de gegevens van een persoon_.
  Wikidata is bereikbaar voor het item van een persoon, maar de naam in delen blijft uit de sorteersleutel komen: het item heeft geen voornaam en achternaam in de vorm die we bewaren.
- **Later:** een naam die de redactie invulde (`redactie`) vervangt de import sinds 10 november 2026 nooit, ook niet met een naam uit de lijst; zie _Wat de redactie van een speler zette, schrijft de import niet over_.
