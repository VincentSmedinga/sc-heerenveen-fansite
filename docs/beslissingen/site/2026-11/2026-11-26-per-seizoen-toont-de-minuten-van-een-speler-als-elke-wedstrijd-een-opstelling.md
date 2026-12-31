# Per seizoen toont de minuten van een speler, als elke wedstrijd een opstelling heeft

- **Datum:** 26 november 2026
- **Besluit:** de kaart "Per seizoen" heeft een kolom met de minuten (`tableColumns.minutes`), na de basis bij een veldspeler en na gespeeld bij een doelman (#1674).
  - **Welk seizoen:** een seizoen toont de minuten alleen als elke gespeelde wedstrijd een verslag heeft met onze elf basisspelers.
    Het verslag mag af zijn (`klaar`) of niet (`bezig`).
    Anders staat er een streepje, en onder de tabel: "Minuten tellen alleen in een seizoen met een opstelling bij elke wedstrijd."
  - **Berekening:** `minutesPlayed`, dezelfde functie als op Spelers › Cijfers, over elk verslag met hem.
  - **Verschil:** Spelers › Cijfers, en de andere kolommen van de kaart, tellen alleen de verslagen die af zijn.
    De minuten kunnen daardoor over meer wedstrijden gaan dan "gespeeld" in dezelfde rij.
    In een verslag dat niet af is, kan een wissel ontbreken, en dan wijkt het aantal minuten iets af.
    Liet de import een rode kaart zonder minuut weg, dan telt de speler de hele wedstrijd.
  - **De regels onder de tabel** zeggen waar de minuten vandaan komen bij een seizoen met minuten waarvan niet elk verslag af is.
    Dat is "(36 van 42, de minuten uit alle 42)" achter de opstellingen, "Cijfers van Wikipedia, de minuten uit onze opstellingen" of "Alleen de doelpunten en de minuten".
    Zonder doelpunt van de speler is het "Alleen de minuten".
    Met één competitie gekozen valt "de minuten uit alle 42" weg, want dan tellen alleen de minuten van die competitie.
    Bij alleen de Eredivisie is het "Per competitie alleen de doelpunten en de minuten".
    Heeft zo'n seizoen een streepje, dan staat er "Een streepje: dat cijfer hebben we niet van dat seizoen."
  - **Eredivisie:** met alleen de Eredivisie tellen de minuten van die wedstrijden, en moet nog steeds elke wedstrijd van het seizoen een opstelling hebben.
  - **Totaal:** de rij telt de seizoenen met minuten op, en toont een streepje als geen seizoen ze heeft.
    De kolom blijft dan staan, naast de andere cijfers.
  - **Op een telefoon** staan de minuten meteen in de tabel, en de kaarten blijven achter "Toon meer".
    Daarvoor staan de kolommen dichter op elkaar (zie _Een tabel met "Toon meer" heeft op een smal scherm minder ruimte tussen de kolommen_ in `designsysteem/`).
- **Waarom:** de minuten komen uit de verslagen, en een seizoen met ontbrekende opstellingen geeft een te laag getal dat op weinig speeltijd lijkt.
  Met alleen de verslagen die af zijn, had in de kopie van acceptatie van 25 november 2026 alleen 2026/27 minuten.
  In 1998/99 tot en met 2002/03 en 2005/06 heeft daar elke wedstrijd een opstelling, maar zijn enkele verslagen niet af.
- **Alternatieven:** alleen de verslagen die af zijn (bijna overal een streepje); altijd het getal tonen met "uit N van M wedstrijden"; de kolom alleen tonen als elk seizoen van de speler compleet is; geen kolom.
- **Later:** sinds 30 november 2026 staan de kolommen niet meer dichter op elkaar, en staat basis achter "Toon meer" (#1782); zie _Tussen twee cijferkolommen staat op elke breedte 16 pixels_ in `designsysteem/`.
- **Later:** sinds 1 december 2026 staan de minuten op een smalle kaart achter "Toon meer", want met het seizoen heel past de tabel anders niet op 320 pixels (#1851); zie _Per seizoen laat op een smalle kaart de minuten en de gele kaarten achter "Toon meer"_.
- **Later:** zie _De minuten staan direct na gespeeld in elke tabel met cijfers van spelers_ (21 december 2026): bij een veldspeler staan de minuten niet meer na de basis maar direct na gespeeld.
- **Later:** zie _De cijfers van spelers tellen elk verslag met onze elf basisspelers_ (25 december 2026): voor de cijfers van onze spelers telt elk verslag met onze elf basisspelers, ook als het niet af is.
- **Later:** zie _Een cijfertabel met hoogstens vier cijferkolommen zet niets achter "Toon meer"_ (28 december 2026): bij hoogstens vier cijferkolommen staan ze op een telefoon allemaal in de tabel, ook de kaarten.
- **Later:** zie _De minuut van een rode kaart en van een wissel mag onbekend zijn_ (30 december 2026): een wedstrijd waarvan we de minuten van de speler niet kennen, telt niet mee in de som, en de kaart zegt dat erbij.
