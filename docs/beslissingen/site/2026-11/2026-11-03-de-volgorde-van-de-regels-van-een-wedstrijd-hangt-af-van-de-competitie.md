# De volgorde van de regels van een wedstrijd hangt af van de competitie

- **Datum:** 3 november 2026
- **Besluit:** `Match` heeft twee vormen, die `competition` kiest (#665).
  - **Met `competition`** (Programma en de kaart Wedstrijden op de homepage): de eerste regel is `zo 8 nov 12:15 · Abe Lenstra Stadion`, daaronder staan de clubs en eventueel de doelpunten, en de laatste regel is `Eredivisie · Speelronde 12`.
  - **Zonder `competition`** (onder een kop die de competitie noemt): de eerste regel is `Speelronde 1 · zo 11 aug 2024 · Johan Cruijff ArenA`, gevolgd door de clubs en de doelpunten.
  - **In beide vormen:** "Gegevens nog niet beschikbaar" en een `note` blijven de laatste regels.
    Een uitslag toont de dag en geen tijd, en het jaar alleen als het niet dit jaar is.
    Een uitgestelde wedstrijd zegt "Uitgesteld" waar de dag zou staan, dus `Uitgesteld · <stadion>` als eerste regel (zonder `competition` komt de ronde ervoor).
    Een wedstrijd zonder stadion toont alleen de dag of de tijd.
  - De kaart Wedstrijden op de homepage gebruikt de vorm met de competitie, want ze mengt een uitslag en een programma zonder kop die de competitie noemt.
- **Waarom:** in Programma bepaalt de datum de volgorde, dus die staat bovenaan; onder de kop van een competitie leest de ronde als het begin van de regel.
  De volgorde in de broncode is de volgorde op het scherm en voor een schermlezer.
- **Alternatieven:** overal dezelfde volgorde (de competitie staat dan tientallen keren onder een kop die haar al noemt, zoals bij #658 is besloten).
- **Later:** zie _Een wedstrijd heeft twee metaregels met een vaste rol en een vaste volgorde_ in `designsysteem/` (14 november 2026): `competition` kiest geen vorm meer, de dag en de ronde staan altijd boven de clubs, en het stadion staat onder de clubs.
- **Later:** een uitslag toont sinds 13 december 2026 de dag zonder weekdag en altijd met het jaartal (zie _Een gespeelde wedstrijd heeft altijd haar jaartal_ in `redactie/`).
