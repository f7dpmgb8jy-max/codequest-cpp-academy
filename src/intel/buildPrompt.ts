// Byggnivåer och uppdraget till Claude. Appen har ingen egen AI: texten öppnas i användarens egen
// Claude, och koden som kommer tillbaka kompileras på riktigt innan den får någon status.
import { TOPIC_LABEL } from '../content';
import { codeNeeds, missing } from '../content/needs';
import type { Topic } from '../content/types';
import { COURSE_TOPICS } from '../learning/needs';

export type BuildLevel = 'niva' | 'nytt' | 'bast';
export const BUILD_LEVEL: Record<BuildLevel, { label: string; text: string }> = {
  niva: { label: 'På min nivå', text: 'Bara sådant du har gått igenom i kursen.' },
  nytt: { label: 'Min nivå + något nytt', text: 'Något litet nytt, förklarat i koden.' },
  bast: { label: 'Så bra som möjligt', text: 'Som en van utvecklare skulle skriva det.' },
};

const UNREAL: Topic[] = ['unreal', 'actors', 'unrealpraktik'];
/** Ämnen som är namn på arbetssätt och inte på något man skriver i koden. */
const NOT_SYNTAX: Topic[] = ['struktur', 'kombinera', 'debugging', ...UNREAL];

const HOW: Partial<Record<Topic, string>> = {
  variabler: 'variabler (int, double, bool, char, string)',
  operatorer: 'räkna med + - * / % och += -=',
  io: 'cin och cout',
  jamforelse: 'jämförelser (== != < > <= >=)',
  ifelse: 'if, else if och else',
  logik: '&&, || och !',
  char: 'char-val i menyer',
  while: 'while-loopar',
  for: 'for-loopar',
  break: 'break och continue',
  funktioner: 'egna funktioner med parametrar och returvärde',
  scope: 'lokala variabler',
  switch: 'switch och enum',
  arrays: 'arrayer',
  vectors: 'vector',
  strings: 'string-funktioner och getline',
  structs: 'struct',
  klasser: 'klasser',
  inkapsling: 'konstruktorer, private och getters',
  arv: 'arv, virtual och override',
  pekare: 'referenser och pekare',
  modern: 'auto, unique_ptr och lambdas',
};
export const topicHow = (t: Topic) => HOW[t] ?? TOPIC_LABEL[t];

/** Nästa sak i kursen som man skriver i kod och som inte är genomgången. */
export function nextNew(known: readonly Topic[]): Topic | null {
  return COURSE_TOPICS.find((t) => !known.includes(t) && !NOT_SYNTAX.includes(t)) ?? null;
}

export function buildPrompt(want: string, level: BuildLevel, known: readonly Topic[]): string {
  const can = COURSE_TOPICS.filter((t) => known.includes(t) && !NOT_SYNTAX.includes(t)).map(topicHow);
  const fresh = nextNew(known);
  const cannot = COURSE_TOPICS.filter((t) => !known.includes(t) && !NOT_SYNTAX.includes(t) && !(level === 'nytt' && t === fresh)).map(topicHow);
  const out = ['Bygg det här som ett komplett C++-program:', '', want.trim(), '', 'Nivå:'];
  if (level === 'bast') {
    out.push('- Gör det så bra som möjligt: tydlig uppdelning, bra namn, felaktig inmatning hanteras, inga globala variabler. C++20.');
  } else {
    out.push(`- Jag lär mig C++. Det här kan jag: ${['skriva ut med cout', ...can].join('; ')}.`);
    if (cannot.length) out.push(`- Använd INTE: ${cannot.join('; ')}. Gör programmet enklare om det behövs.`);
    if (level === 'nytt' && fresh) out.push(`- Använd dessutom precis en ny sak: ${topicHow(fresh)}. Skriv kommentaren // NYTT: på raderna där den används och förklara den enkelt.`);
    if (level === 'nytt' && !fresh) out.push('- Lägg till en sak ur modern C++ som jag kan ha nytta av, och förklara den.');
  }
  out.push(
    '',
    'Regler:',
    '- Vanligt konsolprogram som kompilerar med g++ -std=c++20 -Wall. Bara standardbiblioteket. Inga filer, trådar, pauser eller system().',
    '- Ställ en fråga i taget med cout och läs svaret med cin direkt efter. Skriv svarsalternativ på egna rader: A) text, B) text.',
    '- Text till spelaren och kommentarer på svenska.',
    '- Lägg allt i ett enda kodblock. Blir det flera filer: ett kodblock per fil med filnamnet på raden före.',
    '- Efter koden: förklara kort hur den fungerar och ge två förslag på vad jag kan ändra själv.',
  );
  return out.join('\n');
}

export function fixPrompt(want: string, files: { name: string; code: string }[], error: string): string {
  return ['Koden du skrev kompilerar inte. Rätta den och skicka hela programmet igen i kodblock.', '', `Uppdraget var: ${want.trim()}`, '', 'Kompilatorn (g++ -std=c++20) säger:', '```', error.trim().slice(0, 2500), '```', ...files.flatMap((f) => ['', f.name, '```cpp', f.code.trimEnd(), '```'])].join('\n');
}

/** Det i koden som användaren inte har gått igenom. */
export function newInCode(code: string, known: readonly Topic[]): Topic[] {
  return missing(codeNeeds(code), known).filter((t) => COURSE_TOPICS.includes(t));
}

/** Texten runt kodblocken i ett svar från Claude. Tom om bara koden kopierades. */
export function answerText(answer: string): string {
  if (!/^[ \t]*```/m.test(answer)) return '';
  return answer.replace(/^[ \t]*```[^\n]*\n[\s\S]*?^[ \t]*```[ \t]*$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
}

/** En länk som öppnar Claude med texten ifylld. Långa texter ryms inte i en länk och kopieras bara. */
export function claudeLink(text: string): string {
  const q = encodeURIComponent(text);
  return q.length <= 7000 ? `https://claude.ai/new?q=${q}` : 'https://claude.ai/new';
}
