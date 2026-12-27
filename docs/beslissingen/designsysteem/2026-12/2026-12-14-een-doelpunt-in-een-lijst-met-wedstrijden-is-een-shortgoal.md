# Een doelpunt in een lijst met wedstrijden is een `ShortGoal`

- **Datum:** 14 december 2026
- **Besluit:** het designsysteem heeft `ShortGoal`: de minuut met blessuretijd, de stand erna en "str.", met de woorden voor een schermlezer (#2099).
  De tabel met doelpuntenmakers, "Tegen ons" en de wedstrijden onder Matchwinnaars gebruiken hem.
  `hasShortGoal` zegt of er iets over een doelpunt te zeggen is.
  Wanneer een stand zeker is, rekent de site uit (`toldGoals` in `apps/site/src/scorer-matches.ts`).
  De tweede regel zelf blijft van wie hem tekent: de tabel in het designsysteem, de site met `MetaLine`.
- **Waarom:** de regels voor een doelpunt stonden op twee plekken en zouden op een derde komen.
  De tabel is deel van het designsysteem en kan niets uit de site gebruiken, dus het gedeelde deel staat in het designsysteem.
- **Alternatieven:** `TopScorersTable` ook de lijst op de spelerspagina laten tekenen (dan hoort bij een doelpunt een hele tabel); de regels twee keer schrijven; ook de tweede regel in het designsysteem zetten (een groter onderdeel dan dit issue vraagt).
- **Later:** zie _Onder een wedstrijd blijven alleen een pictogram en wat erop volgt bij elkaar_: in `TopScorersTable` mag een `ShortGoal` afbreken.
  De rest blijft gelden.
