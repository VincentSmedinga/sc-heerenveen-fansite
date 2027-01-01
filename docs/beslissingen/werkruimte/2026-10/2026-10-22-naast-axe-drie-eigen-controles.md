# Naast axe drie eigen controles

- **Datum:** 22 oktober 2026
- **Besluit:** de test controleert per pagina ook precies één `h1`, `lang="nl"` en geen horizontaal scrollen bij 320 pixels breed.
  Een test met pagina's die een fout hebben, zoals een link zonder naam, laat zien dat de controle die fout vangt.
- **Waarom:** axe ziet die punten niet of maar half.
  Het ziet of er een `lang` is, niet of die `nl` is, en het meet niet of de pagina bij 400% zoom past.
  Elke controle is een paar regels.
- **Alternatieven:** alleen axe, en de rest aan de checklist laten.
  Of ook de bediening met het toetsenbord en de volgorde van de focus; die zijn lastig betrouwbaar te automatiseren en blijven bij #25.

**Later:** sinds 1 januari 2027 toetst een eigen test per openbare pagina met Tab of elke link en knop te bereiken is en een focusrand heeft ([Een test drukt op elke openbare pagina op Tab](../../werkwijze/2027-01/2027-01-01-een-test-drukt-op-elke-openbare-pagina-op-tab.md)).
De volgorde van de focus blijft handwerk.
