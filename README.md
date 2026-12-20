# CodeQuest – C++ Academy

En personlig, svenskspråkig app för att lära sig C++ inför spelutveckling i Unreal Engine – med fokus på att kunna förstå, granska och ändra kod (även kod som AI har skrivit).

- **Uppdrag (startläget):** 45 uppdrag i 10 kapitel, från att skriva ut *Hej!* till ett litet RPG med struct och vector. Du får ett mål och förväntad output, skriver koden och trycker *Kontrollera*. Blir det fel visas skillnaden rad för rad med tips (stora/små bokstäver, endl, mellanslag, fel tal, för många varv …) och stegvisa ledtrådar. Ett kort starttest (8 frågor) föreslår var du ska börja.
- **Mörkt och ljust läge** i retrostil (mörkt är standard), snabbväxling i menyn.
- **Utbildning:** nivå 1 (modul 1–12 + slutprojektet *Medieval Kingdom*) och nivå 2 (modul 13–21 + projekt). Nivå 3–6 visas på kartan men är inte byggda än.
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
- Uppdrag: `src/content/missions.ts`, starttest: `src/content/diagnostic.ts`.
- Kör `pnpm verify:cpp` efteråt. Testet kompilerar och kontrollerar varje facit.

Beslut och motiveringar: `docs/decisions/`.
