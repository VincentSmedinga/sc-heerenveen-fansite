# De code uit de mail is één veld dat als zes vakjes is getekend

- **Datum:** 20 november 2026
- **Besluit:** CodeInput is één invoerveld dat als zes vakjes is getekend, geen zes aparte velden (#1496).
  - Het veld heeft `autocomplete="one-time-code"` en `inputmode="numeric"`.
    Met JavaScript houdt het alleen de cijfers, hoogstens zes.
    Wie de code ontvangt, accepteert ook spaties, want zonder JavaScript blijft een ingetikte spatie staan.
  - De vakjes zijn tekening: ze staan achter het veld, en de cijfers van het veld staan zo ver uit elkaar dat elk in het midden van een vakje valt.
    Het vakje dat aan de beurt is, is gemarkeerd.
  - Bij een fout staan alle zes de vakjes in de foutkleur met een dikkere rand.
    De foutmelding zelf staat in het Field, dus kleur is nooit het enige teken.
- **Waarom:** een screenreader hoort één veld, plakken en de code die het toetsenbord voorstelt werken, en het werkt zonder JavaScript.
- **Alternatieven:** zes losse velden (breekt plakken en autofill en leest slecht voor); één gewoon tekstveld zonder vakjes (werkt, maar is minder duidelijk over het aantal cijfers).
- **Later:** (23 november 2026, #1599) de letterafstand komt ook na het zesde cijfer, waardoor het veld na het zesde cijfer opzij scrolde en de cijfers uit hun vakjes stonden.
  Het veld is nu één vakje en één tussenruimte breder dan de vakjes, en het element eromheen knipt dat stuk weg.
  De focusring staat daarom om dat element, niet om het veld, en omsluit nog steeds alle zes de vakjes.
  Het besluit zelf, één veld dat als zes vakjes is getekend, blijft.
