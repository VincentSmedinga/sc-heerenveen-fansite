# De tabel in "Onze uitslagen tegen …" heeft Thuis en Uit als rijen met Totaal eronder, zoals de kaart Stand

- **Datum:** 2 november 2026
- **Besluit:** de tabel op de kaart "Onze uitslagen tegen …" op de pagina van een club draait om (#623).
  - **De rijen:** Thuis en Uit, en eronder Totaal in een `tfoot`, in vet en met een dikkere lijn erboven.
    De naam van de rij is de rijkop.
  - **De kolommen:** G (gespeeld), W (gewonnen), L (gelijk), V (verloren), P (punten) en D (doelsaldo), elk met één eigen letter, op verzoek van de projecteigenaar op 2 november 2026.
    De doelpunten voor en tegen zijn één kolom geworden, het doelsaldo met teken (`+6`, `−2`, `0`).
    L voor gelijk en D voor doelsaldo zijn nieuwe letters, want G is al gespeeld en deze tabel heeft elke letter maar één keer.
    Onder de tabel staan de woorden van de afkortingen, en een schermlezer hoort de hele woorden, zoals bij de kaart Stand.
  - **De punten** zijn vet en staan er alleen bij de keuze Eredivisie, want de beker geeft er geen: 3 voor een winst en 1 voor een gelijkspel (`pointsOf`), zoals in de lijst op Tegenstanders.
    Bij de keuze Alle wedstrijden is er geen kolom P.
  - **De kleuren:** de getallen in W, L en V hebben de kleur van de uitslag, groen, grijs en rood (`hf-match-win`, `hf-match-draw` en `hf-match-loss`), zoals de regels met wedstrijden.
    De kolomkop zegt wat het is, dus kleur is niet het enige.
  - **Het component:** een nieuw component `RecordTable` in het designsysteem, naast `StandingsTable` en niet als algemenere versie ervan.
    Hij heeft dezelfde lijnen, letters, rijkoppen en legenda: de tabel komt uit `base/table.css`, en de plek, de nowrap en de legenda komen uit `bar/bar.css` (`hf-bar-place`, `hf-bar-table` en `hf-bar-legend`).
  - **De getallen** zijn dezelfde als voor de omslag: `ClubSummary` en `Tally` in `src/opponents.ts` veranderen niet.
    De tests van de pagina van een club laten zien dat Totaal de som is van Thuis en Uit, en dat G gelijk is aan W + GL + V in elke rij.
  - **Wat blijft:** de afbeeldingsknop, de grootste overwinning en nederlaag en de zin "Gebaseerd op …".
- **Waarom:** een rij per plek leest als de tabel in Stand, en past beter op een smalle kolom dan zes rijen met drie kolommen.
  Het totaal staat onderaan, zoals de som onder een rij getallen.
  De kleuren laten in één oogopslag zien hoe het ging, en de punten staan erbij omdat supporters die in de Eredivisie willen zien.
  Eén kolom voor het doelsaldo houdt de tabel smal, genoeg voor een telefoon.
  `StandingsTable` is gebouwd rond een plaats, een club en punten met een balk, en heeft een eigen rij voor sc Heerenveen: daar zijn de rijen en kolommen van deze tabel niets mee gemeen.
  Een algemene `StandingsTable` zou kolommen, rijen, balken en markering als eigenschappen krijgen, en dat is meer dan twee tabellen vragen.
  Een eigen component houdt elk van de twee eenvoudig en laat ze er toch hetzelfde uitzien, doordat ze de stijlen delen.
- **Nadeel:** het doelsaldo laat niet zien hoeveel doelpunten we maakten en kregen.
  De gedeelde klassen heten `hf-bar-*`, ook al heeft deze tabel geen balk.
  Een wijziging aan de stijl van de ene tabel kan de andere raken.
- **Alternatieven:** de tabel laten zoals hij is; alleen Thuis en Uit als rijen (dan ontbreekt het totaal); `DataTable` met andere koppen (dan lijken de twee tabellen niet op elkaar); `StandingsTable` algemener maken (zie _Waarom_); Totaal als eerste rij (de projecteigenaar wilde het onderaan); DV en DT los houden (de projecteigenaar koos één kolom).
- **Later:** zie _Alle tabellen gebruiken één stel afkortingen voor hun kolommen_.
  De kolommen zijn nu G, W, G, V, P en S in plaats van G, W, L, V, P en D, met de woorden winst en verlies.
- **Later:** zie _In een tabel is vet voor het kerngetal, niet voor onze club of een achternaam_.
  De punten en het totaal hebben het gewicht van het kerngetal; de rij met het totaal houdt zijn dikkere lijn.
- **Later:** zie _Bij weinig wedstrijden toont de pagina van een tegenstander een zin in plaats van een vorm_ (25 december 2026) in `site/`: onder de vier wedstrijden heeft de kaart geen tabel maar een zin.
- **Later:** zie _Neutraal is een eigen rij of een eigen deel van de balk, in plaats van een zin_ (30 december 2026) in `site/`: na een wedstrijd op neutraal terrein staat er een rij Neutraal onder Uit.
