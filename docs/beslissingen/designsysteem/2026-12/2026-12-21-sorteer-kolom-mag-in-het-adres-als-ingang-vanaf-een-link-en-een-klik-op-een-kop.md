# `?sorteer=<kolom>` mag in het adres als ingang vanaf een link, en een klik op een kop zet niets in het adres

- **Datum:** 21 december 2026
- **Besluit:** het adres van een pagina met een tabel mag `?sorteer=<kolom>` hebben, als ingang vanaf een link (#2309).
  - **Wat het doet:** de pagina geeft de kolom aan `defaultSort` van de tabel, dus de server tekent die volgorde, met de pijl en `aria-sort`, ook zonder JavaScript.
    De tabel opent op de groep kolommen die de kolom bevat.
  - **Wat het niet doet:** een klik op een kop zet niets in het adres en bewaart niets.
    De derde klik geeft de beginvolgorde terug, en dat is die van het adres.
  - **Onbekend:** een waarde die geen kolom is, een kolom die in dit seizoen ontbreekt en een waarde die twee keer voorkomt, geven de gewone beginvolgorde en geen pagina "niet gevonden".
- **Waarom:** een link vanaf een kaart moet de tabel in de goede volgorde openen, ook zonder JavaScript, en de pagina is dynamisch.
- **Alternatieven:** een anker zoals `#assists` met een script (werkt niet zonder JavaScript); elke klik in het adres zetten (elke klik wordt een verzoek, de tabel hoeft niet te herladen, en meerdere tabellen botsen).
- **Later:** sinds 26 december 2026 (#2665) neemt de seizoenkiezer van Alle spelers de sortering mee, en mag `&richting=omgekeerd` in het adres.
  Zie _De sortering van Alle spelers gaat mee naar een ander seizoen_.
