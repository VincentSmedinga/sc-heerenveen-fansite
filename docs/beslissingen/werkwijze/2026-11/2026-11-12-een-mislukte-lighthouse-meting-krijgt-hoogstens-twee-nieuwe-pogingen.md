# Een mislukte Lighthouse-meting krijgt hoogstens twee nieuwe pogingen

- **Datum:** 12 november 2026
- **Besluit:** `scripts/lighthouse.js` probeert een meting die faalt opnieuw, hoogstens twee keer extra (#1174).
  Het script kijkt alleen naar de afsluitstatus van de Lighthouse-CLI, dus elke fout van de CLI telt.
  Komt de fout elke keer terug, dan faalt de run zoals voorheen.
  Het logboek meldt hoe vaak een meting opnieuw is geprobeerd.
- **Waarom:** in vijf van de zes runs tot en met 12 november 2026 faalde één meting met `NO_NAVSTART`, elke keer op een andere pagina, en Lighthouse raadt zelf aan opnieuw te draaien.
  Een run die elke dag rood is door ruis, laat een echte achteruitgang verdwijnen.
- **Alternatieven:** de hele run opnieuw laten draaien; dat kost veel meer machinetijd.
  Fouten van Lighthouse negeren; een echt probleem blijft dan onzichtbaar.
- **Later:** dit vult _We meten zelf, elke dag, met een vast budget voor wat kan en een melding voor tijd_ aan, voor een meting die faalt door een fout van Lighthouse zelf.
- **Later:** zie _Lighthouse herkent de wachtpagina aan de HTML die het zelf kreeg_ (29 november 2026): een meting die de wachtpagina kreeg, of die slaagde zonder HTML te bewaren, krijgt geen nieuwe poging.
  Voor elke andere fout blijft deze beslissing gelden.
