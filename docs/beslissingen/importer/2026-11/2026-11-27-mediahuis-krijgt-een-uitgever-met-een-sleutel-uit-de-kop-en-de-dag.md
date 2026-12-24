# Mediahuis krijgt één uitgever, met een sleutel uit de kop en de dag

- **Datum:** 27 november 2026
- **Besluit:** de elf kranten van Mediahuis hebben `publisher` `mediahuis` (#1711).
  Hun `thread_key` is de dag van publicatie in Nederlandse tijd en een SHA-256 van de kop.
  Voor de hash maken we de kop gelijk: kleine letters, en alles wat geen letter of cijfer is wordt één spatie.
  Daardoor past elke kop in de kolom, en tellen twee lange koppen die alleen aan het eind verschillen als twee verhalen.
  Er is geen migratie: de seed zet de uitgever, en de importer geeft bewaarde berichten bij de eerstvolgende import hun sleutel.
- **Waarom:** hetzelfde artikel krijgt bij elke krant een eigen code, maar bijna altijd dezelfde kop op dezelfde dag (147 van 151 gevallen in een kopie van acceptatie van 25 november 2026).
  De koppen zijn lang en specifiek, en in de telling hadden berichten met dezelfde kop en dag ook dezelfde betaalmuur en relevantie.
  Een sleutel van de importer gebruikt de bestaande samenvoeging van de site.
- **Nadeel:** plaatst één krant op één dag twee berichten met dezelfde kop, dan toont de site alleen het nieuwste.
  Een kop die per krant anders is geschreven, of een artikel op een andere dag, blijft dubbel.
- **Alternatieven:** de kop binnen 48 uur (vangt 4 gevallen meer, maar vraagt een tijdvenster in de query van de site); de kop met de exacte tijd (mist kranten die uren na elkaar publiceren); niets doen en met de hand verbergen.
