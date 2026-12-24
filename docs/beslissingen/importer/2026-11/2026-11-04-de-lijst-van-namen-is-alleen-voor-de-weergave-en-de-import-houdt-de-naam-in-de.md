# De lijst van namen is alleen voor de weergave, en de import houdt de naam in de kop

- **Datum:** 4 november 2026
- **Besluit:** de namen van de lijst van de redactie (`club_name_periods`, #705) komen bij het opslaan ook in `club_names`, behalve de naam in de kop, zodat de import een hernoemde club vindt.
  De import bepaalt de naam in de kop en de slug, ook voor een club met een lijst.
  Een naam die bij een andere club hoort, wordt geweigerd.
  - **Wat "bij een andere club" is:** de naam in de kop of een andere naam van een andere club, op naam zonder verschil in hoofdletters, accenten en leestekens (`normaliseClubName`), zoals de import zoekt.
  - **Wat weghalen doet:** een naam uit de lijst halen of de hele lijst weghalen laat `club_names` zoals het is, want de import kan de naam intussen hebben gebruikt voor een wedstrijd.
  - **De test:** na het opslaan van een lijst met FC en PEC vindt `createClubBook` (de import) een wedstrijd tegen "FC …" bij dezelfde club en maakt hij geen tweede club.
- **Waarom:** zo ontstaat bij een naamswijziging geen tweede club, zoals bij AZ en Excelsior (#680), en de import hoeft geen tweede bron van waarheid voor de naam in de kop te kennen.
- **Nadeel:** staat de laatste naam van de lijst niet gelijk aan de kop, dan zegt het beheerscherm dat in tekst; de redactie of een volgende import lost het op.
- **Alternatieven:** de nieuwste naam van de lijst wordt de naam in de kop (de import moet dan voor die clubs ophouden de naam te veranderen: meer regels en meer risico).
