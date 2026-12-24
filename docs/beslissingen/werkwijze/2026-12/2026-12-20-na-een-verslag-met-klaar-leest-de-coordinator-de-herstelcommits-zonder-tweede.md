# Na een verslag met "klaar" leest de Coordinator de herstelcommits, zonder tweede ronde

- **Datum:** 20 december 2026
- **Besluit:** een tweede ronde komt er als het eerste verslag "niet klaar" zegt (#2247).
  Na "klaar" komt er alleen een als latere commits meer doen dan bevindingen uit het verslag herstellen.
  - Zegt het verslag "klaar" en herstelt de Builder toch een kleine bevinding, dan noemt de Builder in een reactie welke commit welke bevinding herstelt.
  - De Coordinator leest de commits na de beoordeelde commit.
    Herstellen ze alleen bevindingen uit het verslag en is elke controle geslaagd, dan voegt de Coordinator samen, met `--match-head-commit` op de commit die de Coordinator las.
  - Doen de commits meer, zoals een andere opmaak, dan komt er eerst een nieuwe ronde.
  - De grens van twee rondes blijft.
- **Waarom:** de goedkeuring geldt voor de beoordeelde commit, en zo ziet toch iemand wat daarna kwam.
- **Alternatieven:** kleine bevindingen niet meer herstellen; na elke push opnieuw beoordelen.
