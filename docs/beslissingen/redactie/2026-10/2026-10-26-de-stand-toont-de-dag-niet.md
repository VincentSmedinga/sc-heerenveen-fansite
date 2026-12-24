# De stand toont de dag niet

- **Datum:** 26 oktober 2026
- **Besluit:** de kaarten "Stand" op de homepage en op `/wedstrijden` tonen de regel "Stand op 18 oktober 2026" niet meer.
  Het bijschrift van de tabel blijft in de HTML, met dezelfde tekst, maar is alleen voor een schermlezer (`hf-visually-hidden`).
- **Waarom:** de projecteigenaar koos dit: de dag is bijna altijd vandaag, dus de regel zegt supporters niets.
  Een tabel heeft een naam nodig, en een schermlezer hoort de dag er zonder moeite bij.
- **Alternatieven:** het bijschrift weglaten (de tabel heeft dan geen naam); de dag alleen tonen als hij niet vandaag is (extra logica en een tweede toestand om te testen).
