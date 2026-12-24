# Een pagina kan breed zijn, met een hoofdkolom van 58 rem en de zijbalk van 24 rem

- **Datum:** 2 november 2026
- **Besluit:** een pagina kiest zelf voor een brede variant met `wide` op `Page.Main`.
  De pagina is dan 84 rem breed: een hoofdkolom van 58 rem, 2 rem ruimte en de gewone zijbalk van 24 rem.
  Alleen de pagina's die het kiezen veranderen; elke andere pagina van de site en het beheer houdt 64 rem.
  Op een telefoon is er geen verschil met een gewone pagina.
  De kop, het menu en de voet blijven in de kolom van 64 rem.
- **Waarom:** de beheerschermen voor een wedstrijd (#592) hebben een tabel met invoervelden voor de doelpunten.
  Zes velden en een knop naast elkaar passen niet in een hoofdkolom van 38 rem, en onder elkaar vult één doelpunt een heel scherm.
  58 rem is breed genoeg voor de tabel zonder dat hij opzij schuift, en de zijbalk van 24 rem blijft zoals op elke pagina.
  Het is `Page.Main` die het zegt, zoals bij `wide` en `narrow` op `Page.Sidebar`, zodat een pagina het kan kiezen zonder de `Page.Body` te bezitten, die de indeling van de site tekent.
- **Hoe:** de tokens zijn `--hf-content-max-width-wide` (58 rem) en `--hf-page-max-width-wide` (84 rem) in `layout.css`.
  Vanaf 52 rem heeft `Page.Body` twee sporen, `minmax(24rem, 58rem)` en `minmax(16rem, 24rem)`, die meekrimpen tot 86 rem (84 rem plus 1 rem marge aan beide kanten) en onder die breedte net zo als bij andere pagina's.
  `Page.Body` rekent de ruimte aan de zijkanten uit de bredere kolom (`--hf-page-inset`), zodat de sporen gecentreerd staan.
  Een formulier met een `InputTable` is zo breed als zijn ouder, want `Form` hield het op 30 rem.
- **Nadeel:** de kop, het menu en de voet staan in een kolom van 64 rem, dus op een scherm breder dan 84 rem staat de brede pagina aan beide kanten 10 rem buiten de lijn van het logo.
  Een pagina die dat wil rechttrekken, vraagt een eigen beslissing: de hang van het schild en de grens van 66 rem in het menu staan nu als vast getal in de CSS.
- **Alternatieven:** de hele site breder maken; dat raakt elke pagina, en de regels van de tekstpagina's worden dan te lang.
  Een eigen tweede `Page.Body` voor het beheer; dat zet de indeling twee keer in de code, en de pagina's van het beheer gebruiken de indeling van de site.
  De kop, het menu en de voet ook breder maken; dat raakt de hang van het schild en het menu, en de projecteigenaar vroeg er niet om.
  `wide` op `Page.Sidebar` hergebruiken; dat betekent al "een zijbalk even breed als de hoofdkolom".
- **Later:** zie _De oude opbouw van een pagina is weg_ (#1182): de brede variant is weg en elke pagina is 64 rem breed.
