# CodeQuest – C++ Academy

En personlig, svenskspråkig app för att lära sig C++ inför spelutveckling i Unreal Engine – med fokus på att kunna förstå, granska och ändra kod (även kod som AI har skrivit).

- **Kursen:** en väg i 19 delar från *Hej!* till C++ i Unreal Engine. Del 1–10: grunderna fram till structs och större program. Del 11–15: klasser, inkapsling, arv och polymorfism, pekare och modern C++. Del 16–19: Unreal-klasser, Actors och Components, Unreal i praktiken och spelsystem (Character, Enhanced Input, Health Component, interaktion, inventory och uppdrag). Varje del blandar *Lär dig* (lektionen som korta kort), övningar som appen rättar själv, *Skriv kod*-uppdrag som kontrolleras med riktig kompilering, *Repetition* (5 frågor, oftare från dina svaga ämnen) och ett *Delprov* (70 %). I del 6, 9, 10 och 15 finns stora prov där du bygger ett program efter en beskrivning.
- **Unreal-delarna:** Unreal-kod kan inte köras i appen. Den förekommer bara i frågor som rättas utan kompilering, och varje Unreal-del har ett valfritt projekt som du gör på en dator med Unreal Engine och bockar av själv, med en färdig text att klistra in i Claude Code.
- **Mörkt och ljust läge** i retrostil (mörkt är standard), snabbväxling i menyn.
- **Femton övningstyper:** flerval, förutse output, hitta och rätta fel, fyll i, sortera rader, skriv kod, kodanalys, loopvisualisering, förklara (självbedömning) och granskning av AI-kod. Fem är snabbövningar för mobilen: para ihop, bygg kodraden av brickor, hitta felraden, blixtrunda (sant eller falskt) och skriv ur minnet. Dessutom 46 generatorer som skapar nya varianter med facit kontrollerat mot g++.
- **Riktig kompilering** via Compiler Explorer (reserv: Wandbox, OnlineGDB). Koden skickas till tjänsten – det står alltid i gränssnittet.
- **Anpassning utan AI:** nivå per ämne, repetition (1/3/7/14 dagar…), dagens pass, svårighetsanpassning, prov där kunskap och kodning redovisas var för sig.
- **Kunskapsprofil:** nivå 0–5 per ämne i fem förmågor (teori, läsa kod, hitta fel, praktisk programmering, lösa utan hjälp). Bygger på svar och lösningar, inte XP. Diagnostiskt startprov, rekommenderad väg, veckorapport och testet *Redo för Medieval Kingdom?*.
- **Träning:** välj ämnen, svårighet, antal (eller obegränsat) och uppgiftstyp. Fler uppgifter i det du gör fel på. Dagens blandade pass på 15/30/45/60 minuter.
- **Missar kommer tillbaka:** det du svarar fel på görs om i slutet av passet och samlas under *Mina misstag* tills du löst det. *Snabbpass* är åtta korta uppgifter i det du behöver mest.
- **Ljudeffekter:** egna korta ljud som räknas fram i webbläsaren (inga filer), med inställning för på, låg volym och av.
- **Återkoppling:** felkategori (kompilering, logik, läsfel, format, tidsgräns, tjänst), begrepp att repetera, liknande uppgift med nya värden och steg-för-steg-visualisering. Regelbaserat, ingen AI.
- **Visualiseringar** (steg framåt/bakåt) för if/else, logik, char, while, for, break, continue, nästlade villkor och loopar, funktioner, scope, arrays och vector – förberäknade och kontrollerade mot g++.
- **Granska kod:** AI-liknande kod att granska och rätta mot riktiga tester, och jämförelser av två lösningar.
- **Spelmatematik:** 14 moduler (koordinater, vektorer, avstånd, normalisering, skalärprodukt, vinklar, lerp, deltaTime m.m.) med interaktiv vektorlek.
- **Kodverkstad, projekt, anteckningar och sökbar referens.** Allt sparas lokalt; export/import som JSON. Anteckningsboken kan importeras från en egen JSON-fil och stannar på enheten.

## Kom igång lokalt

```bash
pnpm install
pnpm dev          # http://localhost:5173
pnpm build        # bygger till dist/
pnpm typecheck
pnpm verify:cpp   # kör alla facit, lösningar och exempel mot g++ (kräver g++ installerat)
```

## Publicera på GitHub Pages (gratis)

1. Pusha till grenen `main`.
2. Öppna repot på GitHub → **Settings → Pages → Build and deployment → Source: GitHub Actions** (en gång).
3. Arbetsflödet `.github/workflows/deploy.yml` bygger och publicerar. Adressen blir `https://<användarnamn>.github.io/codequest-cpp-academy/`.

## Lägg till på iPhone

Öppna adressen i Safari → Dela → **Lägg till på hemskärmen**. Appen startar då i helskärm och fungerar offline för sidor du redan har öppnat. Kompilering kräver nätverk. En ny version laddas när appen öppnas med nät; sparade framsteg ligger kvar (de finns i webbläsarens lagring, inte i cachen).

## Kompileringstjänster och rättning

Villkor, integritet och gränser för Compiler Explorer och Wandbox, felkategorierna och vad rättningen kan och inte kan avgöra: se [docs/kompilatorer.md](docs/kompilatorer.md).

## Tester

```bash
pnpm test         # allt: logik, regressionstester och alla facit mot g++ (cirka 7 minuter)
npx vitest run tests/unit   # bara logik och regressionstester (cirka 1 sekund)
```

## Lägga till innehåll

- Lektioner: Markdown i `src/content/lessons/`. Kodblock med ` ```cpp ` blir körbara, ` ```cpp-norun ` visas bara.
- Övningar: modulfiler i `src/content/modules/`. Typerna finns i `src/content/types.ts`.
- Generatorer: `src/content/generators/`.
- Kursplan: `src/content/course.ts` (stegen härleds från moduler, uppdrag i `src/content/missions.ts` och projekt).
- Kör `pnpm verify:cpp` efteråt. Testet kompilerar och kontrollerar varje facit.

Beslut och motiveringar: `docs/decisions/`.
