# Speeltijd heeft de kaart Doelmannen: wedstrijden, minuten en keren de nul gehouden per doelman

- **Datum:** 3 december 2026
- **Besluit:** de zijkolom van Speeltijd heeft de zachte kaart Doelmannen, direct na Kaarten en voor Negentig minuten, met het anker `#doelmannen` (#1894).
  Ze heeft de knop voor een afbeelding, zoals de kaarten ernaast.
  - **Wie een doelman is:** een speler van ons met de linie `doelman` (`persons.line`).
    Elke doelman die in een verslag van het seizoen stond, heeft een rij, ook wie op de bank bleef: die heeft 0, 0 en 0.
  - **De kolommen:** gespeeld, minuten en nul, de woorden en iconen van `tableColumns` die de tabel van een doelman op zijn eigen pagina ook heeft, met de legenda eronder.
    Gespeeld zijn de wedstrijden in het veld, in de basis of als invaller; minuten zijn de `minutes` van `readPlayerReportStats`, zoals in Alle spelers.
  - **De nul:** een wedstrijd in de basis waarin hij niet werd gewisseld, geen rode of geel-rode kaart kreeg en we niets tegenkregen (`goals_against` van de wedstrijd is 0).
    Dat is de regel van `wholeMatches` met een tegendoelpunt minder, dezelfde als voor de nul op de pagina van een doelman.
    Een tegendoelpunt in de verlenging telt mee, de strafschoppen na de verlenging niet.
    Een doelman die inviel, krijgt de nul niet.
    De regel staat op één plek, `keptCleanSheet` in `packages/db/src/match-reports.ts`.
    `readPlayerReportStats` geeft de telling als `cleanSheets` en de linie als `personLine`; de kaart leest ze alleen voor een doelman.
  - **De volgorde:** de meeste minuten eerst, dan op achternaam; de minuten zijn het kerngetal van de tabel, en de bezoeker kan sorteren.
    De tabel is een `DataTable` zonder plekken, omdat ze geen ranglijst is.
  - **Wat de gegevens beperkt:** de regel onderaan de kaart is dezelfde als bij Kaarten en Assists: "Van 2 van de 14 wedstrijden kennen we de doelmannen niet.".
    Rust de kaart op alle gespeelde wedstrijden, dan staat er niets.
    Het issue noemde "Op basis van X van de Y gespeelde wedstrijden"; de kaart volgt Kaarten en het hoofdstuk Redactie.
  - **Leeg:** "Nog geen doelman in de verslagen." in het lopende seizoen, en "In 2005/06 stond geen doelman in de verslagen." in een afgelopen seizoen, met het seizoen vooraan zoals bij Kaarten.
  - **Waar en wanneer:** alleen bij een seizoen met minstens één verslag dat klaar is, zoals de kaarten ernaast, en ze volgt de keuze van competitie.
    Niet over alle seizoenen: dat wacht op de opstellingen van alle seizoenen (#1226).
  - **De gegevens om te testen:** in de seed krijgen de verzonnen doelmannen de linie `doelman`, zodat de kaart in de rooktest en op de screenshots rijen heeft.
    De andere verzonnen personen houden geen linie.
- **Waarom:** supporters willen weten hoe vaak onze doelman de nul hield.
  In de kopie van acceptatie van 25 november 2026 begon in elk van de 520 wedstrijden met een opstelling één van 10 doelmannen, en in 155 kregen we niets tegen.
  De kaart volgt de verslagen.
  In die kopie staat in twee verslagen dat de doelman in de 90e minuut het veld verliet, dus telt de kaart 153 keer de nul, tot die verslagen zijn verbeterd.
- **Alternatieven:** de nul ook voor een doelman die gewisseld werd of inviel (dan krijgen twee doelmannen in één wedstrijd de nul); een top 5 op de keren de nul (de bank en de weinig gebruikte doelmannen vallen dan weg); nieuwe woorden "Wedstrijden" en "Nul gehouden" in `tableColumns` (dan heeft dezelfde kolom op twee pagina's twee namen).
- **Later:** zie _Speeltijd begint met Alle spelers, en Wie stond waar? heet Basisspelers per positie_ (21 december 2026): Doelmannen staat tweede in de smalle kolom, na Minuten en voor Kaarten.
- **Later:** zie _De kolom heet "de nul"_ (23 december 2026, #2493): de kolom heet nu "de nul".
- **Later:** zie _De cijfers van spelers tellen elk verslag met onze elf basisspelers_ (25 december 2026): voor de cijfers van onze spelers telt elk verslag met onze elf basisspelers, ook als het niet af is.
- **Later:** zie _De tabellen van een selectie hebben geen rijen met alleen nullen: wie niet speelde, staat eronder_ (25 december 2026): een doelman die niet speelde, heeft geen rij meer.
