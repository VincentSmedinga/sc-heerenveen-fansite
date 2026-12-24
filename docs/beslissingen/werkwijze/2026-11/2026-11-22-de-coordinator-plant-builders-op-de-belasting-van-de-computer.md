# De Coördinator plant Builders op de belasting van de computer

- **Datum:** 22 november 2026
- **Besluit:** het vaste aantal van twee Builders tegelijk wordt een regel op de belasting van de computer, met hoogstens vier Builders aan het werk (`AGENTS.md`, _Planning Builders on the load_).
  De Coördinator leest `uptime` voordat hij nog een Builder start, start hem als de belasting over 5 minuten onder 6 ligt en wacht bij 8 of hoger.
  De getallen gelden voor de computer met 10 kernen.
  Een Builder telt alleen zwaar terwijl hij controles draait, en de Coördinator brieft een volgende Builder pas als de vorige aan zijn controles is begonnen of zijn pull request heeft geopend.
  Afhankelijkheden en gedeelde bestanden beslissen eerst, er is één migratie tegelijk onderweg, de zware controles delen één slot, en het tempo van het weekgebruik gaat voor.
- **Waarom:** op 22 november 2026 is 261 minuten lang elke minuut gemeten terwijl een tot vier Builders tien issues bouwden.
  Het vrije geheugen bleef tussen 49% en 67%, en lezen en schrijven belasten de computer niet.
  Zonder Builder in de controles was de belasting gemiddeld 4,1, met één worktree in de controles 5,8, met twee 7,1 en met drie 7,4 (hoogste waarde 14,4).
  Vier tegelijk kwam twee minuten voor, met gemiddeld 10,1.
  De belasting was 54 minuten 8 of hoger en 10 minuten 10 of hoger, bijna altijd met twee of meer worktrees in de controles.
  Wat de run ophield was niet de computer, maar de afhankelijkheden tussen issues, één migratie tegelijk en het ene bestand met beslissingen waarin elke pull request een blok toevoegt.
- **Alternatieven:** twee Builders houden (laat de computer vaak half leeg terwijl de rij wacht); een hoger vast getal (een vast getal houdt geen rekening met wat een Builder net doet).
- **Let op:** de grens van vier is voorlopig, want vier tegelijk is maar twee minuten gemeten.
  Na de volgende mijlpaal kijken we opnieuw, met metingen die Vitest, de build en de browser apart tellen.
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026): de paragraaf in `AGENTS.md` heet nu _Builders on the load_; de regel blijft.
- **Later:** zie _Een afhankelijk issue start op de branch van het eerste_ (20 december 2026): een issue dat op een ander wacht, kan al starten zodra de eerste pull request open is.
