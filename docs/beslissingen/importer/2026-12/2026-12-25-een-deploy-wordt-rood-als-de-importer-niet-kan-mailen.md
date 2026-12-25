# Een deploy wordt rood als de importer niet kan mailen

- **Datum:** 25 december 2026
- **Besluit:** de deploys naar acceptatie en productie draaien op de host `import.mjs --check-mail`, met het bestand met instellingen van de cronjob (#1981).
  - De controle vraagt `ALERT_MAIL_TO`, `SITE_ENV` en de vijf instellingen van de mail, en logt in op de mailserver zonder te mailen.
  - Faalt ze, dan is de run rood en blijft de nieuwe versie staan.
    Ze is de laatste stap, zodat ze niets overslaat wat de deploy nog moest doen.
  - Alleen een mislukte verbinding over SSH probeert de deploy opnieuw, tot 5 minuten.
    De opdracht op de host slaagt daarom altijd en zet haar uitkomst op de laatste regel.
  - Het log is openbaar.
    Van wat de host antwoordt, toont het alleen de regels van de controle (met namen en codes, geen waarden) en regels die met `::` beginnen.
    De fouten van de shell op de host gaan nergens heen; wat `ssh` over de verbinding zegt, staat wel in het log, zoals bij de andere stappen.
  - `import.mjs --test-mail` stuurt met de hand een proefmelding naar `ALERT_MAIL_TO`.
- **Waarom:** `ALERT_MAIL_TO` ontbrak op acceptatie en niemand zag het: de regel stond alleen in het logboek van de import.
  GitHub meldt een rode run vanzelf, de controle leest het bestand dat de cronjob leest en er is geen migratie nodig.
- **Nadeel:** een wijziging in het bestand zonder deploy zie je pas bij de volgende deploy, op productie dus bij de volgende release.
  Draai na zo'n wijziging `--test-mail`.
- **Alternatieven:** een regel in `import:status` (niemand kijkt er uit zichzelf).
  Een regel in het beheer: die ziet elke wijziging binnen een kwartier, maar vraagt een migratie en een ontwerp.
  Alleen de instelling invullen: productie kan hetzelfde overkomen.
  `retry.sh` om de hele controle: een verkeerde instelling zou een kwartier lang opnieuw geprobeerd worden.
