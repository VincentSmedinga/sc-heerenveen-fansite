# Een wedstrijd onder Inhaalronde telt voor de ronde waaruit hij is uitgesteld, en vervangt het blok zonder uitslag

- **Datum:** 2 november 2026
- **Besluit:** `readLeague` en `readLeagueResults` lezen ook de koppen `Inhaalronde <nummer>` als ronde van de competitie (#608).
  - **Waarom die kop bestaat:** een uitgestelde wedstrijd staat op de pagina twee keer: een blok zonder uitslag in de oorspronkelijke ronde (`Afgelast`, `Uitgesteld` of leeg) en, na het spelen, een blok met de uitslag onder `Inhaalronde <nummer>`.
    Zo staan RKC Waalwijk - Go Ahead Eagles (`Inhaalronde 17`) en Go Ahead Eagles - RKC Waalwijk (`Inhaalronde 25`) in 2022/23.
  - **De ronde:** het nummer in de kop.
    Een wedstrijd van sc Heerenveen onder `Inhaalronde 17` heeft dus de ronde `Speelronde 17`, en een uitslag van een andere club heeft ronde 17.
    Een kop die geen ronde is, zoals de play-offs, of een kop als `Inhaalronde` zonder nummer, blijft buiten de competitie.
  - **Wat vervangen wordt:** heeft het blok onder `Inhaalronde <n>` een score en heeft het blok onder `Speelronde <n>` voor dezelfde twee clubs er geen (leeg, uitgesteld of afgelast), dan telt alleen het eerste.
    Voor sc Heerenveen is het één wedstrijd met de speeldatum en de uitslag van de inhaalwedstrijd, zodat een gespeelde wedstrijd niet als uitgesteld blijft staan.
    Voor de uitslagen van alle clubs staat de wedstrijd er één keer in, met de dag van de inhaalwedstrijd en het nummer van de ronde waaruit hij is uitgesteld.
  - **Wat nooit vervangt:** een blok onder een inhaalronde zonder score, uitgesteld of afgelast.
    Dat is een wedstrijd die een nieuwe datum heeft maar nog niet is gespeeld; het blok van de ronde blijft staan als "Uitgesteld" en de import neemt de nieuwe datum pas over als er een uitslag is.
  - **De dag van de laatste wedstrijd:** een wedstrijd onder een inhaalronde telt mee voor de dag waarvoor de stand geldt (`lastPlayedOn`), want de stand telt hem ook.
- **Waarom:** na de uitrol van #601 misten in vijf van de zes seizoenen 1 tot 6 uitslagen (300 van de 306 in 2020/21), en de waarschuwing "Ajax 33 results against 34 played" meldde het.
  De kaart Stand met de laatste vijf wedstrijden (#602) heeft de uitslagen van alle clubs volledig nodig, en een uitgestelde wedstrijd van ons zelf kon als uitgesteld blijven staan terwijl hij was gespeeld.
  De ronde uit het nummer van de kop houdt de sleutel van `matches` (seizoen, competitie, ronde) gelijk aan die van het blok in de oorspronkelijke ronde, dus de bestaande wedstrijd wordt bijgewerkt en er komt geen tweede.
- **Niet gedekt:** een gestaakte wedstrijd die onder een inhaalronde wordt afgemaakt.
  `restOf` zoekt het restant onder dezelfde kop, dus het blok onder de inhaalronde blijft dan een wedstrijd naast het gestaakte blok en de import geeft een fout.
  We hebben dat niet op een pagina gezien; komt het voor, dan volgt een eigen issue.
- **Alternatieven:** een eigen ronde `Inhaalronde 17` voor de wedstrijd van sc Heerenveen (de wedstrijd staat dan twee keer in `matches`, een keer uitgesteld en een keer gespeeld, en het programma van de site toont er twee); de wedstrijd laten staan zoals hij was en alleen de uitslagen aanvullen (een uitgestelde wedstrijd van ons blijft dan uitgesteld terwijl hij is gespeeld); een inhaalblok zonder score ook laten vervangen (de nieuwe datum is dan zichtbaar, maar een wedstrijd die nog niet is gespeeld zou de oorspronkelijke vervangen en we zagen zo'n blok niet).
- **Later:** zie _Een gestaakte wedstrijd die onder een inhaalronde wordt afgemaakt, is één wedstrijd_ (3 november 2026): de gestaakte wedstrijd die onder een inhaalronde wordt afgemaakt is nu gedekt, ook als het eerste blok een gewone score heeft.
