// Grundläggande autocomplete: nyckelord, vanliga kommandon och kodmallar.
// Ingen språkserver – bara en lista plus ord som redan finns i dokumentet.
import { completeAnyWord, completeFromList, snippetCompletion, type Completion } from '@codemirror/autocomplete';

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
  kw('size', 'antal element', 'function'),
  kw('empty', 'är listan tom?', 'function'),
  kw('length', 'antal tecken', 'function'),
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
  snippetCompletion('struct ${Namn} {\n\t${}\n};', { label: 'struct', detail: 'egen datatyp', type: 'keyword' }),
  snippetCompletion('vector<${int}> ${lista};', { label: 'vector<>', detail: 'skapa vector', type: 'type' }),
  snippetCompletion('for (const auto& ${x} : ${lista}) {\n\t${}\n}', { label: 'for each', detail: 'gå igenom alla element', type: 'keyword' }),
  snippetCompletion('void ${namn}() {\n\t${}\n}', { label: 'void funktion', detail: 'funktion utan returvärde', type: 'function' }),
  snippetCompletion('int ${namn}(int ${a}) {\n\t${}\n\treturn ${0};\n}', { label: 'int funktion', detail: 'funktion som returnerar int', type: 'function' }),
];

export const CPP_COMPLETIONS: Completion[] = [...SNIPPETS, ...KEYWORDS];
export const cppCompletions = [completeFromList(CPP_COMPLETIONS), completeAnyWord];
