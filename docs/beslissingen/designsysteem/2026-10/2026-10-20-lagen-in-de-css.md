# Lagen in de CSS

- **Datum:** 20 oktober 2026
- **Besluit:** alle CSS van het designsysteem zit in cascade layers, van zwak naar sterk: tokens, base (HTML-elementen), typography (typestijlen), components.
- **Waarom:** de volgorde bepaalt wat wint, niet de specificiteit.
  CSS van de site zelf, buiten een laag, wint altijd van het designsysteem.
- **Alternatieven:** geen lagen, en dan specificiteit en volgorde bewaken.
  Dat wordt lastiger naarmate er meer componenten zijn.
- **Later:** er is een vijfde laag, `hf.utilities`, na `hf.components`; zie _Hulpklassen zitten in de sterkste laag_.
- **Later:** de volgorde van de lagen staat in een eigen bestand; zie _De volgorde van de lagen staat in een eigen bestand_.
- **Later:** er is een zesde laag, `hf.flow`, tussen `hf.components` en `hf.utilities`; zie _De kaart of de cel bepaalt de verticale witruimte tussen wat erin staat_.
- **Later:** er is een zevende laag, `hf.print`, tussen `hf.flow` en `hf.utilities`; zie _De afdrukregels zitten in een eigen laag, bij het component waar ze horen_.
