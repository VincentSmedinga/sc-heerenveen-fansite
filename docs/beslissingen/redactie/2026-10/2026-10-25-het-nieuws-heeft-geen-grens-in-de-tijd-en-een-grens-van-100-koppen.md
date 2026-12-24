# Het nieuws heeft geen grens in de tijd, en een grens van 100 koppen

- **Datum:** 25 oktober 2026
- **Besluit:** het nieuws op de homepage heeft geen grens in de tijd meer (de twee weken van _De homepage toont het nieuws van twee weken_ vervallen), met een grens van 100 koppen.
  Het aantal in het adres is een geheel getal vanaf 5, in stappen van 5, en nooit meer dan 100; een ander getal, of een getal dat twee keer in het adres staat, geeft de eerste vijf.
  Bij 100 koppen verdwijnt de knop ook; ouder nieuws is voor het archief (#26).
- **Waarom:** met vijf koppen eerst is de lengte van de pagina geen reden meer voor een tijdgrens.
  De grens van 100 houdt een adres met een groot getal niet tot een zware vraag aan de database; het archief (#26) is voor ouder nieuws.
- **Hoe:** de server bewaart de lijst per getal vijf minuten, en omdat een getal dat niet klopt de lijst van vijf deelt, zijn er hoogstens twintig lijsten (5 tot en met 100).
  Een bezoeker kan het geheugen van de server dus niet vullen met adressen van zichzelf.
  Een bericht van een ander jaar toont het jaar bij de datum ("30 dec 2025 11:00"), want zonder grens in de tijd is "30 dec" niet meer duidelijk.
- **Alternatieven:** de twee weken houden als grens van de knop; geen grens, ook niet van aantal (een pagina die onbeperkt kan groeien).
- **Later:** het aantal in het adres is een geheel getal vanaf 10, in stappen van 5; een ander getal geeft de eerste tien, en er zijn hoogstens negentien lijsten (10 tot en met 100).
  Zie _De nieuwskaart begint met tien koppen_.
- **Later:** zie _Het nieuwsarchief staat op `/nieuws`, met 50 koppen per pagina en een filter per bron_; het archief is er, en de grens van 100 koppen op de homepage blijft.
- **Later:** de grens van 100 koppen en de getallen in het adres vervallen met de knop; zie _De homepage heeft geen knop "Laad 5 meer" meer, maar de link "Alle koppen"_.
  Het nieuws heeft nog steeds geen grens in de tijd.
