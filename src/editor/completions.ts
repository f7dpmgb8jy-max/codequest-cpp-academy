// Autocomplete: nyckelord, kodmallar och namnen i din egen kod. Ingen AI och ingen språkserver:
// förslagen kommer från en fast lista och från syntaxträdet över det du själv har skrivit.
import { snippetCompletion, type Completion, type CompletionContext, type CompletionResult } from '@codemirror/autocomplete';
import { parse } from '../intel/ast';
import { collectSymbols, resolve, type CodeSymbol } from '../intel/symbols';

const kw = (label: string, detail: string, type = 'keyword'): Completion => ({ label, detail, type });

const KEYWORDS: Completion[] = [
  kw('int', 'heltal', 'type'),
  kw('float', 'decimaltal (enkel precision)', 'type'),
  kw('double', 'decimaltal (dubbel precision)', 'type'),
  kw('bool', 'true eller false', 'type'),
  kw('char', 'ett tecken', 'type'),
  kw('string', 'text (kräver <string>)', 'type'),
  kw('void', 'returnerar inget', 'type'),
  kw('const', 'kan inte ändras'),
  kw('auto', 'typen avgörs av värdet'),
  kw('true', 'sant', 'constant'),
  kw('false', 'falskt', 'constant'),
  kw('cout', 'skriv ut', 'variable'),
  kw('cin', 'läs in', 'variable'),
  kw('endl', 'ny rad', 'variable'),
  kw('getline', 'läs en hel rad', 'function'),
  kw('return', 'avsluta funktionen'),
  kw('break', 'lämna loopen/switchen'),
  kw('continue', 'hoppa till nästa varv'),
  kw('else', 'annars'),
  kw('case', 'fall i switch'),
  kw('default', 'standardfall i switch'),
  kw('struct', 'egen datatyp'),
  kw('enum', 'uppräkning'),
  kw('vector', 'dynamisk lista (kräver <vector>)', 'type'),
  kw('push_back', 'lägg till sist i vector', 'function'),
  kw('enum class', 'uppräkning med egna namn'),
  kw('long long', 'stort heltal', 'type'),
  kw('unsigned', 'heltal utan minus', 'type'),
  kw('nullptr', 'pekare som inte pekar', 'constant'),
  kw('new', 'skapa ett objekt på heapen'),
  kw('delete', 'ta bort ett objekt från heapen'),
  kw('public:', 'når alla'),
  kw('private:', 'når bara klassen'),
  kw('protected:', 'når klassen och dess barn'),
  kw('virtual', 'kan bytas ut i en ärvd klass'),
  kw('override', 'ersätter en virtual-funktion'),
  kw('this', 'pekare till objektet självt'),
  kw('static', 'delas eller lever kvar'),
  kw('template', 'mall för flera typer'),
  kw('typename', 'typparameter i en mall'),
  kw('namespace', 'namnrymd'),
  kw('map', 'nyckel och värde (kräver <map>)', 'type'),
  kw('array', 'fast storlek (kräver <array>)', 'type'),
  kw('pair', 'två värden ihop', 'type'),
  kw('unique_ptr', 'äger ett objekt (kräver <memory>)', 'type'),
  kw('make_unique', 'skapa unique_ptr (kräver <memory>)', 'function'),
  kw('to_string', 'tal till text (kräver <string>)', 'function'),
  kw('stoi', 'text till heltal (kräver <string>)', 'function'),
  kw('sort', 'sortera (kräver <algorithm>)', 'function'),
  kw('max', 'det största av två (kräver <algorithm>)', 'function'),
  kw('min', 'det minsta av två (kräver <algorithm>)', 'function'),
  kw('rand', 'slumptal (kräver <cstdlib>)', 'function'),
  kw('sqrt', 'kvadratrot (kräver <cmath>)', 'function'),
  kw('fixed', 'visa decimaler fast (kräver <iomanip>)', 'variable'),
  kw('setprecision', 'antal decimaler (kräver <iomanip>)', 'function'),
  kw('using namespace std;', 'slipp skriva std::'),
];

const SNIPPETS: Completion[] = [
  snippetCompletion('#include <iostream>\nusing namespace std;\n\nint main() {\n\t${}\n\treturn 0;\n}', {
    label: 'main',
    detail: 'programmall',
    type: 'text',
  }),
  snippetCompletion('#include <${iostream}>', { label: '#include', detail: 'inkludera bibliotek', type: 'keyword' }),
  snippetCompletion('if (${villkor}) {\n\t${}\n}', { label: 'if', detail: 'om', type: 'keyword' }),
  snippetCompletion('if (${villkor}) {\n\t${}\n} else {\n\t\n}', { label: 'if else', detail: 'om … annars', type: 'keyword' }),
  snippetCompletion('else if (${villkor}) {\n\t${}\n}', { label: 'else if', detail: 'annars om', type: 'keyword' }),
  snippetCompletion('while (${villkor}) {\n\t${}\n}', { label: 'while', detail: 'loop med villkor', type: 'keyword' }),
  snippetCompletion('for (int ${i} = 0; ${i} < ${n}; ${i}++) {\n\t${}\n}', { label: 'for', detail: 'räkneloop', type: 'keyword' }),
  snippetCompletion('switch (${val}) {\n\tcase ${1}:\n\t\t${}\n\t\tbreak;\n\tdefault:\n\t\tbreak;\n}', {
    label: 'switch',
    detail: 'flerval',
    type: 'keyword',
  }),
  snippetCompletion('cout << ${} << endl;', { label: 'cout <<', detail: 'utskrift med ny rad', type: 'function' }),
  snippetCompletion('cin >> ${};', { label: 'cin >>', detail: 'inläsning', type: 'function' }),
  snippetCompletion('do {\n\t${}\n} while (${villkor});', { label: 'do while', detail: 'loop som körs minst en gång', type: 'keyword' }),
  snippetCompletion('else {\n\t${}\n}', { label: 'else { }', detail: 'annars, med block', type: 'keyword' }),
  snippetCompletion('class ${Namn} {\npublic:\n\t${}\nprivate:\n\t\n};', { label: 'class', detail: 'klass med public och private', type: 'keyword' }),
  snippetCompletion('struct ${Namn} {\n\t${}\n};', { label: 'struct', detail: 'egen datatyp', type: 'keyword' }),
  snippetCompletion('vector<${int}> ${lista};', { label: 'vector<>', detail: 'skapa vector', type: 'type' }),
  snippetCompletion('for (const auto& ${x} : ${lista}) {\n\t${}\n}', { label: 'for each', detail: 'gå igenom alla element', type: 'keyword' }),
  snippetCompletion('void ${namn}() {\n\t${}\n}', { label: 'void funktion', detail: 'funktion utan returvärde', type: 'function' }),
  snippetCompletion('int ${namn}(int ${a}) {\n\t${}\n\treturn ${0};\n}', { label: 'int funktion', detail: 'funktion som returnerar int', type: 'function' }),
];

export const CPP_COMPLETIONS: Completion[] = [...SNIPPETS, ...KEYWORDS];

const HEADERS = ['iostream', 'string', 'vector', 'map', 'array', 'algorithm', 'cmath', 'cstdlib', 'ctime', 'iomanip', 'memory', 'functional', 'utility', 'fstream', 'sstream', 'random', 'chrono'];
const m = (label: string, detail: string, type = 'method'): Completion => ({ label, detail, type });
const COMMON = [m('size()', 'antal'), m('empty()', 'är den tom?'), m('clear()', 'töm'), m('begin()', 'början'), m('end()', 'slutet')];
const VECTOR = [m('push_back()', 'lägg till sist'), m('pop_back()', 'ta bort sista'), m('at()', 'plats, med kontroll'), m('front()', 'första'), m('back()', 'sista'), m('insert()', 'lägg in'), m('erase()', 'ta bort'), ...COMMON];
const STRING = [m('length()', 'antal tecken'), m('substr()', 'del av texten'), m('find()', 'leta'), m('at()', 'tecken, med kontroll'), m('append()', 'lägg till sist'), ...COMMON];
const MAP = [m('count()', 'finns nyckeln?'), m('find()', 'leta upp nyckel'), m('at()', 'värde, med kontroll'), m('insert()', 'lägg in'), m('erase()', 'ta bort'), ...COMMON];

const KIND_TYPE: Record<CodeSymbol['kind'], string> = { funktion: 'function', variabel: 'variable', parameter: 'variable', medlem: 'property', struct: 'class', class: 'class', enum: 'enum' };

let last: { code: string; symbols: CodeSymbol[] } | null = null;
function symbolsOf(code: string): CodeSymbol[] {
  if (last?.code !== code) last = { code, symbols: collectSymbols(parse(code)) };
  return last.symbols;
}

/** Ordet under markören tas bort innan koden tolkas, så att ett halvskrivet namn inte blir en egen variabel. */
function without(code: string, from: number, to: number): string {
  return code.slice(0, from) + ' '.repeat(to - from) + code.slice(to);
}

/** Står positionen inuti en text, ett tecken eller en kommentar? */
export function insideText(code: string, pos: number): boolean {
  let mode: '' | '"' | "'" | '//' | '/*' = '';
  for (let i = 0; i < pos; i++) {
    const c = code[i];
    if (mode === '//') {
      if (c === '\n') mode = '';
    } else if (mode === '/*') {
      if (c === '*' && code[i + 1] === '/') {
        mode = '';
        i++;
      }
    } else if (mode) {
      if (c === '\\') i++;
      else if (c === mode || c === '\n') mode = '';
    } else if (c === '/' && (code[i + 1] === '/' || code[i + 1] === '*')) {
      mode = code[i + 1] === '/' ? '//' : '/*';
      i++;
    } else if (c === '"' || (c === "'" && !/\d/.test(code[i - 1] ?? ''))) mode = c;
  }
  return mode !== '';
}

function memberOptions(symbols: CodeSymbol[], code: string, name: string, pos: number): Completion[] {
  const type = resolve(symbols, name, pos)?.type ?? (name === 'this' ? symbols.find((s) => (s.kind === 'class' || s.kind === 'struct') && s.scope.from <= pos && s.scope.to >= pos)?.name ?? '' : '');
  if (/\bvector\s*</.test(type)) return VECTOR;
  if (/\bmap\s*</.test(type)) return MAP;
  if (/\bstring\b/.test(type)) return STRING;
  const bare = type.replace(/\b(const|std::)\b|[&*\s]/g, '').replace(/^.*<(\w+)>$/, '$1');
  // Ärvda medlemmar tas med: class Boss : public Enemy
  const owners = [bare];
  for (let i = 0; i < owners.length && i < 6; i++) {
    const base = code.match(new RegExp(`(?:class|struct)\\s+${owners[i].replace(/\W/g, '')}\\s*(?:final\\s*)?:\\s*(?:public|protected|private)?\\s*(\\w+)`))?.[1];
    if (base && !owners.includes(base)) owners.push(base);
  }
  return symbols.filter((s) => s.owner && owners.includes(s.owner) && !(s.kind === 'funktion' && s.name === s.owner)).map((s) => ({ label: s.kind === 'funktion' ? `${s.name}()` : s.name, detail: s.type, type: s.kind === 'funktion' ? 'method' : 'property' }));
}

/** Sammanhangsstyrd komplettering. Inga förslag i text och kommentarer. */
export function contextCompletions(ctx: CompletionContext): CompletionResult | null {
  const doc = ctx.state.doc.toString();
  const line = ctx.state.doc.lineAt(ctx.pos);
  const before = ctx.state.sliceDoc(line.from, ctx.pos);
  const inc = before.match(/^\s*#\s*include\s*<(\w*)$/);
  if (inc) return { from: ctx.pos - inc[1].length, options: HEADERS.map((h) => ({ label: h, type: 'namespace', apply: `${h}${ctx.state.sliceDoc(ctx.pos, ctx.pos + 1) === '>' ? '' : '>'}` })) };
  const word = ctx.matchBefore(/#?\w+/) ?? { from: ctx.pos, to: ctx.pos, text: '' };
  if (insideText(doc, word.from)) return null;
  const member = ctx.state.sliceDoc(Math.max(line.from, word.from - 60), word.from).match(/(\w+)\s*(?:\[[^\]]*\]|\(\s*\))?\s*(?:\.|->)$/);
  const code = without(doc, word.from, ctx.pos);
  if (member) {
    if (/^\d+$/.test(member[1])) return null;
    const options = memberOptions(symbolsOf(code), code, member[1], word.from);
    return options.length ? { from: word.from, options, validFor: /^\w*$/ } : null;
  }
  if (!word.text && !ctx.explicit) return null;
  if (/^\d/.test(word.text)) return null;
  const symbols = symbolsOf(code);
  const seen = new Set<string>();
  // Medlemmar föreslås utan punkt bara inuti sin egen typ.
  const types = symbols.filter((s) => (s.kind === 'class' || s.kind === 'struct') && s.line <= line.number && (s.endLine ?? s.line) >= line.number).map((s) => s.name);
  const method = symbols.find((s) => s.kind === 'funktion' && s.owner && s.hasBody && s.line <= line.number && (s.endLine ?? s.line) >= line.number)?.owner;
  const inType = (owner: string) => types.includes(owner) || method === owner;
  const own: Completion[] = [];
  // Närmast deklarerade först, så att en lokal variabel går före en global med samma namn.
  for (const s of [...symbols].sort((a, b) => b.from - a.from)) {
    if (s.owner && !inType(s.owner)) continue;
    const visible = s.kind === 'funktion' || Boolean(s.owner) || (s.scope.from <= word.from && s.scope.to >= word.from && s.from < word.from);
    if (!visible || seen.has(s.name) || s.name === 'main') continue;
    seen.add(s.name);
    own.push({ label: s.name, detail: s.kind === 'funktion' ? `${s.type} (${(s.params ?? '').replace(/^\(|\)$/g, '')})` : s.type || s.kind, type: KIND_TYPE[s.kind], boost: 20, ...(s.kind === 'funktion' ? { apply: ctx.state.sliceDoc(ctx.pos, ctx.pos + 1) === '(' ? s.name : `${s.name}(` } : {}) });
  }
  return { from: word.from, options: [...own, ...CPP_COMPLETIONS.filter((c) => !seen.has(c.label))], validFor: /^#?\w*$/ };
}

export const cppCompletions = [contextCompletions];
