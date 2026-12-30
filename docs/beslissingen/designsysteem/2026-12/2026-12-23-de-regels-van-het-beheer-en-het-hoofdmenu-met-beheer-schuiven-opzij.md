# De regels van het beheer en het hoofdmenu met Beheer schuiven opzij

- **Datum:** 23 december 2026
- **Besluit:** de regels van het menu van het beheer en het hoofdmenu met "Beheer" schuiven opzij in plaats van door te lopen (#2462).
  Op 20em en smaller lopen ze door op een nieuwe regel.
  Voor wie niet is ingelogd, verandert het hoofdmenu niet.
  - **De rij** is de `ShortcutsRow` van de balken van de openbare site, met dezelfde vervaging.
    Met `current` brengt hij ook een link met `aria-current="true"` in beeld, en opnieuw na een klik binnen de site.
    De balk met subpagina's en "Op deze pagina" krijgen dat niet en werken zoals eerst.
    In een browser zonder scroll-gestuurde animaties is de vaste vervaging van het hoofdmenu niet breder dan de ruimte na de laatste link.
    Die link vervaagt daardoor niet als het menu past of tot het einde is geschoven.
  - **Het hoofdmenu** krijgt `scrolls` op `Navigation`; de site zet hem aan voor wie is ingelogd.
  - **De volgorde in de code:** met `scrolls` komt de balk met subpagina's na alle links van het menu, niet direct na de link van zijn onderdeel.
    Zo volgen het toetsenbord en de schermlezer wat je ziet.
- **Waarom:** op een telefoon kost een tweede regel ruimte, en de balken van de openbare site schuiven al zo.
  Een rij die schuift, kan de balk met subpagina's niet tussen haar links houden: die zou mee schuiven en mee vervagen.
- **Alternatieven:** blijven doorlopen (de regels zijn hoger en "Forum" staat alleen op een tweede regel); ook het menu voor bezoekers laten schuiven (dat past nu en hoeft niet te veranderen); de balk in het onderdeel van zijn link laten en hem met absolute positie buiten de rij zetten (de vervaging raakt hem dan ook, en zijn hoogte moet vooraf bekend zijn).
- **Later:** zie _Onder 30rem staan de links van een schuivend hoofdmenu minstens 1rem uit elkaar_ (23 december 2026, #2464).
- **Later:** zie _Een balk die opzij schuift, houdt zijn plek tussen pagina's_ en _Beheer staat al bij de eerste weergave in het menu_ (29 december 2026, #2933): de balk met subpagina's werkt niet meer zoals eerst, en de site gebruikt `reveal` in plaats van `scrolls`.
