# De korte wedstrijdregel is een eigen onderdeel, `ShortMatch`, naast `Match`

- **Datum:** 12 december 2026
- **Besluit:** `ShortMatch` toont een gespeelde wedstrijd in één regel, zoals "Excelsior thuis 2–0" of "Ajax uit 4–4", voor een plek waar `Match` te groot is, zoals een cel van een tabel.
  - **Inhoud:** de tegenstander, "thuis" of "uit" en de uitslag.
    De uitslag staat in de volgorde van de clubs, de thuisclub eerst: bij een uitwedstrijd begint hij met de doelpunten van de tegenstander, zoals bij `Match`.
  - **Kleur:** de uitslag is vet en heeft de kleur van de uitkomst voor sc Heerenveen (`--hf-colour-outcome-win`, `-loss` en `-draw`, uit `outcomeOf`), zonder badge.
    Een schermlezer hoort de uitslag als "2 tegen 0" en daarna de uitkomst in woorden: de kleur is nooit het enige teken.
  - **Link:** met `href` is de hele regel de link, zoals bij `Match`: de tegenstander in de kleur van een link, de uitslag in de kleur van de uitkomst.
  - **Alleen gespeeld:** geen onderdeel voor een wedstrijd zonder uitslag; die blijft bij `Match`.
  - **Niet de `ShortMatch` van toen** (aangevuld 13 december 2026, #2035): op 14 november 2026 verviel een onderdeel met dezelfde naam (zie _Overal een `Match`, en `ShortMatch` vervalt_ in `site/`).
    Dit onderdeel heeft geen datum, kent alleen gespeelde wedstrijden en is bedoeld voor een tabelcel.
    Voor een lijst met wedstrijden blijft `Match` de keuze.
  - **Geen koppelteken:** een clubnaam krijgt `hyphens: manual` (#1960).
- **Waarom:** de uitgeklapte rij van een speler op de kaart Doelpuntenmakers toont de wedstrijden waarin hij scoorde, en dat is een tabelcel met weinig ruimte.
  Dezelfde korte regel past overal waar de volledige wedstrijd te veel is.
- **Alternatieven:** een `Match` met een prop `compact` (de hele wedstrijd heeft dan twee heel verschillende vormen); een badge met de uitslag (zwaarder, en de kleur zou dan achter een vlak staan).
- **Later:** zie _De wedstrijden onder een doelpuntenmaker zijn een lijst met lijnen, geen tabel_ (13 december 2026, #2087): onder een doelpuntenmaker staat de `ShortMatch` niet meer in een tabelcel maar in een item van een lijst.
- **Later:** zie _Een wedstrijd als detail van een regel is een `ShortMatch`, altijd met "thuis" of "uit"_ (25 december 2026, in `site/`) en _`ShortMatch` zegt "n.v." na verlenging_ (26 december 2026).
- **Later:** zie _`Match` als de wedstrijd het onderwerp is, `ShortMatch` als hij zegt waar iets vandaan komt_ (28 december 2026, in `site/`): ook een lijst die over iets anders gaat, zoals die van een speler, toont `ShortMatch`.
