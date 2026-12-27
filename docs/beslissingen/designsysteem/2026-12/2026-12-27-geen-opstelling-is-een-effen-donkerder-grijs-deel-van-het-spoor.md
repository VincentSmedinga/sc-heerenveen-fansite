# Geen opstelling is een effen donkerder grijs deel van het spoor

- **Datum:** 27 december 2026
- **Besluit:** in het spoor van `BarList` is "geen opstelling" een vlak over de hele hoogte in een nieuw, doorzichtig token, `--hf-colour-background-bar-unknown` (#2795).
  - In licht 24% zwart, in donker 24% wit.
  - Een browser zonder `light-dark()` of `color-mix()` krijgt grijs-300, donkerder dan het spoor (grijs-200).
- **Waarom:** de donkere streep onder in de balk oogde lelijk en druk.
- **Nadeel:** op het scherm verschilt het alleen in grijstint van niet gespeeld; zie de uitzondering in `docs/toegankelijkheid.md`.
- **Alternatieven:** grijs met stippen, een diagonale arcering, of de lijn van 2 pixels van eerst.
