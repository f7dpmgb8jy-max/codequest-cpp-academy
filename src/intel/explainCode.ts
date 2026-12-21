// Förklarar kod rad för rad ur syntaxträdet. Texten byggs av vad som faktiskt står i koden, så den kan
// inte hitta på något. Det som inte känns igen lämnas utan förklaring i stället för att gissas.
import { child, children, parse, walk, type Node, type Source } from './ast';
import { usedConcepts, type UsedConcept } from './concepts';
import { collectSymbols, functionName, typeOf, type CodeSymbol } from './symbols';

export type ExplainStyle = 'enkel' | 'niva' | 'teknisk' | 'unreal';

export const STYLE_LABEL: Record<ExplainStyle, string> = {
  enkel: 'Mycket enkelt',
  niva: 'På min nivå',
  teknisk: 'Mer tekniskt',
  unreal: 'Som för en Unreal-utvecklare',
};

export interface LineNote {
  line: number;
  text: string;
}

export interface CodeExplanation {
  summary: string;
  notes: LineNote[];
  concepts: UsedConcept[];
  /** Vad man kan ändra och vad som då händer. */
  tweaks: LineNote[];
}

const TYPE_WORD: Record<string, string> = { int: 'heltalet', double: 'decimaltalet', float: 'decimaltalet', bool: 'sant/falskt-värdet', char: 'tecknet', string: 'texten', 'std::string': 'texten', 'long long': 'heltalet', auto: 'variabeln' };
const OP: Record<string, string> = { '==': 'är lika med', '!=': 'inte är', '<': 'är mindre än', '>': 'är större än', '<=': 'är högst', '>=': 'är minst' };

export function condition(src: Source, n: Node | undefined): string {
  if (!n) return 'villkoret är sant';
  if (n.name === 'ConditionClause' || n.name === 'ParenthesizedExpression') return condition(src, children(n).find((c) => !/^[()]$/.test(c.name)));
  if (n.name === 'BinaryExpression') {
    const [a, op, b] = children(n);
    const o = op ? src.text(op) : '';
    if (op?.name === 'LogicOp') return `${condition(src, a)} ${o === '&&' ? 'och' : 'eller'} ${condition(src, b)}`;
    if (OP[o]) return `${expr(src, a)} ${OP[o]} ${expr(src, b)}`;
  }
  if (n.name === 'UnaryExpression' && src.text(n).startsWith('!')) return `inte (${condition(src, children(n).at(-1))})`;
  const t = src.text(n).trim();
  return t === 'true' ? 'true (alltid)' : `${t} är sant`;
}

const expr = (src: Source, n: Node | undefined) => (n ? src.text(n).replace(/\s+/g, ' ').trim() : '');

/** Delar upp a << b << c från vänster. */
function chain(src: Source, n: Node, op: string): Node[] {
  if (n.name === 'BinaryExpression') {
    const [a, o, b] = children(n);
    if (o && src.text(o) === op && b) return [...chain(src, a, op), b];
  }
  return [n];
}

function output(src: Source, parts: Node[]): string {
  const say = parts.map((p) => {
    const t = expr(src, p);
    if (t === 'endl' || t === 'std::endl' || t === '"\\n"' || t === "'\\n'") return 'byter rad';
    if (p.name === 'String') return t.slice(1, -1).trim() ? `skriver ${t}` : 'gör ett mellanrum';
    if (p.name === 'CharLiteral') return `skriver tecknet ${t}`;
    if (p.name === 'CallExpression') return `skriver det som ${t} ger`;
    if (/[+\-*/%?]/.test(t)) return `räknar ut ${t.replace(/^\((.*)\)$/, '$1')} och skriver svaret`;
    return `skriver värdet i ${t}`;
  });
  const s = say.join(', ').replace(/, ([^,]*)$/, ' och $1');
  return s.charAt(0).toUpperCase() + s.slice(1) + '.';
}

const list = (a: string[]) => (a.length < 2 ? (a[0] ?? '') : `${a.slice(0, -1).join(', ')} och ${a.at(-1)}`);

export function explainCode(code: string, style: ExplainStyle = 'niva'): CodeExplanation {
  const src = parse(code);
  const symbols = collectSymbols(src);
  const notes: LineNote[] = [];
  const tweaks: LineNote[] = [];
  const tech = style === 'teknisk';
  const simple = style === 'enkel';
  const add = (n: Node, text: string) => notes.push({ line: src.line(n.from), text });
  const word = (t: string) => TYPE_WORD[t.replace(/^const\s+/, '')] ?? '';

  function declaration(n: Node) {
    if (child(n, 'FunctionDeclarator')) return add(n, `Lovar att funktionen ${functionName(src, n)?.name ?? ''} finns. Själva koden kommer längre ned eller i en annan fil.`);
    const type = typeOf(src, n);
    const isConst = Boolean(child(n, 'const'));
    for (const d of children(n)) {
      if (d.name === 'Identifier') {
        add(n, /^(int|double|float|bool|char)$/.test(type) ? `Skapar ${word(type) || type} ${src.text(d)} utan startvärde${simple ? '' : '. Det innehåller skräp tills det får ett värde'}.` : `Skapar ${type === 'string' ? 'en tom text' : `ett objekt av typen ${type}`}: ${src.text(d)}.`);
        continue;
      }
      if (d.name !== 'InitDeclarator') {
        if (d.name === 'ArrayDeclarator') add(n, `Skapar arrayen ${src.text(d)} med plats för flera ${type}.`);
        if (d.name === 'PointerDeclarator') add(n, `Skapar pekaren ${src.text(d).replace(/[*\s]/g, '')}.`);
        continue;
      }
      const [target, ...rest] = children(d).filter((c) => c.name !== '=');
      const name = src.text(target).replace(/[*&\s]|\[.*$/g, '');
      const val = rest.at(-1);
      const v = expr(src, val);
      if (target.name === 'PointerDeclarator') add(n, v === 'nullptr' ? `Skapar pekaren ${name}, som inte pekar på något än.` : `Skapar pekaren ${name} och låter den peka på ${v.startsWith('&') ? v.slice(1) : val?.name === 'NewExpression' ? `ett nytt ${v.replace(/^new\s+/, '').replace(/\(.*$/, '')}-objekt` : v}.`);
      else if (target.name === 'ReferenceDeclarator') add(n, `${name} blir ett annat namn för ${v}. Ändras den ena ändras den andra.`);
      else if (/\bvector\b/.test(type) || target.name === 'ArrayDeclarator') {
        const k = val?.name === 'InitializerList' ? children(val).filter((c) => !/^[{},]$/.test(c.name)).length : 0;
        add(n, `Skapar listan ${name}${k ? ` med ${k} värden, på plats 0 till ${k - 1}` : ''}.`);
      } else if (val?.name === 'ArgumentList') add(n, `Skapar ${name} av typen ${type} och skickar ${v.slice(1, -1)} till konstruktorn.`);
      else if (val?.name === 'LambdaExpression') add(n, `${name} blir en liten funktion som skrivs på plats (lambda).`);
      else if (val?.name === 'CallExpression') add(n, `Anropar ${v} och sparar resultatet i ${name}${tech ? ` (typ ${type})` : ''}.`);
      else if (val && val.name !== 'Number' && val.name !== 'String' && val.name !== 'CharLiteral' && /[+\-*/%]/.test(v)) add(n, `Räknar ut ${v} och sparar svaret i ${name}.`);
      else add(n, `Skapar ${word(type) || `variabeln`} ${name} med värdet ${v}${isConst ? '. const betyder att det inte får ändras' : ''}.`);
      if (val?.name === 'Number') tweaks.push({ line: src.line(n.from), text: `Ändra ${name} från ${v}${/hp|health|liv/i.test(name) ? ' så håller någon längre eller kortare' : /gold|guld|pris|price|cost/i.test(name) ? ' så räcker pengarna till mer eller mindre' : ''}.` });
    }
  }

  function expression(e: Node) {
    const t = expr(src, e);
    if (e.name === 'AssignmentExpression') {
      const c = children(e);
      const op = c.find((x) => x.name === 'UpdateOp');
      const a = expr(src, c[0]);
      const b = expr(src, c.at(-1));
      if (op) {
        const w: Record<string, string> = { '+=': `Ökar ${a} med ${b}.`, '-=': `Minskar ${a} med ${b}.`, '*=': `Multiplicerar ${a} med ${b}.`, '/=': `Delar ${a} med ${b}.`, '%=': `${a} blir resten när ${a} delas med ${b}.` };
        return w[src.text(op)] ?? '';
      }
      return b.split(/\W+/).includes(a) ? `Räknar ut ${b} med det gamla värdet och lägger svaret i ${a}.` : `Ger ${a} det nya värdet ${b}.`;
    }
    if (e.name === 'UpdateExpression') return t.includes('++') ? `Ökar ${t.replace('++', '')} med 1.` : `Minskar ${t.replace('--', '')} med 1.`;
    if (e.name === 'DeleteExpression') return `Tar bort objektet som ${t.replace(/^delete(\[\])?\s*/, '')} pekar på och lämnar tillbaka minnet.`;
    if (e.name === 'BinaryExpression') {
      const out = chain(src, e, '<<');
      if (/^(std::)?(cout|cerr)$/.test(expr(src, out[0]))) return output(src, out.slice(1));
      const inn = chain(src, e, '>>');
      if (/^(std::)?cin$/.test(expr(src, inn[0]))) return `Väntar på inmatning och sparar den i ${list(inn.slice(1).map((x) => expr(src, x)))}.`;
    }
    if (e.name === 'CallExpression') {
      const fn = children(e)[0];
      const args = expr(src, child(e, 'ArgumentList')).slice(1, -1).trim();
      if (fn.name === 'FieldExpression') {
        const obj = expr(src, children(fn)[0]);
        const m = expr(src, children(fn).at(-1));
        const known: Record<string, string> = { push_back: `Lägger till ${args} sist i ${obj}.`, pop_back: `Tar bort det sista i ${obj}.`, clear: `Tömmer ${obj}.`, ignore: 'Kastar det som är kvar i inmatningen.' };
        return known[m] ?? `Anropar funktionen ${m} på ${obj}${args ? ` med ${args}` : ''}.`;
      }
      const name = expr(src, fn);
      if (/getline$/.test(name)) return `Läser en hel rad, även med mellanslag, till ${args.split(',').at(-1)?.trim()}.`;
      return `Anropar ${name}${args ? ` och skickar med ${args}` : ''}.${tech ? ' Programmet hoppar dit och fortsätter här när funktionen är klar.' : ''}`;
    }
    return '';
  }

  walk(src.root, (n) => {
    switch (n.name) {
      case 'PreprocDirective':
      case 'IncludeDirective': {
        const m = src.text(n).match(/#\s*include\s*([<"])([\w/.]+)/);
        if (m) add(n, m[1] === '<' ? `Hämtar biblioteket ${m[2]}${{ iostream: ', som behövs för cout och cin', string: ', som behövs för text', vector: ', som behövs för listor' }[m[2]] ?? ''}.` : `Hämtar din egen fil ${m[2]}.`);
        return false;
      }
      case 'UsingDeclaration':
        add(n, 'Gör att du kan skriva cout i stället för std::cout.');
        return false;
      case 'StructSpecifier':
      case 'ClassSpecifier': {
        const name = expr(src, child(n, 'TypeIdentifier'));
        const base = child(n, 'BaseClassClause');
        const k = symbols.filter((s) => s.owner === name && s.kind === 'medlem').map((s) => s.name);
        if (child(n, 'FieldDeclarationList')) add(n, `Beskriver typen ${name}${k.length ? ` med ${list(k)}` : ''}${base ? `. Den bygger vidare på ${expr(src, child(base, 'TypeIdentifier'))}` : ''}. Inget objekt skapas här${simple ? '' : ', det är bara ritningen'}.`);
        return;
      }
      case 'AccessSpecifier':
        add(n, /private/.test(src.text(n)) ? 'Det som följer når bara klassen själv.' : /protected/.test(src.text(n)) ? 'Det som följer når klassen och de som ärver den.' : 'Det som följer når all kod.');
        return false;
      case 'FieldDeclaration':
        if (!child(n, 'FunctionDeclarator')) add(n, `Varje objekt får ett eget värde: ${expr(src, n).replace(/;$/, '')}.`);
        else add(n, `Funktionen ${functionName(src, n)?.name ?? ''} hör till typen${/virtual/.test(src.text(n)) ? ' och kan bytas ut i en underklass' : ''}.`);
        return false;
      case 'FunctionDefinition': {
        const f = functionName(src, n);
        if (!f) return;
        const type = typeOf(src, n);
        const ps = symbols.filter((s) => s.kind === 'parameter' && s.scope.from >= n.from && s.scope.to <= n.to && src.line(s.from) <= src.line(child(n, 'CompoundStatement')?.from ?? n.to)).map((s) => s.name);
        if (f.name === 'main') add(n, 'Här börjar programmet.');
        else if (f.name === f.owner || (!type && !f.name.startsWith('~'))) add(n, `Konstruktorn: körs när ett ${f.name}-objekt skapas.`);
        else if (f.name.startsWith('~')) add(n, 'Destruktorn: körs när objektet försvinner.');
        else add(n, `Funktionen ${f.name}${ps.length ? ` tar emot ${list(ps)}` : ''}${ps.length ? ' och' : ''} ${type === 'void' ? 'ger inget tillbaka' : `ger tillbaka ${{ int: 'ett heltal', double: 'ett decimaltal', bool: 'sant eller falskt', string: 'en text', char: 'ett tecken' }[type] ?? type}`}.`);
        return;
      }
      case 'Declaration':
        if (n.parent?.name !== 'ForStatement') declaration(n);
        return child(n, 'StructSpecifier', 'ClassSpecifier') ? undefined : false;
      case 'ExpressionStatement': {
        const e = children(n)[0];
        const t = e && expression(e);
        if (t) add(n, t);
        return false;
      }
      case 'IfStatement': {
        const elseIf = n.parent?.name === 'IfStatement';
        const c = condition(src, child(n, 'ConditionClause'));
        add(n, `${elseIf ? 'Annars, om' : 'Om'} ${c}: kör ${elseIf ? 'det här' : 'blocket'}.`);
        const e = child(n, 'else');
        const after = e && children(n)[children(n).findIndex((x) => x.from === e.from) + 1];
        if (e && after?.name !== 'IfStatement') add(e, 'Annars, när inget villkor ovanför var sant.');
        const num = src.text(child(n, 'ConditionClause') ?? n).match(/^\((\w+)\s*(<|>|<=|>=)\s*(\d+)\)$/);
        if (num) tweaks.push({ line: src.line(n.from), text: `Ändra gränsen ${num[3]}, eller byt ${num[2]} mot ${num[2].includes('=') ? num[2][0] : num[2] + '='}, och testa med värdet ${num[3]} exakt.` });
        return;
      }
      case 'WhileStatement':
        add(n, `Upprepar blocket så länge ${condition(src, child(n, 'ConditionClause'))}.${simple ? '' : ' Villkoret kontrolleras före varje varv.'}`);
        return;
      case 'DoStatement':
        add(n, `Kör blocket en gång och upprepar sedan så länge ${condition(src, child(n, 'ParenthesizedExpression', 'ConditionClause'))}.`);
        return;
      case 'ForStatement': {
        const c = children(n).filter((x) => !['for', '(', ')', ';'].includes(x.name));
        const d = c.find((x) => x.name === 'Declaration');
        const cond = c.find((x) => x.name === 'BinaryExpression');
        const step = c.find((x) => x.name === 'UpdateExpression' || x.name === 'AssignmentExpression');
        const init = d ? expr(src, d).replace(/;$/, '').replace(/^(int|auto|size_t|unsigned)\s+/, '') : '';
        const m = `${init};${expr(src, cond)};${expr(src, step)}`.match(/^(\w+) = (\d+);\1 (<|<=) (\d+);(?:\1\+\+|\+\+\1)$/);
        const turns = m ? Number(m[4]) - Number(m[2]) + (m[3] === '<=' ? 1 : 0) : null;
        add(n, `Räkneloop: börjar med ${init || 'befintliga värden'}, fortsätter så länge ${condition(src, cond)}. ${step ? `Efter varje varv: ${expression(step).toLowerCase()}` : ''}${turns !== null && turns >= 0 ? ` Det blir ${turns} varv.` : ''}`.trim());
        if (turns !== null) tweaks.push({ line: src.line(n.from), text: `Byt ${m![3]} mot ${m![3] === '<' ? '<=' : '<'}, och räkna hur många varv det blir då.` });
        return;
      }
      case 'ForRangeLoop': {
        const ids = children(n).filter((x) => ['Identifier', 'ReferenceDeclarator', 'FieldExpression', 'CallExpression'].includes(x.name));
        add(n, `Går igenom ${expr(src, ids.at(-1))}. ${expr(src, ids[0]).replace(/[&*\s]/g, '')} är ett element i taget${ids[0]?.name === 'ReferenceDeclarator' && !simple ? ' (& gör att inget kopieras)' : ''}.`);
        return;
      }
      case 'SwitchStatement':
        add(n, `Väljer gren efter värdet i ${expr(src, child(n, 'ConditionClause')).slice(1, -1)}.`);
        return;
      case 'CaseStatement': {
        const v = children(n)[1];
        add(n, child(n, 'default') ? 'Om inget av fallen passade.' : `När värdet är ${expr(src, v)}.`);
        return;
      }
      case 'BreakStatement': {
        let p = n.parent;
        while (p && !/^(While|Do|For|Switch)Statement$|^ForRangeLoop$/.test(p.name)) p = p.parent;
        add(n, p?.name === 'SwitchStatement' ? 'Lämnar switch, så att nästa fall inte körs.' : 'Lämnar loopen direkt.');
        return false;
      }
      case 'ContinueStatement':
        add(n, 'Hoppar över resten av varvet och går till nästa.');
        return false;
      case 'ReturnStatement': {
        const v = children(n).find((x) => x.name !== 'return' && x.name !== ';');
        const inMain = (() => {
          let p: Node | null = n.parent;
          while (p && p.name !== 'FunctionDefinition') p = p.parent;
          return p ? functionName(src, p)?.name === 'main' : false;
        })();
        add(n, inMain ? 'Avslutar programmet. 0 betyder att allt gick bra.' : v ? `Avslutar funktionen och skickar tillbaka ${expr(src, v)}.` : 'Avslutar funktionen.');
        return false;
      }
      default:
        return;
    }
  });
  notes.sort((a, b) => a.line - b.line);
  return { summary: summarize(symbols, src), notes, concepts: usedConcepts(src), tweaks: tweaks.slice(0, 6) };
}

function summarize(symbols: CodeSymbol[], src: Source): string {
  const fns = symbols.filter((s) => s.kind === 'funktion' && s.name !== 'main' && s.hasBody && !s.owner).map((s) => s.name);
  const types = symbols.filter((s) => s.kind === 'struct' || s.kind === 'class').map((s) => s.name);
  const has = (re: RegExp) => re.test(src.code);
  const parts = [
    has(/\bcin\b|getline/) ? 'läser inmatning' : '',
    has(/\b(while|for|do)\b\s*[({]/) ? 'upprepar något i en loop' : '',
    has(/\b(if|switch)\b/) ? 'väljer väg med villkor' : '',
    has(/\bcout\b/) ? 'skriver ut resultat' : '',
  ].filter(Boolean);
  const what = parts.length ? `Koden ${list(parts)}.` : 'Koden innehåller inga in- eller utskrifter.';
  return [what, types.length ? `Egna typer: ${list(types)}.` : '', fns.length ? `Egna funktioner: ${list(fns)}.` : ''].filter(Boolean).join(' ');
}
