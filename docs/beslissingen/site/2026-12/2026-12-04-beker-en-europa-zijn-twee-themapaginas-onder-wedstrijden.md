# Beker en Europa zijn twee themapagina's onder Wedstrijden

- **Datum:** 4 december 2026
- **Besluit:** de pagina Beker en Europa wordt twee pagina's: Beker op `/wedstrijden/beker` en Europa op `/wedstrijden/europa`, na Historie in de balk van Wedstrijden (#1938).
  De balk heeft nu negen links: Seizoen, Resultaten, Doelpunten, Rondom, Historie, Beker, Europa, Tegenstanders en Zoeken.
  Beide pagina's tellen alle seizoenen, hebben geen keuze en lezen geen `?competitie=`.
- **Waarom:** het zijn twee onderwerpen, en wie de beker zoekt, hoeft niet langs Europa.
- **Alternatieven:** één pagina houden; de namen KNVB Beker en Europa, wat de balk langer maakt.
- **Keuzes bij het bouwen** (4 december 2026):
  - **De koppen en de titels:** Beker heeft de kop Beker en de titel "KNVB Beker sinds 1990/91", Europa de kop Europa en de titel "Europa sinds 1990/91".
  - **Niets te tonen:** zonder bekerwedstrijd zegt Beker "We hebben nog geen bekerwedstrijden.", en zonder Europese wedstrijd zegt Europa "We hebben nog geen Europese wedstrijden.".
    Een wedstrijd die nog moet komen, telt als wedstrijd: dan staat de kaart er, met het seizoen, en zonder kerngetallen.
  - **De kerngetallen** blijven die van Beker en Europa: twee op Beker (`cupKeyFigures`) en twee op Europa (`europeKeyFigures`).
  - **De namen van de kolommen** voor een schermlezer: "De beker" op Beker, omdat de kaart al "De beker per seizoen" heet en twee gebieden niet dezelfde naam mogen hebben, en "De seizoenen" en "De landen" op Europa.
  - **Europa zonder land:** een Europese wedstrijd die nog moet komen, geeft een seizoen en nog geen land; dan heeft Europa één kolom, zoals Beker en Europa toen.
  - **Tekst op 200%:** de pagina Toegankelijkheid noemt nu Doelpunten, Rondom, Historie en Europa als de themapagina's die dan nog zijwaarts schuiven.
    Gemeten op 360 pixels breed met letters van 32 pixels, op de build met de verzonnen gegevens van de toegankelijkheidscontrole.
    Beker schuift niet, Europa evenveel als Historie: de kaart Europa per seizoen is te breed, zoals op de oude pagina Beker en Europa.
    Doelpunten schuift door de kaart Doelpunten in een wedstrijd (#1823), die na de meting van 1 december 2026 kwam.
- **Later:** zie _De kaarten per seizoen van Beker en Europa heten allebei Per seizoen, en schrijven n.v. en n.s. af_ (4 december 2026, #1944): De beker per seizoen en Europa per seizoen heten nu allebei Per seizoen.
  De brede kolom van Beker heet voor een schermlezer nog "De beker".
- **Later:** zie _Elk seizoen in de beker heeft een eigen pagina onder Beker_ (28 december 2026, #2805): Beker heeft nu een seizoenskiezer en pagina's per seizoen; Beker zelf telt nog alle seizoenen en leest geen `?competitie=`.
- **Later:** zie _Elk Europees seizoen heeft een eigen pagina onder Europa_ (28 december 2026, #2806): ook Europa heeft nu een seizoenskiezer en pagina's per seizoen.
