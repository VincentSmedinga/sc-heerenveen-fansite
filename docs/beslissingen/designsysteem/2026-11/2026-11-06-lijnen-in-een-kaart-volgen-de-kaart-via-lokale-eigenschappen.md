# Lijnen in een kaart volgen de kaart via lokale eigenschappen

- **Datum:** 6 november 2026
- **Besluit:** elk vlak van `Card` zet `--hf-card-line` (de randkleur van het vlak), `--hf-card-line-strong` (een stap donkerder) en `--hf-card-line-graphic` (3:1 voor assen en pijlen), elk uit een kleurtoken met een waarde voor licht en donker.
  Onderdelen gebruiken ze als `var(--hf-card-line, <de huidige kleur>)`, dus buiten een kaart verandert er niets.
  Het transparante vlak zet ze niet.
  - **Volgen `--hf-card-line`:** de scheiding tussen rijen en de `hr` (`base/table.css`, `base/elements.css`), `record-table`, `input-table`, `news-item`, `discussion-item`, `match`, `short-match`, de hulplijnen en de ring zonder waarden van `bar-chart` en `donut-chart`.
  - **Volgen `--hf-card-line-strong`:** `Disclosure`, `Notice`, het formulier voor een link in de editor en `fieldset`.
  - **Volgen `--hf-card-line-graphic`:** de grond van `bar-chart`, de geleider van `donut-chart`, de pijlen van `breadcrumb` en de balk van een `blockquote`.
    **Later:** `Breadcrumb` is weg (#1142), dus de pijlen van `breadcrumb` zijn er niet meer.
  - **Blijven vast:** de randen van invoervelden, selects en tekstvakken (`--hf-colour-border-input`), de focusrand, de randen van de zachte knop en van een Tag met nadruk, de foutmeldingen, de balk van de huidige rij in `standings-table`, `pre` en `code`, de gegevens van grafieken (balken, lijn, schijven en hun omlijning), onderstrepingen en opsommingstekens.
  - **Kleur:** de reeks zand krijgt de stappen 400 en 500 (even licht als grijs 400 en 500).
    Rollen: `line-darker-surface[-strong|-soft|-warm]` en `line-graphic-surface[-strong|-soft|-warm]`.
    De grafische lijn haalt 3:1 tegen zijn vlak: wit 4,19 (licht) en 6,21 (donker), sterk 3,46 en 4,89, zacht 3,85 en 6,21, warm 3,47 en 4,89.
- **Waarom:** de lijnen in een warme kaart waren blauw of bijna onzichtbaar (rijscheidingen 1,09:1).
  Een eigenschap op het vlak houdt het binnen de kaart: een onderdeel buiten een kaart verandert niet, en een nieuw vlak hoeft alleen drie eigenschappen te zetten.
- **Alternatieven:** `--hf-colour-border-default` per vlak herdefiniëren (niet ingekapseld, en raakt ook onderdelen buiten kaarten); één waarde voor alle lijnen (rijscheidingen en omlijstingen willen niet dezelfde kracht); de lijnen van velden ook laten volgen (die moeten 3:1 halen en zijn geen versiering).
