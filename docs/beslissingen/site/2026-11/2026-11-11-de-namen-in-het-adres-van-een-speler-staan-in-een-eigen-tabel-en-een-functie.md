# De namen in het adres van een speler staan in een eigen tabel, en één functie houdt ze bij

- **Datum:** 11 november 2026
- **Besluit:** `persons.slug` is de naam in het adres van nu, en `person_slugs` bewaart elke naam die een persoon ooit had, die van nu erbij (#1079).
  Eén functie, `updatePlayerAddresses` in `@fansite/db/person-slugs`, geeft elke persoon met een rij in `players` zijn naam in het adres.
  Ze draait als de site start, na elke import van elk uur en nadat de redactie in Beheer een speler toevoegt, wijzigt of twee personen samenvoegt.
  - **De naam:** `persons.name`, of zonder die naam de naam van zijn nieuwste rij in `players`.
  - **Stabiel:** een persoon houdt zijn naam van nu zolang die bij zijn naam past, ook als er later een persoon met dezelfde naam komt.
  - **Botsing:** het lagere nummer krijgt de naam; daarna de naam met het geboortejaar, en dan de naam met het nummer.
    Een naam die een andere persoon ooit had, krijgt niemand anders, zodat een oud adres nooit naar een andere speler leidt.
  - **Nooit:** `kies` en een naam die op een seizoen lijkt, zoals `2025-26`.
  - **Samenvoegen:** `mergePersonInto` zet de namen van de persoon die verdwijnt op de persoon die blijft, in dezelfde transactie.
    Had de persoon die blijft nog geen adres, dan krijgt hij dat van de ander tot de functie weer draait.
  - **Een oud adres** antwoordt met 308 en het adres van nu.
- **Waarom:** een naam in het adres hangt af van de andere personen, dus hij moet bewaard worden en kan niet bij elk verzoek worden uitgerekend.
  Eén functie die niets doet als alles klopt, is eenvoudiger dan elke plek die een naam of een speler verandert, apart te laten schrijven.
  Een import met de hand, zoals van een eerder seizoen, laat het over aan de import van het volgende uur.
- **Alternatieven:** alleen een tabel met een kolom "huidig" (de naam van nu is dan een zoekvraag in plaats van een kolom); de naam bij elk schrijven in het beheer en de importer bijwerken (veel plekken, en een vergeten plek maakt een speler zonder adres).
