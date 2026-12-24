# Een club van de oude fansite krijgt een naam en een adres, nog geen Wikipedia-pagina

- **Datum:** 7 november 2026
- **Besluit:** een tegenstander van de oude fansite wordt eerst gezocht in `clubs`, `club_names` en `club_pages` (de naam zonder hoofdletters, spaties en leestekens), dan in een lijst van de Builder voor clubs die anders heten (`N.E.C.` en `NEC`), en wordt anders aangemaakt met een adres uit de naam en zonder `wikipedia_page`.
  De naam van de oude fansite gaat in `club_names` als hij afwijkt.
  De lijst is `oldSiteClubNames` in `apps/importer/src/old-site-clubs.ts`, op de clubcode van het bestand en niet op de naam, en een club in de lijst van volledige namen (`club-names.ts`) staat er niet in.
  Een club van de lijst die er nog niet is, wordt aangemaakt onder de naam van de lijst, met de naam van de oude fansite als andere naam.
  Een club die samengevoegd of verhuisd is (zoals `Dordrecht '90` en `SVV`, die samen FC Dordrecht werden) is een club van zichzelf, tot een besluit anders zegt.
  Botst het adres, dan wint de bestaande club en krijgt de nieuwe een nummer erachter (`ajax-2`).
- **Waarom:** een club hoort één rij te zijn, ook als Wikipedia hem later vindt: de import van Wikipedia geeft een club zonder pagina de pagina zodra een wedstrijd hem noemt (`createClubBook`).
  Een rij zonder pagina is toegestaan, want `wikipedia_page` mag leeg zijn.
  Een lijst op de code laat een wijziging in een naam in het bestand geen club naar een andere wijzen.
- **Alternatieven:** elke club meteen bij Wikipedia opzoeken (de importer vraagt dan voor ongeveer 90 clubs om een pagina, buiten wat de Wikipedia-import al doet).
  De lijst van volledige namen gebruiken voor alle schrijfwijzen (die lijst werkt op de naam, en geldt ook voor de import van Wikipedia).
- **Later:** zie _De schrijfwijzen van de oude eindstanden staan in de lijst van de importer_ (6 december 2026): "een club in de lijst van volledige namen staat er niet in" geldt nu voor de naam van de oude site.
  SC Cambuur staat in beide lijsten, want de lijst van volledige namen kent `Cambuur Lwd.` niet; `nac` verdween uit `oldSiteClubNames`.
- **Later:** zie _Dordrecht '90 en FC Dordrecht zijn één club_ (13 december 2026): `Dordrecht '90` is geen club van zichzelf meer.
  Voor `SVV` blijft dit gelden.
