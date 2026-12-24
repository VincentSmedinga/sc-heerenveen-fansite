# Een naam wordt eerst op rugnummer gezocht, dan op de naam, en een twijfel is een keuze, geen gok

- **Datum:** 7 november 2026
- **Besluit:** een speler van ons komt eerst via zijn rugnummer in de selectie van het seizoen, dan via de volledige naam, dan via de zoekterm (de achternaam, `search_term`, zonder hoofdletters en accenten) (#830).
  Is er niet precies één speler, dan staat hij in het formulier als "kies een speler", met de gevonden namen onder "Kies een speler" in de kaart boven het formulier.
  Een regel die niet te lezen is, komt in een lijst "Niet gelezen" met zijn regelnummer en de reden, en verandert niets.
  Er wordt nooit een speler aan de selectie toegevoegd zonder dat de beheerder dat zelf kiest.
- **Waarom:** precisie.
  Een speler die verkeerd wordt gekoppeld is erger dan een veld dat leeg blijft, want niemand ziet het.
- **Keuzes bij het bouwen** (7 november 2026):
  - **Rugnummer en naam samen:** staan er een rugnummer en een naam, dan telt het rugnummer als de naam bij die speler past: de hele naam, de achternaam, of hele woorden van zijn naam (`Joost` of `Aken` bij Joost van Aken).
    Een stuk van een woord telt niet: `Voskuilen` past niet bij een Vos.
    Past de naam bij een andere speler of bij niemand, dan zijn het twee spelers of een twijfel, en kiest de beheerder.
  - **Een speler die niet in de selectie staat:** het formulier krijgt "kies een speler" met de naam in het verborgen veld, dus "Andere speler" kiezen laat de naam zien.
    De beheerder voegt hem toe door dat te kiezen en op te slaan, zoals bij een verslag dat hij met de hand invulde; het scherm doet dat nooit zelf.
  - **Een verwijzing in een regel** (de speler van een wissel, kaart, strafschop, doelpunt of assist) zoekt in de opstelling en de bank van het verslag zelf: op rugnummer, dan op de naam, dan op de achternaam.
    Meer spelers is een keuze, geen speler is "niet gelezen" (bij de assist een keuze, want de rest van het doelpunt klopt).
  - **De achternaam van een speler uit de selectie** is zijn zoekterm; zonder zoekterm is het de laatste woorden van de naam vanaf het eerste woord in kleine letters (`van Aken`), en anders het laatste woord.
