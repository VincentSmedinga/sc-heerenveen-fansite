# Alle spelers nummert zijn rijen

- **Datum:** 7 december 2026
- **Besluit:** de tabel Alle spelers op Spelers › Speeltijd heeft een eerste kolom met een nummer per rij: 1 voor de bovenste speler, 2 voor de volgende, enzovoort (#1998).
  De kolom staat in `PlayerFiguresTable` zelf, met de kop "#" en voor een schermlezer "plaats", in een `PlaceCell`, zoals de andere ranglijsten.
  Spelers met evenveel minuten hebben elk een eigen nummer.
- **Waarom:** het issue vraagt een nummer per rij, en de tabel is een lijst om een speler op te zoeken, geen ranglijst.
  Een eigen nummer per rij zegt hoe ver je in de lijst bent.
- **Alternatieven:** gedeelde plaatsen bij evenveel minuten, met ⋮ zoals in `TopScorersTable` (onderaan staan dan veel spelers met 0 minuten op één plaats); het nummer alleen op de site en niet in het component (de tabel komt maar op één plek voor).
- **Later:** zie _De kaarten heten Speeltijd per speler en Beslissing_.
