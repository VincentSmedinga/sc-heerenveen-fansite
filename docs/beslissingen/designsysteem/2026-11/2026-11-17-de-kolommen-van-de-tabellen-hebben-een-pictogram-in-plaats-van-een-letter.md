# De kolommen van de tabellen hebben een pictogram in plaats van een letter

- **Datum:** 17 november 2026
- **Besluit:** de kolommen van `tableColumns` hebben een pictogram in plaats van een letter, en de legenda toont pictogram en woord (#1368).
  `TableColumnIcon` tekent de pictogrammen, `DataTable` en de tabellen die hun koppen uit `tableColumns` halen (`StandingsTable`, `TopScorersTable`, `RecordTable` en `PlayerFiguresTable`) tonen ze, en `tableLegend` levert de legenda als iets wat een pagina kan tonen.
  - **Het stelsel:** het veld is de wedstrijd en de bal is het doelpunt.
    Een grote badge zegt de uitkomst of het teken, een klein veld erover zegt "per wedstrijd", en een doel met iets eronder is een strafschop (de stip) of een nul.
    Kleur herhaalt altijd een vorm en vervangt hem nooit.
  - **De namen:** het pictogram heeft de naam van de sleutel in `tableColumns`.
    `abbreviation` is uit `tableColumns` verdwenen, en `DataTableColumn` houdt `abbreviation` voor kolommen die er niet in staan, zoals `Gem`.
    **Later:** zie _Elke metaregel is secundair, en metatekst is 400_ (23 november 2026): de kolom heet overal `Gem`, zonder punt, en de stand van Prognose gebruikt `tableColumns.points` in plaats van de letter `P`.
  - **De toegankelijkheid:** het pictogram is `aria-hidden`, de kop en de sorteerknop hebben het hele woord als naam, en de legenda blijft onder elke tabel.
    In geforceerde kleuren zijn de vullingen `CanvasText` of `Canvas`.
  - **De ballen:** elke bal heeft een eigen `useId` voor zijn clip, zodat twee ballen in één tabel elkaar niet storen.
  - **De legenda:** de items staan los van elkaar met ruimte ertussen, zonder komma's, en een `note` blijft tussen haakjes.
- **Waarom:** de letters moesten uitgelegd worden, en drie letters hadden twee woorden (G, D, P).
  Een pictogram is te zien zonder legenda en heeft per kolom één betekenis.
  De projecteigenaar koos de set na drie rondes.
- **Alternatieven:** de letters houden; de woorden altijd tonen (te breed op een telefoon); de letters met een pictogram ernaast.
- **Later:** vervangt _Alle tabellen gebruiken één stel afkortingen voor hun kolommen_ (2 november 2026), voor zover het gaat om letters.

- **Datum:** 17 november 2026
- **Besluit:** de pictogrammen van de kolommen en `MatchEventIcon` staan 8 graden gedraaid (rechtsom), niet 12.
- **Waarom:** één hoek voor alle pictogrammen; de projecteigenaar koos 8 graden.

- **Datum:** 17 november 2026
- **Besluit:** het woord van `substituted` is "ingevallen", en `substitutedOff` is "gewisseld".
- **Waarom:** de twee woorden zijn samen een paar (voltooid deelwoord), en passen bij de pijlen van `MatchEventIcon`.
- **Alternatieven:** "invallers" houden; dan staan "invallers" en "gewisseld" naast elkaar in een andere vorm.

- **Datum:** 17 november 2026
- **Besluit:** twee nieuwe vulkleuren als tokens: `--hf-colour-icon-shirt` (lichtblauw, blauw-300 in licht en donker) en `--hf-colour-icon-boot` (grijs, grijs-400 in licht en grijs-300 in donker), met randen in `--hf-colour-text-default`.
- **Waarom:** de rand houdt het 3:1 van niet-tekstcontrast, zoals bij de kaarten, zodat de vulling zelf niet aan 3:1 hoeft te voldoen.
  De tokens zijn alleen voor het shirt en de schoen.
- **Later:** zie _De bal van de kolomkoppen is de enige voetbal op de site_ (29 november 2026): de bal staat in een eigen component, `Football`, dat ook `MatchEventIcon` en `Icon` gebruiken.
- **Later:** zie _Eén onderdeel `MatchIcon` tekent de pictogrammen van wedstrijden en tabellen_ (29 november 2026): `TableColumnIcon` is nu `MatchIcon`, de pijlen zijn 1,8 dik en de kaarten houden hun kleur in geforceerde kleuren.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
