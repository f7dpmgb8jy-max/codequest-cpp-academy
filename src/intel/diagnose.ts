// Felsökningshjälp i fem nivåer för kompilerings- och körningsfel. Bygger på kompilatorns verkliga
// meddelande plus fasta regler. Ett förslag är just ett förslag: det räknas som rätt först när
// koden har kompilerats igen.
import type { Topic } from '../content/types';
import { classifyResult, type Classification } from '../compiler/classify';
import { explainDiagnostic, explainRuntime } from '../compiler/explain';
import type { Diagnostic, RunResult } from '../compiler/types';
import { analyze, type Analysis, type TextEdit } from './analyze';

export interface Fix {
  edits: TextEdit[];
  /** Vad som ändras, i ord. */
  what: string;
}

export interface Diagnosis {
  classification: Classification;
  category: string;
  title: string;
  /** Kompilatorns eget meddelande, oförändrat. */
  original: string;
  file?: string;
  line: number;
  column: number;
  /** Rad som troligen behöver ändras (kan vara en annan än den rapporterade). */
  suspect: number;
  explanation: string;
  /** Varför kompilatorn reagerade just där. */
  why: string;
  hint: string;
  topic: Topic;
  fix?: Fix;
  /** Antal fel totalt, de senare är ofta följdfel. */
  total: number;
}

const INFO: Record<string, { topic: Topic; hint: string; why: string }> = {
  semikolon: { topic: 'struktur', hint: 'Något saknas i slutet av en instruktion. Titta på raden före den som kompilatorn pekar på.', why: 'Kompilatorn bryr sig inte om radbrytningar. Den läser vidare tills något inte passar, och det händer först i början av nästa instruktion. Därför pekar den på raden efter.' },
  odeklarerad: { topic: 'variabler', hint: 'Kompilatorn känner inte igen ett namn. Jämför det bokstav för bokstav med raden där det skapas.', why: 'Kompilatorn läser uppifrån och ned och minns bara namn som redan deklarerats i samma block eller ett yttre. Den stannar första gången namnet används.' },
  citattecken: { topic: 'strings', hint: 'En text börjar men tar aldrig slut. Följ citattecknen i par.', why: 'En text måste sluta på samma rad. När raden tar slut utan ett andra citattecken vet kompilatorn inte var texten skulle ha slutat.' },
  klammer: { topic: 'struktur', hint: 'Ett block är inte rätt stängt. Räkna { och } uppifrån.', why: 'Kompilatorn märker det först när filen tar slut, eller när kod dyker upp på ett ställe där den inte får stå. Själva felet kan ligga långt ovanför.' },
  else: { topic: 'ifelse', hint: 'Vad står alldeles före else? Det måste vara slutet på ett if-block.', why: 'else hör till närmaste if. Finns något däremellan, till exempel ett semikolon, har if redan avslutats.' },
  parentes: { topic: 'struktur', hint: 'Räkna ( och ) på raden.', why: 'Kompilatorn väntade på att parentesen skulle stängas och fick något annat.' },
  uttryck: { topic: 'operatorer', hint: 'Någonstans saknas ett värde. Vad ska stå på båda sidor om tecknet?', why: 'Efter en operator måste ett värde komma. Kompilatorn pekar på det den fick i stället.' },
  strommar: { topic: 'io', hint: 'Titta på pilarna. Åt vilket håll ska värdet åka?', why: 'Det finns ingen regel för << med cin eller >> med cout, så kompilatorn räknar upp alla den känner till. Därför blir meddelandet så långt.' },
  dubbeldeklaration: { topic: 'variabler', hint: 'Skapar du en ny variabel, eller vill du ändra den gamla?', why: 'En datatyp framför namnet betyder alltid "skapa en ny". Två med samma namn i samma block går inte.' },
  typ: { topic: 'variabler', hint: 'Vilken typ har variabeln, och vilken typ har värdet du ger den?', why: 'Kompilatorn hittar inget säkert sätt att göra om det ena till det andra.' },
  'strang-char': { topic: 'char', hint: 'Vilken sorts citattecken hör till ett enda tecken?', why: '"A" är egentligen en text på två tecken (A och ett dolt slut). Den får inte plats i en char.' },
  tilldelning: { topic: 'jamforelse', hint: 'Vad står till vänster om = ? Kan det ta emot ett värde?', why: 'Bara variabler kan stå till vänster om =.' },
  'tilldelning-i-villkor': { topic: 'jamforelse', hint: 'Vad är skillnaden mellan = och == ?', why: 'Koden är tillåten, men så ovanlig i ett villkor att kompilatorn varnar.' },
  include: { topic: 'struktur', hint: 'Något du använder bor i ett bibliotek som inte är inkluderat.', why: 'Varje fil måste själv säga vilka bibliotek den använder.' },
  argument: { topic: 'funktioner', hint: 'Jämför anropet med funktionens första rad: antal och ordning.', why: 'Kompilatorn letar efter en funktion med samma namn och passande parametrar och hittar ingen.' },
  return: { topic: 'funktioner', hint: 'Vad ska funktionen ge tillbaka, och händer det på alla vägar?', why: 'Funktionens första rad är ett löfte om ett värde.' },
  break: { topic: 'break', hint: 'Är raden verkligen inuti loopen? Kontrollera klamrarna.', why: 'break behöver en loop eller switch att lämna.' },
  typnamn: { topic: 'struktur', hint: 'Står koden inuti en funktion? Är typen rätt stavad?', why: 'Utanför funktioner får bara deklarationer stå. Allt annat tolkas som ett typnamn.' },
  medlem: { topic: 'structs', hint: 'Titta i struct- eller klassdefinitionen: vad heter medlemmen där?', why: 'Efter en punkt letar kompilatorn bara bland typens egna medlemmar.' },
  privat: { topic: 'inkapsling', hint: 'Finns det en public-funktion som gör det du vill?', why: 'private skyddar värdet mot ändringar utifrån. Det är meningen.' },
  const: { topic: 'variabler', hint: 'Ska värdet kunna ändras eller inte?', why: 'const är ett löfte till kompilatorn, och den håller dig till det.' },
  tecken: { topic: 'struktur', hint: 'Leta efter citattecken eller streck som ser lite annorlunda ut.', why: 'För kompilatorn är “ och " helt olika tecken.' },
  lankning: { topic: 'funktioner', hint: 'Funktionen är utlovad. Var finns dess kod?', why: 'Varje fil kompileras för sig. Först när delarna fogas ihop märks det att en bit saknas, och därför finns ofta inget radnummer.' },
  ovrigt: { topic: 'debugging', hint: 'Läs meddelandet från början. Vilket ord eller tecken nämns inom citattecken?', why: 'Kompilatorn pekar på det första ställe där koden inte längre går ihop.' },
};

const INCLUDES: Record<string, string> = {
  cout: 'iostream', cin: 'iostream', endl: 'iostream', string: 'string', getline: 'string', to_string: 'string', stoi: 'string', vector: 'vector', map: 'map',
  sort: 'algorithm', max: 'algorithm', min: 'algorithm', find: 'algorithm', rand: 'cstdlib', srand: 'cstdlib', time: 'ctime', sqrt: 'cmath', pow: 'cmath', abs: 'cmath',
  unique_ptr: 'memory', make_unique: 'memory', setw: 'iomanip', setprecision: 'iomanip', fixed: 'iomanip', unordered_map: 'unordered_map', function: 'functional',
};
const KNOWN = ['cout', 'cin', 'endl', 'string', 'vector', 'true', 'false', 'return', 'while', 'getline', 'int', 'double', 'bool', 'char', 'break', 'continue', 'else'];

export function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  let before: number[] = [];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      // Två omkastade bokstäver räknas som ett fel (cuot för cout).
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    before = prev;
    prev = row;
  }
  return prev[b.length];
}

export function lineStart(code: string, line: number): number {
  let pos = 0;
  for (let l = 1; l < line; l++) {
    const next = code.indexOf('\n', pos);
    if (next < 0) return code.length;
    pos = next + 1;
  }
  return pos;
}

const lineText = (code: string, line: number) => code.split('\n')[line - 1] ?? '';

/** Slutet på den sista riktiga koden före pos (hoppar över blanksteg och //-kommentarer). */
function codeEndBefore(code: string, pos: number): number {
  let end = pos;
  for (;;) {
    while (end > 0 && /\s/.test(code[end - 1])) end--;
    const start = code.lastIndexOf('\n', end - 1) + 1;
    const line = code.slice(start, end);
    const c = line.replace(/"(?:\\.|[^"\\])*"/g, (m) => '_'.repeat(m.length)).indexOf('//');
    if (c < 0) return end;
    end = start + c;
    if (end === 0) return 0;
  }
}

function addInclude(code: string, lib: string): Fix {
  const last = [...code.matchAll(/^#include.*$/gm)].at(-1);
  const at = last ? last.index + last[0].length : 0;
  return { edits: [{ from: at, to: at, insert: last ? `\n#include <${lib}>` : `#include <${lib}>\n` }], what: `Lägg till #include <${lib}> överst.` };
}

function buildFix(category: string, d: Diagnostic, code: string, a: Analysis): { fix?: Fix; suspect?: number } {
  const start = lineStart(code, d.line);
  const pos = Math.min(code.length, start + Math.max(0, d.column - 1));
  const lineOf = (p: number) => code.slice(0, p).split('\n').length;
  const fromRule = (...rules: string[]) => {
    const f = a.findings.find((x) => rules.includes(x.rule) && x.fix && Math.abs(x.line - d.line) <= 3);
    return f ? { fix: { edits: f.fix!, what: f.title + '.' }, suspect: f.line } : {};
  };
  switch (category) {
    case 'semikolon': {
      const end = codeEndBefore(code, pos);
      if (!end || /[;{}]/.test(code[end - 1])) return {};
      return { fix: { edits: [{ from: end, to: end, insert: ';' }], what: `Lägg till ; i slutet av rad ${lineOf(end)}.` }, suspect: lineOf(end) };
    }
    case 'odeklarerad':
    case 'typnamn':
    case 'medlem': {
      const name = d.message.match(/'([^']+)' (?:was not declared|does not name)|member named '([^']+)'/);
      const bad = name?.[1] ?? name?.[2];
      if (!bad) return {};
      const suggested = d.message.match(/did you mean '([^']+)'/)?.[1];
      const names = [...new Set([...a.symbols.filter((s) => (category === 'medlem' ? s.owner : true)).map((s) => s.name), ...(category === 'medlem' ? ['size', 'push_back', 'length', 'empty', 'pop_back', 'back', 'front', 'at'] : KNOWN)])];
      const near = names.map((n) => ({ n, d: editDistance(n.toLowerCase(), bad.toLowerCase()) })).filter((x) => x.n !== bad && x.d <= Math.max(1, Math.floor(bad.length / 4))).sort((x, y) => x.d - y.d)[0]?.n;
      const plain = suggested?.replace(/^std::/, '');
      const lib = INCLUDES[bad];
      if (category !== 'medlem' && lib) {
        if (!new RegExp(`#include\\s*<${lib}>`).test(code)) return { fix: addInclude(code, lib), suspect: 1 };
        if (!/using namespace std|using std::/.test(code)) return { fix: { edits: [{ from: pos, to: pos, insert: 'std::' }], what: `Skriv std::${bad}, eller lägg till using namespace std; under #include.` } };
      }
      const better = near ?? (plain && plain !== bad ? plain : undefined);
      const at = code.indexOf(bad, start);
      if (!better || at < 0 || lineOf(at) !== d.line) return {};
      return { fix: { edits: [{ from: at, to: at + bad.length, insert: better }], what: `Byt ${bad} till ${better}.` } };
    }
    case 'citattecken': {
      const t = lineText(code, d.line);
      const q = d.message.includes('"') ? '"' : "'";
      const cut = t.search(/\s*(<<\s*endl\s*)?;?\s*$/);
      return { fix: { edits: [{ from: start + cut, to: start + cut, insert: q }], what: `Stäng texten med ${q} på rad ${d.line}.` } };
    }
    case 'klammer': {
      const open = a.findings.find((f) => f.rule === 'klammer');
      if (/end of input/.test(d.message)) return { fix: { edits: [{ from: code.length, to: code.length, insert: code.endsWith('\n') ? '}\n' : '\n}' }], what: 'Lägg till } sist i filen. Kontrollera sedan att den stänger rätt block.' }, suspect: open?.line };
      return { suspect: open?.line };
    }
    case 'strommar':
      return fromRule('pilar');
    case 'else':
      return fromRule('tomt-block');
    case 'tilldelning-i-villkor':
      return fromRule('tilldelning');
    case 'dubbeldeklaration': {
      const m = lineText(code, d.line).match(/^(\s*)(?:const\s+)?(?:int|double|float|bool|char|string|auto)\s+(?=\w+\s*=)/);
      return m ? { fix: { edits: [{ from: start + m[1].length, to: start + m[0].length, insert: '' }], what: 'Ta bort datatypen, så ändras den gamla variabeln i stället.' } } : {};
    }
    case 'strang-char': {
      const m = /"([^"\\])"/.exec(code.slice(start, start + lineText(code, d.line).length));
      return m ? { fix: { edits: [{ from: start + m.index, to: start + m.index + 3, insert: `'${m[1]}'` }], what: `Byt "${m[1]}" till '${m[1]}'.` } } : {};
    }
    case 'include': {
      const m = d.message.match(/'(\w+)' is not a member of 'std'/);
      return m && INCLUDES[m[1]] ? { fix: addInclude(code, INCLUDES[m[1]]), suspect: 1 } : {};
    }
    case 'tecken': {
      const t = lineText(code, d.line);
      const clean = t.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/\u00a0/g, ' ');
      return clean !== t ? { fix: { edits: [{ from: start, to: start + t.length, insert: clean }], what: 'Byt till raka citattecken.' } } : {};
    }
    default:
      return {};
  }
}

export function diagnose(r: RunResult, code: string, stdin = '', files: { name: string; code: string }[] = []): Diagnosis | null {
  const classification = classifyResult(r, { code, stdin });
  if (['ok', 'network', 'stopped'].includes(classification.kind)) return null;
  const errors = r.diagnostics.filter((d) => d.severity === 'error');
  if (r.phase === 'compile') {
    const d = errors[0];
    if (!d) return null;
    const ex = explainDiagnostic(d);
    const category = ex?.category ?? 'ovrigt';
    const info = INFO[category] ?? INFO.ovrigt;
    const src = d.file ? (files.find((f) => f.name === d.file)?.code ?? '') : code;
    const { fix, suspect } = d.line > 0 && src ? buildFix(category, d, src, analyze(src)) : {};
    // g++ pekar ibland på slutet av raden själv. Då vore det fel att skicka eleven till raden före.
    const here = category === 'semikolon' && suspect === d.line;
    return {
      classification, category, title: ex?.title ?? 'Ett ovanligare fel', original: d.message, file: d.file, line: d.line, column: d.column, suspect: suspect ?? d.line,
      explanation: here ? `Instruktionen på rad ${d.line} avslutas inte med semikolon.` : ex?.text ?? 'Appen har ingen färdig förklaring av just det här meddelandet. Läs det ord för ord och titta på raden det pekar på.',
      why: here ? 'Kompilatorn läste vidare på nästa rad och såg att en ny instruktion börjar innan den här är avslutad. Därför pekar den på slutet av raden.' : info.why,
      hint: here ? 'Något saknas i slutet av raden som kompilatorn pekar på.' : info.hint, topic: info.topic, fix, total: errors.length,
    };
  }
  const a = analyze(code);
  const loop = a.findings.find((f) => ['oandlig', 'fel-riktning', 'tomt-block'].includes(f.rule));
  const index = a.findings.find((f) => ['ett-for-mycket', 'index'].includes(f.rule));
  const text = explainRuntime(r) ?? classification.what;
  const isLoop = classification.kind === 'timeout' || classification.kind === 'output';
  const hit = isLoop ? loop : index;
  const isDiv = r.exitCode === 136 || /SIGFPE/.test(r.stderr);
  const base = {
    classification, original: r.stderr.trim() || r.serviceMessage || `Programmet avslutades med kod ${r.exitCode}`, column: 0,
    line: hit?.line ?? 0, suspect: hit?.line ?? 0, total: 1,
    fix: hit?.fix ? { edits: hit.fix, what: hit.title + '.' } : undefined,
  };
  if (classification.kind === 'input') return { ...base, category: 'inmatning', title: 'Programmet fick ingen inmatning', original: 'cin läste från en tom inmatning', explanation: classification.what, why: 'I appen finns inget tangentbord att vänta på. cin läser i stället från rutan Inmatning, och den var tom.', hint: 'Vilka värden frågar programmet efter? Skriv dem i rutan Inmatning, ett per rad.', topic: 'io' };
  if (isLoop) return { ...base, category: 'oandlig', title: 'Programmet blev aldrig klart', explanation: hit ? `${text} ${hit.text}` : text, why: 'Kompilatorn kontrollerar bara att koden är giltig C++. Den kan inte veta att en loop aldrig slutar.', hint: hit?.hint ?? 'Vilken variabel ska få loopen att sluta, och var ändras den?', topic: 'while' };
  return { ...base, category: isDiv ? 'division' : 'krasch', title: isDiv ? 'Division med noll' : 'Programmet kraschade', explanation: hit ? `${text} ${hit.text}` : text, why: 'Koden är giltig, så kompilatorn godkänner den. Felet beror på vilka värden variablerna har just när raden körs.', hint: hit?.hint ?? (isDiv ? 'Vilken variabel delar du med, och kan den vara 0?' : 'Vilket index eller vilken pekare används precis före kraschen? Skriv ut värdet med cout.'), topic: isDiv ? 'operatorer' : 'arrays' };
}
