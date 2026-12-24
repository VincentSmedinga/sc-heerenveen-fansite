# De tekst onder de grafiek van Verloop op de ranglijst heeft vaste vormen

- **Datum:** 9 november 2026
- **Besluit:** de tekst onder de grafiek van "Verloop op de ranglijst" is een beschrijvingslijst voor Hoogste en Laagste, zonder "Totaal verschoven" (#1015).
  Eén hoofdtrainer staat in een alinea, meer hoofdtrainers staan in een alinea met een lijst.
  De tabel in de uitklapper bestaat uit twee tabellen die altijd naast elkaar staan, met ronde 1 bovenaan.
  - **De beschrijvingslijst:** "Hoogste" met "plek 8, ronde 24, 28 en 30–32" en "Laagste" met "plek 16, ronde 9" (`placeLines` in `src/placeHistory.ts`).
    Hadden we na elke ronde dezelfde plek, dan staat er één paar: "Plek" met "3, alle rondes".
    De functie `totalShift` is weg.
  - **Eén hoofdtrainer:** de alinea "Hoofdtrainer: Johnny Jansen", met "(interim)" erachter waar dat zo is, zonder rondes of plek.
  - **Meer hoofdtrainers:** de alinea "Hoofdtrainers:" en een lijst met opsommingstekens.
    Elk item heeft de naam op de eerste regel en de rondes en de plek op de tweede, in de gedempte tekst: "Ronde 1–20 · plek 15 → 10".
    Een trainer zonder wedstrijd heeft alleen de naam.
  - **De tabellen:** de eerste heeft ronde 1 tot en met de helft van de rondes van het seizoen, naar boven afgerond (1–17 bij 34 rondes), de tweede de rest.
    Ze staan in een `DataTable.Group` en tonen de rondes tot de laatste complete ronde, zodat een seizoen met 17 rondes of minder één tabel heeft.
    Elke tabel heeft een eigen bijschrift met haar rondes, zoals "na ronde 18 tot en met 34".
- **Waarom:** vaste vormen lezen sneller dan zinnen met komma's en regeleinden, en een schermlezer kent een beschrijvingslijst en een lijst.
  Twee tabellen naast elkaar blijven op een telefoon leesbaar, drie worden te smal.
  "Totaal verschoven" voegde weinig toe aan de twee plekken erboven.
- **Alternatieven:** drie tabellen (te krap in sommige omgevingen); de oude regels houden met een andere opmaak; een beschrijvingslijst alleen voor deze kaart (een tweede onderdeel dat lijkt op het eerste).
- **Later:** zie _Verloop op de ranglijst wacht niet op een uitgestelde wedstrijd_ in `site/` (14 december 2026, #2119): de tabellen tonen de rondes tot de laatste ronde met een plek, niet meer tot de laatste complete ronde.
