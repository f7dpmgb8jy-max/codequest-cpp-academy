// Radvis jämförelse mellan två versioner (LCS). Används för rättningsförslag, versionshistorik
// och kod som importeras från Claude.
export interface DiffRow {
  type: 'same' | 'add' | 'del';
  text: string;
  /** Radnummer i den gamla respektive nya versionen. */
  a?: number;
  b?: number;
}

const MAX_CELLS = 4_000_000;

export function diffCode(before: string, after: string): DiffRow[] {
  const x = before.split('\n');
  const y = after.split('\n');
  let start = 0;
  while (start < x.length && start < y.length && x[start] === y[start]) start++;
  let ex = x.length;
  let ey = y.length;
  while (ex > start && ey > start && x[ex - 1] === y[ey - 1]) {
    ex--;
    ey--;
  }
  const out: DiffRow[] = [];
  for (let i = 0; i < start; i++) out.push({ type: 'same', text: x[i], a: i + 1, b: i + 1 });
  const n = ex - start;
  const m = ey - start;
  if (n * m > MAX_CELLS) {
    // För stora ändringar för en exakt jämförelse: visa allt gammalt och sedan allt nytt.
    for (let i = start; i < ex; i++) out.push({ type: 'del', text: x[i], a: i + 1 });
    for (let j = start; j < ey; j++) out.push({ type: 'add', text: y[j], b: j + 1 });
  } else {
    const w = m + 1;
    const t = new Uint32Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i * w + j] = x[start + i] === y[start + j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);
    let i = 0;
    let j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && x[start + i] === y[start + j]) {
        out.push({ type: 'same', text: x[start + i], a: start + i + 1, b: start + j + 1 });
        i++;
        j++;
      } else if (i < n && (j >= m || t[(i + 1) * w + j] >= t[i * w + j + 1])) {
        out.push({ type: 'del', text: x[start + i], a: start + ++i });
      } else {
        out.push({ type: 'add', text: y[start + j], b: start + ++j });
      }
    }
  }
  for (let k = 0; ex + k < x.length; k++) out.push({ type: 'same', text: x[ex + k], a: ex + k + 1, b: ey + k + 1 });
  return out;
}

/** Bara ändringarna med några rader omkring. null = hopp över oförändrade rader. */
export function compactDiff(rows: DiffRow[], around = 2): (DiffRow | null)[] {
  const keep = rows.map(() => false);
  rows.forEach((r, i) => {
    if (r.type !== 'same') for (let k = Math.max(0, i - around); k <= Math.min(rows.length - 1, i + around); k++) keep[k] = true;
  });
  const out: (DiffRow | null)[] = [];
  rows.forEach((r, i) => {
    if (keep[i]) out.push(r);
    else if (out.length && out.at(-1) !== null && keep.indexOf(true, i) >= 0) out.push(null);
  });
  return out;
}
