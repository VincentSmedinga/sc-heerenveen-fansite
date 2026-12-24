# De wedstrijden onder de doelpuntenmakers gaan twee keer naar de browser, en dat aanvaarden we

- **Datum:** 13 december 2026
- **Besluit:** de wedstrijden van elke rij staan in de HTML en in de gegevens voor React (RSC), ook als niemand de rij opent (#2035).
  Voor 2008/09, het seizoen met de meeste doelpunten (91), zijn dat 21 rijen en 79 regels.
  De pagina is dan 308 kB in plaats van ongeveer 168 kB, en ingepakt 23 kB in plaats van 17 kB.
  Gemeten op de gebouwde site met de wedstrijden van dat seizoen uit de kopie van acceptatie.
- **Waarom:** de rijen openen meteen, zonder nieuw verzoek, en 5 kB ingepakt is weinig.
- **Alternatieven:** de wedstrijden pas laden als iemand een rij opent; dat vraagt een eigen adres en een wachtstand, voor een klein verschil.
