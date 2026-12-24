# De schrijfwijzen van de oude eindstanden staan in de lijst van de importer

- **Datum:** 6 december 2026
- **Besluit:** `clubFullNames` krijgt negen clubs met de schrijfwijzen uit de eindstanden van 1990/91 tot en met 2002/03 (#1964).
  Dat zijn NAC Breda (`NAC`), RKC Waalwijk (`RKC`), SC Cambuur (`Cambuur Leeuwarden`), ADO Den Haag (`FC Den Haag`), Heracles Almelo (`Heracles '74` en `SC Heracles '74`), RBC Roosendaal (`RBC`), TOP Oss (`TOP`), FC Den Bosch (`BVV Den Bosch`) en Haarlem (`FC Haarlem`).
  De volledige naam blijft de huidige naam van de club, dus geen club verandert van naam of adres.
  De projecteigenaar keurde elke club goed, zoals het besluit van 31 oktober 2026 vraagt.
  - `repairClubs` zet de tien schrijfwijzen bij de eerste run na de deploy in `club_names`, met een regel `new name … for club …` in het logboek.
  - `oldSiteClubNames` van de import van de oude site verliest `nac`: de oude site schrijft `NAC Breda`, en die naam staat nu in de lijst van volledige namen.
    `cambuurleeuwarden` blijft, want `Cambuur Lwd.` is geen schrijfwijze in die lijst.
    De regel van de test wordt: een club waarvan de lijst van volledige namen de naam van de oude site kent, staat niet in `oldSiteClubNames`.
- **Waarom:** de stand en de wedstrijden komen van verschillende pagina's van Wikipedia, die een club anders schrijven: `NAC` in de stand, `NAC Breda` bij de wedstrijden.
  De site vindt een club in een stand via de namen van die club, dus de kaart "De plek van <club> en de onze" miste 28 seizoenen bij deze negen clubs.
  De lijst is de plek waar de importer al vastlegt welke schrijfwijzen één club zijn, en `repairClubs` zet ze in `club_names` met een regel in het logboek.
- **Alternatieven:** de lijst van namen in het beheer (werk voor de redactie per club, en `NAC` of `RKC` is een afkorting, geen naam uit een periode).
  Een regel in `normaliseClubName` die een afkorting herkent (raden, wat het besluit van 31 oktober 2026 afwees).
  De namen in de stand vervangen bij het lezen (de stand schrijft dan niet meer wat de pagina zegt waar de bronvermelding naar wijst).
  Een migratie die de namen in `club_names` zet (geen regel in het logboek van de run).
- **Later:** zie _De tabellen van een seizoen noemen een club met de naam uit zijn lijst_ in `site/` (6 december 2026): dat besluit verving niets in de stand zelf en gaat over wat de site toont, niet over het vinden van een club.
