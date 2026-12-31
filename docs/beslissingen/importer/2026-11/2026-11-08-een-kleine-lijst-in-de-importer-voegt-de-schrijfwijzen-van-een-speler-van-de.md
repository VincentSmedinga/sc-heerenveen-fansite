# Een kleine lijst in de importer voegt de schrijfwijzen van één speler van de oude fansite samen

- **Datum:** 8 november 2026
- **Besluit:** `oldSiteNameCorrections` in `apps/importer/src/old-site-names.ts` zet een schrijfwijze van een speler die de oude redacteuren intikten om in de enige juiste schrijfwijze.
  - **Waar het werkt:** overal waar de importer een naam uit een veld van de bestanden haalt: de opstelling, de doelpuntenmaker, de kaart en de assist (`cleanOldSiteName`).
    De bestanden in `apps/importer/data/oude-fansite` blijven zoals ze zijn.
    Een spelercode van ons (`lars.nilsson`) geeft al de naam van de rij in de oude tabel (`Lasse Nilsson`), dus daar is niets omgezet.
  - **Wat erin staat:** alleen wat de projecteigenaar per groep koos.
    Voor de tegenstanders zijn dat Dirk Kuijt, Jürgen Dirkx, Humphrey Rudge, Rahim Ouédraogo, Tomáš Galásek, Mark Luijpers, Marc Nygaard en Tommie van der Leegte; voor de spelers van ons staan ze onder het volgende kopje.
    Brian Tevreden en Brian Tevreden II zijn twee spelers, en Ruud Kool en Ruud Knol ook (`oldSiteDistinctNames`).
    **Later:** die lijst heet sinds 10 november 2026 `personsWhoDiffer` en staat in `packages/db/src/persons.ts`; zie _Jordy Bruijn en Jordy Buijs zijn twee personen_.
  - **Ook de spelers van ons.**
    Een speler van ons komt uit de oude tabel `speler` of uit een code, en gaat door dezelfde lijst (`resolveOldSiteCode`).
    De lijst zet de schrijfwijze van de oude fansite om in de schrijfwijze van de selectie van Wikipedia: Gerrie Schaap, Ronny Venema, Ivan Tsvetkov, Ali El Khattabi en Henny Meijer.
    Bij Leeroy Echteld en Igor Korneev is de oude schrijfwijze de gekozen, en de lijst zet de schrijfwijze van Wikipedia om (`Lee-Roy Echteld`, `Igor Kornejev`), voor het geval die als tekst in de bestanden staat.
    **Later:** sinds 10 november 2026 blijft Lee-Roy Echteld (de spelling van Wikipedia) en zet de lijst `Leeroy Echteld` om in `Lee-Roy Echteld`; Igor Korneev blijft, en de lijst kent ook de spelling van Radu Gușatu, Arek Radomski en Hjalte Bo Nørregaard; zie _De vier spelers die de projecteigenaar koos, staan onder zijn spelling_.
    De stap `spelers` vindt zo de speler die er al staat (dezelfde naam in hetzelfde seizoen, uit welke bron ook) en maakt geen tweede.
    De import verwijdert of hernoemt nooit een rij die er al staat: wat er onder de oude schrijfwijze staat, regelt de projecteigenaar met de hand.
    **Later:** zie _De stap `spelers` voegt een verouderde rij samen met de speler van de gekozen schrijfwijze_ (8 november 2026): een rij die de stap zelf maakte onder de oude schrijfwijze wordt wel samengevoegd en weggehaald.
  - **De rest blijft staan.**
    Het controleverslag (`docs/oude-wedstrijden-hiaten.md`) heeft een lijst _Namen om te beslissen_ met de namen die op elkaar lijken.
    Daarnaast heeft het een korte lijst _Namen op de spelerskaarten om te beslissen_ (`oldSiteSquadNamesToDecide`).
    Die noemt schrijfwijzen uit de selecties die nog niet beslist zijn.
    **Later:** de projecteigenaar besliste de vier paren op 10 november 2026, en de lijst en het hoofdstuk zijn weg; zie de vijf beslissingen van die dag, vanaf _Uğur Yıldırım is één persoon_.
    Twee namen lijken op elkaar in een van deze drie gevallen:
    - ze zijn gelijk zonder hoofdletters, accenten, leestekens en `van`, `de`, `der` en `den`;
    - ze verschillen hoogstens twee letters, en beide zijn zeven tekens of langer;
    - ze hebben dezelfde achternaam, en een voornaam is het begin van de andere.

    De lijst wordt bij elk verslag uit de bestanden gemaakt (`findOldSiteNameClusters`) en verandert geen naam.
    Een groep kan twee mensen zijn; de projecteigenaar beslist per groep.
- **Waarom:** één mens met drie schrijfwijzen is voor een bezoeker drie spelers, met drie aparte telstanden.
  Een kleine lijst die de eigenaar goedkeurt, is de kleinste oplossing en laat de gegevens van de oude fansite onaangeroerd.
  Wat de eigenaar niet zeker weet, wordt niet gegokt.
- **Alternatieven:** de bestanden opnieuw maken met de juiste namen (de bestanden zijn een kopie van de oude database en horen dat te blijven); namen automatisch samenvoegen (twee mensen met bijna dezelfde naam, zoals Michel Vonk en Michel Vorm, worden dan één); een tabel in de database met speler-id's voor de tegenstanders (veel meer werk dan een korte lijst).
- **Later:** zie _De lijst met schrijfwijzen van de oude fansite volgt de Wikipedia-schrijfwijze_ (8 november 2026): de lijst bevat nu ook de schrijfwijze van Wikipedia, niet alleen wat de projecteigenaar per groep koos.
- **Later:** de afwijzing van een tabel met speler-id's voor tegenstanders geldt nog; sinds 22 november 2026 kan de regel van een tegenstander in een verslag wel een persoon hebben (`match_appearances.person_id`, #1544), maar dat is een verwijzing naar `persons` en geen tabel van die id's; zie _Een regel van de tegenstander in een verslag kan een persoon hebben_ in `hosting-en-data/`.
- **Later:** zie _De importer past een datum in dezelfde ronde aan, houdt één speler per persoon en laat gekoppelde doelpunten staan_ (24 november 2026): de stap `spelers` vindt ook een rij van dezelfde persoon onder een andere spelling, en maakt daar geen tweede rij naast.
- **Later:** sinds 31 december 2026 schrijft de site Leeroy Echteld en Ali Elkhattabi, en zet de importer `Lee-Roy Echteld` en `Ali El Khattabi` om in die namen; zie _Leeroy Echteld en Ali Elkhattabi krijgen de gekozen schrijfwijze, ook in de opgeslagen kopieën_.
