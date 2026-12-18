import type { AdaptiveQuestion } from '@ielts/shared';

export interface PlacementBankData {
  grammarVocab: AdaptiveQuestion[];
  listening: Array<{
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
  }>;
  reading: Array<{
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
  }>;
  writing: {
    title: string;
    prompt: string;
    minWords: number;
    maxWords: number;
  };
  speaking: {
    part1: Array<{ id: string; question: string }>;
    part2: {
      title: string;
      bullets: string[];
      prepSeconds: number;
      speakSeconds: number;
    };
  };
}

export const PLACEMENT_DEMO_BANK: PlacementBankData = {
  grammarVocab: [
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
      explanationUz: "Ko'plikdagi ega bilan Present Simple da fe'l 'go' shaklida keladi.",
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
      explanationUz: "Aniq soat vaqti oldidan 'at' ishlatiladi.",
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
      explanationUz: "'Last year' o'tgan zamon ko'rsatkichi.",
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
      explanationUz: "Qisqa sifat qiyosiy darajada 'cheaper' bo'ladi.",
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
      explanationUz: "'Since 2018' bilan Present Perfect ('has grown') kerak.",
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
      explanationUz: "'Reduce the risk' tabiiy collocation.",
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
      explanationUz: "Majhul nisbat: 'are evaluated'.",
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
      explanationUz: "Otli birikma oldidan 'Despite' keladi.",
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
      explanationUz: "First Conditional da 'will' ishlatiladi.",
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
      explanationUz: "Egalik ma'nosida 'whose' ishlatiladi.",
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
      explanationUz: "'Stark contrast' — keskin farq.",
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
      explanationUz: "'Consider' dan keyin gerund (-ing) keladi.",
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
      explanationUz: "'Must have + V3' — kuchli xulosa.",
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
      explanationUz: "'Undermine' — putur yetkazmoq.",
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
      explanationUz: "'Not only' bilan inversiya: 'did it reduce'.",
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
      explanationUz: "'Exacerbate' — muammoni kuchaytirmoq.",
    },
    {
      id: 'gv-75-1',
      band: 7.5,
      topic: 'Subjunctive',
      prompt: 'The ethics committee insisted that every participant _____ informed prior to testing.',
      options: [
        { id: 'A', text: 'is' },
        { id: 'B', text: 'be' },
        { id: 'C', text: 'was' },
        { id: 'D', text: 'were' },
      ],
      correctAnswer: 'B',
      explanationUz: "'Insist that ... be' rasmiy subjunctive.",
    },
    {
      id: 'gv-80-1',
      band: 8.0,
      topic: 'Concession',
      prompt: '_____ compelling the preliminary evidence may appear, larger trials are indispensable.',
      options: [
        { id: 'A', text: 'However' },
        { id: 'B', text: 'Despite' },
        { id: 'C', text: 'Whereas' },
        { id: 'D', text: 'Even' },
      ],
      correctAnswer: 'A',
      explanationUz: "'However + sifat + ega' — qanchalik bo'lmasin.",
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
      explanationUz: "'Scarcely had ... when ...' inversiyasi.",
    },
  ],
  listening: [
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
          explanationUz: 'Talabalar uchun oylik narx 29 funt.',
        },
        {
          id: 'pl-l-2',
          order: 2,
          kind: 'form_completion',
          prompt: 'Opening time: _____ a.m.',
          wordLimit: 1,
          correctAnswer: '6:30',
          explanationUz: 'Ertalab 6:30 da ochiladi.',
        },
        {
          id: 'pl-l-3',
          order: 3,
          kind: 'form_completion',
          prompt: 'Required item for lockers: _____',
          wordLimit: 2,
          correctAnswer: 'padlock',
          explanationUz: "Shkafchalar uchun 'padlock' kerak.",
        },
        {
          id: 'pl-l-4',
          order: 4,
          kind: 'form_completion',
          prompt: 'Member postcode: _____',
          wordLimit: 2,
          correctAnswer: 'CB4 9LT',
          explanationUz: "Pochta indeksi 'CB4 9LT'.",
        },
        {
          id: 'pl-l-5',
          order: 5,
          kind: 'form_completion',
          prompt: 'Discounted plan type: _____ membership',
          wordLimit: 2,
          correctAnswer: 'off-peak',
          explanationUz: "'off-peak' rejasi.",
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
          explanationUz: 'Asosiy foyda — storm surges (to‘lqinlarni yutish).',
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
          explanationUz: '5 yillik tadqiqot.',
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
          explanationUz: 'The regional water board.',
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
          explanationUz: 'Salinity levels (sho‘rlanish darajasi).',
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
          explanationUz: 'Floating drones.',
        },
      ],
    },
  ],
  reading: [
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
          explanationUz: "Tennis kortidan katta bo'lmagan bo'sh yerlarga ekiladi.",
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
          explanationUz: "10 barobar tezroq o'sadi.",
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
          explanationUz: "Matnda bu haqda ma'lumot yo'q.",
        },
        {
          id: 'pl-r-4',
          order: 4,
          kind: 'gap_fill',
          prompt: 'In dense microforests, young trees compete for _____ in enriched soil.',
          wordLimit: 1,
          correctAnswer: 'sunlight',
          explanationUz: "Matnda 'sunlight' deb yozilgan.",
        },
        {
          id: 'pl-r-5',
          order: 5,
          kind: 'gap_fill',
          prompt: 'Summer measurements show pavement temperatures drop by up to 4 _____ near microforests.',
          wordLimit: 2,
          correctAnswer: 'degrees Celsius',
          explanationUz: "'degrees Celsius'.",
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
          explanationUz: 'A paragraf shahar markaziga qulay yetib borish talabini yoritadi.',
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
          explanationUz: "B paragraf texnik va moliyaviy to'siqlar haqida.",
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
          explanationUz: 'C paragraf karbonat chiqindilarini kamaytirish haqida.',
        },
        {
          id: 'pl-r-9',
          order: 9,
          kind: 'gap_fill',
          prompt: 'Sleeper train operators must adjust trains to different _____ across borders.',
          wordLimit: 2,
          correctAnswer: 'electrical voltages',
          explanationUz: "'electrical voltages'.",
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
          explanationUz: "One-tenth = 10%.",
        },
      ],
    },
  ],
  writing: {
    title: 'Placement Writing (Task 2 uslubida)',
    prompt:
      'Some people believe university education should be free for all students, while others think students should pay part of their tuition fees. Write one well-structured paragraph (120–150 words) explaining your opinion with reasons and an example.',
    minWords: 120,
    maxWords: 150,
  },
  speaking: {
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
  },
};
