// Frågor som besvaras med egna ord. Varje fråga har en bedömningsmatris och exempelsvar som testerna
// använder för att kontrollera att matrisen skiljer rätta, halva och felaktiga svar åt.
import type { Rubric } from '../intel/rubric';
import type { Topic } from './types';

export interface FreeQuestion {
  id: string;
  topic: Topic;
  question: string;
  rubric: Rubric;
  samples: { good: string[]; partial: string[]; wrong: string[] };
}

const REPEAT = 'upprepa|om och om|igen och igen|flera gånger|många gånger|fortsätter|loop|varv|repeter|hela tiden|gång på gång|körs igen|kollar igen';
const ONCE = 'en gång|en enda gång|engång|bara 1 gång|1 gång';

export const FREE_QUESTIONS: FreeQuestion[] = [
  {
    id: 'ft-while-if', topic: 'while', question: 'Vad är skillnaden mellan while och if?',
    rubric: {
      ideas: [
        { label: 'if kontrollerar villkoret en gång', any: [`if[^.]*(${ONCE})`, `(${ONCE})[^.]*\\bif\\b`] },
        { label: 'while upprepar', any: [`while[^.]*(${REPEAT})`, `(${REPEAT})[^.]*while`] },
        { label: 'så länge villkoret är sant', any: ['så länge', 'medan', 'tills?( att)?[^.]*(falskt|inte (är |längre )*sant|inte stämmer|false)', 'inte är sant längre'] },
      ],
      misconceptions: [
        { label: 'if är ingen loop', any: ['if är en loop', 'if (upprepar|loopar|körs flera)'], why: 'if kör sitt block högst en gång varje gång programmet kommer dit.' },
        { label: 'while körs inte bara en gång', any: ['while (körs|kör|kollar) (bara |endast )?en gång'], why: 'while går tillbaka och kontrollerar villkoret igen efter varje varv.' },
      ],
      model: 'if kontrollerar villkoret en gång och kör blocket högst en gång. while kontrollerar villkoret före varje varv och upprepar blocket så länge det är sant.',
      followUp: 'Vad händer med en while-loop om villkoret är falskt redan från början?',
    },
    samples: {
      good: ['If kollar om något är sant en gång, men while fortsätter att kolla och kör koden tills det inte är sant längre.', 'while upprepar koden så länge villkoret är sant, if gör det bara en gång'],
      partial: ['while gör samma sak många gånger.', 'if kollar bara en gång'],
      wrong: ['if är en loop som körs tills villkoret blir falskt, while körs bara en gång.'],
    },
  },
  {
    id: 'ft-likamed', topic: 'jamforelse', question: 'Vad är skillnaden mellan = och == ?',
    rubric: {
      ideas: [
        { label: '= ger ett värde', any: ['(ger|sätter|sparar|tilldel|lägger|byter|ändrar|får)[^.]*(värde|variabel|tal)', 'tilldelning', '(ett|1|enkelt) (= |lika ?med[^.]*)?(sätter|ger|sparar|ändrar)'] },
        { label: '== jämför', any: ['jämför', 'kollar om', 'kontrollerar om', 'frågar om', 'samma sak', 'är lika', 'testar om'] },
      ],
      misconceptions: [
        { label: 'De gör inte samma sak', any: ['(ingen skillnad|gör samma sak|betyder samma|är samma sak)$', '(ingen skillnad|samma sak båda)'], why: '= ändrar variabeln. == ändrar ingenting, det svarar sant eller falskt.' },
        { label: 'Omvänt', any: ['(^|[^=])= (jämför|kollar)', '== (sätter|ger|sparar|tilldelar)'], why: 'Det är tvärtom: = tilldelar och == jämför.' },
      ],
      model: '= ger variabeln till vänster ett nytt värde. == jämför två värden och svarar sant eller falskt, utan att ändra något.',
      followUp: 'Vad händer om du råkar skriva if (hp = 0)?',
    },
    samples: {
      good: ['= sätter ett värde på variabeln och == kollar om två saker är lika', 'med ett = sparar man ett värde, med två jämför man'],
      partial: ['== jämför två tal'],
      wrong: ['= jämför två värden och == sätter värdet'],
    },
  },
  {
    id: 'ft-och-eller', topic: 'logik', question: 'När är a && b sant, och när är a || b sant?',
    rubric: {
      ideas: [
        { label: '&& kräver båda', any: ['(&&|och|and)[^.]*(båda|både|bägge|alla)', '(båda|både|bägge)[^.]*(&&|sanna|stämmer)'] },
        { label: '|| räcker med en', any: ['(\\|\\||eller|or)[^.]*(minst en|en av|någon|ena|räcker|bara en)', '(minst en|någon av|en av dem|räcker)[^.]*'] },
      ],
      misconceptions: [
        { label: 'Omvänt', any: ['&& [^.]*(räcker|minst en|en av)[^.]*\\|\\|[^.]*båda', '\\|\\| (kräver|betyder att) båda'], why: '&& betyder OCH: båda måste vara sanna. || betyder ELLER: det räcker med en.' },
        { label: '|| är inte "bara den ena"', any: ['inte båda', 'bara den ena men'], why: '|| är sant även när båda delarna är sanna.' },
      ],
      model: 'a && b är sant bara när både a och b är sanna. a || b är sant när minst en av dem är sann, även om båda är det.',
      followUp: 'Vad blir hp > 0 || hp <= 0 för olika värden på hp?',
    },
    samples: {
      good: ['&& är sant när båda är sanna och || när minst en är sann'],
      partial: ['&& betyder att båda måste stämma'],
      wrong: ['|| kräver båda och && räcker med en'],
    },
  },
  {
    id: 'ft-char-string', topic: 'char', question: "Vad är skillnaden mellan 'A' och \"A\"?",
    rubric: {
      ideas: [
        { label: "'A' är ett tecken (char)", any: ['\\bchar\\b', 'ett (enda )?tecken', 'en bokstav', 'enkla? (citat|fnutt)'] },
        { label: '"A" är text (string)', any: ['string', 'sträng', '\\btext\\b', 'flera (tecken|bokstäver)', 'dubbla'] },
      ],
      misconceptions: [{ label: 'De är olika typer', any: ['ingen skillnad', 'samma sak', 'spelar ingen roll', 'gör samma'], why: 'I C++ har de olika datatyp. char val = "A"; kompilerar inte.' }],
      model: "'A' är ett enda tecken av typen char. \"A\" är en text (sträng), som kan ha noll, ett eller många tecken.",
      followUp: 'Varför fungerar inte if (val == "a") när val är en char?',
    },
    samples: { good: ["'A' är en char, alltså ett tecken, och \"A\" är en string"], partial: ['det ena är en char'], wrong: ['det är ingen skillnad, båda är bokstäver'] },
  },
  {
    id: 'ft-break-continue', topic: 'break', question: 'Vad är skillnaden mellan break och continue?',
    rubric: {
      ideas: [
        { label: 'break lämnar loopen', any: ['break[^.]*(avslut|lämna|stoppa|slutar|bryter|hoppar ur|går ur|ut ur)', '(avslutar|lämnar|stoppar|bryter)[^.]*break'] },
        { label: 'continue går till nästa varv', any: ['continue[^.]*(nästa|hoppar över|börjar om|skippar|fortsätter)', '(nästa varv|hoppar över)[^.]*continue'] },
      ],
      misconceptions: [
        { label: 'break avslutar inte programmet', any: ['break[^.]*(stänger|avslutar|stoppar) (hela )?programmet'], why: 'break lämnar bara den innersta loopen eller switchen. Koden efter loopen fortsätter.' },
        { label: 'continue avslutar inte loopen', any: ['continue (avslutar|stoppar|lämnar)'], why: 'continue hoppar bara över resten av det här varvet.' },
      ],
      model: 'break lämnar den innersta loopen helt. continue hoppar över resten av varvet och går vidare till nästa.',
      followUp: 'Vad händer med break om loopen ligger inuti en annan loop?',
    },
    samples: { good: ['break avslutar loopen och continue hoppar till nästa varv'], partial: ['break lämnar loopen'], wrong: ['break stänger hela programmet', 'continue avslutar loopen'] },
  },
  {
    id: 'ft-for-while', topic: 'for', question: 'När passar for bättre än while?',
    rubric: {
      ideas: [
        { label: 'for när antalet varv är känt', any: ['(vet|känt|bestämt|visst|exakt|fast)[^.]*(antal|många|gånger|varv)', '(antal|många gånger|varv)[^.]*(vet|känt|bestämt)', 'räkna'] },
        { label: 'while när antalet är okänt', any: ['while[^.]*(inte vet|okänt|vet inte|tills|så länge|villkor)', '(inte vet|vet inte)[^.]*while'] },
      ],
      misconceptions: [{ label: 'while kan också räkna', any: ['while kan inte', 'går inte att[^.]*while'], why: 'Allt som for gör går att skriva med while. for samlar bara start, villkor och steg på en rad.' }],
      model: 'for passar när du vet hur många varv det blir, eftersom start, villkor och steg står på samma rad. while passar när loopen ska pågå tills något händer.',
      followUp: 'Vilken loop väljer du för en strid som pågår tills någon har 0 hp?',
    },
    samples: { good: ['for när man vet antal varv, while när man inte vet hur länge den ska köra'], partial: ['när man vet hur många gånger det ska köras'], wrong: ['while kan inte räkna så då måste man ha for'] },
  },
  {
    id: 'ft-index', topic: 'arrays', question: 'En array har 5 platser. Varför kraschar eller spårar programmet ur om du läser plats 5?',
    rubric: {
      ideas: [
        { label: 'Index börjar på 0', any: ['(börjar|startar|räknas?)[^.]*(på|från|med|vid) (0|noll)', '0 ?(-|–|till) ?4', 'noll'] },
        { label: 'Sista platsen är 4', any: ['\\b4\\b', 'fyra', 'en mindre'] },
        { label: 'Plats 5 ligger utanför', any: ['utanför', 'finns inte', 'för långt', 'inte del av', 'utanför minnet'] },
      ],
      misconceptions: [{ label: 'Kompilatorn stoppar inte felet', any: ['kompilatorn (säger|stoppar|hindrar|ger)', 'kompileringsfel'], why: 'Kompilatorn kontrollerar normalt inte index. Felet märks först när programmet kör, och ibland inte ens då.' }],
      model: 'Index börjar på 0, så fem platser har index 0 till 4. Index 5 ligger utanför arrayen, och då läser programmet minne som tillhör något annat.',
      followUp: 'Vilket villkor ska en for-loop ha för att gå igenom alla fem platser?',
    },
    samples: { good: ['index börjar på 0 så sista är 4 och 5 finns inte'], partial: ['för att den platsen finns inte'], wrong: ['kompilatorn ger kompileringsfel'] },
  },
  {
    id: 'ft-scope', topic: 'scope', question: 'Du skapar int bonus = 5; inuti ett if-block. Varför går det inte att använda bonus efter blocket?',
    rubric: {
      ideas: [
        { label: 'Variabeln finns bara i sitt block', any: ['(bara|endast)[^.]*(i|inuti|inom|innanför)', 'scope', 'inuti (blocket|if|klamr)', 'lokal'] },
        { label: 'Den försvinner vid }', any: ['försvinner', 'tas bort', 'slutar (att )?finnas', 'förstörs', 'finns inte (kvar|längre|utanför|efter)', '}'] },
      ],
      misconceptions: [{ label: 'Det beror inte på if-villkoret', any: ['villkoret (är|var|blir) falskt', 'om if inte körs'], why: 'Även när if körs försvinner variabeln vid }. Det avgörs när koden kompileras.' }],
      model: 'En variabel gäller bara i det block { } där den skapas. När blocket tar slut försvinner den. Skapa den före if om den behövs efteråt.',
      followUp: 'Hur ändrar du koden så att bonus går att använda efter blocket?',
    },
    samples: { good: ['den finns bara i if-blocket och försvinner efter }'], partial: ['den är lokal'], wrong: ['för att villkoret är falskt'] },
  },
  {
    id: 'ft-return', topic: 'funktioner', question: 'Vad är skillnaden mellan att en funktion skriver ut ett värde med cout och att den returnerar det?',
    rubric: {
      ideas: [
        { label: 'cout visar bara på skärmen', any: ['(skärm|visa|skriver ut|syns|konsol)'] },
        { label: 'return ger värdet till den som anropade', any: ['(return|returnera)[^.]*(tillbaka|använda|spara|skickar|ger|anropa|räkna)', '(skicka|ge|lämna)[^.]*tillbaka', 'använda (det|värdet)', 'spara'] },
      ],
      misconceptions: [{ label: 'return skriver inte ut något', any: ['return (skriver ut|visar|printar)', 'samma sak'], why: 'return syns inte på skärmen. Värdet går tillbaka till raden som anropade funktionen.' }],
      model: 'cout visar värdet på skärmen, men programmet kan inte räkna vidare med det. return skickar tillbaka värdet så att den som anropade kan spara det eller använda det i en uträkning.',
      followUp: 'Vilken av dem behöver du i int skada = beraknaSkada(20, 5);?',
    },
    samples: { good: ['cout visar det på skärmen medan return skickar tillbaka värdet så man kan använda det'], partial: ['cout skriver ut det på skärmen'], wrong: ['return skriver ut värdet'] },
  },
  {
    id: 'ft-felrad', topic: 'debugging', question: 'Varför pekar kompilatorn ofta på raden efter den där semikolonet saknas?',
    rubric: {
      ideas: [
        { label: 'Kompilatorn läser vidare', any: ['läser (vidare|vidare|nästa|fortsätt)', 'fortsätter (att )?läsa', 'letar', 'väntar', 'tror att'] },
        { label: 'Radbrytning betyder inget', any: ['radbryt', 'ny rad', 'rader? (spelar|betyder|räknas)', 'bryr sig inte'] },
        { label: 'Den märker felet först när nästa sak inte passar', any: ['(märker|upptäcker|ser|förstår|hittar)[^.]*(först|då|när|sen|efter|nästa)', 'inte passar', 'nästa (rad|ord|instruktion)'] },
      ],
      misconceptions: [{ label: 'Felet är oftast inte på den raden', any: ['felet är på den raden', 'den raden är fel'], why: 'Raden kompilatorn pekar på är där den gav upp. Orsaken finns ofta före.' }],
      model: 'Kompilatorn bryr sig inte om radbrytningar. Den fortsätter läsa in på nästa rad och märker först där att något inte passar. Därför rapporteras felet på raden efter.',
      followUp: 'Var letar du först om felet säger expected ; before return?',
    },
    samples: { good: ['den bryr sig inte om ny rad utan läser vidare och märker felet först på nästa rad'], partial: ['den läser vidare'], wrong: ['för att den raden är fel'] },
  },
  {
    id: 'ft-heltal', topic: 'operatorer', question: 'Varför blir 5 / 2 lika med 2 i C++?',
    rubric: {
      ideas: [
        { label: 'Båda är heltal', any: ['heltal', '\\bint\\b', 'hela tal'] },
        { label: 'Decimalerna kapas', any: ['decimal', 'kapa', 'ta(s|r) bort', 'försvinner', 'klipp', 'avrunda(s|r)? ned', 'slängs'] },
      ],
      misconceptions: [{ label: 'Det är ingen vanlig avrundning', any: ['avrundas? (till närmaste|uppåt)', 'närmaste'], why: 'Decimalerna tas bort rakt av. 9 / 5 blir 1, inte 2.' }],
      model: 'Båda talen är heltal, så resultatet blir också ett heltal och decimalerna tas bort. Skriv 5.0 / 2 för att få 2.5.',
      followUp: 'Vad blir 9 / 5, och hur får du 1.8?',
    },
    samples: { good: ['båda är int så decimalerna försvinner'], partial: ['för att det är heltal'], wrong: ['det avrundas till närmaste'] },
  },
  {
    id: 'ft-referens', topic: 'pekare', question: 'Vad är skillnaden mellan void skada(int hp) och void skada(int& hp)?',
    rubric: {
      ideas: [
        { label: 'Utan & blir det en kopia', any: ['kopi'] },
        { label: 'Med & ändras originalet', any: ['original', 'riktiga', 'själva variabeln', 'ändra[^.]*(utanför|den som|på riktigt)', 'samma variabel', 'referens'] },
      ],
      misconceptions: [{ label: 'Omvänt', any: ['& (gör|skapar|blir)[^.]*kopia'], why: '& gör tvärtom: ingen kopia skapas, funktionen arbetar med originalet.' }],
      model: 'Utan & får funktionen en kopia, och variabeln utanför ändras inte. Med & arbetar funktionen direkt med originalet, så ändringar finns kvar efteråt.',
      followUp: 'Varför skriver man ofta const string& för text?',
    },
    samples: { good: ['utan & får man en kopia, med & ändrar man originalet'], partial: ['den första är en kopia'], wrong: ['& gör en kopia av variabeln'] },
  },
  {
    id: 'ft-private', topic: 'inkapsling', question: 'Varför gör man hp privat i en klass i stället för att låta all kod ändra det?',
    rubric: {
      ideas: [
        { label: 'Skyddar värdet', any: ['skydda', 'inte (kan|ska|går att) (ändra|komma åt)', 'säker', 'hindra', 'förstöra', 'kontroll', 'ändras bara', '(genom|via) (klassens|egna|funktion)'] },
        { label: 'Reglerna finns på ett ställe', any: ['funktion', 'metod', 'regler', 'ett ställe', 'set', 'under 0', 'negativ', 'kontroller'] },
      ],
      misconceptions: [{ label: 'private handlar inte om hackare', any: ['hacka', 'fuska', 'lösenord'], why: 'private skyddar mot misstag i din egen kod. Det är inget skydd mot fusk.' }],
      model: 'Med private går alla ändringar genom klassens egna funktioner. Där kan reglerna finnas på ett ställe, till exempel att hp aldrig blir under 0.',
      followUp: 'Vilken funktion skulle du ge klassen för att minska hp på ett säkert sätt?',
    },
    samples: { good: ['för att skydda värdet så att det bara ändras via funktioner som kontrollerar'], partial: ['för att skydda det'], wrong: ['så att ingen kan hacka spelet'] },
  },
  {
    id: 'ft-deltatime', topic: 'actors', question: 'Varför multiplicerar man hastigheten med DeltaTime i Tick?',
    rubric: {
      ideas: [
        { label: 'Tick körs olika ofta', any: ['(olika|varierar|beror)[^.]*(ofta|dator|fps|bild)', 'fps', 'bilder per sekund', 'varje (frame|bild)', 'framerate', 'snabb(are)? dator'] },
        { label: 'Rörelsen blir lika snabb överallt', any: ['lika (snabb|fort)', 'samma (hastighet|fart)', 'per sekund', 'oavsett', 'oberoende'] },
      ],
      misconceptions: [{ label: 'DeltaTime gör inte spelet snabbare', any: ['(gör|blir)[^.]*spelet[^.]*snabbare', 'spelet (blir|går)[^.]*snabbare', 'så att det går snabbare'], why: 'DeltaTime ändrar inte farten. Det gör den jämn oavsett antal bilder per sekund.' }],
      model: 'Tick körs en gång per bild, och antalet bilder per sekund varierar mellan datorer. Gånger DeltaTime blir farten "per sekund" i stället för "per bild", så rörelsen är lika snabb överallt.',
      followUp: 'Hur långt rör sig en Actor på en sekund med fart 300 och 60 bilder per sekund?',
    },
    samples: { good: ['tick körs olika ofta beroende på fps, så med deltatime blir det samma hastighet på alla datorer'], partial: ['för att det beror på fps'], wrong: ['så att spelet blir snabbare'] },
  },
];

export const findFreeQuestion = (id: string) => FREE_QUESTIONS.find((q) => q.id === id);

/** Matriser för kursens "förklara med egna ord"-uppgifter. */
export const EXPLAIN_RUBRICS: Record<string, Rubric> = {
  'm01-e10': {
    ideas: [
      { label: 'iostream behövs för cout', any: ['iostream', 'bibliotek', 'inklude'] },
      { label: 'using namespace std slipper std::', any: ['std', 'namespace', 'slipp'] },
      { label: 'Programmet börjar i main', any: ['main[^.]*(börjar|start|körs)', '(börjar|start)[^.]*main'] },
      { label: 'cout skriver ut, endl byter rad', any: ['(skriver|skriv) ut', 'cout[^.]*(skriv|visa)', 'endl'] },
      { label: 'return 0 = allt gick bra', any: ['return(erar)? 0[^.]*', '0[^.]*(lycka|bra|slut|avslut)'] },
    ],
    misconceptions: [{ label: 'Programmet börjar inte på rad 1', any: ['(börjar|startar) (på|med) (rad 1|include|första raden)'], why: 'Körningen börjar i main, var i filen den än står. #include körs inte, det läses in före kompileringen.' }],
    model: 'Se modellsvaret.', followUp: 'Vad händer om du tar bort using namespace std;?',
  },
  'm06-e18': {
    ideas: [
      { label: 'Separata if kontrolleras alla', any: ['(båda|alla|var för sig|oberoende|separat)[^.]*', 'variant 1[^.]*(båda|alla|oberoende)'] },
      { label: 'I en kedja körs bara det första sanna', any: ['(bara|endast)[^.]*(en|första|rik)', 'hoppa(r|s)[^.]*över', 'else[^.]*(om|bara)[^.]*(inte|falsk)'] },
      { label: 'När man väljer vilken', any: ['(använd|välj|passar|när)[^.]*(samtidigt|utesluter|flera|bara en|en av)'] },
    ],
    misconceptions: [{ label: 'De gör inte alltid samma sak', any: ['(ingen skillnad|gör samma sak|spelar ingen roll)'], why: 'Med 150 guld och nivå 12 skriver variant 1 båda titlarna, variant 2 bara den första.' }],
    model: 'Se modellsvaret.', followUp: 'Vad skriver varje variant för en spelare med 50 guld och nivå 12?',
  },
  'm08-e13': {
    ideas: [
      { label: "'A' och 'a' är olika tecken", any: ['(stor|stora|liten|små)[^.]*(bokst|a\\b)', 'olika (tecken|bokst|koder)', "'a' och 'a'", 'skiljer'] },
      { label: 'Ett sätt: godta båda', any: ['\\|\\|', 'eller', 'båda'] },
      { label: 'Ett annat sätt: gör om till liten bokstav', any: ['tolower', 'toupper', '(gör|omvandla|ändra)[^.]*(liten|små|stor)', 'ändra menyn', 'skriv[^.]*liten'] },
    ],
    misconceptions: [{ label: 'Det är inget fel på cin', any: ['cin (är fel|läser fel|fungerar inte)'], why: 'cin läser A korrekt. Det är jämförelsen med a som är falsk.' }],
    model: 'Se modellsvaret.', followUp: 'Vad hade hänt om villkoret var choice = \'a\'?',
  },
  'm09-e19': {
    ideas: [
      { label: 'Villkoret hp > 50', any: ['(så länge|tills|medan|större|under|mer än)[^.]*50', 'hp ?> ?50'] },
      { label: 'hp minskar med 20 varje varv', any: ['(minska|drar?|-=?|tar bort|ned|mindre)[^.]*20', '20[^.]*(mindre|varje|bort)'] },
      { label: 'Tre varv', any: ['\\b(3|tre)\\b'] },
      { label: 'Utskriften är 3 40', any: ['3 (och )?40', '\\b40\\b'] },
    ],
    misconceptions: [{ label: 'Loopen slutar inte på 60', any: ['(slutar|stannar|blir)[^.]*60', '2 varv|två varv'], why: '60 är större än 50, så det blir ett varv till. Då blir hp 40.' }],
    model: 'Se modellsvaret.', followUp: 'Vad skrivs ut om villkoret är hp >= 40?',
  },
  'm12-e07': {
    ideas: [
      { label: 'Variabler med startvärden', any: ['(gold|guld)[^.]*', 'variab'] },
      { label: 'En while-loop', any: ['while', 'loop'] },
      { label: 'Kontroll av att guldet räcker', any: ['>=', 'råd', 'räcker', 'tillräckligt', 'för lite'] },
      { label: 'Priset ökar efter varje köp', any: ['(kost|pris|cost)[^.]*(\\+|öka|höj|20|mer|dyr)'] },
      { label: 'Något händer efter loopen', any: ['(efter|slut)[^.]*(loop|skriv|visa)', 'till sist', 'sen skriv'] },
    ],
    misconceptions: [], model: 'Se modellsvaret.', followUp: 'Vilka tre värden på guld skulle du testa först?',
  },
  'm14-e07': {
    ideas: [
      { label: 'Fördel: alla funktioner når värdena', any: ['(alla|lätt|enkel|överallt|slipp)[^.]*(når|kommer åt|använd|parametr|åtkomst|skicka)', 'fördel'] },
      { label: 'Nackdel: svårt att veta vem som ändrat', any: ['(svår|vem som helst|vilken (funktion )?som helst|överallt|råka)[^.]*(ändra|spår|veta|fel|hitta)', 'ändra[^.]*(var|överallt)'] },
      { label: 'Bättre: parametrar eller struct', any: ['parameter', 'parametr', 'struct', 'referens', 'skicka', 'i main'] },
    ],
    misconceptions: [{ label: 'Globala variabler är inte snabbare eller säkrare', any: ['global[^.]*(säkrare|bäst|snabbare)'], why: 'Problemet är att all kod kan ändra dem, så fel blir svåra att spåra.' }],
    model: 'Se modellsvaret.', followUp: 'Varför är en global const okej?',
  },
  'm19-e08': {
    ideas: [
      { label: 'a får en kopia', any: ['kopi'] },
      { label: 'b ändrar originalet', any: ['original', 'ändra[^.]*(riktig|på riktigt|spelaren|utanför)', 'referens'] },
      { label: 'c får bara läsa', any: ['(bara|endast)[^.]*läs', 'inte (få )?ändra', 'const[^.]*(läs|inte|skydd)'] },
      { label: 'När de används', any: ['(använd|till exempel|t\\.?ex|när)[^.]*(skada|damage|skriv|print|visa|ändra|läsa|stor)'] },
    ],
    misconceptions: [{ label: '& gör ingen kopia', any: ['& (gör|skapar|blir)[^.]*kopia'], why: '& gör tvärtom: funktionen arbetar med originalet utan att kopiera.' }],
    model: 'Se modellsvaret.', followUp: 'Vilken av dem väljer du för en funktion som skriver ut spelarens status?',
  },
  'm20-e08': {
    ideas: [
      { label: 'Nämner funktionen', any: ['buyitem', 'funktionen'] },
      { label: 'Villkoret: inventariet har plats', any: ['size', '10', 'full', 'plats', 'max'] },
      { label: 'Vad som händer när det är fullt', any: ['(full)[^.]*(false|inte|avbryt|nej|ingen)', 'return(era)? false', 'guld[^.]*inte', 'inte[^.]*(köp|dra)'] },
      { label: 'Begränsar ändringen', any: ['(ändra|rör) (inget|inte|bara)', 'inget annat', 'bara den'] },
      { label: 'Ber om förklaring eller test', any: ['förklara', 'test', 'exempel'] },
    ],
    misconceptions: [], model: 'Se modellsvaret.', followUp: 'Vilka två testfall visar att ändringen fungerar?',
  },
  'm21-e02': {
    ideas: [
      { label: 'En struct för uppdraget', any: ['struct', 'quest'] },
      { label: 'En lista med uppdrag', any: ['vector', 'lista', 'array'] },
      { label: 'Funktioner', any: ['funktion', 'void', '\\w+\\('] },
      { label: 'Referens där något ändras', any: ['&', 'referens'] },
      { label: 'main med meny eller loop', any: ['main', 'meny', 'loop', 'while'] },
    ],
    misconceptions: [], model: 'Se modellsvaret.', followUp: 'Vad händer om spelaren hämtar samma belöning två gånger?',
  },
};
