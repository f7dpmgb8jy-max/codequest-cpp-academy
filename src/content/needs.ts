// Vad man måste ha lärt sig för att förstå en uppgift eller en text. Allt som syns räknas:
// kod, alternativ, uppgiftstext, ledtrådar, förklaring och lösning. Regelbaserat och snabbt,
// eftersom det används varje gång en repetition eller ett träningspass sätts ihop.
import type { Exercise, Topic } from './types';

const RULES: [Topic, RegExp][] = [
  ['variabler', /\b(?:int|double|float|bool|char|string)\s+(?!main\b)\w+\s*(?:[=;,{]|$)/m],
  ['operatorer', /[\w)] ?[*/%] ?[\w(]|[-+*/%]=|\w\+\+(?!\w)|\w--|\+\+\w+\b(?!\s*:)/],
  ['io', /\bcin\b/],
  ['jamforelse', /==|!=|<=|>=|[\w)"']\s+[<>]\s+[\w("'-]/],
  ['ifelse', /\bif\b|\belse\b/],
  ['logik', /&&|\|\||(?<![\w"])!(?=[\w(])/],
  ['while', /\bwhile\b/],
  ['for', /\bfor\s*\(/],
  ['break', /\bbreak\b|\bcontinue\b/],
  ['funktioner', /\b(?:int|void|bool|double|float|string|char|auto)\s+(?!main\b)\w+\s*\([^)\n]*\)\s*(?:const\s*)?[{;]/],
  ['switch', /\bswitch\b|\benum\b/],
  ['arrays', /\w\s*\[[^\]\n]*\]/],
  ['vectors', /\bvector\b|\bpush_back\b|\.size\s*\(/],
  ['strings', /\.(?:length|substr|find)\s*\(|\bgetline\b/],
  ['structs', /\bstruct\b/],
  ['klasser', /(?<!enum )\bclass\b/],
  ['arv', /\bvirtual\b|\boverride\b/],
  ['pekare', /\bnullptr\b|->|\b\w+\s*\*\s*\w+\s*=\s*&/],
  ['modern', /\bunique_ptr\b|\bauto\b|\[[&=]?\]\s*\(/],
  ['unreal', /\bU(?:CLASS|PROPERTY|FUNCTION)\b/],
];

/** Tar bort det som ser ut som kod men inte är det: strängar, kommentarer och include-rader. */
const WORDS: [Topic, RegExp][] = [
  ['ifelse', /\bif-sats/i],
  ['while', /\bwhile-|(?<![\w-])loop(?:en|ar|arna)?\b/i],
  ['for', /\bfor-loop/i],
  ['arrays', /\barray/i],
];

function clean(code: string): string {
  return code
    .replace(/C\+\+/g, 'cpp')
    .replace(/#include[^\n`]*/g, '')
    .replace(/"(?:\\.|[^"\\\n])*"/g, '""')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
}

export function codeNeeds(code: string): Topic[] {
  const c = clean(code);
  return RULES.filter(([, re]) => re.test(c)).map(([t]) => t);
}

/** Löpande text: bara det som står som kod (`...` eller ```) räknas. */
export function textNeeds(text: string): Topic[] {
  const parts = [...text.matchAll(/```[\w-]*\n([\s\S]*?)```/g)].map((m) => m[1]);
  parts.push(...[...text.replace(/```[\s\S]*?```/g, '').matchAll(/`([^`\n]+)`/g)].map((m) => m[1]));
  const plain = text.replace(/```[\s\S]*?```/g, '');
  return [...new Set([...parts.flatMap(codeNeeds), ...WORDS.filter(([, re]) => re.test(plain)).map(([t]) => t)])];
}

const cache = new WeakMap<object, Topic[]>();

export function exerciseNeeds(ex: Exercise): Topic[] {
  const hit = cache.get(ex);
  if (hit) return hit;
  const e = ex as unknown as Record<string, unknown>;
  const code: string[] = [];
  const text = [ex.prompt, ex.explanation ?? '', ...(ex.hints ?? [])];
  for (const k of ['code', 'starter', 'solution', 'before', 'after', 'fixed', 'modelAnswer']) if (typeof e[k] === 'string') (k === 'modelAnswer' ? text : code).push(e[k] as string);
  if (ex.kind === 'mcq') code.push(...ex.options);
  if (ex.kind === 'order') code.push(ex.lines.join('\n'));
  if (ex.kind === 'tiles') code.push([...ex.answer, ...ex.distractors].join(' '));
  if (ex.kind === 'fill') code.push(ex.answers.flat().join('\n'));
  if (ex.kind === 'match') for (const p of ex.pairs) (ex.leftCode ? code : text).push(p.left), (ex.rightCode ? code : text).push(p.right);
  if (ex.kind === 'blitz') text.push(...ex.statements.flatMap((s) => [s.text, s.why]));
  if (ex.kind === 'review') text.push(ex.claim, ...ex.statements.flatMap((s) => [s.text, s.why]));
  const own = ex.topic === 'matte' || ex.topic === 'debugging' ? [] : [ex.topic];
  const out = [...new Set<Topic>([...own, ...code.flatMap(codeNeeds), ...text.flatMap(textNeeds)])];
  cache.set(ex, out);
  return out;
}


/** Det som krävs men inte är genomgånget. */
export const missing = (needs: readonly Topic[], known: readonly Topic[]): Topic[] => needs.filter((t) => !known.includes(t));
