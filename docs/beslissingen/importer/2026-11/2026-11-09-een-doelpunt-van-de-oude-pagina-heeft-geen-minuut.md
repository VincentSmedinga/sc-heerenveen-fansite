# Een doelpunt van de oude pagina heeft geen minuut

- **Datum:** 9 november 2026
- **Besluit:** de doelpunten van de competitie van 2008/09 gaan zonder minuut mee, want de pagina heeft er geen (#1002).
  `ReadGoal.minute` mag daarvoor leeg zijn, zoals `match_goals.minute` al mocht.
  - Een cel noemt de doelpuntenmakers achter `{{goal}}` en vóór het eerste plaatje van een kaart: `2X` achter een naam zijn twee doelpunten, en `e.d.` is een eigen doelpunt bij de club die ervan profiteert.
  - De doelpunten van de thuisclub staan eerst, en binnen een club in de volgorde van de cel: zonder minuut is er geen andere volgorde.
  - Tekst vóór `{{goal}}` is geen doelpuntenmaker: de eerste rij heeft daar de naam van een club.
  - Tellen de doelpunten niet op tot de uitslag, of staat er iets wat de lezer niet kent, dan krijgt de wedstrijd geen doelpuntenlijst en een regel in het logboek.
- **Waarom:** de scorers zijn meer waard dan een lege lijst, en de minuut mag leeg zijn in `match_goals`.
- **Alternatieven:** de wedstrijd zonder doelpunten importeren (verliest de doelpuntenmakers die er wel zijn); een minuut raden (valse gegevens).
