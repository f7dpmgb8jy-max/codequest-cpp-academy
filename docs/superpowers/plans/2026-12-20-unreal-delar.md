# Del 11–18 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Utöka kursen med del 11–18: klasser, modern C++ och Unreal-C++, inklusive valfria Unreal-projekt med checklista.

**Architecture:** Nytt innehåll som moduler m22–m29 (lektioner i `src/content/lessons/`, övningar i `src/content/modules/level3.ts`, `level4.ts`, `level5.ts`), uppdrag q46+ i `missions.ts`, projekt `p-oop`. Kursplanen (`src/content/course.ts`) får del 11–18 och stegtypen `unreal` (data i `src/content/unreal.ts`). Allt C++-facit verifieras med g++ i `tests/cpp`.

**Tech Stack:** React 19 + TypeScript strict, Vite, Vitest, g++-harness.

**Spec:** `docs/superpowers/specs/2026-12-20-unreal-delar-design.md`

## Global Constraints
- Gränssnitt och innehåll på svenska. Spelexempel. Förklaringar i korta `##`-avsnitt med flera exempel.
- Del 11–15: allt facit körs med g++ (`pnpm verify:cpp`). Inga `explain`-övningar.
- Del 16–18: Unreal-kod får bara förekomma i övningar av typen mcq, order/fill utan `expectedOutput`, review utan `tests`. Inget påstående om att Unreal-kod har körts.
- Unreal-projekt: märks "Görs på en dator med Unreal Engine – appen kan inte kontrollera det"; räknas klart först när alla punkter bockats och användaren trycker Klar.
- Unreal-API som nämns måste vara verkliga namn (UCLASS, UPROPERTY, UFUNCTION, GENERATED_BODY, AActor, UActorComponent, BeginPlay, Tick, DeltaTime, FVector, FRotator, TArray, FString, UE_LOG, BlueprintCallable, EditAnywhere, CreateDefaultSubobject, OnComponentBeginOverlap, AddDynamic).

## Review Focus
- Gammal sparfil (v2) med `course` utan `checks` laddas utan fel. → test i Task 1.
- Delprov i del 16–18 (få kodövningar) ska ändå ge ≥ 7 frågor. → befintligt delprovstest täcker alla delar.
- Repetition i del 16+ kan dra Unreal-frågor och ska aldrig ge `explain`. → befintligt repetitionstest, kör med partIndex 17.
- Unreal-checklistans bockar ska finnas kvar efter omladdning. → test i Task 1 (state-fält).
- Lektionskort med kodblock av Unreal-kod får inte visa "Prova i Kodverkstad" (går inte att köra). → Task 4: Unreal-kod i lektioner skrivs som ```cpp-norun.

---

### Task 1: Ramverk – ämnen, stegtyp `unreal`, checklistor

**Files:** Modify `src/content/types.ts` (Topic += 'klasser','inkapsling','arv','pekare','modern','unreal','actors','unrealpraktik'), `src/content/index.ts` (TOPIC_LABEL, LEVELS available för 3–5), `src/lib/store.ts` (`course.checks: Record<string, number[]>`), `src/content/course.ts` (StepKind += 'unreal'), Create `src/content/unreal.ts`, Modify `src/pages/Course.tsx`, `src/components/CourseOverview.tsx` (ikon). Test: `tests/unit/courseProgress.test.ts`.

**Interfaces:** Produces `interface UnrealTask { id: string; title: string; goal: string; intro: string; checklist: string[]; example?: string; claudePrompt: string }`, `const UNREAL_TASKS: UnrealTask[]`, `findUnrealTask(id)`; `toggleCheck(stepId: string, index: number): void` i `src/learning/course.ts`.

- [ ] Test: `migrate({...defaultState(), course: { done: {}, startedAt: 'x' }}).course.checks` är `{}`; `toggleCheck` lägger till/tar bort index (testas på draft via ren hjälpfunktion `toggled(list, i)`).
- [ ] Kör → FAIL. Implementera. Kör → PASS. `npx tsc -b`. Commit.

### Task 2: Del 11–13 (m22–m24) + uppdrag

**Files:** Create `src/content/lessons/m22-1.md`, `m22-2.md`, `m23-1.md`, `m24-1.md`, `m24-2.md`; Create `src/content/modules/level3.ts` (m22 Klasser och objekt, m23 Konstruktorer och inkapsling, m24 Arv och polymorfism; 8–10 övningar per modul: mcq, predict, fill, order, trace, fix, write, review); Modify `src/content/index.ts` (MODULES), `missions.ts` (q46–q55, kapitel 11–13 i CHAPTERS), `course.ts` (d11–d13).

- [ ] Uppdatera kursplanstestet: `COURSE.length === 18` (failar tills Task 4 är klar – sätt det i Task 4; här: alla nya moduler finns i någon del).
- [ ] Skriv innehållet. Kör `npx vitest run tests/cpp -t "m22|m23|m24|uppdrag"` → PASS. Kör `tests/unit` → PASS. Commit.

### Task 3: Del 14–15 (m25–m26) + uppdrag + stort prov p-oop

**Files:** Create lessons `m25-1.md`, `m25-2.md`, `m26-1.md`, `m26-2.md`; Create `src/content/modules/level4.ts`; Modify `missions.ts` (q56–q63), `projects.ts` (`p-oop`: spelsystem med basklass `Unit`, `Hero`/`Monster`, virtual `attack`, vector av pekare/unique_ptr, 4 delmål med testfall), `tests/cpp/projectSolutions.ts` (lösning), `course.ts` (d14–d15, projekt i d15).

- [ ] Skriv innehåll och lösning. Kör `npx vitest run tests/cpp -t "m25|m26|uppdrag|projekt"` → PASS. Commit.

### Task 4: Del 16–18 (m27–m29) Unreal + checklistor

**Files:** Create lessons `m27-1.md`, `m27-2.md`, `m28-1.md`, `m28-2.md`, `m29-1.md`, `m29-2.md` (Unreal-kod som ```cpp-norun, vanlig C++-likhet som ```cpp); Create `src/content/modules/level5.ts` (8–10 övningar per modul enligt Global Constraints, plus 1–2 vanliga C++-övningar per modul som efterliknar mönstret, t.ex. Tick med deltaTime); Modify `unreal.ts` (u1 Installera och första C++-Actor, u2 Roterande pickup, u3 Pickup som ger poäng, u4 Fiende som jagar spelaren), `course.ts` (d16–d18, unreal-steg före delprovet).

- [ ] Test i `tests/unit/course.test.ts`: `COURSE.length === 18`; d16–d18 innehåller `unreal`-steg; alla `unreal`-ref finns i UNREAL_TASKS; delprov för d18 har ≥ 7 frågor; repetition med partIndex 17 ger inga explain.
- [ ] Kör → FAIL. Skriv innehållet. Kör `tests/unit` och `tests/cpp -t "m27|m28|m29"` → PASS. Commit.

### Task 5: Verifiering och publicering

- [ ] `npx vitest run` (hela sviten) → exit 0. `pnpm build` OK.
- [ ] Playwright 390/1280 px: `/kurs`, `/kurs/d11`, ett Lär dig-steg i d16, ett unreal-steg (bocka alla, Klar → steget klart), delprov d18 startsida; inga sidfel, ingen överflödning.
- [ ] README: nämn del 11–18. Commit, merge till main, push.
