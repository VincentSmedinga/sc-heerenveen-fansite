# Het verslag van een wedstrijd staat in eigen tabellen, en elke minuut staat één keer

- **Datum:** 7 november 2026
- **Besluit:** de opstelling, de wissels, de kaarten en de gemiste strafschoppen van een wedstrijd staan in vijf tabellen, en de assists staan bij de doelpunten (#828).
  - `match_reports`: één rij per wedstrijd, met `status` (`bezig` of `klaar`), `opponent_complete` (de kant van de tegenstander is ook af), `source` (vrije tekst van hoogstens 100 tekens: de naam van wat we overtypen), `saved_by` en `saved_at`.
  - `match_appearances`: één rij per speler in de opstelling of op de bank, voor beide teams: `ours`, `player_id` (alleen voor onze spelers), `name` (altijd gevuld), `shirt_number`, `starter` en `captain`.
    Een speler van de bank die niet inviel, heeft alleen deze rij.
  - `match_substitutions`, `match_cards` en `match_incidents`: wie eruit en erin gaat, een kaart (`geel`, `geel-rood` of `rood`) en een gemiste of gestopte strafschop (`strafschop-gemist` of `strafschop-gestopt`, bij de nemer), elk met minuut en blessuretijd.
    Een soort kost geen tabel.
  - `match_goals` krijgt `appearance_id` (de speler die scoorde) en `assist_appearance_id` (de assist), leeg bij een doelpunt zonder verslag.
  - Er is geen kolom voor de minuten die een speler speelde.
    Ze volgen uit de wissels en de rode kaarten, zodat ze nooit afwijken van de gebeurtenissen.
- **Keuzes bij het bouwen** (7 november 2026):
  - **Wat de database afdwingt:** een wissel, een kaart en een strafschop wijzen met `match_id`, `ours` en de speler naar één rij van `match_appearances` (een samengestelde sleutel), dus naar een speler van dezelfde wedstrijd en hetzelfde team.
    De twee kolommen van `match_goals` zijn gewone foreign keys, omdat `match_goals.ours` het team van het doelpunt is en niet dat van de speler; dat de speler van dezelfde wedstrijd is, controleren de regels (`unknown-player`).
    Een rugnummer staat één keer in een team van een wedstrijd, een speler van ons één keer in een verslag, en een speler gaat één keer eruit en komt één keer binnen.
    Een speler heeft elke soort kaart één keer.
    Een minuut ligt tussen 1 en 120, en blessuretijd (1 tot en met 15) hoort bij 45, 90, 105 of 120.
  - **Wat de database niet kan:** MariaDB staat geen check toe op een kolom die een verwijderde rij op leeg zet (`player_id`, `appearance_id` en `assist_appearance_id`).
    Dat een tegenstander geen `player_id` heeft en dat een assist niet van de scorer is, controleren de regels van het verslag (zie hieronder).
  - **Wat verdwijnt waarmee:** een verslag gaat met zijn wedstrijd weg, de spelers met hun verslag en de gebeurtenissen met hun speler.
    De doelpunten van de wedstrijd blijven, zonder speler.
    Een verwijderde rij in `players` laat de speler in het verslag staan met zijn naam.
  - **De back-up:** de vijf tabellen staan niet in `structureOnlyTables`, want hun rijen zijn ons eigen werk.
  - **De migratie:** `0045_add_match_reports` voegt alleen toe en kan opnieuw draaien.
    Terugdraaien kan zonder gegevens van bestaande tabellen te verliezen: de foreign keys, de indexen en de twee kolommen van `match_goals` weghalen, dan de vijf tabellen.
- **Waarom:** de import en alle pagina's lezen `match_goals` al, en de invoer van de redactie gebruikt die tabel met een markering.
  Een tweede lijst met doelpunten zou op elke plek bijgehouden moeten worden.
  Eén bron per feit houdt een cijfer en de pagina gelijk.
- **Alternatieven:** één tabel met gebeurtenissen met veel lege kolommen (een wissel, een kaart en een doelpunt hebben elk andere velden, en de database kan dan weinig afdwingen); minuten opslaan naast de wissels (twee plekken die uit elkaar kunnen lopen).
- **Later:** zie _De formatie van een team staat in het verslag, en de regel ervoor staat bij de regels van het verslag_ (7 november 2026): #828 liet de formatie buiten het verslag, en dat deed #840 erbij.
  `match_reports` heeft sindsdien `formation_ours` en `formation_opponent`.
- **Later:** zie _De strafschoppenserie van een wedstrijd staat in een eigen tabel, en wordt gecontroleerd tegen de uitslag van de serie_ (7 november 2026): het verslag heeft sindsdien een zesde tabel, `match_shootout_kicks`, met de schoten van de serie.
- **Later:** zie _Een rugnummer mag ontbreken_ (8 november 2026): `match_appearances.shirt_number` mag sinds `0050_make_shirt_number_optional` leeg zijn, en dan telt de sleutel op wedstrijd, team en rugnummer niet voor die spelers.
- **Later:** zie _De minuut van een doelpunt of een gele kaart mag onbekend zijn, die van een rode kaart niet_ (8 november 2026): `minute` van `match_goals` en `match_cards` mag sinds `0051_make_goal_and_card_minute_optional` leeg zijn, en dan ook de blessuretijd.
  De minuut van een wissel en van een gemiste strafschop blijft verplicht, en een minuut ligt dus niet meer bij elke gebeurtenis tussen 1 en 120.
- **Later:** `match_reports` heet sinds #2919 `match_records`; zie _De tabellen van de wedstrijdgegevens krijgen in één keer hun nieuwe naam_ (29 december 2026).
- **Later:** zie _De minuut van een rode kaart en van een wissel mag onbekend zijn_ (30 december 2026): de minuut van een wissel is niet meer verplicht.
