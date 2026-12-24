# `CardColumns` heeft de optie `columns`, met drie kolommen vanaf 52 rem

- **Datum:** 24 november 2026
- **Besluit:** `CardColumns` krijgt de optie `columns` met de waarden `2` en `3`, standaard `2` (#1627).
  Met `3` staan de kaarten in drie even brede kolommen vanaf 52 rem, in twee vanaf 28 rem en daaronder in één, gemeten aan de plaats waarin ze staan.
  - **Alleen die twee waarden:** een vrij aantal of `auto-fit` is niet gekozen, want dat zou de pagina's veranderen die `CardColumns` al gebruiken.
  - **De volgorde:** per rij van links naar rechts, en de volgorde in de code is de volgorde van lezen en van de toets Tab.
    Grid lanes (`display: grid-lanes`, achter `@supports`) geldt ook voor drie kolommen.
  - **Een eigen story:** `DrieKolommen`, met kaarten van verschillende hoogte.
- **Waarom:** een lange pagina met veel kaarten laat in drie kolommen meer in beeld dan in twee.
- **Alternatieven:** de kolommen van boven naar beneden vullen (de volgorde van lezen volgt dan niet het scherm); een eigen onderdeel voor drie kolommen.
- **Later:** dit vult _`CardColumns` zet kaarten in een raster met paren, en grid lanes maakt het beter_ aan: er zijn nu twee of drie kolommen.
- **Later:** sinds 25 november 2026 kan één kaart de eerste kolom voor zich krijgen (zie _`CardColumns` geeft met `lead` één kaart een eigen kolom_).
