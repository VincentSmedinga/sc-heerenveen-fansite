# De import van de oude fansite koppelt een wedstrijd op datum, en een datum die verandert staat in een lijst

- **Datum:** 24 november 2026
- **Besluit:** de stap `matches` van `import:old-site` koppelt een wedstrijd uit het bestand eerst aan een opgeslagen rij van de oude fansite op seizoen, competitie, club, thuis of uit, en dezelfde datum (#1631).
  Alleen wat zo niet te koppelen is, valt terug op de ronde.
  Een gekoppelde rij houdt haar `id`, en dus haar verslag, opstelling, doelpunten, kaarten en wissels; de import schrijft er de nieuwe ronde in, en de datum als die verandert.
  - **Niet dubbel:** een rij hoort bij één wedstrijd uit het bestand.
    Past een rij op meer dan één wedstrijd (een herspeelde wedstrijd op één dag, tegen dezelfde club), of zijn er in het bestand twee, dan vallen die terug op de ronde.
  - **Rondes die wisselen:** de rondes zijn uniek per seizoen en competitie.
    De stap haalt eerst de ronde weg bij elke rij die van ronde verandert (`Verplaatst <id>`), en schrijft daarna de nieuwe.
    De stap is niet één transactie: stopt een run daartussen, dan koppelt de volgende dezelfde rijen op hun datum.
  - **Een ronde die vastzit:** houdt een rij van een andere bron, of van de redactie, de ronde die een wedstrijd nodig heeft, dan blijft de wedstrijd waar hij is en staat er een regel `error:` in het logboek.
  - **Het logboek:** een regel met hoeveel wedstrijden op datum zijn gekoppeld, hoeveel via de lijst en hoeveel op de ronde, en hoeveel rondes zijn veranderd; en een regel voor elke datum die verandert.
- **Besluit:** een datum die in het bestand verandert, staat in een kleine lijst in de importer (`old-site-date-corrections.ts`): seizoen, competitie, club, thuis of uit, de oude en de nieuwe datum en de bron.
  De stap koppelt de opgeslagen rij op de oude datum, en schrijft de nieuwe.
  De lijst begint met RBC Roosendaal thuis in 1992/93, van 28 maart 1992 naar 28 maart 1993 (Nederlandse Wikipedia).
  Vindt een regel in een seizoen met opgeslagen wedstrijden geen rij, dan staat daar een regel `error:` in het logboek.
  De datum in het bestand is ook hersteld, zodat een nieuwe database goed begint.
  Een regel kan weg als de run op productie hem heeft gemaakt.
- **Besluit:** het adres met de oude datum krijgt geen doorverwijzing: `/wedstrijden/1992-93/1992-03-28-rbc-roosendaal` geeft de gewone pagina "niet gevonden".
- **Waarom:** de ronde is afgeleid van de datum, dus een datum die verandert verschuift tientallen rondes, en de sleutel op de ronde zette verslagen bij de verkeerde wedstrijd.
  De ronde is een eigenschap van de wedstrijd, niet haar identiteit.
  Een lijst is zichtbaar, controleerbaar en na de run op productie weg te halen.
  De oude datum was fout, een doorverwijzing is code in de site voor één adres, en de pagina bestaat nog maar kort.
- **Alternatieven:** de sleutel op de ronde houden en een verschoven wedstrijd met SQL herstellen (bij elke nieuwe kopie van de gegevens opnieuw); de ronde in het bestand bewaren (het bestand kent de ronde niet); terugvallen op de oude ronde binnen dezelfde club en kant (te losjes: er zijn twee thuiswedstrijden tegen een club in een seizoen); een doorverwijzing van oud naar nieuw adres.
- **Later:** de lijst heeft sinds 24 november 2026 een tweede regel: Heracles Almelo thuis in 2006/07, van 27 januari 2007 naar 26 januari 2007 (Nederlandse Wikipedia, #1637); het bestand `matches-0607.json` heeft de nieuwe datum.
- **Later:** zie _De importer past een datum in dezelfde ronde aan, houdt één speler per persoon en laat gekoppelde doelpunten staan_ (24 november 2026): ook bij een wedstrijd met een bewaarde uitslag volgt de datum het bestand, binnen dezelfde ronde en daarbuiten.
- **Later:** de lijst heeft sinds 2 december 2026 zeven regels voor bekerwedstrijden erbij; zie _De zeven datums van de bekerwedstrijden die van Wikipedia verschillen, staan in dezelfde lijst_ (#1866).
- **Later:** zie _De export past de lijst met verbeterde datums toe_ (29 december 2026): een regel van de lijst kan niet meer weg na de run op productie.
  De rest blijft gelden.
