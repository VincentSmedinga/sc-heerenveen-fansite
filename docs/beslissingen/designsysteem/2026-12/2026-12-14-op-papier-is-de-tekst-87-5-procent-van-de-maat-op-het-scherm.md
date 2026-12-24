# Op papier is de tekst 87,5 procent van de maat op het scherm

- **Datum:** 14 december 2026
- **Besluit:** op papier is de tekst 87,5 procent van de maat op het scherm, zodat de gewone tekst in Chrome 10,5 punt is (#2128).
  - **De maat:** `print.css` zet `font-size: 87.5%` op `:root`.
    Het is een deel van de eigen maat van de lezer, en ruimte in `rem` krimpt mee.
    Het getal staat in het token `--hf-paper-font-size`.
  - **De kolom:** de kolom van de pagina houdt haar breedte.
    Daarvoor is `--hf-content-max-width` op papier 38 rem gedeeld door 0,875.
  - **Tabellen:** `TableScroll` meet op het scherm, met de grote tekst.
    Een kaart heeft op papier 564 pixels, en dat telt op het scherm als 644.
    Een tabel wordt alleen kleiner als ze dan nog te breed is, tot niet minder dan 80 procent van haar maat op papier.
  - **Namen:** een ranglijst met vaste kolommen, dus een tabel met plaatsen, wordt altijd gemeten met 8 em voor de namen, en houdt die op papier.
    Nu is dat alleen de eeuwige Eredivisiestand.
    De eeuwige Eredivisiestand komt daarmee op 95 procent.
    In Chrome en Firefox staat dan één club op twee regels.
- **Waarom:** 10,5 punt leest goed op papier en scheelt vellen.
  In een smallere kolom zou een brede tabel bovenop de kleinere tekst nog evenveel krimpen als eerst.
- **Nadeel:** een kop die met de breedte meegroeit, is op papier ongeveer 89 procent.
  In `rem` is de kolom op papier breder dan op het scherm.
  Chrome en Safari zetten daardoor de vier kerncijfers van de historie naast elkaar.
- **Alternatieven:** de maat van nu (12 punt); 75 procent (9 punt, de kleine tekst komt dan onder 8 punt); alles verkleinen met `zoom`, ook beelden en lijnen; de kolom mee laten krimpen (een wedstrijd kost dan een vel meer); de namen op volle grootte laten afbreken (13 van de 33 clubs op twee regels, ook "sc Heerenveen").
