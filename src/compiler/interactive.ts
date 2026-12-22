// Interaktiv körning. Kompilatortjänsterna tar emot all inmatning på en gång och kan inte vänta
// på ett svar. Därför skickas en liten extra fil med, som gör att programmet på riktigt stannar
// när det vill läsa något som inte finns än. När du svarar körs samma program igen med alla
// svar hittills. Klockan, slumpen och pauserna är låsta under omgången, så att det blir exakt
// samma förlopp fram till nästa fråga. Allt som visas kommer alltså från det riktiga programmet.
import type { SourceFile } from './types';
import { stripForChecks } from './strip';

export const RUNTIME_NAME = 'cq_inmatning.cpp';

/** Läser styrraden "<tid> <slut>" och sedan svaren, ett per rad. Skriver märken i utskriften. */
export const RUNTIME = `#include <iostream>
#include <cstdio>
#include <ctime>
#include <sys/time.h>
#include <unistd.h>
#include <ext/stdio_sync_filebuf.h>
namespace {
long long cq_t0 = 0, cq_ns = 0;
int cq_ended = 0, cq_i = 0;
bool cq_fresh = true;
void cq_mark(char w) { std::cout.flush(); std::fflush(stdout); char b[32]; int k = std::snprintf(b, 32, "\\x02" "cq%c%d\\x03", w, cq_i); if (write(1, b, k)) {} }
int cq_byte() { static char b[4096]; static ssize_t n = 0, p = 0; if (p == n) { n = read(0, b, 4096); p = 0; if (n <= 0) { n = 0; return -1; } } return (unsigned char)b[p++]; }
ssize_t cq_read(void*, char* buf, size_t size) {
  size_t k = 0;
  while (k < size) {
    int c = cq_byte();
    if (c < 0) { if (k || cq_ended) break; cq_mark('W'); _exit(0); }
    if (cq_fresh) { cq_mark('I'); cq_fresh = false; }
    buf[k++] = (char)c;
    if (c == '\\n') { cq_i++; cq_fresh = true; break; }
  }
  return (ssize_t)k;
}
struct CqStart { std::ios_base::Init init; CqStart() {
  int c; while ((c = cq_byte()) >= '0') cq_t0 = cq_t0 * 10 + (c - '0');
  cq_ended = cq_byte() == '1'; cq_byte();
  cookie_io_functions_t f{}; f.read = cq_read; stdin = fopencookie(nullptr, "r", f);
  std::cin.rdbuf(new __gnu_cxx::stdio_sync_filebuf<char>(stdin)); } } cq_start __attribute__((init_priority(101)));
}
bool std::ios_base::sync_with_stdio(bool) { return true; }
extern "C" {
time_t time(time_t* p) noexcept { if (p) *p = cq_t0; return cq_t0; }
int clock_gettime(clockid_t, timespec* t) noexcept { cq_ns += 1000; t->tv_sec = cq_t0 + cq_ns / 1000000000; t->tv_nsec = cq_ns % 1000000000; return 0; }
int nanosleep(const timespec*, timespec*) { return 0; }
int clock_nanosleep(clockid_t, int, const timespec*, timespec*) { return 0; }
int usleep(useconds_t) { return 0; }
unsigned sleep(unsigned) { return 0; }
unsigned cq_random(void*) asm("_ZNSt13random_device9_M_getvalEv");
unsigned cq_random(void*) { static unsigned x = (unsigned)cq_t0; x = x * 1664525u + 1013904223u; return x; }
}
`;

export interface SessionPart {
  /** ut = programmets utskrift, in = det användaren svarade. */
  kind: 'ut' | 'in';
  text: string;
}

/** Läser programmet från tangentbordet? */
export function readsInput(code: string, files: SourceFile[] = []): boolean {
  return [code, ...files.map((f) => f.code)].some((c) => /\b(?:cin|scanf|getchar|fgets)\b/.test(stripForChecks(c)));
}

export function sessionStdin(time: number, ended: boolean, answers: string[]): string {
  return `${time} ${ended ? 1 : 0}\n${answers.map((a) => a.replace(/[\r\n]+/g, ' ') + '\n').join('')}`;
}

export function parseSession(stdout: string, answers: string[]): { parts: SessionPart[]; waiting: boolean } {
  const parts: SessionPart[] = [];
  let waiting = false;
  // eslint-disable-next-line no-control-regex
  const re = /\x02cq([IW])(\d+)\x03/g;
  let at = 0;
  for (let m = re.exec(stdout); m; m = re.exec(stdout)) {
    if (m.index > at) parts.push({ kind: 'ut', text: stdout.slice(at, m.index) });
    at = m.index + m[0].length;
    if (m[1] === 'W') {
      waiting = true;
      break;
    }
    parts.push({ kind: 'in', text: answers[Number(m[2])] ?? '' });
  }
  if (!waiting && at < stdout.length) parts.push({ kind: 'ut', text: stdout.slice(at) });
  return { parts, waiting };
}

export interface Choice {
  value: string;
  label: string;
}

const LINE = /^\s*[[(]?([A-Za-z]|\d{1,2})(?:[\])]|[.:](?=\s)|\s*[=–-](?=\s))\s*(\S.*?)\s*$/;
const INLINE = /(?:^|[\s,(])[[(]?([A-Za-z]|\d{1,2})(?:[\])]|\s*=)\s*([^\s,()=][^,()=]*?)(?=\s*(?:,|:|\)|$|\s{2,}|\s[[(]?(?:[A-Za-z]|\d{1,2})(?:[\])]|\s*=)))/g;

/** Svarsalternativen i den senaste frågan, om programmet skrev några. Annars en tom lista. */
export function choices(text: string): Choice[] {
  const unique = (list: Choice[]) => (list.length >= 2 && new Set(list.map((c) => c.value)).size === list.length ? list.slice(0, 12) : []);
  const lines = text.replace(/\s+$/, '').split('\n');
  const last = lines.at(-1) ?? '';
  // (A/B/C) eller j/n på frågeraden.
  const slash = /(?:^|[\s([])((?:[A-Za-z]|\d{1,2})(?:\s?\/\s?(?:[A-Za-z]|\d{1,2}))+)(?=[\s)\]:?]|$)/.exec(last);
  if (slash) return unique(slash[1].split('/').map((v) => ({ value: v.trim(), label: '' })));
  const inline = unique([...last.matchAll(INLINE)].map((m) => ({ value: m[1], label: m[2].trim() })));
  if (inline.length) return inline;
  // En lista med ett alternativ per rad, direkt före frågan.
  let end = lines.length - 1;
  if (!LINE.test(lines[end])) {
    end--;
    if (end >= 0 && !lines[end].trim() && /\bval\b|välj|svar|^\s*[>?:]/i.test(last)) end--;
  }
  const out: Choice[] = [];
  for (let i = end; i >= 0; i--) {
    const m = LINE.exec(lines[i]);
    if (!m) break;
    out.unshift({ value: m[1], label: m[2] });
  }
  return unique(out);
}
