# Eén functie bepaalt de volgorde van een uitslag, en een test houdt dat zo

- **Datum:** 22 december 2026
- **Besluit:** `homeFirst(home, ours, theirs)` in `@fansite/design-system/score` geeft twee waarden in de volgorde van de clubs, de thuisclub eerst (#2375).
  Componenten, pagina's, het beheer, `packages/db` en `packages/shared` gebruiken die; `@fansite/shared` hangt daarvoor van `@fansite/design-system` af.
  `apps/site/src/score-order.test.ts` faalt als een bronbestand twee cijfers van ons en van hen naast elkaar schrijft zonder die functie.
  De tellingen over thuis- en uitwedstrijden staan met hun reden op een lijst in de test, en de test zegt in zijn commentaar welke schrijfwijzen hij niet ziet.
  De importer valt buiten de test: zijn logs en rapporten staan niet op de site of in het beheer.
- **Waarom:** elke plek koos de volgorde zelf, en daardoor bleef op een paar plekken onze score voorop staan.
- **Alternatieven:** de functie in `@fansite/shared` (het designsysteem krijgt dan een afhankelijkheid met `nodemailer`); een eigen regel van ESLint (meer gereedschap voor hetzelfde).
