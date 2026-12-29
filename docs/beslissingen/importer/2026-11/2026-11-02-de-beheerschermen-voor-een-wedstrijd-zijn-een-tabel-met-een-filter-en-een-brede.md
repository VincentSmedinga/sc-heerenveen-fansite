# De beheerschermen voor een wedstrijd zijn een tabel met een filter en een brede pagina met een zijbalk

- **Datum:** 2 november 2026
- **Besluit:** de lijst `/beheer/wedstrijden` en het formulier `/beheer/wedstrijden/<nummer>` krijgen een nieuw ontwerp (#592), als een echt CMS.
  - **De lijst** is één tabel met de wedstrijd als enige koppeling, de uitslag en de status in woorden, en een label voor wat de redactie moet zien: "Uitslag ontbreekt", "Aangepast" en "Wikipedia wijkt af".
    Er staan geen koppen in de rijen.
    Een filter met aantallen (Alles, Zonder uitslag, Aangepast) kiest wat de lijst toont, met koppelingen die een zoekopdracht in het adres zetten, zodat het zonder JavaScript werkt.
    De lijst opent op "Zonder uitslag", en "Alles" houdt die wedstrijden bovenaan.
    Is er niets zonder uitslag, dan staat er één regel in plaats van de tabel.
    Naast de titel staat de seizoenskeuze, en de lijst toont ook oudere seizoenen.
  - **Het formulier** is de brede pagina met een zijbalk.
    De kop is de wedstrijd, met daaronder de competitie, de ronde en de aftrap, en een label als de redactie iets aanpaste of de uitslag ontbreekt.
    De hoofdkolom heeft de kaarten Aftrap, Uitslag en Doelpunten, en bij de beker en de play-offs een kaart voor de verlenging en de strafschoppen.
    De zijbalk heeft het blok om op te slaan, de laatste invoer en "Invoer weghalen".
  - **De stand** staat in de volgorde van de wedstrijd: bij een uitwedstrijd staat de tegenstander voorop, zoals in de kop.
    De labels zijn de namen van de teams.
  - **De doelpunten** zijn een tabel om in te vullen op een brede pagina en een blok per doelpunt op een telefoon.
  - **"Invoer weghalen"** is een uitklapblok met een rode knop.
  - **Een melding** na een actie is een Notice zonder kop, en het kruimelpad vervangt de koppelingen "Terug naar".
  - **Op een telefoon** is het blok om op te slaan de kaart na het formulier, zonder vaste balk.
  - De namen van de velden, de acties, de valideringen, de teksten van de foutmeldingen en de logboekregels veranderen niet.
- **Waarom:** de lijst was een rij koppelingen met een kop in elk item, en het formulier zes velden onder elkaar per doelpunt.
  De projecteigenaar wil schermen die gebruiksvriendelijker en professioneler zijn.
  Een tabel laat in één blik zien wat nog ontbreekt.
  Een zijbalk houdt de knop om op te slaan in beeld bij een lang formulier.
  Een doelpunt van één rij neemt 60 pixels in plaats van een scherm.
- **Hoe:** de teksten komen uit het ontwerp (het Artifact "Wedstrijden in het beheer"), korter waar het kon.
  De onderdelen zijn die van #594, #595 en #599: `Tag`, `Notice`, `Disclosure`, `Breadcrumb`, de gevaarlijke `Button`, `Page.Main` met `wide`, `FieldGroup`, `InputTable`, `DataTable` met `appearance="text"` en de dichtheid `hf-density-compact`.
  **Later:** `Breadcrumb` is uit het designsysteem weg (#1142), en een pagina onder een lijst heeft een link terug met `Link`.
- **Gevolg:** de lijst heeft vijf kolommen als de tabel breed genoeg is (wedstrijd, datum, competitie, uitslag en status), en drie op een telefoon.
  Daarvoor kreeg `DataTable` een kolom die kan opvouwen (zie _Een kolom van een tabel met tekst kan opvouwen onder de rijkop_).
  De wedstrijd is de eerste kolom, want de rijkop is altijd de eerste.
- **Alternatieven:** een lijst van koppelingen houden en alleen de opmaak verbeteren; dat laat de koppen in de rijen en het scannen van wat ontbreekt.
  Sorteren, zoeken en bulkacties: het ontwerp laat ze op bewuste gronden weg, want de volgorde is het punt, een seizoen heeft zo'n 34 wedstrijden en er is niets in bulk te doen.
  Een vaste balk om op te slaan op een telefoon; het blok bevat de reden en staat daarom als kaart na het formulier.
- **Later:** zie _Een kaart Aan de beurt boven de lijst, een lijst zonder filters, en de actie van de kaart als eerste regel op de startpagina_ (7 december 2026, `site/`): de lijst heeft geen filter meer en opent niet meer op "Zonder uitslag", maar toont de groepen Te doen, Gespeeld en Nog te spelen (#1991).
  De brede pagina met de zijbalk blijft.
- **Later:** een verschil uit het archief van de Fansite heet sinds 29 december 2026 "Verschil wacht" en niet "Wikipedia wijkt af" (issue 2856).
