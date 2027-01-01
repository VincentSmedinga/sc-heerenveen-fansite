# Een import op productie wacht in een eigen omgeving op goedkeuring

- **Datum:** 1 januari 2027
- **Besluit:** imports op productie houden de goedkeuring van de eigenaar, in de omgeving `productie-import`.
  - Een eigen taak _Wait for approval_ gebruikt die omgeving, vóór de taak die importeert en buiten de groep van de deploys.
  - De omgeving heeft alleen de verplichte reviewer; de geheimen blijven in `productie`.
  - De eerste taak weigert als `productie-import` geen verplichte reviewer heeft, want GitHub maakt een ontbrekende omgeving vanzelf aan, zonder.
  - Een import op productie start vanaf `main` en weigert _Re-run_, dat de goedkeuring zou overslaan.
- **Waarom:** een import verandert gegevens van de redactie en is niet met code terug te draaien.
  GitHub zegt niet of een taak die op goedkeuring wacht, de plek in een `concurrency`-groep al bezet.
  Buiten de groep kan een wachtende import nooit een deploy ophouden.
- **Nadeel:** de goedkeuring is een stap in de workflow, niet een slot op de geheimen.
  Dat waren ze zonder verplichte reviewer op `productie` ook al niet.
- **Alternatieven:** alleen in de chat vragen, of de Operator ze laten starten.
  De geheimen naar de nieuwe omgeving kopiëren en de importtaak zelf laten wachten: twee plekken om een sleutel bij te houden, en onbekend gedrag van de wachtrij.
