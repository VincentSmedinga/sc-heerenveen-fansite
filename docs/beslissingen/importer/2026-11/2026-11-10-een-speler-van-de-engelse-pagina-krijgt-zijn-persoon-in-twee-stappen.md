# Een speler van de Engelse pagina krijgt zijn persoon in twee stappen

- **Datum:** 10 november 2026
- **Besluit:** een speler van de Engelse pagina zonder Nederlandse pagina krijgt zijn persoon in `findEnglishPersons` (#1043), in twee stappen.
  Eerst op exacte naam (`nameKey`) bij een persoon die al op een rij van een ander seizoen staat, als die naam van één persoon is: dat kost geen verzoek.
  Dan via de Engelse link van de speler, die de lezer in `englishPage` bewaart: de paginainformatie van de Engelse Wikipedia (`?action=info`) geeft het item van Wikidata, en het item (`Special:EntityData`) geeft de titel van het Nederlandse artikel (`sitelinks.nlwiki`).
  Die titel gaat als alias van de Engelse titel naar `lookUpPersonPages` en het personenboek, zodat het bestaande personenboek de persoon vindt of maakt en de Engelse titel onthoudt in `person_pages`.
  De rij zelf krijgt geen `wikipedia_page`, zodat de koppeling van doelpunten op naam (`playerLinker`) niet verandert.
  Een speler zonder Nederlands artikel (geen item, of een item zonder `nlwiki`) krijgt een persoon onder de Engelse titel, met `persons.english_title`; de importer vraagt de Nederlandse Wikipedia en Wikidata nooit naar zo'n titel (`personsToRead`).
  Een bestaande persoon van een rij wordt nooit vervangen door een andere.
  De verzoeken volgen de regels van de personen: een verzoek per titel, de pauze, stoppen na drie fouten achter elkaar, en een titel in `person_pages` kost er geen.
  `import:status` noemt per seizoen "Players without a person <seizoen>: N of M", en geen regel als het er nul zijn.
- **Waarom:** de Nederlandse titel is de sleutel van de personen, en zonder persoon kan de kaart Selectie de naam niet splitsen en is de speler niet aan andere seizoenen te koppelen.
  De Engelse Wikipedia geeft de Nederlandse titel alleen via Wikidata, omdat `?action=raw` geen taallinks heeft en `api.php` voor ons dicht staat in `robots.txt`.
  De vijf rijen van 2000/01 tot 2002/03 hebben geen leesdienst voor de selectie (`squadSources`): het zijn rijen met de bron `verslag` van `import:old-site`.
  Zijn stap `personen` (`importOldSitePersons`) koppelt alleen als hij zeker is en meldt de rest als twijfel (een doorverwijspagina, een ontbrekend artikel, geen voetballer).
  Dat blijft zo en hoort bij een eigen issue.
- **Alternatieven:** alleen de naamstap, maar dan blijven nieuwe spelers zonder persoon; een speler zonder Nederlands artikel zonder persoon laten.
- **Later:** op 10 november 2026 (#1048) geldt de naam van één persoon ook voor een rij zonder enige link, en een rij zonder link krijgt een persoon via de naam als titel (zie _Een selectierij zonder link krijgt een persoon op naam_).
- **Later:** de opgeslagen bron `verslag` heet sinds 30 december 2026 `wedstrijdgegevens` (#2940).
  Zie _Ook opgeslagen waarden die niemand ziet, krijgen de nieuwe naam_.
