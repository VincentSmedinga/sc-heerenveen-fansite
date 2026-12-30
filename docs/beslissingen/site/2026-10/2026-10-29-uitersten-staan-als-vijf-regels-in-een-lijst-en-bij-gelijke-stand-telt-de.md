# Uitersten staan als vijf regels in een lijst, en bij gelijke stand telt de laatste wedstrijd

- **Datum:** 29 oktober 2026
- **Besluit:** de kaart "Uitersten" op `/wedstrijden` toont de grootste overwinning, de grootste nederlaag, de wedstrijd met de meeste doelpunten, ons vroegste en ons laatste doelpunt van de Eredivisie.
  Bij een gelijke stand kiest hij de laatst gespeelde wedstrijd.
  Een regel zonder wedstrijd ontbreekt, en de kaart zegt niet "geen".
  De eerste drie regels tellen elke gespeelde wedstrijd van de Eredivisie, de laatste twee alleen de wedstrijden met bekende doelpunten (zoals `goalsPerQuarter`), zonder verlenging en zonder minuut 0.
  Een doelpunt in de blessuretijd telt met die tijd erbij: 45+2 komt na minuut 46.
  De kaart volgt verder de regels uit _Statistieken komen als kaarten op Wedstrijden, voor de Eredivisie, met "Gebaseerd op"_.
- **Waarom:** het zijn wedstrijden die supporters onthouden, en de gegevens zijn er al.
  Eén wedstrijd per regel houdt de kaart kort.
  De laatste wedstrijd is de nieuwste, dus de kaart verandert als er iets nieuws gebeurt.
- **Vlak en plaats:** de kaart staat als laatste in de zijbalk, met een zacht vlak (`surface="soft"`), want de kaart ervoor, Doelpunten per kwartier, is warm.
  De balk "Op deze pagina:" heeft een link "Uitersten" naar `#uitersten`, als laatste.
- **Vorm:** elke regel is een `ShortMatch` met de naam van de regel eronder in kleine letters (`hf-meta`), bij een doelpunt met de minuut en de speler erbij.
  De naam staat niet erboven, omdat `ShortMatch` in een lijst een lijn boven zichzelf tekent: een naam erboven zou van die lijn een streep onder de naam maken in plaats van tussen de regels.
  De naam erboven vraagt een wijziging in het designsysteem, en het issue vraagt er geen.
- **Alternatieven:** alle wedstrijden met hetzelfde verschil tonen (de kaart wordt lang).
  De doelpunten van de tegenstander ook (dubbel zoveel regels, minder interessant).
  De naam boven de wedstrijd (zie Vorm).
- **Later:** zie _De naam van een regel in Uitersten staat boven de wedstrijd_.
  De naam staat nu boven de wedstrijd, met een middenpunt in plaats van een komma en een dubbele punt.
- **Later:** zie _Een wedstrijd telt in Doelpunten per kwartier pas als van elk doelpunt de minuut bekend is_ in `redactie/` (30 november 2026): `goalsPerQuarter` is strenger geworden.
  Het vroegste en laatste doelpunt tellen nog steeds elk doelpunt met een minuut, ook uit een wedstrijd waarin een andere minuut ontbreekt.
- **Later:** zie _Bij een gelijk doelsaldo is de wedstrijd met meer doelpunten de grotere zege of nederlaag_ (30 december 2026): bij een gelijk doelsaldo gaan eerst de doelpunten voor, en dan de laatste wedstrijd.
