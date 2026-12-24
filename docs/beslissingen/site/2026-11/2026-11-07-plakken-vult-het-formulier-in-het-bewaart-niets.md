# Plakken vult het formulier in, het bewaart niets

- **Datum:** 7 november 2026
- **Besluit:** op `/beheer/wedstrijden/<nummer>/verslag/plakken` plakt de beheerder een tekst en krijgt het formulier van het verslag terug met alles ingevuld en wat de site niet kon lezen gemarkeerd (#830).
  De ingang is de kaart "Tekst plakken" in de zijbalk van het scherm van het verslag.
  Wat er dan staat, bewaart hij met dezelfde knop en dezelfde controle als bij een verslag dat hij met de hand invulde (`submitReport`).
  Plakken schrijft niets: niet het verslag, niet de doelpunten, niet de selectie en niet het logboek, en de tekst wordt nergens bewaard.
- **Waarom:** één controle en één plek waar iets wordt bewaard, dus geen tweede manier om een fout verslag in de database te krijgen.
  Een fout in de tekst kost een correctie in het formulier, geen nieuwe tekst.
- **Alternatieven:** de tekst direct bewaren (de controle zou dan twee keer bestaan); alleen een voorbeeld tonen en de tekst bewaren zonder formulier (een kleine fout betekent alles opnieuw plakken).
- **Keuzes bij het bouwen** (7 november 2026):
  - **Eén actie voor het hele scherm:** `submitPaste` beantwoordt de twee posts van het scherm, de tekst en daarna het formulier van het verslag, en heeft daarvoor één `useActionState`.
    Met een tweede hook voor het formulier valt een post zonder JavaScript terug op het lege veld voor de tekst, omdat het antwoord dan bij een hook hoort die niet draait.
    De post van het formulier is `submitReport` van het scherm van het verslag, en zijn antwoord vervangt het formulier in dezelfde staat.
    Het werkt zonder JavaScript.
    De lijst "Niet gelezen" en de keuzes staan in een kaart boven het formulier die de focus krijgt, en elke twijfel staat ook als fout bij zijn veld, omdat de controle van het formulier "kies een speler" al zegt.
    Een fout in het veld voor de tekst of bij het vakje om te vervangen staat in een lijst van fouten die de focus krijgt, zoals bij het formulier.
  - **De waarden die het formulier krijgt:** de status is `bezig`, de bron blijft die van het verslag dat er al is, en de kant van de tegenstander staat op ja als de tekst elf spelers in zijn opstelling heeft.
    De controle van het formulier loopt over wat er staat, dus wat nog ontbreekt (zoals doelpunten die niet kloppen met de uitslag) staat meteen als fout bij het veld.
