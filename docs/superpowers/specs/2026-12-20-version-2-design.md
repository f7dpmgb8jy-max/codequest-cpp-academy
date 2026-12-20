# CodeQuest 2.0 – design

Underlag: användarens specifikation "CODEQUEST – VERSION 2.0" (14 punkter). Användaren bad om
självständigt arbete ("Fortsätt självständigt … Börja nu"), så valen nedan är mina och står som förslag.

## Avsikt
Bli en självständig AI-assisterad spelutvecklare i Unreal: förstå, granska, ändra och bygga vidare
på kod som Claude skriver. Appen ska mäta verklig kunskap (inte XP), låta användaren träna fritt
och mycket på svaga områden, och lära ut granskning av kod.

## Mål, icke-mål, anti-mål
- Mål: punkterna 1–13 i prioritetsordningen från punkt 14, i små fungerande milstolpar med commits.
- Icke-mål: ombyggnad av appen, grafiska effekter, generell C++-tolk, AI-integration, betalda tjänster.
- Anti-mål: att sparade framsteg nollställs; att appen låtsas köra Unreal-kod eller bedöma fritext
  intelligent; att anteckningarna publiceras.

## Begränsningar
- Sparformatet behåller `SCHEMA_VERSION = 2`; nya fält läggs till additivt och fylls i av `migrate`.
- All C++ som körs verifieras med g++ i `tests/cpp`. Unreal-kod rättas aldrig genom körning.
- Riktiga iPhone-tester är inte möjliga härifrån: Playwright-emulering av iPhone, redovisas.

## Angreppssätt
1. **Bygga vidare på befintliga strukturer (valt).** Försöksloggen (`attempts`), ämnesnivåer,
   generatorer, `visualize`-övningar, `review`-övningar och examensbyggaren återanvänds. Nya sidor
   läggs ovanpå. Billigast och minst risk för sparad data.
2. Ny separat kunskapsmodell med egen lagring. Avfärdat: dubbel sanning och migreringsrisk.
3. Ny övningsmotor för matte och granskning. Avfärdat: befintliga typer (mcq, fill, predict, write,
   review) räcker; nya fält läggs till där de behövs.

## Delarna (mina beslut)
- **Kunskapsprofil (/profil):** fem dimensioner per ämne, 0–5, ur försöksloggen och uppdragen:
  teori (mcq, fill, order), läsa kod (predict, trace, visualize), hitta fel (fix, review),
  praktisk (write, uppdrag), utan ledtrådar (praktiska uppgifter lösta utan ledtråd och utan visad
  lösning). Nivå per dimension ur de senaste försöken med krav på antal. "Behärskar" kräver
  självständiga praktiska lösningar. Diagnostiskt startprov över fokusämnena (if/else, logik, char,
  while, for, break, kombinera) sätter startnivå och ger en rekommenderad väg.
- **Träning (/traning):** välj ämnen (flera), svårighet, antal (5/10/20/obegränsat) och uppgiftstyp.
  Fel ger fler uppgifter i samma ämne, i första hand nya värden från samma generator. Dagligt pass
  15/30/45/60 minuter (ca 3 min per uppgift) blandar repetition som är dags, svaga ämnen och nytt.
  Fler generatorer för fokusämnena, verifierade med g++ över 25 frön.
- **Återkoppling:** varje fel klassas (syntaxfel, logiskt fel, fel output-format, fel konstruktion,
  delvis rätt) med förklaring, begrepp att repetera (länk till lektionen) och knappen "Liknande
  uppgift". Resultat märks "självständigt", "med ledtrådar" eller "med lösning".
- **Visualiseringar (/visualisera):** fördefinierade stegvisa visualiseringar för de 13 begreppen,
  framåt och bakåt, med rad, variabler, villkor och output.
- **AI-kodgranskning (/granska):** granskningsövningar efter kategori (logiska fel, oändliga loopar,
  jämförelser, scope, hälsa, funktioner som inte gör vad de lovar, förbättringar), redigering med
  riktiga testfall, och "jämför två lösningar".
- **Spelmatematik (/matte):** separat frivilligt spår, 14 moduler, enkel matte först. Teori,
  förståelsefrågor, räkneuppgifter (luckor med siffror) och där det passar en C++-uppgift.
- **Editor och rättning:** autocomplete av under prov, automatisk sparning av utkast, förväntad och
  faktisk output sida vid sida på breda skärmar, tydligare felkategorier. Dokument om
  kompileringstjänsternas villkor.
- **Anteckningar:** import av JSON till enheten (sparas lokalt), kopplas till moduler. Filen med
  användarens sju sidor skickas privat i chatten, inte i repot.
- **Progression:** XP, lektioner och kunskap visas separat; delens stegantal visar valfria steg för
  sig; veckorapport; test "Redo för Medieval Kingdom?".
- **Unreal:** fler datoruppdrag (Character och Enhanced Input, Health Component, interaktion,
  inventory, quest) med tydlig märkning.
- **Regressionstester** för kompilering, stdin, felförklaringar, highlighting, autocomplete,
  rättning, alternativa lösningar, sparning och visualiseringar.

## Kvar åt byggaren
Exakta trösklar, texter och layout inom ramarna ovan.
