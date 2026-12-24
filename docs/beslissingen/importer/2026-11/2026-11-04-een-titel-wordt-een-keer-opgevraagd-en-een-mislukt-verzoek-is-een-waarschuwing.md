# Een titel wordt één keer opgevraagd, en een mislukt verzoek is een waarschuwing

- **Datum:** 4 november 2026
- **Besluit:** de import vraagt een titel van een doelpuntenmaker met een pagina, van ons en van de tegenstander, en een titel in de selectie die niet in `person_pages` staat, één keer op en onthoudt het antwoord in `person_pages` (#714).
  Hij volgt de doorverwijzingen zoals bij `club_pages`.
  - **Hoe:** `lookUpPersonPages` in `person-pages.ts` gebruikt voor elke titel `lookUpTitles` uit `club-pages.ts` (geen kopie), dus dezelfde fetcher, `robots.txt`, alleen `?action=raw` en hoogstens drie stappen.
    Het gebeurt voor de transactie van het seizoen, in de import van de wedstrijden en in die van de selectie.
    De transactie maakt de personen en de rijen van `person_pages` met `createPersonBook` (`@fansite/db/persons`) en zet `person_id` bij de doelpunten en de spelers.
  - **Een titel zonder artikel** (404, een rode link) wordt een persoon met de titel zoals hij staat.
  - **Een mislukt verzoek** geeft een waarschuwing met `Persons:` vooraan en laat `person_id` leeg tot de volgende run.
    Een `robots.txt` die weigert of een verzoek om te wachten stopt het vragen voor die run.
    Na drie mislukte titels achter elkaar stopt de import ook, zodat een storing niet honderden verzoeken met een time-out kost.
    De run van het seizoen valt er nooit door.
  - **Een titel die al bekend is,** kost geen verzoek: ook niet een doorverwijzing naar een bekend artikel.
    Een tweede run schrijft niets en vraagt niets, en het logboek noemt het aantal titels dat is opgevraagd.
  - **`personTitleAliases`** in `person-names.ts`, in de vorm van `clubFullNames`, zegt welke titels één persoon zijn als geen doorverwijzing het zegt.
    Het gaat voor het verzoek: een andere titel kost geen verzoek en is de persoon van de titel die blijft.
    De lijst begint leeg.
    **Later:** sinds 10 november 2026 staan er vier personen in, en de import voegt ze samen als beide al bestaan; zie _De import voegt de personen samen die de projecteigenaar als één persoon aanwees_.
  - **Een doelpunt in een seizoen dat voorbij is** krijgt zijn `person_id` zonder een wijziging die wacht: een verschil alleen in de koppelingen (speler, pagina, persoon) is een aanvulling (`links` in `classify-change.ts`).
  - **Een doelpunt dat de redactie in het beheer bewaart** houdt het `person_id` dat de import bewaarde, als het doelpunt niet veranderde.
    Een doelpunt dat de redactie zelf toevoegt, krijgt geen `person_id` en telt dan op zijn speler of zijn titel, zoals nu.
- **Waarom:** een club op een gok is erger dan wachten, maar een seizoen mag niet vallen op één speler van een tegenstander.
  De doelpunten tellen zonder persoon gewoon op de titel mee, zoals nu.
  Een rode link is nog steeds de speler zoals de wedstrijdpagina hem noemt.
- **Nadeel:** een pagina die hernoemd wordt, blijft onder de oude titel in de database staan.
  De waarschuwing voor personen die op elkaar lijken vangt het eerste geval dat dit geeft.
  De eerste import vraagt ongeveer 680 titels op, eenmalig.
- **Alternatieven:** de run laten vallen bij een mislukt verzoek (zoals bij clubs; één storing in Wikipedia stopt dan de import van een seizoen).
  Elke titel elke run opnieuw vragen (kost 680 verzoeken per run).
- **Later:** zie _Een doelpunt houdt de gegevens van zijn scorer als alleen de tijd of de strafschop verandert_ in `site/` (20 december 2026, #2236).
