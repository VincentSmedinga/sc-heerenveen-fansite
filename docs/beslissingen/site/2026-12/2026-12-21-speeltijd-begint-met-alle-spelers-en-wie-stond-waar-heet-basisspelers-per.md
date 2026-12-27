# Speeltijd begint met Alle spelers, en Wie stond waar? heet Basisspelers per positie

- **Datum:** 21 december 2026
- **Besluit:** in de brede kolom van Speeltijd staat Alle spelers eerst en Basisspelers per positie, de kaart die "Wie stond waar?" heette, eronder; daarna Cijfers van de fans (#2325).
  In de smalle kolom staat Doelmannen tweede, na Minuten, en dan Kaarten, Negentig minuten, Starters en Finishers.
  - **Negentig minuten, Starters en Finishers** blijven drie kaarten.
  - **Het anker** van de kaart volgt haar titel: `#basisspelers-per-positie`.
    Het oude `#wie-stond-waar` heeft geen alias; een link ermee opent de pagina bovenaan.
  - **De kerngetallen** van Speeltijd zijn spelers in de verslagen, keer de nul gehouden, kaarten en wedstrijden met een verslag.
    Het tweede is de som van de kolom "nul" van de kaart Doelmannen (`goalkeeperRows`), zodat het getal en de kaart altijd hetzelfde zeggen, ook bij een wedstrijd met twee doelmannen.
    Dat is wat de kaart telt (`keptCleanSheet`), en niet het aantal wedstrijden zonder tegendoelpunt.
  - **De labels** van de kolommen noemen wat er staat; dat van de brede kolom noemt de basisspelers per positie alleen als de kaart er is.
- **Waarom:** de grote tabel is wat de meeste bezoekers zoeken en de rest hangt eraan; "basisspelers per positie" zegt wat de kaart telt, want ze telt wie begon.
  Doelmannen gaat over een uitslag en hoort bij Minuten.
  Samenvoegen van de drie kaarten over wissels bespaarde ongeveer 800 pixels, en dat woog niet op tegen een kaart die de drie lijsten stapelt.
  "Keer de nul gehouden" is een uitslag, een getal dat fans herkennen; op de kopie van acceptatie (20 december 2026) heeft elke gespeelde wedstrijd met een verslag dat `klaar` is en zonder tegendoelpunt precies één doelman met een nul, dus de som is gelijk aan het aantal wedstrijden zonder tegendoelpunt.
- **Alternatieven:** de drie kaarten samenvoegen als één kaart met gestapelde lijsten, met tabbladen of als één tabel; "wissels" of "volle wedstrijden" als kerngetal (een tel van gebeurtenissen); het label "keer de nul gehouden door een doelman" (niet nodig zolang elk team-nul één doelman heeft).
- **Later:** zie _De kolom heet "de nul"_ (23 december 2026, #2493): de kolom heet nu "de nul".
- **Later:** zie _De tabellen van een selectie hebben geen rijen met alleen nullen: wie niet speelde, staat eronder_ (25 december 2026): het eerste kerngetal is "spelers gespeeld".
- **Later:** zie _De kaarten heten Speeltijd per speler en Beslissing_.
- **Later:** zie _Formaties staat bij Speeltijd en niet meer op Rondom_.
