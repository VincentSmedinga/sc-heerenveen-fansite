# Van de tribune heeft een eigen spelkleur, blauwgroen

- **Datum:** 21 december 2026
- **Besluit:** `Card` kent `game="tribune"`: de kaarten van de pagina Tribune hebben een eigen kleur, blauwgroen, met als watermerk een getrapte tribune met drie hoofden (#2275).
  - **De tokens** staan naast die van de vier spellen: `--hf-colour-watermark-tribune` en `--hf-colour-text-heading-tribune`, uit de nieuwe reeks `game-teal` met de stappen 50, 200, 700 en 800 (`colour.css`).
    In licht is het watermerk `#e6f4f6` en de kop `#0b5667`.
    In donker is het watermerk `#083f4d` en de kop `#a6d8e2`.
  - **Het contrast** is hetzelfde als bij de andere spellen: alle tekst in de kaart (gewone tekst, secundaire tekst, een link en de kop) haalt 4,5:1 op de kaart, op het zachte vlak en op het watermerk, in licht en in donker.
    `card-watermark-css.test.ts` loopt de spellen langs en controleert het ook voor Tribune.
  - **`GameStatusCard`** kan een zachte knop (`action.appearance`) en een tweede link onder de actie (`more`), voor de kaart van Tribune op Fans.
    Die kaart heeft geen Tag.
  - **`GameLinks`** blijft voor de spellen met een wedstrijd: Tribune en Fantest hebben er geen.
- **Waarom:** Van de tribune is geen spel, maar een eigen plek in het hoofdstuk Fans, en de kleur laat dat zien in de balk, op de kaarten en in de watermerken.
  Een eigen token houdt het contrast per kleur te controleren.
- **Alternatieven:** een bestaande spelkleur hergebruiken (dan lijkt Tribune een vijfde spel van dezelfde familie, of de kaart valt weg tegen een ander spel); de kleur alleen in de site zetten (dan controleert geen test het contrast).
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** de actie van `GameStatusCard` is een link in de balk en `appearance` is weg (21 december 2026, #2314); zie _Een knop die alleen naar een pagina gaat, is een link in een balk onderaan de kaart_.
