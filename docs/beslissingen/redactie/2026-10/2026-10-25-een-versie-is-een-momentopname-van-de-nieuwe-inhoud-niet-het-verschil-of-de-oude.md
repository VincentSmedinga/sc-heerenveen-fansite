# Een versie is een momentopname van de nieuwe inhoud, niet het verschil of de oude tekst

- **Datum:** 25 oktober 2026
- **Besluit:** de tabel bewaart bij elke keer opslaan een momentopname van de nieuwe inhoud (#274).
- **Waarom:** zo is de nieuwste versie altijd gelijk aan het artikel, begint de geschiedenis bij versie 1 en is er geen speciaal geval voor de eerste keer.
  Een artikel is kort, dus de opslag doet er niet toe, en een versie is één rij die je zo kunt lezen.
- **Alternatieven:** de oude tekst bewaren vlak voor een bewerking (kleiner, maar de huidige versie staat dan niet in de tabel en de eerste versie is een uitzondering); alleen het verschil bewaren (compact, maar niet leesbaar zonder de rest).
- **Wat de tabel niet bewaart:** de publicatiestand (`published_at`).
  Die verandert zonder dat de tekst verandert, en het logboek heeft `article.publish` en `article.unpublish` al.
  Een versie zegt dus welke tekst er stond, niet of hij toen op de site stond.
