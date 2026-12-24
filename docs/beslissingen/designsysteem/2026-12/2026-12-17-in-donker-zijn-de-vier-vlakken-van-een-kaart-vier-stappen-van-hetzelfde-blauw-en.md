# In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw, en alleen de kleuren veranderen

- **Datum:** 17 december 2026
- **Besluit:** in donker is zacht een stap tussen de pagina (blauw-950) en wit (blauw-900), wit blijft blauw-900, sterk blijft blauw-800 en warm wordt blauw-700 (#980).
  - Zacht is een `color-mix()` van blauw-950 en blauw-900, half om half, en geen nieuwe stap in de schaal van blauw.
  - De rand van warm wordt blauw-500 en de donkerder lijn blauw-400.
  - De rand om de lijn van een staafgrafiek wordt blauw-700, de kleur van het warme vlak.
  - Een bezochte kop of titel is in donker grijs-300.
  - Een verlies in een grafiek neemt in donker 75% van zijn kleur (was 70%), want 70% haalt op het warme vlak 2,93:1 en 75% haalt 3,17:1.
    Een winst, een gelijkspel en een telling houden hun sterkte.
  - De knop van de schakelaar krijgt een eigen rolrand, `--hf-colour-border-segmented`: in licht die van een invoerveld, in donker blauw-300 (was blauw-400).
    Op de baan op het warme vlak haalt blauw-400 2,42:1 en blauw-300 3,63:1.
    De rand van een invoerveld blijft blauw-400.
  - De regels van 1 november 2026 over welk vlak een kaart krijgt blijven, en licht verandert niet.
- **Waarom:** met vier verschillende vlakken in donker gelden de regels 1 tot en met 4 daar ook, en hoeft de betekenis niet meer alleen uit de plaats en de kop te komen.
  Eén kleurfamilie houdt de pagina rustig, en "belangrijker is lichter" is te onthouden.
  De stappen tegen de pagina zijn 1,07:1 (zacht), 1,16:1 (wit), 1,47:1 (sterk) en 1,95:1 (warm), en tussen buren minstens 1,08:1.
  Grijs-400 haalt op het warme vlak maar 3,68:1 voor een bezochte kop, grijs-300 haalt 5,60:1, en 6:1 en meer op de andere drie.
  De cijfers per vlak staan in de contrasttabellen van Tokens/Kleur en in `colour.css`.
- **Aangevuld:** de projecteigenaar koos op 17 december 2026 voor deze twee aanpassingen, nadat twee bestaande tests op het warme vlak in donker onder de 3:1 kwamen.
  Geen van beide combinaties staat nu op een pagina; de tests meten elk vlak.
- **Nadeel:** zacht ligt bijna op de pagina (1,07:1), dus zijn rand (blauw-700, 1,82:1 tegen de vulling) draagt die kaart.
  De zachte knop op een warm vlak heeft dezelfde vulling als het vlak; zijn rand (blauw-400, 3,13:1) en zijn tekst laten hem zien.
  Op een zacht vlak is een van de twee strepen van het veld van de opstelling gelijk aan het vlak, en de omlijning van het veld draagt het veld.
- **Gevolg:** wat in donker van blauw-800 of blauw-900 van een kaart afhing, is gemeten en blijft zoals het was: de gemarkeerde rij, de vlakken en het spoor van een staafgrafiek, het spoor en de duim van de schakelaar, het veld van de opstelling en de grondlijn.
  Het hulpmiddel `role()` van de tests leest een `color-mix()` in de donkere waarde van een rol.
- **Alternatieven:** drie vlakken, zacht gelijk aan wit (de vier betekenissen vallen dan in donker op drie).
  De vlakken uit elkaar halen met randen en een rand bovenaan in plaats van met kleur (meer lijnen op elke kaart).
  Staal en zand als tweede kleurfamilie (een tweede tint die op een blauwe pagina valt).
  Ook de regels van 1 november 2026 veranderen (de betekenis van de vlakken klopt, alleen de kleuren zijn het probleem).
  Zacht in de kleur van de pagina, met alleen een rand (de kaart valt dan minder op; de terugval als de gekozen stap te zwak blijkt).
  Een nieuwe stap in de schaal van blauw voor zacht (de schaal krijgt dan een stap die de andere schalen niet hebben; een `color-mix()` is er al voor de strepen van het veld).
