# sc Heerenveen staat met een lege club in `club_home_grounds`

- **Datum:** 16 november 2026
- **Besluit:** sc Heerenveen is geen tegenstander en staat niet in `clubs`.
  Zijn thuisvelden staan in `club_home_grounds` met een leeg `club_id`, en de code bewaakt dat er één reeks is, in een transactie (`replaceHomeGrounds`), omdat een UNIQUE-sleutel op een lege waarde meer rijen toelaat.
  Een wedstrijd waarin sc Heerenveen thuis speelt, heeft dus een lege thuisclub voor `findStadium`.
- **Waarom:** een rij voor sc Heerenveen in `clubs` zou in elke lijst van tegenstanders opduiken.
- **Alternatieven:** een rij voor sc Heerenveen in `clubs`, met een uitzondering in elke lijst.
- **De velden:** Sportpark Noord, dat vanaf 1986/87 ook Abe Lenstra Stadion heet (de dag in 1986 kennen we niet; onze wedstrijden beginnen in 1990, dus het maakt voor de koppeling niet uit), en het nieuwe Abe Lenstra Stadion vanaf het seizoen 1994/95, met de inhuldiging van 20 augustus 1994 in de toelichting.
