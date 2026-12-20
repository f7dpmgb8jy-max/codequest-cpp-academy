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
  {
    id: 'u5',
    title: 'Egen Character med Enhanced Input',
    goal: 'En egen C++-Character som går med WASD och hoppar med mellanslag via Enhanced Input.',
    intro:
      'Du ärver från ACharacter och kopplar Input Actions till funktioner. Knapparna bestäms i en Input Mapping Context-asset, inte i koden. Se lektionen "Character och Enhanced Input" i del 19.',
    checklist: [
      'Kontrollera att "EnhancedInput" finns i PublicDependencyModuleNames i projektets Build.cs.',
      'Skapa Input Actions IA_Move (värdetyp Axis2D) och IA_Jump (Digital/bool) i Content Browser.',
      'Skapa en Input Mapping Context IMC_Default: W/S till IA_Move (Y med Swizzle och Negate för S), A/D till IA_Move (X), mellanslag till IA_Jump.',
      'Skapa C++-klassen AHeroCharacter (förälder Character) med UPROPERTY-pekare för DefaultMappingContext, MoveAction och JumpAction.',
      'Lägg till Mapping Context i BeginPlay via UEnhancedInputLocalPlayerSubsystem.',
      'Bind MoveAction (Triggered) till Move och JumpAction (Started) till ACharacter::Jump i SetupPlayerInputComponent.',
      'Skapa en Blueprint av klassen, välj assets i Details och sätt den som Default Pawn Class i din GameMode. Tryck Play.',
    ],
    example: cpp`
      void AHeroCharacter::Move(const FInputActionValue& Value)
      {
          const FVector2D Input = Value.Get<FVector2D>();
          AddMovementInput(GetActorForwardVector(), Input.Y);
          AddMovementInput(GetActorRightVector(), Input.X);
      }`,
    claudePrompt: `Hjälp mig skapa en ACharacter-subklass AHeroCharacter i Unreal Engine 5 som använder Enhanced Input: UPROPERTY-pekare till en UInputMappingContext och två UInputAction (Move som Axis2D, Jump). Lägg till Mapping Context i BeginPlay och bind actions i SetupPlayerInputComponent. Påminn mig om Build.cs och vilka assets jag ska skapa i editorn. ${PROMPT_TAIL}`,
  },
  {
    id: 'u6',
    title: 'Health Component',
    goal: 'En återanvändbar UHealthComponent med skada, läkning och ett OnDeath-event som både spelare och fiender kan ha.',
    intro:
      'Liv görs som en UActorComponent så att samma kod fungerar på spelaren, fiender och lådor. När livet når 0 skickas ett event (delegat) som andra kan lyssna på. Gör först övningen [Health Component i vanlig C++](#/ovning/m30-e07) – samma logik, men den kan köras och rättas här.',
    checklist: [
      'Skapa C++-klassen UHealthComponent (förälder ActorComponent).',
      'Deklarera DECLARE_DYNAMIC_MULTICAST_DELEGATE(FOnDeath) och en UPROPERTY(BlueprintAssignable) FOnDeath OnDeath.',
      'Lägg till MaxHealth (EditAnywhere) och Health (VisibleAnywhere) och sätt Health = MaxHealth i BeginPlay.',
      'Skriv ApplyDamage och Heal med FMath::Clamp. ApplyDamage gör ingenting om Health redan är 0.',
      'Lägg till komponenten på din Character och på en fiende (Add Component i Blueprint-editorn).',
      'Koppla OnDeath i Blueprint till "Print String" och testa genom att anropa ApplyDamage från en knapp eller en trigger.',
    ],
    example: cpp`
      void UHealthComponent::ApplyDamage(float Amount)
      {
          if (Amount <= 0.f || Health <= 0.f) return;
          Health = FMath::Clamp(Health - Amount, 0.f, MaxHealth);
          if (Health <= 0.f) OnDeath.Broadcast();
      }`,
    claudePrompt: `Hjälp mig skapa en UHealthComponent (UActorComponent) i Unreal Engine 5 med MaxHealth, Health, ApplyDamage, Heal och ett dynamiskt multicast-event OnDeath som Blueprints kan lyssna på. Visa hur jag lägger komponenten på en Character och reagerar på OnDeath. ${PROMPT_TAIL}`,
  },
  {
    id: 'u7',
    title: 'Interaktionssystem med E',
    goal: 'Spelaren tittar på en dörr eller kista, trycker E och föremålet reagerar på sitt eget sätt.',
    intro:
      'Ett interface (UInteractable/IInteractable) säger att en Actor går att interagera med. Spelaren gör en line trace framåt och anropar Interact på det som träffas, om det har interfacet.',
    checklist: [
      'Skapa ett C++-interface Interactable (Tools → New C++ Class → Unreal Interface) med virtual void Interact(AActor* Interactor) = 0;',
      'Skapa ADoor och AChest som ärver från AActor och IInteractable och implementerar Interact (till exempel UE_LOG eller rotera dörren).',
      'Skapa en Input Action IA_Interact och lägg den i din Mapping Context på E.',
      'Bind IA_Interact (Started) till en funktion Interact i AHeroCharacter.',
      'I funktionen: LineTraceSingleByChannel från kameran/karaktären 200 enheter framåt, Cast<IInteractable>(Hit.GetActor()) och anropa Interact om det inte är nullptr.',
      'Rita strålen med DrawDebugLine medan du testar, och ta bort den sedan.',
    ],
    example: cpp`
      FHitResult Hit;
      const FVector Start = GetActorLocation();
      const FVector End = Start + GetActorForwardVector() * 200.f;
      if (GetWorld()->LineTraceSingleByChannel(Hit, Start, End, ECC_Visibility))
      {
          if (IInteractable* Target = Cast<IInteractable>(Hit.GetActor()))
          {
              Target->Interact(this);
          }
      }`,
    claudePrompt: `Hjälp mig bygga ett interaktionssystem i Unreal Engine 5: ett C++-interface IInteractable med Interact(AActor* Interactor), två Actors (dörr och kista) som implementerar det, och en funktion i min Character som gör en line trace framåt när jag trycker E (Enhanced Input) och anropar Interact. ${PROMPT_TAIL}`,
  },
  {
    id: 'u8',
    title: 'Inventory Component',
    goal: 'En UInventoryComponent med en TArray av föremål som fylls när spelaren plockar upp saker.',
    intro:
      'Föremål beskrivs med en USTRUCT (id och antal) och lagras i en TArray i en komponent. Pickups från u2 och interaktionen från u7 kan lägga saker i inventoryt. Gör först övningen [Inventory i vanlig C++](#/ovning/m30-e09) – samma logik, men den kan köras och rättas här.',
    checklist: [
      'Skapa USTRUCT(BlueprintType) FInventoryItem med UPROPERTY FName ItemId och int32 Count.',
      'Skapa UInventoryComponent med UPROPERTY(VisibleAnywhere) TArray<FInventoryItem> Items.',
      'Skriv AddItem(FName Id, int32 Count): öka antalet om föremålet finns (FindByPredicate), annars Add.',
      'Skriv RemoveItem(FName Id, int32 Count) som returnerar bool och tar bort posten när antalet blir 0.',
      'Lägg komponenten på din Character. Låt en pickup eller kista anropa AddItem via Interact eller overlap.',
      'Skriv ut innehållet med UE_LOG eller visa det i ett enkelt UMG-fönster.',
    ],
    example: cpp`
      void UInventoryComponent::AddItem(FName Id, int32 Count)
      {
          if (FInventoryItem* Existing = Items.FindByPredicate([&](const FInventoryItem& I) { return I.ItemId == Id; }))
          {
              Existing->Count += Count;
          }
          else
          {
              Items.Add({Id, Count});
          }
      }`,
    claudePrompt: `Hjälp mig skapa en UInventoryComponent i Unreal Engine 5 med en USTRUCT FInventoryItem (FName ItemId, int32 Count), en TArray Items och funktionerna AddItem och RemoveItem. Visa hur en pickup lägger till föremål när spelaren interagerar med den. ${PROMPT_TAIL}`,
  },
  {
    id: 'u9',
    title: 'Ett enkelt Quest-system',
    goal: 'Ett uppdrag "Besegra 3 vargar" som startar hos en NPC, räknar besegrade fiender och blir klart.',
    intro:
      'Uppdraget har ett tillstånd (UENUM EQuestState) och en räknare. Fiendernas Health Component (u6) skickar OnDeath, och uppdraget lyssnar och räknar. Interaktionen (u7) startar uppdraget hos en NPC.',
    checklist: [
      'Skapa UENUM(BlueprintType) enum class EQuestState : uint8 { NotStarted, Active, Completed }.',
      'Skapa UQuestComponent på spelaren med State, Killed och Needed = 3 och ett event OnQuestCompleted.',
      'Låt en NPC som implementerar IInteractable anropa StartQuest när spelaren trycker E.',
      'När en fiende dör (OnDeath från u6): anropa OnEnemyKilled på spelarens QuestComponent. Räkna bara när State är Active.',
      'När Killed når Needed: sätt State till Completed och Broadcast OnQuestCompleted.',
      'Visa status med UE_LOG eller en text i UMG och testa hela kedjan: prata med NPC → besegra 3 vargar → klart.',
    ],
    example: cpp`
      void UQuestComponent::OnEnemyKilled()
      {
          if (State != EQuestState::Active) return;
          Killed++;
          if (Killed >= Needed)
          {
              State = EQuestState::Completed;
              OnQuestCompleted.Broadcast();
          }
      }`,
    claudePrompt: `Hjälp mig bygga ett enkelt quest-system i Unreal Engine 5: en UQuestComponent med UENUM EQuestState, en räknare för besegrade fiender och ett event OnQuestCompleted. Uppdraget startas av en NPC via mitt IInteractable-interface och räknar fiender via OnDeath från min UHealthComponent. ${PROMPT_TAIL}`,
  },
];

export function findUnrealTask(id: string): UnrealTask | undefined {
  return UNREAL_TASKS.find((t) => t.id === id);
}
