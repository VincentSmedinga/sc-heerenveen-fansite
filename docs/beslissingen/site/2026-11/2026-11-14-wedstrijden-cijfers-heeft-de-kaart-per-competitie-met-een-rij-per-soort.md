# Wedstrijden · Cijfers heeft de kaart Per competitie, met een rij per soort competitie

- **Datum:** 14 november 2026
- **Besluit:** op `/wedstrijden/cijfers/alle` staat in de groep Seizoenen, na Seizoen voor seizoen, de kaart Per competitie, op het zachte vlak.
  De tabel heeft een rij per soort competitie waarvan we een gespeelde wedstrijd hebben, in de volgorde Eredivisie, Eerste divisie, KNVB Beker, Europa en Johan Cruijff Schaal, met de kolommen Competitie, G, W, G, V en D, dezelfde als bij Seizoen voor seizoen en met een legenda eronder.
  - **De soorten** zijn die van het filter Competitie in Zoeken in wedstrijden (`competitionGroups`), zodat elke competitie van de database in precies één rij valt.
    Europa telt elke Europese beker en de play-offs erom, en een regel onder de tabel zegt dat.
  - **De kaart volgt de keuze van competitie niet**: ze telt altijd alle soorten (`competitionTalliesOf`), en zegt dat niet apart.
    Een beslissing door strafschoppen telt als winst of verlies, zoals overal (`resultOf`).
  - **Elke rij is een link** naar Zoeken in wedstrijden met die competitie gekozen (`?competitie=<waarde>`), zodat #1225 de getallen kan koppelen aan de lijst erachter.
  - **Het ontwerp** toont twee kolommen, "W" en "W–G–V"; de kaart heeft de kolommen van Seizoen voor seizoen, zodat de kaarten op de pagina overeenkomen.
- **Waarom:** supporters willen weten hoe we het deden in de beker en in Europa, en 107 Europese wedstrijden zitten nu in geen enkel getal.
- **Alternatieven:** een rij per afzonderlijke Europese beker; één kolom W–G–V; de kaart wel laten volgen op de keuze van competitie.
- **Later:** de volgorde van de rijen is sinds #1282 Eredivisie, Eerste divisie, Play-offs, KNVB Beker, Europa en Johan Cruijff Schaal, en Europa telt de play-offs niet meer, dus de regel onder de tabel hoort nu bij de rij Play-offs; zie _De play-offs voor Europees voetbal zijn een keuze van een eigen, tussen Eredivisie en Beker_.
- **Later:** de kaart heeft sinds #1354 geen regel Europa meer, maar een regel voor elke Europese beker; zie _De kaart Per competitie toont elke Europese competitie op een eigen regel_.
- **Later:** sinds 30 november 2026 is die regel een voetnoot bij de rij Play-offs (#1766); zie _Uitleg bij een rij is een voetnoot met een sterretje_ in `designsysteem/`.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1817): de kaart staat nu op Beker en Europa, op het witte vlak.
- **Later:** sinds 1 december 2026 zegt de kaart wel dat ze alles telt, met de regel "Alle wedstrijden sinds 1990/91" (#1819); zie _Een kaart die alles telt naast kaarten die minder tellen, zegt dat_ in `redactie/`.
- **Later:** zie _Per competitie staat op Historie en volgt de schakelaar_ (4 december 2026, #1938): de kaart staat nu op Historie en volgt daar wel de keuze van competitie, en de regel onder de tabel zegt wat ze telt.
