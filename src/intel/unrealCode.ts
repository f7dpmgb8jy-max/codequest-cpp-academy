// Unreal-läget: känner igen makron, typer och livscykelfunktioner i inklistrad Unreal-kod och
// kontrollerar vanliga misstag. Koden kan inte kompileras i appen. Det kräver Unreal Engine.
import type { Topic } from '../content/types';
import { parse, findAll } from './ast';

export interface UnrealTerm {
  id: string;
  re: RegExp;
  what: string;
  plain: string;
  topic: Topic;
}

const T = (id: string, re: RegExp, what: string, plain: string, topic: Topic): UnrealTerm => ({ id, re, what, plain, topic });

export const UNREAL_TERMS: UnrealTerm[] = [
  T('UCLASS()', /\bUCLASS\s*\(/, 'Säger till Unreal att klassen ska synas i editorn och i Blueprint.', 'Finns inte i vanlig C++. Unreals verktyg läser makrot före kompileringen.', 'unreal'),
  T('USTRUCT()', /\bUSTRUCT\s*\(/, 'Som UCLASS, för en struct med data. Namnet börjar på F.', 'En vanlig struct, men Unreal kan visa och spara den.', 'unreal'),
  T('UENUM()', /\bUENUM\s*\(/, 'Gör en enum synlig i editorn och Blueprint. Namnet börjar på E.', 'En vanlig enum class.', 'unreal'),
  T('GENERATED_BODY()', /\bGENERATED_BODY\s*\(/, 'Platsen där Unreal lägger in sin egen kod. Måste stå först i klassen.', 'Finns inte i vanlig C++.', 'unreal'),
  T('UPROPERTY()', /\bUPROPERTY\s*\(/, 'Visar variabeln i editorn och låter skräpsamlaren hålla reda på den.', 'En vanlig medlemsvariabel. Utan makrot kan ett UObject försvinna medan pekaren finns kvar.', 'unreal'),
  T('UFUNCTION()', /\bUFUNCTION\s*\(/, 'Gör funktionen känd för Unreal, till exempel för Blueprint, input och kollisioner.', 'En vanlig medlemsfunktion.', 'unreal'),
  T('AActor', /\bAActor\b/, 'Allt som kan placeras i en nivå.', 'En basklass som du ärver från, precis som class Boss : public Enemy.', 'actors'),
  T('ACharacter', /\bACharacter\b/, 'En Pawn med kropp, kollision och färdig gång- och hoppfysik.', 'Arv i flera steg: AActor, APawn, ACharacter.', 'actors'),
  T('APawn', /\bAPawn\b/, 'En Actor som en spelare eller AI kan styra.', 'Ärver från AActor.', 'actors'),
  T('UActorComponent', /\bUActorComponent\b/, 'En återanvändbar del som sätts på en Actor, till exempel hälsa.', 'Komposition: objektet har en del, i stället för att vara en sort.', 'actors'),
  T('FVector', /\bFVector\b/, 'Tre tal: X, Y och Z. Används för plats, riktning och storlek.', 'Som en struct med tre double.', 'matte'),
  T('FRotator', /\bFRotator\b/, 'Rotation i grader: Pitch, Yaw och Roll.', 'Som en struct med tre double.', 'matte'),
  T('FString', /\bFString\b/, 'Unreals text som går att ändra. Skrivs TEXT("Hej").', 'Motsvarar string.', 'unreal'),
  T('TArray', /\bTArray\s*</, 'Unreals lista. Add, Num och RemoveAt.', 'Motsvarar vector: push_back, size och erase.', 'unreal'),
  T('BeginPlay', /\bBeginPlay\s*\(/, 'Körs en gång när Actorn börjar finnas i spelet.', 'Du anropar den inte själv. Motorn gör det.', 'actors'),
  T('Tick', /\bTick\s*\(/, 'Körs en gång per bild.', 'Som innehållet i en spelloop, while (spelet körs).', 'actors'),
  T('DeltaTime', /\bDelta(Time|Seconds)\b/, 'Sekunder sedan förra bilden. Gånger farten blir rörelsen lika snabb på alla datorer.', 'En vanlig float.', 'actors'),
  T('Super::', /\bSuper::/, 'Kör basklassens version av funktionen.', 'I vanlig C++ skriver du basklassens namn: Enemy::hit().', 'actors'),
  T('CreateDefaultSubobject', /\bCreateDefaultSubobject\s*</, 'Skapar en komponent i konstruktorn.', 'I stället för new. Unreal äger och städar objektet.', 'actors'),
  T('UE_LOG', /\bUE_LOG\s*\(/, 'Skriver i loggen.', 'Motsvarar cout.', 'unreal'),
  T('Enhanced Input', /\b(UInputAction|UInputMappingContext|UEnhancedInputComponent|FInputActionValue)\b/, 'Unreals inmatningssystem: en Action är vad spelaren vill göra, en Mapping Context säger vilken knapp.', 'I stället för cin. Du registrerar en funktion som anropas när knappen trycks.', 'unrealpraktik'),
  T('Cast<>', /\bCast\s*<\w+>\s*\(/, 'Frågar om objektet är av en viss typ. Ger nullptr om det inte är det.', 'Liknar dynamic_cast. Kontrollera alltid svaret med if.', 'pekare'),
  T('TObjectPtr', /\bTObjectPtr\s*</, 'Unreal 5:s sätt att skriva en pekare i en UPROPERTY.', 'Används som en vanlig pekare.', 'unreal'),
];

export interface UnrealFinding {
  severity: 'fel' | 'risk';
  line: number;
  title: string;
  text: string;
}

export interface UnrealAnalysis {
  terms: (UnrealTerm & { line: number })[];
  findings: UnrealFinding[];
}

export function analyzeUnreal(code: string): UnrealAnalysis {
  const lineAt = (i: number) => code.slice(0, i).split('\n').length;
  // Kommentarer och texter blankas men behåller sin längd, så att radnumren stämmer.
  const clean = code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"/g, (m) => (m.startsWith('"') ? m : m.replace(/[^\n]/g, ' ')));
  const terms = UNREAL_TERMS.flatMap((t) => {
    const m = t.re.exec(clean);
    return m ? [{ ...t, line: lineAt(m.index) }] : [];
  }).sort((a, b) => a.line - b.line);
  const findings: UnrealFinding[] = [];
  const add = (severity: UnrealFinding['severity'], at: number, title: string, text: string) => findings.push({ severity, line: lineAt(at), title, text });

  for (const m of clean.matchAll(/\bU(CLASS|STRUCT)\s*\([^)]*\)\s*(?:class|struct)\s+(?:\w+_API\s+)?(\w+)[^;{]*\{/g)) {
    const at = m.index + m[0].length;
    const body = clean.slice(at, at + 200).trimStart();
    if (!/^(GENERATED_BODY|GENERATED_UCLASS_BODY|GENERATED_USTRUCT_BODY)\s*\(/.test(body)) add('fel', m.index, 'GENERATED_BODY() saknas', `Första raden i ${m[2]} ska vara GENERATED_BODY(). Utan den kompilerar inte klassen.`);
    const base = m[0].match(/:\s*public\s+(\w+)/)?.[1] ?? '';
    const want = m[1] === 'STRUCT' ? 'F' : /^A[A-Z]/.test(base) ? 'A' : /^U[A-Z]/.test(base) ? 'U' : '';
    if (want && !m[2].startsWith(want)) add('fel', m.index, `Namnet ska börja på ${want}`, `${m[2]} ${m[1] === 'STRUCT' ? 'är en USTRUCT' : `ärver från ${base}`}. Unreals verktyg kräver prefixet ${want}.`);
  }
  const incs = [...clean.matchAll(/^\s*#include\s+["<]([^">]+)[">]/gm)];
  const gen = incs.findIndex((i) => i[1].endsWith('.generated.h'));
  if (gen >= 0 && gen < incs.length - 1) add('fel', incs[gen].index, '.generated.h ska stå sist', `${incs[gen][1]} måste vara den sista #include-raden i filen.`);
  if (gen < 0 && /\bGENERATED_BODY\s*\(/.test(clean)) add('fel', clean.search(/\bGENERATED_BODY\s*\(/), '.generated.h saknas', 'En fil med UCLASS eller USTRUCT måste avsluta sina #include-rader med KlassensNamn.generated.h.');
  for (const m of clean.matchAll(/\bvoid\s+\w+::(BeginPlay|Tick|EndPlay|SetupPlayerInputComponent)\s*\([^)]*\)\s*\{/g)) {
    const rest = clean.slice(m.index + m[0].length);
    if (!new RegExp(`\\bSuper::${m[1]}\\s*\\(`).test(rest.slice(0, rest.search(/^\}/m) < 0 ? undefined : rest.search(/^\}/m)))) add('fel', m.index, `Super::${m[1]}() saknas`, `Basklassens ${m[1]} körs inte. Då slutar delar av Unreals egen logik att fungera.`);
  }
  for (const m of clean.matchAll(/::Tick\s*\(\s*float\s+(\w+)\s*\)\s*\{/g)) {
    const body = clean.slice(m.index + m[0].length);
    const end = body.search(/^\}/m);
    const t = (end < 0 ? body : body.slice(0, end)).replace(/Super::Tick\s*\([^)]*\);?/, '');
    if (/AddActor(World|Local)Offset|SetActorLocation|AddActor\w*Rotation/.test(t) && !t.includes(m[1])) add('risk', m.index, 'Rörelsen beror på bildfrekvensen', `Något flyttas i Tick utan ${m[1]}. Spelet går då olika fort på olika datorer.`);
    if (/\b(GetAllActorsOfClass|LoadObject|SpawnActor)\b/.test(t)) add('risk', m.index, 'Tungt arbete varje bild', 'Sökning eller skapande i Tick körs kanske 60 gånger per sekund. Gör det i BeginPlay eller vid en händelse.');
  }
  if (/::Tick\s*\(/.test(clean) && /::(A\w+)\s*\(\s*\)/.test(clean) && !/bCanEverTick\s*=\s*true/.test(clean)) add('risk', clean.search(/::Tick\s*\(/), 'Tick är kanske avstängd', 'Sätt PrimaryActorTick.bCanEverTick = true; i konstruktorn, annars anropas Tick aldrig.');
  for (const m of clean.matchAll(/(^|\n)([ \t]*)((?:class\s+)?[UA][A-Z]\w+\s*\*\s*\w+(?:\s*=\s*nullptr)?\s*;)/g)) {
    const at = m.index + m[1].length;
    const above = clean.slice(0, at).trimEnd().split('\n').at(-1) ?? '';
    const depthClass = /\bclass\b[^;{]*\{(?:[^{}]|\{[^{}]*\})*$/.test(clean.slice(0, at));
    if (depthClass && !/\bUPROPERTY\s*\(/.test(above)) add('risk', at, 'Pekaren saknar UPROPERTY()', `${m[3]} Unreals skräpsamlare ser inte pekaren. Objektet kan tas bort medan du fortfarande använder det.`);
  }
  for (const [re, title, text] of [
    [/\bcout\s*<</, 'cout syns inte i Unreal', 'Använd UE_LOG(LogTemp, Display, TEXT("...")); och läs svaret i Output Log.'],
    [/\bcin\s*>>/, 'cin fungerar inte i Unreal', 'Ett spel väntar inte på text. Använd Enhanced Input.'],
    [/\bstd::(string|vector)\b/, 'Använd Unreals egna typer', 'FString och TArray fungerar med UPROPERTY, Blueprint och editorn. Det gör inte std::string och std::vector.'],
    [/\bint\s+main\s*\(/, 'main() finns inte i Unreal', 'Motorn startar programmet. Din kod börjar i BeginPlay.'],
    [/\bnew\s+[AU][A-Z]\w+/, 'Skapa inte Unreal-objekt med new', 'Använd SpawnActor för Actors, NewObject för andra objekt och CreateDefaultSubobject för komponenter i konstruktorn.'],
  ] as const) {
    const i = clean.search(re);
    if (i >= 0) add('fel', i, title, text);
  }
  for (const m of clean.matchAll(/\bCast\s*<\w+>\s*\([^;]*\)\s*->/g)) add('fel', m.index, 'Cast används utan kontroll', 'Cast ger nullptr när typen inte stämmer, och då kraschar spelet. Skriv if (AEnemy* E = Cast<AEnemy>(Other)) { ... }.');
  const src = parse(code);
  const open = findAll(src.root, '⚠').length;
  if (open > 3 && (code.match(/\{/g)?.length ?? 0) !== (code.match(/\}/g)?.length ?? 0)) add('fel', code.length - 1, 'Klamrarna går inte jämnt ut', 'Antalet { och } är olika.');
  return { terms, findings: findings.sort((a, b) => a.line - b.line) };
}
