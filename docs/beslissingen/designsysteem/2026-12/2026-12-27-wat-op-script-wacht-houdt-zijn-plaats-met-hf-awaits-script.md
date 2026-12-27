# Wat op script wacht, houdt zijn plaats met `hf-awaits-script`

- **Datum:** 27 december 2026
- **Besluit:** de knoppen en het menu van Speelmoment staan al in de HTML van de server, onzichtbaar tot de pagina werkt (klasse `hf-awaits-script`, #2747).
  Zonder script zijn ze er niet.
- **Waarom:** de kaart werd na het laden 132 pixels hoger, zodat een link naar "Thuis en uit" eronder ongeveer 200 pixels te laag uitkwam.
- **Alternatieven:** na het laden opnieuw naar het anker schuiven; een vaste hoogte reserveren, die per breedte anders is.
