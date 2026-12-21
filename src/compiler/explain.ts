// Fördefinierade svenska förklaringar av vanliga GCC-felmeddelanden.
// Detta är enkel mönstermatchning – ingen AI. Förklaringen är en tolkning av
// kompilatorns text och kan ibland missa den verkliga orsaken.
import type { Diagnostic, RunResult } from './types';

export interface ErrorExplanation {
  category: string;
  title: string;
  text: string;
}

const RULES: { re: RegExp; category: string; title: string; text: (m: RegExpMatchArray) => string }[] = [
  {
    re: /undefined reference to 'main'/,
    category: 'lankning',
    title: 'main saknas',
    text: () => 'Programmet har ingen main(). Alla vanliga C++-program måste ha exakt en int main(). Kontrollera stavningen (main, inte Main).',
  },
  {
    re: /undefined reference to '(.+)'/,
    category: 'lankning',
    title: 'Funktionen finns bara till namnet',
    text: (m) =>
      `Kompilatorn hittade en deklaration av ${m[1]} men länkaren hittade aldrig funktionens kod. Vanliga orsaker: du skrev bara prototypen (raden med ;), funktionen har andra parametrar där den definieras, eller så saknas en .cpp-fil i projektet.`,
  },
  {
    re: /multiple definition of '(.+)'/,
    category: 'lankning',
    title: 'Definierad två gånger',
    text: (m) => `${m[1]} har kod på två ställen. Lägg bara deklarationen i .h-filen och koden i en enda .cpp-fil.`,
  },
  {
    re: /([\w./]+): No such file or directory/,
    category: 'include',
    title: 'Filen hittades inte',
    text: (m) => `#include hittar inte "${m[1]}". Kontrollera stavningen. Egna filer skrivs med citattecken, "spelare.h", och bibliotek med vinklar, <iostream>.`,
  },
  {
    re: /expected '[,;]' (or '[,;]' )?before '(.+)'/,
    category: 'semikolon',
    title: 'Semikolon saknas',
    text: (m) =>
      `Kompilatorn väntade sig ett semikolon innan "${m[2]}". Felet ligger oftast på raden OVANFÖR den rad som rapporteras – där en instruktion slutar utan ;.`,
  },
  {
    re: /expected ';' (at end of|before)/,
    category: 'semikolon',
    title: 'Semikolon saknas',
    text: () => 'En instruktion avslutas inte med ;. Titta på den rapporterade raden och raden ovanför.',
  },
  {
    re: /forbids comparison between pointer and integer/,
    category: 'strang-char',
    title: 'Ett tecken jämförs med en text',
    text: () => 'Ena sidan är ett tecken (char) och den andra en text med dubbla citattecken. Skriv tecknet med enkla: \'a\'. Ordet "pointer" i meddelandet är kompilatorns sätt att säga text.',
  },
  {
    re: /invalid conversion from 'const char\*' to 'char'|cannot convert 'const char.*' to 'char'/,
    category: 'strang-char',
    title: 'Text i en char',
    text: () => 'Dubbla citattecken gör en text (flera tecken), men en char rymmer bara ett tecken. Skriv \'A\' med enkla citattecken.',
  },
  {
    re: /'(\w+)' does not name a type/,
    category: 'typnamn',
    title: 'Okänd datatyp',
    text: (m) => `"${m[1]}" är inget typnamn som kompilatorn känner till här. Det kan vara ett stavfel, en saknad #include, eller en vanlig instruktion som hamnat utanför main().`,
  },
  {
    re: /has no member named '(\w+)'/,
    category: 'medlem',
    title: 'Medlemmen finns inte',
    text: (m) => `Typen har ingen variabel eller funktion som heter "${m[1]}". Kontrollera stavningen och vilken typ variabeln har.`,
  },
  {
    re: /'.+' is private within this context/,
    category: 'privat',
    title: 'Medlemmen är privat',
    text: () => 'Du försöker nå något som klassen skyddar med private. Gå via en public-funktion i stället.',
  },
  {
    re: /no matching function for call to '(.+)'/,
    category: 'argument',
    title: 'Ingen funktion passar anropet',
    text: (m) => `Anropet ${m[1]} stämmer inte med någon version av funktionen. Jämför antal argument och deras typer med funktionens parametrar.`,
  },
  {
    re: /assignment of read-only variable '(.+)'/,
    category: 'const',
    title: 'const kan inte ändras',
    text: (m) => `"${m[1]}" är const och får inte få ett nytt värde. Ta bort const om den ska kunna ändras.`,
  },
  {
    re: /stray '(.+)' in program/,
    category: 'tecken',
    title: 'Ett tecken som inte hör hemma i C++',
    text: () => 'Ofta typografiska citattecken (“ ”) som kommit med från telefonens tangentbord eller en kopierad text. Byt till raka: ".',
  },
  {
    re: /'([^']+)' was not declared in this scope/,
    category: 'odeklarerad',
    title: 'Namnet finns inte',
    text: (m) =>
      `"${m[1]}" används men har inte deklarerats där. Vanliga orsaker: stavfel (även stora/små bokstäver), variabeln deklareras längre ner, den deklarerades inuti ett annat { }-block (scope), eller så saknas #include / std::.`,
  },
  {
    re: /missing terminating (") character|missing terminating (') character/,
    category: 'citattecken',
    title: 'Citattecken stängs inte',
    text: () => 'En sträng ("...") eller ett tecken (\'.\') saknar sitt avslutande citattecken på samma rad.',
  },
  {
    re: /expected '\}' at end of input/,
    category: 'klammer',
    title: 'Klammerparentes } saknas',
    text: () =>
      'Programmet tar slut innan alla { har stängts. Räkna dina { och }. Ett if-, while- eller for-block saknar troligen sin avslutande }.',
  },
  {
    re: /expected unqualified-id before|expected declaration before '\}'/,
    category: 'klammer',
    title: 'För många } eller kod utanför main',
    text: () =>
      'Kompilatorn hittade kod där den inte förväntar sig någon, ofta för att en } stängde main() för tidigt eller att det finns en } för mycket.',
  },
  {
    re: /'else' without a previous 'if'/,
    category: 'else',
    title: 'else utan if',
    text: () =>
      'Ett else måste komma direkt efter if-blockets }. Vanliga orsaker: ett semikolon efter if (...);, en saknad { eller en extra } före else.',
  },
  {
    re: /expected '\)' before|expected '\(' before/,
    category: 'parentes',
    title: 'Parentes saknas',
    text: () => 'En ( eller ) saknas, till exempel i ett villkor som if (x > 5 eller ett funktionsanrop.',
  },
  {
    re: /expected primary-expression before '(.+)'/,
    category: 'uttryck',
    title: 'Något saknas i ett uttryck',
    text: (m) =>
      `Kompilatorn väntade sig ett värde före "${m[1]}". Det kan vara en operator utan värde på ena sidan (t.ex. x = ;), ett extra tecken, eller en saknad variabel.`,
  },
  {
    re: /no match for 'operator(>>|<<)'/,
    category: 'strommar',
    title: 'Fel riktning eller typ i cout/cin',
    text: () =>
      'cout använder << och cin använder >>. Kontrollera att pilarna pekar rätt och att du skriver ut något som går att skriva ut.',
  },
  {
    re: /redeclaration of|conflicting declaration/,
    category: 'dubbeldeklaration',
    title: 'Variabeln deklareras två gånger',
    text: () =>
      'Samma namn deklareras två gånger i samma scope. Ta bort datatypen andra gången om du bara vill ändra värdet: skriv health = 50; i stället för int health = 50;.',
  },
  {
    re: /invalid conversion|cannot convert/,
    category: 'typ',
    title: 'Fel datatyp',
    text: () => 'Ett värde av en typ används där en annan typ krävs, t.ex. en string där ett int förväntas.',
  },
  {
    re: /lvalue required as left operand of assignment/,
    category: 'tilldelning',
    title: 'Tilldelning till något som inte är en variabel',
    text: () => 'Vänster sida av = måste vara en variabel. Kanske menade du == för att jämföra?',
  },
  {
    re: /suggest parentheses around assignment used as truth value/,
    category: 'tilldelning-i-villkor',
    title: '= i stället för ==',
    text: () => 'I ett villkor står = (tilldelning). För att jämföra används ==.',
  },
  {
    re: /'(\w+)' is not a member of 'std'/,
    category: 'include',
    title: 'Include saknas',
    text: (m) => `std::${m[1]} hittades inte. Saknas en #include, t.ex. <string> eller <vector>?`,
  },
  {
    re: /too few arguments to function|too many arguments to function/,
    category: 'argument',
    title: 'Fel antal argument',
    text: () => 'Funktionen anropas med ett annat antal argument än den har parametrar.',
  },
  {
    re: /return-statement with no value|no return statement in function returning non-void|control reaches end of non-void function/,
    category: 'return',
    title: 'return saknas',
    text: () => 'En funktion som lovar att returnera ett värde (t.ex. int) måste avsluta med return värde; på alla vägar.',
  },
  {
    re: /break statement not within loop or switch/,
    category: 'break',
    title: 'break utanför loop',
    text: () => 'break får bara stå inuti en loop eller en switch.',
  },
  {
    re: /comparison of integer expressions of different signedness/,
    category: 'signedness',
    title: 'int jämförs med size()',
    text: () =>
      'Varning: size() ger ett osignerat heltal. Det fungerar oftast, men du kan skriva for (size_t i = 0; ...) eller int n = v.size(); för att slippa varningen.',
  },
  {
    re: /unused variable '(.+)'/,
    category: 'oanvand',
    title: 'Oanvänd variabel (varning)',
    text: (m) => `Variabeln "${m[1]}" skapas men används aldrig. Det är inget fel, men ofta ett tecken på att något saknas.`,
  },
  {
    re: /'(.+)' is used uninitialized|may be used uninitialized/,
    category: 'oinitierad',
    title: 'Oinitierad variabel (varning)',
    text: (m) => `"${m[1]}" används innan den fått ett värde. Ge den ett startvärde när du deklarerar den.`,
  },
];

export function explainDiagnostic(d: Diagnostic): ErrorExplanation | null {
  for (const r of RULES) {
    const m = d.message.match(r.re);
    if (m) return { category: r.category, title: r.title, text: r.text(m) };
  }
  return null;
}

export function explainRuntime(r: RunResult): string | null {
  if (r.phase !== 'run') return null;
  if (r.killed && r.truncated) return 'Programmet skrev ut så mycket att tjänsten stoppade det. Det är nästan alltid en loop som aldrig tar slut: kontrollera att variabeln i villkoret ändras inuti loopen.';
  if (r.killed) {
    return 'Programmet stoppades av tjänsten (tidsgräns eller för mycket output). Det beror nästan alltid på en oändlig loop: kontrollera att loopens villkor till slut blir falskt, att variabeln i villkoret ändras inuti loopen, och att det finns tillräckligt med inmatning i stdin-rutan om loopen läser med cin.';
  }
  if (r.truncated) return 'Outputen kortades ned eftersom den var mycket lång. Har du en loop som skriver ut för många gånger?';
  if (r.exitCode === 139 || /SIGSEGV/.test(r.stderr)) {
    return 'Programmet kraschade (segmenteringsfel). Vanligast är att man läser utanför en array eller vector, t.ex. index 5 i en array med 5 platser (giltiga index är 0–4).';
  }
  if (r.exitCode === 136 || /SIGFPE/.test(r.stderr)) return 'Programmet kraschade på grund av division med noll.';
  if (r.exitCode === 134 || /SIGABRT|terminate called/.test(r.stderr)) {
    return 'Programmet avbröts av ett fel under körningen (t.ex. .at() utanför giltigt index eller ett undantag).';
  }
  if (r.exitCode !== null && r.exitCode !== 0) return `Programmet avslutades med kod ${r.exitCode}. main() brukar returnera 0 när allt gått bra.`;
  return null;
}
