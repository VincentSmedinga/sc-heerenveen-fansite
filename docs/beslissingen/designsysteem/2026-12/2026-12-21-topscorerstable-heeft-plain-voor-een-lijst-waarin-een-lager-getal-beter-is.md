# `TopScorersTable` heeft `plain` voor een lijst waarin een lager getal beter is

- **Datum:** 21 december 2026
- **Besluit:** `TopScorersTable` heeft `plain`: één kolom met cijfers zonder balk en zonder vette kolom (#2292).
  De kaart Minuten per doelpunt op Speeltijd gebruikt hem.
  - **Geen balk:** een balk wordt langer bij een groter getal, en bij minuten per doelpunt is een groter getal slechter.
    Een omgekeerde balk is moeilijk uit te leggen, dus de plaats en het getal zeggen alles.
  - **Geen vette kolom:** de kolom is de enige, en zonder balk heeft vet niets om bij te horen.
    De kop en de legenda zeggen "minuten per doelpunt" voor een schermlezer en voor het oog.
  - **De tekst:** de rij toont `text` (het getal met een punt bij duizendtallen); `goals` is het getal zelf, waarop de pagina de plaatsen zet.
  - Zonder `plain` is de tabel zoals hij was.
- **Waarom:** het is de kleinste wijziging aan een onderdeel dat al tabellen zonder balk kent (`secondFigure` en `thirdFigure`), en de eerste lijst waarin de beste bovenaan staat met het laagste getal.
- **Alternatieven:** een omgekeerde balk (de beste de langste balk, maar de lengte betekent dan iets anders dan het getal); een nieuw onderdeel (twee tabellen die hetzelfde doen); `DataTable` met plekken (een andere look dan de lijsten ernaast).
- **Later:** zie _`TopScorersTable` sorteert op doelpunten en minuten per doelpunt_ (23 december 2026): `plain` is weg, want de kaart die hem gebruikte vervalt.
