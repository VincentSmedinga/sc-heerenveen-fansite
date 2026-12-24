# Een tabel sorteert op een kolom met knoppen in de koppen, die er alleen met JavaScript zijn

- **Datum:** 31 oktober 2026
- **Besluit:** `DataTable` kan sorteren, en de lijst van de tegenstanders is de eerste tabel die het gebruikt (#509).
  - **Wat de pagina doet:** zeggen welke kolommen sorteren, met `sortable: true` op de kolom.
    Een cel die op een andere waarde sorteert dan hij toont, is `{ text, sortValue }`, zoals "7–5" dat op het aantal doelpunten sorteert.
    Een kolom zonder afkorting is `{ name, sortable: true }`, zodat ook de eerste kolom (Club) kan sorteren.
    De pagina schrijft geen sorteercode.
  - **Zonder JavaScript:** de server stuurt de hele tabel in de volgorde van `rows`, met koppen van gewone tekst en zonder knoppen die niets doen.
    `DataTable` blijft daarvoor een servercomponent.
    Heeft een tabel geen sorteerbare kolom, dan is de uitvoer gelijk aan die van voor dit besluit en komt er geen script bij.
    Heeft hij er wel een, dan geeft `DataTable` het werk aan `SortableDataTable`, een clientcomponent.
    Die tekent bij het laden hetzelfde als de server en maakt er na het laden knoppen van, zoals de seizoenskiezer zijn knop weghaalt.
  - **De bediening:** een klik, Enter of spatie op de kop sorteert op die kolom.
    De eerste klik zet een kolom met alleen getallen aflopend (het grootste eerst) en een kolom met tekst oplopend, van A tot Z.
    De eerste kolom is tekst.
    Een tweede klik keert de richting om, en een andere kolom begint weer bij zijn eerste richting.
    Getallen sorteren als getallen, en tekst met de Nederlandse regels (`Intl.Collator('nl')`): hoofdletters en accenten tellen niet mee, en een getal in een naam telt op waarde, dus "Club 2" komt voor "Club 10".
    Gelijke waarden staan op de volgorde van de eerste kolom, van A tot Z, ook als de richting aflopend is.
    Is ook dat gelijk, dan blijft de gegeven volgorde.
  - **De uitleg voor wie het niet ziet:** de gesorteerde kop heeft `aria-sort="ascending"` of `"descending"` en de andere sorteerbare koppen `"none"`.
    Zichtbaar is de gesorteerde kolom aan een pijl: omhoog is oplopend en omlaag is aflopend.
    De pijl is een pictogram van het designsysteem, nieuw is `arrow-down`, en staat alleen in de gesorteerde kop.
    Na een klik zegt een regel wat er gebeurde, in een `role="status"` die niet te zien is: "Gesorteerd op Gespeeld, van hoog naar laag", of "van laag naar hoog", of bij tekst "van A tot Z" en "van Z tot A".
    De regio is er al voor de eerste klik, maar pas met JavaScript, en is dan leeg.
    De focus blijft op de knop, want de kop wordt bij een klik niet vervangen.
    De knop heet voor een schermlezer en voor spraakbesturing "GL gelijk": de afkorting staat in de naam, want een knop moet heten wat erop staat (2.5.3).
    In een gewone kop blijft de afkorting verborgen voor een schermlezer, die alleen het hele woord hoort.
  - **De maat:** de knop is minstens 1,5 rem hoog en breed (24 bij 24 pixels, WCAG 2.5.8), zonder vlak en rand, onderstreept zodat hij als iets om op te drukken leest.
    De pijl heeft de kleur van de tekst, dus hij haalt 3:1 als de tekst 4,5:1 haalt, en hij is een vorm, dus de kleur is niet het enige teken.
    De getalkolommen van een tabel die sorteert hebben opzij 0,125 rem ruimte in plaats van 0,5 rem, en vanaf 24 rem schermbreedte 0,25 rem, want de knoppen maken ze breder dan de getallen en zeven kolommen (de lijst met Punten) pasten anders niet op 320 pixels, ook niet als de pijl erbij komt.
    Op een bredere telefoon is er ruimte genoeg, en dan lopen de getallen van twee kolommen niet in elkaar over.
    De kop van een getalkolom eindigt waar de getallen eindigen, zodat er geen gat voor staat.
    De pijl staat in een getalkolom vóór de kop en in de eerste kolom erachter, en een ongesorteerde kop houdt geen plek voor een pijl vrij: zeven plekken zouden niet op 320 pixels passen.
    De breedte van een kolom verandert dus niet als de pijl in de ruimte van de kop past, en groeit een paar pixels als hij breder is, zoals bij GL.
  - **Niet in het adres:** de gekozen volgorde staat niet in de URL en blijft niet bewaard.
    Een nieuwe lading, ook na een wissel van de schakelaar van #406, geeft de tabel weer van A tot Z.
  - **De lijst van de tegenstanders:** de kolommen Club, Gespeeld, Gewonnen, Gelijk, Verloren en Doelpunten sorteren, en bij de keuze Eredivisie ook de nieuwe kolom Punten (afkorting P): 3 punten per winst en 1 per gelijkspel tegen die club, uit de cijfers van de Eredivisie.
    Bij "Alle wedstrijden" is er geen kolom Punten, want een bekerwedstrijd geeft geen punten, net als bij de rijen Punten van Thuis en uit (#406).
    Doelpunten sorteert op de doelpunten voor: een bezoeker zoekt de club waartegen we het vaakst scoorden, en het saldo staat niet in de tabel.
    De regel onder de tabel noemt P erbij als de kolom er is.
- **Waarom:** een lijst van enkele tientallen clubs van A tot Z laat niet zien tegen wie we de meeste wedstrijden speelden of de meeste doelpunten maakten.
  Het sorteren in het onderdeel houdt de pagina's klein en maakt het beschikbaar voor elke tabel met getallen.
  Zonder JavaScript is er niets stuk: de tabel is er, in de volgorde van de server.
  Knoppen in de koppen zijn de gewone bediening voor sorteren, met een toetsenbord en een schermlezer, en `aria-sort` plus een beleefde regel zegt wat er veranderde.
  De eerste richting volgt wat een bezoeker zoekt: het grootste getal, of A tot Z.
  Doelpunten voor is de uitkomst die bij de vraag "waar maakten we de meeste" hoort.
- **Nadeel:** zonder JavaScript sorteert de tabel niet.
  Een tabel met een sorteerbare kolom stuurt een stukje script mee, waar een gewone `DataTable` er geen heeft.
  "7–5" sorteert op één getal en een schermlezer hoort dat niet, want de kop zegt alleen "doelpunten".
- **Alternatieven:** sorteren op de server met `?sorteer=` in het adres (werkt zonder JavaScript, maar laadt de pagina opnieuw, past niet bij de schakelaar en maakt de volgorde onderdeel van het adres: het issue sluit dat uit); knoppen in de koppen ook zonder JavaScript (knoppen die niets doen); de pagina laten sorteren met eigen code (dan bouwt elke tabel het opnieuw); het doelpuntensaldo als waarde van Doelpunten (zegt niet hoe vaak we scoorden); sorteren op meer kolommen tegelijk, filteren en paginering (buiten het issue); alle kolommen met een pijl van een neutrale vorm (een extra pictogram en meer breedte op 320 pixels).
- **Later:** zie _Alle tabellen gebruiken één stel afkortingen voor hun kolommen_.
  De knop heet nog letter en woord, maar G heeft nu twee woorden: "G gespeeld" en "G gelijk", en "GL gelijk" bestaat niet meer.
- **Later:** zie _De kolommen van de tabellen hebben een pictogram in plaats van een letter_ (17 november 2026): de knop heet naar het woord, "gespeeld" of "gelijk", en het pictogram staat in de knop, verborgen voor schermlezers.
- **Later:** zie _De lijst met tegenstanders sorteert op het doelsaldo en heeft altijd een kolom Punten_.
  De kolom Doelpunten is vervallen: de laatste kolom is het doelsaldo en sorteert daarop, en Punten staat bij beide keuzes.
- **Later:** zie _Elke tabel van `DataTable` die een lijst is, sorteert standaard_ (17 november 2026): een tabel sorteert niet meer op aanvraag maar standaard, ook een tabel met tekst, een derde klik zet de tabel terug in de volgorde van de pagina, en gelijke waarden staan op de gegeven volgorde, behalve in een tabel met getallen, waar de eerste kolom nog beslist.
- **Later:** zie _Een kolom die op datum sorteert zegt "van oud naar nieuw"_ (30 november 2026): een kolom met `date` heeft eigen woorden voor de richting.
- **Later:** sinds 30 november 2026 hebben de cijferkolommen op elke breedte dezelfde ruimte (#1782); zie _Tussen twee cijferkolommen staat op elke breedte 16 pixels_.
- **Later:** op papier zijn de sorteerknoppen niet onderstreept (#2112); zie _Op papier schuift een tabel niet, en een te brede tabel wordt kleiner_.
- **Later:** sinds 21 december 2026 mag het adres de beginvolgorde noemen, als ingang vanaf een link (#2309); zie _`?sorteer=<kolom>` mag in het adres als ingang vanaf een link, en een klik op een kop zet niets in het adres_.
