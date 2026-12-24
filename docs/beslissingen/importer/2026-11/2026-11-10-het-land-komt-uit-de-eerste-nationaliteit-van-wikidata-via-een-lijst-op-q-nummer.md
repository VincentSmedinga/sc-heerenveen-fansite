# Het land komt uit de eerste nationaliteit van Wikidata, via een lijst op Q-nummer

- **Datum:** 10 november 2026
- **Besluit:** de importer vult `persons.country` bij elke run uit de eerste nationaliteit van de persoon (`person_nationalities`, plaats 0), via de lijst `wikidataCountryCodes` in `apps/importer/src/person-countries.ts` (`refreshPersonCountries`, #1051).
  De lijst is elk item van Wikidata met een landcode van ISO 3166-1 die in gebruik is (`P297`, gelezen op 10 november 2026), en Kosovo (`XK`).
  Twee items zonder zo'n code staan er met de hand bij: het land Nederland (`Q55`) en het Koninkrijk Denemarken (`Q756617`).
  De stap kijkt naar personen zonder land en naar personen met de bron `wikidata`.
  Een land met een andere bron, zoals `manual`, verandert hij nooit.
  Een eerste nationaliteit die niet in de lijst staat, blijft een leemte: de run schrijft een waarschuwing met `Persons:` vooraan, met het Q-nummer, het label en het aantal personen.
  De tweede nationaliteit is dan geen gok.
- **Waarom:** een Q-nummer verandert niet als het label verandert, zoals bij `wikidataPositionLines`.
  Een land dat niet meer bestaat, zoals Joegoslavië, heeft geen code die klopt; de redactie kiest dan het land.
  De codes die mogen, staan in `@fansite/shared/countries`, zodat de importer en het beheer dezelfde lijst gebruiken.
- **Alternatieven:** de landcode per persoon bij Wikidata opvragen (een verzoek per land erbij, en `P297` ontbreekt bij de koninkrijken).
  Een korte lijst van de landen die we nu kennen (elke nieuwe speler uit een ander land is dan een leemte).
  De tweede nationaliteit nemen als de eerste geen code heeft (een gok).
- **Later:** sinds 10 november 2026 (#1052) vervangt het land van Wikidata ook een land met de bron `list`, `old-site` of `squad`.
  Alleen `manual` blijft altijd staan; zie _De bronnen van de linie en het land hebben een vaste volgorde_.
- **Later:** sinds #1278 staan Engeland, Wales, Schotland en Noord-Ierland in de lijst, en een persoon met `Q145` en precies één van die vier als `P1532` krijgt dat land (zie _Een Brits land komt uit de plaats, met een diepte van zes stappen_).
