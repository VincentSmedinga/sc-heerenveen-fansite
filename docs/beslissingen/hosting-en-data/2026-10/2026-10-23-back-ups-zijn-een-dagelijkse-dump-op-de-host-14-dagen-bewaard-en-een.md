# Back-ups zijn een dagelijkse dump op de host, 14 dagen bewaard, en een terugzetting die we één keer echt testen

- **Datum:** 23 oktober 2026
- **Besluit:** een dagelijkse dump op de host, 14 dagen bewaard, plus één dump vlak voor elke deploy, en een terugzetting die we één keer echt testen.
  Geen kopie buiten de host.
  De projecteigenaar splitste het issue (#171) op 26 oktober 2026: de dagelijkse dump, het opruimen, de opdrachten voor een dump en het terugzetten, de documentatie en de proef lokaal kwamen eerst.
  De dump vlak voor het kopiëren in `acceptance.yml` en `production.yml` en de proef op de host van acceptatie volgen in #347, omdat de deploy van productie (#33) nog niet in `main` staat.
- **Waarom:** de gegevens zijn klein en voor het grootste deel opnieuw op te halen.
  Wat niet opnieuw te maken is (het register, later de verborgen berichten en accounts), is klein genoeg voor een dump.
  Een kopie elders vraagt een derde partij of werk van de eigenaar.
  Een dump beschermt tegen een fout in een migratie of een verkeerde actie, niet tegen het verlies van de host zelf.
- **Nadeel:** de dumps staan op dezelfde host als de database en delen de 10 GB met het forum.
  Een dump van een database van 100.000 koppen met een volledig logboek woog 4,1 MB, dus 14 dagen kosten ongeveer 58 MB (zie `docs/back-ups.md`).
- **Gevolg:** de back-up vóór een migratie op productie, die _De site draait de migraties als ze start_ en _De migratie van de versies kan opnieuw draaien, want MariaDB maakt DDL niet ongedaan_ noemen, komt met #347.
- **Alternatieven:** een kopie buiten de host; alleen de back-ups van mijn.host, die we niet kunnen testen.
  We bekijken het opnieuw als er accounts en berichten bijkomen.
- **Later:** zie _De kopie van acceptatie naar productie is de proef van het terugzetten op de host_ en _De dump voor een deploy en voor een import is één script, en alleen de deploy slaat over en probeert opnieuw_.
  De proef op de host is dus geen proef op acceptatie, en de dump voor een deploy is er.
