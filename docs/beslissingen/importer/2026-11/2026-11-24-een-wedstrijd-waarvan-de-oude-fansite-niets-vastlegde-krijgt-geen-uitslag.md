# Een wedstrijd waarvan de oude Fansite niets vastlegde, krijgt geen uitslag

- **Datum:** 24 november 2026
- **Besluit:** de stap `matches` van `import:old-site` (#1622) geeft een wedstrijd van de oude Fansite de nieuwe status `result_unknown` ("Uitslag onbekend") als de oude Fansite er niets van vastlegde, en bewaart er geen 0 – 0 voor.
  - **De regel:** de uitslag en de rust zijn 0 – 0, en er zijn geen doelpunten of kaarten, geen opstelling, geen scheidsrechter, geen toeschouwers, geen cijfers voor hoekschoppen, overtredingen en buitenspel, en geen opmerking bij de uitslag.
    De wedstrijd houdt zijn datum, club en ronde, en krijgt geen uitslag, geen ruststand en geen toeschouwers.
  - **Wikipedia controleert alleen:** voor een wedstrijd in de Eredivisie of de Eerste divisie van 1990/91 tot en met 2006/07 leest de stap de kruistabel (`readCrossTable`, #976).
    Zegt de tabel 0 – 0, dan blijft het een gespeelde wedstrijd met 0 – 0.
    Zegt de tabel iets anders, of heeft ze niets voor die wedstrijd, dan volgt de wedstrijd de regel.
    Wikipedia vult de uitslag niet; dat doet een later issue.
    Een wedstrijd buiten de twee competities heeft geen kruistabel en volgt de regel zonder controle.
  - **Kan Wikipedia niet gelezen worden**, omdat de pagina ontbreekt of de tabel niet te lezen is, dan blijft de wedstrijd zoals hij is en staat er een regel in het logboek.
    Zo haalt een storing nooit een echte 0 – 0 weg; de volgende import doet het opnieuw.
  - **Leegmaken:** de import maakt een bewaarde wedstrijd van de oude Fansite die aan de regel voldoet leeg: de uitslag en de ruststand verdwijnen, `half_time_source` ook, en de status wordt `result_unknown`.
    Een wedstrijd met bron `redactie`, een uitslag die de redactie bewerkte, toeschouwers van de redactie of een ruststand van de redactie blijft altijd staan.
    Staat er later weer een uitslag in de bestanden, of vult de redactie hem in, dan wordt de status weer `played`.
    Een tweede import verandert niets.
    Een wedstrijd die een andere bron al kent, wordt niet geraakt.
  - **Controleverslag:** het logboek noemt per seizoen hoeveel wedstrijden `result_unknown` kregen en hoeveel 0 – 0-wedstrijden bleven omdat Wikipedia ze bevestigt.
  - **Database:** een migratie voegt de waarde toe aan de kolom `status`.
    De controle `matches_result_only_when_played` hoefde niet te veranderen, want ze noemt alleen `played`; een wedstrijd zonder uitslag mag geen uitslag, ruststand of toeschouwers hebben, zoals `postponed` en `cancelled`.
  - **De site** toont "Uitslag onbekend" waar de uitslag zou staan, in de lijsten, bij de club en bij de buurwedstrijden, met de datum en zonder streepje.
    De wedstrijd telt niet mee in standen, punten, doelpunten, reeksen, statistieken of de Prognose, en is geen "volgende" of "vorige" wedstrijd.
    De wedstrijd heeft wel een eigen pagina op het adres van de wedstrijd, zonder verslag: de twee clubs, de datum, de woorden "Uitslag onbekend" en de wedstrijd ervoor en erna.
    De pagina komt niet in zoekmachines, en een verslag of uitslag die later komt, neemt het adres over.
    In het beheer biedt alleen het formulier van zo'n wedstrijd de status aan; een uitslag invullen en `Gespeeld` kiezen maakt er weer een uitslag van.
- **Waarom:** de oude site had niets van deze wedstrijden, dus het zijn geen uitslagen, en een echte 0 – 0 mag niet weg.
  De rij en de datum blijven, zodat de uitslag later uit Wikipedia kan worden ingevuld.
  De import is herhaalbaar en zonder migratie van gegevens.
- **Alternatieven:** de rij verwijderen (de datum gaat verloren); de status `scheduled` houden (de site noemt een wedstrijd uit 1991 dan een wedstrijd die nog komt, en de Prognose laat er op voorspellen); elke 0 – 0 zonder gegevens weghalen (haalt echte nullen weg zonder bewijs); een vaste lijst van wedstrijden (dekt nieuwe gegevens niet);
- **Later:** zie _Wikipedia vult de uitslag van een wedstrijd zonder uitslag_ (24 november 2026): de import van een seizoen vult de uitslag wel, uit de kruistabel.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** zie _Zes Europese uitslagen komen met hun doelpunten uit een lijst_ (27 december 2026): zes wedstrijden zonder gegevens krijgen hun uitslag uit een lijst, en hun pagina toont die uitslag.
