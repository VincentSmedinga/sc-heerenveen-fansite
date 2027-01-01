# Wat op `main` door de controles komt, gaat vanzelf naar productie

- **Datum:** 1 januari 2027
- **Besluit:** een commit van `main` gaat zonder handeling naar productie, na een geslaagde deploy van acceptatie én een geslaagde CI op `main`.
- **Waarom:** een afgeronde wijziging hoort meteen live te zijn, en er is niemand anders die op acceptatie goedkeurt.
  CI hoort erbij omdat zij naast acceptatie draait en bij een achterlopende branch de enige volledige test van het resultaat is.
- **Alternatieven:** met één klik goedkeuren, of per release-tag zoals tot nu toe.
