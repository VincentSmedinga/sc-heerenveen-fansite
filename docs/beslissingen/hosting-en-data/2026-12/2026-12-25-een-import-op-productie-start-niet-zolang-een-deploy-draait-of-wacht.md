# Een import op productie start niet zolang een deploy van productie draait of wacht

- **Datum:** 25 december 2026
- **Besluit:** een import van productie staat in de `concurrency`-groep `production` van `production.yml`, die van acceptatie in `acceptance`.
  - De groep staat op de taak die importeert, niet op de hele workflow.
  - De eerste taak vraagt GitHub naar de runs van `production.yml`, en weigert de import als er een niet klaar is of als GitHub niet antwoordt.
- **Waarom:** GitHub houdt per groep één wachtende run, en een nieuwere neemt die plek.
  Zo kon een tweede import een wachtende deploy annuleren, en kwam de release ongemerkt niet op productie.
  Met de groep op de taak neemt een geweigerde import die plek niet in.
- **Nadeel:** de workflows vragen `actions: read`.
  Een deploy die tussen de controle en de import begint te wachten, is niet gezien.
- **Alternatieven:** `queue: max`, dat tot 100 runs laat wachten: de waarde is geen expressie, dus ze zou ook het gedrag van acceptatie veranderen, en hoe ze met `production.yml` samengaat, is alleen op GitHub te zien; niets doen en de eigenaar de geannuleerde deploy laten zien.
- **Later:** sinds 1 januari 2027 wachten alle runs in de groep (`queue: max`) en annuleert niets een deploy (zie _De deploys van productie wachten allemaal en nemen de nieuwste commit_).
  Dat geldt ook voor een import op acceptatie, die daarmee geen wachtende run meer annuleert; een deploy van acceptatie kan dat nog wel.
  De weigering bij een draaiende of wachtende deploy blijft.
