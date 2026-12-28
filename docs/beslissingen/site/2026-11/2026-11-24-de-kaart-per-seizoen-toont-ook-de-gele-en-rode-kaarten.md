# De kaart Per seizoen toont ook de gele en rode kaarten

- **Datum:** 24 november 2026
- **Besluit:** de kaart Per seizoen op de pagina van een speler krijgt geel en rood (#1624).
  Een veldspeler heeft G, B, D, A, Y en R, en een doelman G, N, T, Y en R, in die volgorde: de kaarten staan achteraan.
  - **Op een telefoon** staan Y en R achter de knop "Toon meer" (`DataTable.More`), want zes kolommen zijn daar te breed.
    Een veldspeler ziet dan G, B, D en A, en een doelman G, N, T en Y; de knop voegt de kaarten toe, Y en R bij de veldspeler en R bij de doelman.
    Waar de ruimte is, staan alle kolommen er altijd, en zonder JavaScript ook.
  - **Wat de kolommen tellen** is wat de tabellen van de spelers elders tellen: Y telt gele en geel-rode kaarten, R telt rode en geel-rode kaarten, dus een geel-rode kaart telt als een gele en een rode.
  - **Een seizoen zonder gegevens over kaarten** (de cijfers komen van Wikipedia, of er zijn geen opstellingen) toont een streepje en nooit een nul.
    Een kolom zonder één cijfer in welk seizoen dan ook valt weg, zoals al het geval was.
  - **De rij Totaal** telt de kaarten van de seizoenen met een cijfer op, en de zin onder de tabel zegt dat het totaal alleen die seizoenen telt.
- **Waarom:** kaarten horen bij het beeld van een speler, en een verdediger heeft ze vaker dan een doelpunt.
  De knop is wat het design system al biedt voor een tabel die op een telefoon te breed wordt, zonder zijwaarts scrollen.
- **Alternatieven:** de basis op een telefoon weglaten (de kaarten zijn dan altijd zichtbaar, maar de opstellingen verdwijnen achter een knop); de tabel zijwaarts laten scrollen (nieuw in het design system en lastig met een schermlezer); rood en geel-rood als aparte kolommen (nog breder, en geen andere tabel scheidt ze); de rij Totaal zonder kaarten (het totaal is dan niet af).
- **Later:** dit vult _De tabel Per seizoen heeft kolommen naar de linie van de speler_ aan: zes kolommen per linie in plaats van vier.
- **Later:** zie _Per seizoen toont de minuten van een speler, als elke wedstrijd een opstelling heeft_ (26 november 2026): met de minuten zijn het zeven kolommen voor een veldspeler en zes voor een doelman.
- **Later:** sinds 30 november 2026 staat bij een veldspeler ook B achter "Toon meer", zodat die dan G, de minuten, D en A ziet, en staan de kolommen op elke breedte even ruim uit elkaar (#1782); zie _Tussen twee cijferkolommen staat op elke breedte 16 pixels_ in `designsysteem/`.
- **Later:** sinds 1 december 2026 gaan op een smalle kaart ook de minuten achter "Toon meer", en bij een doelman daarna de gele kaarten (#1851); zie _Per seizoen laat op een smalle kaart de minuten en de gele kaarten achter "Toon meer"_.
- **Later:** zie _Twee keer geel in een wedstrijd telt als 1 gele en 1 rode kaart_ (26 december 2026, #2638): geel en daarna geel-rood in een wedstrijd telt als 1 gele en 1 rode kaart, niet als 2 gele.
- **Later:** zie _Een cijfertabel met hoogstens vier cijferkolommen zet niets achter "Toon meer"_ (28 december 2026): bij hoogstens vier cijferkolommen staan de kaarten ook op een telefoon meteen in de tabel.
