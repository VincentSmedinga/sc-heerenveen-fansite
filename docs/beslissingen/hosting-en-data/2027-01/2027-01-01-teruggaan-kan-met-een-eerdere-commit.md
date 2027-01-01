# Teruggaan kan met een eerdere commit van `main`

- **Datum:** 1 januari 2027
- **Besluit:** _Production_ start met de hand ook voor een eerdere commit die door de controles kwam, zolang er geen migratie tussen zit.
- **Waarom:** een revert duurt met CI en acceptatie ongeveer een kwartier, terwijl productie stuk is.
- **Alternatieven:** alleen een revert op `main`.
