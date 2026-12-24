# De kaarten Het makkelijkst en Het moeilijkst hebben een keuze Alle, Thuis en Uit en een top 5

- **Datum:** 19 november 2026
- **Besluit:** de kaart "Gemiddeld resultaat" op Tegenstanders heet "Het makkelijkst", en zij en "Het moeilijkst" hebben dezelfde opzet (#1416).
  - **De kop en het anker:** "Het makkelijkst", met het anker `het-makkelijkst`.
    Het oude anker `gemiddeld-resultaat` blijft niet bestaan: een anker volgt de kop, en niets verwijst ernaar.
  - **De uitleg:** onder de kop staat "Gemiddeld aantal punten per wedstrijd".
  - **De keuze:** elke kaart heeft een eigen `SegmentedControl` met Alle, Thuis en Uit, die in de browser werkt en niet in het adres komt (`VenueSwitch`).
    De server zet de panelen voor alle drie de keuzes klaar, de browser toont er één.
    Zonder JavaScript staat Alle er en zijn er geen knoppen.
    De keuze telt binnen de competitie van de pagina.
    Een wedstrijd is thuis of uit zoals hij is vastgelegd: `matches.home` heeft geen derde waarde, dus een neutraal veld heeft geen regel.
  - **De top 5:** de tabel toont de eerste vijf plaatsen, en "Toon 5 meer" (een `Disclosure`, dus zonder JavaScript te gebruiken) de plaatsen 6 tot en met 10 in een tweede tabel met een eigen bijschrift.
  - **Het minimum:** een club telt bij een keuze mee met minstens 5 gespeelde wedstrijden in die keuze, en een keuze toont een lijst als minstens 10 clubs meetellen.
    Anders staat er een zin ("Nog geen 10 clubs met minstens 5 gespeelde uitwedstrijden.") en blijft de kaart.
    Het geldt voor beide kaarten.
- **Waarom:** de twee kaarten horen bij elkaar en moeten dezelfde vragen beantwoorden: tegen wie gaat het goed of slecht, en is dat thuis of uit anders?
  Thuis en uit hebben ongeveer de helft van de wedstrijden, dus het minimum telt per keuze: anders zou een club met twee thuiswedstrijden bovenaan kunnen staan.
  Een `Disclosure` houdt de knop voor vijf meer bruikbaar zonder JavaScript, en de keuze in de browser houdt het adres zonder parameter.
- **Alternatieven:** één keuze voor beide kaarten (een plek boven de zijkolom en een gedeelde client-component); links met een parameter (elke keuze een adres, maar de pagina laadt opnieuw en de parameter botst met de competitie); het minimum op het totaal houden (een club met één of twee thuiswedstrijden kan dan bovenaan staan); een alias voor het oude anker (er is niets dat ernaar verwijst).
- **Later:** zie _Tegenstanders heeft een zijkolom met de kaart Gemiddeld resultaat, en "Alle tegenstanders" is wit_ (4 november 2026) in `site/`: de kaart heet sinds deze beslissing "Het makkelijkst".
- **Later:** zie _De kaarten Het makkelijkst en Het moeilijkst tonen vijf clubs per druk, tot 25, en gaan dan terug naar de top 5_ (19 november 2026): "Toon 5 meer" is geen `Disclosure` meer maar een knop die vijf rijen toevoegt.
  Daarna vervangen door _De kaarten Het makkelijkst en Het moeilijkst tonen een vaste top 10 in één onderdeel, `RankingCard`_ (19 november 2026): de top 5 en "Toon 5 meer" zijn weg, de kaart toont tien clubs in één tabel.
- **Later:** zie _De kaarten Het makkelijkst en Het moeilijkst tonen een vaste top 5_ (27 november 2026) in `site/`: een kaart toont de clubs die meetellen, hoogstens vijf, zonder minimum van 10 clubs.
- **Later:** zie _Het minimum van Het makkelijkst en Het moeilijkst hangt af van de competitie_ in `site/` (1 december 2026): 5 wedstrijden geldt alleen nog bij Alles en bij de competitie.
