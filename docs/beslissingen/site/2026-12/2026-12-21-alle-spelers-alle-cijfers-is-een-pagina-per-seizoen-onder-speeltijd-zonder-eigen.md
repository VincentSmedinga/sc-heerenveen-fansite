# Alle spelers, alle cijfers is een pagina per seizoen onder Speeltijd, zonder eigen item in de balk

- **Datum:** 21 december 2026
- **Besluit:** `/spelers/speeltijd/alle-spelers` voor het lopende seizoen en `/spelers/speeltijd/<seizoen>/alle-spelers` voor een ander seizoen tonen één tabel met alle spelers van het seizoen en hun vijftien cijfers (#2309).
  - **Een kind van Speeltijd:** de pagina heeft geen item in de balk van Spelers, en Speeltijd blijft het huidige onderdeel.
    Boven de kop staat de koppeling "Speeltijd <seizoen>", met de gekozen competitie.
  - **Geen "Alle seizoenen":** de verslagen van een seizoen zijn er of niet, dus de keuze van het seizoen heeft die optie niet.
    De route `alle-spelers/kies` stuurt een gekozen seizoen naar het adres van dat seizoen met de keuze van de competitie, en een waarde die geen seizoen is naar het lopende.
  - **De vaste route gaat voor:** `alle-spelers` is geen seizoen, dus `/spelers/speeltijd/alle-spelers` wordt nooit als `[seizoen]` gelezen, en `/spelers/speeltijd/alle` blijft de pagina "niet gevonden".
  - **Dezelfde meldingen als Speeltijd:** een seizoen zonder verslagen en een seizoen zonder gespeelde wedstrijd tonen de zin van Speeltijd met de wegen verder, en een seizoen dat we niet kennen en een `?competitie=` die onbekend is of dubbel voorkomt, geven "niet gevonden".
  - **De cijfers:** ze komen uit `seasonFigureTable` (#2308), zonder een tweede berekening.
    Een kolom die ontbreekt, staat er met streepjes en een zin onder de tabel; de zinnen staan in de alinea onder de tabel en niet in de legenda, want de tabel laat de legenda van de gekozen groep zonder zinnen zien.
  - **Bezoekcijfers:** `/spelers/speeltijd/2025-26/alle-spelers` telt als een bezoek aan `/spelers/speeltijd/alle-spelers`, zoals de seizoenspagina's van de andere onderdelen.
  - **Sorteren:** de tabel begint op minuten (zie _`?sorteer=<kolom>` mag in het adres als ingang vanaf een link_ in `designsysteem/`).
- **Waarom:** de kaarten van Speeltijd horen bij één tabel met alle cijfers, en de pagina voor alle seizoenen heeft de cijfers uit de verslagen niet.
- **Alternatieven:** de tabel op Speeltijd laten groeien (de pagina is al lang genoeg); een eigen item in de balk (de balk heeft al vijf); een pagina voor alle seizoenen (de verslagen dekken niet elk seizoen).
- **Later:** zie _De tabellen van een selectie hebben geen rijen met alleen nullen: wie niet speelde, staat eronder_ (25 december 2026): onder de kop staat geen aantal spelers meer, en de tabel heeft alleen wie speelde.
- **Later:** zie _Een link naar een kaart komt op die kaart uit en zegt wat je daar vindt_ (25 december 2026, #2588): de link terug volgt de sortering en komt uit op de kaart die erbij hoort, op Speeltijd of Doelpunten.
- **Later:** zie _Alle spelers, alle cijfers toont zonder opstellingen alleen doelpunten en kaarten_ (29 december 2026, #2824): zonder enkele opstelling heeft de pagina een kleine tabel met alleen doelpunten en kaarten.
