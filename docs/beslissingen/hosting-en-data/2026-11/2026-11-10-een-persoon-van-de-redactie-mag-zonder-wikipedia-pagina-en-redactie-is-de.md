# Een persoon van de redactie mag zonder Wikipedia-pagina, en `redactie` is de laatste bron van een speler

- **Datum:** 10 november 2026
- **Besluit:** `persons.wikipedia_page` mag leeg zijn, voor een persoon die de redactie in het beheer maakt voor een speler zonder artikel (#1020).
  Zo'n persoon heeft alleen een naam, met `name_source` `redactie`, en geen rij in `person_pages`.
  - **De bronnen:** `playerSources` krijgt `redactie`, achteraan de lijst, en `personNameSources` krijgt `redactie`.
    De importer kiest als beste bron de eerste uit de lijst die spelers heeft, dus `redactie` wint nooit van een lijst van Wikipedia of van `verslag`.
    Het plafond van `redactie` in `sourceCeilings` is 30, zoals dat van `verslag`.
  - **De importer:** wat hij per titel leest, slaat een persoon zonder titel over: `createPersonBook`, `personNamesBySource`, `personsToRead` en `similarPersons`.
    Hij vraagt Wikidata dus nooit naar zo'n persoon.
  - **Eén weg naar een persoon:** het beheer maakt en vindt een persoon met `findOrAddEditorsPerson` in `@fansite/db/persons`, dat voor een titel `createPersonBook` gebruikt.
    Een titel die al bij een persoon hoort, maakt dus geen tweede persoon.
  - **Het logboek:** `audit_log.action` krijgt `player.add`, `player.edit` en `player.remove`, met het nummer van de speler in `item_id`.
  - **De migratie:** `0061_add_players_of_the_editors` verruimt alleen en kan opnieuw draaien.
    De unieke sleutel op `wikipedia_page` blijft: MariaDB laat onder zo'n sleutel meer dan één lege waarde toe.
    Terugdraaien kan zolang geen rij een nieuwe waarde of een lege titel heeft; de opdrachten om dat te tellen staan bovenaan het bestand.
- **Waarom:** de projecteigenaar besloot op 9 november 2026 dat de redactie een speler zonder pagina kan toevoegen, met een persoon eronder (#1020).
  De titel was tot nu toe de sleutel van een persoon, en een speler zonder artikel heeft er geen.
  Met `redactie` achteraan blijft de kaart Selectie doen wat ze deed: spelers uit de verslagen verbergt ze alleen als een betere bron het seizoen heeft.
- **Nadeel:** code die een persoon bij zijn titel zoekt, moet een lege titel overslaan.
  Vult de redactie een titel in die een doorverwijzing is, dan kan de importer later een tweede persoon maken voor het echte artikel; samenvoegen kan met #1027.
- **Alternatieven:** de naam als titel bewaren, zoals bij een rode link (de importer zou bij Wikidata het artikel van een naamgenoot lezen).
  Een eigen tabel voor personen van de redactie (twee soorten personen, en `players.person_id` zou naar twee tabellen moeten wijzen).
  `redactie` vóór `verslag` in de lijst (een seizoen met spelers uit de verslagen en één speler van de redactie zou op de kaart alleen die ene tonen).
- **Later:** de kaart Selectie verbergt geen spelers uit de wedstrijdgegevens meer; zie _De kaart Selectie toont iedereen die dat seizoen speelde_ (1 januari 2027) in `site/`.
