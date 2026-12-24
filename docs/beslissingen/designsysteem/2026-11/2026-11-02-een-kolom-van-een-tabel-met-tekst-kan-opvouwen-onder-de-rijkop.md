# Een kolom van een tabel met tekst kan opvouwen onder de rijkop

- **Datum:** 2 november 2026
- **Besluit:** een kolom van `DataTable` met `appearance="text"` kan als `{ fold: true, name }` worden gegeven.
  Waar de tabel minder dan 44 rem breed is, verdwijnen de kop en de cellen van die kolom, en staat de tekst van de cellen op één regel in secundaire tekst onder de rijkop, in de volgorde van de kolommen.
  Waar de tabel ruimte heeft, is het een kolom en is de regel weg.
  Een tabel zonder zo'n kolom blijft zoals hij was, ook in zijn opbouw: alleen een tabel met een kolom die opvouwt krijgt een element eromheen, dat de ruimte meet.
- **Waarom:** de lijst van wedstrijden in het beheer (#592) heeft vijf kolommen op een brede pagina en drie op een telefoon.
  De projecteigenaar koos voor een kleine toevoeging aan de tabel boven een lijst met drie kolommen op elke breedte.
  De ruimte van de tabel zelf beslist, zoals bij de tabel om in te vullen (_Een tabel om in te vullen wordt een blok per rij waar hij niet past, naar de breedte van de tabel zelf_), zodat het klopt in een smalle kolom op een breed scherm.
  De verborgen cellen zijn weg voor een schermlezer (`display: none`), dus er wordt niets twee keer voorgelezen.
- **Nadeel:** de grens van 44 rem staat vast.
  De inhoud van de cellen staat dan twee keer in de pagina, één keer verborgen.
- **Alternatieven:** twee tabellen, een voor een breed en een voor een smal scherm; dat zet de gegevens twee keer in de pagina en een schermlezer leest ze allebei.
  Alleen drie kolommen op elke breedte, met de datum en de competitie onder de wedstrijd; dat verspilt de ruimte van een brede pagina.
  Een media query op het venster; die klopt niet in een smalle kolom.
