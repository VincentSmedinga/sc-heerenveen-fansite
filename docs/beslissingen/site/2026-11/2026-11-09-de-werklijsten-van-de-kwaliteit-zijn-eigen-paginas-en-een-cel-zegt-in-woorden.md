# De werklijsten van de kwaliteit zijn eigen pagina's, en een cel zegt in woorden wat ze telt

- **Datum:** 9 november 2026
- **Besluit:** een werklijst heeft een eigen adres, `/beheer/kwaliteit/<seizoen>/<lijst>`, en is geen filter van `/beheer/wedstrijden` (#972).
  De tabel van de seizoenen is een `DataTable` met tekst waarvan elke kolom kan inklappen.
  Een cel is daarom een hele zin, zoals "2 doelpunten zonder speler" en "Geen spelers", en geen los getal.
  De tabel heeft zes kolommen: de koppelingen naar de werklijsten staan samen in de laatste, Te doen.
  `similarPersons` staat nu in `@fansite/db/persons`, zodat de site en de importer dezelfde functie gebruiken.
- **Waarom:** de lijst van `/beheer/wedstrijden` opent op wat er vandaag te doen is, en haar filters gaan over de uitslag en over Wikipedia.
  Vier filters erbij maken haar drukker voor wie een uitslag invult.
  Een tabel met zes kolommen past niet op een telefoon, en het beheer schuift nergens opzij.
  Met een kolom voor elk getal, negen in totaal, paste ze ook niet in de brede kolom van een bureaublad.
  Een ingeklapte cel staat zonder haar kolomkop onder het seizoen, dus ze moet zelf zeggen wat ze telt.
- **Gevolg:** de rijkop van een tabel met tekst houdt in het designsysteem ruimte voor zeven tekens (`data-table.css`).
  Zonder die regel brak de tabel een seizoen als `2025/26` in tweeën, naast kolommen vol tekst.
- **Alternatieven:** vier filters erbij in `/beheer/wedstrijden`; een tabel met getallen en afkortingen die opzij schuift; `similarPersons` in de site nog een keer schrijven.
- **Later:** zie _De pagina Kwaliteit is een werktabel met een kolom per deel van de gegevens_ (12 november 2026): de zinnen per seizoen en de werklijsten maken plaats voor een tabel met een teken per gat (#1163).
- **Later:** het adres van een werklijst, `/beheer/kwaliteit/<seizoen>/<lijst>`, bestaat sinds 16 november 2026 niet meer, ook niet als doorverwijzing; zie _De kwaliteit van wedstrijden staat onder Wedstrijden, en elk onderwerp krijgt zijn eigen kwaliteitslijst_ (#1304).
- **Later:** zie _Een kaart Aan de beurt boven de lijst, een lijst zonder filters, en de actie van de kaart als eerste regel op de startpagina_ (7 december 2026): de lijst van `/beheer/wedstrijden` heeft geen filters meer, maar de groep Te doen (#1991).
