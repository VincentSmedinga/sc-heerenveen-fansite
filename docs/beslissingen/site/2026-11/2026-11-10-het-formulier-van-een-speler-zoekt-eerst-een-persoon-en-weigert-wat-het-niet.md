# Het formulier van een speler zoekt eerst een persoon, en weigert wat het niet veilig kan

- **Datum:** 10 november 2026
- **Besluit:** `/beheer/spelers/nieuw` heeft een zoekformulier met methode GET, en wat het vindt staat als `Select` "Persoon" in het formulier van de speler, met "Een nieuwe persoon" als laatste keuze (#1020).
  - **Verplicht is alleen de achternaam** van een nieuwe persoon.
    Voornaam, tussenvoegsel, Wikipedia-pagina, rugnummer en positie mogen leeg blijven.
  - **De Wikipedia-pagina** is de titel van het artikel, zoals de redactie hem invult.
    De site vraagt Wikipedia niets, en een adres in plaats van een titel wordt geweigerd.
  - **Aanpassen:** een andere naam geldt ook voor de persoon, in elk seizoen.
    **Later:** sinds 12 november 2026 geeft het formulier van een persoon zijn nieuwe naam ook aan zijn speler in elk seizoen; zie _Het formulier van een persoon geeft een nieuwe naam aan elk seizoen_.
    Een pagina geeft een persoon zonder titel zijn titel, en een speler zonder persoon de persoon van die titel.
    Een pagina van een andere persoon, en een andere pagina voor een persoon die er al een heeft, weigert het formulier.
    **Later:** sinds 10 november 2026 heeft de weigering van een pagina van een andere persoon een link naar het samenvoegen; zie _De redactie voegt twee personen samen in het beheer_.
    Een speler zonder persoon en zonder pagina krijgt bij het aanpassen geen persoon.
  - **Uit de selectie halen** zet `in_squad` uit en laat de rij staan, na een bevestiging in een uitklapblok.
    Een speler met een doelpunt, een optreden in een verslag of cijfers in de tabel kan niet weg: de pagina toont dan geen knop, en zegt waarom.
  - **De lijst** van een seizoen is een `DataTable` met tekst waarvan elke kolom behalve de naam kan inklappen.
    Een cel zegt daarom in woorden wat ze bevat, zoals "Rugnummer 7" en "Positie onbekend".
  - **Het logboek** krijgt `player.add`, `player.edit` met wat er veranderde, of `player.remove`; een opslag die niets verandert, schrijft niets.
- **Waarom:** een zoeklijst als gewone `Select` werkt zonder JavaScript en met elk hulpmiddel, en het designsysteem heeft geen zoekveld met suggesties.
  De seizoenen tot 2006 hebben geen rugnummers en vaak geen posities, dus die velden kunnen niet verplicht zijn.
  Twee personen samenvoegen raakt doelpunten in elk seizoen en heeft een eigen issue (#1027).
  **Later:** sinds 10 november 2026 voegt de redactie twee personen samen in het beheer (#977); zie _De redactie voegt twee personen samen in het beheer_.
  Een speler met doelpunten hoort bij het seizoen: zijn vertrek uit de selectie leest de import.
- **Gevolg:** wat de import doet met een speler die de redactie toevoegde of aanpaste, regelt #1022; tot dan kan een run een aangepast veld van een speler uit Wikipedia overschrijven.
  De link vanuit een doelpunt en vanuit de werklijst naar dit formulier komt met #1021.
- **Later:** die link is er: zie _De weg naar een nieuwe speler begint bij de plek waar hij ontbreekt_ (9 november 2026) en _De link naar een nieuwe speler opent een nieuw tabblad_ (10 november 2026).
- **Alternatieven:** een `datalist` bij een tekstveld (schermlezers lezen de suggesties niet overal voor).
  Elke persoon in één lijst (duizenden keuzes).
  Bij het aanpassen een speler naar de persoon van een andere pagina verplaatsen (een stille samenvoeging).
  Elke speler zonder persoon bij het aanpassen een persoon geven (dezelfde oude speler zou in elk seizoen een eigen persoon krijgen).
- **Later:** sinds 23 december 2026 kan de redactie een speler die uit de selectie is terugzetten, en staat wie niet heeft meegedaan voor bezoekers niet bij dat seizoen; zie _Een speler die niet heeft meegedaan, staat voor bezoekers niet bij dat seizoen_ (#2412).
- **Later:** zie _De naam van een speler hoort bij de persoon, de tekst op een regel is de naam van de bron_ in `hosting-en-data/` (26 november 2026): een andere naam gaat alleen naar de persoon, en een speler zonder persoon die een andere naam krijgt, krijgt een persoon.
  Het formulier weigert bij het aanpassen geen naam meer.
- **Later:** zie _Uit de selectie halen staat in een kaart naast het formulier van een speler_ (23 december 2026): de knop staat open in de kaart "Selectie", zonder uitklapblok.
- **Later:** sinds 23 december 2026 is het rugnummer in de kolom een kaal getal, en staat er alleen onder de naam "nr." voor; zie _De lijsten van Wedstrijden en Spelers houden de volle breedte, met hun links in kaarten_.
