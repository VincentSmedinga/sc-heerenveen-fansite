# Automatische correctie staat uit bij zoekvelden, namen, adressen en codes

- **Datum:** 11 november 2026
- **Besluit:** `autoCorrect="off"` staat op de zoekvelden van de site en van Beheer, op de namen van spelers, clubs en stadions in Beheer, op het veld voor een Wikipedia-pagina en op het e-mailadres en de code bij het inloggen; `autoCapitalize="off"` er ook bij waar een hoofdletter fout is (#1141).
  - **Aan het zoekveld:** `/nieuws/zoeken`, `/spelers/zoeken` (gedeeld in `SearchForm`) en de zoekvelden van Berichten, Clubnamen, Stadions, het zoeken van een speler en van een persoon.
  - **Namen:** voornaam, tussenvoegsel (ook `autoCapitalize`) en achternaam van een speler, de naam van een club (Clubnamen en "nieuwe club" bij een wedstrijd) en van een stadion (Stadions en het stadion bij een wedstrijd), en het veld Wikipedia-pagina.
  - **Inloggen:** het e-mailadres en de code, beide met `autoCapitalize="off"`.
  - **Aan gelaten:** lopende tekst, zoals de titel, de intro en de toelichting van een artikel, de toelichting bij het verbergen van een bericht, en de velden van het contactformulier en van een wedstrijd die hier niet staan.
- **Waarom:** de browser verbetert een achternaam of een zoekterm tot een woord dat er niet staat; bij een artikeltekst helpt verbeteren juist.
- **Alternatieven:** overal uit; alleen op het zoekveld van de spelers.
- **Later:** 12 december 2026: de namen in het verslag van een wedstrijd (spelers, bank en doelpuntenmakers in Beheer en bij het live verslag) hebben ook `autoCorrect="off"` en `spellCheck={false}`; de velden voor rugnummers en minuten niet.
  Ook het formulier zelf heeft `autoComplete="off"`: Safari bood de namen uit de contacten van de redacteur aan, ook met `off` op het veld alleen.
  Dat `off` op het formulier is een omweg die niemand in Safari heeft nagekeken (aangevuld 13 december 2026, #2035).
  De lijst met namen van de tegenstander (`datalist`) blijft: dat is een bewuste hulp bij het typen.
