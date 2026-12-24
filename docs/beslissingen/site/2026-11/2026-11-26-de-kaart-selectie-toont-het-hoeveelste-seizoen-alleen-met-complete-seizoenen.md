# De kaart Selectie toont het hoeveelste seizoen alleen met complete seizoenen

- **Datum:** 26 november 2026
- **Besluit:** achter de naam van een speler staat "Ne seizoen", zoals "3e seizoen" (#811).
  Dat staat er alleen als elk seizoen in `squad_completeness` het niveau `compleet` heeft, vanaf het seizoen vóór de eerste van de speler tot en met het getoonde.
  Ook een seizoen ertussen zonder de speler moet compleet zijn.
  De markering van de redactie (#1675) telt mee.
  De regel staat in `squadSeasonNumber` in `packages/db`.
- **Waarom:** een lijst die `bijna` compleet is, kan iemand uit de selectie missen, en dan is "1e seizoen" onwaar.
  Het gevolg is dat een seizoen vaak niets toont tot de redactie eerdere seizoenen markeert.
- **Alternatieven:** ook `bijna` laten tellen.
  Alleen het getoonde en het vorige seizoen toetsen (vanaf "2e seizoen" kan het getal te laag zijn).
  Altijd tellen.
