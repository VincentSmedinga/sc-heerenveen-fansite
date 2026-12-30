# De invoer van het verslag staat in `localStorage`, met een knop om te herstellen

- **Datum:** 10 november 2026
- **Besluit:** het formulier van een wedstrijdverslag bewaart bij het verlaten van een veld alle waarden onder de sleutel `fansite-verslag-<id van de wedstrijd>` in `localStorage`, met het moment van bewaren (#1062).
  Dit is de eerste keer dat er invoer van een formulier in staat; tot nu toe stonden er alleen de themakeuze (`fansite-theme`) en het teken van het menu (`fansite-beheer`).
  - **Wat erin staat:** een JSON-tekst met `savedAt` (het moment, in milliseconden) en `values` (de velden van het formulier, zoals `readReportValues` ze leest), en niets meer: geen adres, geen naam van de redacteur en geen gegevens van bezoekers.
    Er gaat geen verzoek weg.
    De tekst wordt alleen geschreven als hij verschilt van wat er stond, en waarden die gelijk zijn aan wat de server heeft, zijn geen invoer: dan gaat de sleutel weg.
  - **Wanneer hij weggaat:** na een geslaagde opslag, bij uitloggen en na dertig dagen.
    Een geslaagde opslag gaat naar de pagina met `?gedaan=opgeslagen`, `nog-niet-klaar`, `klaar`, `ongewijzigd` of `weggehaald`, en daar haalt `ReportDraftNotice` de sleutel weg.
    Dat gebeurt één keer per opslag: de browser onthoudt onder `fansite-verslag-<id>-opgeslagen` het moment van de opslag (`report.savedAt` van de server), zodat een pagina die opnieuw opent op hetzelfde adres invoer die daarna is getypt niet weghaalt.
    Die tweede sleutel bevat alleen dat moment en gaat bij uitloggen met de andere weg.
    Bij uitloggen leidt `logOut` naar `/beheer/inloggen?uitgelogd=1`, en `AdminMarker` haalt daar alle sleutels met `fansite-verslag-` weg, op dezelfde plek en op dezelfde manier als het teken van het menu.
    Een sessie die verloopt, haalt de invoer niet weg: de inlogpagina zonder dat woord laat hem staan, want daar is hij voor.
    Na dertig dagen haalt het lezen hem weg.
  - **Bij het openen:** wijkt de bewaarde invoer af van wat de server heeft, dan staat boven het formulier een melding met `role="status"` en twee knoppen, Herstel en Weggooien.
    Niets wordt stilletjes overschreven.
    Herstel zet de waarden in het formulier, zoals de toestand van het formulier dat ook doet na een knop, en laat de sleutel staan tot de opslag.
    Weggooien haalt de sleutel weg.
    De melding steelt bij het openen de focus niet; na een keuze gaat de focus naar de melding, want de knop is dan weg.
  - **Kapot of geblokkeerd:** is `localStorage` niet beschikbaar of de tekst kapot, dan werkt het formulier gewoon, zonder foutmelding; een kapotte tekst wordt weggehaald.
  - **Zonder JavaScript** gebeurt er niets in de browser, en de server geeft de ingevulde waarden terug na een fout, zoals voorheen.
  - **Alleen dit scherm:** het snelle scherm voor het bijhouden en het scherm voor geplakte tekst bewaren niets.
  - **De privacyverklaring** noemt het bij het teken van het menu, en de README van de site beschrijft de sleutel.
- **Waarom:** de server geeft de invoer alleen terug als hij antwoordt.
  Een verbroken verbinding, een time-out of een verlopen sessie verliest hem.
  Een melding met een keuze overschrijft niets wat de server heeft.
  Het gaat om de eigen invoer van een beheerder, op zijn eigen apparaat, in het beheer, dus de belofte aan bezoekers verandert niet.
- **Alternatieven:** automatisch herstellen (kan stil verbergen wat de server heeft); bewaren op de server (een nieuwe tabel en een verzoek bij elke wijziging, meer dan nodig); bewaren bij elke toets (meer schrijven, zonder winst); de invoer ook bij een verlopen sessie weghalen, zoals het teken van het menu (dan is hij juist weg in het geval waarvoor hij er is).
- **Later:** zie _De vorige wedstrijd is de meest recente eerdere wedstrijd, over seizoenen heen, en de knop vult alleen een lege opstelling_ (10 november 2026): de browser vergelijkt met wat de pagina bij het openen van de server kreeg, en bewaart ook wat de server na een knop teruggeeft.
- **Later:** de sleutel begint sinds 30 december 2026 met `fansite-wedstrijdgegevens-` (#2940).
  Zie _Oude concepten van wedstrijdgegevens in de browser vervallen_.
