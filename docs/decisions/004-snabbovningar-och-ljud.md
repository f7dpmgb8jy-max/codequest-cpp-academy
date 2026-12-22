# 004 – Snabbövningar, missar som kommer tillbaka och ljud

**Snabbövningarna ligger utanför modulerna** (`src/content/quick.ts`). Kursens steg numreras efter
innehållet i modulerna, så nya övningar där skulle flytta stegen och förstöra sparade framsteg.
Repetition, träning, snabbpass och prov hämtar dem ändå. *Skriv ur minnet* används inte i prov, eftersom svaret visas först.

**Facit kontrolleras mot g++.** Undantag är påståenden och par som handlar om ord och begrepp. De har ingen kod att köra.

**Missar görs om i slutet av passet**, högst två omgångar med högst fem uppgifter. Det går att hoppa över.
Det finns inga liv och inget straff för fel.

**Ljuden är egna** och skapas med Web Audio. Inga ljudfiler, inga nya beroenden, fungerar offline.
Inställningen `settings.sound` är ett tillägg, så `SCHEMA_VERSION` är oförändrad.

**Knappljud (2026-12-22).** Varje knapp, flik, länk och kryssruta ger ett kort svagt ljud (`tryck`, `flik`, `val`).
En enda lyssnare i `src/lib/sound.ts` sköter det, så nya knappar får ljud av sig själva. Gav trycket rätt eller fel
hörs bara det ljudet. Att skriva i editorn är tyst. `settings.tapSound` stänger av knappljuden utan att röra resten.
Rätt och fel hörs nu även i Felsökning, Projekt, Förklara med egna ord och egna övningar. Ljuden är desamma som förut.
Svarar inte kompilatortjänsten är det tyst, eftersom ingenting är rättat.
