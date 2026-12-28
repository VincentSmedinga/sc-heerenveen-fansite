# Met grote tekst past de pagina van een wedstrijd op een telefoon

- **Datum:** 5 december 2026
- **Besluit:** dezelfde regel als in #1791 en #1793: eerst afbreken, dan onder elkaar, en niets verbergen (#1792).
  Een deel van de getallen onder een balk mag weg als er weinig ruimte is.
  - **Uitslag in `Match`:** de uitslag zelf blijft heel, zoals "2–2".
    "n.v. (2–2)," en "5–4 n.s." zijn elk een deel dat heel blijft, en de regel mag tussen de delen afbreken.
    Zo gaat de toevoeging over verlenging en strafschoppen naar de volgende regel.
    De tekst en wat een schermlezer hoort, blijven gelijk.
    Op deze dag houdt zijn eigen regel: daar breekt de uitslag nooit af.
  - **Wedstrijdkop:** de kop, `MatchPitch`, `MatchPenaltySeries` en `MatchScoreBar` zijn zo breed als hun plek en nooit breder.
    Een woord in de pil dat langer is dan de regel, zoals "Voorbeschouwing", breekt binnen de pil af.
    Een kolom van `DescriptionList` is minstens 8 rem, of de hele breedte waar de lijst smaller is.
  - **Strafschoppenserie:** de teams en de schoten blijven binnen de kaart.
    Alleen de tabel schuift opzij, in een eigen vak (`TableScroll`), zoals andere tabellen.
    Past de tabel, dan is het vak er voor een schermlezer niet.
    Is de kaart smaller dan 15 rem, zoals met grote tekst op een telefoon, dan breekt een naam in de tabel alleen tussen woorden, en schuift de tabel verder.
    Dat is dezelfde regel als _Een naam in een tabel breekt alleen tussen woorden, en de tabel schuift_.
    Bij gewone tekst is de kaart op 320 pixels breder dan 15 rem, en breekt een naam zoals eerst.
  - **Opstelling:** de formatie breekt niet meer bij een streepje.
    Past ze niet naast de naam van de club, dan staat ze eronder.
    Een uitleg in de legenda staat onder zijn teken als hij er niet naast past.
  - **Wedstrijdverloop:** elke markering blijft, maar het getal eronder staat er alleen als er ruimte is.
    De volgorde is: eerst 0 en 90, dan 45, dan de rest.
    Met verlenging is het eerst 0 en 120, dan 60, dan 30 en 90, dan de rest.
    De grenzen staan in rem, dus met grote tekst staan er minder getallen, en geen twee raken elkaar.
    De stand boven een stuk staat er alleen als hij bij de grootte van de tekst in het stuk past.
  - **Schakelaar:** de tekst van `Switch` breekt af, ook in een woord dat langer is dan de regel.
- **Waarom:** met de tekst van de browser op 200 procent maakte "2–2 n.v. (2–2), 5–4 n.s." `/wedstrijden`, de pagina van een seizoen en de pagina van een club 67 pixels te breed op 320 en 27 op 360.
  Op de pagina van een wedstrijd stak de kaart Strafschoppenserie tot 140 pixels uit, de formatie 32, "Voorbeschouwing" 7 en "Ververs automatisch" 6.
  Onder de balk raakten 75 en 90 elkaar van 320 tot 468 pixels.
  Met verlenging raakten 105 en 120 elkaar al bij gewone tekst op een telefoon.
  Na de wijziging maken deze onderdelen geen pagina breder, gemeten met tekst op 200 procent en met de tekstafstand van WCAG 1.4.12, van 320 tot 900 pixels, met de verzonnen gegevens.
  Bij gewone tekst ziet alles eruit zoals eerst, op de getallen onder de balk bij een verlenging na.
- **Alternatieven:** de hele uitslag op één regel houden en de namen eerst laten afbreken (de uitslag is breder dan de kaart); "Voorbeschouwing" afbreken met een koppelteken (niet elke browser doet dat in het Nederlands); de strafschoppenserie als rijen onder elkaar in plaats van een tabel (een tweede vorm van dezelfde tabel); de getallen onder de balk kleiner maken (onleesbaar bij weinig ruimte); de stand boven een smal stuk afkappen, zoals eerst (dan staat er een half getal); de namen in de tabel van de strafschoppenserie overal laten afbreken, zoals eerst (dan staan er een of twee letters op een regel).
- **Later:** zie _De ondergrens van een tiende van de balk vervalt voor de stand boven de balk_ en _De stand boven de balk verschijnt vanaf 1,8, 2,35 en 2,9 rem_ (27 december 2026): bij de balk Wedstrijdverloop is een stuk van een tiende niet meer de ondergrens, en de grenzen voor de stand zijn ruimer.
  De rest van dit besluit blijft.
- **Later:** zie _De ruimere grens geldt alleen voor het kortste van twee buren die elkaar kunnen raken_ (27 december 2026): de ruimere grens voor de stand geldt nu alleen voor een gemerkt stuk.
- **Later:** sinds 28 december 2026 breekt een naam in de tabel van `MatchPenaltySeries` op elke breedte alleen tussen woorden, ook met gewone tekst (#2801); zie _In de tabel van de strafschoppenserie breekt een naam alleen tussen woorden, op elke breedte_.
