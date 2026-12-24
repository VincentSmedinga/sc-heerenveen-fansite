# De lijsten van het verslagformulier volgen de opstelling en staan op volgorde

- **Datum:** 10 november 2026
- **Besluit:** de lijsten met spelers in het formulier van een wedstrijdverslag staan op rugnummer en dan naam, spelers zonder rugnummer achteraan.
  "Eruit" toont alleen wie op dat moment op het veld staat, en "Rol" toont Basis en aanvoerder niet meer zodra een andere speler van dat team hem heeft (#1061).
  Dit is een hulp met JavaScript: de server houdt zijn regels.
  - **Volgorde:** dat geldt voor Eruit, Erin, doelpunten, assists, kaarten, gemiste strafschoppen en de serie.
    De waarde van een keuze blijft het nummer van de rij van de speler; alleen de volgorde van de lijst verandert.
  - **Eruit:** de spelers met de rol Basis of Basis en aanvoerder, plus wie in een eerdere wissel erin kwam, min wie in een eerdere wissel eruit ging en min wie al een rode of geel-rode kaart had.
    Het moment is de minuut met de blessuretijd.
    Bij hetzelfde moment gaat een wissel voor een kaart, en daarna telt de volgorde van de rijen, zoals de regel in `packages/shared`.
    Is de minuut nog leeg, dan telt de rij als laatste, en een kaart zonder minuut laat niemand van het veld gaan.
    De speler die de rij nu heeft, blijft in de lijst met de toelichting "staat dan niet op het veld", zodat er niets stilletjes verdwijnt en de server de fout kan melden.
  - **Rol:** de speler die Basis en aanvoerder heeft houdt de keuze, en haalt hij hem weg, dan komt hij terug bij de anderen van dat team.
  - **Een nieuwe rij** van de opstelling heeft vanaf rij 12 de rol Bank, bij beide teams.
    Een rol die al gekozen of opgeslagen is, verandert niet.
    Een rij die niemand aanraakte, telt als leeg met de rol van zijn plaats (`isUntouchedRow` krijgt het nummer van de rij), en na het weghalen van een rij krijgt zo'n lege rij de rol van zijn nieuwe plaats.
  - **Zonder JavaScript** toont het formulier alle keuzes, op volgorde, en maakt de server de lijsten opnieuw na elke knop en elke opslag.
    De server weigert twee aanvoerders (`captain-twice`) en een wissel van een speler die niet op het veld staat (`substitution-out-not-on-pitch`), met de fout bij het veld.
    De regel in `packages/shared` kende de rode kaart al, dus de lijst Eruit en de regel zeggen hetzelfde; een test vergelijkt ze.
  - **Erin vóór Eruit:** in de tabel van de wissels staat Erin voor Eruit, in het formulier, in de volgorde van de fouten en in de teksten die de volgorde noemen.
  - **Hints:** bij Eruit en bij Rol staat een korte tekst boven de tabel die zegt wat de lijst toont, gekoppeld met `aria-describedby`.
    `Field` laat daarvoor een beschrijving staan die het veld zelf meebrengt, voor de hint en de fout van het veld.
    Een schermlezer hoort een lijst die verandert niet apart: de keuzes zijn de opties van het veld, en de bestaande regel met `role="status"` blijft alleen voor wat al werd gemeld.
- **Waarom:** de eigenaar vult het verslag in zoals de wedstrijd verliep, en een lijst met wie niet kan, kost tijd en geeft fouten pas na het opslaan.
  Op rugnummer zoeken sluit aan bij de selectie.
- **Alternatieven:** sorteren op alleen naam (past niet bij hoe de selectie bekend is); kaarten niet meetellen bij Eruit (kleiner, maar dan blijft een speler in de lijst die niet meer op het veld kan staan); de keuze verbergen zonder de server te laten weigeren (zonder JavaScript zou dan niets meer worden gecontroleerd).
- **Later:** zie _Het formulier van het verslag is één compacte pagina, en het voorbeeld zit achter een schakelaar_ (19 december 2026): de teksten over Eruit en Rol staan niet meer boven de tabel maar onder "Uitleg" van de kaart, en beschrijven het veld nog steeds.
