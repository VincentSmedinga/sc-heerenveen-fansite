# Mijlpalen telt alleen de Eredivisie, uit de standen

- **Datum:** 2 december 2026
- **Besluit:** Historie krijgt de kaart "Mijlpalen" (anker `mijlpalen`), onder Resultaten per hoofdtrainer en boven de kaart Records (#1824).
  Ze noemt de wedstrijd waarin we een rond aantal Eredivisie-wedstrijden, overwinningen of doelpunten bereikten.
  - **Alleen de Eredivisie,** ook bij een andere keuze van de schakelaar.
    Een seizoen in de Eerste divisie (1991/92 en 1992/93) telt niet mee, en de zin onder de tabel noemt die seizoenen uit de gegevens.
  - **De rijen:** de 250e, 500e, 750e en 1.000e wedstrijd, de 100e, 200e, 300e en 400e overwinning en het 500e, 1.000e, 1.500e en 2.000e doelpunt, in die volgorde en niet te sorteren.
    Een mijlpaal die we niet bereikten, heeft geen rij.
    Elke rij zegt "sinds 1990/91", zodat "de 1.000e" niet als clubrecord leest.
    Het jaar is het eerste seizoen met een stand van de Eredivisie.
  - **De totalen komen uit de standen,** de wedstrijd uit de uitslagen.
    De stand van elk seizoen is compleet, de uitslagen niet.
    De wedstrijd is de eerste van het seizoen waarin het totaal de grens bereikt, op datum.
    Bij een doelpunt is dat de wedstrijd waarin het totaal de grens bereikt; we zeggen niet welk doelpunt het was.
  - **Ontbrekende uitslagen:** heeft het seizoen niet evenveel gespeelde wedstrijden van de Eredivisie met een uitslag als de stand telt (zoals 2007/08), dan noemt de rij alleen dat seizoen en zegt ze "We kennen de wedstrijd niet".
    Met de kopie van acceptatie van 25 november 2026 komt dat bij geen mijlpaal voor.
  - **De regel "Volgende":** onder de tabel staat de mijlpaal die het dichtst bij is, van de drie soorten, met hoeveel er nog te gaan zijn: "Volgende: de 500e overwinning, nog 44 te gaan."
    De getallen lopen daarvoor door in dezelfde stappen (elke 250 wedstrijden, 100 overwinningen of 500 doelpunten), ook voorbij de laatste rij.
    Zo kan een getal volgen dat nog geen rij heeft, zoals de 500e overwinning.
  - **De kolommen:** de mijlpaal is de kopcel, daarna staan de tegenstander en de uitslag (een link naar de pagina van de wedstrijd als die er is), en achter "Toon meer" de datum.
    De kaart past zo op 320 pixels.
  - **Geen kaart zonder rij.** Kan de pagina de standen niet lezen, dan staat de kaart er niet, en logt de pagina de fout.
  - **Het anker staat niet in `src/anchors.ts`:** de verzonnen gegevens van de rooktest hebben te weinig wedstrijden voor een rij, en een gepubliceerd anker dat op de pagina ontbreekt, laat de rooktest falen.
- **Waarom:** een mijlpaal van de Eredivisie is wat een fan bedoelt, en de standen van de Eredivisie zijn compleet.
  Van de beker en Europa kennen we niet alle wedstrijden, en een mijlpaal zou naar de verkeerde wedstrijd wijzen.
  Twaalf rijen passen op één kaart, en met de regel over de volgende mijlpaal heeft de kaart ook iets te vertellen over wat komt.
  Van vóór 1990 hebben we geen wedstrijden, dus "de 1.000e" is geen clubrecord.
- **Alternatieven:** ook de Eerste divisie tellen (de 1.000e valt dan in 2019/20); de schakelaar volgen en bij Alles en Europa te weinig tellen; alleen de zes grootste mijlpalen; dezelfde twaalf zonder de regel met de volgende; één zin boven de tabel in plaats van "sinds 1990/91" in elke rij; de wedstrijd raden bij een seizoen met ontbrekende uitslagen.
- **Later:** zie _Mijlpalen noemt de Eredivisie en het seizoen één keer, en de dag staat onder de wedstrijd_ (7 december 2026): een rij zegt niet meer "sinds 1990/91", dat staat één keer onder de tabel, en de dag staat onder de wedstrijd in plaats van achter "Toon meer"; de rijen, de telling en de regel "Volgende" blijven.
- **Later:** zie _Records is een eigen pagina onder Wedstrijden_ en de beslissingen erbij (26 december 2026): Mijlpalen staat op Records, in de smalle kolom (#2702).
