# Wedstrijden · Cijfers heeft de kaart Seizoen voor seizoen, met een rij per seizoen

- **Datum:** 14 november 2026
- **Besluit:** op `/wedstrijden/cijfers/alle` staat als eerste kaart van de groep Seizoenen de kaart Seizoen voor seizoen, op het witte vlak.
  Bovenaan staat de lijn van onze eindplek, zoals de kaart Onze plek door de jaren die had, die kaart vervalt.
  De tabel heeft een rij per seizoen waarvan we wedstrijden hebben, het nieuwste bovenaan, met de kolommen Seizoen, Plek, W, G, V en D (doelpunten voor–tegen), en het lopende seizoen heeft "(nu)".
  - **Gewonnen, gelijk, verloren:** drie kolommen met de letters van `tableColumns` en een legenda onder de tabel, in plaats van één kolom "W–G–V" zoals het ontwerp het toont: zo is elke letter een kolom die een schermlezer kent, en past de tabel op 320 pixels.
  - **Het seizoen is een link** naar `/wedstrijden/<seizoen>`, het lopende seizoen naar `/wedstrijden`.
  - **De plek** kennen we sinds het eerste seizoen met een stand (2010/11).
    Een seizoen zonder stand heeft een streepje, en een schermlezer hoort "geen stand".
    Een regel onder de tabel zegt sinds wanneer we de plek kennen, en dat de plek altijd die in de Eredivisie is, ook bij de keuze Beker of Europa.
    Zonder stand van welk seizoen ook is er geen lijn, en de regel zegt dat we de plek nog niet kennen.
  - **De laatste vijf seizoenen** staan in de tabel, de rest achter een `Disclosure` "Toon alle 37 seizoenen" met een tweede tabel, zonder JavaScript.
  - **De telling** (`seasonTalliesOf`) volgt de keuze van de competitie en gebruikt `playedMatchesOf` en `resultOf`, dus een beslissing door strafschoppen telt als winst of verlies.
    Een seizoen zonder gespeelde wedstrijd in die keuze heeft streepjes.
  - **Weggelaten:** een kolom met de hoofdtrainer of de clubtopscorer (te breed voor een telefoon; de topscorer staat in #1220).
- **Waarom:** alle seizoenen in één tabel, elk met een weg naar dat seizoen, is wat een eigen pagina Seizoenen (#782) zou doen.
  De kaart doet dat zonder pagina erbij.
- **Alternatieven:** een eigen pagina `/seizoenen` (#782); één kolom W–G–V; een kolom per seizoen met de hoofdtrainer.
- **Later:** zie _Een seizoen in de Eerste divisie staat in een eigen band onder de 18, met een gestippelde lijn_ (19 november 2026): de plek is die van de competitie waarin we speelden, en de Eerste divisie staat erbij.
- **Later:** zie _De rest van een lijst komt met een knop in dezelfde tabel of lijst erbij_ (26 november 2026): de rest van de seizoenen staat in dezelfde tabel, achter de knop "Toon alle <n> seizoenen"; zonder JavaScript staan ze er allemaal.
- **Later:** zie _De competitie heet naar de wedstrijden die we tellen_ (30 november 2026) in `redactie/`: de regel over de plek onder de tabel is weg (#1762).
  Alleen zonder stand van welk seizoen ook zegt de kaart nog dat we de plek niet kennen.
- **Later:** zie _Seizoen voor seizoen zegt wat de cijfers tellen_ en _Seizoen voor seizoen zegt welke competitiewedstrijden ontbreken_ (30 november 2026): onder de tabel staat weer welke competities de cijfers tellen en van welke competitie de plek is, en wat we van een seizoen missen.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (1 december 2026, #1816): op de themapagina Historie zijn de grafiek en de tabel twee kaarten, Seizoen voor seizoen en De seizoenen, en linkt een seizoen naar zijn pagina Seizoen.
  Op Cijfers blijft de kaart zoals ze was.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1812): op Historie is Seizoen voor seizoen de grafiek, en staat de tabel in de kaart De seizoenen.
