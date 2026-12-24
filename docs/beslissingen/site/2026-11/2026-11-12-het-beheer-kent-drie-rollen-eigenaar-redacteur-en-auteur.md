# Het beheer kent drie rollen: eigenaar, redacteur en auteur

- **Datum:** 12 november 2026
- **Besluit:** `owner` (eigenaar), `editor` (redacteur) en `author` (auteur), in `admin_users.role` (#1156).
  De rollen `beheerder` en `moderator` gaan op in redacteur: migratie `0072_manage_admin_accounts` zet elk bestaand account op `editor`.
  De eigenaar beheert de accounts; een redacteur mag verder alles; een auteur schrijft alleen zijn eigen artikelen (`created_by`) en publiceert niet en haalt niets offline.
  - **Waar het staat:** `editorRoles` in het schema is de eigenaar en de redacteur; elke pagina en actie vraagt die, behalve de artikelen, de startpagina, Mijn account en uitloggen, die elke rol toelaten.
    `src/beheer/routes.test.ts` controleert per bestand welke rollen `requireRole` noemt.
  - **De artikelen:** een auteur krijgt "niet gevonden" voor een artikel van een ander, ook in het voorbeeld en de versies, en `saveArticle` slaat een artikel van een ander niet op.
    Een verzoek om te publiceren of in te trekken van een auteur geeft "niet gevonden", ook als hij het zelf maakt.
    Een auteur mag een artikel van hem dat al op de site staat wel bewerken, zoals het issue zegt; die wijziging staat er meteen.
  - **Het menu:** `src/beheer/screens.ts` schrijft de rollen uit in plaats van ze uit het schema te halen, omdat de balk in de browser draait; een test houdt ze gelijk.
- **Waarom:** het beheer heeft een handvol mensen, en een aparte rol voor moderatie levert weinig op.
  Een auteur voor nieuws en columns is wat #40 vraagt, en publiceren door een tweede persoon past bij de controlestap daar.
- **Alternatieven:** de twee bestaande rollen houden en er eigenaar boven zetten; een auteur zelf laten publiceren; een auteur zijn gepubliceerde artikel niet meer laten bewerken.
- **Later:** zie _Een auteur publiceert en trekt zijn eigen artikelen in_ (12 november 2026): een auteur publiceert en trekt nu zijn eigen artikelen in; een artikel van een ander blijft voor hem "niet gevonden".
