// Programmeringsbegrepp som kan kännas igen i ett syntaxträd, kopplade till ämnen i kursen.
import type { Topic } from '../content/types';
import { ancestor, child, walk, type Source } from './ast';

export interface Concept {
  id: string;
  label: string;
  topic: Topic;
  /** En mening som räcker för att läsa koden. */
  short: string;
}

const C = (id: string, label: string, topic: Topic, short: string): Concept => ({ id, label, topic, short });

export const CONCEPTS: Concept[] = [
  C('int', 'int', 'variabler', 'Ett heltal, till exempel 5 eller -12.'),
  C('double', 'double / float', 'variabler', 'Ett tal med decimaler.'),
  C('bool', 'bool', 'variabler', 'Sant eller falskt.'),
  C('char', 'char', 'char', "Ett enda tecken, skrivs med enkla citattecken: 'a'."),
  C('string', 'string', 'strings', 'Text, skrivs med dubbla citattecken: "Hej".'),
  C('const', 'const', 'variabler', 'Ett värde som inte får ändras.'),
  C('auto', 'auto', 'modern', 'Kompilatorn räknar själv ut datatypen.'),
  C('cout', 'cout', 'io', 'Skriver ut. Pilarna << pekar mot cout.'),
  C('cin', 'cin', 'io', 'Läser in från tangentbordet. Pilarna >> pekar mot variabeln.'),
  C('if', 'if', 'ifelse', 'Kör ett block bara om villkoret är sant.'),
  C('else', 'else', 'ifelse', 'Körs när if-villkoret var falskt.'),
  C('logik', '&& || !', 'logik', '&& kräver båda, || räcker med en, ! vänder på svaret.'),
  C('switch', 'switch', 'switch', 'Väljer gren efter ett exakt värde.'),
  C('while', 'while', 'while', 'Upprepar blocket så länge villkoret är sant.'),
  C('do-while', 'do-while', 'while', 'Som while, men blocket körs alltid minst en gång.'),
  C('for', 'for', 'for', 'Loop med start, villkor och steg på samma rad.'),
  C('range-for', 'for (x : lista)', 'vectors', 'Går igenom varje element i en lista.'),
  C('break', 'break', 'break', 'Lämnar den innersta loopen eller switchen direkt.'),
  C('continue', 'continue', 'break', 'Hoppar till nästa varv i loopen.'),
  C('funktion', 'egna funktioner', 'funktioner', 'Kod med ett namn som kan anropas flera gånger.'),
  C('return', 'return-värde', 'funktioner', 'Skickar tillbaka ett värde från funktionen.'),
  C('referens', 'referensparameter &', 'pekare', 'Funktionen arbetar med originalet, inte en kopia.'),
  C('array', 'array', 'arrays', 'Ett fast antal värden i rad. Index börjar på 0.'),
  C('vector', 'vector', 'vectors', 'En lista som kan växa.'),
  C('struct', 'struct', 'structs', 'Flera värden som hör ihop, under ett namn.'),
  C('enum', 'enum', 'switch', 'Egna namn på en fast uppsättning val.'),
  C('class', 'class', 'klasser', 'Data och funktioner tillsammans, med skyddade delar.'),
  C('konstruktor', 'konstruktor', 'inkapsling', 'Körs när ett objekt skapas och ger det startvärden.'),
  C('arv', 'arv', 'arv', 'En klass bygger vidare på en annan.'),
  C('virtual', 'virtual / override', 'arv', 'En funktion som underklassen får byta ut.'),
  C('pekare', 'pekare *', 'pekare', 'En variabel som innehåller en adress.'),
  C('smart', 'smarta pekare', 'modern', 'Pekare som städar upp minnet själva.'),
  C('lambda', 'lambda', 'modern', 'En liten funktion skriven på plats.'),
  C('template', 'template', 'modern', 'Kod som fungerar för flera datatyper.'),
  C('undantag', 'try / catch', 'modern', 'Fångar fel medan programmet kör.'),
  C('map', 'map', 'modern', 'Slår upp ett värde med en nyckel.'),
];

const byId = new Map(CONCEPTS.map((c) => [c.id, c]));
export const findConcept = (id: string) => byId.get(id);

export interface UsedConcept extends Concept {
  line: number;
}

export function usedConcepts(src: Source): UsedConcept[] {
  const found = new Map<string, number>();
  const add = (id: string, pos: number) => {
    if (!found.has(id)) found.set(id, src.line(pos));
  };
  walk(src.root, (n) => {
    switch (n.name) {
      case 'PrimitiveType': {
        const t = src.text(n);
        if (t === 'int' && functionReturnOfMain(src, n)) break;
        add(t === 'float' ? 'double' : t, n.from);
        break;
      }
      case 'TypeIdentifier':
      case 'Identifier':
      case 'ScopedIdentifier': {
        const t = src.text(n).replace(/^std::/, '');
        if (['string', 'cout', 'cin', 'vector', 'map'].includes(t)) add(t, n.from);
        if (t === 'unordered_map') add('map', n.from);
        if (t === 'unique_ptr' || t === 'shared_ptr') add('smart', n.from);
        break;
      }
      case 'const': add('const', n.from); break;
      case 'auto': add('auto', n.from); break;
      case 'IfStatement': add('if', n.from); break;
      case 'else': add('else', n.from); break;
      case 'LogicOp': add('logik', n.from); break;
      case 'SwitchStatement': add('switch', n.from); break;
      case 'WhileStatement': add('while', n.from); break;
      case 'DoStatement': add('do-while', n.from); break;
      case 'ForStatement': add('for', n.from); break;
      case 'ForRangeLoop': add('range-for', n.from); break;
      case 'BreakStatement': if (ancestor(n, 'SwitchStatement', 'WhileStatement', 'ForStatement', 'ForRangeLoop', 'DoStatement')?.name !== 'SwitchStatement') add('break', n.from); break;
      case 'ContinueStatement': add('continue', n.from); break;
      case 'ArrayDeclarator': add('array', n.from); break;
      case 'StructSpecifier': add('struct', n.from); break;
      case 'EnumSpecifier': add('enum', n.from); break;
      case 'ClassSpecifier': add('class', n.from); break;
      case 'FieldInitializerList': add('konstruktor', n.from); break;
      case 'BaseClassClause': add('arv', n.from); break;
      case 'virtual':
      case 'VirtualSpecifier': add('virtual', n.from); break;
      case 'PointerDeclarator': add('pekare', n.from); break;
      case 'ReferenceDeclarator': if (n.parent?.name === 'ParameterDeclaration') add('referens', n.from); break;
      case 'LambdaExpression': add('lambda', n.from); break;
      case 'TemplateDeclaration': add('template', n.from); break;
      case 'TryStatement': add('undantag', n.from); break;
      case 'FunctionDefinition': {
        const head = src.code.slice(n.from, child(n, 'CompoundStatement')?.from ?? n.to);
        if (!/\bmain\s*\(/.test(head)) {
          add('funktion', n.from);
          if (!/^\s*void\b/.test(head) && /\breturn\s+[^;]/.test(src.text(n))) add('return', n.from);
        }
        break;
      }
      case 'UnaryExpression': if (src.text(n).startsWith('!')) add('logik', n.from); break;
    }
  });
  return [...found].filter(([id]) => byId.has(id)).map(([id, line]) => ({ ...byId.get(id)!, line }));
}

function functionReturnOfMain(src: Source, n: { from: number; to: number }) {
  return /^\s+main\s*\(/.test(src.code.slice(n.to, n.to + 20));
}
