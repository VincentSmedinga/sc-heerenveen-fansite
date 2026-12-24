# Wikipedia houdt de uitslag, het verslag houdt de rest

- **Datum:** 7 november 2026
- **Besluit:** de score, de status en de aftrap blijven van de import van Wikipedia (of van de redactie, zoals nu) (#828).
  De doelpunten van een wedstrijd met een verslag zijn die van het verslag: opslaan van een verslag zet `goals_edited`, zodat de import ze niet overschrijft, en een verschil met Wikipedia gaat naar de redacteuren zoals nu.
  De minuten, basisplaatsen, kaarten, assists en wissels bestaan alleen hier.
  - **Dit issue** legt alleen de tabellen en de lezers; het opslaan van een verslag en het zetten van `goals_edited` zijn voor het beheer (#829).
    De verzonnen wedstrijd van de seed krijgt geen rij in `match_edits`, want de import vervangt de verzonnen wedstrijden bij de eerste lezing.
- **Waarom:** de import en de mail over een afwijking werken al, en een verslag heeft meer precisie dan de lijst van Wikipedia.
  Wikipedia blijft de bron van wat zij wel heeft, met de bronvermelding van de pagina's die haar tonen.
- **Alternatieven:** de doelpunten van Wikipedia houden en die van het verslag erbij (twee lijsten die kunnen afwijken); de uitslag ook uit het verslag halen (de import en de stand per club lezen haar al).
