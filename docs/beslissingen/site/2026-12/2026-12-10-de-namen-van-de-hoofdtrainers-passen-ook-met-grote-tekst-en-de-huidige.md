# De namen van de hoofdtrainers passen ook met grote tekst, en de huidige hoofdtrainer krijgt als eerste een rij

- **Datum:** 10 december 2026
- **Besluit:** boven Seizoen voor seizoen op Historie raken twee namen van hoofdtrainers elkaar niet, ook niet met de tekstgrootte van de browser op 200 procent of met de tekstafstand van WCAG 1.4.12 (#2029).
  - **Minder namen:** past een naam in geen enkele rij, of is hij breder dan de plot, dan blijft hij weg.
    Namen worden niet kleiner, niet schuin en niet afgekort, en de naamzone krijgt niet meer rijen.
    Het lijstje onder de grafiek noemt alle hoofdtrainers met hun periode.
  - **Altijd de tekstafstand:** de breedte van een naam telt de letterafstand van 1.4.12 mee (0,12 em per teken), ook met gewone tekst, net als de getallen onder de as (#1794).
    De server weet niet of een bezoeker die afstand heeft ingesteld.
  - **De huidige hoofdtrainer eerst:** de naam van het laatste vlak dat in de grafiek staat, wordt als eerste geplaatst.
    Daarna volgen de vaste hoofdtrainers in de volgorde waarin ze begonnen, en dan de interim-periodes van lang naar kort.
  - **Wat de berekening geeft:** met de 18 echte periodes staan er 6 namen op 320 pixels met tekst op 200 procent, 7 op 390 pixels, 10 op een telefoon van 320 pixels met gewone tekst, 16 op een tablet en alle 18 op een brede kaart.
    Met gewone tekst staan er op een telefoon van 320 pixels dus 10 in plaats van 13, en op een tablet 16 in plaats van 17.
  - **Keuzes bij het bouwen** (13 december 2026):
    - `nameRowsOf` rekent de rijen uit voor de zeven breedtestappen van `BarChart` (zie `designsysteem/`).
      De smalste is de plot van een venster van 320 pixels met tekst op 200 procent: 190 pixels, ongeveer 5,9 rem.
    - `e2e/coach-slices.spec.ts` meet de plots per stap, en de namen met tekst op 200 procent op 320, 390, 480 en 600 pixels en met de tekstafstand op 320 en 360 pixels.
      Voor een echte test krijgt de grafiek van de controle een plek per seizoen sinds 1990/91: `e2e/final-places.ts` zet ook onze rij van 1990/91 in de database.
- **Waarom:** de namen liepen met grote tekst door elkaar en staken over de rand, omdat de rijen in pixels waren uitgerekend voor een plot die met grotere tekst veel smaller is.
  Naar de huidige hoofdtrainer kijkt een bezoeker het eerst, en met de oude volgorde viel zijn naam op een telefoon als eerste weg.
- **Alternatieven:** meer rijen op een smalle grafiek (de naamzone wordt dan hoger dan de grafiek zelf); kleinere of schuine namen; alleen rekening houden met de tekstgrootte (op 320 en 360 pixels met de tekstafstand raken dan nog namen elkaar); de oude volgorde houden.
- **Nadeel:** met gewone tekst staan er minder namen dan eerst, omdat de letterafstand altijd meetelt.
  De HTML van de kaart is iets groter, omdat elke naam per stap een rij meekrijgt.
