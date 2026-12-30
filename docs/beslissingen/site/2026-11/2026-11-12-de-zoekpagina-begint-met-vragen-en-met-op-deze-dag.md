# De zoekpagina begint met vragen en met Op deze dag

- **Datum:** 12 november 2026
- **Besluit:** zonder keuze in het adres toont `/wedstrijden/zoeken` onder de filters negen kaarten met vragen en de kaart "Op deze dag" (#1151).
  De kaarten en de kaart gebruiken extra parameters in het adres, die het formulier niet als veld toont, in plaats van nieuwe velden.
  De lijst met kaarten staat vast in de code (`match-search-start.ts`); de getallen worden bij elk verzoek geteld uit dezelfde lijst wedstrijden als de resultaten.
  "Vandaag" is de datum in Europe/Amsterdam.
  - **De namen van het adres:** `clubs` (meer keer, de adresnaam van een club), `doelpunten` (ten minste zoveel doelpunten van beide clubs), `strafschoppen` (`ja`), `maand` en `op` (een maand, of een dag en een maand), en `volgorde=doelsaldo`.
    Elke parameter telt mee in de aantallen, staat als chip boven de resultaten en in de zin, en het formulier bewaart ze in verborgen velden.
  - **De negen vragen:** elke uitzege in Europa zonder tegendoelpunt (`competitie=europa`, `waar=uit`, `uitslag=gewonnen`, `zij=0`); de derby tegen sc Cambuur; Ajax, PSV en Feyenoord; vrijdagavond thuis; zeven doelpunten of meer, met de grootste uitslag als regel; alle 0–0's; beslist met strafschoppen; op een maandag; onze grootste zeges, op doelsaldo.
    Een kaart zonder wedstrijd valt weg.
    De regel "de zeldzaamste dag" staat er alleen als geen andere dag van de week minder wedstrijden heeft.
  - **De volgorde `doelsaldo`:** het hoogste doelsaldo eerst, dan de meeste doelpunten, dan de nieuwste.
    De lijst loopt door de seizoenen heen, dus er zijn geen seizoenskoppen.
    De volgorde alleen is geen keuze, en geeft dus geen resultaten.
  - **Op deze dag:** de wedstrijden van dezelfde dag en maand in eerdere jaren, de nieuwste eerst.
    Een 29 februari telt op 28 februari niet mee, en een datum die niet bestaat (31 april) laat alleen de maand staan.
    De "alle wedstrijden in november" is een zoekopdracht met alleen de maand.
  - **Niet gedaan:** een keuzelijst "Volgorde" met "Op doelsaldo" en het aantal "1–25 van 76" ontbreken nog, zoals de beslissing over #1150 zei; de keuze "alleen een Europese competitie" is `competitie=europa`.
- **Waarom:** een supporter weet niet altijd wat hij zoekt, en een vraag met een getal nodigt uit.
  Een veld voor "meer clubs tegelijk" of "ten minste zeven doelpunten" maakt het formulier zwaarder voor een zeldzame vraag, terwijl een adres met een parameter elke vraag deelbaar en te bewaren houdt.
- **Alternatieven:** alleen de kaarten die het formulier al kent (vijf van de negen blijven dan niet over); een veld voor elke vraag; een eigen pagina per vraag.
- **Nadeel:** een parameter die geen veld heeft, is alleen te veranderen via de chip of het adres.
- **Later:** zie _De uitslagen van Op deze dag hebben de kleur van de uitkomst_ in `designsysteem/` (30 november 2026): de inleiding is nu een paar hele zinnen, ook over winst, gelijkspel en verlies.
- **Later:** zie _Elke uitslag van een wedstrijd noemt de thuisclub eerst_ in `designsysteem/` (22 december 2026): de grootste uitslag in de vragen noemt de thuisclub eerst, met "uit" ervoor bij een uitwedstrijd (#2374).
- **Later:** zie _Wedstrijden zoeken kiest wie de strafschoppen won, en de links van de standen gebruiken dat_ (26 december 2026, #2630): `strafschoppen` heeft een veld in het formulier en kent ook `gewonnen`, `verloren` en `nee`.
- **Later:** zie _De lijsten van goed naar slecht zetten een nederlaag met meer doelpunten lager_ (30 december 2026): bij een nederlaag staat in de volgorde `doelsaldo` de wedstrijd met meer doelpunten lager.
