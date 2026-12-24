# De Uitblinker van het jaar is de speler met het hoogste seizoencijfer, ook voor de oude seizoenen

- **Datum:** 22 november 2026
- **Besluit:** de winnaar van een seizoen is de speler met het hoogste seizoencijfer, volgens dezelfde regel als de ranglijst op Spelers › Cijfers: het gemiddelde van alle cijfers van het seizoen.
  Vanaf 2001/02 telt een speler alleen mee met minstens drie wedstrijden met minstens vijf cijfers, de drempel van de spelerspagina (#1466).
  Voor 1998/99 tot 2000/01 beslist het bewaarde seizoencijfer.
  Bij een gelijk seizoencijfer, op twee decimalen, staan beide spelers in dezelfde rij, met "en" ertussen.
  Een seizoen krijgt zijn winnaar pas als het voorbij is, zoals eerder.
  Het lopende seizoen houdt "Na het seizoen", en een voorbij seizoen waarin geen speler meetelt, heeft geen rij.
  De namen van de acht uitblinkers worden niet meer overgetypt van de oude pagina: de lijst in de code, het veld `winners` in `season-ratings.json` en de stap van de import die ze opsloeg en toetste zijn weg.
  De naam "Uitblinker van het jaar" en het adres `/fans/uitblinker/van-het-jaar` blijven.
- **Waarom:** zo hoeft niemand namen over te typen en volgen oude en nieuwe seizoenen één regel.
  Een telling in de bestanden van de oude site laat zien dat elk seizoen van 1998/99 tot en met 2006/07 zo precies één winnaar krijgt, zonder gelijke stand.
  In 2006/07 hebben twaalf spelers genoeg wedstrijden met cijfers, ook al heeft de oude site maar zeven wedstrijden van dat seizoen.
- **Alternatieven:** de acht namen overtypen van de oude pagina (kost handwerk en kan afwijken van de cijfers); een drempel van zes wedstrijden voor de titel (strenger dan een seizoencijfer, en de oude seizoenen hebben soms minder wedstrijden met cijfers); bij een gelijke stand de speler met minder cijfers kiezen.
- **Let op:** migratie 0108 haalt de tabel `old_season_winners` weg.
  Zij was altijd leeg, want de namen zijn nooit overgetypt.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
