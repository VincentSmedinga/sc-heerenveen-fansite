# De bronvermelding van Wikipedia is een component met een link per pagina

- **Datum:** 26 oktober 2026
- **Besluit:** `WikipediaCredit` zegt "Bron: Wikipedia (CC BY-SA 4.0)", linkt naar elke pagina waar het blok gegevens van heeft en naar de geschiedenis ervan, noemt de tijd van de laatste keer lezen in Nederlandse tijd en zegt dat onze wedstrijdgegevens ook CC BY-SA 4.0 zijn.
  `/wedstrijden` heeft die volledige vorm, voor alle pagina's die de import las.
  De tijd is de laatste `read_at` van die pagina's uit `wikipedia_pages`.
  De twee kleine blokken op de homepage zeggen alleen "Bron: Wikipedia", zonder links (de projecteigenaar, 26 oktober 2026), want de volledige bronvermelding staat een klik verder, op `/wedstrijden`.
  `WikipediaCredit` heeft daarvoor de korte vorm `compact`.
  De link naar de geschiedenis zegt voor een schermlezer van welke pagina hij is.
  "CC BY-SA 4.0" linkt naar de licentie.
  Zijn er geen pagina's gelezen, zoals bij een lege database, dan staan er geen gegevens en dus ook geen bronvermelding.
- **Waarom:** principe 4 van de Redactie vraagt altijd de bron, en de licentie vraagt de naam en een link.
  Een component zorgt dat een pagina er niet omheen kan.
  De geschiedenis van de pagina noemt de auteurs, zoals de licentie vraagt.
- **Alternatieven:** de volledige vorm onder elk blok (de specificatie; lang voor een kaart in de zijbalk); één vaste link naar de pagina van het seizoen (de beker en het programma staan op andere pagina's); de licentie niet linken (dat vraagt de licentie wel).
- **Hoe:** de seed zet ook de pagina's van de verzonnen wedstrijden in `wikipedia_pages` (`madeUpWikipediaPages`), zodat de bronvermelding er op acceptatie en in de toegankelijkheidscontrole ook is.
- **Later:** zie _De bronvermelding staat in een doorzichtige kaart, zonder link naar de geschiedenis_.
  De bronvermelding linkt niet meer naar de geschiedenis van de pagina's en staat op `/wedstrijden` in een kaart zonder zichtbare rand en achtergrond.
- **Later:** zie _De bron staat bij de wedstrijden, per bron_ (8 november 2026): een pagina met wedstrijden uit het archief van de oude fansite noemt het archief, naast Wikipedia of in plaats ervan.
- **Later:** zie _De kaart Wedstrijden op home toont de vorige ontmoeting, de vorm van de tegenstander en de scheidsrechter_ (9 november 2026): de korte bronvermelding staat nu één keer onder de kaart Stand, als "Wedstrijden en stand: Wikipedia", en niet meer onder elke kaart.
- **Later:** zie _`WikipediaCredit` heet `SourcesDisclosure`_ (17 december 2026): `WikipediaCredit` heet nu `SourcesDisclosure`; de props en het gedrag zijn gelijk.
