import type { AdaptiveQuestion } from '@ielts/shared';

export const PLACEMENT_GRAMMAR_BANK: AdaptiveQuestion[] = [
  {
    id: 'gv-40-1',
    band: 4.0,
    topic: 'Present Simple',
    prompt: 'Most university students _____ to the library before exams.',
    options: [
      { id: 'A', text: 'go' },
      { id: 'B', text: 'goes' },
      { id: 'C', text: 'going' },
      { id: 'D', text: 'gone' },
    ],
    correctAnswer: 'A',
    explanationUz: "Ko'plikdagi ega (students) bilan Present Simple da fe'l qo'shimchasiz 'go' shaklida keladi.",
  },
  {
    id: 'gv-40-2',
    band: 4.0,
    topic: 'Prepositions',
    prompt: 'The morning lecture starts _____ 9:00 a.m. in Room 204.',
    options: [
      { id: 'A', text: 'in' },
      { id: 'B', text: 'on' },
      { id: 'C', text: 'at' },
      { id: 'D', text: 'to' },
    ],
    correctAnswer: 'C',
    explanationUz: "Aniq soat vaqti oldidan har doim 'at' predlogi ishlatiladi.",
  },
  {
    id: 'gv-45-1',
    band: 4.5,
    topic: 'Past Simple',
    prompt: 'Last year, the city council _____ three new public parks.',
    options: [
      { id: 'A', text: 'opens' },
      { id: 'B', text: 'opened' },
      { id: 'C', text: 'will open' },
      { id: 'D', text: 'is opening' },
    ],
    correctAnswer: 'B',
    explanationUz: "'Last year' o'tgan zamon ko'rsatkichi bo'lgani uchun Past Simple ('opened') kerak.",
  },
  {
    id: 'gv-45-2',
    band: 4.5,
    topic: 'Comparatives',
    prompt: 'Public buses are usually _____ than private taxis.',
    options: [
      { id: 'A', text: 'cheaper' },
      { id: 'B', text: 'more cheap' },
      { id: 'C', text: 'cheapest' },
      { id: 'D', text: 'cheaply' },
    ],
    correctAnswer: 'A',
    explanationUz: "Qisqa sifatlar qiyosiy darajada '-er' ('cheaper') qo'shimchasini oladi.",
  },
  {
    id: 'gv-50-1',
    band: 5.0,
    topic: 'Present Perfect',
    prompt: 'Renewable energy production _____ rapidly since 2018.',
    options: [
      { id: 'A', text: 'grows' },
      { id: 'B', text: 'has grown' },
      { id: 'C', text: 'grew' },
      { id: 'D', text: 'was growing' },
    ],
    correctAnswer: 'B',
    explanationUz: "'Since 2018' hozirgacha davom etgan natijani bildiradi, shuning uchun Present Perfect ('has grown') ishlatiladi.",
  },
  {
    id: 'gv-50-2',
    band: 5.0,
    topic: 'Vocabulary',
    prompt: 'Regular exercise can _____ the risk of heart disease.',
    options: [
      { id: 'A', text: 'reduce' },
      { id: 'B', text: 'refuse' },
      { id: 'C', text: 'remain' },
      { id: 'D', text: 'repair' },
    ],
    correctAnswer: 'A',
    explanationUz: "'Reduce the risk' — xavfni kamaytirmoq collocation'i to'g'ri.",
  },
  {
    id: 'gv-55-1',
    band: 5.5,
    topic: 'Passive Voice',
    prompt: 'All submitted essays _____ by two independent examiners.',
    options: [
      { id: 'A', text: 'evaluate' },
      { id: 'B', text: 'are evaluated' },
      { id: 'C', text: 'evaluating' },
      { id: 'D', text: 'have evaluate' },
    ],
    correctAnswer: 'B',
    explanationUz: "Insholar imtihonchilar tomonidan baholanadi — majhul nisbat (Passive): 'are evaluated'.",
  },
  {
    id: 'gv-55-2',
    band: 5.5,
    topic: 'Linking Words',
    prompt: '_____ the heavy rainfall, the outdoor science fair continued as planned.',
    options: [
      { id: 'A', text: 'Although' },
      { id: 'B', text: 'Despite' },
      { id: 'C', text: 'However' },
      { id: 'D', text: 'Because' },
    ],
    correctAnswer: 'B',
    explanationUz: "Otli birikma ('the heavy rainfall') oldidan zidlik ma'nosida 'Despite' ishlatiladi.",
  },
  {
    id: 'gv-55-3',
    band: 5.5,
    topic: 'Conditionals',
    prompt: 'If municipalities invest in cycle lanes, traffic congestion _____ decrease.',
    options: [
      { id: 'A', text: 'will' },
      { id: 'B', text: 'would have' },
      { id: 'C', text: 'was' },
      { id: 'D', text: 'had' },
    ],
    correctAnswer: 'A',
    explanationUz: "Birinchi shart gapda (First Conditional) asosiy gapda 'will + V1' ishlatiladi.",
  },
  {
    id: 'gv-60-1',
    band: 6.0,
    topic: 'Relative Clauses',
    prompt: 'The research team, _____ findings were published yesterday, received a grant.',
    options: [
      { id: 'A', text: 'which' },
      { id: 'B', text: 'whom' },
      { id: 'C', text: 'whose' },
      { id: 'D', text: 'that' },
    ],
    correctAnswer: 'C',
    explanationUz: "Egalik ma'nosida ('jamoaning natijalari') 'whose' nisbiy olmoshi keladi.",
  },
  {
    id: 'gv-60-2',
    band: 6.0,
    topic: 'Academic Collocations',
    prompt: 'The survey revealed a _____ contrast between rural and urban internet speeds.',
    options: [
      { id: 'A', text: 'stark' },
      { id: 'B', text: 'heavy' },
      { id: 'C', text: 'tall' },
      { id: 'D', text: 'crowded' },
    ],
    correctAnswer: 'A',
    explanationUz: "'Stark contrast' — keskin farq ma'nosidagi tabiiy akademik collocation.",
  },
  {
    id: 'gv-60-3',
    band: 6.0,
    topic: 'Gerunds',
    prompt: 'Many employers are considering _____ flexible remote work policies.',
    options: [
      { id: 'A', text: 'to adopt' },
      { id: 'B', text: 'adopting' },
      { id: 'C', text: 'adopted' },
      { id: 'D', text: 'adopt' },
    ],
    correctAnswer: 'B',
    explanationUz: "'Consider' fe'lidan keyin har doim gerund (-ing) ishlatiladi.",
  },
  {
    id: 'gv-65-1',
    band: 6.5,
    topic: 'Modals of Deduction',
    prompt: 'The ancient canal system _____ have supported a population of over 50,000.',
    options: [
      { id: 'A', text: 'must' },
      { id: 'B', text: 'can' },
      { id: 'C', text: 'shall' },
      { id: 'D', text: 'ought' },
    ],
    correctAnswer: 'A',
    explanationUz: "O'tmishga oid kuchli mantiqiy xulosa uchun 'must have + V3' qo'llaniladi.",
  },
  {
    id: 'gv-65-2',
    band: 6.5,
    topic: 'Academic Vocabulary',
    prompt: 'Without strict regulation, short-term profits may _____ long-term sustainability.',
    options: [
      { id: 'A', text: 'undermine' },
      { id: 'B', text: 'undertake' },
      { id: 'C', text: 'underline' },
      { id: 'D', text: 'underestimate' },
    ],
    correctAnswer: 'A',
    explanationUz: "'Undermine sustainability' — barqarorlikka putur yetkazmoq.",
  },
  {
    id: 'gv-65-3',
    band: 6.5,
    topic: 'Participle Clauses',
    prompt: '_____ from a distance, the solar array resembles a dark blue lake.',
    options: [
      { id: 'A', text: 'Seeing' },
      { id: 'B', text: 'Seen' },
      { id: 'C', text: 'Having saw' },
      { id: 'D', text: 'To see' },
    ],
    correctAnswer: 'B',
    explanationUz: "Quyosh panellari uzoqdan ko'rinadi (majhul ma'no) — 'Seen from a distance'.",
  },
  {
    id: 'gv-70-1',
    band: 7.0,
    topic: 'Inversion',
    prompt: 'Not only _____ carbon emissions, but the new metro line also cut commute times.',
    options: [
      { id: 'A', text: 'it reduced' },
      { id: 'B', text: 'did it reduce' },
      { id: 'C', text: 'reduced it' },
      { id: 'D', text: 'it did reduce' },
    ],
    correctAnswer: 'B',
    explanationUz: "Gap 'Not only' bilan boshlanganda inversiya qoidasiga ko'ra 'did + ega + V1' ishlatiladi.",
  },
  {
    id: 'gv-70-2',
    band: 7.0,
    topic: 'C1 Vocabulary',
    prompt: 'Critics argue that the proposed tax reform will _____ existing income inequality.',
    options: [
      { id: 'A', text: 'exacerbate' },
      { id: 'B', text: 'exaggerate' },
      { id: 'C', text: 'evacuate' },
      { id: 'D', text: 'excavate' },
    ],
    correctAnswer: 'A',
    explanationUz: "'Exacerbate' — mavjud muammo yoki tengsizlikni yanada kuchaytirmoq.",
  },
  {
    id: 'gv-70-3',
    band: 7.0,
    topic: 'Mixed Conditionals',
    prompt: 'Had urban planners preserved the wetlands earlier, flooding _____ less severe today.',
    options: [
      { id: 'A', text: 'would be' },
      { id: 'B', text: 'will be' },
      { id: 'C', text: 'had been' },
      { id: 'D', text: 'would have been' },
    ],
    correctAnswer: 'A',
    explanationUz: "Mixed Conditional: o'tmishdagi shart ('Had ... preserved') + hozirgi natija ('would be ... today').",
  },
  {
    id: 'gv-75-1',
    band: 7.5,
    topic: 'Subjunctive / Formal',
    prompt: 'The ethics committee insisted that every participant _____ informed prior to testing.',
    options: [
      { id: 'A', text: 'is' },
      { id: 'B', text: 'be' },
      { id: 'C', text: 'was' },
      { id: 'D', text: 'were' },
    ],
    correctAnswer: 'B',
    explanationUz: "Rasmiy 'insist that + subject + bare infinitive' (Subjunctive) tuzilmasida 'be' keladi.",
  },
  {
    id: 'gv-75-2',
    band: 7.5,
    topic: 'C1+ Collocations',
    prompt: 'Automation has rendered several repetitive clerical tasks virtually _____.',
    options: [
      { id: 'A', text: 'obsolete' },
      { id: 'B', text: 'obstinate' },
      { id: 'C', text: 'obscure' },
      { id: 'D', text: 'obedient' },
    ],
    correctAnswer: 'A',
    explanationUz: "'Render obsolete' — eskirgan va keraksiz holga keltirmoq.",
  },
  {
    id: 'gv-80-1',
    band: 8.0,
    topic: 'Inversion & Concession',
    prompt: '_____ compelling the preliminary evidence may appear, larger trials are indispensable.',
    options: [
      { id: 'A', text: 'However' },
      { id: 'B', text: 'Despite' },
      { id: 'C', text: 'Whereas' },
      { id: 'D', text: 'Even' },
    ],
    correctAnswer: 'A',
    explanationUz: "'However + adjective + subject + verb' tuzilmasi 'qanchalik ... bo'lmasin' ma'nosini beradi.",
  },
  {
    id: 'gv-80-2',
    band: 8.0,
    topic: 'C2 Precision',
    prompt: 'The longitudinal study offers a _____ account of how bilingualism delays cognitive decline.',
    options: [
      { id: 'A', text: 'nuanced' },
      { id: 'B', text: 'negligent' },
      { id: 'C', text: 'notorious' },
      { id: 'D', text: 'nominal' },
    ],
    correctAnswer: 'A',
    explanationUz: "'Nuanced account' — nozik jihatlarni hisobga olgan chuqur tahlil.",
  },
  {
    id: 'gv-85-1',
    band: 8.5,
    topic: 'C2 Syntax',
    prompt: 'Scarcely _____ the legislation taken effect when unintended loopholes began to surface.',
    options: [
      { id: 'A', text: 'had' },
      { id: 'B', text: 'has' },
      { id: 'C', text: 'did' },
      { id: 'D', text: 'was' },
    ],
    correctAnswer: 'A',
    explanationUz: "'Scarcely had ... when ...' — Past Perfect bilan keladigan rasmiy inversiya.",
  },
  {
    id: 'gv-85-2',
    band: 8.5,
    topic: 'C2 Lexis',
    prompt: 'The author’s tone remains surprisingly _____, avoiding emotional bias throughout the debate.',
    options: [
      { id: 'A', text: 'dispassionate' },
      { id: 'B', text: 'disjointed' },
      { id: 'C', text: 'displaced' },
      { id: 'D', text: 'discredited' },
    ],
    correctAnswer: 'A',
    explanationUz: "'Dispassionate' — hissiyotlarga berilmagan, xolis va ob'ektiv.",
  },
];

export interface PlacementListeningSection {
  id: string;
  title: string;
  transcriptHint: string;
  questions: Array<{
    id: string;
    order: number;
    kind: 'form_completion' | 'mcq';
    prompt: string;
    wordLimit?: number;
    options?: Array<{ id: string; text: string }>;
    correctAnswer: string;
    explanationUz: string;
  }>;
}

export const PLACEMENT_LISTENING_SECTIONS: PlacementListeningSection[] = [
  {
    id: 'pl-list-1',
    title: 'Audio 1: Central Sports & Wellness Membership',
    transcriptHint:
      'Receptionist: Welcome to Central Wellness. Standard off-peak membership is 38 pounds per month, though students pay 29 pounds. We open at 6:30 a.m. Please bring a padlock for the lockers and write your postcode as CB4 9LT.',
    questions: [
      {
        id: 'pl-l-1',
        order: 1,
        kind: 'form_completion',
        prompt: 'Student monthly fee: £_____',
        wordLimit: 1,
        correctAnswer: '29',
        explanationUz: "Talabalar uchun oylik to'lov 29 funt qilib belgilangan.",
      },
      {
        id: 'pl-l-2',
        order: 2,
        kind: 'form_completion',
        prompt: 'Opening time: _____ a.m.',
        wordLimit: 1,
        correctAnswer: '6:30',
        explanationUz: 'Markaz ertalab 6:30 da ochiladi.',
      },
      {
        id: 'pl-l-3',
        order: 3,
        kind: 'form_completion',
        prompt: 'Required item for lockers: _____',
        wordLimit: 2,
        correctAnswer: 'padlock',
        explanationUz: "Shkafchalar uchun o'zingiz bilan 'padlock' (qulf) olib kelishingiz kerak.",
      },
      {
        id: 'pl-l-4',
        order: 4,
        kind: 'form_completion',
        prompt: 'Member postcode: _____',
        wordLimit: 2,
        correctAnswer: 'CB4 9LT',
        explanationUz: "Pochta indeksi 'CB4 9LT' deb aytildi.",
      },
      {
        id: 'pl-l-5',
        order: 5,
        kind: 'form_completion',
        prompt: 'Discounted plan type: _____ membership',
        wordLimit: 2,
        correctAnswer: 'off-peak',
        explanationUz: "Standart chegirmali reja 'off-peak' deb ataladi.",
      },
    ],
  },
  {
    id: 'pl-list-2',
    title: 'Audio 2: Coastal Wetland Conservation Seminar',
    transcriptHint:
      'Dr. Patel: While many people think tidal marshes only protect wildlife, our 5-year sensor study proved their main urban benefit is absorbing storm surges. Funding initially came from local fishers, but the regional water board now covers 70% of costs. Next month we will monitor salinity levels using floating drones.',
    questions: [
      {
        id: 'pl-l-6',
        order: 6,
        kind: 'mcq',
        prompt: 'What did Dr. Patel identify as the primary urban benefit of tidal marshes?',
        options: [
          { id: 'A', text: 'Increasing fish populations' },
          { id: 'B', text: 'Absorbing storm surges' },
          { id: 'C', text: 'Attracting summer tourists' },
        ],
        correctAnswer: 'B',
        explanationUz: "Tadqiqotning asosiy shahar foydasi bo'ron to'lqinlarini ('storm surges') yutish ekani aytildi.",
      },
      {
        id: 'pl-l-7',
        order: 7,
        kind: 'mcq',
        prompt: 'How long did the sensor study last?',
        options: [
          { id: 'A', text: 'Two years' },
          { id: 'B', text: 'Five years' },
          { id: 'C', text: 'Ten years' },
        ],
        correctAnswer: 'B',
        explanationUz: 'Sensor tadqiqoti 5 yil davom etgan.',
      },
      {
        id: 'pl-l-8',
        order: 8,
        kind: 'mcq',
        prompt: 'Who currently funds 70% of the project costs?',
        options: [
          { id: 'A', text: 'Local fishers' },
          { id: 'B', text: 'The regional water board' },
          { id: 'C', text: 'A university charity' },
        ],
        correctAnswer: 'B',
        explanationUz: "Hozirgi xarajatlarning 70 foizini 'regional water board' qoplaydi.",
      },
      {
        id: 'pl-l-9',
        order: 9,
        kind: 'mcq',
        prompt: 'What will researchers measure next month?',
        options: [
          { id: 'A', text: 'Salinity levels' },
          { id: 'B', text: 'Air temperature' },
          { id: 'C', text: 'Bird migration speed' },
        ],
        correctAnswer: 'A',
        explanationUz: "Keyingi oy sho'rlanish darajasi ('salinity levels') o'lchanadi.",
      },
      {
        id: 'pl-l-10',
        order: 10,
        kind: 'mcq',
        prompt: 'Which equipment will be used for the upcoming measurements?',
        options: [
          { id: 'A', text: 'Satellite cameras' },
          { id: 'B', text: 'Floating drones' },
          { id: 'C', text: 'Underwater cables' },
        ],
        correctAnswer: 'B',
        explanationUz: "O'lchash uchun suzuvchi dronlardan ('floating drones') foydalaniladi.",
      },
    ],
  },
];

export interface PlacementReadingPassage {
  id: string;
  title: string;
  paragraphs: Array<{ label: string; text: string }>;
  questions: Array<{
    id: string;
    order: number;
    kind: 'tfng' | 'matching_headings' | 'gap_fill';
    prompt: string;
    wordLimit?: number;
    options?: Array<{ id: string; text: string }>;
    correctAnswer: string;
    explanationUz: string;
  }>;
}

export const PLACEMENT_READING_PASSAGES: PlacementReadingPassage[] = [
  {
    id: 'pl-read-1',
    title: 'Matn 1: Urban Microforests and Heat Reduction',
    paragraphs: [
      {
        label: 'A',
        text: 'Rapidly growing cities often suffer from the urban heat island effect, where concrete surfaces trap solar radiation. To counter this, several municipalities have planted dense pocket forests—known as Miyawaki microforests—on vacant lots no larger than a tennis court.',
      },
      {
        label: 'B',
        text: 'Because native saplings are planted closely together in enriched soil, they compete for sunlight and grow up to ten times faster than conventional park trees. Within three years, a self-sustaining canopy forms, requiring almost no irrigation or weeding.',
      },
      {
        label: 'C',
        text: 'Infrared street measurements indicate that microforests can lower surrounding pavement temperatures by up to 4 degrees Celsius during summer afternoons. However, ecologists caution that small plots cannot replace large suburban watersheds.',
      },
    ],
    questions: [
      {
        id: 'pl-r-1',
        order: 1,
        kind: 'tfng',
        prompt: 'Miyawaki microforests require huge areas of open farmland inside cities.',
        options: [
          { id: 'TRUE', text: 'TRUE' },
          { id: 'FALSE', text: 'FALSE' },
          { id: 'NOT_GIVEN', text: 'NOT GIVEN' },
        ],
        correctAnswer: 'FALSE',
        explanationUz: "A paragrafda ular tennis kortidan katta bo'lmagan bo'sh yerlarga ekilishi yozilgan.",
      },
      {
        id: 'pl-r-2',
        order: 2,
        kind: 'tfng',
        prompt: 'Closely planted native saplings grow substantially faster than ordinary park trees.',
        options: [
          { id: 'TRUE', text: 'TRUE' },
          { id: 'FALSE', text: 'FALSE' },
          { id: 'NOT_GIVEN', text: 'NOT GIVEN' },
        ],
        correctAnswer: 'TRUE',
        explanationUz: "B paragrafda ularning 10 barobar tezroq o'sishi tasdiqlangan.",
      },
      {
        id: 'pl-r-3',
        order: 3,
        kind: 'tfng',
        prompt: 'Most city residents prefer microforests over public swimming pools.',
        options: [
          { id: 'TRUE', text: 'TRUE' },
          { id: 'FALSE', text: 'FALSE' },
          { id: 'NOT_GIVEN', text: 'NOT GIVEN' },
        ],
        correctAnswer: 'NOT_GIVEN',
        explanationUz: "Aholining suzish havzalariga nisbatan munosabati matnda berilmagan.",
      },
      {
        id: 'pl-r-4',
        order: 4,
        kind: 'gap_fill',
        prompt: 'In dense microforests, young trees compete for _____ in enriched soil.',
        wordLimit: 1,
        correctAnswer: 'sunlight',
        explanationUz: "B paragrafda ko'chatlar 'sunlight' (quyosh nuri) uchun raqobatlashishi yozilgan.",
      },
      {
        id: 'pl-r-5',
        order: 5,
        kind: 'gap_fill',
        prompt: 'Summer measurements show pavement temperatures drop by up to 4 _____ near microforests.',
        wordLimit: 2,
        correctAnswer: 'degrees Celsius',
        explanationUz: "C paragrafga ko'ra harorat 4 'degrees Celsius' gacha pasayadi.",
      },
    ],
  },
  {
    id: 'pl-read-2',
    title: 'Matn 2: The Rise of Night Trains in Europe',
    paragraphs: [
      {
        label: 'A',
        text: 'After decades of decline caused by budget airlines, overnight sleeper trains are returning across European rail networks. Passengers increasingly value waking up directly in a city centre without airport security delays.',
      },
      {
        label: 'B',
        text: 'Operating cross-border night services remains financially complex because railway operators must pay track-access charges to multiple national infrastructure agencies and adapt locomotives to varying electrical voltages.',
      },
      {
        label: 'C',
        text: 'Environmental ministries view sleeper rail as an effective climate policy tool. A single overnight rail journey emits roughly one-tenth of the carbon dioxide produced by an equivalent short-haul flight.',
      },
    ],
    questions: [
      {
        id: 'pl-r-6',
        order: 6,
        kind: 'matching_headings',
        prompt: 'Choose the best heading for Paragraph A:',
        options: [
          { id: 'i', text: 'i. Technical and cross-border cost hurdles' },
          { id: 'ii', text: 'ii. Renewed passenger demand for city-centre arrivals' },
          { id: 'iii', text: 'iii. Significant carbon savings over air travel' },
          { id: 'iv', text: 'iv. History of steam locomotives' },
        ],
        correctAnswer: 'ii',
        explanationUz: 'A paragraf yo‘lovchilarning aeroport navbatlarisiz shahar markaziga yetib borishga qiziqishi haqida.',
      },
      {
        id: 'pl-r-7',
        order: 7,
        kind: 'matching_headings',
        prompt: 'Choose the best heading for Paragraph B:',
        options: [
          { id: 'i', text: 'i. Technical and cross-border cost hurdles' },
          { id: 'ii', text: 'ii. Renewed passenger demand for city-centre arrivals' },
          { id: 'iii', text: 'iii. Significant carbon savings over air travel' },
          { id: 'iv', text: 'iv. History of steam locomotives' },
        ],
        correctAnswer: 'i',
        explanationUz: "B paragraf temiryo'l to'lovlari va elektr kuchlanishi farqlari kabi moliyaviy-texnik to'siqlarni yoritadi.",
      },
      {
        id: 'pl-r-8',
        order: 8,
        kind: 'matching_headings',
        prompt: 'Choose the best heading for Paragraph C:',
        options: [
          { id: 'i', text: 'i. Technical and cross-border cost hurdles' },
          { id: 'ii', text: 'ii. Renewed passenger demand for city-centre arrivals' },
          { id: 'iii', text: 'iii. Significant carbon savings over air travel' },
          { id: 'iv', text: 'iv. History of steam locomotives' },
        ],
        correctAnswer: 'iii',
        explanationUz: 'C paragraf tungi poyezdlarning qisqa parvozlarga nisbatan 10 barobar kam karbonat chiqarishini ko‘rsatadi.',
      },
      {
        id: 'pl-r-9',
        order: 9,
        kind: 'gap_fill',
        prompt: 'Sleeper train operators must adjust trains to different _____ across borders.',
        wordLimit: 2,
        correctAnswer: 'electrical voltages',
        explanationUz: "B paragrafda lokomotivlarni turli 'electrical voltages' ga moslash zarurligi yozilgan.",
      },
      {
        id: 'pl-r-10',
        order: 10,
        kind: 'tfng',
        prompt: 'An overnight train produces roughly 10% of the carbon emissions of a similar short flight.',
        options: [
          { id: 'TRUE', text: 'TRUE' },
          { id: 'FALSE', text: 'FALSE' },
          { id: 'NOT_GIVEN', text: 'NOT GIVEN' },
        ],
        correctAnswer: 'TRUE',
        explanationUz: "C paragrafda 'one-tenth' (ya'ni 10%) karbonat angidrid chiqarishi yozilgan.",
      },
    ],
  },
];

export const PLACEMENT_WRITING_PROMPT = {
  title: 'Placement Writing (Task 2 uslubida)',
  prompt:
    'Some people believe university education should be free for all students, while others think students should pay part of their tuition fees. Write one well-structured paragraph (120–150 words) explaining your opinion with reasons and an example.',
  minWords: 120,
  maxWords: 150,
};

export const PLACEMENT_SPEAKING_PROMPTS = {
  part1: [
    {
      id: 'sp-p1-1',
      question: 'Do you live in a big city or a smaller town, and what do you like most about it?',
    },
    {
      id: 'sp-p1-2',
      question: 'How do you usually spend your weekends when you are not studying or working?',
    },
    {
      id: 'sp-p1-3',
      question: 'Do you prefer learning new skills from books, videos, or a teacher? Why?',
    },
  ],
  part2: {
    title: 'Describe a useful skill you learned recently',
    bullets: [
      'what the skill is',
      'how and where you learned it',
      'what challenges you faced at first',
      'and explain why this skill is important for your future.',
    ],
    prepSeconds: 60,
    speakSeconds: 60,
  },
};
