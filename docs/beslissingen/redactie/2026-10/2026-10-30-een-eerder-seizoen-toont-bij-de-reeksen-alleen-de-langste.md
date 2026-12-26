# Een eerder seizoen toont bij de reeksen alleen de langste

- **Datum:** 30 oktober 2026
- **Besluit:** de kaart Reeksen van een afgelopen seizoen heeft geen kolom "Nu", alleen "Langste".
  Het lopende seizoen houdt beide.
  Het bijschrift en de zin zonder wedstrijden noemen in een afgelopen seizoen het seizoen ("in 2025/26") en niet "dit seizoen".
  Een afgelopen seizoen heeft ook geen blok met de laatste vijf wedstrijden (de letters en de korte regels): ze zijn aan het eind van een seizoen niet bijzonderder dan vijf andere.
  Het lopende seizoen houdt dat blok, met iets meer ruimte onder de rij met letters: een lijst direct onder een `MarkRow` begint een rem lager (`mark-row.css`), zoals een alinea, en niet een halve rem.
  De kaart weet het uit `season`, dat alleen een afgelopen seizoen heeft; `streaksOf` verandert niet.
- **Waarom:** de reeks waarmee een afgelopen seizoen eindigde verandert niet meer en zegt weinig.
  De langste reeks is wat de moeite waard blijft.
- **Alternatieven:** de laatste vijf wedstrijden in een afgelopen seizoen laten staan (ze zeggen over dat seizoen niets bijzonders).
  De kolom hernoemen naar "Aan het eind" (houdt een getal dat nauwelijks informatie geeft).
  De kolom laten staan (verwarrend: "Nu" in een seizoen van vorig jaar).
- **Later:** zie _Onderdelen en formulieren zetten geen verticale witruimte naar buiten_ in `designsysteem/` (3 november 2026).
  De regel in `mark-row.css` voor een lijst direct onder een `MarkRow` is weg; de stroom zet de gemiddelde ruimte onder de rij, en dat is dezelfde ruimte.
- **Later:** zie _De laatste vijf wedstrijden staan niet meer in Reeksen_ (26 december 2026, #2701): geen seizoen heeft dat blok nog.
