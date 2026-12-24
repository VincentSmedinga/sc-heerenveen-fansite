# Een wedstrijd die nog wordt gespeeld heeft een pagina met "Live" en een knop voor het einde

- **Datum:** 8 november 2026
- **Besluit:** de redactie kan een verslag invullen en publiceren terwijl de wedstrijd wordt gespeeld, en de pagina zegt dan "Live" (#906).
  De basis staat in _Een wedstrijd die nog wordt gespeeld blijft "gepland", met een verslag dat `bezig` is_ in `hosting-en-data/`.
  - **De pagina:** vanaf de aftrap (zonder bekende aftrap: op de dag) zegt de kop van de pagina "Live" in de pil, in woorden en niet alleen in kleur, en de stand is het aantal doelpunten per kant uit het verslag; een schermlezer hoort "Tussenstand: 2 tegen 1".
    Voor de aftrap staan de aftrap en de opstelling er, met streepjes in plaats van een stand en "Nog niet begonnen" in de pil, zonder "Live".
    De melding "We vullen dit verslag nog in" blijft staan.
    `MatchHeader` heeft daarvoor `phase` (`live` of `upcoming`), en `MatchPageData` ook.
  - **Zoekmachines en delen:** de pagina heeft `noindex`, staat niet in de sitemap, en de titel ("sc Heerenveen – N.E.C., 31 oktober 2026") en de beschrijving noemen geen stand.
  - **Links:** een wedstrijd die live is, linkt in Wedstrijden naar zijn pagina met de tekst "Live" in plaats van "Het verslag" (`Match` met `live`).
    Een wedstrijd met een verslag voor de aftrap linkt met "Het verslag".
    Een geplande wedstrijd zonder verslag houdt geen link.
    De regel meldt bij een live wedstrijd niet dat de gegevens nog niet beschikbaar zijn.
  - **Het beheer:** het scherm van het verslag staat open voor een wedstrijd die `scheduled` is vanaf zijn dag, de lijst Verslag toont "Live" erbij, en het formulier van de wedstrijd laat een wedstrijd met een verslag `scheduled` blijven (voorheen "blijft gespeeld").
  - **De knop "Wedstrijd afgelopen"** staat in de zijbalk van het scherm van het verslag en gaat naar een eigen scherm, `/beheer/wedstrijden/<nummer>/verslag/afgelopen`, met twee velden (de stand uit de doelpunten van het bewaarde verslag, te wijzigen) en een knop.
    Dat is de bevestiging: het werkt zonder JavaScript, en de redactie ziet de stand voordat de wedstrijd zijn uitslag krijgt.
    Een stand die geen heel getal van 0 tot 99 is, komt terug met een fout bij het veld en in een lijst die het focus krijgt.
    Verlenging en strafschoppen vult de redactie daarna in met het formulier van de wedstrijd.
  - **De import van Wikipedia:** zet de import de wedstrijd op `played` voordat de knop is gebruikt, dan stopt "Live" ook, en een verschil met de doelpunten volgt de bestaande afhandeling (`edited-matches.ts`); gebruikt de redactie de knop eerst, dan is de uitslag een invoer van de redactie die de import als zodanig beoordeelt.
    Tests in `import-edited-matches.test.ts` dekken beide volgorden.
- **Waarom:** bezoekers willen de opstelling en de doelpunten zien zodra ze er zijn, en een wedstrijd die nog bezig is mag niets veranderen aan de lijsten en cijfers van de site.
  De knop maakt het einde een bewuste stap, waarna de wedstrijd zijn uitslag heeft zonder te wachten op Wikipedia.
- **Nadeel:** een pagina wordt tot vijf minuten bewaard (de verslagen van het lopende seizoen), dus een doelpunt staat niet meteen op de pagina.
  Het verversen is werk van #908.
- **Alternatieven:** een bevestiging als dialoog met JavaScript (werkt niet zonder, en de focus is moeilijker goed te krijgen); de knop meteen laten schrijven zonder bevestiging (een verkeerde stand komt dan op de site); de stand in de titel en de beschrijving (die veranderen na elk doelpunt).
- **Later:** zie _De regel met de clubs is de link naar de pagina van de wedstrijd_ (16 november 2026): de link is de regel met de twee clubs en de uitslag, niet meer een aparte regel met "Het verslag", "Voorbeschouwing" of "Live".
