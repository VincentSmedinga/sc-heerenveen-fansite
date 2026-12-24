# Tegenstanders heeft een zijkolom met de kaart Gemiddeld resultaat, en "Alle tegenstanders" is wit

- **Datum:** 4 november 2026
- **Besluit:** de pagina `/statistieken/tegenstanders` heeft een zijkolom (`Page.Sidebar`) met de zachte kaart "Gemiddeld resultaat" met de top 10 (#699), en de kaart "Alle tegenstanders" in de hoofdkolom wordt wit (`default`).
  - **De zijkolom** heet "De punten per wedstrijd en de bron".
    De bronvermelding (`OpponentsCredit`) staat daarin onder de kaart, zoals op Spelers en op de pagina van een club, en niet meer onder de lijst.
    Op een telefoon volgt de zijkolom de hoofdkolom, dus de top 10 staat onder de lijst met alle tegenstanders.
  - **De tabel** is een `DataTable` met de kolommen plaats (#), club (een link), de punten per wedstrijd (P, in het halfvette gewicht) en gespeeld (G).
    De plaats komt uit de nieuwe eigenschap `position` van een rij (zie _`DataTable` kan de plaats van een rij in een ranglijst tonen_ in `designsysteem/`).
    De tabel is niet te sorteren: de volgorde is het punt van de kaart.
    Het bijschrift is onzichtbaar en noemt de volgorde, en een regel eronder legt P en G uit: "P punten per wedstrijd, G gespeeld".
    De # van de plaats staat nooit in de legenda: de eigenaar wil dat niet (4 november 2026), en de plaats is geen afkorting die uitleg nodig heeft.
    De kaart is een onderdeel van de site (`TopPointsCard`), geen onderdeel van het designsysteem.
  - **De berekening** staat in `topPointsOf` in `src/opponents.ts`, zonder database, en de regels staan in _De kaart Gemiddeld resultaat toont de top 10 van clubs met minstens 5 wedstrijden en volgt de schakelaar_ in `redactie/`.
- **Waarom:** de lijst met alle tegenstanders is de hoofdinhoud van de pagina en dus wit (regel 1 van _De vier vlakken van een kaart hebben een betekenis_); een ranglijst die erbij hoort is zacht (regel 4).
  Een zijkolom is de plek voor wat de hoofdinhoud aanvult, zoals op Spelers.
  De bronvermelding hoort bij beide kaarten, dus ze staat bij de zijkolom en niet tussen de lijst en de top 10 op een telefoon.
- **Nadeel:** de top 10 is op een telefoon pas na een lange lijst te zien.
- **Alternatieven:** de kaart in de hoofdkolom (de lijst met alle tegenstanders komt dan later in beeld); "Alle tegenstanders" zacht laten (twee kaarten zouden dan dezelfde betekenis krijgen); `DataTable` met de plaats als markering voor de rijkop (de plaats is dan geen kolom met een kop en staat niet recht onder elkaar); een gewone `table` in de site (de lint verbiedt HTML-elementen in de site); de bronvermelding in de hoofdkolom laten.
- **Later:** zie _Tegenstanders is een lijst van alle clubs en een pagina per club, onder Statistieken_ (31 oktober 2026): de pagina heeft sindsdien een zijkolom, en de lijst staat op het witte vlak.
- **Later:** zie _De vier vlakken van een kaart hebben een betekenis, en elke kaart volgt de eerste regel die past_ (1 november 2026) in `designsysteem/`: "Alle tegenstanders" volgt regel 1, de top 10 regel 4.
- **Later:** zie _In een tabel is vet voor het kerngetal, niet voor onze club of een achternaam_ in `designsysteem/`.
  De punten per wedstrijd zijn de `key`-kolom en staan in het zwaarste gewicht, niet in het halfvette.
- **Later:** zie _De kaarten Het makkelijkst en Het moeilijkst hebben een keuze Alle, Thuis en Uit en een top 5_ (19 november 2026) in `redactie/`: de kaart "Gemiddeld resultaat" heet sindsdien "Het makkelijkst" en heeft een keuze Alle, Thuis en Uit.
- **Later:** zie _De lijst met tegenstanders krijgt de brede kolom_ (1 december 2026): de lijst is op een breed scherm breder dan de zijkolom.
