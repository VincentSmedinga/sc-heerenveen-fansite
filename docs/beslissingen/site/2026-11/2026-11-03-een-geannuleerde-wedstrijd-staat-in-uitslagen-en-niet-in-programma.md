# Een geannuleerde wedstrijd staat in Uitslagen en niet in Programma

- **Datum:** 3 november 2026
- **Besluit:** een wedstrijd met de status `cancelled` zegt "Geannuleerd" waar de tijd of de uitslag zou staan, in dezelfde plaats en vorm als "Uitgesteld" in `Match`.
  Hij staat niet in Programma, is nooit "de volgende wedstrijd" of "de vorige wedstrijd" op de homepage, en staat wel in de lijst met uitslagen van zijn seizoen, in zijn speelronde.
  - **Hoe:** `hasBegun` in `src/matches.ts` telt een geannuleerde wedstrijd als begonnen, zodat `programmeOf` hem niet meer geeft en `overviewOf` hem bij de uitslagen zet.
    `previous` slaat hem over.
    `lacksResult` zegt niets bij hem, dus de regel "Gegevens nog niet beschikbaar" komt er niet.
  - **De pagina van een tegenstander:** hij staat niet bij de wedstrijden die nog komen (dat is Programma, zie `upcomingOf`) en telt niet mee in de onderlinge cijfers en de laatste vijf, want die tellen alleen `played`.
    De pagina toont geen lijst van eerdere wedstrijden zonder uitslag, dus daar staat hij ook niet.
  - **De cijfers:** de statistieken, de vorm, de topscorers en de stand tellen alleen `played`, dus een geannuleerde wedstrijd telt nergens.
    De stand komt uit de tabel van de pagina en verandert niet.
  - **Beheer:** de keuzes voor de status hebben "Geannuleerd" (`statusChoices`), de lijst zegt "Geannuleerd", en een invoer met die status wordt bewaard zonder uitslag en zonder toeschouwers.
    Er komt geen reden bij; beheer kan zelf een `note` toevoegen.
  - **Toegankelijkheid:** "Geannuleerd" staat als tekst en heeft hetzelfde gewicht en dezelfde kleur als "Uitgesteld" (`.hf-match-cancelled` naast `.hf-match-postponed`).
    Een schermlezer hoort "Speelronde 27, Geannuleerd, sc Heerenveen tegen Willem II".
- **Waarom:** een wedstrijd die nooit meer wordt gespeeld, is geen wedstrijd die nog komt en geen uitslag, maar hij hoort in de lijst van zijn seizoen, zodat speelronde 27 tot en met 34 van 2019/20 geen gat is zonder uitleg.
- **Alternatieven:** de wedstrijd in Programma laten staan met "Geannuleerd" (hij staat daar dan eeuwig, tussen wedstrijden die nog komen); hem uit alle lijsten halen (een gat zonder uitleg); een eigen kaart "Geannuleerd" naast de uitslagen (meer plekken om te onderhouden voor acht wedstrijden).
