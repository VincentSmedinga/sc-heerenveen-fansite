# In een smal lang hoofdmenu gaat het forum naar een eigen regel

- **Datum:** 30 december 2026
- **Besluit:** is een hoofdmenu met de knop "Meer" smaller dan 14 rem, dan staat de link naar het forum op een eigen regel, rechts (#2962).
  De balk met subpagina's komt daar onder.
- **Waarom:** op een telefoon met tekst op 175% en 200% lag "Meer" over "Forum".
  De knop beslaat in het raster ook de kolom van het forum, zodat zijn breedte geen ruimte vrijhoudt.
- **Hoe:** een container query in `navigation.css`.
  14 rem is iets ruimer dan nodig, zodat ook de vette huidige pagina past.
- **Alternatieven:** de knop een eigen kolom geven (dan is er nog steeds te weinig ruimte, en de rij kan niet omlopen); kleinere letters.
