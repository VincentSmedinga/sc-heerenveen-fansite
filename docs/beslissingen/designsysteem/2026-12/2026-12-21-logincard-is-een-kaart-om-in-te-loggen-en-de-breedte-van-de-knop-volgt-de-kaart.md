# `LogInCard` is één kaart om in te loggen, en de breedte van de knop volgt de kaart

- **Datum:** 21 december 2026
- **Besluit:** `LogInCard` (Patronen) is een Card met het oppervlak `warm` (Sand), de kop "Inloggen", één zin en het formulier, los op een pagina en in een andere kaart.
  Binnen een andere kaart heeft hij minder padding en staat hij verder van wat erboven staat: die ruimte komt uit de flow (`flow.css`), niet uit een marge van het onderdeel.
  De kaart is een container: in een smalle kaart is de knop in `Form.Actions` zo breed als de kaart, en daarna zo breed als zijn tekst.
  Het veld is niet breder dan een adres nodig heeft.
  `Icon` heeft `person-plus`, en `Button` en `Link` kunnen het als `icon` krijgen: bij de knop voor, bij de link achter de tekst.
  `Form` heeft `narrow` voor een formulier met korte antwoorden: de knop erin is zo breed als het formulier waar dat smaller is dan zijn maximum, en anders zo breed als zijn tekst.
- **Waarom:** dezelfde kaart staat in een brede zijkolom en op een telefoon, en het scherm zegt dan niets over de ruimte die de kaart heeft.
  Een container-query doet wat een media-query niet kan.
- **Alternatieven:** twee varianten, los en genest; de breedte van de knop volgt het scherm; een marge op de kaart voor de ruimte erboven (de flow beslist de ruimte, niet het onderdeel).
