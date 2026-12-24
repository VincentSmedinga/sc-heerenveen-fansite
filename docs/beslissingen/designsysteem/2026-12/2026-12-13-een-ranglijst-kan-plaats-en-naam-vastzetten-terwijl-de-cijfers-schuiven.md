# Een ranglijst kan plaats en naam vastzetten terwijl de cijfers schuiven

- **Datum:** 13 december 2026
- **Besluit:** een ranglijst die al haar kolommen nodig heeft, kan met `stickyColumns` van `DataTable` `#` en de rijkop vastzetten en de cijfers laten schuiven (#2043).
  De tabel kiest dat zelf, en zonder die keuze verandert er niets.
  - **Alleen waar ruimte is:** een containervraag op het vlak om de tabel zet pas iets vast als het vlak minstens 14 em breed is.
    Een maat in em groeit mee met de tekst van de browser.
    Op een telefoon van 320 pixels staat er dus wel iets vast, en met de tekst op 200 procent niet.
    Het werkt zonder JavaScript.
  - **De namen krijgen hoogstens 65 procent van het vlak**, met plaats erbij, zodat er altijd cijfers te zien zijn.
    Waar het past, is de kolom van de namen 8 em, zodat "sc Heerenveen" op één regel staat en alleen een lange naam afbreekt.
  - **Een woord van een naam breekt nooit middenin**, ook niet waar niets vaststaat.
    Is het langste woord breder dan die 65 procent, dan wordt de kolom zo breed als dat woord.
    Daarom heeft de kolom geen grootste breedte: een woord dat niet mag breken, zou over de cijfers heen steken.
    Pas bij een woord dat bijna zo breed is als het vlak, zijn de cijfers niet meer te zien; de namen van clubs zijn veel korter.
  - **Alleen waar er iets te schuiven is:** een tabel die past, ziet eruit als elke andere.
    De regels hangen aan de `tabindex` die het vlak alleen dan heeft, en zonder JavaScript altijd.
  - **De vaste cellen blijven onder de balken van de pagina:** het vlak houdt hun `z-index` voor zich (`isolation: isolate`).
  - **De kolom van de plaats heeft een breedte die zonder script bekend is:** `DataTable` geeft het aantal cijfers van de laatste plaats mee.
    Daaraan weet de naam hoe ver van de linkerkant hij moet staan.
  - **De lijnen tussen de rijen zijn dan randen van de cellen** (`border-collapse: separate`).
    Met samengevoegde randen blijft de lijn achter als een vaste cel schuift, onder andere in Safari.
  - **Een kaart geeft haar achtergrond mee** (`--hf-card-background`), zodat de vaste cellen dicht zijn op elk vlak van de kaart.
  - **Een link of knop onder de vaste kolommen** heeft een `scroll-margin`, zodat de browser hem tevoorschijn schuift als hij de focus krijgt (2.4.11).
- **Waarom:** in een ranglijst vergelijk je cijfers, en zonder naam weet je niet van welke club ze zijn.
  Met grote tekst op een telefoon zou een vaste naam bijna het hele vlak innemen.
- **Alternatieven:** de hele tabel laten schuiven, zoals andere brede tabellen; kolommen achter "Toon meer".
  De ruimte meten met JavaScript (werkt niet zonder script) of kijken naar de breedte van het venster (een tabel in een smalle kolom telt dan niet).
  Vaste breedtes voor beide kolommen (een tabel die past ziet er dan anders uit dan andere).
  Een lang woord middenin breken, zoals in andere tabellen (een naam leest dan slechter).
  De lijnen bij samengevoegde randen met een schaduw tekenen (weg in geforceerde kleuren).
- **Later:** de `scroll-margin` werkt alleen als de knop buiten het vlak staat.
  Zie _Een sorteerknop met focus is met zijn focusrand helemaal te zien_ (13 december 2026, #2051).
- **Later:** een tabel die zonder de kleinste breedte van de naam past, schuift sinds 14 december 2026 niet meer.
  Zie _Een tabel met vaste kolommen schuift niet als ze in haar vlak past_ (#2079).
- **Later:** op papier staat niets vast (#2112); zie _Op papier schuift een tabel niet, en een te brede tabel wordt kleiner_.
