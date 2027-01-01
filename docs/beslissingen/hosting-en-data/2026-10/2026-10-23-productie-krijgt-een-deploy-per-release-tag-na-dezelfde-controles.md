# Productie krijgt een deploy per release-tag, na dezelfde controles als acceptatie

- **Datum:** 23 oktober 2026
- **Besluit:** één deploy per release-tag, naar een eigen GitHub-omgeving, na dezelfde controles als acceptatie.
- **Waarom:** de eigenaar keurt een versie goed door de release-pull request samen te voegen.
  De tag maakt daar een onveranderlijke versie van (zie _Eén tak: main is acceptatie, productie krijgt een release-tag_).
- **Alternatieven:** productie deployen vanaf `main`; dan is er geen goedkeuring tussen acceptatie en productie.
- **Later:** sinds 1 januari 2027 is er geen goedkeuring tussen acceptatie en productie en geen deploy per tag (zie _Wat op `main` door de controles komt, gaat vanzelf naar productie_).
  De controles en stappen van de deploy zijn dezelfde.
