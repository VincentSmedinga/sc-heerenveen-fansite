# De kaart Het moeilijkst is een eigen kaart onder Gemiddeld resultaat, berekend met `hardestOf`

- **Datum:** 9 november 2026
- **Besluit:** de zijkolom van Tegenstanders toont onder `TopPointsCard` de zachte kaart `HardestCard`, die niets rendert als `hardestOf` in `src/opponents.ts` geen plaatsen geeft.
  `hardestOf` gebruikt dezelfde punten (`pointsOf`), hetzelfde minimum (`topPointsMinimum`) en dezelfde volgorde op de echte verhouding als `topPointsOf`, maar dan laag naar hoog, met de vijf laagste, zonder database.
  Heeft minder dan `topPointsClubs` (10) clubs het minimum, dan zijn `places` leeg en `played` 0.
  De regels voor wat bezoekers zien staan in _De kaart Het moeilijkst toont de vijf clubs met de minste punten, vanaf 10 clubs_ in `redactie/`.
- **Waarom:** een eigen kaart en een eigen functie houden de top 10 zoals hij was, en de kaart verdwijnt zonder lege staat, want een zin "geen clubs" zou hier niets toevoegen.
- **Alternatieven:** `topPointsOf` laten kiezen tussen boven- en onderkant (de teruggegeven vorm wordt dan voor twee dingen gebruikt); de kaart een zin laten tonen als er te weinig clubs zijn.
- **Later:** zie _De kaarten Het makkelijkst en Het moeilijkst tonen een vaste top 5_ (27 november 2026): het minimum van 10 clubs is weg, en `hardestOf` geeft een plaats aan elke club die meetelt, hoogstens vijf.
- **Later:** zie _Clubs met een gelijk gemiddelde of gelijke punten staan in de volgorde van de KNVB_ (1 december 2026): de volgorde bij een gelijke verhouding is nu die van de KNVB, en `hardestOf` draait haar om, behalve de naam.
