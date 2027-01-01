# De knop komt van een eigenschap van `Card`, `shareable`, en staat er alleen met JavaScript

- **Datum:** 28 oktober 2026
- **Besluit:** `Card` heeft de optionele eigenschap `shareable={{ source }}`.
  `source` is de bronvermelding die onder de afbeelding komt, en is verplicht zodra de eigenschap er is.
  De knop krijgt zijn naam van de eerste kop van de kaart ("Maak een afbeelding van Stand") en staat in de code direct na die kop.
  De kaart doet pas na het laden in de browser mee: zonder JavaScript is er geen knop, en de kop houdt ruimte vrij zodat de pagina niet verspringt.
  Een pagina geeft de eigenschap niet mee als de kaart nog geen gegevens heeft.
- **Waarom:** een object dwingt af dat een kaart met een knop ook zijn bron noemt (principe 4 van de Redactie).
  De naam uit de kop houdt de tekst op één plek.
  Een knop zonder JavaScript doet niets, en een knop die er pas na het laden staat verschuift de kop niet.
- **Alternatieven:** een boolean `shareable` met de bron als aparte eigenschap (een kaart kan dan zonder bron delen); een aparte component `ShareButton` die de pagina zelf in de kaart zet (de pagina moet dan zelf de kaart vinden en kiezen waar de knop komt).
- **Later:** zie _Een pagina met gegevens van Wikipedia heeft één bronvermelding_ (`redactie/`, 11 november 2026): `source` is niet meer verplicht.
  Een kaart die alleen onze eigen gegevens telt, laat hem weg, en de afbeelding heeft dan geen strook met een bron.
- **Later:** zie _De afbeelding van een kaart heeft geen bronregel_ (`redactie/`, 1 januari 2027): `shareable` heeft geen `source` meer.
  De knop, zijn naam en zijn plek blijven.
