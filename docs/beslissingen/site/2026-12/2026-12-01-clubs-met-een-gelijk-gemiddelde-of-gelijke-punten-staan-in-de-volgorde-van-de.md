# Clubs met een gelijk gemiddelde of gelijke punten staan in de volgorde van de KNVB

- **Datum:** 1 december 2026
- **Besluit:** op Het makkelijkst en Het moeilijkst beslissen bij een gelijk gemiddelde de verliespunten, het doelsaldo, de doelpunten voor en dan de naam (#1849).
  - **Het makkelijkst:** het hoogste gemiddelde, de minste verliespunten, het beste doelsaldo, de meeste doelpunten voor.
  - **Het moeilijkst:** dezelfde volgorde andersom, behalve de naam, die van A tot Z blijft lopen.
  - **Verliespunten** zijn 3 per gespeelde wedstrijd, min de behaalde punten.
    Het doelsaldo en de doelpunten voor zijn de cijfers van de lijst, zonder strafschoppen.
  - **Eén plek:** de volgorde staat in `compareTies` in `apps/site/src/opponents.ts`.
- **Waarom:** [artikel 17 lid 1 van de KNVB](https://www.knvb.nl/downloads/bestand/27557/uitvoerings--wijzigingsbesluit---competitiebestuur-betaald-voetbal) (versie van november 2022) gebruikt tijdens de competitie punten, verliespunten, doelsaldo, doelpunten voor, onderling resultaat en dan het alfabet.
  Het is de officiële volgorde die rekening houdt met het aantal wedstrijden.
  Onderling resultaat zegt niets, want het gaat om tegenstanders van één club.
- **Nadeel:** bij een gelijk gemiddelde boven 0 en onder 3 staat bij Het makkelijkst de club met de minste wedstrijden voor, andersom dan eerder.
  Bij 3,00 heeft niemand verliespunten en beslist het doelsaldo.
- **Alternatieven:** de volgorde van het WK 2026 van de FIFA (begint met het onderlinge resultaat en kent geen aantal wedstrijden); de meeste wedstrijden voor op beide kaarten (zoals eerder); het doelsaldo vóór de verliespunten.
