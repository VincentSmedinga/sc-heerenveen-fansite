# Een strakke stap op een smalle plek

- **Datum:** 16 november 2026
- **Besluit:** wordt de plek van een schakelaar smaller dan de schakelaar zelf, dan gaan de letters naar 13 pixels en de ruimte aan weerskanten naar 0,5 rem, op elke schermbreedte (#1323).
  Het component beslist dit met een containerquery, geen pagina bepaalt zijn eigen indeling.
  `Page.Toolbar` is daarvoor een plek met een eigen breedte (`container-type: inline-size`), ook onder 52 rem.
  De grenzen hangen af van het aantal keuzes, want de breedte van de schakelaar doet dat: onder 15 rem voor twee of drie keuzes, onder 19 rem voor vier en onder 24 rem voor vijf of meer.
  Vijf keuzes krijgen onder 20 rem, op een telefoon van 320 pixels, nog een stap: 0,25 rem aan weerskanten.
  De klasse `hf-segmented-compact` neemt de strakke stap altijd.
- **Waarom:** vijf keuzes zijn 368 of 376 pixels breed, en de zijkolom is tussen 52 en 60 rem smaller dan dat; met de strakke stap (311 of 318) past elke schakelaar vanaf 52 rem, en ook op een telefoon van 390 pixels.
  Op 320 pixels is de werkbalk 288 pixels breed en past vijf keuzes na de extra stap in ongeveer 278 pixels.
  Een zijkolom van ongeveer 16 rem, op een telefoon op zijn kant met een grote inzet, is smaller dan dat: daar breekt het langste woord, maar de pagina scrolt niet zijwaarts.
- **Alternatieven:** een extra rij onder de kop als hij te breed is (de projecteigenaar wilde geen terugvalrij); een kleinere schakelaar met minder keuzes; de grenzen uit de inhoud van de schakelaar laten volgen (een containerquery kan niet vragen naar de breedte van wat erin staat).
- **Later:** zie _Met grote tekst breken legenda's en Op deze dag eerst af, en keuzes die niet naast elkaar passen staan onder elkaar_ (5 december 2026).
  Het langste woord breekt niet meer: passen de keuzes na de strakke stap nog niet naast elkaar, dan staan ze onder elkaar.
  De strakke stap blijft zoals hier staat.
