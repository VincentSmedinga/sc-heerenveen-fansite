# Functies die nog niet zover zijn: `@supports`, of een tijdelijke uitzondering

- **Datum:** 21 oktober 2026
- **Besluit:** een verbetering die niet overal werkt, zoals `accent-color`, `resize`, `::marker` en `text-wrap: balance`, staat binnen `@supports`, zodat andere browsers de standaardopmaak krijgen.
  `light-dark()` in de kleurtokens krijgt één tijdelijke uitzondering: een `stylelint-disable` met de reden en de datum.
  Stylelint meldt die als fout zodra ze overbodig is (`reportNeedlessDisables`).
  Dezelfde regel meldt een `@supports` als overbodig zodra de functie erin 'widely available' is.
  In JavaScript is er geen `@supports`.
  Daar is de tijdelijke uitzondering een `eslint-disable-next-line` met reden en datum, en ESLint meldt een overbodige als fout.
  Er is er nu één: de hint `willReadFrequently` in de contrastmeter van de documentatie, die tot 16 maart 2027 een waarschuwing in de console van Chrome voorkomt.
- **Waarom:** `light-dark()` is bijna zover.
  Volgens de gegevens van de regel wordt ze 'widely available' op 13 november 2026, dertig maanden nadat Safari 17.5 haar kreeg.
  De dertig regels herschrijven met `prefers-color-scheme` zouden we binnen weken weer terugdraaien.
  Een uitzondering die vanzelf faalt als ze niet meer nodig is, blijft niet hangen.
- **Let op:** `text-wrap: balance` wordt op dezelfde dag 'widely available'.
  Zodra de gegevens van de regel dat zeggen, falen de uitzondering en haar `@supports`, en haal je ze weg.
  Kijk dan ook of het `@supports not`-blok met de lichte waarden in `colour.css` nog nodig is (zie _Licht en donker met light-dark()_).
- **Alternatieven:** `light-dark()` nu vervangen door mediaquery's met `prefers-color-scheme`; dat draait het besluit 'Licht en donker met light-dark()' terug.
  Of de regel pas aanzetten als `light-dark()` doorkomt; dan beschermt hij tot die tijd niets.
- **Later:** op 30 november 2026 noemt `stylelint-plugin-use-baseline` 1.5.0 `light-dark()` en `text-wrap: balance` 'widely available'.
  De uitzondering in `colour.css` en elke `@supports (text-wrap: balance)` zijn weg; `text-wrap: balance` staat nu in de gewone regels.
  Het blok `@supports not` met de lichte waarden in `colour.css` blijft: een browser zonder `light-dark()` houdt zo het lichte thema.
  De regels over een verbetering die nog niet zover is, en over `willReadFrequently`, blijven gelden.
