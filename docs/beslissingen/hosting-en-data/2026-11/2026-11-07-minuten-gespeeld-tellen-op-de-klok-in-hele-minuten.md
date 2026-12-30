# Minuten gespeeld tellen op de klok, in hele minuten

- **Datum:** 7 november 2026
- **Besluit:** `minutesPlayed` geeft de minuten van een speler (#828).
  Wie begint en niet wordt gewisseld of weggestuurd, speelt 90 minuten (120 bij een verlenging).
  Wie erin of eruit gaat, telt van of tot de minuut op de klok; blessuretijd telt als de laatste minuut van de helft (45+2 is 45, 90+3 is 90).
  Wie in de blessuretijd van de tweede helft binnenkomt, krijgt minstens 1 minuut.
  Wie op de bank bleef, speelde 0 minuten en telt niet als optreden (`playedMatch`).
  - **Een speler die in minuut 90 invalt,** krijgt ook 1 minuut en telt als optreden.
    Dat geldt voor iedereen die binnenkomt: wie binnenkomt, heeft gespeeld.
  - **De totalen per speler** (`readPlayerReportStats`) tellen alleen verslagen met status `klaar` van gespeelde wedstrijden.
    Een eigen doelpunt telt niet als doelpunt van de speler, en een speler die niet meer in `players` staat heeft geen totaal, want zijn rijen wijzen niet meer naar hem.
- **Waarom:** de echte duur van de blessuretijd slaan we niet op, en een cijfer in hele minuten dat iedereen kan narekenen is beter dan een schatting die precies lijkt.
- **Alternatieven:** de blessuretijd meetellen (we kennen het einde niet); wie invalt in de 90e minuut 0 minuten geven (hij staat dan wel in het verslag, maar niet in de optredens).
- **Later:** zie _Gespeelde minuten komen uit één functie in `packages/shared`, en een verslag dat niet af is heeft er geen_ (22 november 2026): `playerMinutes` geeft de minuten alleen voor een verslag dat af is, en de pagina van een wedstrijd gebruikt `minutesPlayed` in plaats van een eigen berekening.
- **Later:** zie _De cijfers van spelers tellen elk verslag met onze elf basisspelers_ (25 december 2026): voor de cijfers van onze spelers telt elk verslag met onze elf basisspelers, ook als het niet af is.
- **Later:** zie _Een wissel in de eerste minuut na de rust telt als een wissel in de rust_ (30 december 2026): voor de gespeelde minuten telt een wissel in minuut 46 als minuut 45, in minuut 91 als 90 en in minuut 106 als 105.
