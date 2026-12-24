# De kaart Aan de beurt kiest één wedstrijd, en de startpagina toont dezelfde stap als eerste regel

- **Datum:** 7 december 2026
- **Besluit:** `upNextOf` in `apps/site/src/beheer/up-next.ts` kiest de wedstrijd van de kaart Aan de beurt, de stap en het doel van de stap (#1992).
  De volgorde: een wedstrijd die bezig is ("Bijhouden"), de wedstrijd van vandaag voor de aftrap ("Opstelling klaarzetten"), en de laatste wedstrijd die voorbij is, als hij iets mist.
  De stap hoort dan bij het eerste wat hij mist, in de volgorde van `lacksOf`; Wikipedia telt hier niet mee.
  Anders is de kaart rustig, zonder stap, met de volgende wedstrijd, en zonder volgende wedstrijd staat er geen kaart.
  De kaart staat alleen bij het lopende seizoen.
  De startpagina gebruikt dezelfde functie (`readStartWork`): de stap van de kaart is de eerste, vette regel van Te doen, en de regel over de wedstrijden telt die wedstrijd niet mee ("n andere wedstrijden waar nog iets ontbreekt").
- **Waarom:** de kaart en de startpagina zeggen zo altijd hetzelfde over dezelfde wedstrijd.
  De punten over Wikipedia hebben hun eigen kaart bij de wedstrijd en hun eigen regel op de startpagina.
- **Alternatieven:** de startpagina kiest zelf een stap; de punten over Wikipedia tellen ook op de kaart.
