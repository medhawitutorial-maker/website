export const INSTITUTE_INFO = {
  name: 'MEDHAWI TUTORIAL',
  hindiName: 'मेधावी ट्यूटोरियल',
  directorName: 'CK Jha Sir',
  location: 'बघवा (Baghwa)',
  hindiMotto: 'ज्ञान से सफलता तक',
  englishTagline: 'A STEP TOWARDS YOUR BRIGHT FUTURE',
  bannerTitle: 'ACADEMIC & COMPETITION CLASSES',
  values: ['FOCUS', 'DISCIPLINE', 'SUCCESS'],
  mottoTriad: ['LEARN', 'UNDERSTAND', 'ACHIEVE'],
  phone: '9279914292',
  phoneHref: 'tel:+919279914292',
  whatsappHref:
    'https://wa.me/919279914292?text=Namaste%20CK%20Jha%20Sir%20%2F%20Medhawi%20Tutorial%2C%20I%20would%20like%20to%20enquire%20about%20admission%20and%20courses.',
};

export const COURSE_TRACKS = [
  {
    id: 'ACADEMIC_HINDI',
    label: 'Academic (Hindi Medium)',
    shortLabel: 'Hindi Medium',
    description:
      'बिहार बोर्ड एवं राज्य बोर्ड — Class 6, 7, 8, 9, 10, Class 11 & 12 (Science & Arts) + Test Series',
  },
  {
    id: 'ACADEMIC_ENGLISH',
    label: 'Academic (English Medium)',
    shortLabel: 'English Medium',
    description:
      'CBSE / ICSE / Board — Class 6, 7, 8, 9, 10, Class 11 & 12 (Science & Arts) + Test Series',
  },
  {
    id: 'COMPETITION',
    label: 'Competitive Exams',
    shortLabel: 'Competitive',
    description: 'SSC, Banking, Railway, Defence, State Exams & Competitive Test Series',
  },
];

export const ACADEMIC_CLASSES = [
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11 (Science)',
  'Class 11 (Arts)',
  'Class 12 (Science)',
  'Class 12 (Arts)',
];

export const COMPETITIVE_STREAMS = [
  'SSC',
  'BANK',
  'RAILWAY',
  'DEFENCE',
  'STATE EXAMS',
  'OTHER EXAMS',
];

export function resolveCourseTrack(item) {
  const rawTrack = (item?.track || '').toUpperCase();
  const rawCat = (item?.category || item?.subject || '').toUpperCase();
  if (rawTrack === 'ACADEMIC_HINDI' || rawCat.includes('HINDI MEDIUM')) {
    return 'ACADEMIC_HINDI';
  }
  if (rawTrack === 'ACADEMIC_ENGLISH' || rawCat.includes('ENGLISH MEDIUM')) {
    return 'ACADEMIC_ENGLISH';
  }
  return 'COMPETITION';
}

export function resolveCourseSubCategory(item, track) {
  if (item?.subCategory) {
    if (item.subCategory === 'Class 6 to 12') return 'Class 10';
    if (item.subCategory === 'Class 11 & 12 (Science)') return 'Class 12 (Science)';
    if (item.subCategory === 'Class 11 & 12 (Arts)') return 'Class 12 (Arts)';
    return item.subCategory;
  }
  const cat = (item?.category || '').toUpperCase();
  if (track === 'COMPETITION') {
    const match = COMPETITIVE_STREAMS.find((s) => cat.includes(s));
    return match || 'SSC';
  }
  const clsMatch = ACADEMIC_CLASSES.find((cls) => cat.includes(cls.toUpperCase()));
  return clsMatch || 'Class 10';
}

export const SUNDAY_TEST_SERIES = {
  hindiTitle: 'मेधावी ट्यूटोरियल',
  byLine: 'by CK JHA SIR',
  headline: 'निःशुल्क टेस्ट सीरीज',
  englishSubtitle: 'Free Mega Weekly Competition & Academic Test Series',
  frequency: 'प्रत्येक रविवार (Every Sunday)',
  timing: 'सुबह 10:00 बजे से 12:00 बजे तक (10:00 AM – 12:00 PM)',
  venue: 'बघवा हाई स्कूल मैदान (Baghwa High School Ground)',
  invitation: 'अतः सभी जनरल कम्पीटीशन एवं एकेडमिक की तैयारी करने वाले विद्यार्थी जरूर भाग लें।',
  highlights: [
    'अपनी तैयारी को परखें',
    'प्रदर्शन का मूल्यांकन करें',
    'सफलता की ओर बढ़ें',
  ],
  footerLocation: 'मेधावी ट्यूटोरियल, बघवा',
};

export const TOP_PILLARS = [
  {
    id: 'quality',
    title: 'Quality Education',
    subtitle: 'Structured basic-to-advanced curriculum for Academic Boards & Competition.',
    badge: '01',
  },
  {
    id: 'faculty',
    title: 'Experienced Faculty',
    subtitle: 'Led by CK Jha Sir with crystal-clear concept building & smart exam tricks.',
    badge: '02',
  },
  {
    id: 'results',
    title: 'Better Results',
    subtitle: 'Consistent speed, accuracy, and rank improvement through weekly tests.',
    badge: '03',
  },
];

export const CORE_FEATURES = [
  {
    id: 'digital-board',
    title: 'Digital Board Teaching',
    subtitle: 'FROM BASIC TO ADVANCED',
    description:
      'Interactive smart-board visual classes that break down Quant, Reasoning, GS, Science, Arts, and Board concepts step-by-step from zero level.',
    highlights: ['Visual Concept Animations', 'PDF Class Notes Export', 'Hindi & English Medium'],
    accent: 'saffron',
  },
  {
    id: 'doubt-clearing',
    title: 'Doubt Clearing Session',
    subtitle: 'PERSONAL ATTENTION',
    description:
      'Dedicated one-on-one doubt counters with CK Jha Sir after every topic so both Academic and Competitive students move forward with confidence.',
    highlights: ['Daily Doubt Desk', '1-on-1 Mentor Guidance', 'Weak-Topic Revision'],
    accent: 'navy',
  },
  {
    id: 'regular-test',
    title: 'Regular Test & Practice',
    subtitle: 'FOR BETTER PERFORMANCE',
    description:
      'Chapter-wise practice sheets, Free Sunday Mega Test Series at Baghwa High School Ground, and full-length OMR/Board mock analysis.',
    highlights: ['Free Sunday Test Series', 'Board & PYQ Drills', 'Score & Rank Tracking'],
    accent: 'gold',
  },
];

export const QUIZ_QUESTIONS = {
  'academic-hindi': [
    {
      q: 'समतल दर्पण द्वारा बना प्रतिबिम्ब हमेशा कैसा होता है?',
      options: ['वास्तविक और उल्टा', 'आभासी और सीधा', 'वास्तविक और सीधा', 'आभासी और उल्टा'],
      answer: 1,
      explanation: 'समतल दर्पण (Plane Mirror) हमेशा वस्तु के बराबर आकार का आभासी और सीधा प्रतिबिम्ब बनाता है।',
    },
    {
      q: 'यदि द्विघात समीकरण x² - 5x + 6 = 0 हो, तो इसके शून्यक (roots) क्या होंगे?',
      options: ['2, 3', '-2, -3', '1, 6', '2, -3'],
      answer: 0,
      explanation: 'x² - 5x + 6 = (x - 2)(x - 3) = 0 ⇒ x = 2 और 3।',
    },
    {
      q: 'प्रकाश संश्लेषण (Photosynthesis) की क्रिया में पौधे कौन-सी गैस बाहर छोड़ते हैं?',
      options: ['कार्बन डाइऑक्साइड', 'नाइट्रोजन', 'ऑक्सीजन', 'हाइड्रोजन'],
      answer: 2,
      explanation: 'पौधे सूर्य के प्रकाश में CO₂ और जल से भोजन बनाते हैं तथा ऑक्सीजन (O₂) मुक्त करते हैं।',
    },
  ],
  'academic-english': [
    {
      q: 'Which gas is produced when a metal reacts with dilute hydrochloric acid?',
      options: ['Oxygen', 'Nitrogen', 'Hydrogen', 'Carbon Dioxide'],
      answer: 2,
      explanation: 'Metals above hydrogen in the reactivity series displace H₂ gas from dilute acids (e.g., Zn + 2HCl → ZnCl₂ + H₂).',
    },
    {
      q: 'What is the value of sin²30° + cos²30°?',
      options: ['0', '1/2', '1', '√3/2'],
      answer: 2,
      explanation: 'By the fundamental trigonometric identity, sin²θ + cos²θ = 1 for every angle θ.',
    },
    {
      q: 'Identify the powerhouse of the eukaryotic cell:',
      options: ['Ribosome', 'Golgi Apparatus', 'Mitochondria', 'Lysosome'],
      answer: 2,
      explanation: 'Mitochondria generate cellular energy in the form of ATP through aerobic respiration.',
    },
  ],
  ssc: [
    {
      q: 'If x + 1/x = 5, what is the value of x² + 1/x²?',
      options: ['21', '23', '25', '27'],
      answer: 1,
      explanation: 'Using (x + 1/x)² = x² + 1/x² + 2 ⇒ 25 = x² + 1/x² + 2 ⇒ x² + 1/x² = 23.',
    },
    {
      q: 'Who was the Chairman of the Drafting Committee of the Indian Constitution?',
      options: ['Dr. Rajendra Prasad', 'Dr. B. R. Ambedkar', 'Jawaharlal Nehru', 'Sardar Patel'],
      answer: 1,
      explanation: 'Dr. B. R. Ambedkar chaired the 7-member Drafting Committee formed on 29 August 1947.',
    },
    {
      q: 'A train 180 m long passes a pole in 9 seconds. What is its speed in km/h?',
      options: ['60 km/h', '68 km/h', '72 km/h', '80 km/h'],
      answer: 2,
      explanation: 'Speed = 180 / 9 = 20 m/s. Converting to km/h: 20 × (18/5) = 72 km/h.',
    },
  ],
  bank: [
    {
      q: 'Find the next number in the series: 7, 14, 28, 56, ?',
      options: ['84', '98', '112', '120'],
      answer: 2,
      explanation: 'Each term is multiplied by 2: 56 × 2 = 112.',
    },
    {
      q: 'What does "CRR" stand for in Indian Banking?',
      options: [
        'Credit Reserve Ratio',
        'Cash Reserve Ratio',
        'Capital Return Rate',
        'Currency Repo Rate',
      ],
      answer: 1,
      explanation: 'CRR (Cash Reserve Ratio) is the share of a bank’s NDTL maintained as cash with the RBI.',
    },
    {
      q: 'A sum doubles itself in 8 years at simple interest. What is the annual rate of interest?',
      options: ['10%', '12.5%', '15%', '8%'],
      answer: 1,
      explanation: 'If principal P becomes 2P, SI = P. Rate = (P × 100) / (P × 8) = 12.5% per annum.',
    },
  ],
  railway: [
    {
      q: 'What is the SI unit of Electric Current?',
      options: ['Volt', 'Ohm', 'Ampere', 'Watt'],
      answer: 2,
      explanation: 'Ampere (A) is the SI base unit of electric current.',
    },
    {
      q: 'The longest railway platform in the world is located at:',
      options: ['Gorakhpur', 'Hubballi (Shree Siddharoodha Swamiji)', 'Kharagpur', 'Kollam'],
      answer: 1,
      explanation: 'Hubballi Junction in Karnataka holds the Guinness World Record at 1,507 meters.',
    },
    {
      q: 'If 12 workers complete a task in 15 days, how many days will 18 workers take?',
      options: ['8 days', '10 days', '12 days', '9 days'],
      answer: 1,
      explanation: 'M1 × D1 = M2 × D2 ⇒ 12 × 15 = 18 × D2 ⇒ D2 = 180 / 18 = 10 days.',
    },
  ],
  defence: [
    {
      q: 'Where is the National Defence Academy (NDA) located?',
      options: ['Dehradun', 'Khadakwasla (Pune)', 'Wellington', 'Hyderabad'],
      answer: 1,
      explanation: 'NDA is located at Khadakwasla near Pune, Maharashtra.',
    },
    {
      q: 'If sin θ = 3/5 (θ acute), what is the value of cos θ?',
      options: ['4/5', '3/4', '5/4', '2/5'],
      answer: 0,
      explanation: 'By Pythagorean triplet (3, 4, 5), cos θ = √(1 - 9/25) = 4/5.',
    },
    {
      q: 'Which planet is known as the "Morning Star" and "Evening Star"?',
      options: ['Mars', 'Mercury', 'Venus', 'Jupiter'],
      answer: 2,
      explanation: 'Venus is the brightest planet visible near dawn and dusk, earning both titles.',
    },
  ],
};
