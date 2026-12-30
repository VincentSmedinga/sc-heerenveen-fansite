# Een pagina met iets breeds heeft kolommen van 43,5 en 18,5 rem vanaf 66 rem

- **Datum:** 23 december 2026
- **Besluit:** `Page.Main` krijgt `columns="wide-main"`: een hoofdkolom van 43,5 rem en een zijkolom van 18,5 rem, met 2 rem ertussen (#2453).
  Die staan pas naast elkaar vanaf 66 rem.
  Van 52 tot 66 rem is het één kolom van hoogstens 43,5 rem, links onder het logo.
- **Waarom:** het liggende veld heeft een kaart van 40 rem of meer nodig.
  Met de grens van 52 rem staat het naast een zijkolom rechtop en is het ongeveer 550 pixels breed.
- **Alternatieven:** de bestaande `side` van 38 en 24 rem; eigen CSS in de site.
- **Later:** zie _De wedstrijdpagina vult op een middelbreed scherm de hele breedte_ (30 december 2026): van 52 tot 66 rem vult de ene kolom op een scherm de hele breedte; de kolommen vanaf 66 rem blijven.
