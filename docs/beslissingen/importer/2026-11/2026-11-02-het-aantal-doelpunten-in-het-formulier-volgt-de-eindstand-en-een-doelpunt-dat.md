# Het aantal doelpunten in het formulier volgt de eindstand, en een doelpunt dat niemand invulde telt niet

- **Datum:** 2 november 2026
- **Besluit:** het formulier van een wedstrijd heeft zoveel doelpunten als de eindstand optelt (#615).
  - Met JavaScript voegt het formulier doelpunten toe of haalt het ze weg, zodra een van de twee scores verandert.
    Het haalt alleen doelpunten weg die niemand invulde, van onderen af, en nooit een doelpunt waarin iets staat.
    Een doelpunt dat met de knop is toegevoegd, blijft staan tot de eindstand verandert.
  - Zonder JavaScript heeft het formulier zoveel doelpunten als de uitslag vraagt als de pagina opent, en na een opslag met fouten.
    De knoppen om een doelpunt toe te voegen of weg te halen vullen niet aan, want dan zou "weghalen" een nieuw doelpunt maken.
  - Een doelpunt waarin niets is ingevuld, telt bij het opslaan niet als doelpunt, dus een uitslag zonder doelpuntenmakers kan opgeslagen worden.
  - De velden van een doelpunt staan in de volgorde van het formulier: de minuut, de blessuretijd, de soort, het team en de speler.
  - Het formulier maakt hoogstens 20 doelpunten, hoe hoog de scores ook zijn.
- **Waarom:** de eindstand zegt hoeveel doelpunten er zijn, dus de redacteur hoeft ze niet te tellen en bij te maken.
  Een uitslag zonder doelpunten mag (zie _Het formulier van een wedstrijd werkt zonder JavaScript, met één veld voor de speler_); lege rijen mogen het opslaan dus niet tegenhouden.
- **Nadeel:** een rij die de redacteur niet wil, haalt hij zelf weg of laat hij leeg; een leeg doelpunt dat hij bedoelde, valt zonder melding weg.
- **Alternatieven:** de rijen pas maken na een rondje naar de server; dat werkt niet met een snelle invoer.
  Lege rijen als fout geven; dan moet de redacteur ze één voor één weghalen.
  Elke wijziging van het formulier de rijen laten volgen; dan haalt het formulier een doelpunt weg dat de redacteur net had toegevoegd.
