# Twee bekerwedstrijden staan bij ons verkeerd, en dezelfde lijst zet ze goed

- **Datum:** 2 december 2026
- **Besluit:** de groepswedstrijd tegen Emmen van 12 augustus 1995 was thuis en is met 2-1 gewonnen, en de wedstrijd bij NEC van 11 februari 1998 was uit en is met 3-1 gewonnen (#1866).
  Het archief van de Fansite had Emmen als uit en met 1-2 verloren, en NEC als thuis.
  Die twee regels in `old-site-cup-rounds.ts` hebben een `correction` met de kant en de volgorde van de uitslag zoals Wikipedia ze heeft.
  De stap leest de wedstrijd dan zo, en laat de wedstrijd van het bestand zelf ongemoeid, zodat de andere stappen hem op zijn eigen code blijven vinden.
  De rij wordt bij de eerste import na de migratie op de ronde gevonden en aangepast.
- **Waarom:** twee bronnen zeggen hetzelfde.
  De pagina's van de KNVB Beker en van sc Heerenveen in het seizoen op de Nederlandse Wikipedia noemen bij Emmen sc Heerenveen als thuisclub in het Abe Lenstra Stadion (2-1), en bij NEC als thuisclub in het Goffertstadion (1-3).
  Worldfootball.net heeft Emmen thuis met 2-1, en NEC thuis met 1-3 (die site dateert de wedstrijd op 10 februari 1998).
  Alle drie de groepswedstrijden van 1995/96 stonden als uit, wat in een groep van vier niet past.
- **Alternatieven:** de bestanden van de oude Fansite aanpassen (ze bewaren de feiten van de oude database zoals ze waren); `oldSiteResultCorrections` (die zet alleen een uitslag goed, geen kant).
- **Later:** ook de wedstrijd tegen GVVV van 29 september 1992 stond met de verkeerde kant en heeft nu een `correction` (27 december 2026).
