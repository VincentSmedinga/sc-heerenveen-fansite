# De pagina van een wedstrijd staat op `/wedstrijden/<seizoen>/<datum>-<club>`, en alleen voor een verslag dat klaar is en klopt

- **Datum:** 7 november 2026
- **Besluit:** het adres heeft altijd het seizoen, ook voor het lopende seizoen, en de datum van de wedstrijd en de `slug` van de tegenstander, zoals `/wedstrijden/2026-27/2026-11-01-fc-twente` (#831).
  De pagina bestaat als het verslag de status `klaar` heeft en de regels van `@fansite/shared/match-report` geen fout geven.
  In elk ander geval is het adres "niet gevonden".
  De regel van een wedstrijd op Wedstrijden is alleen een link als de pagina bestaat.
- **Waarom:** een wedstrijd zonder verslag heeft niets te melden dat Wedstrijden niet al zegt, en een pagina die half klopt is erger dan geen pagina.
  Datum en club blijven leesbaar in een adres en botsen niet met `/wedstrijden/<seizoen>`.
- **Alternatieven:** het nummer van de wedstrijd in het adres (niet te lezen en niet te raden); een pagina voor elke gespeelde wedstrijd (dat zijn er honderden die leeg zouden zijn).
- **Keuzes bij het bouwen** (7 november 2026):
  - **Wat de pagina controleert:** `getPublicReports` leest de verslagen van een seizoen met status `klaar` en laat de regels over elk verslag lopen.
    Een verslag dat sinds het opslaan niet meer klopt, bijvoorbeeld omdat de import de uitslag veranderde, heeft geen pagina en geen link, en staat niet in de sitemap.
    De lezingen worden net als de wedstrijden bewaard: vijf minuten voor het lopende seizoen, een uur voor een seizoen dat voorbij is.
  - **De link:** de regel krijgt de link "Het verslag", met de clubs in de verborgen tekst, als laatste regel van de wedstrijd (`Match` heeft daarvoor `reportHref`).
    De sleutel is de competitie met de ronde, want dat is één wedstrijd in een seizoen.
    De scheidsrechter en het aantal toeschouwers staan nog steeds niet in de regel (#416).
  - **De onderdelen:** het ontwerpsysteem krijgt `MatchHeader` (de clubs met de uitslag en de feiten), `MatchTimeline` (het verloop) en `MatchLineup` (de opstelling van één team).
    Ze nemen gewone gegevens en schrijven alles in woorden: de naam van de gebeurtenis ("Gele kaart", "Doelpunt uit een strafschop", "Wissel"), de minuut voor een schermlezer ("Minuut 45 plus 2") en wat een speler overkwam in een zin.
    Een kleur of een teken is nergens het enige teken.
  - **Een eigen doelpunt** heeft in het verloop het team van de speler die het maakte, zodat de regel zegt wiens speler het was; de uitslag telt het voor het andere team.
  - **De wissels bij de speler:** wie eruit gaat heeft "Gewisseld in de 61e minuut, vervangen door Jansen" en wie erin komt "Ingevallen in de 61e minuut voor Jansen".
    Het issue gaf "Gewisseld in de 61e minuut voor Jansen" als voorbeeld, maar die zin kan twee kanten op.
  - **De naam van een speler van ons** komt uit de persoon (voornaam en achternaam) of, zonder persoon, uit de zoekterm van de speler als achternaam.
    Een speler van de tegenstander is één naam in het gewone gewicht: we raden de delen niet.
  - **De tegenstander die niet af is** (`opponent_complete` uit) heeft in plaats van een opstelling één zin: "De opstelling van <club> hebben we niet."
    Wat we van hem hebben, zoals zijn doelpunten, staat wel in het verloop.
  - **De bron:** de pagina noemt in de zijbalk de eigen administratie (met de bron van het verslag erachter) en de bestaande vermelding van de Nederlandse Wikipedia, voor de uitslag, de aftrap en de doelpunten die Wikipedia ook heeft.
- **Later:** zie _De formatie staat op de pagina van de wedstrijd bij het team_ (7 november 2026): onder de naam van een team staat nu ook zijn formatie, als er een is.
- **Later:** zie _De wedstrijdpagina is optie B, "Het veld"_ en _De verlenging en de strafschoppenserie komen uit de wedstrijd, de schoten uit het verslag_ (7 november 2026): de pagina is opnieuw opgebouwd met het veld, de wissels, het verloop in helften en de strafschoppenserie, en de opstelling staat niet meer in lijsten per team (`MatchLineup`) maar op het veld, met de lijsten in een Disclosure.
- **Later:** zie _Een wissel is één regel met één pictogram: "A voor B"_, _De minuut in het verloop staat in een pil: gevuld voor sc Heerenveen, open voor de tegenstander_ en _Het verloop verdeelt de gebeurtenissen over de helften, en de kop krijgt de doelpuntenmakers per club_ in `designsysteem/` (7 november 2026): `MatchTimeline` heeft twee helften en een verlenging, één regel per gebeurtenis zonder het woord naast een pictogram dat hetzelfde zegt, en de minuut in een pil; de naam van het team staat alleen nog in de verborgen tekst, en "Doelpunt uit een strafschop" is nu "Doelpunt (strafschop)".
  `MatchHeader` heeft een pil met de uitkomst en de doelpuntenmakers per club.
  De regel onder de uitslag is nu één zin met een tussenstand erbij, zoals "Na verlenging (na 90 minuten 1–1)".
- **Later:** zie _De pagina bestaat ook voor een verslag dat nog niet klaar is, met de melding "We vullen dit verslag nog in"_ (7 november 2026): de pagina bestaat ook voor een verslag dat `bezig` is of niet meer klopt, met een melding, `noindex` en zonder plek in de sitemap; alleen een wedstrijd zonder verslag heeft geen pagina.
- **Later:** zie _De kaart Wedstrijden op home toont de vorige ontmoeting, de vorm van de tegenstander en de scheidsrechter_ (9 november 2026): de scheidsrechter staat in de regel van de kaart Wedstrijden op home.
- **Later:** zie _Elke geplande wedstrijd heeft een pagina op het gewone adres, de Voorbeschouwing_ (16 november 2026): een wedstrijd die `scheduled` is, heeft de pagina ook zonder verslag, tot er uitslaggegevens zijn (zie _De Voorbeschouwing blijft op de pagina tot er uitslaggegevens zijn_).
- **Later:** zie _De regel met de clubs is de link naar de pagina van de wedstrijd_ (16 november 2026): de link is de regel met de twee clubs en de uitslag, niet meer een aparte regel met "Het verslag", "Voorbeschouwing" of "Live".
- **Later:** zie _Opstelling en Verloop staan even breed naast elkaar, zonder smalle kolom_ (30 november 2026): de bron staat niet meer in een zijbalk maar sluit de pagina af.
- **Later:** zie _Een wedstrijd van de uitslagenlijst zonder verslag heeft een pagina met zijn bronnen_ (27 december 2026): de wedstrijden van de uitslagenlijst hebben er wel een.
- **Later:** zie _Elke gespeelde wedstrijd zonder verslag heeft een kleine pagina_ (27 december 2026, #2744): elke gespeelde wedstrijd heeft een pagina, ook zonder verslag.
