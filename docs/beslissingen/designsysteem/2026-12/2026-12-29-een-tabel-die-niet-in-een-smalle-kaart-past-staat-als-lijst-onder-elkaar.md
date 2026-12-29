# Een tabel die niet in een smalle kaart past, staat als lijst onder elkaar

- **Datum:** 29 december 2026
- **Besluit:** `DataTable` heeft `stack` (#2900).
  De server stuurt de tabel en een lijst mee, en er is er altijd maar één zichtbaar en te horen.
  - Past de tabel niet, dan toont de lijst elke rij met de naam over de hele breedte en daaronder de cijfers in woorden.
  - De ruimte van de tabel zelf kiest, niet het scherm, zonder JavaScript.
  - De component schat uit de letters van de langste woorden hoe breed de tabel wordt, in hele em.
    De stylesheet heeft een vraag voor elke breedte van 12 tot 24 em.
  - In een tabel die onder de 24 em plaats heeft, mag een zin in een cel afbreken, zoals "nog te weinig cijfers".
- **Waarom:** in de smalste kaart is 127 pixels ruimte, en de twee kolommen met cijfers nemen er al ongeveer 113.
  Hoe breed een tabel wordt, hangt af van de namen: een vaste grens toont bij lange namen een te brede tabel, of verbergt een tabel die past.
  Met de schatting krijgt op de kopie van acceptatie van 29 december 2026 elke wedstrijd met cijfers de tabel vanaf 16 em.
  De schatting is iets ruimer dan de echte breedte, dus een tabel die bijna past, staat soms als lijst.
- **Alternatieven:**
  - Meten met JavaScript: zonder script zou de tabel dan te breed blijven.
  - Eén vaste grens voor elke tabel: die past niet bij zowel "Jan de Boer" als "Vandenbussche".
  - De tabel zelf met CSS tot een lijst omvormen: een schermlezer verliest dan de tabel of de koppen, en de woorden bij elk getal ontbreken.
  - Kleinere cijferkolommen: dat helpt niet in de smalste kaart.
