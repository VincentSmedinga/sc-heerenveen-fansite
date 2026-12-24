# De site toont de naam van het stadion zoals hij op de dag van de wedstrijd was

- **Datum:** 16 november 2026
- **Besluit:** een wedstrijd met een stadion toont de naam die dat stadion op de dag van de wedstrijd had, en de redactie kiest het stadion van een wedstrijd (#1301, zie _Stadions worden een eigen gegeven_ in `hosting-en-data/`).
  - **De naam:** een wedstrijd met een `stadium_id` toont de laatste naam die het stadion op die dag al had (`stadiumOnTheDay`); een wedstrijd zonder koppeling toont de tekst van de bron, zoals eerder.
    Dat geldt voor `Match`, de pagina van een wedstrijd en Zoeken in wedstrijden; er is geen tweede plek voor het stadion.
  - **De kaart:** de kaart Stadion of Stadions op de pagina van een club toont zijn thuisvelden, elk met de namen die het stadion had terwijl de club er speelde (`listClubStadiumLines`).
    Een naam die begon voordat de club kwam, telt niet apart, en een naam die begon nadat de club vertrok, ontbreekt.
    De tekst van de periodes en de toelichting onder een naam zijn die van de eigen lijst die eraan voorafging.
    Een club zonder thuisvelden houdt de namen uit zijn wedstrijden.
  - **Het formulier:** het formulier van een wedstrijd heeft onder Gegevens, naast de tekst, een keuzelijst "Stadion uit de lijst" met alle stadions (de naam van nu en de plaats).
    Een gekozen stadion (een dat afwijkt van wat de tekst, de dag en de thuisclub geven) bepaalt de naam op de site en blijft bij een volgende opslag, de import en het terugzetten van andere delen staan; zo krijgt een finale op een neutraal veld een stadion dat bij geen van beide clubs hoort.
    "Uit de tekst" laat het stadion volgen uit de tekst, de dag en de thuisclub, zoals de import dat doet; een koppeling die de import maakte staat daar ook, en wordt pas een keuze als de redacteur een ander stadion kiest.
    Een keuze telt als een wijziging van de gegevens: ze komt in het logboek als "gekoppeld stadion" en in de snapshot, en terugzetten zet het stadion terug.
  - **De thuisvelden van sc Heerenveen:** de tabel `club_home_grounds` heeft er rijen voor met een leeg `club_id`, maar het scherm van een club kan ze niet tonen, want sc Heerenveen is geen club in `clubs`.
    Ze blijven zoals `seedStadiums` ze zette; de wedstrijden van sc Heerenveen volgen uit de namen van zijn twee stadions, en een ander stadion voor een wedstrijd kies je in het formulier van de wedstrijd.
    Een scherm voor die reeks is een eigen issue.
  - **De tabel:** `club_stadiums`, zijn scherm met een eigen lijst en zijn functies zijn weg (zie _De tabel `club_stadiums` gaat weg, en de naam van de dag komt uit `stadium_names`_ in `hosting-en-data/`).
    De lijst van de clubs in het beheer heeft nu het filter Thuisvelden in plaats van Eigen lijst, met `?tonen=thuisvelden`.
- **Waarom:** een stadion dat van naam verandert, moet bij een oude wedstrijd de oude naam tonen en bij een nieuwe de nieuwe, en alleen de namen van het stadion kunnen dat zeggen.
  Een keuze in het formulier lost de gevallen op die de tekst niet kan: een neutraal veld, of een tekst die de koppeling niet zeker maakt.
- **Nadeel:** een gekozen stadion en de tekst van de bron kunnen elkaar tegenspreken; het formulier laat ze naast elkaar staan en de redactie ziet het verschil.
  Een naam die de redactie vroeger in een eigen lijst zette, moet nu bij het stadion staan.
- **Alternatieven:** de tekst van de wedstrijd laten bepalen wat de site toont (een oude wedstrijd toont dan de naam van nu, of een spelling van Wikipedia); een vlag "neutraal" op de wedstrijd (zegt minder dan het stadion zelf); de koppeling bij elke opslag opnieuw uit de tekst halen (een gekozen stadion zou verdwijnen).
- **Later:** zie _Opslaan in Beheer verandert het stadion alleen als de redacteur dat doet_ in `hosting-en-data/` (20 december 2026): ook een stadion dat de import invulde en dat de tekst niet geeft, staat als keuze in het formulier.
