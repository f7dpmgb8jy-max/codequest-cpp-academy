// Nivå 5: C++ i Unreal Engine. Unreal-kod kan inte köras i appen, så den förekommer bara i
// frågor som rättas utan kompilering (flerval, luckor och sortering utan output, granskning utan
// testfall). Övningar som körs är vanlig C++ som efterliknar Unreal-mönstret.
import type { Module } from '../types';
import { cpp, REQ } from '../helpers';
import { OOP } from './level3';
import m27a from '../lessons/m27-1.md?raw';
import m27b from '../lessons/m27-2.md?raw';
import m28a from '../lessons/m28-1.md?raw';
import m28b from '../lessons/m28-2.md?raw';
import m29a from '../lessons/m29-1.md?raw';
import m29b from '../lessons/m29-2.md?raw';

export const m27: Module = {
  id: 'm27',
  level: 5,
  number: 27,
  title: 'Unreal-klasser',
  topic: 'unreal',
  summary: 'Header och .cpp, UCLASS, GENERATED_BODY, prefix, UPROPERTY, UFUNCTION, Unreals typer och UE_LOG.',
  lessons: [
    { id: 'm27-l1', title: 'Från C++ till Unreal', minutes: 15, body: m27a },
    { id: 'm27-l2', title: 'UPROPERTY, UFUNCTION och Unreal-typer', minutes: 18, body: m27b },
  ],
  exercises: [
    {
      id: 'm27-e01',
      kind: 'mcq',
      topic: 'unreal',
      difficulty: 1,
      title: 'Prefixet A',
      goal: 'Känna igen Unreals namnregler.',
      prompt: 'Vad säger prefixet `A` i `AMyEnemy`?',
      options: ['Att klassen är abstrakt', 'Att klassen ärver från AActor och kan placeras i en nivå', 'Att klassen är en Blueprint', 'Att klassen är en komponent'],
      correct: [1],
    },
    {
      id: 'm27-e02',
      kind: 'mcq',
      topic: 'unreal',
      difficulty: 1,
      title: 'Prefix och typer',
      goal: 'Para ihop prefix med sorts typ.',
      prompt: 'Vilka påståenden stämmer?',
      options: ['`UStaticMeshComponent` ärver från UObject', '`FVector` är en vanlig struct-typ', '`TArray` är en mall (template)', '`bIsOpen` är en klass'],
      correct: [0, 1, 2],
      explanation: '`b` används för bool-variabler, inte för klasser.',
    },
    {
      id: 'm27-e03',
      kind: 'mcq',
      topic: 'unreal',
      difficulty: 2,
      title: 'generated.h',
      goal: 'Veta var den genererade headern ska stå.',
      prompt: 'Var ska `#include "MyActor.generated.h"` stå i `MyActor.h`?',
      options: ['Först, före alla andra includes', 'Sist bland includes', 'I MyActor.cpp', 'Var som helst'],
      correct: [1],
    },
    {
      id: 'm27-e04',
      kind: 'mcq',
      topic: 'unreal',
      also: ['arv'],
      difficulty: 2,
      title: 'Super::BeginPlay',
      goal: 'Koppla Super till det du lärt dig om arv.',
      prompt: 'Vad gör `Super::BeginPlay();` i början av `AMyActor::BeginPlay()`?',
      code: cpp`
        void AMyActor::BeginPlay()
        {
            Super::BeginPlay();
            UE_LOG(LogTemp, Warning, TEXT("Startar"));
        }`,
      options: [
        'Startar om spelet',
        'Anropar basklassens (AActor) BeginPlay, så att den också gör sitt jobb',
        'Skapar en ny Actor',
        'Gör så att BeginPlay körs varje bildruta',
      ],
      correct: [1],
      explanation: 'Samma som Unit::describe() i lektionen om polymorfism. Super är Unreals namn på basklassen.',
    },
    {
      id: 'm27-e05',
      kind: 'fill',
      topic: 'unreal',
      difficulty: 2,
      title: 'Klassens skelett',
      goal: 'Känna igen makrona i en Unreal-header.',
      prompt: 'Fyll i de saknade delarna i headern.',
      code: cpp`
        #pragma once

        #include "CoreMinimal.h"
        #include "GameFramework/Actor.h"
        #include "Door.generated.h"

        ___()
        class MYGAME_API ADoor : public AActor
        {
            ___()

        protected:
            virtual void BeginPlay() ___;
        };`,
      answers: [['UCLASS'], ['GENERATED_BODY'], ['override']],
    },
    {
      id: 'm27-e06',
      kind: 'mcq',
      topic: 'unreal',
      difficulty: 2,
      title: 'Från std till Unreal',
      goal: 'Översätta standardtyper till Unreals typer.',
      prompt: 'Hur skrivs `vector<int> loot; loot.push_back(5); loot.size()` i Unreal?',
      options: ['`TArray<int32> Loot; Loot.Add(5); Loot.Num()`', '`FArray<int> Loot; Loot.Push(5); Loot.Size()`', '`TVector<int32> Loot; Loot.Add(5); Loot.Count()`', '`vector<int32> Loot; Loot.Add(5); Loot.Num()`'],
      correct: [0],
    },
    {
      id: 'm27-e07',
      kind: 'mcq',
      topic: 'unreal',
      difficulty: 3,
      title: 'UE_LOG med text',
      goal: 'Skriva ut en FString med UE_LOG.',
      prompt: '`Name` är en `FString` och `Score` en `int32`. Vilken rad är rätt?',
      options: [
        '`UE_LOG(LogTemp, Warning, TEXT("%s: %d"), *Name, Score);`',
        '`UE_LOG(LogTemp, Warning, TEXT("%s: %d"), Name, Score);`',
        '`cout << Name << ": " << Score << endl;`',
        '`UE_LOG(Warning, "%s: %d", Name, Score);`',
      ],
      correct: [0],
      explanation: 'FString skrivs med %s och en * framför variabeln. Texten omges av TEXT().',
    },
    {
      id: 'm27-e08',
      kind: 'order',
      topic: 'unreal',
      difficulty: 3,
      title: 'Ordning i headern',
      goal: 'Ordna en Unreal-header rätt.',
      prompt: 'Sortera raderna i `Coin.h` i rätt ordning.',
      lines: [
        '#pragma once',
        '#include "CoreMinimal.h"',
        '#include "GameFramework/Actor.h"',
        '#include "Coin.generated.h"',
        'UCLASS()',
        'class MYGAME_API ACoin : public AActor {',
        'GENERATED_BODY()',
        'public:',
        'ACoin();',
        'UPROPERTY(EditAnywhere, Category = "Coin")',
        'int32 Value = 1;',
        '};',
      ],
      alternatives: [[0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 8, 11]],
    },
    {
      id: 'm27-e09',
      kind: 'predict',
      topic: 'unreal',
      also: ['klasser'],
      difficulty: 2,
      title: 'Standardvärden som i editorn',
      goal: 'Förstå standardvärden i en klass, som UPROPERTY-värden i Unreal.',
      prompt: 'I Unreal kan du ändra `Points` på varje placerad pickup i editorn. Här är samma idé i vanlig C++. Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        using namespace std;

        class Pickup {
        public:
            int points = 10;     // som UPROPERTY(EditAnywhere) int32 Points = 10;
            bool collected = false;
            int collect() {
                if (collected) {
                    return 0;
                }
                collected = true;
                return points;
            }
        };

        int main() {
            Pickup a;
            Pickup b;
            b.points = 50;        // som att ändra värdet i Details-panelen
            int score = a.collect() + b.collect() + b.collect();
            cout << score << endl;
            return 0;
        }`,
      expected: '60',
    },
    {
      id: 'm27-e10',
      kind: 'review',
      topic: 'unreal',
      difficulty: 3,
      title: 'Granska: headern som inte bygger',
      goal: 'Hitta fel i en Unreal-header.',
      prompt: 'Granska headern. Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "Här är headern för en kista vars guld kan ändras i editorn."',
      code: cpp`
        #pragma once

        #include "CoreMinimal.h"
        #include "Chest.generated.h"
        #include "GameFramework/Actor.h"

        UCLASS()
        class MYGAME_API AChest : public AActor
        {
        public:
            AChest();

            int32 Gold = 100;
        };`,
      bugLines: [4, 10, 13],
      statements: [
        { text: 'Chest.generated.h måste vara den sista includen.', correct: true, why: 'Unreals byggverktyg kräver att den genererade headern står sist.' },
        { text: 'GENERATED_BODY() saknas i början av klassen.', correct: true, why: 'Utan den bygger inte en UCLASS.' },
        { text: 'Gold behöver UPROPERTY(EditAnywhere) för att kunna ändras i editorn.', correct: true, why: 'Utan UPROPERTY känner editorn inte till variabeln.' },
        { text: 'int32 måste bytas mot int.', correct: false, why: 'int32 är Unreals vanliga heltalstyp.' },
      ],
    },
    {
      id: 'm27-e11',
      kind: 'write',
      topic: 'unreal',
      also: ['klasser', 'inkapsling'],
      difficulty: 3,
      title: 'Kistan i vanlig C++',
      goal: 'Skriva klassmönstret som en Unreal-Actor använder, i vanlig C++.',
      prompt:
        'Skriv en klass `Chest` med ett publikt `int gold = 100` (som en UPROPERTY), en private `bool opened = false`, en funktion `void beginPlay()` som skriver `Kistan står redo` och en funktion `int open()` som ger guldet första gången och 0 sedan.\n\nI main: skapa en kista, läs ett guldvärde och sätt `gold` till det (som att ändra i editorn). Anropa beginPlay. Läs sedan antal försök N, anropa open N gånger och skriv `Fick: G` varje gång.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        // Skriv klassen Chest här

        int main() {

            return 0;
        }`,
      stdinHint: 't.ex. 250 2',
      tests: [
        { stdin: '250 2', expected: 'Kistan står redo\nFick: 250\nFick: 0' },
        { stdin: '5 1', expected: 'Kistan står redo\nFick: 5' },
      ],
      requires: [OOP.class, OOP.private, REQ.call('beginPlay'), REQ.call('open')],
      solution: cpp`
        #include <iostream>
        using namespace std;

        class Chest {
        public:
            int gold = 100;
            void beginPlay() {
                cout << "Kistan står redo" << endl;
            }
            int open() {
                if (opened) {
                    return 0;
                }
                opened = true;
                return gold;
            }

        private:
            bool opened = false;
        };

        int main() {
            Chest chest;
            cin >> chest.gold;
            chest.beginPlay();
            int n;
            cin >> n;
            for (int i = 0; i < n; i++) {
                cout << "Fick: " << chest.open() << endl;
            }
            return 0;
        }`,
      hints: ['Klassen: gold publik, opened private.', 'open: om opened redan är true, returnera 0. Annars sätt den och returnera gold.', 'I main: cin >> chest.gold; fungerar eftersom gold är publik.'],
    },
  ],
};

export const m28: Module = {
  id: 'm28',
  level: 5,
  number: 28,
  title: 'Actors och Components',
  topic: 'actors',
  summary: 'Actorns livsförlopp, BeginPlay, Tick och DeltaTime, komponenter och CreateDefaultSubobject.',
  lessons: [
    { id: 'm28-l1', title: 'Actors, BeginPlay och Tick', minutes: 15, body: m28a },
    { id: 'm28-l2', title: 'Components', minutes: 18, body: m28b },
  ],
  exercises: [
    {
      id: 'm28-e01',
      kind: 'mcq',
      topic: 'actors',
      difficulty: 1,
      title: 'Var hittar man spelaren?',
      goal: 'Veta skillnaden mellan konstruktorn och BeginPlay.',
      prompt: 'En fiende ska hitta spelaren en gång när spelet startar. Var gör du det?',
      options: ['I konstruktorn', 'I BeginPlay', 'I Tick, varje bildruta', 'I headern'],
      correct: [1],
      explanation: 'Konstruktorn körs även i editorn, innan någon spelare finns. BeginPlay körs när spelet startar.',
    },
    {
      id: 'm28-e02',
      kind: 'mcq',
      topic: 'actors',
      difficulty: 1,
      title: 'Varför DeltaTime?',
      goal: 'Förstå varför rörelse multipliceras med DeltaTime.',
      prompt: 'Varför skriver man `Speed * DeltaTime` när man flyttar något i Tick?',
      options: [
        'För att det blir snabbare',
        'För att rörelsen ska bli lika snabb oavsett hur många bildrutor per sekund datorn klarar',
        'För att Unreal kräver det, annars kompilerar det inte',
        'För att DeltaTime är spelarens position',
      ],
      correct: [1],
    },
    {
      id: 'm28-e03',
      kind: 'predict',
      topic: 'actors',
      difficulty: 2,
      title: 'Tick i vanlig C++',
      goal: 'Följa rörelse med deltaTime.',
      prompt: 'En Actor flyttas med 200 enheter per sekund. Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        using namespace std;

        class Mover {
        public:
            float x = 0;
            float speed = 200;
            void tick(float deltaTime) {
                x += speed * deltaTime;
            }
        };

        int main() {
            Mover m;
            m.tick(0.5f);
            m.tick(0.25f);
            m.tick(0.25f);
            cout << m.x << endl;
            return 0;
        }`,
      expected: '200',
      explanation: '0,5 + 0,25 + 0,25 = 1 sekund. Efter en sekund har Actorn flyttat 200 enheter, oavsett hur sekunden delades upp.',
    },
    {
      id: 'm28-e04',
      kind: 'fill',
      topic: 'actors',
      difficulty: 2,
      title: 'Skapa en mesh',
      goal: 'Skapa en komponent i konstruktorn.',
      prompt: 'Fyll i konstruktorn så att Actorn får en mesh som rot.',
      code: cpp`
        APickup::APickup()
        {
            PrimaryActorTick.bCanEverTick = ___;
            Mesh = ___<UStaticMeshComponent>(TEXT("Mesh"));
            ___ = Mesh;
        }`,
      answers: [['true'], ['CreateDefaultSubobject'], ['RootComponent']],
    },
    {
      id: 'm28-e05',
      kind: 'order',
      topic: 'actors',
      difficulty: 3,
      title: 'Snurra i Tick',
      goal: 'Ordna en Tick-funktion.',
      prompt: 'Sortera raderna i Tick-funktionen.',
      lines: [
        'void APickup::Tick(float DeltaTime)',
        '{',
        'Super::Tick(DeltaTime);',
        'float Degrees = RotationSpeed * DeltaTime;',
        'AddActorLocalRotation(FRotator(0.f, Degrees, 0.f));',
        '}',
      ],
      alternatives: [[0, 1, 3, 2, 4, 5]],
    },
    {
      id: 'm28-e06',
      kind: 'mcq',
      topic: 'actors',
      difficulty: 2,
      title: 'Har eller är?',
      goal: 'Skilja på Actor och komponent.',
      prompt: 'En fackla ska synas, lysa och spraka. Hur byggs den i Unreal?',
      options: [
        'En Actor med en UStaticMeshComponent, en UPointLightComponent och en UAudioComponent',
        'Tre separata Actors som ärver från varandra',
        'En UStaticMeshComponent som ärver från UPointLightComponent',
        'En enda klass med all kod i Tick',
      ],
      correct: [0],
      explanation: 'Facklan är en Actor som har flera komponenter – komposition.',
    },
    {
      id: 'm28-e07',
      kind: 'mcq',
      topic: 'actors',
      difficulty: 3,
      title: 'Vad är fel?',
      goal: 'Känna igen fel sätt att skapa komponenter.',
      prompt: 'Vilka rader är fel sätt att skapa en komponent i Unreal?',
      options: [
        '`Mesh = new UStaticMeshComponent();`',
        '`Mesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Mesh"));` i konstruktorn',
        '`Mesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Mesh"));` i Tick',
        '`Trigger->SetupAttachment(RootComponent);` i konstruktorn',
      ],
      correct: [0, 2],
      explanation: 'Unreal-objekt skapas aldrig med new, och CreateDefaultSubobject används bara i konstruktorn.',
    },
    {
      id: 'm28-e08',
      kind: 'trace',
      topic: 'actors',
      also: ['inkapsling'],
      difficulty: 3,
      title: 'Hälsokomponenten',
      goal: 'Följa en komponent som en Actor har.',
      prompt: 'Vilket värde har `crate.health.get()` efter respektive rad?',
      code: cpp`
        #include <iostream>
        using namespace std;

        class HealthComponent {
        private:
            int health;
            int maxHealth;

        public:
            HealthComponent(int m) : health(m), maxHealth(m) {}
            void change(int amount) {
                health += amount;
                if (health > maxHealth) {
                    health = maxHealth;
                }
                if (health < 0) {
                    health = 0;
                }
            }
            int get() const {
                return health;
            }
        };

        class Crate {
        public:
            HealthComponent health{40};
        };

        int main() {
            Crate crate;
            crate.health.change(-15);
            crate.health.change(30);
            crate.health.change(-55);
            cout << crate.health.get() << endl;
            return 0;
        }`,
      rows: [
        { label: 'Efter rad 32', variable: 'crate.health.get()', answer: '25' },
        { label: 'Efter rad 33', variable: 'crate.health.get()', answer: '40' },
        { label: 'Efter rad 34', variable: 'crate.health.get()', answer: '0' },
      ],
    },
    {
      id: 'm28-e09',
      kind: 'write',
      topic: 'actors',
      also: ['klasser', 'while'],
      difficulty: 4,
      title: 'Simulera Tick',
      goal: 'Använda deltaTime i en tick-funktion.',
      prompt:
        'Skriv en klass `Mover` med `double x = 0`, en `double speed` som sätts i konstruktorn och `void tick(double deltaTime)` som flyttar `x` med `speed * deltaTime`.\n\nLäs speed. Läs sedan bildrutors längd i **millisekunder** tills 0. För varje bildruta: anropa tick med sekunder (ms / 1000.0) och skriv x.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        // Skriv klassen Mover här

        int main() {

            return 0;
        }`,
      stdinHint: 't.ex. 200 500 250 125 0',
      tests: [
        { stdin: '200 500 250 125 0', expected: '100\n150\n175' },
        { stdin: '40 250 250 0', expected: '10\n20' },
        { stdin: '99 0', expected: '' },
      ],
      requires: [OOP.class, OOP.ctor, REQ.call('tick')],
      solution: cpp`
        #include <iostream>
        using namespace std;

        class Mover {
        public:
            double x = 0;
            double speed;
            Mover(double s) : speed(s) {}
            void tick(double deltaTime) {
                x += speed * deltaTime;
            }
        };

        int main() {
            double speed;
            cin >> speed;
            Mover m(speed);
            int ms;
            cin >> ms;
            while (ms != 0) {
                m.tick(ms / 1000.0);
                cout << m.x << endl;
                cin >> ms;
            }
            return 0;
        }`,
      hints: ['Konstruktorn: Mover(double s) : speed(s) {}', 'tick: x += speed * deltaTime;', 'Dela med 1000.0 (inte 1000), annars blir det heltalsdivision.'],
    },
    {
      id: 'm28-e10',
      kind: 'review',
      topic: 'actors',
      difficulty: 3,
      title: 'Granska: hissen',
      goal: 'Hitta vanliga fel i en Tick-funktion.',
      prompt: 'Granska koden. Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "Hissen åker uppåt med Speed centimeter per sekund."',
      code: cpp`
        AElevator::AElevator()
        {
            Mesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Mesh"));
            RootComponent = Mesh;
        }

        void AElevator::Tick(float DeltaTime)
        {
            FVector Location = GetActorLocation();
            Location.Z += Speed;
            SetActorLocation(Location);
        }`,
      bugLines: [2, 8, 10],
      statements: [
        { text: 'Rörelsen multipliceras inte med DeltaTime, så farten beror på bildfrekvensen.', correct: true, why: 'Det blir Speed per bildruta i stället för per sekund.' },
        { text: 'PrimaryActorTick.bCanEverTick = true; saknas i konstruktorn, så Tick körs inte alls.', correct: true, why: 'Tick är avstängt om det inte slås på.' },
        { text: 'Super::Tick(DeltaTime); saknas.', correct: true, why: 'Basklassens Tick bör alltid anropas först.' },
        { text: 'GetActorLocation får bara användas i BeginPlay.', correct: false, why: 'Den kan användas var som helst efter att Actorn finns.' },
      ],
    },
  ],
};

export const m29: Module = {
  id: 'm29',
  level: 5,
  number: 29,
  title: 'Unreal i praktiken',
  topic: 'unrealpraktik',
  summary: 'Kollisioner och events, AddDynamic, GetPlayerPawn, Cast, nullptr-kontroller och att granska AI-kod.',
  lessons: [
    { id: 'm29-l1', title: 'Kollisioner, events och andra Actors', minutes: 18, body: m29a },
    { id: 'm29-l2', title: 'Jobba med Claude Code i Unreal', minutes: 15, body: m29b },
  ],
  exercises: [
    {
      id: 'm29-e01',
      kind: 'mcq',
      topic: 'unrealpraktik',
      difficulty: 1,
      title: 'UFUNCTION för events',
      goal: 'Veta vad som krävs för att koppla en funktion till ett event.',
      prompt: 'Du kopplar `OnOverlap` med `AddDynamic`, men den anropas aldrig och bygget klagar. Vad saknas troligen?',
      options: ['`UFUNCTION()` före OnOverlap i headern', '`virtual` före OnOverlap', 'Att OnOverlap anropas i Tick', '`static` före OnOverlap'],
      correct: [0],
    },
    {
      id: 'm29-e02',
      kind: 'mcq',
      topic: 'unrealpraktik',
      also: ['pekare'],
      difficulty: 1,
      title: 'Kan bli nullptr',
      goal: 'Veta vilka funktioner som kan ge nullptr.',
      prompt: 'Vilka av de här kan ge `nullptr` och behöver kontrolleras?',
      options: ['`UGameplayStatics::GetPlayerPawn(GetWorld(), 0)`', '`Cast<ACharacter>(OtherActor)`', '`OtherActor->FindComponentByClass<UHealthComponent>()`', '`GetActorLocation()`'],
      correct: [0, 1, 2],
      explanation: 'GetActorLocation returnerar en FVector, inte en pekare.',
    },
    {
      id: 'm29-e03',
      kind: 'mcq',
      topic: 'unrealpraktik',
      also: ['arv'],
      difficulty: 2,
      title: 'Cast',
      goal: 'Förstå vad Cast gör.',
      prompt: 'Vad returnerar `Cast<ACharacter>(OtherActor)` om OtherActor är en dörr (en vanlig AActor)?',
      options: ['Dörren, omgjord till en ACharacter', '`nullptr`', 'Ett kompileringsfel', 'Spelaren'],
      correct: [1],
    },
    {
      id: 'm29-e04',
      kind: 'fill',
      topic: 'unrealpraktik',
      difficulty: 2,
      title: 'Koppla eventet',
      goal: 'Koppla en egen funktion till ett overlap-event.',
      prompt: 'Fyll i raden i BeginPlay som kopplar OnOverlap till sfärens event.',
      code: cpp`
        void APickup::BeginPlay()
        {
            Super::BeginPlay();
            Trigger___OnComponentBeginOverlap.___(___, &APickup::OnOverlap);
        }`,
      answers: [['->'], ['AddDynamic'], ['this']],
    },
    {
      id: 'm29-e05',
      kind: 'order',
      topic: 'unrealpraktik',
      difficulty: 3,
      title: 'Plocka upp',
      goal: 'Ordna en overlap-funktion med nullptr-kontroll.',
      prompt: 'Sortera kroppen i OnOverlap: hämta spelaren, kontrollera, logga och ta bort pickupen.',
      lines: [
        'APawn* Player = UGameplayStatics::GetPlayerPawn(GetWorld(), 0);',
        'if (Player != nullptr && OtherActor == Player) {',
        'UE_LOG(LogTemp, Warning, TEXT("+%d poäng"), Points);',
        'Destroy();',
        '}',
      ],
      alternatives: [],
    },
    {
      id: 'm29-e06',
      kind: 'predict',
      topic: 'unrealpraktik',
      also: ['pekare', 'arv'],
      difficulty: 3,
      title: 'Cast i vanlig C++',
      goal: 'Förstå samma idé som Cast med dynamic_cast.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        using namespace std;

        class Actor {
        public:
            virtual ~Actor() = default;
        };

        class Player : public Actor {
        public:
            int score = 0;
        };

        class Door : public Actor {
        };

        void overlap(Actor* other) {
            Player* p = dynamic_cast<Player*>(other);
            if (p != nullptr) {
                p->score += 10;
            }
        }

        int main() {
            Player player;
            Door door;
            overlap(&player);
            overlap(&door);
            overlap(&player);
            overlap(nullptr);
            cout << player.score << endl;
            return 0;
        }`,
      expected: '20',
    },
    {
      id: 'm29-e07',
      kind: 'mcq',
      topic: 'unrealpraktik',
      difficulty: 2,
      title: 'Granskningsfrågan',
      goal: 'Prioritera vad som granskas i AI-genererad Unreal-kod.',
      prompt: 'Claude Code har skrivit en fiende som jagar spelaren. Vilka saker ska du kontrollera?',
      options: [
        'Att pekaren från GetPlayerPawn kontrolleras mot nullptr',
        'Att rörelsen i Tick multipliceras med DeltaTime',
        'Att Super::Tick(DeltaTime) anropas',
        'Att alla variabler heter något på svenska',
      ],
      correct: [0, 1, 2],
    },
    {
      id: 'm29-e08',
      kind: 'write',
      topic: 'unrealpraktik',
      also: ['arv', 'pekare'],
      difficulty: 4,
      title: 'Overlap i vanlig C++',
      goal: 'Skriva event-mönstret med en kontroll av typen.',
      prompt:
        'Skriv `class Actor` med en virtuell destruktor, `class Player : public Actor` med `int score = 0`, och `class Coin : public Actor` med `int value` som sätts i konstruktorn och `bool taken = false`.\n\nSkriv `void onOverlap(Coin& coin, Actor* other)`: om `other` är en Player (använd `dynamic_cast`) och myntet inte är taget, ge spelaren myntets värde och markera det som taget.\n\nI main finns en spelare, en vanlig Actor (en sten) och ett mynt med värdet som läses in först. Läs sedan tecken tills `x`: `p` = spelaren nuddar myntet, `s` = stenen nuddar myntet. Skriv till sist `Poäng: P`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        // Skriv klasserna och onOverlap här

        int main() {

            return 0;
        }`,
      stdinHint: 't.ex. 25 s p p x',
      tests: [
        { stdin: '25 s p p x', expected: 'Poäng: 25' },
        { stdin: '10 s s x', expected: 'Poäng: 0' },
      ],
      requires: [OOP.inherit, { pattern: '\\bdynamic_cast\\s*<', label: 'Använder dynamic_cast' }, REQ.func('onOverlap')],
      solution: cpp`
        #include <iostream>
        using namespace std;

        class Actor {
        public:
            virtual ~Actor() = default;
        };

        class Player : public Actor {
        public:
            int score = 0;
        };

        class Coin : public Actor {
        public:
            int value;
            bool taken = false;
            Coin(int v) : value(v) {}
        };

        void onOverlap(Coin& coin, Actor* other) {
            Player* p = dynamic_cast<Player*>(other);
            if (p != nullptr && !coin.taken) {
                p->score += coin.value;
                coin.taken = true;
            }
        }

        int main() {
            int v;
            cin >> v;
            Player player;
            Actor stone;
            Coin coin(v);
            char c;
            cin >> c;
            while (c != 'x') {
                if (c == 'p') {
                    onOverlap(coin, &player);
                } else {
                    onOverlap(coin, &stone);
                }
                cin >> c;
            }
            cout << "Poäng: " << player.score << endl;
            return 0;
        }`,
      hints: ['Player* p = dynamic_cast<Player*>(other); ger nullptr om other inte är en Player.', 'Kontrollera både p != nullptr och !coin.taken.', 'I main: skicka &player eller &stone som other.'],
    },
    {
      id: 'm29-e09',
      kind: 'review',
      topic: 'unrealpraktik',
      difficulty: 4,
      title: 'Granska: pickupen',
      goal: 'Granska en AI-genererad pickup med event.',
      prompt: 'Granska koden (header överst, .cpp nedanför). Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "Pickupen ger poäng och försvinner när spelaren går in i sfären."',
      code: cpp`
        // Pickup.h (utdrag)
        UPROPERTY(VisibleAnywhere)
        USphereComponent* Trigger;

        void OnOverlap(UPrimitiveComponent* OverlappedComponent, AActor* OtherActor,
            UPrimitiveComponent* OtherComp, int32 OtherBodyIndex, bool bFromSweep,
            const FHitResult& SweepResult);

        // Pickup.cpp (utdrag)
        void APickup::BeginPlay()
        {
            Super::BeginPlay();
            Trigger->OnComponentBeginOverlap.AddDynamic(this, &APickup::OnOverlap);
        }

        void APickup::OnOverlap(UPrimitiveComponent* OverlappedComponent, AActor* OtherActor,
            UPrimitiveComponent* OtherComp, int32 OtherBodyIndex, bool bFromSweep,
            const FHitResult& SweepResult)
        {
            Destroy();
            UE_LOG(LogTemp, Warning, TEXT("+%d poäng"), Points);
        }`,
      bugLines: [5, 20],
      statements: [
        { text: 'OnOverlap saknar UFUNCTION(), så AddDynamic fungerar inte.', correct: true, why: 'Funktioner som kopplas med AddDynamic måste vara UFUNCTION.' },
        { text: 'Pickupen kontrollerar inte att det är spelaren som nuddar – vilken Actor som helst plockar upp den.', correct: true, why: 'OtherActor borde jämföras med spelaren (eller kontrolleras med Cast).' },
        { text: 'Trigger behöver inte UPROPERTY eftersom den skapas med CreateDefaultSubobject.', correct: false, why: 'Sparade pekare till Unreal-objekt ska ha UPROPERTY.' },
        { text: 'AddDynamic ska flyttas till Tick.', correct: false, why: 'Eventet kopplas en gång, i BeginPlay eller konstruktorn.' },
      ],
    },
    {
      id: 'm29-e10',
      kind: 'review',
      topic: 'unrealpraktik',
      also: ['pekare'],
      difficulty: 4,
      title: 'Granska: jägaren',
      goal: 'Granska en fiende som jagar spelaren.',
      prompt: 'Granska Tick-funktionen. Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "Fienden går mot spelaren med Speed cm/s och stannar när den är inom StopDistance."',
      code: cpp`
        void AChaser::Tick(float DeltaTime)
        {
            Super::Tick(DeltaTime);
            APawn* Player = UGameplayStatics::GetPlayerPawn(GetWorld(), 0);
            FVector ToPlayer = Player->GetActorLocation() - GetActorLocation();
            if (ToPlayer.Size() > StopDistance)
            {
                FVector Direction = ToPlayer.GetSafeNormal();
                SetActorLocation(GetActorLocation() + Direction * Speed);
            }
        }`,
      bugLines: [5, 9],
      statements: [
        { text: 'Player används utan att kontrolleras mot nullptr – spelet kan krascha om ingen spelare finns.', correct: true, why: 'GetPlayerPawn kan returnera nullptr.' },
        { text: 'Direction * Speed saknar * DeltaTime, så farten beror på bildfrekvensen.', correct: true, why: 'Speed är i cm per sekund och måste multipliceras med DeltaTime.' },
        { text: 'GetSafeNormal ska bytas mot ToPlayer.Size().', correct: false, why: 'GetSafeNormal ger riktningen med längden 1, vilket är rätt här.' },
        { text: 'Super::Tick ska tas bort.', correct: false, why: 'Basklassens Tick ska anropas.' },
      ],
    },
  ],
};
