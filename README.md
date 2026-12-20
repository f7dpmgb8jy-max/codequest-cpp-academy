# CodeQuest – C++ Academy

En personlig, svenskspråkig app för att lära sig C++ inför spelutveckling i Unreal Engine – med fokus på att kunna förstå, granska och ändra kod (även kod som AI har skrivit).

- **Kursen:** en väg i 18 delar från *Hej!* till C++ i Unreal Engine. Del 1–10: grunderna fram till structs och större program. Del 11–15: klasser, inkapsling, arv och polymorfism, pekare och modern C++. Del 16–18: Unreal-klasser, Actors och Components och Unreal i praktiken. Varje del blandar *Lär dig* (lektionen som korta kort), övningar som appen rättar själv, *Skriv kod*-uppdrag som kontrolleras med riktig kompilering, *Repetition* (5 frågor, oftare från dina svaga ämnen) och ett *Delprov* (70 %). I del 6, 9, 10 och 15 finns stora prov där du bygger ett program efter en beskrivning.
- **Unreal-delarna:** Unreal-kod kan inte köras i appen. Den förekommer bara i frågor som rättas utan kompilering, och varje Unreal-del har ett valfritt projekt som du gör på en dator med Unreal Engine och bockar av själv, med en färdig text att klistra in i Claude Code.
- **Mörkt och ljust läge** i retrostil (mörkt är standard), snabbväxling i menyn.
- **Tio övningstyper:** flerval, förutse output, hitta och rätta fel, fyll i, sortera rader, skriv kod, kodanalys, loopvisualisering, förklara (självbedömning) och granskning av AI-kod. Dessutom 18 generatorer som skapar nya varianter med korrekt facit.
- **Riktig kompilering** via Compiler Explorer (reserv: Wandbox, OnlineGDB). Koden skickas till tjänsten – det står alltid i gränssnittet.
- **Anpassning utan AI:** nivå per ämne, repetition (1/3/7/14 dagar…), dagens pass, svårighetsanpassning, prov där kunskap och kodning redovisas var för sig.
- **Kodverkstad, projekt, anteckningar och sökbar referens.** Allt sparas lokalt; export/import som JSON.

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

Öppna adressen i Safari → Dela → **Lägg till på hemskärmen**. Appen startar då i helskärm och fungerar offline. Kompilering kräver nätverk.

## Lägga till innehåll

- Lektioner: Markdown i `src/content/lessons/`. Kodblock med ` ```cpp ` blir körbara, ` ```cpp-norun ` visas bara.
- Övningar: modulfiler i `src/content/modules/`. Typerna finns i `src/content/types.ts`.
- Generatorer: `src/content/generators/`.
- Kursplan: `src/content/course.ts` (stegen härleds från moduler, uppdrag i `src/content/missions.ts` och projekt).
- Kör `pnpm verify:cpp` efteråt. Testet kompilerar och kontrollerar varje facit.

Beslut och motiveringar: `docs/decisions/`.
