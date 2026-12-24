# De regels voor een verslag staan op één plek, in `packages/shared`

- **Datum:** 7 november 2026
- **Besluit:** `checkMatchReport` in `@fansite/shared/match-report` neemt een verslag met de gegevens van de wedstrijd, zonder database, en geeft de fouten en de waarschuwingen terug, elk met een code, de plek en een Nederlandse tekst (#828).
  Het beheer (#829), het plakken (#830) en de pagina (#831) gebruiken dezelfde functie.
  - **De fouten:**
    - een kant die af is, heeft precies 11 spelers in de opstelling, en rugnummers die binnen de kant verschillend zijn;
    - hoogstens één aanvoerder per kant;
    - een wissel haalt iemand eruit die op dat moment op het veld staat (in de opstelling of eerder ingevallen, nog niet gewisseld of van het veld gestuurd), en brengt iemand in van de bank die nog niet speelde;
    - niemand komt twee keer binnen of gaat twee keer eruit;
    - een kaart gaat naar iemand die op het veld staat of op de bank zit; wie een rode of geel-rode kaart kreeg, krijgt er daarna geen meer, en geel-rood volgt op precies één gele kaart;
    - wie scoort, een assist geeft of een strafschop mist, staat op dat moment op het veld; een eigen doelpunt is van een speler van het andere team dan het team dat het doelpunt krijgt;
    - een assist komt van een andere speler uit hetzelfde team als de scorer, en niet bij een strafschop of een eigen doelpunt;
    - een minuut ligt tussen 1 en 90 (45+x en 90+x zijn blessuretijd van een helft), of tussen 91 en 120 als de wedstrijd een verlenging had; de blessuretijd is 1 tot en met 15 minuten;
    - de doelpunten per kant komen samen op de uitslag, op dezelfde manier als het formulier van de wedstrijd dat nu al controleert;
    - alleen een gespeelde wedstrijd heeft een verslag.
      Later gaat dit ook op voor een wedstrijd die nog wordt gespeeld (zie de **Later:**-regel onder dit besluit).
  - **De waarschuwingen** (ze houden "klaar" niet tegen): meer dan vijf wissels van één team in de reguliere tijd, en een kant die af is met een bank van minder dan vijf spelers.
  - **Bezig en klaar:** een verslag met status `bezig` mag fouten hebben, zodat iemand het in meerdere keren kan invullen; alleen de opbouw van de gegevens moet kloppen (`blockingIssues`).
    Status `klaar` kan alleen zonder fouten.
- **Keuzes bij het bouwen** (7 november 2026):
  - Onze kant is altijd af.
    De kant van de tegenstander is af als `opponent_complete` aan staat, en dan telt voor hem alles mee.
  - Een doelpunt heeft een speler die scoorde: altijd voor onze kant, en voor de tegenstander als zijn kant af is.
    De regel staat niet in de lijst van het issue; zonder hem telt een speler te weinig doelpunten in een verslag dat "klaar" heet.
  - Binnen dezelfde minuut maakt het niet uit wat eerst kwam: wie in minuut 60 wordt gewisseld, mag in minuut 60 nog scoren, en wie in minuut 60 binnenkomt ook.
    Blessuretijd van de eerste helft (45+3) komt vóór minuut 46.
  - De regels zijn de lijst hierboven; de codes staan in `packages/shared/src/match-report.ts`.
- **Waarom:** precisie is het doel van deze bron, en een regel die op drie plekken staat, wordt op één ervan vergeten.
- **Alternatieven:** de regels in het beheer en nog eens in de database en de pagina (drie plekken om bij te houden); alles wat kan als check in de database (MariaDB kan een check niet op een kolom die op leeg gaat, en een verslag dat `bezig` is moet fouten mogen hebben).
- **Later:** zie _De strafschoppenserie van een wedstrijd staat in een eigen tabel, en wordt gecontroleerd tegen de uitslag van de serie_ (7 november 2026): de lijst van fouten en waarschuwingen hierboven heeft er sindsdien de regels van de serie bij, en `ReportMatch` de uitslag van de serie.
- **Later:** zie _Een wedstrijd die nog wordt gespeeld blijft "gepland", met een verslag dat `bezig` is_ (8 november 2026): "Alleen een gespeelde wedstrijd heeft een verslag" geldt nog voor een uitgestelde en een afgelaste wedstrijd, maar een wedstrijd met status `scheduled` mag vanaf zijn dag een verslag hebben dat `bezig` is.
  De rest van de regels blijft.
