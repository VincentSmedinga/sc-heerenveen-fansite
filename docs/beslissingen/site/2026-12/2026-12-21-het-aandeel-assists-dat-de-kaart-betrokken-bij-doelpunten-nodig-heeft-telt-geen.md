# Het aandeel assists dat de kaart Betrokken bij doelpunten nodig heeft telt geen strafschoppen

- **Datum:** 21 december 2026
- **Besluit:** of de kaart Betrokken bij doelpunten er is, hangt af van het aandeel doelpunten met een assist, en dat telt alleen doelpunten die een assist kunnen hebben: de doelpunten van onze spelers zonder strafschoppen (#2299).
  - **Wat verandert:** de noemer van het aandeel en het minimum van 10 doelpunten tellen zonder strafschoppen.
    `PlayerReportStats` krijgt `penalties`, de strafschoppen die een speler scoorde (ze zitten ook in `goals`), en `hasGoalInvolvement` trekt ze af.
    Een eigen doelpunt telde al voor geen speler.
  - **Wat gelijk blijft:** de grens van 70%, de drie regels van de aanwezigheid, en de cijfers op de kaart zelf: een strafschop telt nog als doelpunt voor wie hem nam.
    De kaart toont het aandeel niet en krijgt er geen regel over.
    Onder de lijst staat wel één zin dat een strafschop en een eigen doelpunt niet meetellen bij de vraag of we de assists genoeg kennen.
  - **Gegevens:** geen migratie.
  - **Uitkomst:** in de kopie van acceptatie van 20 december 2026 hebben 2026/27, 2003/04, 1999/00 en 1995/96 de kaart.
    Daarvoor waren dat 2026/27 en 1999/00.
- **Waarom:** een strafschop heeft nooit een assist, dus hij zegt niets over hoe volledig de assists zijn.
  Met alle doelpunten in de noemer kan een seizoen met veel strafschoppen de grens niet halen terwijl de assists bijna compleet zijn.
- **Alternatieven:** alle doelpunten in de noemer houden (zoals in #2289); 80% als grens zonder strafschoppen (houdt alleen 2026/27, dat met 29 van 36 doelpunten één doelpunt marge heeft); een zin onder de tabel met de cijfers van het seizoen (de kaart toont het aandeel niet).
- **Later:** zie _De kaarten Assists, Betrokken bij doelpunten, Invallers die scoorden en Minuten per doelpunt staan op Doelpunten, in twee gelijke kolommen_ (21 december 2026): de kaart staat op Doelpunten, en de regel over de strafschoppen geldt daar ook.
- **Later:** zie _De grens van 70% telt een doelpunt met "Geen assist" niet mee_ en _"Geen assist" kiest de redactie per doelpunt_ (#2300, 25 december 2026): ook zo'n doelpunt telt niet mee in het aandeel, en er is nu een markering per doelpunt.
- **Later:** zie _Een ranglijst van assists komt pas vanaf 70%_ (25 december 2026): de grens geldt niet alleen voor Betrokken bij doelpunten.
