# Acceptatie is voorlopig de leidende omgeving voor wat de redactie invult

- **Datum:** 10 november 2026
- **Besluit:** wat het beheer op acceptatie invult, komt in productie doordat productie eenmalig start met de database van acceptatie.
  Er komt dus geen lijst in de repository voor wat de redactie invult, en geen uitvoer om over te nemen.
  Het besluit geldt voor #1051, #1052 en #1053; de overdracht zelf hoort bij de lancering (#33).
- **Waarom:** de redactie vult de linies en landen één keer in, op de omgeving die er nu is.
- **Alternatieven:** lijsten in de repository (`personLines` en een lijst voor landen) waar elke omgeving ze uit leest.
  Op productie opnieuw invullen.
- **Later:** zie _De linie van een speler is een uitzondering op acceptatie als leidende omgeving_ (5 december 2026).
  De linie staat sinds #1941 met de hand in `personLines` in de repository; voor al het andere blijft dit gelden.
