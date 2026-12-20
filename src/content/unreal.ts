// Valfria projekt i Unreal Engine. De görs på en dator med Unreal installerat; appen kan inte
// kontrollera dem, så användaren bockar av checklistan själv. Namnen på klasser, makron och
// funktioner är Unreal Engine 5:s riktiga API.
import { cpp } from './helpers';

export interface UnrealTask {
  id: string;
  title: string;
  /** Vad du ska ha byggt när du är klar. */
  goal: string;
  /** Kort förklaring (Markdown). */
  intro: string;
  checklist: string[];
  /** Exempelkod (visas, körs inte). */
  example?: string;
  /** Text att klistra in i Claude Code. Byggd för att du ska lära dig, inte bara få kod. */
  claudePrompt: string;
}

const PROMPT_TAIL =
  'Skriv koden i Unreal Engine 5-stil men enkelt, som för en nybörjare som kan C++-grunder, klasser och pekare. ' +
  'Förklara varje rad kort på svenska, och vänta med att lägga till extra funktioner. Säg vilka filer (.h och .cpp) som ändras.';

export const UNREAL_TASKS: UnrealTask[] = [
  {
    id: 'u1',
    title: 'Installera Unreal och skapa din första C++-Actor',
    goal: 'En egen C++-Actor i en nivå som skriver ett meddelande när spelet startar.',
    intro:
      'Här kopplar du ihop det du lärt dig med den riktiga motorn. Ett C++-projekt i Unreal består av klasser i `.h`- och `.cpp`-filer som Unreal kompilerar åt dig. Du behöver en Windows-PC eller Mac som klarar Unreal Engine 5.',
    checklist: [
      'Installera Epic Games Launcher och Unreal Engine 5.',
      'Installera Visual Studio 2022 med arbetsbelastningen "Game development with C++" (Windows) eller Xcode (Mac).',
      'Skapa ett nytt projekt: Games → Blank, välj C++ (inte Blueprint) och starta det.',
      'Välj Tools → New C++ Class → Actor och döp klassen till MyFirstActor.',
      'Öppna MyFirstActor.cpp och lägg till en UE_LOG-rad i BeginPlay (se exemplet).',
      'Kompilera (Live Coding: Ctrl+Alt+F11), dra in MyFirstActor i nivån och tryck Play.',
      'Hitta meddelandet i fönstret Output Log.',
    ],
    example: cpp`
      void AMyFirstActor::BeginPlay()
      {
          Super::BeginPlay();
          UE_LOG(LogTemp, Warning, TEXT("Hej från C++!"));
      }`,
    claudePrompt: `Jag har ett tomt Unreal Engine 5 C++-projekt. Hjälp mig skapa en Actor-klass som heter MyFirstActor som skriver "Hej från C++!" i Output Log när spelet startar. ${PROMPT_TAIL}`,
  },
  {
    id: 'u2',
    title: 'En roterande pickup',
    goal: 'Ett föremål som snurrar, där hastigheten går att ändra i editorn.',
    intro:
      'Du använder en komponent (UStaticMeshComponent) för att visa föremålet, en UPROPERTY så att hastigheten syns i Details-panelen och Tick med DeltaTime så att rotationen blir lika snabb oavsett bildfrekvens.',
    checklist: [
      'Skapa en ny Actor-klass, till exempel APickup.',
      'Lägg till en UStaticMeshComponent med CreateDefaultSubobject i konstruktorn och gör den till RootComponent.',
      'Lägg till UPROPERTY(EditAnywhere) float RotationSpeed = 90.f; i .h-filen.',
      'Se till att PrimaryActorTick.bCanEverTick = true; i konstruktorn.',
      'Rotera i Tick med AddActorLocalRotation och RotationSpeed * DeltaTime.',
      'Välj en mesh i Details-panelen, tryck Play och ändra RotationSpeed för att se skillnaden.',
    ],
    example: cpp`
      void APickup::Tick(float DeltaTime)
      {
          Super::Tick(DeltaTime);
          AddActorLocalRotation(FRotator(0.f, RotationSpeed * DeltaTime, 0.f));
      }`,
    claudePrompt: `Hjälp mig göra en Actor-klass APickup i Unreal Engine 5 som visar en mesh (UStaticMeshComponent som RootComponent) och snurrar runt sin egen axel. Hastigheten ska vara en UPROPERTY(EditAnywhere) float RotationSpeed och rotationen ska använda DeltaTime i Tick. ${PROMPT_TAIL}`,
  },
  {
    id: 'u3',
    title: 'En pickup som ger poäng',
    goal: 'När spelaren går in i föremålet loggas poäng och föremålet försvinner.',
    intro:
      'Kollisioner i Unreal hanteras ofta med en kollisionskomponent (USphereComponent) och ett event, OnComponentBeginOverlap, som du kopplar till en egen funktion med AddDynamic. Funktionen måste vara märkt UFUNCTION().',
    checklist: [
      'Lägg till en USphereComponent i din pickup och sätt dess radie.',
      'Skapa en funktion OnOverlap med rätt parametrar och märk den UFUNCTION().',
      'Koppla eventet i BeginPlay: Sphere->OnComponentBeginOverlap.AddDynamic(this, &APickup::OnOverlap);',
      'Kontrollera i OnOverlap att det är spelaren som krockar (jämför med UGameplayStatics::GetPlayerPawn).',
      'Skriv ut poängen med UE_LOG och ta bort föremålet med Destroy().',
      'Testa: gå in i föremålet och se meddelandet i Output Log.',
    ],
    example: cpp`
      void APickup::OnOverlap(UPrimitiveComponent* OverlappedComp, AActor* OtherActor,
          UPrimitiveComponent* OtherComp, int32 OtherBodyIndex, bool bFromSweep, const FHitResult& SweepResult)
      {
          if (OtherActor == UGameplayStatics::GetPlayerPawn(GetWorld(), 0))
          {
              UE_LOG(LogTemp, Warning, TEXT("+%d poäng"), Points);
              Destroy();
          }
      }`,
    claudePrompt: `Bygg vidare på min APickup i Unreal Engine 5: lägg till en USphereComponent och använd OnComponentBeginOverlap med AddDynamic så att föremålet loggar poäng (UPROPERTY int32 Points) och förstörs när spelaren går in i det. ${PROMPT_TAIL}`,
  },
  {
    id: 'u4',
    title: 'En fiende som jagar spelaren',
    goal: 'En fiende som rör sig mot spelaren och stannar när den är nära.',
    intro:
      'Du räknar ut riktningen till spelaren med vektorer: (spelarens position − fiendens position), normaliserad. Sedan flyttar du fienden en bit varje Tick, gånger hastighet och DeltaTime – samma tanke som i C++-övningarna med deltaTime.',
    checklist: [
      'Skapa en Actor-klass AChaser med en mesh som RootComponent.',
      'Lägg till UPROPERTY(EditAnywhere) float Speed = 200.f; och float StopDistance = 150.f;',
      'Hämta spelaren i Tick med UGameplayStatics::GetPlayerPawn(GetWorld(), 0) och kontrollera att pekaren inte är nullptr.',
      'Räkna ut riktningen med (PlayerLocation - GetActorLocation()).GetSafeNormal().',
      'Flytta med SetActorLocation(GetActorLocation() + Direction * Speed * DeltaTime) så länge avståndet (FVector::Dist) är större än StopDistance.',
      'Placera fienden i nivån, tryck Play och spring runt.',
    ],
    example: cpp`
      APawn* Player = UGameplayStatics::GetPlayerPawn(GetWorld(), 0);
      if (Player != nullptr)
      {
          FVector ToPlayer = Player->GetActorLocation() - GetActorLocation();
          if (ToPlayer.Size() > StopDistance)
          {
              SetActorLocation(GetActorLocation() + ToPlayer.GetSafeNormal() * Speed * DeltaTime);
          }
      }`,
    claudePrompt: `Hjälp mig göra en Actor-klass AChaser i Unreal Engine 5 som i Tick rör sig mot spelaren (UGameplayStatics::GetPlayerPawn) med UPROPERTY float Speed och stannar inom UPROPERTY float StopDistance. Kontrollera nullptr. Ingen AI Controller ännu. ${PROMPT_TAIL}`,
  },
];

export function findUnrealTask(id: string): UnrealTask | undefined {
  return UNREAL_TASKS.find((t) => t.id === id);
}
