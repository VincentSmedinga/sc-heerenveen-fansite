# Een gebeurtenis in een wedstrijd heeft een vorm én een woord, nooit alleen een kleur

- **Datum:** 7 november 2026
- **Besluit:** `MatchEventIcon` (#842) heeft voor elke soort gebeurtenis een eigen vorm: doelpunt, eigen doelpunt, gele, rode en geel-rode kaart, wissel, erin, eruit en een gemiste of gestopte strafschop.
  Wie geen kleuren ziet, kan ze toch uit elkaar houden.
  Het woord zelf, zoals "Gele kaart", schrijft de pagina die het pictogram gebruikt: het pictogram is standaard verborgen voor schermlezers, en met een `label` krijgt het een naam, voor de plek waar geen tekst naast staat.
  - **De vormen:** het doelpunt is een voetbal in twee kleuren (de kleur van een kop met vlakken in de kleur van het vlak; bij een eigen doelpunt de kleur van een verlies).
    Een kaart is een afgeronde rechthoek in de kaartkleur met een rand in de tekstkleur.
    De geel-rode kaart is een gele en een rode die half over elkaar liggen.
    De wissel is één pictogram met twee pijlen (omhoog groen, omlaag rood), en erin en eruit zijn die pijlen apart.
    De gemiste strafschop is een ring met een kruis.
  - **De draaiing:** alle pictogrammen staan 12 graden met de klok mee gedraaid, zoals in het ontwerp.
  - **De maten:** een maat bij gewone tekst en een grotere voor de strafschoppenserie (#848).
    Ze volgen de tekst, want de maat is in `em`.
  - **De contrasten:** de rand in de tekstkleur geeft de vorm 3:1 tegen elk vlak in licht en in donker; de gele vulling alleen haalt dat niet (1,7:1 op wit).
- **Waarom:** kleur mag nooit het enige verschil zijn (WCAG 1.4.1), en een pagina met vijf soorten gebeurtenissen naast elkaar wordt anders alleen een rij gekleurde stippen.
- **Alternatieven:** een gekleurde stip per soort (kleur is dan het enige onderscheid).
- **Later:** zie _Een wissel is één regel met één pictogram: "A voor B"_ (7 november 2026): staat er een woord naast het pictogram dat hetzelfde zegt, dan blijft het woord weg voor wie ziet, en hoort een schermlezer het in de verborgen tekst.
- **Later:** zie _De kolommen van de tabellen hebben een pictogram in plaats van een letter_ (17 november 2026): alle pictogrammen staan 8 graden gedraaid, niet 12.
- **Later:** zie _De bal van de kolomkoppen is de enige voetbal op de site_ (29 november 2026): het doelpunt is de bal van de kolomkoppen, en bij een eigen doelpunt zijn alleen de rand, vijfhoeken en naden in de kleur van een verlies.
- **Later:** zie _Eén onderdeel `MatchIcon` tekent de pictogrammen van wedstrijden en tabellen_ (29 november 2026): `MatchEventIcon` is nu `MatchIcon`, met namen in camelCase, en een eigen doelpunt heeft naast de rode kleur een pijl die terugdraait.
- **Later:** zie _De regels voor grafieken staan in een hoofdstuk van de checklist, en een test meet de tonen_ (2 december 2026): hetzelfde geldt voor elk deel van een grafiek.
