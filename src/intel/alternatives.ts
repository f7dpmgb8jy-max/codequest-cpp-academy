// "Alternativt sätt": skriver om koden till en likvärdig form ur syntaxträdet. Att båda ger samma
// resultat kontrolleras på riktigt i appen genom att köra dem.
import { applyEdits, type TextEdit } from './analyze';
import { child, children, findAll, parse, type Node, type Source } from './ast';

export interface Alternative {
  title: string;
  why: string;
  tradeoff: string;
  code: string;
  line: number;
}

const indentAt = (s: Source, pos: number) => s.code.slice(s.code.lastIndexOf('\n', pos - 1) + 1, pos).match(/^\s*/)![0];

function inner(s: Source, body: Node): string | null {
  if (body.name !== 'CompoundStatement') return null;
  return s.text(body).slice(1, -1).replace(/^[ \t]*\n/, '').replace(/\s*$/, '');
}

function forToWhile(s: Source, n: Node): Alternative | null {
  const c = children(n).filter((x) => !['for', '(', ')', ';'].includes(x.name));
  const d = c.find((x) => x.name === 'Declaration');
  const cond = c.find((x) => x.name === 'BinaryExpression');
  const step = c.find((x) => x.name === 'UpdateExpression' || x.name === 'AssignmentExpression');
  const body = c.at(-1)!;
  const text = inner(s, body);
  // continue skulle hoppa över steget i en while-loop, och ett yttre block behövs för samma räckvidd.
  if (!d || !cond || !step || text === null || findAll(body, 'ContinueStatement').length) return null;
  const pad = indentAt(s, n.from);
  const name = s.text(child(child(d, 'InitDeclarator') ?? d, 'Identifier') ?? d);
  const clash = findAll(n.parent!, 'Declaration').some((x) => x.from !== d.from && new RegExp(`\\b${name}\\b\\s*(=|;)`).test(s.text(x)));
  if (clash) return null;
  const out = `${s.text(d).replace(/;?$/, ';')}\n${pad}while (${s.text(cond)}) {\n${text}\n${pad}    ${s.text(step)};\n${pad}}`;
  return { line: s.line(n.from), title: 'while i stället för for', why: 'Start, villkor och steg står på var sin rad. Det visar vad for gör bakom kulisserna.', tradeoff: 'Längre, och det är lättare att glömma steget. for är oftast bättre när antalet varv är känt.', code: applyEdits(s.code, [{ from: n.from, to: n.to, insert: out }]) };
}

function chainToSwitch(s: Source, n: Node): Alternative | null {
  if (n.parent?.name === 'IfStatement') return null;
  const arms: { v: string | null; body: string }[] = [];
  let subject = '';
  let cur: Node | null = n;
  while (cur) {
    const cond: Node | undefined = children(child(cur, 'ConditionClause')!).find((x) => x.name === 'BinaryExpression');
    const [l, op, r] = cond ? children(cond) : [];
    const kids: Node[] = children(cur);
    const body = kids.find((x) => x.name === 'CompoundStatement');
    if (!l || l.name !== 'Identifier' || s.text(op) !== '==' || !['Number', 'CharLiteral'].includes(r.name) || !body) return null;
    if (subject && subject !== s.text(l)) return null;
    subject = s.text(l);
    if (findAll(body, 'BreakStatement', 'ContinueStatement').length || /\./.test(s.text(r))) return null;
    arms.push({ v: s.text(r), body: inner(s, body)! });
    const e = kids.findIndex((x) => x.name === 'else');
    const next: Node | undefined = e >= 0 ? kids[e + 1] : undefined;
    if (next && next.name !== 'IfStatement') {
      if (next.name !== 'CompoundStatement' || findAll(next, 'BreakStatement', 'ContinueStatement').length) return null;
      arms.push({ v: null, body: inner(s, next)! });
      cur = null;
    } else cur = next ?? null;
  }
  if (arms.filter((a) => a.v).length < 2 || new Set(arms.map((a) => a.v)).size !== arms.length) return null;
  const pad = indentAt(s, n.from);
  const out = [`switch (${subject}) {`, ...arms.map((a) => `${pad}    ${a.v ? `case ${a.v}` : 'default'}: {\n${a.body.split('\n').map((l) => (l.trim() ? '    ' + l : l)).join('\n')}\n${pad}        break;\n${pad}    }`), `${pad}}`].join('\n');
  return { line: s.line(n.from), title: 'switch i stället för if-kedjan', why: `Alla grenar jämför ${subject} med ett fast värde. switch visar det direkt.`, tradeoff: 'Du måste komma ihåg break, och switch klarar bara exakta heltal och tecken, inte < eller text.', code: applyEdits(s.code, [{ from: n.from, to: n.to, insert: out }]) };
}

function shorten(s: Source): Alternative | null {
  const edits: TextEdit[] = [];
  let first = 0;
  for (const a of findAll(s.root, 'AssignmentExpression')) {
    const c = children(a);
    if (c.some((x) => x.name === 'UpdateOp') || c[0]?.name !== 'Identifier') continue;
    const m = s.text(a).match(/^(\w+)\s*=\s*\1\s*([+\-*/])\s*(\w+)$/);
    if (!m) continue;
    first ||= s.line(a.from);
    edits.push({ from: a.from, to: a.to, insert: m[3] === '1' && '+-'.includes(m[2]) ? `${m[1]}${m[2]}${m[2]}` : `${m[1]} ${m[2]}= ${m[3]}` });
  }
  if (!edits.length) return null;
  return { line: first, title: 'Kortare uträkningar', why: 'hp -= 5 betyder exakt samma sak som hp = hp - 5. Namnet står bara en gång, så det går inte att skriva fel på ena stället.', tradeoff: 'Ingen egentlig nackdel. Den långa formen kan vara tydligare de första gångerna.', code: applyEdits(s.code, edits) };
}

export function alternatives(code: string): Alternative[] {
  const s = parse(code);
  const out: (Alternative | null)[] = [shorten(s)];
  out.push(findAll(s.root, 'IfStatement').map((n) => chainToSwitch(s, n)).find(Boolean) ?? null);
  out.push(findAll(s.root, 'ForStatement').map((n) => forToWhile(s, n)).find(Boolean) ?? null);
  return out.filter((x): x is Alternative => x !== null && x.code !== code);
}
