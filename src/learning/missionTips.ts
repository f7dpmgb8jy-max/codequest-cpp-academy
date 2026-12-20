// Automatiska tips när ett uppdrag ger fel output. Reglerna jämför förväntad och faktisk
// output (och ibland koden som text). De är enkla mönster, ingen förståelse av programmet:
// tipsen formuleras därför som saker att kontrollera, inte som säkra diagnoser.
import { normalizeOutput, stripForChecks } from '../compiler/grading';

export interface DiffLine {
  n: number;
  expected: string | undefined;
  actual: string | undefined;
  same: boolean;
}

export function diffLines(expected: string, actual: string): DiffLine[] {
  const e = normalizeOutput(expected).split('\n');
  const a = normalizeOutput(actual).split('\n');
  if (normalizeOutput(actual) === '') a.length = 0;
  const out: DiffLine[] = [];
  for (let i = 0; i < Math.max(e.length, a.length); i++) {
    out.push({ n: i + 1, expected: e[i], actual: a[i], same: e[i] === a[i] });
  }
  return out;
}

const squash = (s: string) => s.replace(/\s+/g, '');
const words = (s: string) => s.replace(/\s+/g, ' ').trim();
const noPunct = (s: string) => s.replace(/[!.,:;?\-–]/g, '');
const numbers = (s: string) => (s.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
const withoutNumbers = (s: string) => s.replace(/-?\d+(?:\.\d+)?/g, '#');

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 3) return 99;
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

/** Returnerar tips (vanligast först) för en körning som inte gav förväntad output. */
export function outputTips(expected: string, actual: string, code: string, stdin = ''): string[] {
  const tips: string[] = [];
  const e = normalizeOutput(expected);
  const a = normalizeOutput(actual);
  const clean = stripForChecks(code);
  const eLines = e.split('\n');
  const aLines = a === '' ? [] : a.split('\n');

  if (a === '') {
    if (!/cout/.test(clean)) tips.push('Programmet skrev inget alls. Du behöver en rad med cout << ... för att något ska synas.');
    else tips.push('Programmet skrev inget. Ligger cout-raden inuti main, före return 0? Hamnar den kanske i en if eller loop som aldrig körs?');
    return tips;
  }

  if (e.toLowerCase() === a.toLowerCase()) {
    tips.push('Nästan! Det är bara stora och små bokstäver som skiljer. Datorn ser "Hej" och "hej" som olika.');
    return tips;
  }

  if (squash(e) === squash(a)) {
    if (aLines.length < eLines.length) {
      tips.push('Texten stämmer men flera rader hamnar på samma rad. Avsluta varje rad med << endl (eller "\\n").');
    } else if (aLines.length > eLines.length) {
      tips.push('Texten stämmer men den är uppdelad på för många rader. Kolla var du har endl.');
    } else {
      tips.push('Texten stämmer men mellanslagen skiljer sig. Kolla mellanslag inom citattecknen, t.ex. "HP: " med ett mellanslag efter kolon.');
    }
    return tips;
  }

  if (words(e) === words(a)) {
    tips.push('Samma ord men olika radbrytningar eller mellanslag. Jämför rad för rad med förväntad output.');
    return tips;
  }

  if (noPunct(squash(e)) === noPunct(squash(a))) {
    tips.push('Kolla skiljetecknen (! . , : ?). De måste stämma exakt.');
    return tips;
  }

  // Rader i fel ordning
  if (aLines.length === eLines.length && [...aLines].sort().join('\n') === [...eLines].sort().join('\n')) {
    tips.push('Alla rader finns men i fel ordning. Programmet körs uppifrån och ned – flytta raderna.');
    return tips;
  }

  // Texten stämmer men talen skiljer sig: logik- eller beräkningsfel
  if (withoutNumbers(e) === withoutNumbers(a)) {
    const en = numbers(e);
    const an = numbers(a);
    const offByOne = en.length === an.length && en.some((x, i) => Math.abs(x - an[i]) === 1);
    const sameCount = en.length === an.length;
    if (offByOne) tips.push('Ett tal är fel med exakt 1. Vanligt i loopar: kolla < mot <= och vilket värde du börjar på.');
    if (sameCount) tips.push('Texten är rätt men ett eller flera tal skiljer sig. Det är en beräkning eller ett villkor som blir fel. Gå igenom koden rad för rad' + (stdin.trim() ? ` med inmatningen ${stdin.trim().replace(/\n/g, ', ')}.` : '.'));
    if (/\/\s*\d/.test(clean) && en.some((x) => !Number.isInteger(x)) !== an.some((x) => !Number.isInteger(x))) {
      tips.push('Division mellan två heltal (int / int) kastar bort decimalerna. 7 / 2 blir 3.');
    }
    if (tips.length) return tips;
  }

  // Rader som saknas eller är extra
  if (aLines.length < eLines.length) {
    const missing = eLines.filter((l) => !aLines.includes(l));
    if (aLines.every((l) => eLines.includes(l)) && missing.length) {
      tips.push(`Början stämmer men ${missing.length === 1 ? 'en rad saknas' : missing.length + ' rader saknas'}: "${missing[0]}"${missing.length > 1 ? ' …' : ''}`);
      if (/\b(while|for)\b/.test(clean)) tips.push('Saknas rader från en loop? Kontrollera loopvillkoret – den kanske slutar ett varv för tidigt.');
    } else {
      tips.push(`Förväntat ${eLines.length} rader men programmet skrev ${aLines.length}.`);
    }
  } else if (aLines.length > eLines.length) {
    const extra = aLines.filter((l) => !eLines.includes(l));
    if (aLines.length > eLines.length * 3 && /\b(while|for)\b/.test(clean)) {
      tips.push('Programmet skriver mycket mer än väntat. Kör en loop för många varv? Kontrollera villkoret och att variabeln ändras i loopen.');
    } else if (extra.length) {
      tips.push(`Programmet skriver en rad för mycket: "${extra[0]}". Kanske skrivs den i fel gren av en if, eller en gång för mycket i en loop.`);
    } else {
      tips.push(`Förväntat ${eLines.length} rader men programmet skrev ${aLines.length}.`);
    }
  }

  // En rad som är nästan rätt (stavfel)
  for (let i = 0; i < Math.min(eLines.length, aLines.length); i++) {
    if (eLines[i] !== aLines[i]) {
      const d = editDistance(eLines[i], aLines[i]);
      if (d > 0 && d <= 2) {
        tips.push(`Rad ${i + 1} är nästan rätt – jämför tecken för tecken: förväntat "${eLines[i]}", fick "${aLines[i]}".`);
      }
      break;
    }
  }

  if (/if\s*\([^)]*[^=!<>]=[^=][^)]*\)/.test(clean)) {
    tips.push('Ett villkor använder = (tilldelning). För att jämföra används ==.');
  }
  if (/if\s*\([^)]*\)\s*;/.test(clean)) {
    tips.push('Det står ett semikolon direkt efter if (...). Då gäller villkoret ingenting – ta bort semikolonet.');
  }

  if (!tips.length) tips.push('Jämför din output med den förväntade rad för rad. Markerade rader skiljer sig.');
  return tips;
}

/** Uppdragsspecifika tips: mönster som matchar koden (utan kommentarer och strängar … utom om mönstret gäller text). */
export function matchTips(code: string, tips: { match: string; text: string }[] = []): string[] {
  return tips.filter((t) => new RegExp(t.match, 'm').test(code)).map((t) => t.text);
}
