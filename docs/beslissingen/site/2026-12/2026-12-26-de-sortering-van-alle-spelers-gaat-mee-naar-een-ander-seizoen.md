# De sortering van Alle spelers gaat mee naar een ander seizoen

- **Datum:** 26 december 2026
- **Besluit:** kiest een bezoeker op Alle spelers een ander seizoen, dan blijft de tabel gesorteerd op dezelfde kolom en in dezelfde richting (#2665).
  - **In het adres:** `?sorteer=` noemt de kolom, ook `naam`, en `&richting=omgekeerd` draait de richting van de eerste klik om.
    Zonder `?sorteer=` en zonder klik komt er niets in het adres.
  - **In de tabel:** `DataTable` heeft de optie `sortFields`: verborgen velden die met het `form`-attribuut bij de seizoenkiezer horen.
    De server zet ze al neer, dus het werkt ook zonder JavaScript.
  - **Onbekend:** de route en de pagina nemen alleen bekende waarden over.
- **Waarom:** wie seizoenen vergelijkt, kijkt naar dezelfde kolom.
- **Alternatieven:** laten zoals het is; een klik op een kop in het adres zetten (buiten het issue); een functie van de tabel naar de kiezer doorgeven (een pagina van de server kan dat niet).
