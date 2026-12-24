# Links in de inhoud zijn onderstreept in rust en worden onder de muis altijd dikker

- **Datum:** 17 november 2026
- **Besluit:** elke link in de inhoud van een pagina heeft een onderstreping in rust, en krijgt onder de muis en met de focus een lijn van 1,5 pixel, ook als hij in rust geen lijn heeft (#1371).
  Dat geldt voor het hele site, het beheer inbegrepen.
- **Waarom:** twee soorten links in dezelfde inhoud (met en zonder lijn) zijn onrustig en niet te verklaren: de koppen van nieuws en forum hadden geen lijn, de links naar wedstrijden en spelers wel.
  Eén regel is voorspelbaar, en herkenning is niet meer afhankelijk van alleen de kleur (1.4.1).
  Eén dikte onder de muis maakt hover overal hetzelfde teken.
- **Alternatieven:** de koppen laten zoals ze waren; geen lijn in rust voor alle links (een link in een zin is dan alleen aan kleur te herkennen); 2 pixel onder de muis, zoals de basisregel tot nu toe had.
- **Later:** vervangt _Koppen in een nieuwsregel zijn pas onderstreept bij hover en focus_ (23 oktober 2026), de regel over de titel van een discussie en over `Tile` en `QuestionCard` die in rust geen lijn hebben, en de dikte van 2 pixel onder de muis van de basisregel (`0.125em`).
  Het slot van _De regel met de clubs in `Match` …_ (#1332) en _Een wedstrijd toont de regel met de clubs als gewone link_ (17 november 2026) is hierdoor de regel voor alle links in de inhoud.
