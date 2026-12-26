# Spelers › Cijfers is drie themapagina's in de balk van Spelers, en er is geen pagina Cijfers

- **Datum:** 2 december 2026
- **Besluit:** Doelpunten, Speeltijd en Historie zijn elk een pagina onder Spelers, met een link in de balk van Spelers.
  Een pagina biedt alleen een keuze als elke kaart op die pagina haar volgt.
  - **Wat nu bestaat:** Doelpunten staat sinds #1886 op `/spelers/doelpunten`, `/spelers/doelpunten/<seizoen>` en `/spelers/doelpunten/alle`, naast Cijfers.
    De balk van Spelers heeft er nog geen link naar, en Cijfers verandert nog niet: dat doet #1890.
  - **Gereserveerd:** `doelpunten`, `speeltijd` en `historie` staan in `reservedPlayerSlugs`, zodat geen speler ze als naam krijgt en `/spelers/doelpunten` geen speler is.
- **Waarom:** één pagina mengde twee bereiken.
  Een seizoen van 2007/08 tot en met 2024/25 toonde drie kaarten, omdat alleen sommige seizoenen opstellingen hebben, en een seizoen met verslagen tot acht.
- **Alternatieven:** één pagina, opgeruimd; twee pagina's, een seizoen en alle seizoenen.
- **Later:** zie _Historie onder Spelers heet Selecties_ (26 december 2026): de derde pagina heet Selecties, en `selecties` is ook gereserveerd.
