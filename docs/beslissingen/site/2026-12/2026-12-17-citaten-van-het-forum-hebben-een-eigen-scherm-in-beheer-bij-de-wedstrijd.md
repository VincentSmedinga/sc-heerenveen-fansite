# Citaten van het forum hebben een eigen scherm in Beheer, bij de wedstrijd

- **Datum:** 17 december 2026
- **Besluit:** `/beheer/wedstrijden/<nummer>/citaten` (#2187) is het scherm voor de link naar de draad op het forum en voor de citaten van een wedstrijd, bereikbaar met "Citaten van het forum" in de navigatie van de wedstrijd.
  Alleen de eigenaar en een redacteur gebruiken het (`requireRole('owner', 'editor')`).
  - **Gegevens:** de tabel `match_quotes` (migratie `0131`) en de kolom `matches.forum_thread`.
    Een citaat verdwijnt met zijn wedstrijd.
    Verwijdert iemand het account dat een citaat toevoegde, dan blijft het citaat en is `added_by` leeg.
  - **Controle op de server:** de tekst is niet leeg en niet langer dan 280 tekens, de schermnaam is niet leeg, en een adres begint met `https://forum.heerenveen.org/` en is een geldig adres zonder poort of gebruikersnaam.
    De velden tonen elk hun eigen fout; een fout zonder veld krijgt de focus.
  - **Hoogstens drie:** de actie sluit de rij van de wedstrijd af (`SELECT … FOR UPDATE`) voordat ze telt, dus twee redacteuren tegelijk komen niet op vier.
  - **Logboek:** `quote.add`, `quote.remove` en `forum-thread.set`, in dezelfde transactie als de wijziging.
    Bij het weghalen staan de tekst, de schermnaam en het adres in het logboek, zodat het terug te vinden is.
    Een draad die niet verandert, komt niet in het logboek.
  - **Een wedstrijd verwijderen:** wie een wedstrijd van de redactie verwijdert (`match.delete`), verliest ook zijn citaten en de link naar de draad (`onDelete: cascade`).
    De waarschuwing noemt ze, en het logboek heeft de link en elk citaat met tekst, schermnaam en adres.
  - **Zonder JavaScript:** de formulieren werken met server actions en een redirect naar `?gedaan=<woord>`, zoals de andere schermen.
  - **Seed en kopie:** de seed zet bij één wedstrijd een draad en twee citaten met verzonnen namen en tekst.
    `match_quotes` staat als `structure` in `export-plan.ts`: de kopie van acceptatie krijgt geen schermnamen.
- **Waarom:** de citaten horen bij een wedstrijd, maar het formulier van de wedstrijd is al vol, en het verslag staat ook op een eigen scherm.
  Een apart scherm houdt het toevoegen en weghalen van een lijst los van het opslaan van de gegevens van de wedstrijd.
- **Alternatieven:** de citaten in het formulier van de wedstrijd (het formulier wordt een lange pagina met twee soorten opslaan); een citaat bewerken (een redacteur haalt weg en voegt toe, zoals het issue zegt).
- **Later:** sinds 19 december 2026 krijgt elk citaat van een verwijderde wedstrijd een eigen regel `quote.remove` in het logboek, met tekst, schermnaam en adres (#2210).
  De regel `match.delete` houdt de link naar de draad.
  In één regel passen drie lange citaten niet: die werd afgekapt, en #2187 wil dat een weggehaald citaat terug te vinden is.
  Alternatief: de beslissing aanpassen en zeggen dat de regel afgekapt kan worden.
