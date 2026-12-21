// Granskningsrapport. Skiljer på det kompilatorn har bevisat, det reglerna har hittat och det som bara
// är förslag. Rapporten säger aldrig att koden är felfri.
import type { RunResult } from '../compiler/types';
import { classifyResult } from '../compiler/classify';
import type { Topic } from '../content/types';
import { analyze, type Analysis, type Finding } from './analyze';
import { child, children, findAll, parse } from './ast';
import type { UsedConcept } from './concepts';

export type ReviewMode = 'snabb' | 'pedagogisk' | 'djup';
export const MODE_LABEL: Record<ReviewMode, string> = { snabb: 'Snabb', pedagogisk: 'Pedagogisk', djup: 'Djupare teknisk' };

export interface TestIdea {
  why: string;
  /** Färdig inmatning när det går att räkna ut. */
  stdin?: string;
}

export interface Report {
  /** Kompilatorns besked. null = koden har inte kompilerats. */
  compiled: 'ja' | 'nej' | null;
  compileText: string;
  errors: Finding[];
  risks: Finding[];
  improvements: Finding[];
  /** Kort omdöme per område. */
  areas: { name: string; ok: boolean; text: string }[];
  tests: TestIdea[];
  concepts: (UsedConcept & { state: 'ny' | 'ovar' | 'saker' })[];
  lines: number;
  next: Topic | null;
}

const CONVENTIONAL = new Set(['i', 'j', 'k', 'n', 'm', 'x', 'y', 'z', 'a', 'b']);

function extra(code: string, a: Analysis): Finding[] {
  const src = parse(code);
  const out: Finding[] = [];
  const f = (x: Omit<Finding, 'severity'>) => out.push({ ...x, severity: 'forbattring' });
  const vars = a.symbols.filter((s) => s.kind === 'variabel' || s.kind === 'parameter' || s.kind === 'medlem');
  const short = vars.filter((s) => s.name.length === 1 && !CONVENTIONAL.has(s.name));
  if (short.length) f({ rule: 'kort-namn', line: short[0].line, topic: 'variabler', title: 'Namn som inte säger något', text: `${[...new Set(short.map((s) => s.name))].slice(0, 4).join(', ')} berättar inte vad värdet är.`, hint: 'Vad hade du velat att variabeln hette om du läste koden om en månad?' });
  const snake = vars.filter((s) => /[a-z]_[a-z]/.test(s.name));
  const camel = vars.filter((s) => /[a-z][A-Z]/.test(s.name));
  if (snake.length && camel.length) f({ rule: 'namnstil', line: snake[0].line, topic: 'variabler', title: 'Två namnstilar blandas', text: `${snake[0].name} och ${camel[0].name} följer olika stil.`, hint: 'Välj en stil och håll dig till den. Unreal använder PascalCase, till exempel EnemyHealth.' });
  // Samma tal på flera ställen utan namn.
  const nums = new Map<string, number[]>();
  for (const n of findAll(src.root, 'Number')) {
    const t = src.text(n);
    if (['InitDeclarator', 'FieldDeclaration', 'ArrayDeclarator', 'CaseStatement', 'InitializerList', 'ReturnStatement'].includes(n.parent?.name ?? '') || /^[0-2]$|^10{1,2}$/.test(t)) continue;
    nums.set(t, [...(nums.get(t) ?? []), src.line(n.from)]);
  }
  for (const [t, at] of nums) if (at.length >= 3) f({ rule: 'magiskt-tal', line: at[0], topic: 'variabler', title: `Talet ${t} står på ${at.length} ställen`, text: `Rad ${[...new Set(at)].slice(0, 5).join(', ')}. Ska det ändras måste du hitta alla.`, hint: `Ge talet ett namn överst: const int NAMN = ${t};` });
  return out;
}

/** Testfall som är värda att prova: gränsvärden ur villkoren och ogiltiga val. */
export function testIdeas(code: string): TestIdea[] {
  const src = parse(code);
  const out: TestIdea[] = [];
  const reads = findAll(src.root, 'BinaryExpression').filter((n) => /^(std::)?cin\s*>>/.test(src.text(n)) && n.parent?.name !== 'BinaryExpression').flatMap((n) => src.text(n).split('>>').slice(1).map((x) => x.trim()));
  const only = reads.length === 1 ? reads[0] : null;
  const seen = new Set<string>();
  for (const b of findAll(src.root, 'BinaryExpression')) {
    const [l, op, r] = children(b);
    if (op?.name !== 'CompareOp' || r?.name !== 'Number' || l?.name !== 'Identifier') continue;
    const name = src.text(l);
    const n = Number(src.text(r));
    if (!Number.isInteger(n) || !reads.includes(name) || seen.has(name + n)) continue;
    seen.add(name + n);
    const o = src.text(op);
    const near = o === '==' || o === '!=' ? [n, n + 1] : [n - 1, n, n + 1];
    for (const v of near) out.push({ why: `${name} = ${v}: ${v === n ? `exakt på gränsen i ${src.text(b)}` : `strax ${v < n ? 'under' : 'över'} gränsen ${n}`}`, stdin: only === name ? String(v) : undefined });
  }
  const chars = [...new Set(findAll(src.root, 'CharLiteral').filter((c) => ['BinaryExpression', 'CaseStatement'].includes(c.parent?.name ?? '')).map((c) => src.text(c).slice(1, -1)).filter((c) => /^[a-zA-Z0-9]$/.test(c)))];
  if (chars.length && reads.length) {
    const wrong = ['x', 'q', 'z', '9'].find((c) => !chars.includes(c))!;
    out.push({ why: `Ett val som inte finns, till exempel ${wrong}`, stdin: only ? wrong : undefined });
    if (chars.some((c) => /[a-z]/.test(c) && !chars.includes(c.toUpperCase()))) out.push({ why: `Stor bokstav: ${chars.find((c) => /[a-z]/.test(c))!.toUpperCase()}`, stdin: undefined });
  }
  for (const b of findAll(src.root, 'BinaryExpression')) {
    const [, op, r] = children(b);
    if (op && /^[/%]$/.test(src.text(op)) && r?.name === 'Identifier') {
      out.push({ why: `${src.text(r)} = 0: division med noll` });
      break;
    }
  }
  if (/\bvector\s*</.test(code)) out.push({ why: 'En tom lista. Går koden sönder om det inte finns några element?' });
  return out.filter((t, i) => out.findIndex((x) => x.why === t.why) === i).slice(0, 8);
}

export function review(code: string, result: RunResult | null, mode: ReviewMode, mastery: (t: Topic) => number): Report {
  const a = analyze(code);
  const all = [...a.findings, ...extra(code, a)];
  const errors = all.filter((f) => f.severity === 'fel');
  const risks = all.filter((f) => f.severity === 'risk');
  const improvements = all.filter((f) => f.severity === 'forbattring');
  const kind = result ? classifyResult(result, { code, stdin: '' }).kind : 'network';
  const unknown = !result || kind === 'network' || kind === 'stopped';
  const compiled = unknown ? null : result.phase === 'compile' ? 'nej' : 'ja';
  const hit = (...r: string[]) => all.filter((f) => r.includes(f.rule));
  const area = (name: string, rules: string[], ok: string) => {
    const h = hit(...rules);
    return { name, ok: !h.length, text: h.length ? h.map((x) => `rad ${x.line}: ${x.title.toLowerCase()}`).join('; ') : ok };
  };
  const src = parse(code);
  const loops = findAll(src.root, 'WhileStatement', 'DoStatement', 'ForStatement').length;
  const indexing = findAll(src.root, 'SubscriptExpression').length;
  const fns = a.symbols.filter((s) => s.kind === 'funktion' && s.hasBody);
  const areas = [
    area('Oändliga loopar', ['oandlig', 'fel-riktning', 'tomt-block'], loops ? `${loops} ${loops === 1 ? 'loop' : 'loopar'}, ingen ser ut att fastna.` : 'Inga loopar.'),
    area('Index och gränser', ['ett-for-mycket', 'index'], indexing ? 'Inga index utanför hittades där storleken är känd.' : 'Inga index används.'),
    area('Villkor', ['tilldelning', 'ensamt-varde', 'alltid-falskt', 'alltid-sant', 'kedjad', 'strang-mot-char'], 'Inga av de vanliga villkorsfelen hittades.'),
    area('Namn', ['kort-namn', 'namnstil', 'skuggar'], 'Namnen är begripliga och följer samma stil.'),
    area('Upprepning', ['upprepning', 'magiskt-tal'], 'Ingen tydlig upprepning.'),
    area('Struktur', ['lang-funktion', 'djup'], fns.length > 1 ? `${fns.length} funktioner, ingen är för lång.` : a.lines > 40 ? 'Allt ligger i main. Fundera på vilka delar som kan bli egna funktioner.' : 'Lagom för ett kort program.'),
  ];
  const rank = { fel: 0, risk: 1, forbattring: 2 };
  const first = [...all].sort((x, y) => rank[x.severity] - rank[y.severity])[0];
  const concepts = a.concepts.map((c) => ({ ...c, state: mastery(c.topic) >= 4 ? ('saker' as const) : mastery(c.topic) >= 1 ? ('ovar' as const) : ('ny' as const) }));
  return {
    compiled,
    compileText: compiled === null ? 'Koden har inte kompilerats, så det går inte att säga om den fungerar.' : compiled === 'nej' ? `${classifyResult(result!).label}. Rätta det först, resten av rapporten kan ändras.` : kind === 'ok' ? 'Kompilerar och kör klart. Det visar inte att resultatet är rätt.' : `Kompilerar, men: ${classifyResult(result!, { code, stdin: '' }).label.toLowerCase()}.`,
    errors,
    risks,
    improvements: mode === 'snabb' ? [] : improvements,
    areas: mode === 'snabb' ? areas.filter((x) => !x.ok) : areas,
    tests: mode === 'snabb' ? [] : testIdeas(code),
    concepts,
    lines: a.lines,
    next: first?.topic ?? concepts.find((c) => c.state === 'ny')?.topic ?? null,
  };
}

/** Mått för den djupare granskningen. */
export function metrics(code: string): { name: string; value: string }[] {
  const src = parse(code);
  const fns = findAll(src.root, 'FunctionDefinition');
  const branch = (n: (typeof fns)[number]) => 1 + findAll(n, 'IfStatement', 'WhileStatement', 'ForStatement', 'ForRangeLoop', 'DoStatement', 'CaseStatement', 'ConditionalExpression').length + findAll(n, 'LogicOp').filter((x) => x.parent?.name === 'BinaryExpression').length;
  const worst = fns.map((f) => ({ f, n: branch(f) })).sort((a, b) => b.n - a.n)[0];
  const lines = code.split('\n').filter((l) => l.trim() && !l.trim().startsWith('//')).length;
  return [
    { name: 'Kodrader', value: String(lines) },
    { name: 'Funktioner', value: String(fns.length) },
    ...(worst ? [{ name: 'Flest vägar genom en funktion', value: `${worst.n} (${src.text(child(worst.f, 'FunctionDeclarator') ?? worst.f).split('(')[0]})${worst.n > 10 ? ', svår att testa helt' : ''}` }] : []),
    { name: 'Globala variabler', value: String(analyze(code).symbols.filter((s) => s.kind === 'variabel' && s.global && !s.isConst).length) },
  ];
}
