# Seizoen zegt in een vierde regel hoe ver we kwamen in de beker, in Europa en in de play-offs

- **Datum:** 2 december 2026
- **Besluit:** de kaart "Meer van …" op Seizoen krijgt een vierde regel, "Beker en Europa", met een link naar Beker en Europa en een feit over het seizoen (#1827).
  Seizoen maakt geen nieuwe kaart voor dit feit.
  Het feit heeft tot drie delen, gescheiden door een punt: de beker, Europa en de play-offs.
  Elk deel staat er alleen als het seizoen er een wedstrijd in speelde, en zonder de drie is er geen regel.
- **Waarom:** de kaart bestaat voor een link en een feit per thema, en een vijfde kaart in een kolom van twee is te veel.
  Bij het seizoen staat zo hoe ver we kwamen, zonder dat je naar alle seizoenen gaat.
  De play-offs om een Europese plek zijn een eigen verhaal van een seizoen, en bij 12 seizoenen hadden we ze.
- **Alternatieven:** een eigen kaart in de zijkolom; de play-offs weglaten, zoals Europa per seizoen doet.
- **Keuzes bij het bouwen** (2 december 2026):
  - **Dezelfde woorden als Beker en Europa:** de beker en Europa komen uit `cupSeasonsOf` en `europeSeasonsOf`, de code van de kaarten De beker per seizoen en Europa per seizoen, met een kleine letter voorop: "KNVB Beker: uitgeschakeld in de kwartfinale", "Europa League: groepsfase".
    Speelden we twee toernooien, dan staan beide namen voor de dubbele punt en hoort de ronde bij het laatste.
    Een test legt vast dat de twee pagina's voor elk seizoen dezelfde woorden gebruiken.
  - **De beker loopt nog:** alleen in het lopende seizoen staat er "nog bezig", zoals op de kaart.
  - **De play-offs:** de regel noemt de competitie, zoals "Play-offs Conference League", en de uitkomst van de laatste ronde, met de tekst van die ronde voor de komma: "uitgeschakeld in de halve finale", of "eerste ronde gewonnen".
    Een ronde met twee wedstrijden heeft als uitkomst het totaal van de twee uitslagen.
    Staat dat gelijk, dan beslissen de strafschoppen, en zijn er geen, dan staat er alleen de ronde, zoals "eerste ronde".
    Is een wedstrijd van de laatste ronde nog te spelen, dan staat er "nog bezig".
    De regel zegt alleen de laatste ronde: 2007/08 verloor de halve finale van Ajax en won daarna de tweede ronde, en zegt "ronde 2 gewonnen".
  - **Zonder naam of zonder uitkomst:** een ronde zonder naam, zoals "Wedstrijd 6" in de oude seizoenen, en een uitkomst die we om een andere reden niet kennen, zoals bij een ontbrekende uitslag, geven het aantal gespeelde wedstrijden: "KNVB Beker: 3 wedstrijden".
    Dat geldt voor elk van de drie delen.
  - **Een afgelaste wedstrijd** telt in geen van de delen mee.
  - **De link** gaat naar Beker en Europa zoals die is: de pagina heeft geen seizoenskeuze, dus de link houdt geen seizoen vast.
  - **Voor en na #1866:** de rondes van de bekerwedstrijden van 1990/91 tot en met 2006/07 heten nu `Wedstrijd N`, dus die seizoenen zeggen "KNVB Beker: 8 wedstrijden".
    Zodra #1866 ze de echte naam geeft, zegt de regel hoe ver we kwamen, zonder dat deze code verandert, want ze volgt `cupSeasonsOf`.
    De Europese wedstrijden van die seizoenen en de play-offs van 2005/06 houden `Wedstrijd N` en dus het aantal wedstrijden.
- **Later:** zie _Seizoen heeft een regel Beker en een regel Europa_ (4 december 2026, #1938): de vierde regel is nu twee regels, Beker met de beker en Europa met Europa en de play-offs, elk met een link naar zijn eigen pagina.
  De woorden van de delen blijven.
- **Later:** zie _Per seizoen zegt alleen de ronde_ (4 december 2026, #1944): de kaart Per seizoen op Beker zegt nu alleen de ronde, en Seizoen houdt zijn zin, zoals "uitgeschakeld in de kwartfinale".
  De test legt nu vast dat de zin van Seizoen eindigt op de ronde van de kaart.
- **Later:** zie _Meer van een seizoen vervalt op Verloop_ (26 december 2026, #2701): de kaart en haar regels zijn weg.
