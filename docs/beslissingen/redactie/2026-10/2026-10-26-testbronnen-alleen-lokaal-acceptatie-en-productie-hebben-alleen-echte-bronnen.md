# Testbronnen alleen lokaal; acceptatie en productie hebben alleen echte bronnen

- **Datum:** 26 oktober 2026
- **Besluit:** de testbronnen bestaan alleen lokaal en in de tests.
  Acceptatie en productie zetten alleen de echte bronnen in het register, en op acceptatie verdwijnen de testbronnen die er al staan.
  De homepage heeft geen alinea meer die naar de bronnen verwijst; `/bronnen` staat nog in de footer en bij Over ons.
- **Waarom:** acceptatie draait nu met echte bronnen en echte berichten, en de redactie bekijkt de site er.
  Een pagina `/bronnen` met "Testkrant" en een testforum laat zien dat het nog een proefomgeving is, en de acceptatieomgeving moet laten zien wat de bezoeker straks ziet.
- **Hoe:** de site haalt bij elke start op acceptatie de rijen weg met een domein uit `testSources`, met hun feeds en berichten (die gaan mee door `ON DELETE CASCADE`).
  Een echte bron, ook met een eigen feed en berichten, blijft staan, en een tweede start verandert niets.
  De controle na de deploy zoekt de Leeuwarder Courant op `/bronnen`, en faalt als er nog een testbron staat.
  De toegankelijkheidscontrole en de e2e-controles hebben testbronnen nodig voor hun verzonnen koppen.
  Zij draaien de site met `SITE_ENV=acceptance` en zetten de testbronnen zelf in het register, in `e2e/global-setup.ts` (`e2e/test-sources.ts`).
  Dat werkt alleen in een database op deze computer.
  De rooktest toetst acceptatie en productie met de echte bronnen.
- **Alternatieven:** de testbronnen op acceptatie laten staan, maar verborgen via `enabled` (de rijen blijven, en de controle na de deploy leunt dan nog op iets wat niemand ziet); de testbronnen alleen van `/bronnen` filteren (de homepage en de importer zien ze dan nog).
  Voor de e2e-controles: de site met `SITE_ENV=local` starten en de seed er laten draaien; dat verandert ook het adres van de site en de eisen aan de mailinstellingen, en de controles toetsen de site zoals hij op acceptatie draait.
- **Later:** sinds 1 januari 2027 vraagt de controle na de deploy van acceptatie `/gezondheid` in plaats van `/bronnen` (#302); zie _De controle van acceptatie vraagt de migraties en de bronnen op /gezondheid_.
