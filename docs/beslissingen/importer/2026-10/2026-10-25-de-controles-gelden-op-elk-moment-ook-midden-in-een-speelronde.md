# De controles gelden op elk moment, ook midden in een speelronde

- **Datum:** 25 oktober 2026
- **Besluit:** de importer controleert het programma en de stand met `apps/importer/src/check-wikipedia.ts`:
  - sc Heerenveen speelt 34 competitiewedstrijden, elk in een eigen speelronde, 17 thuis en 17 uit;
  - de stand heeft 18 clubs;
  - per club is gespeeld gelijk aan gewonnen + gelijk + verloren, zijn de punten 3 × gewonnen + gelijk en is het doelsaldo gelijk aan voor min tegen;
  - over de hele stand zijn de doelpunten voor gelijk aan de doelpunten tegen, en het aantal gewonnen gelijk aan het aantal verloren;
  - de regel van sc Heerenveen in de stand komt overeen met onze eigen uitslagen: gespeeld, doelpunten en punten.
- **Waarom:** een controle die alleen klopt als alle clubs even vaak speelden, zou elk speelweekend falen.
  Midden in een speelronde hebben clubs een wedstrijd meer of minder gespeeld, maar elke gespeelde wedstrijd telt voor twee clubs, dus de sommen blijven kloppen.
  Een stand die pas voor de helft bijgewerkt is, valt zo wel op en komt een uur later in orde.
- **Alternatieven:** controleren dat alle clubs evenveel gespeeld hebben (faalt elk weekend).
  Alleen de regel van sc Heerenveen controleren (mist een tikfout bij een andere club).
- **Let op:** Wikipedia geeft in de pagina gewonnen, gelijk, verloren en doelpunten, niet gespeeld en punten.
  De importer rekent die twee uit, dus voor die twee is de controle per club een zekerheid van de code en geen controle van de bron.
  Een puntenaftrek zou de stand dan niet meer laten kloppen met de uitslagen.
- **Later:** zie _Een puntenaftrek staat in een kolom van `standings`, komt uit de kolom `PA` en telt mee in `checkStandings`_ (3 november 2026).
  De punten zijn nu 3 × gewonnen + gelijk − aftrek, en een aftrek groter dan 3 × gewonnen + gelijk is een fout.
  De regel van sc Heerenveen wordt met dezelfde formule vergeleken met onze uitslagen.
