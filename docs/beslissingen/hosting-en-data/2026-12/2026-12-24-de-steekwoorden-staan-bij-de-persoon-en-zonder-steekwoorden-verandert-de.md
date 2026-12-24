# De steekwoorden staan bij de persoon, en zonder steekwoorden verandert de vingerafdruk niet

- **Datum:** 24 december 2026
- **Besluit:** de steekwoorden staan in `persons.biography_hints`, met `NULL` voor niets (#2507).
  - Geen import vult of wist de kolom, en bij het samenvoegen van twee personen blijven de regels van beide, die van de blijvende persoon eerst.
  - Ze komen mee in de kopie van acceptatie, zoals de rest van `persons`.
  - `introductions facts` toont ze naast het feitenblad, en `introductions hinted` noemt de spelers met steekwoorden en zonder tekst.
  - De `factsHash` neemt ze alleen mee als ze er zijn.
  - De migratie `0145_add_person_biography_hints` is herhaalbaar: `ADD COLUMN IF NOT EXISTS`.
    Terugdraaien op de host: `ALTER TABLE persons DROP COLUMN biography_hints`, alleen samen met de code van daarvoor; de steekwoorden zijn dan weg.
- **Waarom:** een steekwoord hoort bij de persoon in elk seizoen.
  De teksten die er al zijn, houden zo hun vingerafdruk, en alleen een nieuw of gewijzigd steekwoord vraagt een verversing.
- **Alternatieven:** een eigen tabel met een rij per steekwoord (meer code voor wat alleen als tekst wordt gelezen); de steekwoorden in het feitenblad zelf (de controle zou dan elke naam en elk getal eruit goedkeuren).
