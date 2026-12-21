// Sökning i appens egna lektioner och uppslag (BM25). Används för att hitta rätt lektion till en fråga
// och som underlag till den lokala AI:n, så att svar bygger på granskat innehåll.
import { MODULES, moduleForTopic, TOPIC_LABEL } from '../content';
import { REFERENCE } from '../content/reference';
import type { Topic } from '../content/types';

export interface Passage {
  title: string;
  href: string;
  text: string;
  topic?: Topic;
}

const STOP = new Set('och att det som en ett den de är i på av för med till om så kan ska man du din ditt inte har var vad när hur eller från vid min mitt jag the a an is of to in för det här där bara också sedan detta dessa sin sitt blir'.split(' '));
const ALIAS: Record<string, string> = { loopar: 'loop', loopen: 'loop', slinga: 'loop', variabel: 'variabler', variabeln: 'variabler', funktion: 'funktioner', funktionen: 'funktioner', pekaren: 'pekare', pointer: 'pekare', pointers: 'pekare', klass: 'klasser', klassen: 'klasser', array: 'arrays', arrayen: 'arrays', lista: 'vector', listor: 'vector', text: 'string', texten: 'string', villkoret: 'villkor', meny: 'menyer', semikolonet: 'semikolon', och: '&&' };

export function tokens(t: string): string[] {
  return (t.toLowerCase().match(/[a-zåäö_][a-zåäö0-9_]*|&&|\|\||==|!=|<=|>=|->|::|\+\+|--/g) ?? []).filter((w) => !STOP.has(w)).map((w) => ALIAS[w] ?? w);
}

interface Doc extends Passage {
  tf: Map<string, number>;
  len: number;
}

let index: { docs: Doc[]; df: Map<string, number>; avg: number } | null = null;

function build() {
  const docs: Doc[] = [];
  const df = new Map<string, number>();
  const add = (p: Passage, boosted: string) => {
    const w = [...tokens(p.text), ...tokens(boosted), ...tokens(boosted), ...tokens(boosted)];
    const tf = new Map<string, number>();
    w.forEach((x) => tf.set(x, (tf.get(x) ?? 0) + 1));
    tf.forEach((_n, x) => df.set(x, (df.get(x) ?? 0) + 1));
    docs.push({ ...p, tf, len: w.length });
  };
  for (const m of MODULES)
    for (const l of m.lessons) {
      const text = l.body.replace(/```[\s\S]*?```/g, ' ').replace(/[*_`#>|]/g, '');
      add({ title: `${m.title}: ${l.title}`, href: `/lektion/${l.id}`, text, topic: m.topic }, `${l.title} ${m.title} ${TOPIC_LABEL[m.topic]}`);
    }
  for (const r of REFERENCE) add({ title: `Referens: ${r.term}`, href: `/referens`, text: `${r.what} ${r.when} ${r.mistakes.join('. ')}` }, `${r.term} ${(r.aliases ?? []).join(' ')}`);
  return { docs, df, avg: docs.reduce((n, d) => n + d.len, 0) / docs.length };
}

export function search(query: string, k = 3): (Passage & { score: number })[] {
  index ??= build();
  const { docs, df, avg } = index;
  const q = [...new Set(tokens(query))];
  return docs
    .map((d) => {
      let score = 0;
      for (const w of q) {
        const f = d.tf.get(w);
        if (!f) continue;
        const n = df.get(w)!;
        score += Math.log(1 + (docs.length - n + 0.5) / (n + 0.5)) * ((f * 2.2) / (f + 1.2 * (0.25 + (0.75 * d.len) / avg)));
      }
      return { title: d.title, href: d.href, text: d.text, topic: d.topic, score };
    })
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/** Meningarna i ett uppslag som ligger närmast frågan. */
export function excerpt(p: Passage, query: string, max = 2): string {
  const q = new Set(tokens(query));
  const all = p.text.split(/(?<=[.!?])\s+/).map((s, i) => ({ s: s.trim(), i })).filter((x) => x.s.length > 15 && x.s.length < 320);
  return all
    .map((x) => ({ ...x, n: tokens(x.s).filter((w) => q.has(w)).length }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .slice(0, max)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.s)
    .join(' ');
}

export function lessonFor(topic: Topic): { href: string; label: string } | null {
  const l = moduleForTopic(topic)?.lessons[0];
  return l ? { href: `/lektion/${l.id}`, label: l.title } : null;
}
