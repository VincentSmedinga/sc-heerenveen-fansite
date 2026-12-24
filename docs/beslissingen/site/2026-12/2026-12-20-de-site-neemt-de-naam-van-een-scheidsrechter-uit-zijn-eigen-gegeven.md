# De site neemt de naam van een scheidsrechter uit zijn eigen gegeven

- **Datum:** 20 december 2026
- **Besluit:** overal waar de site een scheidsrechter toont of telt, komt de naam uit `referees` en niet uit de tekst van de bron (#2241).
  - **De naam** is voornaam, tussenvoegsel en achternaam, met een hoofdletter vooraan.
    Sorteren op naam gaat op de achternaam zonder tussenvoegsel.
  - **Onbekend:** een wedstrijd zonder `referee_id` telt als een wedstrijd zonder bekende scheidsrechter.
  - **Zoeken** houdt het adres `?scheidsrechter=<naam>`.
    Een naam die niet in `referees` staat, zoals een schrijfwijze met een land erachter, valt weg uit het adres.
  - **Dezelfde volle naam** is voor de site één scheidsrechter, op de kaart, de lijstpagina en in Zoeken.
  - **Beheer** toont en bewerkt de tekst van de bron, zoals eerst.
- **Waarom:** zo heeft één man overal één naam, en klopt het aantal in een link met wat Zoeken toont.
  De database maakt een volle naam niet uniek, en het adres kent alleen de naam.
- **Alternatieven:** het nummer in het adres (niet leesbaar, en oude links breken); twee scheidsrechters met dezelfde naam apart tellen (dan klopt het aantal in een link niet met Zoeken).
