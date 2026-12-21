# 005 – Ingen lokal AI-modell i 3.0

**Beslut:** appen levereras utan språkmodell. Hjälpen bygger på en riktig kompilator, ett syntaxträd och
regler. Modellerna som får plats på en telefon gav fel förklaringar för ofta för någon som håller på att lära sig.

## Så testades det (2026-12-21)

GGUF-filer i Q4_K_M, samma svenska frågor till alla: förklara while, if/else, char och break, hitta ett
saknat semikolon och ett logiskt fel, bedöm fyra elevsvar, skriv en nedräkning och en butik.
Först utan stöd, sedan med fakta från lektionerna i frågan.

| Modell | Storlek | Resultat |
|---|---|---|
| Qwen3 0.6B | 397 MB | Obegriplig svenska, fel fakta |
| Qwen3.5 0.8B | 533 MB | Fel fakta |
| Gemma 3 1B | 806 MB | Python i stället för C++, fel om char och semikolon. Fel även med fakta i frågan |
| Qwen3 1.7B | 1107 MB | Bäst av de små. Fel om semikolon, logiskt fel och oändlig loop utan stöd. Med stöd rätt på 2 av 4 elevsvar |
| Qwen3.5 2B | 1281 MB | Påhittade ord, fel om break och semikolon |
| Gemma 3 4B | 2490 MB | Mest rätt med stöd: båda programmen, ledtråden och 3 av 4 elevsvar. Otydlig om semikolonfelet |
| Gemma 4 E2B | 3107 MB | Rätt på de två frågor som hann testas. Testet avbröts, modellen är för stor för en telefon |

**I webbläsaren:** `@wllama/wllama` 4.1.0 i Chromium på en server utan grafikkort och utan COOP/COEP, som på
GitHub Pages (en tråd). Qwen3 0.6B: cirka 8 token/s. Qwen3 1.7B: första ordet efter 8,6 s, 60 token på 28,6 s.
Nedladdning till OPFS, avbrott och radering fungerade.

**Inte testat:** riktig iPhone, WebGPU på ett riktigt grafikkort, nedladdning från Hugging Face.

## Alternativ

- *Liten modell som valfri funktion.* Nej: den skulle låta säker och ha fel, och en nybörjare kan inte se skillnaden.
- *Gemma 3 4B eller Gemma 4 E2B på dator med WebGPU.* Möjligt senare. Kräver test på en riktig dator med grafikkort.
- *Betald AI-tjänst eller Claude-kontot som API.* Uteslutet av uppdraget.

## Andra val i 3.0

- **Syntaxträd:** Lezer, som redan finns i editorn, i stället för Tree-sitter (mer att ladda ned, samma nytta).
  Det känner inte till typer. Därför avgör alltid kompilatorn om kod är giltig.
- **Beroenden:** `@codemirror/search` och `@codemirror/lint` lades till. Båda fanns redan indirekt via `codemirror`.
- **Flera filer:** filerna skickas som egna filer till kompilatortjänsten och länkas på riktigt.
- **Versionshistorik:** IndexedDB (`codequest-historik`), högst 40 per projekt, så att localStorage inte blir full.
  Historiken följer inte med i exporten av framsteg.
- **Sparformat:** bara tillägg, `SCHEMA_VERSION` är fortfarande 2. Provat genom att öppna 3.0 ovanpå 2.1 med sparade data.
- **Kodgeneratorn** väljer bland 12 mallar. Den hittar inte på kod utan säger nej när ingen mall passar.
- **Egna övningar och fritextbedömning** påverkar aldrig kunskapsnivån eller XP.
