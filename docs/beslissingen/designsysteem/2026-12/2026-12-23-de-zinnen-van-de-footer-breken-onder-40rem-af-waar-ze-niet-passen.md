# De zinnen van de footer breken onder 40rem af waar ze niet passen

- **Datum:** 23 december 2026
- **Besluit:** de twee regels tekst van de footer krijgen `white-space: nowrap` pas vanaf 40rem (#2493).
- **Waarom:** onder die breedte staat de tekst in de brede kolom en breekt hij alleen af als er geen plaats is.
  Een grens in een media query groeit niet mee met een grotere lettermaat van de pagina, dus de footer werd te breed.
- **Alternatieven:** een container query (vraagt een container om de footer heen); een hogere grens (schuift het probleem op).
