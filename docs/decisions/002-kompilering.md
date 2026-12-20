# 002 – Riktig C++-kompilering via externa tjänster

**Krav:** riktig kompilering (inga påhittade resultat), gratis, inga nycklar i klientkoden, användarens kod får inte köras oskyddat på en egen värd.

**Beslut:** koden skickas direkt från webbläsaren till en gratis tjänst som kompilerar och kör den i sin egen sandlåda. Gränssnittet `CompilerBackend` (`src/compiler/types.ts`) gör tjänsterna utbytbara.

1. **Compiler Explorer** (godbolt.org) – standard. GCC 14.2, `-std=c++20 -Wall`, stdin stöds, tidsgräns cirka 20 s hos tjänsten.
2. **Wandbox** (wandbox.org) – reserv. GCC 13.2, C++20.
3. **OnlineGDB** – manuell reserv: koden kopieras och sidan öppnas.

Båda tjänsterna tillåter anrop från webbläsare (CORS) och kräver ingen nyckel. Klienten avbryter efter 30 s och begränsar utskriften till 20 000 tecken. Svarar ingen tjänst visas ett tydligt felmeddelande – aldrig ett påhittat resultat.

**Bortvalt:** Piston (publika API:t kräver nyckel sedan 15 februari 2026), Judge0 (kräver nyckel), egen server (kostar och skulle köra okänd kod).

**Konsekvens:** gränssnittet visar alltid att koden skickas till tjänsten. Kompilering kräver nätverk; resten av appen fungerar offline.
