# De schakelaar voor het verversen staat onder de knop

- **Datum:** 30 november 2026
- **Besluit:** in de verversingskaart staat "Ververs automatisch" op elk scherm op een eigen regel onder "Ververs nu" (#1756).
- **Waarom:** de volgorde is op elk scherm gelijk, en de gewone ruimte van een kaart is genoeg.
- **Alternatieven:** naast elkaar met ruimte ertussen, en onder elkaar op een smal scherm (vraagt misschien een nieuw onderdeel voor de indeling).
- **Keuzes bij het bouwen** (30 november 2026):
  - **Een eigen alinea:** de knop en de schakelaar staan elk in een `Text`, want de flow van de kaart zet ruimte tussen blokken en zij staan anders op één regel.
    De schakelaar houdt zo zijn eigen breedte als klikvlak.
  - **De melding en de uitslag:** hun omhulsel `Contents` is zelf een flow (`hf-flow`), want de flow van de cel raakt kaarten in een omhulsel zonder vorm niet.
    De site krijgt geen eigen CSS.
  - **De verborgen regel** (`LiveState`) staat op een wedstrijd die live is achteraan in dat omhulsel, zodat de uitslag de middelste ruimte houdt tot de verversingskaart.
    Op een andere pagina staat hij vóór de uitslag: als laatste kind van de cel gaf hij de uitslag een marge boven op de ruimte tussen de cellen.
