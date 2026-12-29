# In een tabel is vet voor het kerngetal, niet voor onze club of een achternaam

- **Datum:** 4 november 2026
- **Besluit:** in een tabel is het zwaarste gewicht (het gewicht van nadruk) voor één ding: het kerngetal van de tabel (#704).
  Dat is de kolom waarop de tabel is geordend, of het antwoord dat de tabel geeft.
  De rij met het totaal heeft hetzelfde gewicht, met een dikkere lijn erboven.
  Koppen en rijkoppen zijn halfvet.
  De rij van onze club en de achternaam van een speler zijn dat niet meer vet.
  - **Naam:** de klasse is `hf-key` (eerder `hf-bar-value`, naar de balk) en werkt in elke tabel, ook zonder balken.
    De kolomoptie van `DataTable` en `SortableDataTable` is `key` (eerder `semibold`).
    Per tabel is hoogstens één kolom `key`; twee geven een fout.
  - **Gesorteerd:** in een tabel die de bezoeker kan sorteren, volgt het kerngetal de sortering.
    Voor de eerste klik, en zonder JavaScript, is de kolom met `key` het kerngetal.
    Sorteert de bezoeker op de eerste kolom, met de rijkoppen, dan heeft de tabel geen kerngetal: de rijkoppen zijn al halfvet.
    De sortering is ook zonder vet te zien en te horen, via de sorteerknop en `aria-sort`.
  - **Onze club:** de rij van sc Heerenveen is herkenbaar aan de achtergrond, de kleur, de balk aan het begin en "(onze club)" voor een schermlezer.
    De punten in die rij zijn nog steeds het kerngetal.
  - **Waar:** `StandingsTable`, `RecordTable` (de punten en het totaal) en `TopScorersTable` (de doelpunten) gebruiken `hf-key`.
    `PlayerName` zet de achternaam op het gewicht van een rijkop, en de rijkoppen van `InputTable` zijn halfvet.
    Het onderschrift van een tabel en de letters in de legenda blijven op het gewicht van nadruk.
  - **De test:** `weight-css.test.ts` leest de CSS van de tabellen en faalt als een andere selector dan `hf-key`, de rij met het totaal (`tfoot`), het onderschrift en de legenda het zwaarste gewicht zet, of als iets anders dan een kop een gewicht zet dat niet `inherit` of normaal is.
- **Waarom:** vet betekende vijf dingen en dat leest niet als een regel.
  Met twee vette gewichten naast elkaar valt het verschil nauwelijks op, en een volledig vette rij nam het kerngetal zijn plek af.
  Nu valt het getal op waar een supporter naar kijkt: de punten in de stand, de doelpunten bij de topscorers, de kolom waarop hij zelf sorteerde.
  Onze rij blijft opvallen zonder gewicht, want de achtergrond, de kleur en de balk dragen dat al.
- **Nadeel:** onze rij valt iets minder op in een tabel zonder balk, en een achternaam in een kaart is minder zwaar dan hij was.
- **Alternatieven:** de rij van onze club vet laten (dan valt de kolom met het kerngetal daar niet op).
  De naam `hf-ordered` en de optie `ordered` (past niet bij een kolom die een antwoord geeft in plaats van een volgorde).
  Een vaste vette kolom in een tabel die je kunt sorteren (dan staat vet soms op een kolom waarop de tabel niet is geordend).
  De achternaam op het zwaarste gewicht laten (twee vette gewichten naast elkaar in een rij).
  Eerst alleen de regel opschrijven en de code later (de code is klein en de regel zonder test loopt weer uit elkaar).
- **Later:** vervangt delen van drie besluiten.
  Zie de **Later:**-regels bij _Eén stel regels voor het gewicht van letters, met tokens die een bedoeling uitdrukken_ (28 oktober 2026), _Een spelersnaam is één component, met de voornaam gewoon en de achternaam vet_ (27 oktober 2026) en _De punten staan voor het doelsaldo in de standtabel_ (26 oktober 2026, in `redactie/`).
- **Later:** zie _Een achternaam en een getal aan het eind van een rij hebben overal hetzelfde gewicht_: de achternaam is overal het naamgewicht en het getal aan het eind van een rij overal het gewicht van een getal, ook buiten een tabel.
- **Later:** sinds 13 december 2026 is er één rijkop die niet halfvet is: de wedstrijd in de wedstrijden onder een doelpuntenmaker (#2049); zie _Onder een doelpuntenmaker is de wedstrijd de rijkop, en die ziet eruit als een gewone cel_.
  Voor de andere koppen en rijkoppen blijft het halfvet.
- **Later:** zie _De wedstrijden onder een doelpuntenmaker zijn een lijst met lijnen, geen tabel_ (13 december 2026, #2087): die uitzondering vervalt, want onder een doelpuntenmaker staat geen tabel meer.
- **Later:** sinds 27 december 2026 staat het kerngetal van een tabel op 600, net als een rijkop; zie _Elk cijfer staat op gewicht 600, ook in tabellen en wedstrijdlijsten_ (#2768).
- **Later:** sinds 29 december 2026 is een rijkop die alleen context is niet halfvet; zie _Een rijkop die alleen context is, is niet halfvet_ (#2859).
