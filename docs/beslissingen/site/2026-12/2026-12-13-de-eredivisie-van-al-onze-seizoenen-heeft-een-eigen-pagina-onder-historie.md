# De Eredivisie van al onze seizoenen heeft een eigen pagina onder Historie

- **Datum:** 13 december 2026
- **Besluit:** `/wedstrijden/historie/eredivisie` telt de eindstanden van onze Eredivisieseizoenen op, onder de kop "Eredivisie sinds 1990/91" (#2044).
  Historie krijgt er rechts een kleine kaart met een link voor, na Mijlpalen en boven Records.
  De kaart zegt onze plek, met dezelfde cijfers bij elke keuze van wedstrijden.
  - **Later:** zie _De kaart Eredivisie sinds 1990/91 op Historie toont drie clubs met ons in het midden_ (13 december 2026, #2062): de kaart noemt onze plek niet meer in een zin, maar toont een tabel van drie clubs.
    Haar plek, de link "Naar de ranglijst" en dezelfde cijfers bij elke keuze blijven gelden.
  - Alleen seizoenen vóór het lopende tellen, en de Eerste divisie telt niet.
  - De punten zijn die van de eindstand: de regel van toen, met de aftrek eraf.
  - Elke club heeft één rij, onder haar naam van nu, ook als een stand een oudere naam gebruikt.
  - De punten staan meteen achter de club, zodat een telefoon ze toont.
  - Bij gelijke punten gaat het doelsaldo voor en dan de doelpunten voor.
    Clubs die op alle drie gelijk zijn, delen een plek en staan op alfabet.
  - De tekst boven de tabel zegt dat 2019/20 stopte in maart 2020.
    Die tekst heeft drie zinnen, ook over wat er anders telt.
    Dat is een uitzondering op de ene zin zonder beperking onder een kop (_Inleidingen en toelichtingen_ in het hoofdstuk Redactie): zonder die zinnen klopt de optelsom niet voor wie haar natelt.
  - De pagina heeft geen keuze van seizoen of competitie en geen kerncijfers, en de kaart met de tabel heeft geen kop, anker of afbeelding om te delen.
  - Boven de kop staat een link terug, "← Historie", zoals op de pagina van een speler.
    Hij gaat naar het begin van `/wedstrijden/historie`, zonder de keuze van competitie.
    Eerst zou de pagina geen link terug krijgen.
    Ze heeft hem toch, net als de pagina's die nog komen voor de lange lijsten.
- **Waarom:** 33 clubs en tien kolommen passen beter op een eigen pagina.
  De tabel is zo de optelsom van de eindstanden per seizoen die de site al toont.
  Een half seizoen zou de stand elke week veranderen.
  Bezoekers kennen de volgorde bij gelijke punten uit de Eredivisie, en zonder de regel over 2019/20 blijven de wedstrijden die ontbreken onverklaard.
- **Alternatieven:** een brede kaart op Historie met "Toon alle 33 clubs"; een derde keuze in de kaart Stand; 3 punten per zege voor elk seizoen (dan zijn we 5e in plaats van 6e); het lopende seizoen meetellen; de kop "Onze Eredivisiejaren" of "Alle eindstanden opgeteld"; de kolommen in de volgorde van de ranglijst; bij gelijke punten alfabet of een gedeelde plek; niets zeggen over 2019/20.
- **Keuzes bij het bouwen** (13 december 2026):
  - De tabel houdt de plek en de club in beeld als je op een telefoon opzij schuift, zoals de ranglijsten van #2043.
  - De site bewaart de opgetelde stand een uur, zoals de gegevens van een afgelopen seizoen.
  - De rechterkolom van Historie noemt de kaart ook voor een schermlezer: "de Eredivisie sinds 1990/91".
  - `Dordrecht '90` telt de optelsom meteen bij FC Dordrecht, ook voordat de import de twee clubs heeft samengevoegd (zie _Dordrecht '90 en FC Dordrecht zijn één club_ in `importer/`).
  - De verzonnen gegevens van de controles krijgen een eindstand van 1994/95, met 2 punten per zege, aftrek en een club met een lange naam.
- **Later:** zie _Een link naar een kaart komt op die kaart uit en zegt wat je daar vindt_ (25 december 2026, #2588): de link terug komt uit op de kaart op Historie, en de kop van die kaart is een anker.
- **Later:** sinds 27 december 2026 staat de kaart in de linkerkolom, en die noemt haar voor een schermlezer; zie _De kaart Eredivisie sinds 1990/91 staat op Historie altijd links_.
