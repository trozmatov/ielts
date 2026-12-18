import type {
  ListeningContentPayload,
  ReadingContentPayload,
} from '@ielts/shared';

export interface PoolExerciseItem {
  id: string;
  skill: 'READING' | 'LISTENING';
  type: string;
  band: number;
  topic: string;
  cefr: string;
  status: 'BETA' | 'ACTIVE';
  payload: ReadingContentPayload | ListeningContentPayload;
  audioUrl?: string | null;
}

export const SAMPLE_EXERCISES: PoolExerciseItem[] = [
  {
    id: 'sample-reading-tfng',
    skill: 'READING',
    type: 'tfng',
    band: 6.5,
    topic: 'Environment',
    cefr: 'B2+',
    status: 'ACTIVE',
    payload: {
      type: 'tfng',
      title: 'Vertical Farming in Dense Cities',
      topic: 'Environment',
      band: 6.5,
      cefr: 'B2+',
      estimatedMinutes: 4,
      paragraphs: [
        {
          label: 'A',
          text: 'As global urban populations expand, traditional food supply chains face growing pressure to deliver fresh greens with minimal environmental impact. Indoor vertical farms stack hydroponic trays inside climate-controlled buildings near city centres.',
        },
        {
          label: 'B',
          text: 'Because nutrient-rich water is recirculated in closed loops, vertical farms typically consume up to 95 percent less water than open-field farms producing the same leafy vegetables. Moreover, sealed growing rooms eliminate the need for chemical pesticides.',
        },
        {
          label: 'C',
          text: 'However, high electricity consumption for artificial LED lighting remains a major economic obstacle, particularly in regions where renewable power is scarce or expensive.',
        },
      ],
      questions: [
        {
          id: 'q1',
          order: 1,
          prompt:
            'Vertical farms use significantly less water than traditional open-field agriculture.',
          options: [
            { id: 'TRUE', text: 'TRUE' },
            { id: 'FALSE', text: 'FALSE' },
            { id: 'NOT_GIVEN', text: 'NOT GIVEN' },
          ],
          correctAnswer: 'TRUE',
          evidenceQuote:
            'vertical farms typically consume up to 95 percent less water than open-field farms',
          explanationUz:
            "B paragrafda vertikal fermalar ochiq dalalarga qaraganda 95% gacha kamroq suv ishlatishi aniq yozilgan.",
        },
        {
          id: 'q2',
          order: 2,
          prompt:
            'Farmers inside sealed vertical rooms still spray small amounts of chemical pesticides.',
          options: [
            { id: 'TRUE', text: 'TRUE' },
            { id: 'FALSE', text: 'FALSE' },
            { id: 'NOT_GIVEN', text: 'NOT GIVEN' },
          ],
          correctAnswer: 'FALSE',
          evidenceQuote:
            'sealed growing rooms eliminate the need for chemical pesticides',
          explanationUz:
            "Matnda yopiq xonalar kimyoviy pestitsidlarga bo'lgan ehtiyojni butunlay yo'q qilishi ('eliminate') aytilgan, shuning uchun FALSE.",
        },
        {
          id: 'q3',
          order: 3,
          prompt:
            'Most European supermarkets prefer buying lettuce from vertical farms rather than local fields.',
          options: [
            { id: 'TRUE', text: 'TRUE' },
            { id: 'FALSE', text: 'FALSE' },
            { id: 'NOT_GIVEN', text: 'NOT GIVEN' },
          ],
          correctAnswer: 'NOT_GIVEN',
          evidenceQuote:
            'traditional food supply chains face growing pressure to deliver fresh greens',
          explanationUz:
            "Yevropa supermarketlarining qaysi birini afzal ko'rishi haqida matnda hech qanday ma'lumot berilmagan.",
        },
      ],
      extractedVocab: [
        {
          word: 'recirculated',
          partOfSpeech: 'verb',
          cefr: 'C1',
          definitionEn: 'Passed through a closed system again for reuse.',
          translationUz: 'qayta aylantirilgan',
          exampleEn: 'Filtered water is recirculated through the growing trays.',
          collocations: ['recirculated water'],
        },
        {
          word: 'obstacle',
          partOfSpeech: 'noun',
          cefr: 'B2',
          definitionEn: 'A difficulty that prevents or slows progress.',
          translationUz: "to'siq, qiyinchilik",
          exampleEn: 'High energy cost remains a major economic obstacle.',
          collocations: ['major obstacle', 'overcome an obstacle'],
        },
      ],
    },
  },
  {
    id: 'sample-reading-gap',
    skill: 'READING',
    type: 'sentence_completion',
    band: 6.0,
    topic: 'Science',
    cefr: 'B2',
    status: 'ACTIVE',
    payload: {
      type: 'sentence_completion',
      title: 'Bio-Inspired Cooling Architecture',
      topic: 'Science',
      band: 6.0,
      cefr: 'B2',
      estimatedMinutes: 4,
      paragraphs: [
        {
          label: 'A',
          text: 'Architects studying desert ecosystems have long admired how termite mounds maintain stable internal temperatures despite extreme heat outside. Tiny ventilation channels near the base draw in cool night air while warm air escapes through upper chimneys.',
        },
        {
          label: 'B',
          text: 'Inspired by this natural airflow, engineers designed commercial office blocks using heavy concrete slabs that absorb daytime heat from workers and computers. At night, automated vents flush the stored warmth outdoors, cutting air-conditioning demand by nearly half.',
        },
      ],
      questions: [
        {
          id: 'q1',
          order: 1,
          prompt: 'Termite mounds pull cool air inside through small _____ at the bottom.',
          wordLimit: 2,
          correctAnswer: 'ventilation channels',
          evidenceQuote: 'Tiny ventilation channels near the base draw in cool night air',
          explanationUz:
            "A paragrafda salqin havo pastdagi 'ventilation channels' orqali kirishi aytilgan (2 so'z).",
        },
        {
          id: 'q2',
          order: 2,
          prompt:
            'Modern office buildings use thick _____ to absorb heat produced during the day.',
          wordLimit: 2,
          correctAnswer: 'concrete slabs',
          evidenceQuote: 'heavy concrete slabs that absorb daytime heat',
          explanationUz:
            "B paragrafda kunduzgi issiqlikni yutish uchun 'concrete slabs' ishlatilishi yozilgan.",
        },
      ],
      extractedVocab: [
        {
          word: 'automated',
          partOfSpeech: 'adjective',
          cefr: 'B2',
          definitionEn: 'Operated by machines or computers rather than people.',
          translationUz: 'avtomatlashtirilgan',
          exampleEn: 'Automated vents open after sunset.',
          collocations: ['automated vents', 'automated system'],
        },
        {
          word: 'demand',
          partOfSpeech: 'noun',
          cefr: 'B2',
          definitionEn: 'The need or desire for something.',
          translationUz: 'talab, ehtiyoj',
          exampleEn: 'Passive cooling lowers electricity demand.',
          collocations: ['energy demand', 'reduce demand'],
        },
      ],
    },
  },
  {
    id: 'sample-listening-map',
    skill: 'LISTENING',
    type: 'map_labelling',
    band: 6.5,
    topic: 'Education',
    cefr: 'B2+',
    status: 'ACTIVE',
    audioUrl: null,
    payload: {
      type: 'map_labelling',
      title: 'Greenfield Campus Eco-Park Orientation',
      topic: 'Education',
      band: 6.5,
      cefr: 'B2+',
      estimatedMinutes: 5,
      accent: 'british',
      speakers: [
        {
          name: 'Claire',
          gender: 'female',
          accent: 'british',
          role: 'Campus Guide',
        },
      ],
      script: [
        {
          speaker: 'Claire',
          text: 'Welcome everyone to the Greenfield Eco-Park. We are standing at the Main Entrance at the bottom of the map. Directly to your left, opposite the Pond, you will find point A, which is our new Bike Shelter.',
          style: 'warm and informative',
        },
        {
          speaker: 'Claire',
          text: 'If you walk straight north past the Pond toward the Glasshouse, there is a small building tucked just behind the Glasshouse on the east side — point D is the Solar Lab.',
          style: 'clear and paced',
        },
      ],
      mapData: {
        title: 'Greenfield Eco-Park Map',
        width: 400,
        height: 300,
        landmarks: [
          { label: 'Main Entrance', x: 145, y: 245, w: 110, h: 36 },
          { label: 'Central Pond', x: 140, y: 140, w: 120, h: 60 },
          { label: 'Glasshouse', x: 130, y: 35, w: 140, h: 48 },
        ],
        points: [
          { label: 'A', x: 65, y: 170 },
          { label: 'B', x: 330, y: 170 },
          { label: 'C', x: 70, y: 65 },
          { label: 'D', x: 320, y: 60 },
          { label: 'E', x: 200, y: 108 },
        ],
      },
      questions: [
        {
          id: 'q1',
          order: 1,
          prompt: 'Bike Shelter',
          options: [
            { id: 'A', text: 'Nuqta A' },
            { id: 'B', text: 'Nuqta B' },
            { id: 'C', text: 'Nuqta C' },
            { id: 'D', text: 'Nuqta D' },
            { id: 'E', text: 'Nuqta E' },
          ],
          correctAnswer: 'A',
          evidenceQuote: 'Directly to your left, opposite the Pond, you will find point A, which is our new Bike Shelter.',
          explanationUz:
            "Main Entrance dan chap tomonda, hovuz ro'parasida joylashgan nuqta — A (Bike Shelter).",
        },
        {
          id: 'q2',
          order: 2,
          prompt: 'Solar Lab',
          options: [
            { id: 'A', text: 'Nuqta A' },
            { id: 'B', text: 'Nuqta B' },
            { id: 'C', text: 'Nuqta C' },
            { id: 'D', text: 'Nuqta D' },
            { id: 'E', text: 'Nuqta E' },
          ],
          correctAnswer: 'D',
          evidenceQuote: 'just behind the Glasshouse on the east side — point D is the Solar Lab.',
          explanationUz:
            "Glasshouse ning sharqiy (o'ng) tomonida joylashgan nuqta — D (Solar Lab).",
        },
      ],
      extractedVocab: [
        {
          word: 'orientation',
          partOfSpeech: 'noun',
          cefr: 'B2',
          definitionEn: 'An introductory tour or guide for newcomers.',
          translationUz: 'tanishtiruv, yo‘nalish berish',
          exampleEn: 'First-year students attended a campus orientation.',
          collocations: ['campus orientation'],
        },
      ],
    },
  },
  {
    id: 'sample-listening-form',
    skill: 'LISTENING',
    type: 'form_completion',
    band: 6.0,
    topic: 'Education',
    cefr: 'B2',
    status: 'ACTIVE',
    audioUrl: null,
    payload: {
      type: 'form_completion',
      title: 'City Library Study Room Booking',
      topic: 'Education',
      band: 6.0,
      cefr: 'B2',
      estimatedMinutes: 4,
      accent: 'australian',
      formTitle: 'Study Room Reservation',
      speakers: [
        { name: 'Liam', gender: 'male', accent: 'australian', role: 'Librarian' },
        { name: 'Sara', gender: 'female', accent: 'british', role: 'Student' },
      ],
      script: [
        {
          speaker: 'Sara',
          text: 'Hi, I would like to reserve a quiet room for Friday morning.',
          style: 'polite',
        },
        {
          speaker: 'Liam',
          text: 'Sure, Room 4B is free. Could you spell your surname? Is it Green with an e?',
          style: 'helpful',
        },
        {
          speaker: 'Sara',
          text: 'Actually, it is Brooks, B-R-O-O-K-S. And we will need a projector.',
          style: 'clear',
        },
      ],
      questions: [
        {
          id: 'q1',
          order: 1,
          prompt: 'Applicant surname: _____',
          wordLimit: 2,
          correctAnswer: 'Brooks',
          evidenceQuote: 'Actually, it is Brooks, B-R-O-O-K-S.',
          explanationUz:
            "Sara familiyasi Green emas, 'Brooks' ekanini harflab aytadi.",
        },
        {
          id: 'q2',
          order: 2,
          prompt: 'Requested equipment: _____',
          wordLimit: 2,
          correctAnswer: 'projector',
          evidenceQuote: 'And we will need a projector.',
          explanationUz:
            "Sara xonada 'projector' kerak bo'lishini aytadi.",
        },
      ],
      extractedVocab: [
        {
          word: 'reserve',
          partOfSpeech: 'verb',
          cefr: 'B1',
          definitionEn: 'To arrange for a room or seat to be kept for you.',
          translationUz: 'band qilmoq',
          exampleEn: 'Students can reserve study rooms online.',
          collocations: ['reserve a room'],
        },
      ],
    },
  },
];
