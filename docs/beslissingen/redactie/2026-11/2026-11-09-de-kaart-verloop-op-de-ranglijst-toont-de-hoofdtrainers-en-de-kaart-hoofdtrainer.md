# De kaart Verloop op de ranglijst toont de hoofdtrainers, en de kaart Hoofdtrainer vervalt daar

- **Datum:** 9 november 2026
- **Besluit:** de trainers staan in de kaart Verloop op de ranglijst (#992), met rondes in plaats van datums en "plek A → B" als regel erachter, en een gestreepte lijn in de grafiek bij elke nieuwe trainer.
  De kaart Hoofdtrainer en haar link in de balk "Op deze pagina:" vervallen alleen op de pagina's waar deze kaart staat; seizoenen zonder deze kaart houden ze, met het anker `#hoofdtrainer`.
  - **De regel:** de naam zoals die van een speler, met "(interim)" erachter, en dan "Ronde 1 t/m 12 · plek 5 → 9" (`coachLines` en `coachText` in `src/placeHistory.ts`).
    Een trainer die in het midden begint en blijft heeft "Vanaf ronde 13", een die vertrekt "Ronde 13 t/m 20", en één ronde is "Ronde 5".
    De pijl is voor het oog; een schermlezer krijgt het woord "naar".
  - **De rondes komen uit de wedstrijden:** het begin is de ronde van de eerste Eredivisie-wedstrijd van de trainer, geteld vanaf de dag dat die begon tot de dag dat de volgende begon.
    Het einde is de ronde vóór het begin van de volgende trainer met een wedstrijd, of de laatste ronde van het seizoen.
    Een trainer zonder wedstrijd staat in de lijst zonder rondes en zonder plek.
  - **De plek:** de plek na de eerste en na de laatste volledige ronde van de trainer; zijn die gelijk, dan staat er "plek 5", en zonder volledige ronde staat er geen plek.
  - **De lijn:** `BarChart` heeft een prop `dividers`, gestreepte verticale lijnen op de rand tussen twee rondes, in het token voor de grondlijn van de grafiek (`--hf-colour-marker-graphic`, 3:1 in licht en donker).
    De lijnen zijn voor een schermlezer verborgen met de rest van de grafiek: de lijst is het tekstalternatief.
  - **De assen:** zie de **Later:**-regel bij de beslissing van #991: 1, 9 en 18 voor de plekken en 1, 8, 17, 25 en 34 voor de rondes, de tussenstappen naar beneden afgerond (`axisTicks`).
- **Waarom:** bij een grafiek over de rondes zijn rondes de natuurlijke tijd; een datum moet de lezer zelf omzetten.
  De plek van begin naar einde laat zien wat een trainer deed.
  De lijst is het tekstalternatief voor de gestreepte lijnen.
  Een seizoen zonder deze kaart houdt zijn trainers, zodat nergens informatie verdwijnt.
  Vijf getallen op de assen lezen rustiger dan een streepje per vijf rondes.
- **Alternatieven:** de kaart Hoofdtrainer overal weghalen (seizoenen zonder grafiek verliezen de trainers); alleen een lijst zonder lijnen; de datum erbij houden (twee tijdsvormen in één kaart).
- **Later:** vervangt voor de seizoenen met de kaart Verloop op de ranglijst _De trainers van een seizoen staan in een kaart met het sterke blauwe vlak onder de stand_.
- **Later:** op 1 december 2026 (#1816) verhuist de kaart Verloop op de ranglijst van Wedstrijden naar de themapagina Seizoen, met haar trainers.
  Wedstrijden heeft de kaart Hoofdtrainer en haar link in de balk "Op deze pagina:" weer bij elk seizoen met een hoofdtrainer, zie `site/`.
- **Later:** op 9 november 2026 (#1015) staat één hoofdtrainer als alinea zonder rondes of plek, en staan meer hoofdtrainers in een lijst met opsommingstekens, met de rondes en de plek op een tweede regel: "Ronde 1–12 · plek 5 → 9".
  Zie _De tekst onder de grafiek van Verloop op de ranglijst heeft vaste vormen_ hieronder.
- **Later:** zie _Verloop op de ranglijst wacht niet op een uitgestelde wedstrijd_ in `site/` (14 december 2026, #2119): de plek van een trainer komt van zijn eerste en laatste ronde met een plek, ook als in die ronde een wedstrijd ontbreekt.
- **Later:** zie _Wedstrijden heeft geen kaart Hoofdtrainer meer_.
