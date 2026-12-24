# Een laatste controle van de Builder vóór de eerste push

- **Datum:** 25 oktober 2026
- **Besluit:** `AGENTS.md` heeft een sectie _The final check_ voor de Builder, vlak voordat hij om de go-ahead vraagt.
  Elk punt is een opdracht of een blik van een minuut:
  - alles is gecommit;
  - elk acceptatiecriterium staat naast de diff;
  - de tekst die de wijziging verving, is overal gezocht;
  - de rooktest is gedraaid;
  - de beslissingen en hun regels "Later" kloppen;
  - de beweringen in tekst en commentaar kloppen met de code;
  - nieuw gedrag heeft een test;
  - de toegankelijkheid is nagelopen;
  - twee zoekopdrachten vinden te brede commentaarregels en twee zinnen op één regel.

  `CONTRIBUTING.md` zet de rooktest bij _De controles_.
  CI draait hem, en `pnpm test` niet.
  Voor de breedte van commentaar in JavaScript en TypeScript komt een ESLint-regel in een eigen pull request.
  De zoekopdracht blijft voor CSS.

- **Waarom:** de reviewer schreef 87 verslagen over de pull requests #103 tot en met #241.
  Daarin staan 123 bevindingen.
  16 van de 68 eerste verslagen hadden er geen.
  Het meeste is klein en komt steeds terug:
  - tekst of een beslissing die na de wijziging niet meer klopt: 46 keer;
  - een wijziging die afwijkt van het issue zonder dat het issue is bijgewerkt: 14 keer, waarvan 7 Blokkerend;
  - een rooktest of testlijst die niet is aangepast: 11 keer, waarvan 4 Blokkerend en rood in CI;
  - Nederlands dat niet loopt, of twee zinnen op één regel: 13 keer;
  - commentaarregels die ruim breder zijn dan 120 tekens: 6 keer.

  De rooktest stond niet bij _De controles_, dus de Builder draaide hem niet.
  De eerste zoekopdracht vindt de te brede regels in alle zes de pull requests waar de reviewer ze vond (#166, #184, #198, #210, #238 en #240).
  De tweede vindt de twee regels met twee zinnen van #150.
  De zin met een komma van #210 vindt ze niet; die blijft aan de Builder en de reviewer.

- **Alternatieven:** alleen een ESLint-regel (`max-len`) voor de breedte van commentaar; die ziet CSS niet, en op 120 tekens vindt hij 317 regels in de code van nu.
  Een eigen script dat de diff controleert; dat is code om te onderhouden voor iets wat twee regels doen.
  Niets doen en de reviewer deze dingen laten melden; dat kost een reviewronde per pull request, en de limiet is twee.
- **Later:** sinds 24 november 2026 loopt de Builder de laatste controle door vlak voordat hij zelf pusht, niet voordat hij om de go-ahead vraagt (zie _Een Builder pusht en opent de pull request zonder akkoord_).
- **Later:** sinds 25 november 2026 is de rooktest geen punt van de laatste controle meer; de Builder draait hem alleen na een wijziging in `smoke.js` (zie _Een Builder test lokaal alleen het eigen werk_).
- **Later:** zie _De reviewer wacht tot elk verschil met het issue in het issue staat_ (14 december 2026): de sectie heeft opdrachten voor open vakjes, oudere beslissingen en woorden als "every", en de reviewer wacht op de regel "Aangevuld".
- **Later:** zie _De reviewer start zonder te wachten op een regel "Aangevuld"_ (20 december 2026): de opdrachten blijven, en de reviewer wacht niet meer op de regel "Aangevuld".
