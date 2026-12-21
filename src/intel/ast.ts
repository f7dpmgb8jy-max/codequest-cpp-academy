// Tunt lager över editorns egen C++-parser (Lezer). Parsern är feltolerant och ger ett syntaxträd
// även för trasig kod, men den känner inte till typer, överlagringar eller andra filer.
// Den ersätter alltså aldrig kompilatorn.
import { cppLanguage } from '@codemirror/lang-cpp';

export type Node = ReturnType<typeof cppLanguage.parser.parse>['topNode'];

export interface Source {
  code: string;
  root: Node;
  text(n: { from: number; to: number }): string;
  line(pos: number): number;
}

export function parse(code: string): Source {
  const starts = [0];
  for (let i = 0; i < code.length; i++) if (code[i] === '\n') starts.push(i + 1);
  return {
    code,
    root: cppLanguage.parser.parse(code).topNode,
    text: (n) => code.slice(n.from, n.to),
    line(pos) {
      let lo = 0;
      let hi = starts.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (starts[mid] <= pos) lo = mid;
        else hi = mid - 1;
      }
      return lo + 1;
    },
  };
}

export function children(n: Node): Node[] {
  const out: Node[] = [];
  for (let c = n.firstChild; c; c = c.nextSibling) if (c.name !== 'LineComment' && c.name !== 'BlockComment') out.push(c);
  return out;
}

export const child = (n: Node, ...names: string[]): Node | undefined => children(n).find((c) => names.includes(c.name));

/** Alla noder under n (inklusive n) i textordning. skip avgör vilka delträd som hoppas över. */
export function walk(n: Node, visit: (n: Node) => void | false) {
  if (visit(n) === false) return;
  for (let c = n.firstChild; c; c = c.nextSibling) walk(c, visit);
}

export function findAll(n: Node, ...names: string[]): Node[] {
  const out: Node[] = [];
  walk(n, (x) => {
    if (names.includes(x.name)) out.push(x);
  });
  return out;
}

export function ancestor(n: Node, ...names: string[]): Node | null {
  for (let p = n.parent; p; p = p.parent) if (names.includes(p.name)) return p;
  return null;
}
