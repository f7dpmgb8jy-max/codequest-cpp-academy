// Regelbaserad kodanalys. Inga gissningar från en språkmodell: varje regel letar efter ett bestämt
// mönster i syntaxträdet. Allvarsgraden säger hur säker regeln är:
//   fel         – så gott som alltid en bugg
//   risk        – ofta en bugg, men kan vara avsiktligt
//   forbattring – fungerar, men kan bli tydligare
import type { Topic } from '../content/types';
import { ancestor, child, children, findAll, parse, walk, type Node, type Source } from './ast';
import { usedConcepts, type UsedConcept } from './concepts';
import { collectSymbols, functionName, resolve, type CodeSymbol } from './symbols';

export type Severity = 'fel' | 'risk' | 'forbattring';

export interface TextEdit {
  from: number;
  to: number;
  insert: string;
}

export interface Finding {
  rule: string;
  severity: Severity;
  line: number;
  title: string;
  /** Vad som är fel och varför. */
  text: string;
  /** Fråga som leder åt rätt håll utan att ge svaret. */
  hint: string;
  topic: Topic;
  fix?: TextEdit[];
}

export interface Analysis {
  lines: number;
  symbols: CodeSymbol[];
  concepts: UsedConcept[];
  findings: Finding[];
}

const LOOPS = ['WhileStatement', 'ForStatement', 'DoStatement', 'ForRangeLoop'];
const EXITS = ['BreakStatement', 'ReturnStatement', 'ThrowStatement', 'GotoStatement'];
const BASIC = ['int', 'double', 'float', 'bool', 'char', 'long', 'short', 'unsigned'];

export function analyze(code: string): Analysis {
  const src = parse(code);
  const symbols = collectSymbols(src);
  const findings: Finding[] = [];
  const add = (n: { from: number }, f: Omit<Finding, 'line'>) => findings.push({ ...f, line: src.line(n.from) });

  const broken = brackets(code);
  if (broken) findings.push(broken);

  walk(src.root, (n) => {
    if (n.name === 'IfStatement' || n.name === 'WhileStatement' || n.name === 'DoStatement') condition(src, n, add);
    if (n.name === 'IfStatement' || n.name === 'WhileStatement' || n.name === 'ForStatement') emptyBody(src, n, add);
    if (n.name === 'WhileStatement' || n.name === 'DoStatement') endless(src, symbols, n, add);
    if (n.name === 'ForStatement') forLoop(src, symbols, n, add);
    if (n.name === 'SwitchStatement') fallthrough(src, n, add);
    if (n.name === 'BinaryExpression') binary(src, symbols, n, add);
    if (n.name === 'SubscriptExpression') constantIndex(src, symbols, n, add);
    if (n.name === 'Declaration') intDivision(src, symbols, n, add);
    if (n.name === 'FunctionDefinition') functionRules(src, n, add);
  });
  variableRules(src, symbols, findings);
  styleRules(src, findings);

  // Trasiga klamrar gör trädet opålitligt: visa då bara klammerfelet.
  const list = broken ? [broken] : findings;
  const order: Record<Severity, number> = { fel: 0, risk: 1, forbattring: 2 };
  list.sort((a, b) => order[a.severity] - order[b.severity] || a.line - b.line);
  return { lines: code.split('\n').length, symbols, concepts: usedConcepts(src), findings: list };
}

type Add = (n: { from: number }, f: Omit<Finding, 'line'>) => void;

/** Klamrar och parenteser som inte går ihop. Hoppar över text, tecken och kommentarer. */
function brackets(code: string): Finding | null {
  const stack: { ch: string; line: number }[] = [];
  const pair: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  let line = 1;
  const make = (l: number, title: string, text: string): Finding => ({ rule: 'klammer', severity: 'fel', line: l, title, text, hint: 'Räkna { och } uppifrån. Vilket block saknar sin andra halva?', topic: 'struktur' });
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (c === '\n') line++;
    else if (c === '/' && code[i + 1] === '/') {
      while (i + 1 < code.length && code[i + 1] !== '\n') i++;
    } else if (c === '/' && code[i + 1] === '*') {
      const end = code.indexOf('*/', i + 2);
      const stop = end < 0 ? code.length : end + 1;
      for (; i < stop; i++) if (code[i] === '\n') line++;
    } else if (c === '"' || (c === "'" && !/[0-9a-fA-F]/.test(code[i - 1] ?? ''))) {
      while (i + 1 < code.length && code[i + 1] !== c && code[i + 1] !== '\n') i += code[i + 1] === '\\' ? 2 : 1;
      if (code[i + 1] === c) i++;
    } else if ('([{'.includes(c)) stack.push({ ch: c, line });
    else if (')]}'.includes(c)) {
      const top = stack.pop();
      if (!top) return make(line, `${c} utan början`, `På rad ${line} finns ett ${c} som inte har någon ${pair[c]} att stänga. Ofta har ett block stängts för tidigt ovanför.`);
      if (top.ch !== pair[c]) return make(top.line, `${top.ch} stängs inte`, `${top.ch} på rad ${top.line} stängs aldrig innan ${c} kommer på rad ${line}.`);
    }
  }
  const open = stack.pop();
  if (!open) return null;
  const first = stack[0] ?? open;
  const at = open.ch === '{' ? first : open;
  return make(at.line, `${at.ch} stängs aldrig`, `${at.ch} på rad ${at.line} har ingen avslutande ${at.ch === '{' ? '}' : at.ch === '(' ? ')' : ']'}. Det kan också vara ett block längre in som saknar sin.`);
}

const conditionOf = (n: Node) => child(n, 'ConditionClause', 'ParenthesizedExpression');

function condition(src: Source, n: Node, add: Add) {
  const cond = conditionOf(n);
  if (!cond) return;
  const inner = children(cond).find((c) => c.name !== '(' && c.name !== ')');
  if (!inner) return;
  if (inner.name === 'AssignmentExpression' && !child(inner, 'UpdateOp')) {
    const [l, r] = children(inner);
    const eq = src.code.indexOf('=', l.to);
    if (r && eq > 0 && eq < r.from)
      add(inner, {
        rule: 'tilldelning', severity: 'fel', topic: 'jamforelse', title: '= i stället för ==',
        text: `${src.text(inner)} ger variabeln ett nytt värde i stället för att jämföra. Villkoret blir sant för alla värden utom 0.`,
        hint: 'Vad är skillnaden mellan = och == ? Vilken av dem ställer en fråga?',
        fix: [{ from: eq, to: eq + 1, insert: '==' }],
      });
  }
  for (const op of findAll(cond, 'LogicOp')) {
    const parts = children(op.parent!);
    for (const p of parts) {
      if (p.name === 'CharLiteral' || p.name === 'Number' || p.name === 'String')
        add(p, {
          rule: 'ensamt-varde', severity: 'fel', topic: 'logik', title: 'Ett ensamt värde i villkoret',
          text: `${src.text(p)} står ensamt vid ${src.text(op)}. Ett värde som inte är 0 räknas alltid som sant, så jämförelsen görs aldrig. Skriv hela jämförelsen på båda sidor.`,
          hint: `Vad jämförs ${src.text(p)} med? Läs villkoret högt.`,
        });
    }
  }
  impossible(src, cond, add);
}

const PAIR = /\b([A-Za-z_][\w.]*)\s*(==|!=|<=|>=|<|>)\s*(-?\d+(?:\.\d+)?|'[^'\\]')\s*(&&|\|\|)\s*\1\s*(==|!=|<=|>=|<|>)\s*(-?\d+(?:\.\d+)?|'[^'\\]')/g;

/** x > 10 && x < 5 kan aldrig bli sant. x < 10 || x > 5 är alltid sant.
 *  Läser texten i stället för trädet: parsern kan tolka x < 10 || x > som en mall (template). */
function impossible(src: Source, cond: Node, add: Add) {
  const num = (t: string) => (t[0] === "'" ? t.charCodeAt(1) : Number(t));
  for (const m of src.text(cond).matchAll(PAIR)) {
    const name = m[1];
    const a: Cmp = { op: m[2], value: num(m[3]) };
    const b: Cmp = { op: m[5], value: num(m[6]) };
    const and = m[4] === '&&';
    const lo = Math.min(a.value, b.value);
    const hi = Math.max(a.value, b.value);
    const hold = [lo - 1, lo, lo + 0.5, lo + 1, (lo + hi) / 2, hi - 1, hi, hi + 1].map((x) => (and ? test(a, x) && test(b, x) : test(a, x) || test(b, x)));
    const at = { from: cond.from + m.index };
    if (and && !hold.includes(true))
      add(at, { rule: 'alltid-falskt', severity: 'fel', topic: 'logik', title: 'Villkoret kan aldrig bli sant', text: `${m[0]}: inget värde på ${name} uppfyller båda delarna samtidigt.`, hint: `Prova några värden på ${name}. Finns det något som gör båda delarna sanna?` });
    if (!and && !hold.includes(false))
      add(at, { rule: 'alltid-sant', severity: 'fel', topic: 'logik', title: 'Villkoret är alltid sant', text: `${m[0]}: alla värden på ${name} uppfyller minst en av delarna. Du menade troligen &&.`, hint: `Finns det något värde på ${name} som gör hela villkoret falskt?` });
  }
}

interface Cmp {
  op: string;
  value: number;
}
function test(c: Cmp, x: number): boolean {
  switch (c.op) {
    case '<': return x < c.value;
    case '>': return x > c.value;
    case '<=': return x <= c.value;
    case '>=': return x >= c.value;
    case '==': return x === c.value;
    default: return x !== c.value;
  }
}

/** Kroppen i en if-, while- eller for-sats. */
function bodyOf(n: Node): Node | undefined {
  const cs = children(n);
  if (n.name === 'ForStatement') return cs[cs.findIndex((c) => c.name === ')') + 1];
  if (n.name === 'DoStatement') return cs[1];
  if (n.name === 'ForRangeLoop') return cs[cs.length - 1];
  return cs[cs.findIndex((c) => c.name === 'ConditionClause') + 1];
}

function emptyBody(src: Source, n: Node, add: Add) {
  const body = bodyOf(n);
  if (!body || body.name !== 'ExpressionStatement' || src.text(body).trim() !== ';') return;
  const word = n.name === 'IfStatement' ? 'if' : n.name === 'WhileStatement' ? 'while' : 'for';
  add(body, {
    rule: 'tomt-block', severity: 'fel', topic: word === 'if' ? 'ifelse' : word === 'for' ? 'for' : 'while', title: `Semikolon direkt efter ${word}`,
    text: `Semikolonet avslutar hela ${word}-satsen. Det som står efter hör inte till den, utan körs ${word === 'if' ? 'alltid' : 'först när loopen är klar'}.`,
    hint: `Vilken kod tillhör egentligen ${word} på den här raden?`,
    fix: [{ from: body.from, to: body.from + 1, insert: '' }],
  });
}

/** Namn som kan få nya värden någonstans i n. */
function changed(src: Source, n: Node): Set<string> {
  const out = new Set<string>();
  walk(n, (x) => {
    if (x.name === 'AssignmentExpression' || x.name === 'UpdateExpression') {
      for (const id of findAll(children(x)[x.name === 'UpdateExpression' && children(x)[0].name === 'UpdateOp' ? 1 : 0], 'Identifier', 'FieldIdentifier')) out.add(src.text(id));
    }
    if (x.name === 'BinaryExpression' && src.text(children(x)[1] ?? x) === '>>') for (const id of findAll(children(x)[2] ?? x, 'Identifier', 'FieldIdentifier')) out.add(src.text(id));
    // Funktionsanrop kan ändra referensparametrar, och metoder kan ändra sitt objekt.
    if (x.name === 'CallExpression') for (const id of findAll(x, 'Identifier', 'FieldIdentifier')) out.add(src.text(id));
    if (x.name === 'PointerExpression') for (const id of findAll(x, 'Identifier')) out.add(src.text(id));
  });
  return out;
}

function leaves(n: Node, loop: Node): boolean {
  let yes = false;
  walk(n, (x) => {
    if (x.name === 'LambdaExpression') return false;
    if (!EXITS.includes(x.name)) return;
    if (x.name === 'BreakStatement') {
      const owner = ancestor(x, ...LOOPS, 'SwitchStatement');
      if (!owner || owner.from !== loop.from) return;
    }
    yes = true;
  });
  return yes;
}

function endless(src: Source, symbols: CodeSymbol[], n: Node, add: Add) {
  const cond = conditionOf(n);
  const body = bodyOf(n);
  if (!cond || !body || (body.name === 'ExpressionStatement' && src.text(body).trim() === ';')) return;
  if (leaves(body, n) || /\bexit\s*\(/.test(src.text(body))) return;
  if (findAll(cond, 'CallExpression', 'UpdateExpression', 'AssignmentExpression', 'PointerExpression').length) return;
  if (/>>/.test(src.text(cond))) return;
  const names = [...new Set(findAll(cond, 'Identifier', 'FieldIdentifier').map((i) => src.text(i)))];
  const inner = children(cond).find((c) => c.name !== '(' && c.name !== ')');
  const topic: Topic = 'while';
  if (!names.length) {
    const t = inner ? src.text(inner) : '';
    if (t === 'false' || t === '0') return;
    add(n, { rule: 'oandlig', severity: 'fel', topic, title: 'Loopen tar aldrig slut', text: `Villkoret ${t} är alltid sant och det finns inget break eller return i loopen.`, hint: 'Vad ska få loopen att sluta? Finns det kod för det?' });
    return;
  }
  const ch = changed(src, body);
  if (names.some((x) => ch.has(x))) return;
  // Globala variabler och medlemmar kan ändras inuti en funktion som anropas.
  const maybe = findAll(body, 'CallExpression').length > 0 && names.some((x) => { const s = resolve(symbols, x, cond.from); return !s || s.kind === 'medlem' || !ancestor(nodeAt(src, s.from), 'CompoundStatement'); });
  add(n, {
    rule: 'oandlig', severity: maybe ? 'risk' : 'fel', topic, title: 'Loopen kan bli oändlig',
    text: `Villkoret ${inner ? src.text(inner) : ''} beror på ${names.join(' och ')}, men inget i loopen ändrar ${names.length > 1 ? 'dem' : names[0]}. Är det sant första gången är det sant för alltid.`,
    hint: `Vad är värdet på ${names[0]} efter ett varv? Efter tio varv?`,
  });
}
const nodeAt = (src: Source, pos: number): Node => src.root.resolve(pos, 1) as Node;

function forLoop(src: Source, symbols: CodeSymbol[], n: Node, add: Add) {
  const cs = children(n);
  const close = cs.findIndex((c) => c.name === ')');
  const head = cs.slice(2, close);
  const cond = head.find((c) => c.name === 'BinaryExpression');
  const step = head.find((c, i) => i > 0 && (c.name === 'UpdateExpression' || c.name === 'AssignmentExpression') && c !== head[0]);
  const c = cond && children(cond);
  if (!cond || !c || c.length < 3 || c[0].name !== 'Identifier' || c[1].name !== 'CompareOp') return;
  const i = src.text(c[0]);
  const op = src.text(c[1]);
  const body = bodyOf(n);
  if (step && body) {
    const st = src.text(step);
    const up = /\+\+|\+=/.test(st);
    const down = /--|-=/.test(st);
    const same = findAll(step, 'Identifier').some((x) => src.text(x) === i);
    if (same && !leaves(body, n) && !changed(src, body).has(i) && ((down && op.startsWith('<')) || (up && op.startsWith('>'))))
      add(step, {
        rule: 'fel-riktning', severity: 'fel', topic: 'for', title: 'Loopen räknar åt fel håll',
        text: `${i} ${up ? 'ökar' : 'minskar'} varje varv, men villkoret är ${src.text(cond)}. Antingen körs loopen aldrig eller så tar den aldrig slut.`,
        hint: `Skriv upp ${i} för de tre första varven. Kommer det närmare gränsen?`,
        fix: /\+\+|--/.test(st) ? [{ from: step.from, to: step.to, insert: st.includes('++') ? st.replace('++', '--') : st.replace('--', '++') }] : undefined,
      });
  }
  if (op !== '<=' || !body) return;
  const direct = findAll(body, 'SubscriptExpression').filter((x) => { const p = children(x); return p[2]?.name === 'Identifier' && src.text(p[2]) === i; });
  if (!direct.length) return;
  const list = src.text(children(direct[0])[0]);
  const limit = src.text(c[2]).replace(/\s/g, '');
  const size = resolve(symbols, list, direct[0].from)?.size;
  if (limit === `${list}.size()` || limit === `${list}.length()` || (size !== undefined && Number(limit) === size)) {
    const at = c[1];
    add(cond, {
      rule: 'ett-for-mycket', severity: 'fel', topic: 'arrays', title: 'Ett varv för mycket',
      text: `Index börjar på 0, så sista platsen är ${size !== undefined ? size - 1 : 'size() - 1'}. Med <= läser loopen en plats utanför ${list}.`,
      hint: `Vilket är det största värdet ${i} får, och finns den platsen i ${list}?`,
      fix: [{ from: at.from, to: at.to, insert: '<' }],
    });
  }
}

function fallthrough(src: Source, n: Node, add: Add) {
  const cases = findAll(n, 'CaseStatement').filter((c) => ancestor(c, 'SwitchStatement')?.from === n.from);
  // Lezer lägger satserna efter case antingen i noden eller som syskon, så texten mellan etiketterna används.
  for (let k = 0; k + 1 < cases.length; k++) {
    const text = src.code.slice(cases[k].from, cases[k + 1].from).replace(/^[^:]*:/, '').replace(/\/\/[^\n]*/g, '').trim();
    if (!text || /\b(break|return|continue|throw|exit)\b[^;]*;\s*}?\s*$/.test(text) || /fallthrough/.test(text)) continue;
    add(cases[k], {
      rule: 'saknar-break', severity: 'risk', topic: 'switch', title: 'break saknas i switch',
      text: `Efter ${src.code.slice(cases[k].from, src.code.indexOf(':', cases[k].from))} fortsätter programmet rakt in i nästa case.`,
      hint: 'Vad skrivs ut om du väljer det här alternativet? Följ koden nedåt tills du når ett break.',
    });
  }
}

function binary(src: Source, symbols: CodeSymbol[], n: Node, add: Add) {
  const [l, op, r] = children(n);
  if (!l || !op || !r) return;
  const o = src.text(op);
  if (op.name === 'CompareOp' && l.name === 'BinaryExpression' && children(l)[1]?.name === 'CompareOp' && /[<>]/.test(o))
    add(n, { rule: 'kedjad', severity: 'fel', topic: 'jamforelse', title: 'Två jämförelser i rad', text: `${src.text(n)} räknar först ut ${src.text(l)}, som blir 0 eller 1, och jämför sedan det. Dela upp i två villkor med &&.`, hint: 'C++ läser en jämförelse i taget. Vad blir resultatet av den första?' });
  if (op.name === 'CompareOp' && (l.name === 'String' || r.name === 'String')) {
    const other = l.name === 'String' ? r : l;
    const s = other.name === 'Identifier' ? resolve(symbols, src.text(other), other.from) : undefined;
    if (s?.type === 'char') {
      const str = l.name === 'String' ? l : r;
      const t = src.text(str);
      add(str, { rule: 'strang-mot-char', severity: 'fel', topic: 'char', title: 'Text jämförs med ett tecken', text: `${s.name} är en char, men ${t} med dubbla citattecken är text. Ett tecken skrivs med enkla: '${t.slice(1, 2)}'.`, hint: 'Vilken sorts citattecken hör till char?', fix: t.length === 3 ? [{ from: str.from, to: str.to, insert: `'${t[1]}'` }] : undefined });
    }
  }
  if (l.name === 'Identifier' && ((src.text(l) === 'cin' && o === '<<') || (src.text(l) === 'cout' && o === '>>'))) {
    const right = src.text(l) === 'cin' ? '>>' : '<<';
    add(op, { rule: 'pilar', severity: 'fel', topic: 'io', title: 'Pilarna pekar åt fel håll', text: `${src.text(l)} använder ${right}. Tänk att pilarna visar vart värdet åker.`, hint: 'Ska värdet till skärmen eller till variabeln?', fix: [{ from: op.from, to: op.to, insert: right }] });
  }
}

function constantIndex(src: Source, symbols: CodeSymbol[], n: Node, add: Add) {
  const [arr, , idx] = children(n);
  if (arr?.name !== 'Identifier' || idx?.name !== 'Number') return;
  const s = resolve(symbols, src.text(arr), arr.from);
  if (s?.size === undefined || !/^\d+$/.test(src.text(idx)) || Number(src.text(idx)) < s.size) return;
  add(n, { rule: 'index', severity: 'fel', topic: 'arrays', title: 'Index utanför arrayen', text: `${s.name} har ${s.size} platser med index 0–${s.size - 1}, men här används ${src.text(idx)}.`, hint: 'Vilket index har den sista platsen?' });
}

function intDivision(src: Source, symbols: CodeSymbol[], n: Node, add: Add) {
  const type = child(n, 'PrimitiveType');
  if (!type || !/double|float/.test(src.text(type))) return;
  for (const init of children(n).filter((c) => c.name === 'InitDeclarator')) {
    const expr = children(init).at(-1)!;
    if (expr.name !== 'BinaryExpression') continue;
    const [l, , r] = children(expr);
    const o = src.code.slice(l.to, r?.from ?? l.to).trim();
    const isInt = (x: Node) => (x.name === 'Number' ? /^\d+$/.test(src.text(x)) : x.name === 'Identifier' && resolve(symbols, src.text(x), x.from)?.type === 'int');
    if (o === '/' && r && isInt(l) && isInt(r))
      add(expr, { rule: 'heltalsdivision', severity: 'risk', topic: 'operatorer', title: 'Heltalsdivision', text: `${src.text(expr)} delar två heltal, och då försvinner decimalerna innan resultatet sparas. Gör ett av talen till double.`, hint: 'Vad blir 5 / 2 när båda talen är int?' });
  }
}

function functionRules(src: Source, n: Node, add: Add) {
  const f = functionName(src, n);
  const body = child(n, 'CompoundStatement');
  const type = child(n, 'PrimitiveType', 'TypeIdentifier', 'TemplateType');
  if (!f || !body || !type || f.name === 'main') return;
  if (src.text(type) !== 'void' && !findAll(body, 'ReturnStatement', 'ThrowStatement').length)
    add(f.node, { rule: 'saknar-return', severity: 'fel', topic: 'funktioner', title: 'return saknas', text: `${f.name} lovar att ge tillbaka ${src.text(type)} men har inget return. Värdet blir skräp.`, hint: 'Vad får den som anropar funktionen tillbaka?' });
}

function variableRules(src: Source, symbols: CodeSymbol[], out: Finding[]) {
  const vars = symbols.filter((s) => s.kind === 'variabel');
  const ids = findAll(src.root, 'Identifier');
  const uses = new Map<CodeSymbol, Node[]>();
  for (const id of ids) {
    const s = resolve(symbols, src.text(id), id.from);
    if (s && id.from !== s.from) uses.set(s, [...(uses.get(s) ?? []), id]);
  }
  for (const v of vars) {
    const u = uses.get(v) ?? [];
    if (!u.length && !v.global) {
      out.push({ rule: 'oanvand', severity: 'forbattring', line: v.line, topic: 'variabler', title: `${v.name} används aldrig`, text: `Variabeln ${v.name} skapas men läses aldrig. Antingen kan den tas bort, eller så har du glömt att använda den.`, hint: `Vad var ${v.name} tänkt att göra?` });
      continue;
    }
    const first = u[0];
    if (first && !v.initialized && BASIC.includes(v.type) && !v.isPointer && !v.global) {
      const p = first.parent!;
      const written = (p.name === 'AssignmentExpression' && !child(p, 'UpdateOp') && children(p)[0].from === first.from && !findAll(children(p)[1] ?? p, 'Identifier').some((x) => src.text(x) === v.name)) || (p.name === 'BinaryExpression' && /cin|getline|>>/.test(src.code.slice(p.from, first.from))) || Boolean(ancestor(first, 'CallExpression')) || p.name === 'PointerExpression';
      if (!written)
        out.push({ rule: 'oinitierad', severity: 'risk', line: src.line(first.from), topic: 'variabler', title: `${v.name} har inget startvärde`, text: `${v.name} skapas på rad ${v.line} utan värde och läses här. Då innehåller den vad som råkade ligga i minnet.`, hint: `Vilket värde ska ${v.name} ha innan den används första gången?` });
    }
    const outer = symbols.find((s) => s !== v && s.name === v.name && (s.kind === 'variabel' || s.kind === 'parameter') && s.scope.from < v.from && s.scope.to >= v.scope.to && s.from < v.from);
    if (outer && outer.type === v.type && ancestor(src.root.resolve(v.from, 1) as Node, 'IfStatement', ...LOOPS))
      out.push({ rule: 'skuggar', severity: 'risk', line: v.line, topic: 'scope', title: `En ny ${v.name} skapas`, text: `${v.type} ${v.name} här är en helt ny variabel som försvinner vid }. Den på rad ${outer.line} ändras inte. Ta bort ${v.type} om du ville ändra den.`, hint: `Hur många variabler med namnet ${v.name} finns det nu?` });
  }
}

function styleRules(src: Source, out: Finding[]) {
  for (const f of findAll(src.root, 'FunctionDefinition')) {
    const name = functionName(src, f)?.name;
    const a = src.line(f.from);
    const len = src.line(f.to) - a + 1;
    if (len > 60) out.push({ rule: 'lang-funktion', severity: 'forbattring', line: a, topic: 'funktioner', title: `${name} är ${len} rader lång`, text: 'Långa funktioner är svåra att testa och läsa. Delar som har ett eget syfte kan bli egna funktioner.', hint: 'Vilka delar av funktionen skulle du ge ett eget namn?' });
  }
  let deep = 0;
  walk(src.root, (n) => {
    if (n.name !== 'CompoundStatement') return;
    let d = 0;
    for (let p = n.parent; p; p = p.parent) if (p.name === 'CompoundStatement') d++;
    if (d >= 5 && !deep) deep = src.line(n.from);
  });
  if (deep) out.push({ rule: 'djup', severity: 'forbattring', line: deep, topic: 'struktur', title: 'Många block i varandra', text: 'Koden är mer än fem nivåer djup. Det blir lättare att följa om du använder break, continue eller en funktion.', hint: 'Går det att lämna tidigt i stället för att gå djupare?' });
  const seen = new Map<string, number[]>();
  src.code.split('\n').forEach((l, i) => {
    const t = l.trim();
    if (t.length > 25 && /[;{]$/.test(t) && !t.startsWith('//')) seen.set(t, [...(seen.get(t) ?? []), i + 1]);
  });
  for (const [, at] of seen)
    if (at.length >= 3) {
      out.push({ rule: 'upprepning', severity: 'forbattring', line: at[0], topic: 'funktioner', title: 'Samma rad flera gånger', text: `Raden finns också på rad ${at.slice(1).join(', ')}. En loop eller funktion gör att du bara behöver ändra på ett ställe.`, hint: 'Vad skulle du behöva ändra om texten eller beräkningen ska bli en annan?' });
      break;
    }
}

export function applyEdits(code: string, edits: TextEdit[]): string {
  return [...edits].sort((a, b) => b.from - a.from).reduce((s, e) => s.slice(0, e.from) + e.insert + s.slice(e.to), code);
}
