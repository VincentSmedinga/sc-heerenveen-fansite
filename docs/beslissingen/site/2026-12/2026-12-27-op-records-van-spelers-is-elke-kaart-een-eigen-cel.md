# Op Records van spelers is elke kaart een eigen cel

- **Datum:** 27 december 2026
- **Besluit:** `/spelers/records` gebruikt niet de twee kolommen van `ThemePage`, maar geeft elke kaart een eigen gebied in `Page.Main`.
- **Waarom:** op een telefoon staan de kaarten in de volgorde Uitschieters, Leeftijd, Snelheid, en op een breed scherm staat Leeftijd in de smalle kolom.
  `ThemePage` zet eerst de hele brede kolom en dan de smalle.
- **Nadeel:** met meer kaarten in de smalle kolom moet de opmaak opnieuw bekeken worden (#2763).
- **Alternatieven:** `Page.Columns` (twee even brede kolommen); een nieuwe breedte voor `Page.Columns` in het designsysteem.
- **Later:** met de vier kaarten van #2763 zijn het vier groepen kaarten geworden (zie _Records van spelers heeft vier groepen kaarten_).
