# De play-offs voor Europees voetbal zijn een keuze van een eigen, tussen Eredivisie en Beker

- **Datum:** 15 november 2026
- **Besluit:** de vier soorten play-offs voor Europees voetbal (Play-offs UEFA Cup, Champions League, Europa League en Conference League) zijn samen één groep, Play-offs, naast Eredivisie, Beker en Europa (#1282).
  - **De keuze:** in de schakelaar van de pagina's met cijfers en in het filter Competitie van Zoeken in wedstrijden staat ze tussen Eredivisie en Beker: Alles, Eredivisie, Play-offs, Beker, Europa.
    Het adres is `competitie=play-offs`.
    Een adres met `competitie=europa` blijft werken en toont alleen de echte Europese wedstrijden.
  - **Welke wedstrijden:** Europa en de Eredivisie tellen de play-offs niet; Alles telt ze wel.
    `europeanCompetitions` in `packages/db/src/schema.ts` noemt ze niet meer, dus de werklijst van clubs zonder land en de Europese wedstrijden van een speler tellen ze niet mee.
  - **De kaarten:** Per competitie heeft een eigen rij Play-offs met een link naar Zoeken in wedstrijden.
    De kaart "Europa per land" telt de play-offs niet, dus de regel Nederland verdwijnt zolang er geen Europese wedstrijd tegen een Nederlandse club is.
    De link van een regel vindt nog steeds zoveel wedstrijden als het getal in de regel.
  - **Beker en de Johan Cruijff Schaal:** de keuze Beker telt ook de wedstrijd om de Johan Cruijff Schaal, en de woorden bij de kaarten zeggen dan "de KNVB Beker en de Johan Cruijff Schaal" (`competitionWords`).
    Een link van een kaart naar Zoeken in wedstrijden kiest bij Beker allebei de competities, dus het aantal wedstrijden dat de zoekpagina vindt is het getal op de kaart.
    Het filter Competitie van Zoeken in wedstrijden en de kaart Per competitie houden de Johan Cruijff Schaal apart.
    Daardoor heeft de kaart met doelpunten per wedstrijd bij Beker geen kolom in een seizoen met een gespeelde Johan Cruijff Schaal, zoals bij Alles, want de selectietabel heeft er geen cijfers van.
  - **Spelers:** de selectietabel heeft geen cijfers van de play-offs, dus bij de keuze Play-offs is er, net als bij Europa, geen kolom met doelpunten per wedstrijd.
- **Waarom:** het zijn wedstrijden tegen Nederlandse clubs, na het seizoen van de Eredivisie, dus ze horen niet bij Europa.
  Ze tellen ook niet mee in de stand van de Eredivisie en kunnen een verlenging of strafschoppen hebben, dus ze horen niet in de cijfers van de Eredivisie.
  De vier soorten vormen samen één groep, omdat het 26 wedstrijden over twintig jaar zijn en er per toernooi te weinig overblijft om iets te tellen.
  De naam van de competitie bij een wedstrijd blijft zoals hij is, bijvoorbeeld "Play-offs Conference League".
- **Alternatieven:** bij de Eredivisie tellen (dan veranderen records en gemiddelden van de Eredivisie door wedstrijden van een andere soort); bij Europa laten (zoals voor #1282).
- **Later:** zie _De nacompetitie telt bij de Play-offs_ (30 november 2026): de groep heeft ook de nacompetitie van 1993, en de voetnoot noemt een plek in Europa of in de Eredivisie.
- **Later:** vervangt de zinnen over de play-offs bij Europa in _Wedstrijden hebben een eigen zoekpagina, `/wedstrijden/zoeken`_, _De keuze van competitie heeft vier waarden, en Alles telt elke wedstrijd_, _Wedstrijden · Cijfers heeft de kaart Per competitie, met een rij per soort competitie_ en _De kaart "Europa per land" telt de Europese wedstrijden per land van de tegenstander_.
