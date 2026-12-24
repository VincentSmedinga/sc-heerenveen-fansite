# De Q-nummers en paginanummers komen uit de pagina-informatie van het artikel

- **Datum:** 8 november 2026
- **Besluit:** voor elke persoon zonder Q-nummer vraagt de importer één keer de pagina-informatie van het artikel (`/wiki/<titel>?action=info`) en leest daaruit het paginanummer (`wgArticleId`) en het Q-nummer (de link naar `Special:EntityPage/Q…`).
  Een titel zonder artikel (paginanummer 0) en een artikel zonder item blijven leeg, zonder gok, en de persoon is dan toch gelezen.
  Tussen twee verzoeken wacht de stap 250 milliseconden.
  De lijn van een positie komt uit een lijst op Q-nummer (`wikidataPositionLines` in `person-lines.ts`), niet op het label.
- **Waarom:** de API en de REST-adressen van de Nederlandse Wikipedia staan in de `robots.txt` onder `/w/` en `/api/`, en de pagina-informatie onder `/wiki/` is het enige adres dat beide gegevens in één verzoek geeft en door `robots.txt` mag.
  Het is een pagina van ongeveer 57 kilobyte.
  De wachttijd houdt een run van 200 personen naar onze schatting op ongeveer vijf minuten, zodat de vergrendeling niet lang vastzit.
  Een Q-nummer verandert niet als het label verandert, en een positie die niet in de lijst staat is een bewuste leemte in plaats van een gok.
- **Nadeel:** de pagina-informatie is html, dus de importer leest twee vaste stukken tekst eruit.
  Verandert MediaWiki die, dan geeft de stap een waarschuwing en leest hij niemand tot dat is hersteld.
- **Alternatieven:** de gewone pagina (meer html dan nodig); de API met `prop=pageprops` (geweigerd door `robots.txt`); het Q-nummer zoeken via de titel op Wikidata (`Special:ItemByTitle`, geweigerd).
