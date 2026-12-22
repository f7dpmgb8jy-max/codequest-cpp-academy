# Kompileringstjänster: villkor, data och begränsningar

CodeQuest kör aldrig C++-kod på din egen enhet och har ingen egen server. När du trycker på
**Kör** eller **Rätta** skickas koden och inmatningen (stdin) till en extern, gratis
kompileringstjänst. Det står också i appen bredvid knapparna.

## Tjänster

| Ordning | Tjänst | Kompilator | Anrop |
|---|---|---|---|
| 1 | Compiler Explorer (godbolt.org) | GCC 14.2, C++20 | `POST /api/compiler/g142/compile` med `executeParameters` |
| 2 (reserv) | Wandbox (wandbox.org) | GCC 13.2, C++20 | `POST /api/compile.json` med `save: false` |

Wandbox används bara om Compiler Explorer inte svarar. Ingen API-nyckel används och ingen
nyckel finns i koden.

## Villkor och datahantering (kontrollerat 2026-12-20)

**Compiler Explorer** (integritetspolicyn i projektets källkod,
`static/generated/privacy.pug` i github.com/compiler-explorer/compiler-explorer):

- Koden kompileras och tas sedan bort från servrarna, oftast inom minuter. Om något går fel i
  tjänsten själv kan koden sparas i upp till en vecka för felsökning (inställning som är på som
  standard på webbplatsen).
- Webbloggar innehåller delvis anonymiserade IP-adresser i upp till 32 dagar, Amazons loggar
  fullständiga IP-adresser i upp till 32 dagar och felrapporter IP och webbläsarinformation i
  upp till 90 dagar.
- Kompileringsresultat cachas, men kan enligt policyn inte spåras tillbaka till koden.
- Delade korta länkar sparas för alltid – CodeQuest skapar inga sådana länkar.
- API-dokumentationen (`docs/API.md`) säger att anrop just nu köas som vanliga anrop från
  webbplatsen, och att begränsningar eller inloggning kan införas senare.

**Wandbox** (README i github.com/melpon/wandbox, på japanska):

- Användning i undervisning och kommersiellt är tillåten, men det finns begränsningar för
  många anrop från samma IP-adress.
- Det finns ingen SLA (ingen garanti för att tjänsten är uppe).
- CodeQuest skickar `save: false`, så ingen delningslänk skapas.

**Vad det betyder för dig:** skriv inga lösenord, personuppgifter eller annat känsligt i koden
eller i inmatningen. Övningarnas kod är ofarlig att skicka.

## Interaktiv körning

Program som läser med `cin` skickas en gång per svar, med alla svar hittills. Tillsammans med koden skickas appens egen fil `cq_inmatning.cpp`. Hur det fungerar och vad som är låst: [decisions/006](decisions/006-interaktiv-korning-och-byggaren.md).

## Fel som skiljs åt i appen

| Situation | Vad appen visar |
|---|---|
| Kompileringsfel | Felraderna markeras i editorn och felen förklaras på svenska |
| Tjänsten svarar inte / nätverksfel | "Nätverks- eller tjänstfel" – räknas inte som ett försök |
| Tidsgräns (troligen oändlig loop) | "Programmet tog för lång tid" |
| För mycket utskrift | Utskriften kapas vid 20 000 tecken och markeras |
| Fel utskrift | Förväntad och faktisk utskrift sida vid sida (under varandra på smal skärm) |

Appen avbryter själv ett anrop efter 30 sekunder. Tjänsterna har egna tidsgränser för hur länge
ett program får köra, så en oändlig loop stoppas på tjänstens server och aldrig på din enhet.

## Rättningens gränser

- Utskriften jämförs mot testfallen. Blanksteg i slutet av rader och tomma rader sist ignoreras.
- **Kodkrav** ("använder en while-loop") är enkla textkontroller med reguljära uttryck. Kommentarer,
  strängar och teckenkonstanter tas bort innan kontrollen, så `// while (` eller `"for ("` räknas
  inte. Men kontrollen förstår inte koden: en while-loop som aldrig körs räknas ändå som "använder
  while", och ett krav kan uppfyllas med kod som inte gör något vettigt. Testfallen är därför
  huvudsaken; kodkraven är bara en påminnelse om vilket verktyg uppgiften tränar.
- Olika lösningar godtas så länge utskriften stämmer för alla testfall.
- Unreal-kod kan inte kompileras här. Compiler Explorer har inte Unreals bibliotek, och appen
  påstår aldrig att Unreal-kod har kompilerats.
