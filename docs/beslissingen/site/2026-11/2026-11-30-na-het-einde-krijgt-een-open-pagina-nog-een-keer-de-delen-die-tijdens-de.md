# Na het einde krijgt een open pagina nog een keer de delen die tijdens de wedstrijd verversen

- **Datum:** 30 november 2026
- **Besluit:** de verversing die het einde ziet, vervangt dezelfde delen als tijdens de wedstrijd (#1757).
  De rest van de pagina blijft staan.
- **Waarom:** wat de schermlezer hoort en wat op het scherm staat, klopt dan met elkaar.
  De bezoeker houdt zijn plaats op de pagina.
- **Alternatieven:** de hele pagina opnieuw laden (de focus en de plaats gaan verloren); een knop "Toon de einduitslag" (de bezoeker moet iets doen).
- **Keuzes bij het bouwen** (30 november 2026):
  - **Altijd gemarkeerd:** elke pagina van een verslag markeert de delen met `data-live-region`, ook als de wedstrijd niet live is.
    Het antwoord na het einde heeft ze zo, en de server hoeft niet te weten welke pagina nog open staat.
    Zonder lopende wedstrijd is er geen verversingskaart, dus ook geen verzoek.
  - **De verborgen regel blijft:** de pagina na het einde zet `LiveState` vóór de uitslag, buiten de delen.
    Het deel dat de regel had, houdt er een achteraan, met de nieuwe stand (`replaceRegions`).
    Anders raakt de uitslag de verversingskaart.
  - **De focus:** stond hij op "Ververs nu" of op de schakelaar, dan gaat hij zonder scrollen naar de regel "Laatst bijgewerkt om".
    Dat geldt ook als het verversen na vier uur stopt.
    De regel kan pas de focus krijgen als de knoppen weg zijn (`tabIndex={-1}`).
  - **Alternatieven bij het bouwen:** een flow in het designsysteem die onder zijn laatste kind ruimte houdt als er iets volgt (een regel in `flow.css` voor alleen deze plek); een lege alinea tussen de uitslag en de verversingskaart (inhoud die niets zegt).
