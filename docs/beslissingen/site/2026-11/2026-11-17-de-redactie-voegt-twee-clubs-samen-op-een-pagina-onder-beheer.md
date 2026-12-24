# De redactie voegt twee clubs samen op een pagina onder Beheer

- **Datum:** 17 november 2026
- **Besluit:** onder Beheer, bij de clubs, staat een pagina "Clubs samenvoegen" (`/beheer/clubs/samenvoegen?club=<nummer>&met=<nummer>&blijft=<nummer>`, #1345), alleen voor de eigenaar en de redacteuren.
  Het formulier van een club en de lijst van clubs leiden ernaartoe.
  De pagina toont de twee clubs naast elkaar, welke blijft en waarom, en wat er verhuist in aantallen; er verandert niets voor de knop wordt ingedrukt.
  Standaard blijft de club met het Wikidata-nummer, anders de club met het artikel, anders die met de meeste wedstrijden, anders de oudste: de regels van `repairClubs`, in `defaultKeptClub` (`@fansite/db/club-merge`).
  Hebben beide clubs een Wikidata-nummer, dan zijn het twee clubs en kan de pagina ze niet samenvoegen.
  Alles in het adres is invoer: twee keer dezelfde club, een club die niet bestaat of twee nummers geeft een zin die zegt dat samenvoegen niet kan, en geen knop.
- **Besluit:** de redacteur kan "De blijvende naam heet sinds seizoen" invullen, in de vorm `2002/03`.
  Dan wordt de naam die verdwijnt de eerste naam in `club_name_periods` en begint de blijvende naam in dat seizoen.
  Zonder seizoen blijft het een andere naam zonder jaren.
  Heeft de club die blijft al een eigen lijst, dan komt de naam die verdwijnt voorop en krijgt de eerste regel van die lijst het seizoen als ze geen start had.
  Heeft alleen de club die verdwijnt een lijst, dan gaat die mee, en het seizoen zet de blijvende naam erachter.
  Hebben beide een lijst, dan blijft die van de club die blijft staan en wordt die van de club die verdwijnt niet overgenomen; de naam staat dan wel bij de andere namen, en het logboek zegt het.
- **Besluit:** de samenvoeging staat in `audit_log` als `club.merge`, met de club die blijft in `item_id` en in `detail` beide clubs met hun nummer, adres, Wikidata-nummer en artikel, wat er verhuisde in aantallen, de namen en titels, en het seizoen.
  De oude slug van de club die verdwijnt wordt niet omgeleid, want er zijn nog geen openbare links (zie #33).
  Na de samenvoeging gaat de redacteur terug naar het formulier van de club die bleef, met een bericht.
- **Besluit:** wat een club bij zijn naam noemt, volgt de naam van de club die blijft: `item_clubs`, `standings` en `league_results` hebben geen clubnummer maar de naam, en de rijen van de club die verdwijnt krijgen de naam van de club die blijft.
  Een rij die beide clubs al hadden (een kop, een seizoen in de stand, een uitslag), blijft één keer staan.
  Na "Dordrecht '90" in "FC Dordrecht" staat in de stand en de uitslagen van oude seizoenen dus "FC Dordrecht".
- **Besluit:** een thuisstadion van de club die verdwijnt gaat mee als de club die blijft het stadion nog niet heeft en het een plaats in de reeks kan krijgen.
  Een stadion dat de club die blijft al heeft, blijft één keer staan.
  Een stadion zonder start dat na het eerste komt, mag volgens de controle van `club_home_grounds` niet, en blijft achter; de pagina en het logboek noemen het.
- **Besluit:** na het samenvoegen staan de thuisstadions van de club die blijft op volgorde van hun start (17 november 2026, #1351).
  Een stadion zonder start blijft vooraan staan, en bij dezelfde start gaan de stadions van de club die blijft voor.
  Een stadion van de club die verdwijnt komt dus niet meer achteraan, maar op zijn plaats in de tijd.
  De redacteur hoeft de volgorde niet na te lopen.
  Alternatieven: achteraan laten staan en de redacteur de volgorde laten nalopen (de reeks kan dan tijdelijk niet kloppen); alleen opnieuw nummeren zonder te sorteren (lost niets op).
- **Waarom:** dezelfde club stond twee keer in de database (op acceptatie op 16 november 2026 "VVV" naast "VVV-Venlo" en "Dordrecht '90" naast "FC Dordrecht"), en het Wikidata-nummer is uniek, dus je kunt het niet bij de tweede club invullen.
  De opzet is die van het samenvoegen van personen (#977), en de regels zijn die van de importer.
  Een nummer is een club, zoals de importer ook twee artikelen als twee clubs ziet.
  Een eerdere naam hoort bij zijn jaren, maar niet elke redacteur weet ze, dus het seizoen is vrij.
- **Alternatieven:** altijd de club met een nummer laten blijven, zonder keuze; het nummer van de club die blijft houden en dat van de ander weggooien; de oude slug omleiden; een eigen tabel met samenvoegingen; altijd alleen een andere naam, de jaren later invullen in het formulier van de club.
- **Later:** sinds 23 december 2026 staat ook de keuze van de twee clubs op deze pagina, en niet meer onder de lijst van clubs (#2422).
  De lijst linkt ernaartoe vanuit de kaart "Andere lijsten".
  Zonder `club` en `met` toont de pagina alleen de keuze; een keuze die niet kan toont de melding met de keuze eronder (zie _Elke pagina van het beheer volgt dezelfde indeling_).
