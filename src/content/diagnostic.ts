// Kort diagnostest: 8 frågor, en per område, från cout till vector.
// Startkapitlet blir kapitlet för den första frågan du svarar fel på (eller "vet inte").
// Facit för varje fråga verifieras mot g++ i tests/cpp.
import { cpp } from './helpers';
import { MISSIONS } from './missions';

export interface DiagQuestion {
  /** Kapitel att börja i om frågan blir fel. */
  chapter: number;
  area: string;
  question: string;
  code: string;
  options: string[];
  answer: number;
  explain: string;
}

export const DIAGNOSTIC: DiagQuestion[] = [
  {
    chapter: 1,
    area: 'Utskrift',
    question: 'Vad skriver programmet ut?',
    code: cpp`
      cout << "Hej" << endl;
      cout << "då!";`,
    options: ['Hej\ndå!', 'Hej då!', 'Hejdå!', 'Hej endl då!'],
    answer: 0,
    explain: 'endl avslutar raden, så "då!" hamnar på en ny rad.',
  },
  {
    chapter: 2,
    area: 'Variabler',
    question: 'Vad skrivs ut?',
    code: cpp`
      int guld = 10;
      guld = guld + 5;
      guld = guld * 2;
      cout << guld << endl;`,
    options: ['30', '25', '20', '15'],
    answer: 0,
    explain: 'Raderna körs i ordning: 10 → 15 → 30.',
  },
  {
    chapter: 3,
    area: 'Räkning',
    question: 'Vad skrivs ut?',
    code: cpp`
      int a = 7;
      int b = 2;
      cout << a / b << " " << a % b << endl;`,
    options: ['3 1', '3.5 1', '3 0.5', '3.5 0'],
    answer: 0,
    explain: 'int / int ger ett heltal (3). % ger resten (1).',
  },
  {
    chapter: 4,
    area: 'if / else',
    question: 'Vad skrivs ut?',
    code: cpp`
      int hp = 40;
      if (hp > 50) {
          cout << "Stark" << endl;
      } else if (hp > 20) {
          cout << "Skadad" << endl;
      } else {
          cout << "Svag" << endl;
      }`,
    options: ['Stark', 'Skadad', 'Svag', 'Skadad\nSvag'],
    answer: 1,
    explain: 'Det första villkoret som är sant vinner: 40 > 20. Resten hoppas över.',
  },
  {
    chapter: 5,
    area: 'char och logik',
    question: 'Vad skrivs ut?',
    code: cpp`
      char val = 'B';
      if (val == 'a' || val == 'A') {
          cout << "Attack" << endl;
      } else if (val == 'b' || val == 'B') {
          cout << "Block" << endl;
      } else {
          cout << "Okänt" << endl;
      }`,
    options: ['Attack', 'Block', 'Okänt', 'Inget'],
    answer: 1,
    explain: '|| betyder "eller": val är \'B\', så det andra villkoret är sant.',
  },
  {
    chapter: 6,
    area: 'Loopar',
    question: 'Vad skrivs ut?',
    code: cpp`
      int i = 1;
      while (i <= 10) {
          if (i == 4) {
              break;
          }
          cout << i << " ";
          i++;
      }
      cout << endl;`,
    options: ['1 2 3', '1 2 3 4', '1 2 3 4 5 6 7 8 9 10', 'Loopen tar aldrig slut'],
    answer: 0,
    explain: 'När i blir 4 avbryter break loopen innan 4 skrivs ut.',
  },
  {
    chapter: 8,
    area: 'Funktioner',
    question: 'Vad skrivs ut?',
    code: cpp`
      #include <iostream>
      using namespace std;

      int dubbla(int x) {
          return x * 2;
      }

      int main() {
          int a = dubbla(3);
          cout << dubbla(a) + 1 << endl;
          return 0;
      }`,
    options: ['13', '7', '12', '14'],
    answer: 0,
    explain: 'dubbla(3) = 6, dubbla(6) = 12, plus 1 = 13.',
  },
  {
    chapter: 9,
    area: 'vector',
    question: 'Vad skrivs ut?',
    code: cpp`
      vector<int> v = {4, 8, 15};
      v.push_back(16);
      cout << v.size() << " " << v[1] << endl;`,
    options: ['4 8', '3 4', '4 4', '3 8'],
    answer: 0,
    explain: 'push_back lägger till ett fjärde tal. Index börjar på 0, så v[1] är 8.',
  },
];

/** Kapitel att börja i: första felet, annars sista kapitlet. */
export function diagnosticChapter(answers: (number | null)[]): number {
  for (let i = 0; i < DIAGNOSTIC.length; i++) {
    if (answers[i] !== DIAGNOSTIC[i].answer) return DIAGNOSTIC[i].chapter;
  }
  return 10;
}

export function firstMissionOfChapter(chapter: number): string {
  return (MISSIONS.find((m) => m.chapter === chapter) ?? MISSIONS[0]).id;
}
