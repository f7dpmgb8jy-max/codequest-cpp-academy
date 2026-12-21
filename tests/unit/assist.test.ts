import { describe, expect, test } from 'vitest';
import { alternatives } from '../../src/intel/alternatives';
import { search } from '../../src/intel/retrieve';
import { metrics, review, testIdeas } from '../../src/intel/review';
import { analyzeUnreal } from '../../src/intel/unrealCode';
import { MODULES } from '../../src/content';
import { UNREAL_TASKS } from '../../src/content/unreal';
import type { RunResult } from '../../src/compiler';

const body = (b: string) => `#include <iostream>\nusing namespace std;\nint main() {\n${b}\n}`;
const ok: RunResult = { phase: 'run', diagnostics: [], compilerOutput: '', stdout: '1', stderr: '', exitCode: 0, killed: false, truncated: false, backend: 'x', durationMs: 1 };

describe('sökning i lektionerna', () => {
  test.each([
    ['vad gör break i en loop', /break/i],
    ['skillnaden mellan = och ==', /jämför|==/i],
    ['hur fungerar pekare och nullptr', /pekar/i],
    ['DeltaTime i Tick', /tick|actor|delta/i],
    ['lägga till i en lista med push_back', /vector/i],
  ])('%s', (q, re) => expect(search(q).map((p) => p.title).join(' | ')).toMatch(re));
  test('nonsens ger inga träffar', () => expect(search('zzz qqq')).toEqual([]));
});

describe('granskningsrapport', () => {
  test('säger aldrig att okompilerad kod fungerar', () => {
    const r = review(body('return 0;'), null, 'pedagogisk', () => 0);
    expect(r.compiled).toBeNull();
    expect(r.compileText).toMatch(/inte kompilerats/);
  });
  test('skiljer på fel, risk och förbättring', () => {
    const r = review(body('int q = 5;\nint hp = 1;\nif (hp = 3) { cout << q; }'), ok, 'pedagogisk', () => 0);
    expect(r.errors.map((e) => e.rule)).toContain('tilldelning');
    expect(r.improvements.map((e) => e.rule)).toContain('kort-namn');
    expect(r.next).toBe('jamforelse');
    expect(review(body('int q = 5;'), ok, 'snabb', () => 0).improvements).toEqual([]);
  });
  test('begrepp märks efter vad användaren kan', () => {
    const r = review(body('while (true) { break; }'), ok, 'pedagogisk', (t) => (t === 'while' ? 4 : 0));
    expect(r.concepts.find((c) => c.id === 'while')?.state).toBe('saker');
    expect(r.concepts.find((c) => c.id === 'break')?.state).toBe('ny');
  });
  test('testförslag: gränsvärden och ogiltiga val', () => {
    expect(testIdeas(body('int alder; cin >> alder;\nif (alder >= 18) { }')).map((t) => t.stdin)).toEqual(['17', '18', '19']);
    const t = testIdeas(body("char v; cin >> v;\nif (v == 'a') { } else if (v == 'f') { }"));
    expect(t.some((x) => x.stdin && !['a', 'f'].includes(x.stdin))).toBe(true);
    expect(testIdeas(body('cout << 1;'))).toEqual([]);
  });
  test('mått räknar vägar', () => expect(metrics(body('if (a && b) { } while (c) { }')).find((m) => m.name.startsWith('Flest'))?.value).toMatch(/^4 \(main/));
});

describe('alternativa lösningar', () => {
  test('for blir while', () => {
    const a = alternatives(body('    for (int i = 0; i < 3; i++) {\n        cout << i;\n    }'));
    expect(a[0].code).toContain('    int i = 0;\n    while (i < 3) {\n        cout << i;\n        i++;\n    }');
  });
  test('for med continue skrivs inte om (steget skulle hoppas över)', () => expect(alternatives(body('for (int i = 0; i < 3; i++) {\n if (i == 1) { continue; }\n}'))).toEqual([]));
  test('if-kedja blir switch, men inte med < eller olika variabler', () => {
    const c = "if (v == 'a') {\n    cout << 1;\n} else if (v == 'b') {\n    cout << 2;\n} else {\n    cout << 3;\n}";
    expect(alternatives(body(c))[0].code).toMatch(/switch \(v\) \{[\s\S]*case 'a'[\s\S]*break;[\s\S]*default/);
    expect(alternatives(body(c.replace("v == 'b'", "v < 'b'")))).toEqual([]);
    expect(alternatives(body(c.replace("v == 'b'", "w == 'b'")))).toEqual([]);
  });
  test('hp = hp - 5 kortas', () => expect(alternatives(body('hp = hp - 5;\nn = n + 1;'))[0].code).toContain('hp -= 5;\nn++;'));
});

describe('Unreal-läget', () => {
  const good = `#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Enemy.generated.h"

UCLASS()
class MYGAME_API AEnemy : public AActor
{
	GENERATED_BODY()
public:
	UPROPERTY(EditAnywhere)
	UStaticMeshComponent* Mesh;
	virtual void Tick(float DeltaTime) override;
};`;
  test('riktig kod ger förklaringar men inga anmärkningar', () => {
    const a = analyzeUnreal(good);
    expect(a.findings).toEqual([]);
    expect(a.terms.map((t) => t.id)).toEqual(expect.arrayContaining(['UCLASS()', 'GENERATED_BODY()', 'UPROPERTY()', 'AActor', 'Tick', 'DeltaTime']));
  });
  test.each([
    ['GENERATED_BODY', good.replace('\tGENERATED_BODY()\n', '')],
    ['ska stå sist', good.replace('#include "Enemy.generated.h"', '#include "Enemy.generated.h"\n#include "Other.h"')],
    ['börja på A', good.replace('AEnemy :', 'Enemy :')],
    ['UPROPERTY', good.replace('\tUPROPERTY(EditAnywhere)\n', '')],
    ['Super::BeginPlay', 'void AEnemy::BeginPlay()\n{\n\tHealth = 5;\n}'],
    ['bildfrekvensen', 'void AEnemy::Tick(float DeltaTime)\n{\n\tSuper::Tick(DeltaTime);\n\tAddActorWorldOffset(FVector(1, 0, 0));\n}'],
    ['cout', 'void AEnemy::Hit()\n{\n\tcout << "au";\n}'],
    ['Cast', 'void A::B()\n{\n\tCast<AEnemy>(Other)->Hit();\n}'],
  ])('hittar: %s', (want, code) => expect(analyzeUnreal(code).findings.map((f) => f.title).join(' | ')).toContain(want));
  test('appens egna Unreal-exempel ger inga felaktiga anmärkningar', () => {
    const bad = [...UNREAL_TASKS.map((t) => [t.id, t.example ?? ''] as const), ...MODULES.filter((m) => ['unreal', 'actors', 'unrealpraktik'].includes(m.topic)).flatMap((m) => m.lessons.flatMap((l) => [...l.body.matchAll(/```cpp\n([\s\S]*?)```/g)].map((x) => [l.id, x[1]] as const)))]
      .flatMap(([id, c]) => (/\bint main\b/.test(c) ? [] : analyzeUnreal(c).findings.filter((f) => f.severity === 'fel').map((f) => `${id}: ${f.title}`)));
    expect(bad).toEqual([]);
  });
});
