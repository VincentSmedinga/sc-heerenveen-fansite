# Fans staat op elke omgeving aan, zonder instelling per onderdeel

- **Datum:** 16 december 2026
- **Besluit:** de vijf schakelaars van Fans verdwijnen, ook `FANS_ACCOUNTS` (#2149).
  Fans staat op elke omgeving aan en gaat met de rest van de site live.
  Een onderdeel uitzetten kan daarna alleen met een wijziging en een release.
  - **De code:** pagina's, acties, menu's, kaarten, de import en de mail vragen niet meer of een onderdeel aan staat.
    Een oude regel in de omgeving leest niemand meer, met welke waarde ook.
  - **Alleen voor de stand zonder spellen:** de kaarten "Wat komt er" en "Maak alvast een account" op `/fans` en de zin op Mijn account dat er nog geen spel is, zijn weg.
  - **De herinnering:** `FANS_REMINDER_SECRET`, `FANS_REMINDER_HOUR` en `FANS_REMINDER_LIMIT` blijven.
  - **Per verzoek:** de lay-out roept `connection()` nog aan, zodat geen pagina tijdens de build wordt gemaakt.
- **Waarom:** de spellen werken niet zonder accounts, en het hele hoofdstuk gaat met de site live.
  Zo is er één stand om te testen, en heeft productie geen regel nodig die iemand kan vergeten.
- **Alternatieven:** alleen de vier schakelaars van de spellen weghalen en `FANS_ACCOUNTS` houden als noodrem; de schakelaars houden en ze op productie aanzetten.
