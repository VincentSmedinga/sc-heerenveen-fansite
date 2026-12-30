# Een import zoekt een wedstrijd eerst op datum en club

- **Datum:** 9 november 2026
- **Besluit:** elke import zoekt een wedstrijd eerst op seizoen, competitie, club en datum, met een dag speling, wat de bron en de ronde ook zijn (`findMatchByDate` in `@fansite/db/match-lookup`, #968).
  De import van Wikipedia (`storeMatches`) en de stap `matches` van `import:old-site` gebruiken haar voordat ze een rij maken.
  - Vindt ze een wedstrijd van een andere bron, dan komt er geen tweede rij.
    De import vult alleen de lege velden (`compareClaim`): de aftrap, de tekst bij de datum, het stadion, de toeschouwers, de scheidsrechter, de opmerking, en de stand na negentig minuten en de strafschoppen.
    De uitslag en de status vult hij niet.
  - Verschilt een veld, dan staat er een regel in het logboek in een vaste vorm: `match difference: <seizoen> <competitie> <ronde> (match <id>) <veld>: <bron> says <waarde>, <andere bron> says <waarde>`.
    #974 maakt van die regel later een wachtende wijziging.
  - Passen twee wedstrijden tegen dezelfde club binnen een dag (een herspeelde wedstrijd), dan kiest de functie er geen, de import meldt het in het logboek, en het blijven twee wedstrijden.
  - De ronde blijft een eigenschap, en de sleutel op seizoen, competitie en ronde blijft staan.
  - Voor 1990/91 tot en met 2006/07 gaat de oude fansite voor.
    Een andere bron (Wikipedia, een kruistabel) vult alleen lege velden, en een verschil wordt een wachtende wijziging voor de redactie (#974).
- **Waarom:** de oude fansite maakt zelf de ronde (`Wedstrijd 3`) en Wikipedia schrijft `Eerste ronde`, dus dezelfde wedstrijd kon twee keer in de database komen.
  De gegevens van de oude fansite zijn van de projecteigenaar, en een tweede bron is een controle, geen vervanging.
- **Alternatieven:** Wikipedia gaat voor (een eigen bron verandert dan door een bewerking elders); wie het eerst schrijft wint, zoals voorheen (een verschil blijft onzichtbaar); de sleutel veranderen in datum en club (een herspeelde wedstrijd past dan niet).
- **Later:** sinds #974 is een verschil in de aftrap, de uitslag of de gegevens geen regel meer maar een wachtende wijziging; zie _Een verschil tussen twee bronnen wacht op de redactie_.
  De regel `match difference` vervalt.
- **Later:** zie _Wikipedia is de waarheid voor wat het heeft, het beheer verbetert, en de oude fansite blijft van ons_ (10 november 2026).
  De volgorde blijft: voor 1990/91 tot en met 2006/07 gaat de oude fansite voor.
  Voor de seizoenen daarna volgt de import Wikipedia, en de redactie verbetert in het beheer wat niet klopt of ontbreekt.
- **Later:** in een seizoen met wedstrijden van de oude fansite maakt de import van Wikipedia geen speler van een doelpuntenmaker; zie _Een doelpuntenmaker met een eigen pagina wordt een speler van het seizoen_ (10 november 2026).
- **Later:** zie _Een wedstrijd waarvan de oude Fansite niets vastlegde, krijgt geen uitslag_ (24 november 2026): een wedstrijd van de oude fansite zonder iets vastgelegd, krijgt de status `result_unknown`, en een andere bron vult hem niet.
- **Later:** zie _Wikipedia vult de uitslag van een wedstrijd zonder uitslag_ (24 november 2026): voor 1990/91 tot en met 2006/07 vult de import van Wikipedia wel de uitslag en de status van zo'n wedstrijd, maar alleen als hij er geen heeft.
- **Later:** zie _De import van de oude fansite koppelt een wedstrijd op datum, en een datum die verandert staat in een lijst_ (24 november 2026): de stap `matches` van `import:old-site` zoekt zijn eigen rijen eerst op datum en club, en gebruikt de ronde alleen als terugval.
- **Later:** zie _De stap `jubileumboek` koppelt in een competitie op club en thuis of uit, niet op de datum_ (3 december 2026).
  Voor 1990/91 en 1991/92 gaat het jubileumboek voor, en de import van Wikipedia en de stappen van het archief laten een wedstrijd van het boek staan.
