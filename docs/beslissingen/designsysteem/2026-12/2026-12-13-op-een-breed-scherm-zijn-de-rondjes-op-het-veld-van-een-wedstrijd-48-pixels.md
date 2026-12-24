# Op een breed scherm zijn de rondjes op het veld van een wedstrijd 48 pixels

- **Datum:** 13 december 2026
- **Besluit:** in een venster van minstens 52 rem breed en 32 rem hoog is een rondje op `MatchPitch` 3 rem, 48 pixels, rechtop en liggend (#2073).
  Het rugnummer is daar 1 rem.
  In het beheer is het 0,9375rem, omdat de tekst daar kleiner is.
  Bij een drukke formatie (5 spelers in een rij, of 5 rijen) is het rondje daar 2,5 rem en blijft het nummer zoals het was.
  Met 6 of meer spelers in een rij is het rondje ook daar 2 rem, 32 pixels, rechtop en liggend.
  Een veld van hoogstens 18 rem houdt ook in zo'n venster de maten van een smal scherm.
  De grens is die van het venster waarin de pagina twee kolommen heeft, niet de breedte van het veld.
  Namen, merken, de ring, de wissels, `PitchSketch` en een losse `PitchPlayer` veranderen niet.
- **Waarom:** zo heeft het nummer ruimte, en op een breed scherm is die er.
  Op een bureaublad is het veld vaak niet breder dan op een grote telefoon.
  Aan het veld zie je dus niet welk van de twee het is.
  Bij 5 spelers in een rij is er op het smalste veld met twee kolommen weinig ruimte per speler, en daar past 48 pixels met merken niet.
  Dat veld is 334 pixels breed, en bij 6 in een rij heeft een speler er ongeveer 49.
  Een rondje van 40 pixels met aan beide kanten een merk is ongeveer 53 pixels breed, dus merken van buren overlappen.
  Met 32 pixels is dat 45, en dat past.
  Bij 7 in een rij, ongeveer 42 pixels per speler, kunnen merken elkaar ook bij 32 pixels raken, net als op een telefoon.
  In de kopie van acceptatie van 13 december 2026 hebben 26 van de 308 opstellingen 6 of meer spelers in een rij.
  Onder 18 rem steken de grotere rondjes uit het veld, en op de pagina van een wedstrijd is het veld in twee kolommen nooit zo smal.
  Nagekeken in Storybook op vensters van 832 en 1280 pixels, met 4-2-3-1, 5-3-2 en 4-1-2-1-2: geen rondje of merk raakt een ander, ook niet met alle merken bij elke speler.
- **Alternatieven:** 44 pixels; een regel op de breedte van het veld (een container query); bij een drukke formatie 32 pixels houden, of ook 48; 40 pixels ook bij 6 of meer in een rij en de uitzondering noemen.
- **Later:** zie _Met 6 of meer spelers in een rij steken de merken op een smal veld minder uit_ (20 december 2026, #2236): merken van buren raken elkaar niet meer met 7 in een rij op een telefoon van 390 pixels.
- **Later:** zie _Het liggende veld loopt in een kaart tot de randen en toont namen in vakken van 76 pixels_ (23 december 2026): de grotere rondjes gelden alleen nog op het rechtopstaande veld; liggend zijn ze 40 pixels.
