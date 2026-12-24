# De knop voor licht en donker, de knop naar boven en de supporterknop delen één ronde knop, `RoundButton`

- **Datum:** 20 november 2026
- **Besluit:** `ThemeButton`, `Page.TopLink` en de nieuwe `AccountButton` zijn gebouwd op één component, `RoundButton` (#1490).
  - `RoundButton` is een knop, of met `href` een link, met alleen een pictogram en een naam in `label`.
  - De eigenschap `surface` kiest de kleuren: `page` die van een link, `header` die van het donkerblauw van de header.
    `ThemeButton` en `AccountButton` staan op de header, `Page.TopLink` op de pagina.
  - `round-button.css` heeft de maat, de vorm, de kleuren, de rand en de vulling, en de kleine maat.
    `theme-button.css` houdt alleen de wissel van de zon en de maan, `top-link.css` alleen wanneer de knop er is.
  - Op het oog verandert er niets aan `ThemeButton` en `Page.TopLink`: hun schermafbeeldingen in licht en donker, in rust, onder de muis, met focus en ingedrukt, zijn voor en na gelijk tot op de pixel.
- **Waarom:** drie knoppen die er hetzelfde uitzien, zijn één onderdeel.
  Anders loopt de opmaak uit elkaar.
- **Alternatieven:** de supporterknop een eigen opmaak geven (drie plekken om gelijk te houden).
