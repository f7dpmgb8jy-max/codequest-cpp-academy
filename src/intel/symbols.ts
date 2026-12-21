// Funktioner, variabler, structs och klasser i en fil, med typ och räckvidd (scope).
import { ancestor, child, children, findAll, walk, type Node, type Source } from './ast';

export type SymbolKind = 'funktion' | 'variabel' | 'parameter' | 'medlem' | 'struct' | 'class' | 'enum';

export interface CodeSymbol {
  name: string;
  kind: SymbolKind;
  /** Datatyp, eller returtyp för funktioner. */
  type: string;
  line: number;
  from: number;
  /** Där namnet gäller. */
  scope: { from: number; to: number };
  /** Struct eller klass som medlemmen hör till. */
  owner?: string;
  /** Funktionens parameterlista som text. */
  params?: string;
  hasBody?: boolean;
  endLine?: number;
  /** Array: antal platser om det står som ett tal. */
  size?: number;
  initialized?: boolean;
  isPointer?: boolean;
  isReference?: boolean;
  isConst?: boolean;
  /** Deklarerad utanför alla funktioner. */
  global?: boolean;
}

const TYPES = ['PrimitiveType', 'TypeIdentifier', 'TemplateType', 'ScopedTypeIdentifier', 'ScopedIdentifier', 'auto', 'SizedTypeSpecifier'];
const DECLARATORS = ['InitDeclarator', 'PointerDeclarator', 'ReferenceDeclarator', 'ArrayDeclarator'];
const IDS = ['Identifier', 'FieldIdentifier'];

export function typeOf(src: Source, decl: Node): string {
  const t = child(decl, ...TYPES);
  return t ? src.text(t).trim() : '';
}

function unwrap(src: Source, n: Node): { id: Node | undefined; pointer: boolean; reference: boolean; size?: number; array: boolean } {
  let cur: Node | undefined = n;
  const r = { pointer: false, reference: false, array: false, size: undefined as number | undefined };
  while (cur && !IDS.includes(cur.name)) {
    if (cur.name === 'PointerDeclarator') r.pointer = true;
    if (cur.name === 'ReferenceDeclarator') r.reference = true;
    if (cur.name === 'ArrayDeclarator') {
      r.array = true;
      const num = child(cur, 'Number');
      if (num) r.size = Number(src.text(num));
    }
    cur = child(cur, ...DECLARATORS, ...IDS);
  }
  return { id: cur, ...r };
}

export function functionName(src: Source, fn: Node): { name: string; owner?: string; node: Node } | null {
  let d = child(fn, 'FunctionDeclarator', 'PointerDeclarator', 'ReferenceDeclarator');
  while (d && d.name !== 'FunctionDeclarator') d = child(d, 'FunctionDeclarator', 'PointerDeclarator', 'ReferenceDeclarator');
  if (!d) return null;
  const scoped = child(d, 'ScopedIdentifier');
  if (scoped) {
    const [owner, ...rest] = src.text(scoped).split('::');
    return { name: rest.join('::').trim(), owner: owner.trim(), node: scoped };
  }
  const id = child(d, 'Identifier', 'FieldIdentifier', 'DestructorName', 'OperatorName');
  return id ? { name: src.text(id).trim(), node: id } : null;
}

export function collectSymbols(src: Source): CodeSymbol[] {
  const out: CodeSymbol[] = [];
  const end = src.code.length;
  const scopeFor = (n: Node) => {
    const s = ancestor(n, 'CompoundStatement', 'ForStatement', 'ForRangeLoop', 'LambdaExpression');
    return { from: n.from, to: s ? s.to : end };
  };
  walk(src.root, (n) => {
    if (n.name === 'StructSpecifier' || n.name === 'ClassSpecifier' || n.name === 'EnumSpecifier') {
      const id = child(n, 'TypeIdentifier');
      if (id && child(n, 'FieldDeclarationList', 'EnumeratorList'))
        out.push({
          name: src.text(id),
          kind: n.name === 'StructSpecifier' ? 'struct' : n.name === 'ClassSpecifier' ? 'class' : 'enum',
          type: '',
          line: src.line(id.from),
          endLine: src.line(n.to),
          from: id.from,
          scope: { from: n.from, to: end },
        });
      return;
    }
    if (n.name === 'FunctionDefinition' || ((n.name === 'Declaration' || n.name === 'FieldDeclaration') && child(n, 'FunctionDeclarator'))) {
      const f = functionName(src, n);
      if (!f || (n.name === 'Declaration' && ancestor(n, 'CompoundStatement'))) return;
      const cls = ancestor(n, 'StructSpecifier', 'ClassSpecifier');
      const clsId = cls && child(cls, 'TypeIdentifier');
      const params = findAll(n, 'ParameterList')[0];
      const body = child(n, 'CompoundStatement');
      out.push({
        name: f.name,
        kind: 'funktion',
        type: typeOf(src, n),
        owner: f.owner ?? (clsId ? src.text(clsId) : undefined),
        params: params ? src.text(params).replace(/\s+/g, ' ') : '()',
        line: src.line(f.node.from),
        endLine: src.line(n.to),
        from: f.node.from,
        hasBody: Boolean(body),
        scope: { from: n.from, to: end },
      });
      if (body && params)
        for (const p of children(params).filter((x) => x.name === 'ParameterDeclaration' || x.name === 'OptionalParameterDeclaration')) {
          const u = unwrap(src, p);
          if (u.id)
            out.push({
              name: src.text(u.id),
              kind: 'parameter',
              type: typeOf(src, p),
              line: src.line(u.id.from),
              from: u.id.from,
              scope: { from: body.from, to: body.to },
              initialized: true,
              isPointer: u.pointer,
              isReference: u.reference,
            });
        }
      return;
    }
    if (n.name === 'Declaration' || n.name === 'FieldDeclaration') {
      const cls = n.name === 'FieldDeclaration' ? ancestor(n, 'StructSpecifier', 'ClassSpecifier') : null;
      const clsId = cls && child(cls, 'TypeIdentifier');
      const type = typeOf(src, n);
      if (!type) return;
      for (const d of children(n).filter((x) => [...DECLARATORS, ...IDS].includes(x.name))) {
        const u = unwrap(src, d);
        if (!u.id) continue;
        out.push({
          name: src.text(u.id),
          kind: cls ? 'medlem' : 'variabel',
          type: type + (u.array ? '[]' : ''),
          owner: clsId ? src.text(clsId) : undefined,
          line: src.line(u.id.from),
          from: u.id.from,
          scope: cls ? { from: cls.from, to: cls.to } : scopeFor(n),
          size: u.size,
          initialized: d.name === 'InitDeclarator' || Boolean(cls),
          isPointer: u.pointer,
          isReference: u.reference,
          isConst: Boolean(child(n, 'const')),
          global: !cls && !ancestor(n, 'CompoundStatement', 'ForStatement'),
        });
      }
      return;
    }
    if (n.name === 'ForRangeLoop') {
      const parts = children(n);
      const d = parts.find((x) => [...DECLARATORS, ...IDS].includes(x.name));
      const u = d && unwrap(src, d);
      if (u?.id)
        out.push({ name: src.text(u.id), kind: 'variabel', type: typeOf(src, n), line: src.line(u.id.from), from: u.id.from, scope: { from: n.from, to: n.to }, initialized: true, isReference: u.reference });
    }
  });
  return out;
}

/** Symbolen som ett namn syftar på vid en viss position: den innersta som är synlig där. */
export function resolve(symbols: CodeSymbol[], name: string, pos: number): CodeSymbol | undefined {
  let best: CodeSymbol | undefined;
  for (const s of symbols) {
    if (s.name !== name || s.scope.from > pos || s.scope.to < pos || s.kind === 'funktion') continue;
    if (!best || s.scope.to - s.scope.from <= best.scope.to - best.scope.from) best = s;
  }
  return best;
}
