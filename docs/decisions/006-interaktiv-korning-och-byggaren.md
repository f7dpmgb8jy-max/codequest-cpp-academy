# 006: Interaktiv körning, byggaren och ordningen i kursen (2026-12-22)

## Program som frågar och väntar

Compiler Explorer och Wandbox tar emot all inmatning på en gång. Appen vill ha fråga, svar, fråga.

**Valt:** programmet spelas om från början för varje svar. En extra fil (`cq_inmatning.cpp`, i
`src/compiler/interactive.ts`) skickas med. Den byter ut stdin mot en egen ström som skriver ett märke
före varje svar som läses, och som avslutar programmet när svaren tar slut. Appen klipper vid märkena och
visar ett fönster som väntar. Användarens egen kod ändras inte.

- Klocka och slump är låsta under en omgång. Annars skulle ett slumpat tal bli ett annat vid nästa svar.
- Svaren skickas som inmatning, inte i koden. Då är koden densamma varje gång och tjänsten behöver inte
  kompilera om: första körningen tog ungefär 3 sekunder, varje svar därefter 0,3–0,4 (mätt 2026-12-22).
- Pauser (`sleep_for`) hoppas över.
- Krockar en egen global variabel med namnen i tillägget (`time`, `sleep`) körs koden på vanligt sätt.
- Reservtjänsten Wandbox fungerar också, men varje svar kan ta upp till en minut där.

**Bortvalt:** en egen server med terminal (kostnad, drift) och en kompilator i webbläsaren (hundratals MB
att ladda ned, osäkert på iPhone).

## Bygg något

Användaren ska kunna beskriva vad som helst. Det kräver en riktig språkmodell. Beslut 005 gäller: ingen
liten modell räcker, och betalda API:er eller nycklar används inte.

- **Bygg med Claude** öppnar `https://claude.ai/new?q=…` i användarens egen Claude och kopierar samma text.
  Uppdraget innehåller beskrivningen, nivån och vad som är genomgånget i kursen. Användaren skickar själv,
  kopierar svaret och klistrar in det. Appen kompilerar och räknar själv ut vad i koden som är nytt.
  Anthropic beskriver `q` för datorappen (`claude://claude.ai/new?q=`). Att webblänken fyller i texten i
  iPhone-appen är inte bekräftat, därför kopieras texten alltid.
- **Bygg direkt här** är regler (`src/intel/compose.ts`): textäventyr, quiz, menyer, miniräknare och de tolv
  mallarna. Varje sort finns i fem steg. Steget väljs efter vad koden kräver och vad som är genomgånget.
  Passar inget säger appen det.

Nivåerna är tre: på min nivå, min nivå + något nytt, så bra som möjligt.

## Ordningen i kursen

Repetition, prov och träning kunde visa begrepp som ännu inte var genomgångna. Nu räknar
`src/content/needs.ts` ut vad varje uppgift kräver, ur kod, alternativ, text, ledtrådar och lösning.
Steg som kräver något senare flyttas till efter den lektionen. Stegens id är oförändrade, så sparade framsteg
gäller. `tests/unit/order.test.ts` går igenom hela kursen.
