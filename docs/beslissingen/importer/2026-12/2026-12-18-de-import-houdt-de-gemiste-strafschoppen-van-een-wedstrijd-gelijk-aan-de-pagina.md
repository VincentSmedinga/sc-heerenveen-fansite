# De import houdt de gemiste strafschoppen van een wedstrijd gelijk aan de pagina, zonder oordeel van `classify-change`

- **Datum:** 18 december 2026
- **Besluit:** de stap `storePenaltyMisses` volgt elke keer dat `storeMatches` klaar is wat de pagina nu zegt (#408).
  - Een wedstrijd waarvan de rijen al gelijk zijn aan de pagina, houdt ze zoals ze zijn, met de persoon die ze kregen.
    Anders vervangt de stap alle rijen van de wedstrijd.
  - Een wedstrijd met een verslag krijgt er geen.
    Een wedstrijd waarvan de redactie de doelpunten wijzigde (`goals_edited`) houdt zijn rijen.
    Een wedstrijd waarvan de doelpunten niet te lezen zijn (`goalsProblem`) houdt ze ook: de pagina is dan niet gelezen.
  - Een pagina die lijkt op een wijziging van de hele pagina (`heldAll`) wordt hier ook niet vertrouwd.
  - De rij krijgt zijn persoon in dezelfde stap als een doelpunt (`linkOpponentGoals`, #918): de persoon die `persons` voor de pagina kent, en nooit een nieuwe.
    Dat geldt voor een strafschop van beide kanten, omdat geen andere stap een speler van ons aan zijn persoon helpt.
- **Waarom:** een gemiste strafschop is een bijzaak naast de uitslag en de doelpunten.
  Een wijziging die een week wacht op een besluit (`match_changes`) zou voor een rij zonder gevolgen voor de cijfers te veel zijn.
  Een rij die niet verandert, laten we staan, zodat de import van elk uur niet elk uur dezelfde rijen schrijft.
- **Alternatieven:** de gemiste strafschoppen in het voorstel van een wijziging opnemen en door `classify-change` laten beoordelen (veel werk voor een rij die de uitslag niet raakt); bij elke import alle rijen vervangen (de persoon moet dan elk uur opnieuw gevonden worden).
- **Later:** zie _Per kant geldt het verslag als het spelers van die kant heeft_ (19 december 2026): een verslag zonder spelers van de tegenstander houdt diens rijen.
