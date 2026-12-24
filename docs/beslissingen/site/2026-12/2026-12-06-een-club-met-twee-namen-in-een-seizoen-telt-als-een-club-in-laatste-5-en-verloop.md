# Een club met twee namen in één seizoen telt als één club in Laatste 5 en Verloop op de ranglijst

- **Datum:** 6 december 2026
- **Besluit:** `lastFiveOf` en `placePerRoundOf` vergelijken clubs niet op hun tekst maar op de club (`identityOf` van het boek met namen), zodat een club die midden in een seizoen van naam verandert één club blijft (#1969).
  Zonder die functie is een naam zijn eigen club, zoals voorheen.
- **Waarom:** de stand toont de naam van zijn dag en de uitslagen die van hun eigen dag.
  Bij een lijst met een start op een dag midden in een seizoen hebben die twee dan twee namen voor één club, en het tellen per naam zou er twee clubs van maken: Laatste 5 zou niet verschijnen en Verloop op de ranglijst zou de punten splitsen.
- **Alternatieven:** de tabellen één naam voor het hele seizoen geven (dat wijkt af van de regel van de dag); de berekeningen op de tekst van Wikipedia laten lopen en pas bij het tonen een naam kiezen (elke pagina die een naam toont moet het dan zelf doen, en een pagina die het vergeet toont twee namen).
