# Een kop met een anker is zelf de link, met een ketting als pictogram

- **Datum:** 26 oktober 2026
- **Besluit:** een kop met een anker is een link naar zichzelf, met de tekst van de kop als naam en een pictogram van een schakel erachter.
  Het pictogram staat altijd op een aanraakscherm en verschijnt bij hover en focus waar een muis is.
  Het doel krijgt een rustige markering.
- **Waarom:** de naam van de link is de tekst van de kop, dus een schermlezer hoort waarheen hij gaat.
  Een pictogram dat alleen op hover verschijnt, is er niet voor wie geen muis heeft.
  De ketting is een teken dat ook niet-technische lezers kennen, anders dan een hekje.
  De markering laat de bezoeker die via de link komt zien welk deel is bedoeld.
- **Hoe:** `Heading` heeft de eigenschap `anchor` (alleen voor `h2` tot en met `h4`) en nieuwe pictogram `link`, zelf getekend zoals de andere.
  Met een muis (`@media (hover: hover)`) is het pictogram er bij hover en bij focus van het toetsenbord, en het houdt zijn plaats, zodat er niets verschuift.
  Op een aanraakscherm staat het altijd, in de kleur van secundaire tekst, en bij hover of focus in de kleur van links.
  Het blijft bij de laatste letter van het laatste woord, zodat het niet alleen op een regel komt en een lang woord toch kan afbreken.
  Het doel (`:target`) krijgt een pijl (`arrow-right`) aan de beginkant, in het midden van de opvulling van de kaart (zonder kaart in de marge van de pagina), in de kleur van de focus, zonder beweging; in forced colours heeft de pijl de kleur van het systeem.
  De projecteigenaar koos de pijl in plaats van een balk in de kleur van de accenten (26 oktober 2026), en de kleur van de focus omdat die al zegt waar je bent.
  `Card` zegt in `--hf-heading-gutter` hoe breed die opvulling is.
  De pijl staat in de opmaak, niet in de stijl, want een stijl kan geen pictogram tekenen zonder een verzoek om een afbeelding, en de regels van de site staan dat niet toe.
  Bij het afdrukken valt het pictogram weg.
- **Alternatieven:** een hekje (`#`) achter de kop (bekend bij technische lezers, minder bij supporters); een pictogram in de marge links van de kop (past niet in een kaart met opvulling en komt buiten het scherm op een telefoon); een aparte link met de tekst "Link naar dit kopje" (extra tekst bij elke kop, die een schermlezer steeds opnieuw voorleest).
