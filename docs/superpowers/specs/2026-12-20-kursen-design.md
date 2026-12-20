# Kursen – en enda väg genom allt

## Syfte
Användaren vill lära sig C++ från noll (mål: förstå och ändra kod i Unreal-projekt med Claude Code).
Idag är innehållet utspritt över Utbildning, Träning, Prov och Uppdrag. Allt ska slås ihop till
**en kurs**: delar i rader, varje del en blandning av steg, prov i slutet av varje del,
repetition som anpassas efter vad som går dåligt, och ett stort byggprov när det mesta sitter.

## Mål
- En flik **Kursen** med 10 delar, från "skriv ut Hej" till structs, funktioner och små system.
- Steg av blandade slag inom varje del:
  - **Lär dig** – lektionen visas som kort, ett avsnitt (`##`) i taget, med Nästa-knapp.
  - **Skriv kod** – ett uppdrag (mission) som rättas mot förväntad output.
  - **Övning** – befintliga övningar som appen rättar själv: förutse output, flerval, fyll i,
    sortera rader, hitta felet, kodanalys (trace), loopvisualisering, granska kod.
  - **Repetition** – 5 frågor från alla ämnen hittills, viktade så att svaga ämnen kommer oftare
    och starka mer sällan men aldrig aldrig. Genererade varianter används när de finns.
  - **Delprov** – i slutet av varje del, ämnena i delen plus lite repetition. Godkänt ≥ 70 %.
  - **Stort prov** – bygg ett program efter en tydlig beskrivning (befintliga projekt med
    delmål och testfall). Efter del 6 (Medieval Kingdom) och i del 10.
- Nya begrepp introduceras när de behövs och används sedan i fler och fler senare steg.
- Börjar från noll: gamla framsteg nollställs, men sparas först som säkerhetskopia.
- Hem visar "Fortsätt: Del X · steg Y" och framsteg per del.

## Inte med
- Ingen AI-integration (användarens beslut 2026-12-20). "Be Claude om hjälp" (kopiera text) finns kvar.
- Inga självbedömda frågor (övningstypen *explain*) i kursen – bara sådant appen rättar själv.
- Inga nya nivåer 3–6 i den här ändringen.
- Starttestet tas bort ur gränssnittet (användaren börjar från noll).

## Anti-mål
- Inte en lång textvägg: Lär dig-steg visas avsnitt för avsnitt.
- Inte ett prov hela tiden: fel i vanliga steg ger tips, inte straff; inga steg låses.
- Inga påhittade resultat: kod rättas med riktig kompilering som idag.

## Begränsningar
- Statisk webbapp (GitHub Pages), localStorage, ingen server.
- Allt facit verifieras mot g++ i `tests/cpp` som idag.

## Tillvägagångssätt
1. **Kursplan som data + härledd ordning (valt).** En fil beskriver delarna (vilka moduler,
   lektioner, uppdrag, projekt). Stegen byggs av en funktion som flätar ihop lektion → lätta
   övningar → uppdrag → svårare övningar → repetition → delprov. Återanvänder allt innehåll,
   lätt att testa och justera.
2. Handskriven steglista för varje del. Mest kontroll, men ca 200 steg att skriva för hand och
   lätt att missa innehåll.
3. Behålla flikarna och bara lägga till en "väg"-sida ovanpå. Löser inte önskan om att slå ihop.

Användaren godkände förslaget (kurs med delar, blandade steg, delprov, adaptiv repetition, stort
prov, börja från noll) och valde bort AI.

## Byggarens val (inom ramen ovan)
- Stegtillstånd: lektion klar = `lessonsDone`; övning klar = besvarad minst en gång;
  uppdrag klart = godkänt; repetition/delprov/stort prov sparas i ett nytt fält `course`.
- Stort prov rekommenderas när alla ämnen hittills har nivå ≥ 2, men går alltid att öppna.
- Gamla sidor (lektion, övning, kodverkstad, referens, anteckningar, projekt) finns kvar som
  verktyg och länkmål. Flikarna blir Hem, Kursen, Kod, Referens, Mer.
