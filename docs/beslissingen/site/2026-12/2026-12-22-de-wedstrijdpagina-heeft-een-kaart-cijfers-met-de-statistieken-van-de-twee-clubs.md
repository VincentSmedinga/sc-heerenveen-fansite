# De wedstrijdpagina heeft een kaart Cijfers met de statistieken van de twee clubs

- **Datum:** 22 december 2026
- **Besluit:** de pagina van een wedstrijd krijgt een kaart "Cijfers", met de zin "Over de hele wedstrijd." eronder (#2345).
  - **Plek:** in de rechterkolom onder Verloop (en Strafschoppenserie) en boven Speelronde, op een telefoon in dezelfde volgorde.
    De kaart staat buiten het deel dat tijdens een wedstrijd ververst (`data-live-region`): de cijfers veranderen dan niet, en de pagina leest ze bij elk verzoek.
  - **Rijen:** Verwachte doelpunten (xG), Balbezit, Schoten, Schoten op doel, Grote kansen, Hoekschoppen, Overtredingen en Buitenspel, in die volgorde.
    xG heeft een komma en één decimaal, Balbezit een procentteken.
  - **Welke rijen:** `figuresOf` in `apps/site/src/match-figures.ts` beslist het, met tests.
    De rij van `match_statistics` staat vanuit sc Heerenveen en gaat om naar thuis en uit.
    Ontbreekt één getal van een cijfer, dan blijft die rij weg en blijven de andere staan.
    Zijn alle rijen weg, of is er geen rij in de tabel, dan is er geen kaart: geen streepjes, geen nullen.
  - **Een 0** van TheStatsAPI blijft staan, ook 0–0.
  - **De oude Fansite:** een rij van de bron `Oude fansite` toont alleen Hoekschoppen, Overtredingen en Buitenspel, en laat een cijfer weg waarvan beide getallen 0 zijn.
    Daar betekende 0–0 "niet bekend", zoals 0–0–0 dat in de import van de oude Fansite deed.
  - **De bron:** niet in de kaart, maar in de uitklapper Bronnen (`statsApiMatchCreditProps` in `stats-api-credit.ts`).
    Alleen cijfers: "De cijfers van de wedstrijd komen van TheStatsAPI."
    Alleen een verslag: de zin van daarvoor.
    Allebei: "Opstellingen, wissels, kaarten en de cijfers van de wedstrijd komen van TheStatsAPI."
    De zin over CC BY-SA 4.0 noemt in al die gevallen alleen de uitslagen en doelpunten.
    Bij een rij van de oude Fansite verandert de bronvermelding niet.
- **Waarom:** supporters willen in één blik zien wie meer had, en de linkerkolom is al lang.
  xG staat bovenaan omdat het is wat ze het meest willen zien, ook al ontbreekt het in bijna de helft van de wedstrijden.
  De bron staat in de uitklapper zoals op de andere pagina's, zodat de kaart rustig blijft.
- **Alternatieven:** een gewone tabel met het hogere getal vet (goedkoopst, maar het slechtst te overzien); drie balken en de rest achter "Meer cijfers" (korter, maar verbergt getallen); de kaart over de volle breedte onder de wedstrijd; een bronregel onder de kaart; geen kaart voor de oude wedstrijden.
- **Niet nu:** getallen per helft en statistieken per speler per wedstrijd: de kaart blijft kort, en beide kunnen later in een eigen issue.
- **Later:** zie _De pagina van een wedstrijd heeft de opstelling en het Verloop links en de gegevens en cijfers rechts_ (23 december 2026): de kaart staat in de rechterkolom, onder Gegevens.
- **Later:** de zin "Over de hele wedstrijd." staat niet meer onder de kop (24 december 2026, #2498); zie _De tabellen per kwartier heten "Eerste helft" en "Tweede helft", en een seizoen zonder wedstrijd heeft geen balk_.
