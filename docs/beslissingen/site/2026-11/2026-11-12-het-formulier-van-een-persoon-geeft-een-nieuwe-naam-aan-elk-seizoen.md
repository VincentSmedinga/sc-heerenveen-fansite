# Het formulier van een persoon geeft een nieuwe naam aan elk seizoen

- **Datum:** 12 november 2026
- **Besluit:** `/beheer/personen/<id>` is het formulier van een persoon, in de delen Naam, Leven, Land en Linie, elk met een eigen adres zoals bij een wedstrijd (#1164).
  - **De naam:** een nieuwe naam gaat naar de persoon, met de bron `redactie`, en naar `players.name` van zijn speler in elk seizoen.
    Daar is de naam vanaf dan van de redactie (`editors_fields`), zodat de importer hem laat staan.
    Heeft een seizoen al een andere speler met die naam, dan weigert het formulier hem.
  - **De Wikipedia-pagina** volgt de regels van het formulier van een speler: een persoon zonder pagina krijgt hem, een persoon met een pagina houdt die, en een pagina van een andere persoon geeft een link naar het samenvoegen.
    Krijgt de persoon een pagina, dan krijgen zijn spelers zonder pagina hem ook.
  - **De geboortedatum** is één veld: een jaar (`1985`) of een datum (`14-3-1985`).
    Een maand van Wikidata staat er als `3-1985` en blijft zo zolang de redactie het veld niet aanpast.
  - **Opslaan** vraagt een reden, die met wat er veranderde in `person.edit` komt.
    Van de geboortedatum zegt het logboek alleen dat hij is ingevuld, aangepast of weggehaald: een geboortedatum is een persoonsgegeven en hoort niet in het logboek.
    Een deel slaat alleen zijn eigen velden op en controleert alleen die.
  - **De weg terug** gaat met `terug` naar de pagina waar de redactie vandaan kwam, zoals het formulier van een speler; zonder `terug` naar Spelers, want er is geen lijst van personen.
- **Waarom:** een persoon heeft geen seizoen, dus een naam die alleen bij de persoon verandert, laat in elk seizoen de oude naam staan.
  Eén veld voor de datum werkt zonder JavaScript en met elk hulpmiddel; een datumveld van de browser kent geen los jaar.
- **Alternatieven:** alleen de persoon hernoemen en de seizoenen laten (de lijst van een seizoen toont dan de oude naam); drie velden voor dag, maand en jaar (meer werk voor een veld dat meestal een jaar is); een datumveld van de browser met een apart veld voor een jaar.
- **Later:** zie _De reden bij een opslag of een besluit in het beheer is optioneel_ (12 november 2026): de reden bij Opslaan mag leeg.
- **Later:** zie _De quiz vraagt de kant van spelers, een speler tegelijk_ (13 november 2026): het deel Linie heet nu Linie en kant en heeft ook de keuze Kant.
- **Later:** zie _De naam van een speler hoort bij de persoon, de tekst op een regel is de naam van de bron_ in `hosting-en-data/` (26 november 2026): een nieuwe naam gaat alleen naar de persoon.
  `players.name` en `editors_fields` veranderen niet, en de weigering bij een andere speler met die naam is weg.
- **Later:** sinds 22 december 2026 heeft het formulier ook het deel Rugnummers; zie _De rugnummers van alle seizoenen staan op het formulier van het profiel_.
- **Later:** zie _De kant van een speler verdwijnt uit de database en het beheer_ in `hosting-en-data/` (30 december 2026): het deel heet weer Linie en heeft geen keuze Kant.
