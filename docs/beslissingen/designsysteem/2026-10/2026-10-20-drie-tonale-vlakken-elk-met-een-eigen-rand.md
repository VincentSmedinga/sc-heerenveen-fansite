# Drie tonale vlakken, elk met een eigen rand

- **Datum:** 20 oktober 2026
- **Besluit:** naast het tonale vlak in blauw-100 zijn er twee: een zacht vlak in blauw-50 en een warm vlak in zand (#F3E8D3, even licht en verzadigd als blauw-100).
  De tokens heten `background-surface-tonal`, `background-surface-soft` en `background-surface-warm`.
- **Rand:** elk tonaal vlak krijgt een rand van 1 pixel, net als een kaart.
  De randkleur komt uit de reeks van het vlak; zie _Kleuren, reeksen en rollen_.
  In licht is dat staal-300 (tonaal vlak), staal-200 (zacht vlak) en zand-300 (warm vlak).
  In donker is het dezelfde stap als van kaart naar rand (blauw-900 naar blauw-700); voor het tonale vlak (blauw-800) is dat blauw-600.
- **Donker:** het zachte vlak is in donker gelijk aan het vlak (blauw-900 met rand blauw-700).
  Het warme vlak is gelijk aan het tonale vlak (blauw-800 met rand blauw-600); zand is er alleen in licht.
- **Code:** codeblokken (`pre`) krijgen de rand van het tonale vlak; code in een zin niet.
- **Waarom:** met meer tonale vlakken kan elke soort inhoud een eigen vlak krijgen, en sturen we de aandacht van de lezer.
  Het maakt de pagina ook levendiger; er was te veel blauw.
  De rand maakt tonale vlakken even duidelijk afgebakend als kaarten.
- **Later:** zie _Een kaart is een eigen component, en de koppen staan op een wit vlak_.
  Het tonale vlak heet nu het sterke vlak, met de tokens `background-surface-strong` en `border-surface-strong`.
- **Later:** de lijnen in een kaart volgen de rand van die kaart en niet meer één kleur: zie _Lijnen in een kaart volgen de kaart via lokale eigenschappen_ (6 november 2026).
  Een vlak heeft nu naast zijn rand twee lijnen, een stap donkerder en een van 3:1 voor assen en pijlen.
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: in donker is het zachte vlak niet meer gelijk aan het vlak en het warme vlak niet meer gelijk aan het tonale vlak; de randen van de andere vlakken blijven, die van het warme vlak is blauw-500.
