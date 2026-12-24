# De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum

- **Datum:** 31 oktober 2026
- **Besluit:** het hoofdmenu heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum (extern).
  Dit is optie 4 van het ontwerp van #431.
  - **Nieuws** is `/`, en blijft de homepage.
    Onder het menu staat een balk met de subpagina's Podcasts, Archief en Zoeken, in die volgorde.
  - **Podcasts** staat op `/nieuws/podcasts` en het archief op `/nieuws` (#26).
    `/podcasts` vervalt zonder omleiding: productie en lancering (#33, #34) staan nog open, dus er zijn geen openbare links.
  - **Zoeken** staat op `/nieuws/zoeken`, zonder omleiding, om dezelfde reden als bij Podcasts: productie is niet live en er zijn geen openbare links.
    `/zoeken` vervalt.
    De link in de footer blijft en wijst naar het nieuwe adres.
    Zoekt het later ook in spelers en tegenstanders, dan kan het uit Nieuws terug.
  - **Wedstrijden** blijft één pagina met Programma, Uitslagen, Stand en de hoofdtrainers.
    De Beker (#404) hoort erbij.
    Komen er subpagina's, dan krijgt de pagina een balk.
  - **Statistieken** staat op `/statistieken`, met een eigen seizoenskiezer zoals Wedstrijden.
    Later komen Spelers, Tegenstanders en Seizoenen als subpagina's in een balk.
  - **De scheiding:** Wedstrijden is wat je opzoekt: een lijst van wedstrijden, de stand zoals hij is en de hoofdtrainers.
    Statistieken is wat uit veel wedstrijden volgt: een telling, een gemiddelde, een rangorde of een verloop.
  - **De negen kaarten met cijfers** verhuizen van `/wedstrijden` naar `/statistieken`: Onze plek in de competitie, Verloop van het seizoen, Reeksen, Thuis en uit, Doelpuntenmakers, De nul gehouden, Doelpunten per kwartier, Hoe de wedstrijden verlopen en Uitersten.
    De Stand blijft op Wedstrijden, met een link naar de kaarten waar hij bij hoort.
    Ze staan op Statistieken in twee gelijke kolommen, vanaf het breekpunt voor twee kolommen.
  - **De ankers** van die negen kaarten breken, zonder omleiding: een server kan een anker niet omleiden, en er zijn geen openbare links.
  - **De afbeelding van een korte vorm**, zoals de top 5 van Doelpuntenmakers, mag worden gedeeld, met "top 5" in de kop.
  - **De kaart Stand op de homepage** krijgt geen regel met de topscorer: de projecteigenaar wil dat niet.
- **Waarom:** de balk met Podcasts staat op `/` op het eerste scherm, dus Podcasts blijft één tik van de homepage.
  Het menu blijft kort en past op 390 pixels.
  Zonder de negen kaarten is Wedstrijden een korte pagina.
  Optie 4 is optie 1 in stappen, dus wat we nu bouwen gaat niet verloren als Wedstrijden groeit.
  Het zoeken doorzoekt koppen, afleveringen van podcasts en artikelen van de redactie, dus het is een zoekopdracht in het nieuws.
  In de balk van Nieuws is het makkelijker te vinden dan in de footer.
- **Nadeel:** we geven op dat alle onderdelen hetzelfde patroon hebben: Wedstrijden krijgt nog geen korte kaarten en balk.
  Podcasts is vanaf Wedstrijden en Statistieken twee tikken.
  De ankers van negen kaarten breken.
  Met Statistieken is het menu 345 pixels breed, en op een telefoon van 375 pixels valt Forum naar een tweede rij.
- **Gevolg:** de bouw volgt in #482 (Podcasts verhuist en Nieuws krijgt een balk) en #483 (de pagina Statistieken).
  De top 5, Spelers, Tegenstanders en Seizoenen, de wedstrijdpagina en een balk voor Wedstrijden volgen als eigen issues.
- **Alternatieven:** de drie andere opties van het ontwerp.
  - Optie 1: elk onderdeel een hoofdpagina met korte kaarten en een balk.
    Dat is nu te veel werk: negen nieuwe adressen en korte vormen voor een pagina met drie kaarten.
  - Optie 2: Podcasts en Statistieken als eigen onderdelen in een menu van vijf, zonder balk.
    Dat schaalt niet: bij acht onderdelen staan Wedstrijden en Statistieken op een telefoon achter "Meer".
  - Optie 3: elk onderdeel een hub met "Alle …"-knoppen, zonder balk.
    Een stap naar een zusterpagina kost dan twee tikken, en Podcasts staat laag op de homepage.
  - De Stand naar Statistieken: er is geen goede reden voor, want de stand hoort bij de lijsten.
  - `/podcasts` houden en `/nieuws/podcasts` met een omleiding laten verwijzen: zonder openbare links is een omleiding niet nodig.
  - Het zoeken in de footer laten op `/zoeken`: het is daar moeilijk te vinden, en het adres past niet bij de andere pagina's van Nieuws.
- **Later:** de balk van Nieuws heeft op verzoek van de projecteigenaar (31 oktober 2026) de volgorde Archief, Podcasts en Zoeken, en niet Podcasts, Archief en Zoeken.
- **Later:** de top 5 en Spelers staan sinds 31 oktober 2026 op `/statistieken` en `/statistieken/spelers`; zie _Statistieken toont de top 5 van de doelpuntenmakers, en de volledige lijst staat op Spelers_.
- **Later:** zie _Tegenstanders is een lijst van alle clubs en een pagina per club, onder Statistieken_ (31 oktober 2026): Tegenstanders is er, naast Spelers, in de balk van Statistieken.
- **Later:** zie _De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage_ (1 november 2026): `/` is niet meer Nieuws en heeft geen balk, Nieuws is `/nieuws` en is het archief (dat item vervalt), en de balk van Nieuws heeft Podcasts en Zoeken.
  De rest van dit besluit blijft gelden.
- **Later:** zie _De kaart met de uitslagen staat op Wedstrijden en telt dezelfde wedstrijden als Uitslagen_ (2 november 2026): `/wedstrijden` houdt toch een kaart met cijfers, "Hoe vaak welke uitslag", onder de stand en boven de hoofdtrainer in de zijbalk.
- **Later:** zie _Het hoofdmenu heeft vier onderdelen: Nieuws, Wedstrijden, Spelers en Forum_ (6 november 2026): Statistieken is geen onderdeel meer, en Spelers wordt er een (#769).
  Tot #771 heeft het menu vijf onderdelen: Nieuws, Wedstrijden, Statistieken, Spelers en Forum.
