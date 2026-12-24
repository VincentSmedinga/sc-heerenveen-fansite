# Een achternaam die vooraan staat, krijgt een hoofdletter

- **Datum:** 28 november 2026
- **Besluit:** zonder voornaam of beginletter begint de getoonde naam met een hoofdletter, ook bij een buitenlands voorvoegsel.
  De opgeslagen naam verandert niet.
- **Waarom:** zo schrijf je het in het Nederlands, en één regel voor alle voorvoegsels is voorspelbaar.
- **Hoe:** de regel staat op één plek, `capitaliseName` in `packages/shared/src/player-name.ts`.
  Een naam die met een apostrof begint, zoals "’t Hart", blijft zo.
  Een query voor bezoekers gebruikt `nameInFront` in `packages/db/src/shown-name.ts`; het beheer en de importer tonen en koppelen de naam zoals hij is opgeslagen.
  Lijsten op achternaam, zoals "Aken, Joost van", splitsen de opgeslagen naam (`splitStoredName`).
- **Alternatieven:** alleen Nederlandse voorvoegsels; alleen in de doelpuntenregel, zoals eerder.
