/** Sätter ihop sorterade rader och lägger till indrag efter klammerparenteser. */
export function assembleOrder(lines: string[]): string {
  let depth = 0;
  return lines
    .map((raw) => {
      const l = raw.trim();
      if (l.startsWith('}')) depth = Math.max(0, depth - 1);
      const out = '    '.repeat(depth) + l;
      const opens = (l.match(/\{/g) ?? []).length;
      const closes = (l.match(/\}/g) ?? []).length - (l.startsWith('}') ? 1 : 0);
      depth = Math.max(0, depth + opens - closes);
      return out;
    })
    .join('\n');
}
