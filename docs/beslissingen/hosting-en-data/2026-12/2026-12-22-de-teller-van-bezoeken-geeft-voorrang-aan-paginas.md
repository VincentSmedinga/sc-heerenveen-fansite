# De teller van bezoeken geeft voorrang aan pagina's

- **Datum:** 22 december 2026
- **Besluit:** de teller telt hoogstens één bezoek tegelijk en slaat een bezoek over als er geen vrije verbinding is of als er al iemand wacht.
  Dat geldt ook voor de overgeslagen verzoeken (een bot).
  Een bezoek dat is overgeslagen, komt niet terug, en de proxy geeft de pagina nooit uit handen voor de database.
  Het logboek van de app krijgt hoogstens één regel per minuut met het aantal bezoeken dat zo is overgeslagen, apart voor 'geen verbinding vrij' en 'de teller was bezig'.
- **Waarom:** een telling is toch bij benadering, en een crawler pakt anders de verbindingen van echte pagina's.
- **Alternatieven:** het bezoek in het geheugen bewaren en later schrijven (meer code en geheugen voor een telling die toch bij benadering is).
- **Keuze bij het bouwen:** de teller vraagt vóór een bezoek of er een verbinding vrij is, en doet daarna de queries van dat bezoek (drie tot zeven) één voor één, elk op een verbinding uit de pool.
  Er wacht dus nooit meer dan één query van de teller in de wachtrij, maar een bezoek houdt geen verbinding vast tussen zijn queries.
  Eén verbinding voor het hele bezoek zou de teller aan een verbinding binden tot de tijd om te wachten voorbij is.
  De teller vraagt de pool naar een vrije verbinding via de lijsten van de driver zelf (`hasFreeConnection`), want de driver heeft daar geen openbare vraag voor.
  Verandert de driver die lijsten, dan antwoordt de functie "vrij" en blijft het tellen werken.
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): de teller is weg, en `hasFreeConnection` ook.
