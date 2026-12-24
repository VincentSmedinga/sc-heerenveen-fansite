# Het seizoen dat net voorbij is, wordt tot 1 september nog elke week gelezen

- **Datum:** 9 november 2026
- **Besluit:** van 1 juli tot en met 31 augustus leest de uurlijkse import ook het seizoen dat op 30 juni is afgelopen, één keer per week: de wedstrijden en de selectie (#975).
  De projecteigenaar keurde dat op 9 november 2026 goed; de punten hieronder zijn de keuzes bij het bouwen.
  - **Welk seizoen:** `endedSeasonOf` in `apps/importer/src/import-ended-season.ts` geeft het seizoen vóór dat van het moment, in juli en augustus, en anders geen.
    De dagen zijn die van UTC, zoals bij `seasonOf`: met de klok van Nederland zou de import op 1 juli tussen middernacht en twee uur het seizoen van twee jaar terug lezen.
  - **Hoe:** `importEndedSeason` leest na het lopende seizoen, in dezelfde run.
    De wedstrijden leest het met `importPastSeason`, de functie achter `import:season`.
    Er komt geen tweede cronjob en geen nieuwe workflow.
  - **De pauze:** `match_imports.retry_at` en `squad_imports.retry_at` van dat seizoen.
    Na een lezing die is opgeslagen of die faalt, zet de import de pauze op een week en vijf minuten.
    Een wijziging die wacht, heeft bij de volgende lezing dan altijd zeven dagen gestaan (`hasStood`), en de lezing schuift elke week één run van cron op.
    Vraagt Wikipedia om te wachten of weigert robots.txt, dan blijft de kortere pauze staan, want er is niets gelezen.
  - **Een fout:** een waarschuwing in de uitvoer en in de rij van dat seizoen.
    Ze stopt het lopende seizoen niet, verandert de exitcode niet en telt niet voor de mail over een import die blijft falen.
  - **De selectie:** de import leest haar met `importSquad`, de lezer van het lopende seizoen, met de optie `endedSeason`: dezelfde pagina en dezelfde controles als op 30 juni.
    Dat wijkt af van het issue, dat de controles van _Import squads_ noemt.
    `importPastSquad` bewaart de wedstrijden en doelpunten per speler niet in `player_season_stats` en heeft voor een seizoen na 2024/25 geen pagina in `squadSources`.
    Een selectietabel die een ronde achterliep, het voorbeeld uit het issue, kwam zo dus niet binnen.
    De eerste lezing vervangt bij dit seizoen nooit de spelers die er al staan.
  - **Wijzigingen die wachten:** de regels van _Een wijziging van Wikipedia krijgt een betrouwbaarheid, en een verdachte wijziging wacht_ blijven gelden.
    Wat leeg was, wordt meteen ingevuld; wat iets overschrijft, wacht en wordt overgenomen door de lezing van een week later, als de pagina dan nog hetzelfde zegt.
- **Waarom:** na de laatste wedstrijd verbetert Wikipedia nog een doelpuntenmaker of een aantal toeschouwers, en die verbetering kwam alleen binnen als iemand _Import season_ startte.
  Twee maanden is lang genoeg voor die verbeteringen, en één keer per week kost hoogstens negen lezingen.
  Een week na een fout is genoeg: een pagina die vandaag een controle niet haalt, haalt haar over een uur ook niet, en elk uur opnieuw vragen kost verzoeken zonder winst.
- **Alternatieven:** na een fout na een uur opnieuw proberen, zoals bij het lopende seizoen (een pagina die blijft falen kost dan twee maanden lang elk uur verzoeken en een regel in het logboek).
  De fouten meetellen voor de mail (met één lezing per week komt de mail pas na drie weken, en de status gaat over het lopende seizoen).
  De klok van Nederland voor de grenzen (wijkt af van `seasonOf`, met een verkeerd seizoen in de eerste uren van 1 juli).
  De selectie lezen met `importPastSquad`, zoals het issue vraagt (de eerste versie van deze wijziging; de cijfers van de spelers komen dan niet mee, en de reviewer wees daarop).
  `squadSources` een regel geven voor 2026/27 en later (lost de pagina op, niet de cijfers).
  Een eigen cronjob of workflow met een schema (meer om in te stellen op de host, terwijl de uurlijkse run er al is).
- **Later:** zie _In een seizoen dat voorbij is wint Wikipedia niet vanzelf van de redactie_ (10 november 2026): de lezing van een week later neemt een wijziging die wacht niet meer over.
  Wat leeg was, vult de lezing nog steeds meteen in; wat iets overschrijft, wacht tot een mens besluit.
  De pauze blijft een week en vijf minuten (`rereadEveryMs`), maar de vijf minuten beslissen niets meer: ze waren er voor de zeven dagen van `hasStood`.
