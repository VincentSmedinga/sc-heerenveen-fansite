# We meten zelf, elke dag, met een vast budget voor wat kan en een melding voor tijd

- **Datum:** 7 november 2026
- **Besluit:** de workflow `.github/workflows/lighthouse.yml` meet elke dag en op verzoek de zes pagina's van de nulmeting (#798) op mobiel en bureaublad, met de Lighthouse-CLI en de mediaan van drie runs (#803).
  - **Eén bestand:** `.github/lighthouse.json` heeft het adres (acceptatie tot productie er is, #33), de versie van de CLI, de pagina's en de budgetten.
    Een ander adres is één regel.
  - **Zonder dependency:** de CLI komt met `npx` op een exacte versie, de acties staan vast op een commit-SHA, de rechten zijn `contents: read` en `actions: read`, en de workflow heeft geen geheim.
    `scripts/lighthouse.js` doet het werk en heeft tests.
  - **Vaste controles laten de run falen:** nul verzoeken naar derden, toegankelijkheid 100, best practices 100, en gewicht, JavaScript en lettertypes per pagina niet meer dan de nulmeting plus 5%.
    De nulmeting is die van `docs/prestaties.md`, dus 151,8 KiB JavaScript op de homepage en niet de 106 KiB uit de tekst van #802.
    Een pagina zonder basiswaarde laat de run falen.
  - **Tijdcontroles melden alleen:** prestaties, LCP, TBT, CLS en TTFB melden tot de eigenaar `enforce` zet, op zijn vroegst op 23 november 2026 (`decideOn`, twee weken na de eerste run; zie **Later:** hieronder).
    Dan wordt elk budget de slechtste waarde van die weken plus ongeveer 10%, met als doel 1 tot 5 foute runs per maand.
    De voorlopige waarden in het bestand zijn de nulmeting plus een ruime marge.
    Na elke verbetering uit deze mijlpaal gaat het budget omlaag, in dezelfde pull request.
  - **De samenvatting en de rapporten:** de samenvatting van de run toont de pagina's met de laatste zeven runs ernaast.
    Die komen uit `lighthouse-metrics`, een klein bestand dat elke run als artifact achterlaat, 30 dagen, naast de JSON-rapporten.
  - **De bezoeken tellen niet mee:** de nagebootste browsers van Lighthouse 13 hebben geen "Lighthouse" meer in hun tekst, dus `notVisitors` in `apps/site/src/visits.ts` houdt ze niet tegen.
    De runs sturen `DNT: 1` mee, dat `visitOf` al respecteert, en een test legt dat vast.
    Wijzigt een nieuwe versie dat, dan staat het in die test.
- **Waarom:** een runner meet elke keer anders, dus een vaste grens voor tijd geeft vals alarm.
  Het gewicht en het aantal verzoeken naar derden zijn precies, dus die falen meteen.
  Zelf draaien kost niets en geeft geen gegevens aan een dienst.
- **Alternatieven:** een dienst als SpeedCurve of Calibre (kosten en een derde partij); Lighthouse CI met een eigen server (te veel beheer voor deze site); alle controles meteen laten falen (te veel vals alarm); de runs herkenbaar maken met een eigen browsertekst in plaats van `DNT: 1` (verandert de meting, en de pagina's zien dan een andere browser dan Lighthouse zelf meet).
- **Later:** op 22 november 2026 is het budget voor de LCP op mobiel gebleven op 1100 ms en blijft `enforce` uit, en de beslissing schuift van 23 november naar 7 december 2026 (`decideOn`).
  De LCP op mobiel is 1031 tot 1234 ms (mediaan van de laatste zeven geldige runs), en een budget dat naar de meting wordt verhoogd houdt de vertraging vast.
  Het alternatief was het budget verhogen tot ongeveer 1350 ms en `enforce` aanzetten; dat is verworpen, omdat de eigenaar eerst de pagina wil verbeteren.
  De gewichten in `fixed.baselineKiB` zijn dezelfde dag ververst met de mediaan van die runs, plus 18,7 KiB lettertypes op elke pagina, omdat een teken uit het latin-ext-bereik dat lettertype op elke pagina kan laden en de controle anders op zo'n dag faalt (zie _Waar de LCP op mobiel vandaan komt_ in `docs/prestaties.md`).
- **Later:** zie _Een run met de wachtpagina is rood en bewaart niets_ (29 november 2026): zo'n run toetst geen budgetten en bewaart geen rapporten en geen `lighthouse-metrics`.
  Voor elke andere run blijft deze beslissing gelden.
- **Later:** zie _De grenzen op grootte gaan naar de maten van nu, met dezelfde marge van 5%_ en _Een run die rood is om een grootte, lossen we binnen een week op_ (16 december 2026): de basiswaarden komen niet meer uit de nulmeting, en een rode run om een grootte heeft een termijn.
  De controles zelf en de marge van 5% blijven gelden.
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): de bezoeken van de runs hoeven niet meer uit een teller te blijven; de kop `DNT: 1` blijft staan.
