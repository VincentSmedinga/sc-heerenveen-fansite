# Het formulier van een wedstrijd werkt zonder JavaScript, met één veld voor de speler

- **Datum:** 1 november 2026
- **Besluit:** het formulier op `/beheer/wedstrijden/<nummer>` is een gewoon formulier dat de server beantwoordt (#272):
  - Een doelpunt toevoegen of weghalen is een knop van hetzelfde formulier (`knop=doelpunt-toevoegen` en `knop=doelpunt-weghalen-<n>`).
    De server geeft het formulier terug met de waarden bewaard en de focus op het nieuwe doelpunt, of op het doelpunt dat de plaats van het weggehaalde nam, of anders op de knop "Doelpunt toevoegen".
    Elke knop zegt welk doelpunt hij is ("Doelpunt 2 weghalen"), net als elk veld ("Minuut, doelpunt 2").
  - De eerste knop in het formulier is een verborgen "Opslaan", zodat de Enter-toets in een veld opslaat en nooit het eerste doelpunt weghaalt.
    De knop is niet bereikbaar met het toetsenbord en voor schermlezers verborgen.
  - Een doelpunt heeft een kant, de minuut met eventueel blessuretijd, een soort (gewoon, strafschop of eigen doelpunt) en één veld voor de speler: een speler van sc Heerenveen kies je uit de selectie van het seizoen (zo krijgt het doelpunt zijn `player_id`), en voor een speler van de tegenstander kies je "Andere speler" en schrijf je de naam.
    De kant is het team dat het doelpunt krijgt, ook bij een eigen doelpunt, zoals `match_goals.ours`.
    Welke speler uit de selectie komt, volgt uit kant en soort: een doelpunt van ons, of een eigen doelpunt van de tegenstander.
    Een veld dat bij dat doelpunt niet past, geeft een fout in plaats van stilzwijgend genegeerd te worden.
  - Elke fout staat bij het veld en in de foutenlijst bovenaan, en de doelpunten die samen de uitslag niet geven, staan als fout bij de kop "Doelpunten".
  - De aftrap is een datum en een tijd, of een datum en een tekst als de tijd nog niet bekend is (zoals "12-14 februari 2027"); beide samen is een fout.
  - "Invoer weghalen" is een eigen formulier met een eigen reden, onder het formulier.
- **Waarom:** het beheer werkt zonder JavaScript, zoals de artikelen, en een formulier met rijen die je toevoegt en weghaalt kan dat met een rondje naar de server.
  Eén speler-veld voorkomt dat een redacteur twee velden moet leren die elkaar uitsluiten.
- **Alternatieven:** een knop die met JavaScript een rij toevoegt (werkt niet zonder, en de focus is dan ons eigen werk); twee velden naast elkaar voor de speler (de redacteur moet weten welk veld bij welk doelpunt hoort); de Enter-toets laten zoals hij is (hij haalt het eerste doelpunt weg).
- **Later:** zie _De beheerschermen voor een wedstrijd zijn een tabel met een filter en een brede pagina met een zijbalk_ en _Het blok om op te slaan staat in de zijbalk en hoort bij het formulier met het attribuut `form`_.
  De knop voor een doelpunt heet nu "Weghalen doelpunt 2", de doelpunten zijn een tabel en geen kaart per doelpunt, en "Invoer weghalen" is een uitklapblok in de zijbalk.
  De rest blijft: een formulier dat zonder JavaScript werkt, de verborgen eerste knop, de focus en de ene speler.
- **Later:** zie _Wie een doelpunt maakte volgt uit het team en de soort, en het formulier vraagt één vorm_.
  Een veld dat niet past, geeft geen fout meer, en "Andere speler" is geen optie meer.
