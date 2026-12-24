# Uitloggen is de laatste knop van de balk van het beheer

- **Datum:** 2 november 2026
- **Besluit:** Uitloggen is een knop in een formulier, het laatste item van de balk van het beheer (#650).
  - **De plek:** `SectionBar` heeft de prop `end` voor één knop die geen scherm is (`action` en `label`), als laatste item van de rij, in dezelfde `nav`.
    Op een bureaublad staat de knop aan het rechteruiteinde van de balk; op een telefoon schuift hij mee met de schermen en bereik je hem door te scrollen of met het toetsenbord.
  - **De knop:** een pil als de koppelingen, in een formulier met de serveractie `logOut`, dus een POST die ook zonder JavaScript werkt.
    Een koppeling die uitlogt kan een andere site laten uitvoeren.
  - **Het adres en de rol** blijven onder de kop Beheer op `/beheer`, en komen niet in de balk.
- **Waarom:** wie uitlogt hoeft dat niet elk moment te kunnen, en de balk blijft één regel hoog zonder extra plek of aparte regel.
  In de balk passen het adres en de rol niet op een telefoon, en wie wil weten met welk account hij is ingelogd, vindt het op de startpagina.
- **Alternatieven:** Uitloggen vast in beeld aan het rechteruiteinde, buiten de scrollende rij (neemt op een telefoon ruimte van de schermen); een tweede regel onder de koppelingen (de balk wordt twee regels hoog op elke pagina); een koppeling naar een uitlogpagina (een extra stap en een pagina erbij); het adres als `title` of verborgen tekst bij de knop (een tooltip bestaat niet op een telefoon).
- **Later:** zie _Eén balk voor de subpagina's van het hoofdmenu en de schermen van een onderdeel_ in `designsysteem/` (2 november 2026): de prop `end` zit op `NavigationBar`, dat een `label` moet hebben, en `SectionBar` bestaat niet meer.
- **Later:** zie _Het menu van het beheer heeft vier groepen in twee regels_ (23 december 2026): Uitloggen is de laatste knop van de eerste regel, en die schuift niet meer maar breekt af.
- **Later:** zie _De regels van het beheer en het hoofdmenu met Beheer schuiven opzij_ (23 december 2026, #2462) in `designsysteem/`: Uitloggen schuift weer mee met de eerste regel als die niet past.
