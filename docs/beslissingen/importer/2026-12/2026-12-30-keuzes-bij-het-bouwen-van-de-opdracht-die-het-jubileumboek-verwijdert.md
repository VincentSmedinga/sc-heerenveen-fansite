# Keuzes bij het bouwen van de opdracht die het jubileumboek verwijdert

- **Datum:** 30 december 2026
- **Besluit:** de Builder maakte deze keuzes, die de specificatie openliet.
  - **Kijken is een echte run die we terugdraaien.**
    Zonder `--yes` draait dezelfde code in een transactie die niets achterlaat.
  - **Doelpunten die blijven door de invoer van de redactie**, krijgen hun koppeling met de spelers op naam terug.
  - **Een cijfer van een fan** verhuist naar dezelfde speler; stond die niet in de oude wedstrijd, dan gaat het weg.
  - **Is iets uit de bewaarde rij intussen weg**, dan zoekt de opdracht de scheidsrechter en het stadion opnieuw op hun tekst.
    Een club blijft de huidige, en een speler of persoon die weg is, laat de naam zonder link.
  - **Een voorstel wordt alleen heropend** als de run van het boek het afsloot: binnen tien minuten na het bewaren, en niet op een moment van de redactie.
    Elk ander afgesloten voorstel blijft liggen, en de opdracht noemt het.
  - **Een cijfer van voor het boek komt terug**, tenzij dezelfde fan nu een cijfer voor die speler heeft.
    Is het account intussen gesloten, dan komt het terug zonder fan, en telt het mee zoals het bewaard was.
    Was dat account eerst geblokkeerd en daarna gesloten, dan telt een cijfer uit de bewaarde rij dus weer mee.
  - **Een club met een artikel op Wikipedia blijft**, ook zonder wedstrijd, want het boek geeft een club geen artikel.
    Ook een club met een naamperiode, een thuisstadion of een selectie blijft, want die kan de redactie zelf hebben ingevuld.
    Aan een scheidsrechter is niet te zien of hij er al was.
  - **De score van de selectie telt de opdracht opnieuw**, want de import leidt haar af van de wedstrijden.
- **Waarom:** zo is de database na het verwijderen weer zoals voor de import, zonder te raden wat iemand anders deed.
  Ook andere code sluit een voorstel af met dezelfde reden.
- **Alternatieven:** apart uitrekenen wat er zou gebeuren (twee stukken code die uit elkaar kunnen lopen);
  elk voorstel heropenen (dan komen ook voorstellen terug die de redactie zelf afsloot).
