import type { Direction, Level } from '../../shared/storage.ts';
import type { Concept } from './data.ts';

export type ArabicSpecimen = {
  id: string;
  title: string;
  sample: string;
  fontId: string;
  creditName: string;
  creditUrl: string;
  why: string;
  direction: Direction;
  level: Level;
  concept: Concept;
};

export const arabicSpecimens: ArabicSpecimen[] = [
  {
    id: 'ar-naskh-ottoman',
    title: 'النسخ الكلاسيكي في المصاحف المخطوطة',
    sample: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    fontId: 'Amiri',
    creditName: 'V&A · مصحف عثماني بخط النسخ (O1347948)',
    creditUrl: 'https://collections.vam.ac.uk/item/O1347948',
    why: 'يُظهر العرض الحيّ بنية النسخ الكلاسيكي في خط «أميري» بوضوح الحركات وتوازن السطر، بينما يوثّق الرابط مصحفًا عثمانيًا من القرن السابع عشر بخط النسخ في متحف فيكتوريا وألبرت.',
    direction: 'straight',
    level: 'Beginner',
    concept: 'micro-typography',
  },
  {
    id: 'ar-kufi-early',
    title: 'الكوفي المصحفي المبكّر والامتداد الأفقي',
    sample: 'لَا تَحْزَنْ إِنَّ اللَّهَ مَعَنَا',
    fontId: 'Amiri',
    creditName: 'V&A · ورقة مصحف كوفية من القرن التاسع (O1037625)',
    creditUrl: 'https://collections.vam.ac.uk/item/O1037625',
    why: 'تُضبط المعاينة هنا بخط «أميري» بوصفه مرجعًا نصيًّا لقراءة العبارة ووصلة «لا»، لا بوصفه خطًّا كوفيًّا، في حين يحيل الرابط إلى ورقة مصحف كوفية أصلية من القرن التاسع ذات مدّات أفقية ونقاط تشكيل ملوّنة.',
    direction: 'straight',
    level: 'Beginner',
    concept: 'grid',
  },
  {
    id: 'ar-thuluth-timurid',
    title: 'الثلث المعماري وتدرّج الكتلة',
    sample: 'العِلْمُ نُورٌ يُهْدَى بِهِ القَلْبُ',
    fontId: 'Amiri',
    creditName: 'V&A · بلاطة تيمورية بخط الثلث، ١٤٥٥ م (O85337)',
    creditUrl: 'https://collections.vam.ac.uk/item/O85337',
    why: 'تستعرض المعاينة المتدرّجة في «أميري» إيقاع الصعود والهبوط الذي يستلهم فكرة التراكب المعماري، مع التمييز التام بين هذا الإعداد الرقمي وبين نموذج خط الثلث الأصيل على البلاطة التيمورية المربوطة.',
    direction: 'cascade',
    level: 'Intermediate',
    concept: 'hierarchy',
  },
  {
    id: 'ar-diwani-chancery',
    title: 'الديواني الديواني وميلان السطر',
    sample: 'فِي السَّطْرِ المَائِلِ إِيقَاعٌ مُتَّصِلٌ',
    fontId: 'Amiri',
    creditName: 'Wikipedia · الخط الديواني العثماني',
    creditUrl: 'https://en.wikipedia.org/wiki/Diwani',
    why: 'يوضّح الاتّجاه المائل في المعاينة أثر صعود السطر في جذب العين كما في الفَرَمانات الديوانية، مع التنبيه إلى أن المعاينة مضبوطة بخط «أميري» لدراسة الميلان لا لتمثيل رسم الديواني نفسه.',
    direction: 'angled',
    level: 'Intermediate',
    concept: 'contrast',
  },
  {
    id: 'ar-ruqah-everyday',
    title: 'الرقعة والاقتصاد في المسافات',
    sample: 'خَطٌّ سَرِيعٌ وَاضِحُ المَلَامِحِ',
    fontId: 'Noto Naskh Arabic',
    creditName: 'Wikipedia · خط الرقعة (Ruqʿah)',
    creditUrl: 'https://en.wikipedia.org/wiki/Ruq%CA%BFah_script',
    why: 'يُبرز «نوتو نسخ عربي» هنا وضوح الكتلة القصيرة وتقارب الحروف في الكتابة اليومية، بينما يوثّق الرابط المرجعي خصائص خط الرقعة العثماني ذي القوائم القصيرة والانسياب السريع.',
    direction: 'straight',
    level: 'Beginner',
    concept: 'kerning',
  },
  {
    id: 'ar-contemporary-amiri',
    title: 'أميري — إحياء حروف مطبعة بولاق',
    sample: 'صُنِعَ لِلْقِرَاءَةِ الطَّوِيلَةِ وَالتَّشْكِيلِ الدَّقِيقِ',
    fontId: 'Amiri',
    creditName: 'Alif Type · خط أميري (خالد حسني)',
    creditUrl: 'https://github.com/aliftype/amiri',
    why: 'هذا إعداد رقمي أصلي بخط «أميري» نفسه، صمّمه خالد حسني إحياءً لنسخ مطبعة بولاق بالقاهرة، وتظهر فيه دقّة تموضع الشدّة والتنوين ووصلة اللام ألف في النصوص الطويلة.',
    direction: 'straight',
    level: 'Intermediate',
    concept: 'micro-typography',
  },
  {
    id: 'ar-contemporary-noto',
    title: 'نوتو نسخ عربي — طباعة الواجهات الحديثة',
    sample: 'تَصْمِيمٌ عَرَبِيٌّ مُتَوَازِنٌ لِلشَّاشَاتِ',
    fontId: 'Noto Naskh Arabic',
    creditName: 'Google Fonts · Noto Naskh Arabic',
    creditUrl: 'https://fonts.google.com/specimen/Noto+Naskh+Arabic',
    why: 'إعداد رقمي أصلي بخط «نوتو نسخ عربي» المصمّم لوضوح الشاشات والمنصّات المتعدّدة؛ يحافظ على كثافة رمادية متجانسة وانسجامٍ بصريٍّ عند اقترانه بعناصر الواجهة اللاتينية.',
    direction: 'straight',
    level: 'Beginner',
    concept: 'pairing',
  },
  {
    id: 'ar-direction-radial',
    title: 'دراسة اتّجاهية: التكوين الدائري (الشمسة)',
    sample: 'مِحْوَرُ الحَرْفِ وَدَوَرَانُهُ',
    fontId: 'Amiri',
    creditName: 'V&A · بلاطة عثمانية بتكوين دائري، ١٧٢٧ م (O106609)',
    creditUrl: 'https://collections.vam.ac.uk/item/O106609',
    why: 'توزّع هذه الدراسة الاتّجاهية حروف «أميري» حول مركزٍ دائريٍّ يوازن الكتلة والفراغ، مستلهمةً مبدأ الشّمسة والتناظر الشعاعي في البلاط العثماني الموثّق في الرابط.',
    direction: 'radial',
    level: 'Expert',
    concept: 'grid',
  },
  {
    id: 'ar-direction-mirror',
    title: 'دراسة اتّجاهية: التناظر المرآتي (المثنّى)',
    sample: 'البَدْءُ وَالمُنْتَهَى',
    fontId: 'Noto Naskh Arabic',
    creditName: 'W3C · متطلّبات تخطيط النص العربي (ALREQ)',
    creditUrl: 'https://www.w3.org/TR/alreq/',
    why: 'تختبر دراسة «المثنّى» انعكاس الكتلة النصّية في «نوتو نسخ عربي» حول محورٍ بصريٍّ متقابل، مع الإبقاء على نقطة ارتكاز القراءة من اليمين إلى اليسار.',
    direction: 'mirror',
    level: 'Expert',
    concept: 'contrast',
  },
  {
    id: 'ar-direction-vertical',
    title: 'دراسة اتّجاهية: التراصّ العمودي',
    sample: 'أَلِفٌ تَسْمُو',
    fontId: 'Amiri',
    creditName: 'V&A · لوحة خشبية مملوكية بنقش عربي (O370466)',
    creditUrl: 'https://collections.vam.ac.uk/item/O370466',
    why: 'ينقل التراصّ العمودي تركيز العين من امتداد السطر الأفقي إلى إيقاع القوائم الشاقولية في «أميري»، في حوارٍ بصريٍّ مع اللوحات الخشبية المملوكية الطولية.',
    direction: 'vertical',
    level: 'Expert',
    concept: 'hierarchy',
  },
];
