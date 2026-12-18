import type {
  SpeakingContentPayload,
  WritingContentPayload,
} from '@ielts/shared';

export interface WritingSampleItem {
  id: string;
  skill: 'WRITING';
  payload: WritingContentPayload;
}

export interface SpeakingSampleItem {
  id: string;
  skill: 'SPEAKING';
  payload: SpeakingContentPayload;
}

export const WRITING_SAMPLES: WritingSampleItem[] = [
  {
    id: 'sample-writing-task1',
    skill: 'WRITING',
    payload: {
      type: 'task1_full',
      title: 'Writing Task 1: Shahar transporti statistikasi (Chart.js)',
      topic: 'Environment',
      band: 6.5,
      cefr: 'B2+',
      prompt:
        'The bar chart below compares the percentage of commuters using public transit versus private cars in three years. Summarise the main trends and make comparisons where relevant.',
      chartData: {
        chartType: 'bar',
        title: 'Daily Commuters by Transport Mode (%)',
        unit: '%',
        labels: ['2015', '2020', '2025'],
        datasets: [
          { label: 'Public Transit (%)', data: [32, 41, 54] },
          { label: 'Private Cars (%)', data: [58, 46, 31] },
        ],
      },
      minWords: 150,
      maxWords: 220,
      tipsUz: [
        'Birinchi xatboshida grafik mavzusini parafraz qiling.',
        'Overview (umumiy tendensiya) da asosiy o‘sish va pasayishni raqamlarsiz yozing.',
      ],
      modelAnswers: {
        band6:
          'The bar chart shows the percentage of people using public transit and private cars in 2015, 2020, and 2025. Overall, public transit became more popular while private car use decreased. In 2015, private cars were the most common at 58%, whereas public transit was 32%. By 2020, cars dropped to 46% and transit rose to 41%. Finally, in 2025, public transit reached 54% and private cars fell to 31%.',
        band7:
          'The bar chart illustrates shifts in daily commuting preferences between public transit and private cars across three years: 2015, 2020, and 2025. Overall, reliance on private cars declined steadily, whereas public transit usage rose consistently to become the dominant option by 2025. In 2015, nearly three-fifths of commuters (58%) drove private cars compared with 32% using transit. By 2025, this pattern had reversed, with transit reaching 54% and car use falling to 31%.',
        band8:
          'The grouped bar chart compares the proportion of daily commuters travelling by public transit and private vehicles in 2015, 2020, and 2025. Overall, a pronounced modal shift occurred over the decade: private car dependency dropped sharply, while public transport expanded to overtake cars as the primary commuting choice. Whereas private cars dominated in 2015 at 58%—almost double the share of transit (32%)—the gap narrowed markedly by 2020 (46% vs. 41%) before reversing decisively in 2025 (54% vs. 31%).',
      },
    },
  },
  {
    id: 'sample-writing-task2',
    skill: 'WRITING',
    payload: {
      type: 'task2_full',
      title: 'Writing Task 2: Masofaviy taʼlim va universitetlar',
      topic: 'Education',
      band: 7.0,
      cefr: 'C1',
      prompt:
        'Online courses are replacing traditional classroom lectures in many universities. Do the advantages of this development outweigh the disadvantages?',
      minWords: 250,
      maxWords: 320,
      tipsUz: [
        'Kirish qismida o‘z pozitsiyangizni aniq bildiring (outweigh yoki yo‘q).',
        'Har bir body paragrafda bitta asosiy g‘oya va aniq misol keltiring.',
      ],
      modelAnswers: {
        band6:
          'Nowadays, many universities use online courses instead of normal lectures. Although students may feel lonely at home, I think the advantages are greater because online study saves money and time...',
        band7:
          'The rapid expansion of digital learning platforms has transformed higher education, prompting debate over whether online instruction surpasses traditional lectures. While reduced face-to-face interaction presents challenges, I believe the benefits of flexibility and broader access clearly outweigh the drawbacks...',
        band8:
          'As higher education increasingly adopts virtual instruction, traditional lecture halls are no longer the sole gateway to a university degree. Although digital delivery can dilute spontaneous peer collaboration, its capacity to democratize access and personalize pacing renders its advantages decisively stronger...',
      },
    },
  },
  {
    id: 'sample-writing-paraphrase',
    skill: 'WRITING',
    payload: {
      type: 'paraphrase',
      title: 'Writing Micro: Savolni parafraz qilish',
      topic: 'Technology',
      band: 6.0,
      cefr: 'B2',
      prompt:
        'Quyidagi IELTS Task 2 jumlasini sinonimlar va boshqa grammatik tuzilma yordamida qayta yozing:',
      sourceText:
        'Many people think governments should spend more money on public transport than on new roads.',
      minWords: 12,
      maxWords: 45,
      tipsUz: [
        '"spend more money on" o‘rniga "allocate greater funding to" ishlatishingiz mumkin.',
        '"Many people think" -> "It is widely argued that..."',
      ],
      modelAnswers: {
        band6:
          'A large number of citizens believe authorities ought to invest more funds in public transit instead of constructing new highways.',
        band7:
          'It is widely argued that state budgets should prioritize public transportation infrastructure rather than expanding road networks.',
        band8:
          'There is a widespread view that governments ought to allocate greater public expenditure to mass transit systems at the expense of new road construction.',
      },
    },
  },
];

export const SPEAKING_SAMPLES: SpeakingSampleItem[] = [
  {
    id: 'sample-speaking-part2',
    skill: 'SPEAKING',
    payload: {
      type: 'part2_cue_card',
      title: 'Speaking Part 2: Cue Card (Ekologik odat)',
      topic: 'Environment',
      band: 6.5,
      cefr: 'B2+',
      questions: ['Describe an eco-friendly habit you adopted recently.'],
      cueCard: {
        title: 'Describe an environmentally friendly habit you started recently',
        bullets: [
          'what the habit is',
          'when and why you started it',
          'whether it was easy or difficult to maintain',
          'and explain how you feel about continuing it.',
        ],
        prepSeconds: 60,
        speakSeconds: 120,
      },
      tipsUz: [
        'Barcha 4 ta bandni qamrab oling va bitta shaxsiy voqea qo‘shing.',
        'To‘xtab qolmaslik uchun "To be honest...", "What struck me was..." iboralarini ishlating.',
      ],
      modelAnswers: {
        band6:
          'Recently I started using a reusable water bottle instead of buying plastic bottles every day. I started it three months ago because I saw too much plastic trash in our park. At first I sometimes forgot it at home, but now it is an easy habit.',
        band7:
          'A practical eco-friendly habit I adopted about six months ago is carrying my own insulated bottle and fabric tote bag whenever I commute or shop. What triggered this change was noticing how many single-use plastics I threw away each week. Initially it required a bit of discipline to pack them every morning, yet now it feels completely automatic.',
        band8:
          'One sustainable routine I have consciously integrated into my daily life over the past year is eliminating single-use takeaway containers by bringing my own reusable flask and cloth bags. I was prompted to make this shift after reading a report on municipal landfill pressure. Although remembering to carry them initially felt inconvenient, the habit quickly became second nature and gives me a tangible sense of responsibility.',
      },
    },
  },
  {
    id: 'sample-speaking-part1',
    skill: 'SPEAKING',
    payload: {
      type: 'part1',
      title: 'Speaking Part 1: Kundalik odatlar va texnologiya',
      topic: 'Technology',
      band: 6.0,
      cefr: 'B2',
      questions: [
        'How much time do you usually spend using your smartphone each day, and what do you mostly use it for?',
      ],
      tipsUz: [
        'Javobingiz 2–4 ta to‘liq gapdan iborat bo‘lsin: qisqa javob + sabab + misol.',
      ],
      modelAnswers: {
        band6:
          'I spend around three hours a day on my phone, mostly for studying English, reading news, and messaging my family.',
        band7:
          'On average, I spend roughly two to three hours on my smartphone daily. Apart from staying in touch with relatives, I rely on it extensively for listening to academic podcasts during my commute.',
        band8:
          'I probably average around two hours of screen time a day, though I try to keep it purposeful. Beyond coordinating with colleagues and family, my phone serves primarily as a portable study tool for spaced-repetition flashcards and audio lectures.',
      },
    },
  },
  {
    id: 'sample-speaking-shadowing',
    skill: 'SPEAKING',
    payload: {
      type: 'shadowing',
      title: 'Speaking: Shadowing (Eshit va takrorla)',
      topic: 'Education',
      band: 7.0,
      cefr: 'C1',
      questions: ['Audio ritmi va intonatsiyasiga ergashib matnni baland ovozda takrorlang:'],
      shadowingText:
        'To be completely honest, investing in public libraries brings lasting benefits to the whole community, because it gives young learners quiet study spaces and equal access to reliable information.',
      tipsUz: [
        'So‘zlar orasidagi bog‘lanish (linking) va urg‘uli so‘zlarga eʼtibor bering.',
      ],
      modelAnswers: {
        band6: 'Clear pronunciation of each phrase with steady pacing.',
        band7: 'Natural stress on "lasting benefits", "whole community", and "equal access".',
        band8: 'Smooth connected speech and rising-falling intonation across the "because" clause.',
      },
    },
  },
];
