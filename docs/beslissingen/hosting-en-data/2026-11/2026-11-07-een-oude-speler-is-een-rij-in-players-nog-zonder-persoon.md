# Een oude speler is een rij in `players`, nog zonder persoon

- **Datum:** 7 november 2026
- **Besluit:** voor elke speler van ons die in een doelpunt, een assist (met een code) of een opstelling van de oude wedstrijden voorkomt, zoekt of maakt de import één rij in `players` voor het seizoen van de wedstrijd (#878).
  De sleutel is seizoen en naam.
  De rij heeft de bron `verslag`, `in_squad` waar en `left_squad_at` leeg (zoals een afgelopen seizoen bij `import-past-squad`), en geen rugnummer, positie, `wikipedia_page` en `person_id`.
  Het koppelen aan een persoon (een Wikipedia-titel, met de geboortedatum uit de oude tabel `speler` om spelers met dezelfde naam uit elkaar te houden) is een apart issue na dit werk.
  - **De naam** is voornaam, tussenvoegsel en achternaam uit het bestand, met enkele spaties.
    `search_term` is tussenvoegsel plus achternaam (`van Aken`), zoals bij Wikipedia.
  - **Een rij die er al is** voor dat seizoen en die naam (zonder accenten en hoofdletters), van welke bron ook, wordt gebruikt zoals ze is.
    De stap wijzigt nooit een bestaande rij, dus een speler uit de selectie van Wikipedia houdt zijn positie, rugnummer en pagina.
  - **Een code zonder rij in de oude tabel `speler`** in de vorm `voornaam.achternaam` (`ivan.tzvekov`) wordt een speler met de naam uit de code (`Ivan Tzvekov`) en staat als regel in het logboek, voor het controleverslag (#880).
  - **Een code met een spatie** (`X. Alberts`) is de naam van een speler van de tegenstander, die de oude redactie in het veld voor de code typte.
    Zo iemand krijgt geen rij.
  - **Een assist met een gewone naam** (`Dennis de Nooijer`) maakt in deze stap geen speler: het bestand zegt niet of het een speler van ons of van de tegenstander is.
    Dat doet #879 met de opstellingen.
    De kaarten maken ook geen spelers, want elke speler met een kaart staat in een opstelling en de coach is geen speler.
- **Waarom:** doelpunten, kaarten en minuten hangen dan aan een speler van ons, terwijl `persons` een echte Wikipedia-pagina vraagt (`wikipedia_page` is verplicht en uniek).
  De stap maakt 427 rijen voor 17 seizoenen.
  - **Later:** de stap `personen` koppelt die rijen sinds 9 november 2026 aan een persoon, maar zonder geboortedatum uit de oude tabel; zie _De spelers van de oude fansite worden alleen bij zekerheid personen_ in `importer/`.
- **Alternatieven:** alleen namen (niets over eigen spelers uit 1990 tot 2007 is dan per speler te tellen); `persons` met een verzonnen titel.
- **Later:** de opgeslagen bron `verslag` heet sinds 30 december 2026 `wedstrijdgegevens` (#2940).
  Zie _Ook opgeslagen waarden die niemand ziet, krijgen de nieuwe naam_.
