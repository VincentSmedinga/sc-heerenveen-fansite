# Een deploy kopieert naar een aparte map en wisselt die in één opdracht om

- **Datum:** 29 december 2026
- **Besluit:** de deploy van de site kopieert de build naar `<map van de app>.new` en wisselt daarna op de host in één SSH-opdracht de mappen om (`scripts/release-swap.sh`), met een herstart erachter (#2850).
  - De vorige versie blijft staan als `<map van de app>.previous` tot de volgende deploy.
  - `stderr.log` en `.htaccess` gaan mee als harde link, `tmp/` als kopie.
  - Het bestand `.release` komt als laatste in de nieuwe map.
    Zonder dat bestand, met de waarde van deze run, wisselt de host niet.
  - Een slot, de map `<map van de app>.lock`, laat een tweede wissel op de eerste wachten.
  - `DEPLOY_PATH` van acceptatie volgt nu dezelfde regel als dat van productie, onder `/domains/acc.sc.heerenveen.org/`.
- **Waarom:** `rsync --delete` verving bestanden onder de draaiende app, en bezoekers konden fouten krijgen.
  In zes runs op 28 en 29 december 2026 stond de map 6 tot 9 seconden half nieuw, en bij een haperende verbinding tot 15 minuten.
  Een trage of mislukte kopie raakt de app nu niet, en de vorige versie blijft staan om terug te gaan.
  Een harde link houdt één logbestand: wat het oude proces nog schrijft, staat ook in de nieuwe map.
  De wissel stuurt het script in de opdracht mee, dus er staat niets extra's op de host en een afgebroken verbinding kan geen half script uitvoeren.
- **Nadeel:** elke deploy kopieert de hele build opnieuw, en de host heeft ruimte nodig voor drie versies.
  Een verzoek dat precies tijdens de wissel loopt, kan nog een fout geven.
- **Alternatieven:** op de host van een tussenmap naar de map van de app kopiëren (er blijft ongeveer een seconde over).
  De storingspagina tonen tijdens de kopie (elke deploy een onderbreking en een regel in `.htaccess` die aan kan blijven staan).
  Direct na de kopie herstarten (dat gebeurt al bijna).
  Een symbolische link omzetten (links werkten eerder niet op deze host).
  `stderr.log` en `tmp/` pas na de wissel verplaatsen (een wissel die afbreekt, laat ze dan in de vorige map achter).
