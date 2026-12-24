# De omzetting gaat in drie issues: de stroom, dan de elementen, dan de onderdelen

- **Datum:** 2 november 2026
- **Besluit:** #653 maakt de stroom, de hulpklassen, de regel in stylelint en de documentatie.
  Het zet een commentaar met #654 of #655 bij elke marge die er nog staat.
  #654 haalt de marges weg van de elementen en de tekst, en #655 die van de onderdelen en de formulieren.
  Daarna wijst geen commentaar meer naar een issue.
- **Waarom:** de stroom wint van de marges in de onderdelen, dus #653 verandert de site in één keer en alleen waar het moet.
  De pull requests daarna halen marges weg die in een kaart of cel al niets meer doen.
  Zo blijft elke pull request te reviewen.
  Splitsen per pagina past niet: de wijzigingen staan in gedeelde CSS en raken elke pagina tegelijk.
- **Alternatieven:** alles in één pull request (te groot om te reviewen).
  Per groep pagina's, zoals home, wedstrijden en statistieken (de CSS is gedeeld, dus dat kan niet los).
