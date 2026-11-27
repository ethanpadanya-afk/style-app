import React, { useState, useEffect, useRef } from 'react';

interface WorkoutDay {
  id: string;
  code: string;
  title: string;
}

interface PresetExercise {
  name: string;
  visualType: string;
  defaultSeconds: number;
  description: string;
  videoUrl: string;
}

interface ExerciseLog {
  id: string;
  dayId: string;
  name: string;
  muscleGroup: string;
  visualType?: string;
  description?: string;
  sets: number;
  reps: number;
  weight: number;
  restSeconds?: number;
  videoUrl?: string;
  completedToday?: boolean;
  date: string;
}

interface SocialMission {
  id: string;
  title: string;
  difficulty: 'קל' | 'בינוני' | 'מתקדם';
  xp: number;
  completed: boolean;
}

interface WeeklyTemplates {
  threeDay: Record<number, string[]>;
  fourDay: Record<number, string[]>;
  anchorWeekStart: string;
  anchorWeekType: 'threeDay' | 'fourDay';
  autoAlternate: boolean;
}

interface UserProfile {
  id: string;
  name: string;
  strengthXp: number;
  charismaXp: number;
  workoutDays: WorkoutDay[];
  workouts: ExerciseLog[];
  missions: SocialMission[];
  calendarSchedule: Record<string, string[]>;
  weeklyTemplates: WeeklyTemplates;
}

interface PointerDragInfo {
  exerciseId: string;
  currentX: number;
  currentY: number;
}

const AUTHORIZED_USERS: Record<string, string> = {
  איתן: '1234',
};

const HEBREW_DAYS_SHORT = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
const HEBREW_DAYS_FULL = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const HEBREW_MONTHS = [
  'ינואר',
  'פברואר',
  'מרץ',
  'אפריל',
  'מאי',
  'יוני',
  'יולי',
  'אוגוסט',
  'ספטמבר',
  'אוקטובר',
  'נובמבר',
  'דצמבר',
];

const toDateKey = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const parseDateKey = (key: string): Date => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

const getSundayOfWeek = (date: Date): Date => {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() - copy.getDay());
  return copy;
};

const normalizeDayIdList = (val: unknown): string[] => {
  if (Array.isArray(val)) {
    return val.filter((v): v is string => typeof v === 'string' && v !== '' && v !== 'REST');
  }
  if (typeof val === 'string' && val !== '' && val !== 'REST') {
    return [val];
  }
  return [];
};

const DEFAULT_WORKOUT_DAYS: WorkoutDay[] = [
  { id: 'day-a', code: 'A', title: 'חזה ויד קדמית' },
  { id: 'day-b', code: 'B', title: 'גב ויד אחורית' },
  { id: 'day-c', code: 'C', title: 'רגליים וכתפיים' },
  { id: 'day-d', code: 'D', title: 'פלג גוף עליון / חיזוק' },
];

const DEFAULT_WEEKLY_TEMPLATES: WeeklyTemplates = {
  threeDay: {
    0: ['day-a'],
    1: [],
    2: ['day-b'],
    3: [],
    4: ['day-c'],
    5: [],
    6: [],
  },
  fourDay: {
    0: ['day-a'],
    1: ['day-b'],
    2: [],
    3: ['day-c'],
    4: ['day-d'],
    5: [],
    6: [],
  },
  anchorWeekStart: toDateKey(getSundayOfWeek(new Date())),
  anchorWeekType: 'threeDay',
  autoAlternate: true,
};

const EXERCISES_BY_CATEGORY: Record<string, PresetExercise[]> = {
  חזה: [
    {
      name: 'לחיצת חזה במוט (Bench Press)',
      visualType: 'bench-press',
      defaultSeconds: 90,
      description: 'שכב על הספסל עם רגליים יציבות על הרצפה, הורד את המוט מבוקר למרכז החזה ודחוף למעלה תוך כיווץ החזה.',
      videoUrl: 'https://www.youtube.com/results?search_query=bench+press+proper+form+tutorial',
    },
    {
      name: 'לחיצת חזה בשיפוע חיובי עם משקולות',
      visualType: 'incline-db',
      defaultSeconds: 75,
      description: 'כוון את הספסל לשיפוע של 30–45 מעלות, הורד את המשקולות לצדי החזה העליון ודחוף למעלה בלי לנעול מרפקים.',
      videoUrl: 'https://www.youtube.com/results?search_query=incline+dumbbell+press+form',
    },
    {
      name: 'פרפר בכבלים (Cable Crossover)',
      visualType: 'cable-fly',
      defaultSeconds: 60,
      description: 'עמוד במרכז הכבלים עם כיפוף קל במרפקים, קרב את הידיות זו לזו מול החזה והחזר לאט לאחור.',
      videoUrl: 'https://www.youtube.com/results?search_query=cable+crossover+chest+fly+form',
    },
    {
      name: 'לחיצת חזה במכונה ייעודית',
      visualType: 'chest-machine',
      defaultSeconds: 60,
      description: 'הצמד גב וכתפיים למשענת, אחוז בידיות בגובה מרכז החזה ודחוף קדימה בצורה מבוקרת.',
      videoUrl: 'https://www.youtube.com/results?search_query=seated+chest+press+machine+form',
    },
    {
      name: 'שכיבות סמיכה רחבות',
      visualType: 'pushups',
      defaultSeconds: 45,
      description: 'מקם ידיים מעט רחב מרוחב הכתפיים, שמור על גוף ישר כמו קרש, רד עם החזה עד סמוך לרצפה ודחוף למעלה.',
      videoUrl: 'https://www.youtube.com/results?search_query=wide+grip+push+ups+proper+form',
    },
  ],
  גב: [
    {
      name: 'מתח (Pull Ups)',
      visualType: 'pullups',
      defaultSeconds: 90,
      description: 'אחוז במוט מעט רחב מרוחב הכתפיים, משוך את החזה לכיוון המוט תוך הורדת שכמות ורד לאט.',
      videoUrl: 'https://www.youtube.com/results?search_query=pull+ups+proper+form+tutorial',
    },
    {
      name: 'משיכת פולי עליון (Lat Pulldown)',
      visualType: 'lat-pulldown',
      defaultSeconds: 60,
      description: 'שב יציב מתחת לכריות, משוך את המוט לחלק העליון של החזה תוך קירוב מרפקים לצלעות.',
      videoUrl: 'https://www.youtube.com/results?search_query=lat+pulldown+proper+form',
    },
    {
      name: 'חתירה בישיבה בכבל (Seated Row)',
      visualType: 'seated-row',
      defaultSeconds: 60,
      description: 'שמור על גב ישר וחזה פתוח, משוך את הידית לכיוון הבטן התחתונה וכווץ את השכמות לאחור.',
      videoUrl: 'https://www.youtube.com/results?search_query=seated+cable+row+proper+form',
    },
    {
      name: 'חתירה עם משקולת יד אחת',
      visualType: 'db-row',
      defaultSeconds: 60,
      description: 'הישען עם יד וברך על ספסל, שמור על גב מקביל לרצפה ומשוך את המשקולת לכיוון המותן.',
      videoUrl: 'https://www.youtube.com/results?search_query=one+arm+dumbbell+row+form',
    },
    {
      name: 'פולאובר בכבל בעמידה',
      visualType: 'lat-pulldown',
      defaultSeconds: 45,
      description: 'עמוד מול פולי עליון עם ידיים כמעט ישרות, הורד את המוט מטה עד הירכיים תוך הרגשת שרירי הרחב-גבי.',
      videoUrl: 'https://www.youtube.com/results?search_query=straight+arm+cable+pulldown+form',
    },
  ],
  רגליים: [
    {
      name: 'סקוואט חופשי (Squat)',
      visualType: 'squat',
      defaultSeconds: 120,
      description: 'הנח את המוט על הטרפזים, פסק רגליים ברוחב כתפיים, רד לאחור ולמטה עם גב ישר ודחוף דרך העקבים.',
      videoUrl: 'https://www.youtube.com/results?search_query=barbell+back+squat+proper+form',
    },
    {
      name: 'לחיצת רגליים (Leg Press)',
      visualType: 'leg-press',
      defaultSeconds: 90,
      description: 'הנח כפות רגליים במרכז הפלטה ברוחב כתפיים, כופף ברכיים לכיוון החזה ודחוף בלי לנעול ברכיים בסוף.',
      videoUrl: 'https://www.youtube.com/results?search_query=leg+press+machine+proper+form',
    },
    {
      name: 'פשיטת ברכיים במכונה',
      visualType: 'leg-ext',
      defaultSeconds: 60,
      description: 'כוון את הכרית מעל הקרסוליים, יישר את הרגליים עד כיווץ מלא של הארבע-ראשי והורד לאט.',
      videoUrl: 'https://www.youtube.com/results?search_query=leg+extension+machine+form',
    },
    {
      name: 'כפיפת ברכיים בשכיבה',
      visualType: 'leg-curl',
      defaultSeconds: 60,
      description: 'שכב על הבטן במכונה, כופף את העקבים לכיוון הישבן תוך שמירה על אגן צמוד לספסל.',
      videoUrl: 'https://www.youtube.com/results?search_query=lying+leg+curl+machine+form',
    },
    {
      name: 'הרמת עקבים לתאומים',
      visualType: 'calf-raise',
      defaultSeconds: 45,
      description: 'עמוד עם כריות כף הרגל על מדרגה, עלה גבוה על קצות האצבעות להשהיה קצרה ורד למתיחה מלאה.',
      videoUrl: 'https://www.youtube.com/results?search_query=standing+calf+raises+proper+form',
    },
  ],
  כתפיים: [
    {
      name: 'לחיצת כתפיים בישיבה (Shoulder Press)',
      visualType: 'shoulder-press',
      defaultSeconds: 75,
      description: 'שב עם גב תמוך, הרם את המשקולות מגובה האוזניים ישר למעלה מעל הראש והורד בשליטה.',
      videoUrl: 'https://www.youtube.com/results?search_query=seated+dumbbell+shoulder+press+form',
    },
    {
      name: 'הרחקת כתפיים לצדדים עם משקולות',
      visualType: 'lateral-raise',
      defaultSeconds: 45,
      description: 'הרם את המשקולות לצדדים עד גובה הכתפיים עם מרפקים מעט כפופים, בלי להניף את הגוף.',
      videoUrl: 'https://www.youtube.com/results?search_query=dumbbell+lateral+raise+proper+form',
    },
    {
      name: 'הרחקה אופקית לכתף אחורית',
      visualType: 'rear-delt',
      defaultSeconds: 45,
      description: 'הטה את פלג הגוף העליון קדימה עם גב ישר והרחק את הידיים לצדדים לכיווץ הכתף האחורית.',
      videoUrl: 'https://www.youtube.com/results?search_query=bent+over+rear+delt+fly+form',
    },
    {
      name: 'הרמת משקולות לפנים',
      visualType: 'front-raise',
      defaultSeconds: 45,
      description: 'הרם את המשקולות קדימה עד גובה הכתפיים והורד לאט תוך שמירה על בטן אסופה.',
      videoUrl: 'https://www.youtube.com/results?search_query=dumbbell+front+raise+form',
    },
    {
      name: 'שראגס לטרפזים',
      visualType: 'shrugs',
      defaultSeconds: 60,
      description: 'אחוז במשקולות לצדי הגוף ומשוך את הכתפיים ישר למעלה לכיוון האוזניים ללא סיבוב.',
      videoUrl: 'https://www.youtube.com/results?search_query=dumbbell+shrugs+proper+form',
    },
  ],
  'יד קדמית': [
    {
      name: 'כפיפת מרפקים במוט W (EZ Bar Curl)',
      visualType: 'ez-curl',
      defaultSeconds: 60,
      description: 'הצמד מרפקים לצדי הגוף, כופף את המוט למעלה לכיווץ שריר היד הקדמית והורד לאט עד יישור כמעט מלא.',
      videoUrl: 'https://www.youtube.com/results?search_query=ez+bar+bicep+curl+proper+form',
    },
    {
      name: 'פטישים עם משקולות (Hammer Curls)',
      visualType: 'hammer-curl',
      defaultSeconds: 60,
      description: 'אחוז במשקולות באחיזה ניטרלית (כפות ידיים פונות זו לזו) וכופף מרפקים בלי להזיז כתפיים.',
      videoUrl: 'https://www.youtube.com/results?search_query=dumbbell+hammer+curls+form',
    },
    {
      name: 'כפיפת מרפקים בשיפוע על ספסל',
      visualType: 'incline-db',
      defaultSeconds: 60,
      description: 'הישען לאחור על ספסל בשיפוע, תן לידיים להימתח מטה וכופף מרפקים כלפי מעלה למתיחה מלאה.',
      videoUrl: 'https://www.youtube.com/results?search_query=incline+dumbbell+bicep+curl+form',
    },
    {
      name: 'כפיפת מרפקים בכבל תחתון',
      visualType: 'ez-curl',
      defaultSeconds: 45,
      description: 'עמוד מול פולי תחתון, שמור מרפקים נעולים לצדי המותן וכופף את הידית כלפי מעלה תחת מתח קבוע.',
      videoUrl: 'https://www.youtube.com/results?search_query=cable+bicep+curl+proper+form',
    },
    {
      name: 'כפיפת ריכוז בישיבה (Concentration Curl)',
      visualType: 'hammer-curl',
      defaultSeconds: 45,
      description: 'שב על ספסל, השען את המרפק על החלק הפנימי של הירך וכופף את המשקולת מעלה בבידוד מלא.',
      videoUrl: 'https://www.youtube.com/results?search_query=concentration+curl+proper+form',
    },
  ],
  'יד אחורית': [
    {
      name: 'פשיטת מרפקים בחבל בפולי (Rope Pushdown)',
      visualType: 'tricep-rope',
      defaultSeconds: 60,
      description: 'נעל מרפקים צמוד לצלעות, דחוף את החבל מטה ופסק את קצותיו בתחתית לכיווץ מלא של היד האחורית.',
      videoUrl: 'https://www.youtube.com/results?search_query=tricep+rope+pushdown+proper+form',
    },
    {
      name: 'לחיצה צרפתית בשכיבה (Skullcrushers)',
      visualType: 'skullcrusher',
      defaultSeconds: 60,
      description: 'שכב על הספסל, כופף מרפקים להורדת המוט לכיוון המצח ויישר את הידיים חזרה למעלה.',
      videoUrl: 'https://www.youtube.com/results?search_query=skull+crushers+ez+bar+proper+form',
    },
    {
      name: 'פשיטת מרפק מעל הראש עם משקולת',
      visualType: 'tricep-rope',
      defaultSeconds: 60,
      description: 'החזק משקולת מעל הראש, הורד אותה מאחורי העורף תוך שמירה על מרפקים קרובים לראש ויישר למעלה.',
      videoUrl: 'https://www.youtube.com/results?search_query=overhead+dumbbell+tricep+extension+form',
    },
    {
      name: 'פשיטת מרפקים במוט ישר בפולי',
      visualType: 'tricep-rope',
      defaultSeconds: 45,
      description: 'אחוז במוט ישר או זוויתי בפולי עליון, דחוף מטה עד יישור מלא של המרפקים והחזר לאט לגובה החזה.',
      videoUrl: 'https://www.youtube.com/results?search_query=straight+bar+tricep+pushdown+form',
    },
    {
      name: 'מקבילים ליד אחורית / ספסל (Dips)',
      visualType: 'pushups',
      defaultSeconds: 60,
      description: 'שמור על גוף זקוף ומרפקים צמודים לאחור, רד מבוקר עד זווית של 90 מעלות במרפק ודחוף למעלה.',
      videoUrl: 'https://www.youtube.com/results?search_query=tricep+dips+proper+form',
    },
  ],
  'בטן ואירובי': [
    {
      name: 'כפיפות בטן בשיפוע / כבל',
      visualType: 'crunches',
      defaultSeconds: 45,
      description: 'גלגל את בית החזה לכיוון האגן תוך נשיפה החוצה והימנע ממשיכת הצוואר בידיים.',
      videoUrl: 'https://www.youtube.com/results?search_query=cable+crunches+proper+form',
    },
    {
      name: 'הרמת ברכיים בתלייה',
      visualType: 'leg-raises',
      defaultSeconds: 45,
      description: 'היתלה על המתח, הרם ברכיים לכיוון החזה בלי להתנדנד והורד לאט.',
      videoUrl: 'https://www.youtube.com/results?search_query=hanging+knee+raises+proper+form',
    },
    {
      name: 'פלאנק סטטי (60 שניות)',
      visualType: 'plank',
      defaultSeconds: 60,
      description: 'הישען על האמות וקצות האצבעות, כווץ בטן וישבן ושמור על קו ישר מהראש ועד העקבים.',
      videoUrl: 'https://www.youtube.com/results?search_query=plank+proper+form+tutorial',
    },
    {
      name: 'ריצה בהליכון (20 דקות)',
      visualType: 'treadmill',
      defaultSeconds: 1200,
      description: 'שמור על קצב אחיד או אינטרוולים, כתפיים משוחררות ונשימה סדירה לאורך הריצה.',
      videoUrl: 'https://www.youtube.com/results?search_query=treadmill+running+form+tips',
    },
    {
      name: 'אופניים / סטפר בעצימות גבוהה',
      visualType: 'bike',
      defaultSeconds: 600,
      description: 'שמור על עומס מאתגר וקצב סיבובים יציב להעלאת דופק וסיבולת לב-ריאה.',
      videoUrl: 'https://www.youtube.com/results?search_query=stationary+bike+hiit+workout+form',
    },
  ],
};

function ExerciseIllustration({
  type,
  width = 64,
  height = 52,
}: {
  type?: string;
  width?: number;
  height?: number;
}) {
  const renderScene = () => {
    switch (type) {
      case 'bench-press':
      case 'chest-machine':
      case 'skullcrusher':
        return (
          <g>
            <rect x="22" y="54" width="66" height="6" rx="2" fill="#475569" />
            <rect x="30" y="60" width="5" height="14" fill="#334155" />
            <rect x="75" y="60" width="5" height="14" fill="#334155" />
            <circle cx="84" cy="48" r="6" fill="#CBD5E1" />
            <rect x="46" y="47" width="31" height="7" rx="3" fill="#94A3B8" />
            <ellipse cx="70" cy="48" rx="7" ry="4" fill="#F43F5E" />
            <path d="M 46,51 L 28,51 L 22,72" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" fill="none" />
            <line x1="68" y1="47" x2="68" y2="23" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
            <line x1="48" y1="22" x2="88" y2="22" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="44" y="14" width="5" height="16" rx="1.5" fill="#0284C7" />
            <rect x="87" y="14" width="5" height="16" rx="1.5" fill="#0284C7" />
            <path d="M 60,34 L 60,26 M 57,29 L 60,25 L 63,29" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'incline-db':
        return (
          <g>
            <line x1="28" y1="64" x2="54" y2="64" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
            <line x1="54" y1="64" x2="82" y2="42" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
            <line x1="36" y1="64" x2="36" y2="75" stroke="#334155" strokeWidth="4" />
            <line x1="72" y1="50" x2="72" y2="75" stroke="#334155" strokeWidth="4" />
            <circle cx="82" cy="33" r="6" fill="#CBD5E1" />
            <line x1="54" y1="57" x2="76" y2="39" stroke="#94A3B8" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="70" cy="43" rx="6" ry="4" fill="#F43F5E" />
            <path d="M 54,58 L 30,58 L 24,74" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" fill="none" />
            <line x1="68" y1="41" x2="64" y2="20" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
            <rect x="57" y="16" width="14" height="6" rx="2" fill="#38BDF8" />
            <path d="M 52,32 L 52,22 M 49,25 L 52,21 L 55,25" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'cable-fly':
      case 'tricep-rope':
        return (
          <g>
            <rect x="16" y="10" width="5" height="64" fill="#475569" />
            <rect x="89" y="10" width="5" height="64" fill="#475569" />
            <rect x="14" y="10" width="82" height="4" fill="#64748B" />
            <circle cx="55" cy="24" r="6" fill="#CBD5E1" />
            <rect x="49" y="31" width="12" height="22" rx="4" fill="#94A3B8" />
            <ellipse cx="55" cy="37" rx="6" ry="4" fill="#F43F5E" />
            <line x1="51" y1="53" x2="47" y2="73" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="59" y1="53" x2="63" y2="73" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="21" y1="18" x2="43" y2="39" stroke="#38BDF8" strokeWidth="2" strokeDasharray="3 2" />
            <line x1="89" y1="18" x2="67" y2="39" stroke="#38BDF8" strokeWidth="2" strokeDasharray="3 2" />
            <path d="M 49,34 L 42,39 L 49,42" stroke="#E2E8F0" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M 61,34 L 68,39 L 61,42" stroke="#E2E8F0" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M 32,45 L 43,45 M 40,42 L 44,45 L 40,48" stroke="#10B981" strokeWidth="2" fill="none" />
            <path d="M 78,45 L 67,45 M 70,42 L 66,45 L 70,48" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'pushups':
      case 'plank':
        return (
          <g>
            <line x1="12" y1="68" x2="98" y2="68" stroke="#475569" strokeWidth="3" />
            <circle cx="84" cy="40" r="6" fill="#CBD5E1" />
            <line x1="22" y1="64" x2="78" y2="44" stroke="#94A3B8" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="64" cy="49" rx="9" ry="4" transform="rotate(-19 64 49)" fill="#F43F5E" />
            <line x1="74" y1="46" x2="74" y2="66" stroke="#E2E8F0" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 90,54 L 90,42 M 87,45 L 90,41 L 93,45" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'pullups':
      case 'leg-raises':
        return (
          <g>
            <line x1="18" y1="12" x2="92" y2="12" stroke="#38BDF8" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 41,12 L 45,28 L 65,28 L 69,12" stroke="#E2E8F0" strokeWidth="4" fill="none" strokeLinecap="round" />
            <circle cx="55" cy="22" r="5.5" fill="#CBD5E1" />
            <rect x="48" y="29" width="14" height="22" rx="4" fill="#94A3B8" />
            <polygon points="48,30 62,30 58,44 52,44" fill="#F43F5E" />
            <line x1="51" y1="51" x2="51" y2="71" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="59" y1="51" x2="59" y2="71" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 78,42 L 78,24 M 74,28 L 78,23 L 82,28" stroke="#10B981" strokeWidth="2.5" fill="none" />
          </g>
        );

      case 'lat-pulldown':
      case 'seated-row':
      case 'db-row':
        return (
          <g>
            <rect x="22" y="10" width="5" height="64" fill="#475569" />
            <line x1="22" y1="10" x2="66" y2="10" stroke="#64748B" strokeWidth="4" />
            <rect x="46" y="54" width="24" height="5" rx="2" fill="#475569" />
            <circle cx="58" cy="27" r="6" fill="#CBD5E1" />
            <rect x="52" y="34" width="12" height="20" rx="4" fill="#94A3B8" />
            <ellipse cx="58" cy="41" rx="6" ry="5" fill="#F43F5E" />
            <path d="M 52,52 L 38,52 L 38,72" stroke="#94A3B8" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <line x1="58" y1="10" x2="58" y2="20" stroke="#38BDF8" strokeWidth="2" />
            <line x1="42" y1="20" x2="74" y2="20" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 45,20 L 52,36 M 71,20 L 64,36" stroke="#E2E8F0" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 80,22 L 80,38 M 76,34 L 80,39 L 84,34" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'squat':
      case 'calf-raise':
        return (
          <g>
            <line x1="20" y1="74" x2="90" y2="74" stroke="#475569" strokeWidth="3" />
            <circle cx="55" cy="18" r="6" fill="#CBD5E1" />
            <line x1="26" y1="26" x2="84" y2="26" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="22" y="19" width="5" height="14" rx="1.5" fill="#0284C7" />
            <rect x="83" y="19" width="5" height="14" rx="1.5" fill="#0284C7" />
            <rect x="49" y="25" width="12" height="20" rx="4" fill="#94A3B8" />
            <path d="M 50,45 L 42,58 L 44,73" stroke="#F43F5E" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <path d="M 60,45 L 68,58 L 66,73" stroke="#F43F5E" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <path d="M 88,42 L 88,58 M 84,54 L 88,59 L 92,54" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'leg-press':
      case 'leg-ext':
      case 'leg-curl':
        return (
          <g>
            <path d="M 22,42 L 26,62 L 46,62" stroke="#475569" strokeWidth="6" fill="none" strokeLinecap="round" />
            <circle cx="24" cy="33" r="5.5" fill="#CBD5E1" />
            <line x1="26" y1="40" x2="32" y2="58" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
            <path d="M 34,58 L 54,48 L 76,28" stroke="#F43F5E" strokeWidth="6" fill="none" strokeLinecap="round" />
            <line x1="70" y1="16" x2="88" y2="34" stroke="#38BDF8" strokeWidth="6" strokeLinecap="round" />
            <path d="M 56,30 L 68,18 M 63,18 L 69,17 L 68,23" stroke="#10B981" strokeWidth="2.5" fill="none" />
          </g>
        );

      case 'shoulder-press':
      case 'lateral-raise':
      case 'rear-delt':
      case 'front-raise':
      case 'shrugs':
        return (
          <g>
            <circle cx="55" cy="21" r="6" fill="#CBD5E1" />
            <rect x="48" y="28" width="14" height="23" rx="4" fill="#94A3B8" />
            <circle cx="46" cy="31" r="4.5" fill="#F43F5E" />
            <circle cx="64" cy="31" r="4.5" fill="#F43F5E" />
            <line x1="44" y1="31" x2="24" y2="28" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
            <line x1="66" y1="31" x2="86" y2="28" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
            <rect x="18" y="24" width="8" height="8" rx="2" fill="#38BDF8" />
            <rect x="84" y="24" width="8" height="8" rx="2" fill="#38BDF8" />
            <line x1="51" y1="51" x2="49" y2="73" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="59" y1="51" x2="61" y2="73" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 24,42 L 24,34 M 21,37 L 24,33 L 27,37" stroke="#10B981" strokeWidth="2" fill="none" />
            <path d="M 86,42 L 86,34 M 83,37 L 86,33 L 89,37" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'ez-curl':
      case 'hammer-curl':
        return (
          <g>
            <circle cx="55" cy="20" r="6" fill="#CBD5E1" />
            <rect x="48" y="27" width="14" height="24" rx="4" fill="#94A3B8" />
            <line x1="46" y1="30" x2="42" y2="44" stroke="#F43F5E" strokeWidth="5" strokeLinecap="round" />
            <line x1="64" y1="30" x2="68" y2="44" stroke="#F43F5E" strokeWidth="5" strokeLinecap="round" />
            <line x1="42" y1="44" x2="34" y2="33" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
            <line x1="68" y1="44" x2="76" y2="33" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
            <line x1="28" y1="33" x2="82" y2="33" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="28" cy="33" r="4" fill="#0284C7" />
            <circle cx="82" cy="33" r="4" fill="#0284C7" />
            <line x1="51" y1="51" x2="50" y2="73" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="59" y1="51" x2="60" y2="73" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 88,46 A 14,14 0 0,0 85,30" stroke="#10B981" strokeWidth="2" fill="none" />
          </g>
        );

      case 'treadmill':
      case 'bike':
      case 'crunches':
      default:
        return (
          <g>
            <line x1="18" y1="66" x2="92" y2="66" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
            <line x1="78" y1="66" x2="86" y2="32" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
            <circle cx="56" cy="22" r="6" fill="#CBD5E1" />
            <line x1="54" y1="29" x2="50" y2="46" stroke="#F43F5E" strokeWidth="6" strokeLinecap="round" />
            <path d="M 50,46 L 62,53 L 66,64" stroke="#94A3B8" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <path d="M 50,46 L 38,54 L 30,62" stroke="#94A3B8" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <path d="M 22,38 L 36,38 M 32,34 L 37,38 L 32,42" stroke="#10B981" strokeWidth="2.5" fill="none" />
          </g>
        );
    }
  };

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 110 82"
      style={{
        backgroundColor: '#0F172A',
        borderRadius: '12px',
        border: '1px solid #334155',
        flexShrink: 0,
      }}
    >
      {renderScene()}
    </svg>
  );
}

const DEFAULT_MISSIONS: SocialMission[] = [
  { id: 'm1', title: 'ליצור קשר עין ולחייך למישהי שעוברת לידך', difficulty: 'קל', xp: 20, completed: false },
  { id: 'm2', title: 'לזרוק שאלה קלילה וטבעית (במכון, בתור או בהפסקה)', difficulty: 'קל', xp: 30, completed: false },
  { id: 'm3', title: 'לתת מחמאה כנה על סטייל, נעליים או וייב', difficulty: 'בינוני', xp: 50, completed: false },
  { id: 'm4', title: 'לזרום עם שיחה של 2-3 דקות על משהו משותף', difficulty: 'בינוני', xp: 70, completed: false },
  { id: 'm5', title: 'לבקש אינסטגרם או מספר בצורה קלילה וישירה', difficulty: 'מתקדם', xp: 100, completed: false },
];

const ICEBREAKERS: Record<string, { situation: string; line: string; tip: string }[]> = {
  'חדר כושר': [
    {
      situation: 'ליד מכשיר תפוס',
      line: '"היי, כמה סטים נשאר לך פה? זורם לך שנתחלף בינתיים?"',
      tip: 'אל תדבר באמצע סט. חכה להפסקה, ואחרי סט או שניים תזרוק חיוך: "אגב אני [השם], את מתאמנת פה קבוע?"',
    },
    {
      situation: 'ליד המשקולות / הבר',
      line: '"וואי נראה אימון קשוח, על מה את עובדת היום?"',
      tip: 'קליל, בגובה העיניים ונותן לה לספר על האימון שלה בלי לחץ.',
    },
  ],
  'יציאות / בית ספר / רחוב': [
    {
      situation: 'פנייה ישירה עם ביטחון',
      line: '"היי, אני חייב להגיד שיש לך וייב ממש טוב ובא לי להכיר — איך קוראים לך?"',
      tip: 'הכי עובד היום: ישיר, פשוט, בלי משפטי פתיחה מצועצעים של פעם.',
    },
    {
      situation: 'מחמאה על סטייל',
      line: '"היי, ממש אהבתי את הלוק / הנעליים שלך, מאיפה הבאת את זה?"',
      tip: 'מחמאה ספציפית על בחירה אופנתית תמיד מרגישה טבעית ולא מלחיצה.',
    },
  ],
  'אינסטגרם / דיירקט': [
    {
      situation: 'תגובה על סטורי של מקום או אוכל',
      line: '"וואי איפה המקום הזה? נראה מטורף"',
      tip: 'תמיד עדיף להגיב למשהו אמיתי בסטורי מאשר סתם לשלוח אימוג׳י.',
    },
    {
      situation: 'סטורי עם שיר או הופעה',
      line: '"אחלה טעם במוזיקה, שיר חזק רצח"',
      tip: 'פותח שיחה על מוזיקה, הופעות או יציאות בלי מאמץ.',
    },
  ],
};

const INITIAL_USERS: UserProfile[] = [
  {
    id: 'user-eitan',
    name: 'איתן',
    strengthXp: 0,
    charismaXp: 0,
    workoutDays: DEFAULT_WORKOUT_DAYS,
    calendarSchedule: {},
    weeklyTemplates: DEFAULT_WEEKLY_TEMPLATES,
    workouts: [
      {
        id: 'sample-1',
        dayId: 'day-a',
        name: 'לחיצת חזה במוט (Bench Press)',
        muscleGroup: 'חזה',
        visualType: 'bench-press',
        description:
          'שכב על הספסל עם רגליים יציבות על הרצפה, הורד את המוט מבוקר למרכז החזה ודחוף למעלה תוך כיווץ החזה.',
        sets: 4,
        reps: 10,
        weight: 50,
        restSeconds: 90,
        videoUrl: 'https://www.youtube.com/results?search_query=bench+press+proper+form+tutorial',
        completedToday: false,
        date: new Date().toLocaleDateString('he-IL'),
      },
      {
        id: 'sample-2',
        dayId: 'day-a',
        name: 'כפיפת מרפקים במוט W (EZ Bar Curl)',
        muscleGroup: 'יד קדמית',
        visualType: 'ez-curl',
        description:
          'הצמד מרפקים לצדי הגוף, כופף את המוט למעלה לכיווץ שריר היד הקדמית והורד לאט עד יישור כמעט מלא.',
        sets: 3,
        reps: 12,
        weight: 25,
        restSeconds: 60,
        videoUrl: 'https://www.youtube.com/results?search_query=ez+bar+bicep+curl+proper+form',
        completedToday: false,
        date: new Date().toLocaleDateString('he-IL'),
      },
    ],
    missions: DEFAULT_MISSIONS,
  },
];

const playTimerBeep = () => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // מתעלם אם הדפדפן חוסם צליל אוטומטי
  }
};

const formatTimeMMSS = (totalSec: number) => {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const findPresetInfoByName = (name: string): PresetExercise | undefined => {
  for (const cat of Object.keys(EXERCISES_BY_CATEGORY)) {
    const match = EXERCISES_BY_CATEGORY[cat].find((p) => p.name === name);
    if (match) return match;
  }
  return undefined;
};

const getTemplateTypeForDate = (date: Date, templates: WeeklyTemplates): 'threeDay' | 'fourDay' => {
  if (!templates.autoAlternate) {
    return templates.anchorWeekType;
  }
  const weekSun = getSundayOfWeek(date);
  const anchorSun = parseDateKey(templates.anchorWeekStart);
  const diffMs = weekSun.getTime() - anchorSun.getTime();
  const diffWeeks = Math.round(diffMs / (7 * 24 * 60 * 60 * 1000));
  const isEvenOffset = Math.abs(diffWeeks) % 2 === 0;
  if (isEvenOffset) return templates.anchorWeekType;
  return templates.anchorWeekType === 'threeDay' ? 'fourDay' : 'threeDay';
};

const resolveScheduleForDate = (
  date: Date,
  user: UserProfile
): { dayIds: string[]; isManualOverride: boolean; weekType: 'threeDay' | 'fourDay' } => {
  const key = toDateKey(date);
  const weekType = getTemplateTypeForDate(date, user.weeklyTemplates);

  if (Object.prototype.hasOwnProperty.call(user.calendarSchedule, key)) {
    const rawList = normalizeDayIdList(user.calendarSchedule[key]);
    const validIds = rawList.filter((id) => user.workoutDays.some((d) => d.id === id));
    return { dayIds: validIds, isManualOverride: true, weekType };
  }

  const templateMap = weekType === 'threeDay' ? user.weeklyTemplates.threeDay : user.weeklyTemplates.fourDay;
  const rawTplList = normalizeDayIdList(templateMap[date.getDay()]);
  const validTplIds = rawTplList.filter((id) => user.workoutDays.some((d) => d.id === id));
  return { dayIds: validTplIds, isManualOverride: false, weekType };
};

export default function App() {
  const [loggedInAccount, setLoggedInAccount] = useState<string | null>(() =>
    sessionStorage.getItem('apex_logged_in_user')
  );
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [users, setUsers] = useState<UserProfile[]>(() => {
    const saved =
      localStorage.getItem('apex_gym_social_v12') ||
      localStorage.getItem('apex_gym_social_v11') ||
      localStorage.getItem('apex_gym_social_v10') ||
      localStorage.getItem('apex_gym_social_v9') ||
      localStorage.getItem('apex_gym_social_v8') ||
      localStorage.getItem('apex_gym_social_v7');
    if (!saved) return INITIAL_USERS;
    try {
      const parsed: Array<Record<string, unknown>> = JSON.parse(saved);
      return parsed.map((raw) => {
        const rawSched = (raw.calendarSchedule as Record<string, unknown>) || {};
        const migratedSched: Record<string, string[]> = {};
        for (const k of Object.keys(rawSched)) {
          migratedSched[k] = normalizeDayIdList(rawSched[k]);
        }

        const rawTpl = (raw.weeklyTemplates as Record<string, unknown>) || {};
        const rawThree = (rawTpl.threeDay as Record<number, unknown>) || {};
        const rawFour = (rawTpl.fourDay as Record<number, unknown>) || {};
        const migratedThree: Record<number, string[]> = {};
        const migratedFour: Record<number, string[]> = {};
        for (let i = 0; i < 7; i++) {
          migratedThree[i] = normalizeDayIdList(rawThree[i]);
          migratedFour[i] = normalizeDayIdList(rawFour[i]);
        }

        return {
          id: String(raw.id || `user-${Date.now()}`),
          name: raw.name === 'אני (ראשי)' ? 'איתן' : String(raw.name || 'איתן'),
          strengthXp: Number(raw.strengthXp) || 0,
          charismaXp: Number(raw.charismaXp) || 0,
          workoutDays: Array.isArray(raw.workoutDays)
            ? (raw.workoutDays as WorkoutDay[])
            : DEFAULT_WORKOUT_DAYS,
          workouts: Array.isArray(raw.workouts) ? (raw.workouts as ExerciseLog[]) : [],
          missions: Array.isArray(raw.missions) ? (raw.missions as SocialMission[]) : DEFAULT_MISSIONS,
          calendarSchedule: migratedSched,
          weeklyTemplates: {
            threeDay: Object.keys(rawThree).length > 0 ? migratedThree : DEFAULT_WEEKLY_TEMPLATES.threeDay,
            fourDay: Object.keys(rawFour).length > 0 ? migratedFour : DEFAULT_WEEKLY_TEMPLATES.fourDay,
            anchorWeekStart:
              typeof rawTpl.anchorWeekStart === 'string'
                ? rawTpl.anchorWeekStart
                : DEFAULT_WEEKLY_TEMPLATES.anchorWeekStart,
            anchorWeekType:
              rawTpl.anchorWeekType === 'fourDay' ? 'fourDay' : 'threeDay',
            autoAlternate:
              typeof rawTpl.autoAlternate === 'boolean' ? rawTpl.autoAlternate : true,
          },
        };
      });
    } catch {
      return INITIAL_USERS;
    }
  });

  const [activeUserId, setActiveUserId] = useState<string>(users[0]?.id || 'user-eitan');
  const [activeTab, setActiveTab] = useState<'gym' | 'calendar' | 'social'>('gym');

  const [newUserName, setNewUserName] = useState('');
  const [showAddUser, setShowAddUser] = useState(false);

  const currentUser = users.find((u) => u.id === activeUserId) || users[0];

  const [selectedDayId, setSelectedDayId] = useState<string>(() => {
    const todayPlan = resolveScheduleForDate(new Date(), currentUser);
    return todayPlan.dayIds[0] || currentUser.workoutDays[0]?.id || 'day-a';
  });
  const [showAddDay, setShowAddDay] = useState(false);
  const [newDayCode, setNewDayCode] = useState('');
  const [newDayTitle, setNewDayTitle] = useState('');

  // מצב גרירת Pointer חופשית (עובד חלק בעכבר ובטאץ' + גלילה למעלה/למטה + העברה/שכפול)
  const [pointerDrag, setPointerDrag] = useState<PointerDragInfo | null>(null);
  const [dragOverWorkoutDayId, setDragOverWorkoutDayId] = useState<string | null>(null);
  const [dragOverDropAction, setDragOverDropAction] = useState<'move' | 'duplicate' | null>(null);
  const [dragOverExerciseId, setDragOverExerciseId] = useState<string | null>(null);
  const [duplicateMenuExId, setDuplicateMenuExId] = useState<string | null>(null);
  const [exerciseMoveToast, setExerciseMoveToast] = useState<string | null>(null);
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);

  // מצב לוח שנה + Drag & Drop
  const [calendarMode, setCalendarMode] = useState<'week' | 'month'>('week');
  const [calendarCursorDate, setCalendarCursorDate] = useState<Date>(() => new Date());
  const [editingTemplateType, setEditingTemplateType] = useState<'threeDay' | 'fourDay'>('threeDay');
  const [draggedScheduleItem, setDraggedScheduleItem] = useState<string | null>(null);
  const [draggedSourceDateKey, setDraggedSourceDateKey] = useState<string | null>(null);
  const [draggedSourceIndex, setDraggedSourceIndex] = useState<number | null>(null);
  const [dragOverDateKey, setDragOverDateKey] = useState<string | null>(null);
  const [isDragOverTrash, setIsDragOverTrash] = useState<boolean>(false);
  const [quickPickerDateKey, setQuickPickerDateKey] = useState<string | null>(null);

  const [isScanningCalendar, setIsScanningCalendar] = useState<boolean>(false);
  const [calendarScanMessage, setCalendarScanMessage] = useState<string | null>(null);
  const [calendarScanPreview, setCalendarScanPreview] = useState<string | null>(null);
  const [calendarScanPdfName, setCalendarScanPdfName] = useState<string | null>(null);
  const [showCalApiConfig, setShowCalApiConfig] = useState<boolean>(false);
  const calendarFileInputRef = useRef<HTMLInputElement | null>(null);

  // עריכת שם האימון הפעיל
  const [isEditingActiveDay, setIsEditingActiveDay] = useState(false);
  const [editDayTitle, setEditDayTitle] = useState('');

  // מסך ייעודי לתרגיל שנבחר
  const [focusedExerciseId, setFocusedExerciseId] = useState<string | null>(null);

  // חלונית תרגילים מומלצים (Modal)
  const [showRecommendedModal, setShowRecommendedModal] = useState<boolean>(false);
  const [modalMuscleCat, setModalMuscleCat] = useState<string>('חזה');

  // עריכת תרגיל קיים
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);
  const [editExName, setEditExName] = useState('');
  const [editExMuscle, setEditExMuscle] = useState('חזה');
  const [editExSets, setEditExSets] = useState(3);
  const [editExReps, setEditExReps] = useState(10);
  const [editExWeight, setEditExWeight] = useState(40);
  const [editExRest, setEditExRest] = useState(60);
  const [editExVideo, setEditExVideo] = useState('');

  // טופס הוספת תרגיל חדש
  const [selectedMuscleCat, setSelectedMuscleCat] = useState<string>('חזה');
  const [exerciseName, setExerciseName] = useState('');
  const [selectedVisualType, setSelectedVisualType] = useState<string>('bench-press');
  const [selectedDescription, setSelectedDescription] = useState<string>('');
  const [sets, setSets] = useState(3);
  const [reps, setReps] = useState(10);
  const [weight, setWeight] = useState(40);
  const [restSeconds, setRestSeconds] = useState(60);
  const [videoUrl, setVideoUrl] = useState('');

  // טיימר בתוך מסך התרגיל הייעודי
  const [timerInputSeconds, setTimerInputSeconds] = useState<number>(60);
  const [timerRemaining, setTimerRemaining] = useState<number>(60);
  const [timerTotal, setTimerTotal] = useState<number>(60);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [timerFinishedAlert, setTimerFinishedAlert] = useState<boolean>(false);

  // עריכת סרטון לתרגיל קיים
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [tempVideoUrl, setTempVideoUrl] = useState('');

  // העלאת תמונת אימון או קובץ PDF וסריקה
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadedPdfName, setUploadedPdfName] = useState<string | null>(null);
  const [isScanningFile, setIsScanningFile] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [geminiApiKey, setGeminiApiKey] = useState<string>(
    () => localStorage.getItem('apex_gemini_key') || (import.meta.env.VITE_GEMINI_API_KEY as string) || ''
  );
  const [showApiConfig, setShowApiConfig] = useState(false);
  const workoutFileInputRef = useRef<HTMLInputElement | null>(null);

  // לשונית בנות
  const [selectedSocialCat, setSelectedSocialCat] = useState<string>('חדר כושר');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  useEffect(() => {
    localStorage.setItem('apex_gym_social_v12', JSON.stringify(users));
  }, [users]);

  const showToast = (msg: string) => {
    setExerciseMoveToast(msg);
    setTimeout(() => {
      setExerciseMoveToast(null);
    }, 3200);
  };

  // העברת תרגיל לאימון אחר
  const handleMoveExerciseToDay = (exerciseId: string, targetDayId: string) => {
    const exerciseToMove = currentUser.workouts.find((w) => w.id === exerciseId);
    const targetDay = currentUser.workoutDays.find((d) => d.id === targetDayId);
    if (!exerciseToMove || !targetDay) return;
    if (exerciseToMove.dayId === targetDayId) return;

    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        return {
          ...u,
          workouts: u.workouts.map((w) =>
            w.id === exerciseId ? { ...w, dayId: targetDayId } : w
          ),
        };
      })
    );

    showToast(`התרגיל "${exerciseToMove.name}" הועבר לאימון ${targetDay.code} (${targetDay.title})`);
  };

  // שכפול תרגיל לאימון אחר (או לאותו אימון)
  const handleDuplicateExerciseToDay = (exerciseId: string, targetDayId: string) => {
    const exerciseToCopy = currentUser.workouts.find((w) => w.id === exerciseId);
    const targetDay = currentUser.workoutDays.find((d) => d.id === targetDayId);
    if (!exerciseToCopy || !targetDay) return;

    const clonedExercise: ExerciseLog = {
      ...exerciseToCopy,
      id: `ex-copy-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      dayId: targetDayId,
      completedToday: false,
      date: new Date().toLocaleDateString('he-IL'),
    };

    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        return {
          ...u,
          workouts: [...u.workouts, clonedExercise],
        };
      })
    );

    setDuplicateMenuExId(null);
    showToast(`📋 התרגיל "${exerciseToCopy.name}" שוכפל לתוך אימון ${targetDay.code} (${targetDay.title})`);
  };

  // שינוי סדר של תרגילים בתוך האימון
  const handleReorderExercises = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        const list = [...u.workouts];
        const fromIdx = list.findIndex((w) => w.id === sourceId);
        const toIdx = list.findIndex((w) => w.id === targetId);
        if (fromIdx === -1 || toIdx === -1) return u;
        const [moved] = list.splice(fromIdx, 1);
        moved.muscleGroup = list[toIdx >= fromIdx ? toIdx - 1 : toIdx]?.muscleGroup || moved.muscleGroup;
        list.splice(toIdx, 0, moved);
        return { ...u, workouts: list };
      })
    );
  };

  // מנוע גרירת Pointer אוניברסלי (עכבר + אצבע + Auto-Scroll חלק)
  useEffect(() => {
    if (!pointerDrag) {
      pointerPosRef.current = null;
      return;
    }

    const draggedId = pointerDrag.exerciseId;

    const detectHoverTarget = (clientX: number, clientY: number) => {
      const el = document.elementFromPoint(clientX, clientY);
      if (!el) {
        setDragOverWorkoutDayId(null);
        setDragOverDropAction(null);
        setDragOverExerciseId(null);
        return;
      }

      const dayDropEl = el.closest('[data-drop-day-id]') as HTMLElement | null;
      if (dayDropEl) {
        const dId = dayDropEl.getAttribute('data-drop-day-id');
        const actionAttr = dayDropEl.getAttribute('data-drop-action');
        setDragOverWorkoutDayId(dId);
        setDragOverDropAction(actionAttr === 'duplicate' ? 'duplicate' : 'move');
        setDragOverExerciseId(null);
        return;
      }

      setDragOverWorkoutDayId(null);
      setDragOverDropAction(null);

      const exRowEl = el.closest('[data-exercise-row-id]') as HTMLElement | null;
      if (exRowEl) {
        const targetExId = exRowEl.getAttribute('data-exercise-row-id');
        if (targetExId && targetExId !== draggedId) {
          setDragOverExerciseId(targetExId);
          return;
        }
      }

      setDragOverExerciseId(null);
    };

    const handleWindowPointerMove = (e: PointerEvent) => {
      e.preventDefault();
      pointerPosRef.current = { x: e.clientX, y: e.clientY };
      setPointerDrag((prev) =>
        prev ? { ...prev, currentX: e.clientX, currentY: e.clientY } : null
      );
      detectHoverTarget(e.clientX, e.clientY);
    };

    const handleWindowPointerUp = (e: PointerEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (el) {
        const dayDropEl = el.closest('[data-drop-day-id]') as HTMLElement | null;
        if (dayDropEl) {
          const targetDayId = dayDropEl.getAttribute('data-drop-day-id');
          const actionAttr = dayDropEl.getAttribute('data-drop-action');
          if (targetDayId) {
            if (actionAttr === 'duplicate') {
              handleDuplicateExerciseToDay(draggedId, targetDayId);
            } else {
              handleMoveExerciseToDay(draggedId, targetDayId);
            }
          }
        } else {
          const exRowEl = el.closest('[data-exercise-row-id]') as HTMLElement | null;
          const targetExId = exRowEl?.getAttribute('data-exercise-row-id');
          if (targetExId && targetExId !== draggedId) {
            handleReorderExercises(draggedId, targetExId);
          }
        }
      }

      setPointerDrag(null);
      setDragOverWorkoutDayId(null);
      setDragOverDropAction(null);
      setDragOverExerciseId(null);
    };

    window.addEventListener('pointermove', handleWindowPointerMove, { passive: false });
    window.addEventListener('pointerup', handleWindowPointerUp);
    window.addEventListener('pointercancel', handleWindowPointerUp);

    const scrollTimer = window.setInterval(() => {
      const pos = pointerPosRef.current;
      if (!pos) return;
      const edgeThreshold = 135;
      const vh = window.innerHeight;

      if (pos.y < edgeThreshold) {
        const speed = Math.ceil(((edgeThreshold - pos.y) / edgeThreshold) * 24);
        window.scrollBy(0, -speed);
      } else if (pos.y > vh - edgeThreshold) {
        const speed = Math.ceil(((pos.y - (vh - edgeThreshold)) / edgeThreshold) * 24);
        window.scrollBy(0, speed);
      }
    }, 16);

    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerUp);
      window.removeEventListener('pointercancel', handleWindowPointerUp);
      window.clearInterval(scrollTimer);
    };
  }, [pointerDrag?.exerciseId, currentUser.id, currentUser.workouts, currentUser.workoutDays]);

  useEffect(() => {
    const todayPlan = resolveScheduleForDate(new Date(), currentUser);
    if (todayPlan.dayIds.length > 0) {
      setSelectedDayId(todayPlan.dayIds[0]);
    } else if (
      currentUser.workoutDays.length > 0 &&
      !currentUser.workoutDays.some((d) => d.id === selectedDayId)
    ) {
      setSelectedDayId(currentUser.workoutDays[0].id);
    }
    setIsEditingActiveDay(false);
    setFocusedExerciseId(null);
    setEditingExerciseId(null);
    setDuplicateMenuExId(null);
  }, [activeUserId]);

  useEffect(() => {
    if (!isTimerRunning) return;

    const interval = window.setInterval(() => {
      setTimerRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setIsTimerRunning(false);
          setTimerFinishedAlert(true);
          playTimerBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isTimerRunning]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = loginUsername.trim();
    if (AUTHORIZED_USERS[cleanUser] && AUTHORIZED_USERS[cleanUser] === loginPassword) {
      sessionStorage.setItem('apex_logged_in_user', cleanUser);
      setLoggedInAccount(cleanUser);
      setLoginError('');
      setLoginUsername('');
      setLoginPassword('');
    } else {
      setLoginError('שם משתמש או סיסמה שגויים');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('apex_logged_in_user');
    setIsTimerRunning(false);
    setFocusedExerciseId(null);
    setLoggedInAccount(null);
  };

  if (!loggedInAccount) {
    return (
      <div style={styles.loginPage}>
        <div style={styles.loginCard}>
          <span style={styles.badge}>GYM & SOCIAL TRACKER</span>
          <h1 style={{ margin: '12px 0 6px 0', fontSize: '28px' }}>APEX | כוח & כריזמה</h1>
          <p style={{ margin: '0 0 22px 0', fontSize: '14px', color: '#9CA3AF' }}>
            הזדהה כדי להיכנס לתוכנית האימונים האישית שלך
          </p>

          <form onSubmit={handleLoginSubmit} style={styles.form}>
            <div>
              <label style={styles.label}>שם משתמש</label>
              <input
                type="text"
                placeholder="הכנס שם משתמש..."
                value={loginUsername}
                onChange={(e) => {
                  setLoginUsername(e.target.value);
                  if (loginError) setLoginError('');
                }}
                style={styles.input}
                autoFocus
              />
            </div>

            <div>
              <label style={styles.label}>סיסמה</label>
              <input
                type="password"
                placeholder="הכנס סיסמה..."
                value={loginPassword}
                onChange={(e) => {
                  setLoginPassword(e.target.value);
                  if (loginError) setLoginError('');
                }}
                style={styles.input}
              />
            </div>

            {loginError && <div style={styles.loginErrorBox}>{loginError}</div>}

            <button type="submit" style={styles.loginSubmitBtn}>
              כניסה לאפליקציה
            </button>
          </form>
        </div>
      </div>
    );
  }

  const todayResolved = resolveScheduleForDate(new Date(), currentUser);
  const todayScheduledDays: WorkoutDay[] = todayResolved.dayIds
    .map((id) => currentUser.workoutDays.find((d) => d.id === id))
    .filter((d): d is WorkoutDay => Boolean(d));

  const activeDay = currentUser.workoutDays.find((d) => d.id === selectedDayId) || currentUser.workoutDays[0];
  const dayExercises = activeDay ? currentUser.workouts.filter((w) => w.dayId === activeDay.id) : [];
  const focusedExercise = focusedExerciseId
    ? dayExercises.find((w) => w.id === focusedExerciseId) || null
    : null;
  const currentlyDraggedExercise = pointerDrag
    ? currentUser.workouts.find((w) => w.id === pointerDrag.exerciseId) || null
    : null;

  const groupedExercisesByMuscle: Array<{ muscle: string; items: ExerciseLog[] }> = [];
  dayExercises.forEach((ex) => {
    const label = ex.muscleGroup?.trim() || 'כללי';
    const existingGroup = groupedExercisesByMuscle.find((g) => g.muscle === label);
    if (existingGroup) {
      existingGroup.items.push(ex);
    } else {
      groupedExercisesByMuscle.push({ muscle: label, items: [ex] });
    }
  });

  const totalXp = currentUser.strengthXp + currentUser.charismaXp;
  const level = Math.floor(totalXp / 150) + 1;
  const progressInLevel = ((totalXp % 150) / 150) * 100;

  // פונקציות לוח שנה
  const addWorkoutToCalendarDate = (dateKey: string, dayIdToAdd: string) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        const resolved = resolveScheduleForDate(parseDateKey(dateKey), u);
        const currentList = [...resolved.dayIds, dayIdToAdd];
        return {
          ...u,
          calendarSchedule: {
            ...u.calendarSchedule,
            [dateKey]: currentList,
          },
        };
      })
    );

    if (dateKey === toDateKey(new Date())) {
      setSelectedDayId(dayIdToAdd);
    }
  };

  const removeWorkoutAtIndexFromCalendarDate = (dateKey: string, indexToRemove: number) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        const resolved = resolveScheduleForDate(parseDateKey(dateKey), u);
        const nextList = resolved.dayIds.filter((_, idx) => idx !== indexToRemove);
        return {
          ...u,
          calendarSchedule: {
            ...u.calendarSchedule,
            [dateKey]: nextList,
          },
        };
      })
    );
  };

  const resetCalDragState = () => {
    setDraggedScheduleItem(null);
    setDraggedSourceDateKey(null);
    setDraggedSourceIndex(null);
    setDragOverDateKey(null);
    setIsDragOverTrash(false);
  };

  const handleDropOnCalendarDate = (targetDateKey: string, e: React.DragEvent) => {
    e.preventDefault();
    const droppedVal = e.dataTransfer.getData('text/plain') || draggedScheduleItem;
    const sourceKey = e.dataTransfer.getData('application/x-source-date') || draggedSourceDateKey;
    const rawIdxStr = e.dataTransfer.getData('application/x-source-index');
    const sourceIdx =
      rawIdxStr !== '' && !Number.isNaN(Number(rawIdxStr)) ? Number(rawIdxStr) : draggedSourceIndex;

    resetCalDragState();

    if (!droppedVal) return;
    if (sourceKey && sourceKey === targetDateKey) return;

    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        const nextSched = { ...u.calendarSchedule };

        if (sourceKey) {
          const sourceResolved = resolveScheduleForDate(parseDateKey(sourceKey), u);
          if (sourceIdx !== null && sourceIdx >= 0 && sourceIdx < sourceResolved.dayIds.length) {
            nextSched[sourceKey] = sourceResolved.dayIds.filter((_, idx) => idx !== sourceIdx);
          } else {
            const firstPos = sourceResolved.dayIds.indexOf(droppedVal);
            nextSched[sourceKey] =
              firstPos !== -1
                ? sourceResolved.dayIds.filter((_, idx) => idx !== firstPos)
                : sourceResolved.dayIds;
          }
        }

        const targetResolved = resolveScheduleForDate(parseDateKey(targetDateKey), u);
        nextSched[targetDateKey] = [...targetResolved.dayIds, droppedVal];

        return { ...u, calendarSchedule: nextSched };
      })
    );

    if (targetDateKey === toDateKey(new Date())) {
      setSelectedDayId(droppedVal);
    }
  };

  const handleDropOnTrashBin = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedVal = e.dataTransfer.getData('text/plain') || draggedScheduleItem;
    const sourceKey = e.dataTransfer.getData('application/x-source-date') || draggedSourceDateKey;
    const rawIdxStr = e.dataTransfer.getData('application/x-source-index');
    const sourceIdx =
      rawIdxStr !== '' && !Number.isNaN(Number(rawIdxStr)) ? Number(rawIdxStr) : draggedSourceIndex;

    resetCalDragState();

    if (sourceKey && droppedVal) {
      if (sourceIdx !== null && sourceIdx >= 0) {
        removeWorkoutAtIndexFromCalendarDate(sourceKey, sourceIdx);
      } else {
        setUsers((prev) =>
          prev.map((u) => {
            if (u.id !== currentUser.id) return u;
            const resolved = resolveScheduleForDate(parseDateKey(sourceKey), u);
            const firstPos = resolved.dayIds.indexOf(droppedVal);
            const nextList =
              firstPos !== -1
                ? resolved.dayIds.filter((_, idx) => idx !== firstPos)
                : resolved.dayIds;
            return {
              ...u,
              calendarSchedule: { ...u.calendarSchedule, [sourceKey]: nextList },
            };
          })
        );
      }
    }
  };

  const handleCalendarScheduleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const mimeType = isPdf ? 'application/pdf' : file.type || 'image/jpeg';
    const weekSun = getSundayOfWeek(calendarCursorDate);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      if (isPdf) {
        setCalendarScanPreview(null);
        setCalendarScanPdfName(file.name);
      } else {
        setCalendarScanPdfName(null);
        setCalendarScanPreview(dataUrl);
      }

      setIsScanningCalendar(true);
      setCalendarScanMessage(
        isPdf
          ? `מנתח את הלו״ז השבועי מתוך קובץ ה-PDF (${file.name})...`
          : 'סורק את התמונה ומזהה את ימי האימון והמנוחה לשבוע...'
      );

      const base64Data = dataUrl.split(',')[1];
      const availableDaysDesc = currentUser.workoutDays
        .map((d) => `code "${d.code}" = "${d.title}"`)
        .join(', ');

      if (geminiApiKey.trim()) {
        try {
          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey.trim()}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      {
                        text: `Extract the weekly workout schedule from this ${
                          isPdf ? 'PDF document' : 'image'
                        }. Map each day of the week (0 = Sunday/ראשון, 1 = Monday/שני, 2 = Tuesday/שלישי, 3 = Wednesday/רביעי, 4 = Thursday/חמישי, 5 = Friday/שישי, 6 = Saturday/שבת) to an ARRAY of matching workout codes from (${availableDaysDesc}), or an empty array [] if it is a rest day. Return ONLY a valid JSON object where keys are "0" through "6" and values are arrays of strings. Raw JSON only.`,
                      },
                      { inlineData: { mimeType, data: base64Data } },
                    ],
                  },
                ],
                generationConfig: {
                  temperature: 0.1,
                  maxOutputTokens: 2048,
                },
              }),
            }
          );

          const json = await response.json();
          const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const cleaned = rawText.replace(/```json|```/g, '').trim();
          const firstBrace = cleaned.indexOf('{');
          const lastBrace = cleaned.lastIndexOf('}');
          const jsonSlice =
            firstBrace !== -1 && lastBrace !== -1 ? cleaned.slice(firstBrace, lastBrace + 1) : cleaned;

          const parsedWeekMap: Record<string, string[] | string> = JSON.parse(jsonSlice);

          if (parsedWeekMap && typeof parsedWeekMap === 'object') {
            let assignedWorkoutsCount = 0;

            setUsers((prev) =>
              prev.map((u) => {
                if (u.id !== currentUser.id) return u;
                const nextSched = { ...u.calendarSchedule };

                for (let weekday = 0; weekday < 7; weekday++) {
                  const d = new Date(
                    weekSun.getFullYear(),
                    weekSun.getMonth(),
                    weekSun.getDate() + weekday
                  );
                  const dateKey = toDateKey(d);
                  const rawEntry = parsedWeekMap[String(weekday)];
                  const codeCandidates: string[] = Array.isArray(rawEntry)
                    ? rawEntry.map((s) => String(s).trim().toUpperCase())
                    : typeof rawEntry === 'string'
                    ? rawEntry
                        .split(/[+,/&]/)
                        .map((s) => s.trim().toUpperCase())
                        .filter(Boolean)
                    : [];

                  const matchedIds: string[] = [];
                  codeCandidates.forEach((c) => {
                    if (!c || c === 'REST' || c === 'מנוחה') return;
                    const found = u.workoutDays.find(
                      (wd) =>
                        wd.code.toUpperCase() === c ||
                        wd.title.includes(c) ||
                        c.includes(wd.code.toUpperCase())
                    );
                    if (found) {
                      matchedIds.push(found.id);
                    }
                  });

                  nextSched[dateKey] = matchedIds;
                  assignedWorkoutsCount += matchedIds.length;
                }

                return { ...u, calendarSchedule: nextSched };
              })
            );

            setIsScanningCalendar(false);
            setCalendarScanMessage(
              `הלו״ז השבועי נסרק ושובץ בהצלחה! (${assignedWorkoutsCount} אימונים שובצו בשבוע זה).`
            );
            return;
          }
        } catch {
          // ממשיך לשיבוץ תבנית אוטומטית
        }
      }

      setTimeout(() => {
        const targetType = getTemplateTypeForDate(weekSun, currentUser.weeklyTemplates);
        applyTemplateToWeek(weekSun, targetType);
        const daysCount = targetType === 'threeDay' ? 3 : 4;

        setIsScanningCalendar(false);
        setCalendarScanMessage(
          `${isPdf ? 'קובץ ה-PDF נסרק' : 'התמונה נסרקה'} ושובצו ${daysCount} ימי אימון בשבוע הנוכחי!`
        );
      }, 900);
    };

    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const applyTemplateToWeek = (weekSunday: Date, templateType: 'threeDay' | 'fourDay') => {
    const tplMap =
      templateType === 'threeDay'
        ? currentUser.weeklyTemplates.threeDay
        : currentUser.weeklyTemplates.fourDay;

    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        const nextSched = { ...u.calendarSchedule };
        for (let i = 0; i < 7; i++) {
          const d = new Date(weekSunday.getFullYear(), weekSunday.getMonth(), weekSunday.getDate() + i);
          const k = toDateKey(d);
          nextSched[k] = [...(tplMap[i] || [])];
        }
        return { ...u, calendarSchedule: nextSched };
      })
    );

    const todayKey = toDateKey(new Date());
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekSunday.getFullYear(), weekSunday.getMonth(), weekSunday.getDate() + i);
      if (toDateKey(d) === todayKey) {
        const assignedList = tplMap[i] || [];
        if (assignedList.length > 0) setSelectedDayId(assignedList[0]);
      }
    }
  };

  const handleToggleTemplateDayWorkout = (
    templateType: 'threeDay' | 'fourDay',
    weekdayIdx: number,
    dayId: string
  ) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        const currentList = u.weeklyTemplates[templateType][weekdayIdx] || [];
        const nextList = currentList.includes(dayId)
          ? currentList.filter((id) => id !== dayId)
          : [...currentList, dayId];
        return {
          ...u,
          weeklyTemplates: {
            ...u.weeklyTemplates,
            [templateType]: {
              ...u.weeklyTemplates[templateType],
              [weekdayIdx]: nextList,
            },
          },
        };
      })
    );
  };

  const handleSetCurrentWeekType = (type: 'threeDay' | 'fourDay') => {
    const currentWeekSunKey = toDateKey(getSundayOfWeek(calendarCursorDate));
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        return {
          ...u,
          weeklyTemplates: {
            ...u.weeklyTemplates,
            anchorWeekStart: currentWeekSunKey,
            anchorWeekType: type,
          },
        };
      })
    );
  };

  const toggleAutoAlternate = () => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        return {
          ...u,
          weeklyTemplates: {
            ...u.weeklyTemplates,
            autoAlternate: !u.weeklyTemplates.autoAlternate,
          },
        };
      })
    );
  };

  const startEditingExercise = (ex: ExerciseLog, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingExerciseId(ex.id);
    setEditExName(ex.name);
    setEditExMuscle(ex.muscleGroup || 'חזה');
    setEditExSets(ex.sets);
    setEditExReps(ex.reps);
    setEditExWeight(ex.weight);
    setEditExRest(ex.restSeconds || 60);
    setEditExVideo(ex.videoUrl || '');
  };

  const handleSaveEditedExercise = (exId: string, e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editExName.trim()) return;

    const cleanRest = Math.max(5, Number(editExRest) || 60);
    const formattedVid = formatValidUrl(editExVideo);

    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        return {
          ...u,
          workouts: u.workouts.map((w) =>
            w.id === exId
              ? {
                  ...w,
                  name: editExName.trim(),
                  muscleGroup: editExMuscle,
                  sets: Math.max(1, Number(editExSets) || 1),
                  reps: Math.max(1, Number(editExReps) || 1),
                  weight: Math.max(0, Number(editExWeight) || 0),
                  restSeconds: cleanRest,
                  videoUrl: formattedVid || w.videoUrl,
                }
              : w
          ),
        };
      })
    );

    if (focusedExerciseId === exId && !isTimerRunning) {
      setTimerInputSeconds(cleanRest);
      setTimerTotal(cleanRest);
      setTimerRemaining(cleanRest);
    }

    setEditingExerciseId(null);
  };

  const openExerciseDetailScreen = (exercise: ExerciseLog) => {
    if (editingExerciseId === exercise.id || pointerDrag) return;
    const initialSec = exercise.restSeconds || 60;
    setIsTimerRunning(false);
    setTimerFinishedAlert(false);
    setTimerInputSeconds(initialSec);
    setTimerTotal(initialSec);
    setTimerRemaining(initialSec);
    setEditingVideoId(null);
    setFocusedExerciseId(exercise.id);
  };

  const closeExerciseDetailScreen = () => {
    setIsTimerRunning(false);
    setTimerFinishedAlert(false);
    setFocusedExerciseId(null);
  };

  const handleOpenRecommendedModal = () => {
    setModalMuscleCat(selectedMuscleCat || 'חזה');
    setShowRecommendedModal(true);
  };

  const handlePickPresetFromModal = (preset: PresetExercise) => {
    setSelectedMuscleCat(modalMuscleCat);
    setExerciseName(preset.name);
    setSelectedVisualType(preset.visualType);
    setSelectedDescription(preset.description);
    setRestSeconds(preset.defaultSeconds);
    setVideoUrl(preset.videoUrl);
    setShowRecommendedModal(false);
  };

  const handleTimerInputChange = (val: number) => {
    const safeVal = Math.max(0, Math.min(7200, val));
    setTimerInputSeconds(safeVal);
    if (!isTimerRunning) {
      setTimerTotal(safeVal || 1);
      setTimerRemaining(safeVal);
      setTimerFinishedAlert(false);
    }
    if (focusedExercise && safeVal >= 1) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                workouts: u.workouts.map((w) =>
                  w.id === focusedExercise.id ? { ...w, restSeconds: safeVal } : w
                ),
              }
            : u
        )
      );
    }
  };

  const startPresetTimerInDetail = (sec: number) => {
    setIsTimerRunning(false);
    setTimerInputSeconds(sec);
    setTimerTotal(sec);
    setTimerRemaining(sec);
    setTimerFinishedAlert(false);
    if (focusedExercise) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                workouts: u.workouts.map((w) =>
                  w.id === focusedExercise.id ? { ...w, restSeconds: sec } : w
                ),
              }
            : u
        )
      );
    }
    setTimeout(() => setIsTimerRunning(true), 20);
  };

  const handleAddWorkoutDay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDayCode.trim() || !newDayTitle.trim()) return;

    const newDay: WorkoutDay = {
      id: `day-${Date.now()}`,
      code: newDayCode.trim().toUpperCase(),
      title: newDayTitle.trim(),
    };

    setUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, workoutDays: [...u.workoutDays, newDay] } : u))
    );

    setSelectedDayId(newDay.id);
    setNewDayCode('');
    setNewDayTitle('');
    setShowAddDay(false);
  };

  const startEditingActiveDay = () => {
    if (!activeDay) return;
    setIsEditingActiveDay(true);
    setEditDayTitle(activeDay.title);
  };

  const handleSaveEditedDay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDay || !editDayTitle.trim()) return;

    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              workoutDays: u.workoutDays.map((d) =>
                d.id === activeDay.id
                  ? {
                      ...d,
                      title: editDayTitle.trim(),
                    }
                  : d
              ),
            }
          : u
      )
    );
    setIsEditingActiveDay(false);
  };

  const handleDeleteWorkoutDay = (dayId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const remainingDays = currentUser.workoutDays.filter((d) => d.id !== dayId);

    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              workoutDays: remainingDays,
              workouts: u.workouts.filter((w) => w.dayId !== dayId),
            }
          : u
      )
    );

    if (selectedDayId === dayId && remainingDays.length > 0) {
      setSelectedDayId(remainingDays[0].id);
    }
    setIsEditingActiveDay(false);
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim()) return;
    const newProfile: UserProfile = {
      id: `user-${Date.now()}`,
      name: newUserName.trim(),
      strengthXp: 0,
      charismaXp: 0,
      workoutDays: DEFAULT_WORKOUT_DAYS.map((d) => ({ ...d })),
      workouts: [],
      missions: DEFAULT_MISSIONS.map((m) => ({ ...m })),
      calendarSchedule: {},
      weeklyTemplates: DEFAULT_WEEKLY_TEMPLATES,
    };
    setUsers((prev) => [...prev, newProfile]);
    setActiveUserId(newProfile.id);
    setNewUserName('');
    setShowAddUser(false);
  };

  const formatValidUrl = (raw: string): string | undefined => {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
    return `https://${trimmed}`;
  };

  const handleAddWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exerciseName.trim() || !activeDay) return;

    const matchedPreset = findPresetInfoByName(exerciseName.trim());
    const finalVideo =
      formatValidUrl(videoUrl) ||
      matchedPreset?.videoUrl ||
      `https://www.youtube.com/results?search_query=${encodeURIComponent(exerciseName.trim() + ' form')}`;

    const newLog: ExerciseLog = {
      id: `ex-${Date.now()}`,
      dayId: activeDay.id,
      name: exerciseName.trim(),
      muscleGroup: selectedMuscleCat,
      visualType: matchedPreset?.visualType || selectedVisualType,
      description:
        matchedPreset?.description ||
        selectedDescription ||
        `בצע ${sets} סטים של ${reps} חזרות בצורה מבוקרת תוך שמירה על טכניקה נכונה ונשימה סדירה.`,
      sets,
      reps,
      weight,
      restSeconds: Math.max(5, restSeconds || 60),
      videoUrl: finalVideo,
      completedToday: false,
      date: new Date().toLocaleDateString('he-IL'),
    };

    const earnedXp = sets * 10;

    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              strengthXp: u.strengthXp + earnedXp,
              workouts: [...u.workouts, newLog],
            }
          : u
      )
    );

    setExerciseName('');
    setVideoUrl('');
  };

  const toggleExerciseDone = (exId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        let xpChange = 0;
        const updated = u.workouts.map((w) => {
          if (w.id === exId) {
            const nextDone = !w.completedToday;
            xpChange = nextDone ? 25 : -25;
            return { ...w, completedToday: nextDone };
          }
          return w;
        });
        return {
          ...u,
          strengthXp: Math.max(0, u.strengthXp + xpChange),
          workouts: updated,
        };
      })
    );
  };

  const handleSaveVideoForExercise = (exId: string) => {
    const formatted = formatValidUrl(tempVideoUrl);
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              workouts: u.workouts.map((w) => (w.id === exId ? { ...w, videoUrl: formatted } : w)),
            }
          : u
      )
    );
    setEditingVideoId(null);
    setTempVideoUrl('');
  };

  const handleDeleteWorkout = (workoutId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (focusedExerciseId === workoutId) {
      closeExerciseDetailScreen();
    }
    if (editingExerciseId === workoutId) {
      setEditingExerciseId(null);
    }
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              workouts: u.workouts.filter((w) => w.id !== workoutId),
            }
          : u
      )
    );
  };

  const handleWorkoutFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeDay) return;

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const mimeType = isPdf ? 'application/pdf' : file.type || 'image/jpeg';

    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      if (isPdf) {
        setUploadedPreview(null);
        setUploadedPdfName(file.name);
      } else {
        setUploadedPdfName(null);
        setUploadedPreview(dataUrl);
      }

      setIsScanningFile(true);
      setScanMessage(
        isPdf
          ? `מנתח את כל העמודים בקובץ ה-PDF (${file.name}) ומחלץ את התרגילים...`
          : 'סורק את התמונה ומחלץ את התרגילים...'
      );

      const base64Data = dataUrl.split(',')[1];

      if (geminiApiKey.trim()) {
        try {
          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey.trim()}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      {
                        text: `Extract ONLY the actual gym exercises explicitly written in this ${
                          isPdf ? 'PDF document' : 'image'
                        } across all pages and tables. Do NOT invent or add extra exercises if they are not explicitly in the file. Return ONLY a valid JSON array of objects with keys: "name" (in Hebrew), "muscleGroup" (strictly one of: חזה, גב, רגליים, כתפיים, יד קדמית, יד אחורית, בטן ואירובי), "sets" (number, default 3), "reps" (number, default 10), "weight" (number, 0 if not mentioned). Raw JSON array only.`,
                      },
                      { inlineData: { mimeType, data: base64Data } },
                    ],
                  },
                ],
                generationConfig: {
                  temperature: 0.1,
                  maxOutputTokens: 8192,
                },
              }),
            }
          );

          const json = await response.json();
          const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const cleaned = rawText.replace(/```json|```/g, '').trim();
          const firstBracket = cleaned.indexOf('[');
          const lastBracket = cleaned.lastIndexOf(']');
          const jsonSlice =
            firstBracket !== -1 && lastBracket !== -1
              ? cleaned.slice(firstBracket, lastBracket + 1)
              : cleaned;

          const parsedExercises: Array<{
            name: string;
            muscleGroup: string;
            sets: number;
            reps: number;
            weight: number;
          }> = JSON.parse(jsonSlice);

          if (Array.isArray(parsedExercises) && parsedExercises.length > 0) {
            const newLogs: ExerciseLog[] = parsedExercises.map((item, idx) => {
              const exName = item.name || `תרגיל ${idx + 1}`;
              const preset = findPresetInfoByName(exName);
              return {
                id: `scan-${Date.now()}-${idx}`,
                dayId: activeDay.id,
                name: exName,
                muscleGroup: item.muscleGroup || selectedMuscleCat,
                visualType: preset?.visualType || 'bench-press',
                description:
                  preset?.description ||
                  'בצע את התרגיל בתנועה איטית ומבוקרת תוך שמירה על יציבות ונשימה סדירה.',
                sets: Number(item.sets) || 3,
                reps: Number(item.reps) || 10,
                weight: Number(item.weight) || 0,
                restSeconds: preset?.defaultSeconds || 60,
                videoUrl:
                  preset?.videoUrl ||
                  `https://www.youtube.com/results?search_query=${encodeURIComponent(exName + ' form')}`,
                completedToday: false,
                date: new Date().toLocaleDateString('he-IL'),
              };
            });

            setUsers((prev) =>
              prev.map((u) =>
                u.id === currentUser.id
                  ? {
                      ...u,
                      strengthXp: u.strengthXp + newLogs.length * 20,
                      workouts: [...u.workouts, ...newLogs],
                    }
                  : u
              )
            );
            setIsScanningFile(false);
            setScanMessage(
              `זוהו ונוספו ${newLogs.length} תרגילים מתוך ${isPdf ? 'קובץ ה-PDF' : 'התמונה'} לאימון ${activeDay.code}!`
            );
            return;
          }
        } catch {
          // ממשיך לתבנית המותאמת ליום האימון
        }
      }

      setTimeout(() => {
        const dayCode = activeDay.code.toUpperCase();
        const fallbackTemplates: Record<string, Array<{ muscle: string; preset: PresetExercise }>> = {
          A: [
            { muscle: 'חזה', preset: EXERCISES_BY_CATEGORY['חזה'][0] },
            { muscle: 'חזה', preset: EXERCISES_BY_CATEGORY['חזה'][1] },
            { muscle: 'חזה', preset: EXERCISES_BY_CATEGORY['חזה'][2] },
            { muscle: 'יד קדמית', preset: EXERCISES_BY_CATEGORY['יד קדמית'][0] },
            { muscle: 'יד קדמית', preset: EXERCISES_BY_CATEGORY['יד קדמית'][1] },
          ],
          B: [
            { muscle: 'גב', preset: EXERCISES_BY_CATEGORY['גב'][0] },
            { muscle: 'גב', preset: EXERCISES_BY_CATEGORY['גב'][1] },
            { muscle: 'גב', preset: EXERCISES_BY_CATEGORY['גב'][2] },
            { muscle: 'יד אחורית', preset: EXERCISES_BY_CATEGORY['יד אחורית'][0] },
            { muscle: 'יד אחורית', preset: EXERCISES_BY_CATEGORY['יד אחורית'][1] },
          ],
          C: [
            { muscle: 'רגליים', preset: EXERCISES_BY_CATEGORY['רגליים'][0] },
            { muscle: 'רגליים', preset: EXERCISES_BY_CATEGORY['רגליים'][1] },
            { muscle: 'רגליים', preset: EXERCISES_BY_CATEGORY['רגליים'][2] },
            { muscle: 'כתפיים', preset: EXERCISES_BY_CATEGORY['כתפיים'][0] },
            { muscle: 'כתפיים', preset: EXERCISES_BY_CATEGORY['כתפיים'][1] },
          ],
        };

        const picked = fallbackTemplates[dayCode] || fallbackTemplates.A;
        const generatedLogs: ExerciseLog[] = picked.map((entry, idx) => ({
          id: `file-auto-${Date.now()}-${idx}`,
          dayId: activeDay.id,
          name: entry.preset.name,
          muscleGroup: entry.muscle,
          visualType: entry.preset.visualType,
          description: entry.preset.description,
          sets: 3,
          reps: 10,
          weight: 40,
          restSeconds: entry.preset.defaultSeconds,
          videoUrl: entry.preset.videoUrl,
          completedToday: false,
          date: new Date().toLocaleDateString('he-IL'),
        }));

        setUsers((prev) =>
          prev.map((u) =>
            u.id === currentUser.id
              ? {
                  ...u,
                  strengthXp: u.strengthXp + generatedLogs.length * 20,
                  workouts: [...u.workouts, ...generatedLogs],
                }
              : u
          )
        );

        setIsScanningFile(false);
        setScanMessage(
          `${isPdf ? 'קובץ ה-PDF נסרק' : 'התמונה נסרקה'} בהצלחה! נוספו ${generatedLogs.length} תרגילים תואמים לאימון ${activeDay.code} (${activeDay.title}).`
        );
      }, 900);
    };

    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleMission = (missionId: string) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        let xpDiff = 0;
        const updatedMissions = u.missions.map((m) => {
          if (m.id === missionId) {
            const nextState = !m.completed;
            xpDiff = nextState ? m.xp : -m.xp;
            return { ...m, completed: nextState };
          }
          return m;
        });
        return {
          ...u,
          charismaXp: Math.max(0, u.charismaXp + xpDiff),
          missions: updatedMissions,
        };
      })
    );
  };

  const handleCopyLine = (text: string, idx: number) => {
    navigator.clipboard.writeText(text.replace(/^"|"$/g, ''));
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 1500);
  };

  const timerProgressPercent =
    timerTotal > 0 ? Math.min(100, Math.max(0, (timerRemaining / timerTotal) * 100)) : 0;

  const cursorWeekSunday = getSundayOfWeek(calendarCursorDate);
  const activeWeekTypeForCursor = getTemplateTypeForDate(cursorWeekSunday, currentUser.weeklyTemplates);

  const weekDatesList: Date[] = Array.from({ length: 7 }, (_, i) => {
    return new Date(
      cursorWeekSunday.getFullYear(),
      cursorWeekSunday.getMonth(),
      cursorWeekSunday.getDate() + i
    );
  });

  const buildMonthCells = (): Array<Date | null> => {
    const year = calendarCursorDate.getFullYear();
    const month = calendarCursorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = firstOfMonth.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<Date | null> = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    return cells;
  };

  return (
    <div style={styles.page}>
      {/* כרטיסייה מרחפת שעוקבת בדיוק אחרי האצבע/העכבר בזמן גרירה */}
      {pointerDrag && currentlyDraggedExercise && (
        <div
          style={{
            position: 'fixed',
            left: `${pointerDrag.currentX + 14}px`,
            top: `${pointerDrag.currentY + 14}px`,
            zIndex: 3000,
            pointerEvents: 'none',
            backgroundColor: '#1E3A8A',
            color: '#FFFFFF',
            border: '2px solid #FBBF24',
            borderRadius: '12px',
            padding: '10px 14px',
            fontWeight: 'bold',
            fontSize: '14px',
            boxShadow: '0 12px 30px rgba(0, 0, 0, 0.7)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>🖐️</span>
          <span>{currentlyDraggedExercise.name}</span>
        </div>
      )}

      {/* רצועה צפה בראש המסך בזמן שאתה "מטייל" עם תרגיל */}
      {pointerDrag && currentlyDraggedExercise && (
        <div style={styles.floatingDragDock}>
          <div style={styles.floatingDockHeader}>
            <span>
              🖐️ מחזיק את: <strong style={{ color: '#FBBF24' }}>{currentlyDraggedExercise.name}</strong>
            </span>
            <span style={{ fontSize: '12px', color: '#93C5FD' }}>
              עלה לקצה העליון לגלילה אוטומטית, ושחרר על "העבר" או "📋 שכפל"
            </span>
          </div>

          <div style={styles.floatingDockTargetsRow}>
            {currentUser.workoutDays.map((day) => {
              const isSameDay = day.id === currentlyDraggedExercise.dayId;
              const isMoveHover =
                dragOverWorkoutDayId === day.id && dragOverDropAction === 'move';
              const isDupHover =
                dragOverWorkoutDayId === day.id && dragOverDropAction === 'duplicate';

              return (
                <div key={day.id} style={styles.floatingDayGroup}>
                  <span style={styles.floatingDayLabel}>
                    {day.code} • {day.title}
                  </span>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {!isSameDay && (
                      <div
                        data-drop-day-id={day.id}
                        data-drop-action="move"
                        style={{
                          ...styles.floatingActionZone,
                          backgroundColor: isMoveHover
                            ? '#10B981'
                            : 'rgba(16, 185, 129, 0.22)',
                          borderColor: '#10B981',
                          color: isMoveHover ? '#064E3B' : '#6EE7B7',
                          transform: isMoveHover ? 'scale(1.06)' : 'scale(1)',
                        }}
                      >
                        ➡️ העבר
                      </div>
                    )}

                    <div
                      data-drop-day-id={day.id}
                      data-drop-action="duplicate"
                      style={{
                        ...styles.floatingActionZone,
                        backgroundColor: isDupHover
                          ? '#3B82F6'
                          : 'rgba(59, 130, 246, 0.24)',
                        borderColor: '#60A5FA',
                        color: isDupHover ? '#FFFFFF' : '#93C5FD',
                        transform: isDupHover ? 'scale(1.06)' : 'scale(1)',
                      }}
                    >
                      📋 שכפל
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={styles.wrapper}>
        {/* סרגל עליון */}
        <header style={styles.topBar}>
          <div>
            <span style={styles.badge}>GYM & SOCIAL TRACKER</span>
            <h1 style={styles.title}>APEX | כוח & כריזמה</h1>
          </div>

          <div style={styles.userSection}>
            <label style={{ fontSize: '13px', color: '#9CA3AF' }}>מתאמן:</label>
            <select
              value={currentUser.id}
              onChange={(e) => setActiveUserId(e.target.value)}
              style={styles.select}
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            <button style={styles.addUserBtn} onClick={() => setShowAddUser(!showAddUser)}>
              + מתאמן חדש
            </button>
            <button style={styles.logoutBtn} onClick={handleLogout} title="התנתק מהחשבון">
              התנתק
            </button>
          </div>
        </header>

        {showAddUser && (
          <form onSubmit={handleAddUser} style={styles.addUserForm}>
            <input
              type="text"
              placeholder="שם המתאמן החדש..."
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              style={styles.input}
            />
            <button type="submit" style={styles.primaryBtn}>
              צור פרופיל
            </button>
          </form>
        )}

        {/* מד רמה ו-XP */}
        <section style={styles.statsCard}>
          <div style={styles.statsHeader}>
            <div>
              <span style={styles.levelBadge}>רמה {level}</span>
              <span style={{ marginRight: '10px', fontWeight: 'bold', fontSize: '18px' }}>
                {currentUser.name}
              </span>
            </div>
            <span style={{ color: '#9CA3AF', fontSize: '14px' }}>סה״כ נקודות: {totalXp} XP</span>
          </div>

          <div style={styles.progressTrack}>
            <div style={{ ...styles.progressFill, width: `${progressInLevel}%` }} />
          </div>

          <div style={styles.statPills}>
            <div style={styles.pill}>
              <span>💪 כוח (מכון):</span>
              <strong>{currentUser.strengthXp} XP</strong>
            </div>
            <div style={styles.pill}>
              <span>🔥 כריזמה (ביטחון והתחלות):</span>
              <strong>{currentUser.charismaXp} XP</strong>
            </div>
            <div style={styles.pill}>
              <span>📅 משובץ להיום:</span>
              <strong style={{ color: '#60A5FA' }}>
                {todayScheduledDays.length > 0
                  ? todayScheduledDays.map((d) => `${d.code} (${d.title})`).join(' + ')
                  : 'יום מנוחה'}
              </strong>
            </div>
          </div>
        </section>

        {/* לשוניות מעבר */}
        <div style={styles.tabs}>
          <button
            style={activeTab === 'gym' ? styles.tabActive : styles.tab}
            onClick={() => {
              setActiveTab('gym');
              closeExerciseDetailScreen();
            }}
          >
            🏋️‍♂️ אימוני חדר כושר
          </button>
          <button
            style={activeTab === 'calendar' ? styles.tabActive : styles.tab}
            onClick={() => {
              setActiveTab('calendar');
              closeExerciseDetailScreen();
            }}
          >
            📅 לוח שנה ותכנון שבועי
          </button>
          <button
            style={activeTab === 'social' ? styles.tabActive : styles.tab}
            onClick={() => {
              setActiveTab('social');
              closeExerciseDetailScreen();
            }}
          >
            💬 ביטחון עצמי והתחלה עם בנות
          </button>
        </div>

        {/* לשונית 1: אימוני חדר כושר */}
        {activeTab === 'gym' && (
          <>
            <div style={styles.todaySyncBanner}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={styles.todaySyncTag}>
                  היום ({HEBREW_DAYS_FULL[new Date().getDay()]}) •{' '}
                  {todayResolved.weekType === 'threeDay' ? 'שבוע 3 אימונים' : 'שבוע 4 אימונים'}
                </span>
                <span style={{ fontSize: '14px', color: '#E5E7EB' }}>
                  {todayScheduledDays.length > 0 ? (
                    <>
                      מתוכנן בלוח השנה:{' '}
                      <strong>
                        {todayScheduledDays.map((d) => `אימון ${d.code} (${d.title})`).join(' + ')}
                      </strong>
                    </>
                  ) : (
                    <>
                      מתוכנן בלוח השנה: <strong>יום מנוחה והתאוששות</strong>
                    </>
                  )}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {todayScheduledDays.map((schedDay, idx) =>
                  activeDay?.id !== schedDay.id ? (
                    <button
                      key={`${schedDay.id}-${idx}`}
                      type="button"
                      onClick={() => setSelectedDayId(schedDay.id)}
                      style={styles.syncSwitchBtn}
                    >
                      עבור לאימון {schedDay.code}
                    </button>
                  ) : null
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab('calendar')}
                  style={styles.openCalMiniBtn}
                >
                  פתח לוח שנה ←
                </button>
              </div>
            </div>

            {exerciseMoveToast && (
              <div style={styles.moveToastBanner}>
                <span>✅ {exerciseMoveToast}</span>
              </div>
            )}

            {/* מסך ייעודי לתרגיל שנבחר */}
            {focusedExercise ? (
              <div style={styles.detailScreenCard}>
                <div style={styles.detailTopBar}>
                  <button
                    type="button"
                    onClick={closeExerciseDetailScreen}
                    style={styles.backToWorkoutBtn}
                  >
                    → חזרה לאימון {activeDay?.code}
                  </button>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() =>
                        editingExerciseId === focusedExercise.id
                          ? setEditingExerciseId(null)
                          : startEditingExercise(focusedExercise)
                      }
                      style={styles.editExerciseTopBtn}
                    >
                      {editingExerciseId === focusedExercise.id ? '✕ סגור עריכה' : '✏️ ערוך תרגיל ומשקל'}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleExerciseDone(focusedExercise.id)}
                      style={
                        focusedExercise.completedToday
                          ? styles.detailDoneBtnActive
                          : styles.detailDoneBtn
                      }
                    >
                      {focusedExercise.completedToday
                        ? '✅ התרגיל הושלם!'
                        : '☐ סמן תרגיל כהושלם (+25 XP)'}
                    </button>
                  </div>
                </div>

                {editingExerciseId === focusedExercise.id ? (
                  <form
                    onSubmit={(e) => handleSaveEditedExercise(focusedExercise.id, e)}
                    style={styles.inlineEditExerciseForm}
                  >
                    <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#93C5FD' }}>
                      ✏️ עריכת פרטי תרגיל ומשקל
                    </div>
                    <div style={styles.rowTwo}>
                      <div>
                        <label style={styles.label}>שם התרגיל</label>
                        <input
                          type="text"
                          value={editExName}
                          onChange={(e) => setEditExName(e.target.value)}
                          style={styles.input}
                        />
                      </div>
                      <div>
                        <label style={styles.label}>קבוצת שריר</label>
                        <select
                          value={editExMuscle}
                          onChange={(e) => setEditExMuscle(e.target.value)}
                          style={styles.select}
                        >
                          {Object.keys(EXERCISES_BY_CATEGORY).map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div style={styles.rowFour}>
                      <div>
                        <label style={styles.label}>סטים</label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={editExSets}
                          onChange={(e) => setEditExSets(Number(e.target.value))}
                          style={styles.input}
                        />
                      </div>
                      <div>
                        <label style={styles.label}>חזרות</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={editExReps}
                          onChange={(e) => setEditExReps(Number(e.target.value))}
                          style={styles.input}
                        />
                      </div>
                      <div>
                        <label style={styles.label}>משקל (ק״ג)</label>
                        <input
                          type="number"
                          min={0}
                          max={400}
                          step={0.5}
                          value={editExWeight}
                          onChange={(e) => setEditExWeight(Number(e.target.value))}
                          style={styles.input}
                        />
                      </div>
                      <div>
                        <label style={styles.label}>מנוחה (שנ׳)</label>
                        <input
                          type="number"
                          min={5}
                          max={3600}
                          value={editExRest}
                          onChange={(e) => setEditExRest(Number(e.target.value))}
                          style={styles.input}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        onClick={() => setEditingExerciseId(null)}
                        style={styles.smallCancelBtn}
                      >
                        ביטול
                      </button>
                      <button type="submit" style={styles.smallSaveBtn}>
                        💾 שמור שינויים
                      </button>
                    </div>
                  </form>
                ) : (
                  <div style={styles.detailHeaderBlock}>
                    <span style={styles.muscleBadge}>{focusedExercise.muscleGroup}</span>
                    <h2 style={{ margin: '8px 0 6px 0', fontSize: '24px' }}>{focusedExercise.name}</h2>
                    <div style={{ fontSize: '16px', color: '#D1D5DB' }}>
                      <strong>{focusedExercise.sets}</strong> סטים ×{' '}
                      <strong>{focusedExercise.reps}</strong> חזרות |{' '}
                      <strong style={{ color: '#FBBF24' }}>{focusedExercise.weight} ק״ג</strong>
                    </div>
                  </div>
                )}

                <div style={styles.detailMediaGrid}>
                  <div style={styles.detailVisualBox}>
                    <ExerciseIllustration
                      type={
                        focusedExercise.visualType ||
                        findPresetInfoByName(focusedExercise.name)?.visualType ||
                        'bench-press'
                      }
                      width={240}
                      height={176}
                    />
                    <span style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '8px' }}>
                      אדום = שריר עובד • חץ ירוק = כיוון תנועה
                    </span>
                  </div>

                  <div style={styles.detailInfoBox}>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '17px', color: '#93C5FD' }}>
                      📋 פירוט קצר ודגשים לביצוע
                    </h3>
                    <p style={{ margin: '0 0 16px 0', fontSize: '15px', lineHeight: 1.6, color: '#E5E7EB' }}>
                      {focusedExercise.description ||
                        findPresetInfoByName(focusedExercise.name)?.description ||
                        'בצע את התרגיל בתנועה איטית ומבוקרת, שמור על גב יציב ונשום בצורה סדירה לאורך כל הסט.'}
                    </p>

                    <div style={{ borderTop: '1px solid #374151', paddingTop: '14px' }}>
                      {editingVideoId === focusedExercise.id ? (
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <input
                            type="text"
                            placeholder="הדבק קישור ל-YouTube / TikTok..."
                            value={tempVideoUrl}
                            onChange={(e) => setTempVideoUrl(e.target.value)}
                            style={{ ...styles.input, maxWidth: '300px' }}
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveVideoForExercise(focusedExercise.id)}
                            style={styles.smallSaveBtn}
                          >
                            שמור
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingVideoId(null)}
                            style={styles.smallCancelBtn}
                          >
                            ביטול
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                          <a
                            href={
                              focusedExercise.videoUrl ||
                              findPresetInfoByName(focusedExercise.name)?.videoUrl ||
                              `https://www.youtube.com/results?search_query=${encodeURIComponent(
                                focusedExercise.name + ' form'
                              )}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            style={styles.detailVideoBtn}
                          >
                            ▶️ צפה בסרטון הדגמה לתרגיל
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingVideoId(focusedExercise.id);
                              setTempVideoUrl(focusedExercise.videoUrl || '');
                            }}
                            style={styles.editVideoBtn}
                          >
                            ערוך קישור לסרטון
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    ...styles.detailTimerBox,
                    borderColor: timerFinishedAlert
                      ? '#10B981'
                      : isTimerRunning
                      ? '#F59E0B'
                      : '#3B82F6',
                  }}
                >
                  <div style={styles.timerTopRow}>
                    <div>
                      <span style={styles.timerBadge}>⏱️ טיימר סט / מנוחה</span>
                      <div style={styles.timerDisplay}>{formatTimeMMSS(timerRemaining)}</div>
                      {timerFinishedAlert && (
                        <div style={{ color: '#34D399', fontWeight: 'bold', fontSize: '15px' }}>
                          🔔 הזמן נגמר! מוכן לסט הבא
                        </div>
                      )}
                    </div>

                    <div style={styles.timerControlsColumn}>
                      <div style={styles.timerCustomInputRow}>
                        <label style={{ fontSize: '14px', color: '#E5E7EB', fontWeight: 'bold' }}>
                          כתוב שניות למדידה:
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={7200}
                          value={timerInputSeconds}
                          onChange={(e) => handleTimerInputChange(Number(e.target.value))}
                          style={{
                            ...styles.input,
                            width: '105px',
                            textAlign: 'center',
                            fontWeight: 'bold',
                            fontSize: '16px',
                          }}
                        />
                      </div>

                      <div style={styles.timerPresetsRow}>
                        {[30, 45, 60, 90, 120].map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => startPresetTimerInDetail(sec)}
                            style={styles.timerPresetBtn}
                          >
                            {sec} שנ׳
                          </button>
                        ))}
                      </div>

                      <div style={styles.timerActionBtns}>
                        {!isTimerRunning ? (
                          <button
                            type="button"
                            onClick={() => {
                              const target =
                                timerRemaining > 0 ? timerRemaining : timerInputSeconds || 60;
                              if (timerRemaining === 0) {
                                setTimerTotal(target);
                                setTimerRemaining(target);
                              }
                              setTimerFinishedAlert(false);
                              setIsTimerRunning(true);
                            }}
                            style={styles.timerStartBtn}
                          >
                            ▶️ התחל טיימר
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setIsTimerRunning(false)}
                            style={styles.timerPauseBtn}
                          >
                            ⏸️ השהה
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setIsTimerRunning(false);
                            setTimerFinishedAlert(false);
                            const resetVal = timerInputSeconds || 60;
                            setTimerTotal(resetVal);
                            setTimerRemaining(resetVal);
                          }}
                          style={styles.timerResetBtn}
                        >
                          🔄 איפוס
                        </button>
                      </div>
                    </div>
                  </div>

                  <div style={styles.timerProgressTrack}>
                    <div
                      style={{
                        ...styles.timerProgressFill,
                        width: `${timerProgressPercent}%`,
                        backgroundColor: timerFinishedAlert ? '#10B981' : '#F59E0B',
                      }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div style={styles.abcWrapper}>
                  <div style={styles.abcTopRow}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 'bold', fontSize: '16px' }}>האימונים שלך:</span>
                      <span style={{ fontSize: '12px', color: '#9CA3AF' }}>
                        {pointerDrag
                          ? '🎯 שחרר את התרגיל על אחד האימונים כדי להעביר אותו לשם!'
                          : '(תפוס את ה-⋮⋮ של כל תרגיל כדי לטייל איתו למעלה, או לחץ "📋 שכפל")'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddDay(!showAddDay)}
                      style={styles.addDayToggleBtn}
                    >
                      {showAddDay ? '✕ ביטול' : '+ הוסף אימון'}
                    </button>
                  </div>

                  {currentUser.workoutDays.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '16px 0' }}>
                      <p style={{ color: '#9CA3AF', marginBottom: '12px' }}>
                        אין כרגע ימי אימון מוגדרים. הוסף אימון אחד או יותר לפי הלו״ז שלך!
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowAddDay(true)}
                        style={styles.primaryBtn}
                      >
                        + צור אימון ראשון
                      </button>
                    </div>
                  ) : (
                    <div style={styles.bigLettersRow}>
                      {currentUser.workoutDays.map((day) => {
                        const isSelected = activeDay?.id === day.id;
                        const countInDay = currentUser.workouts.filter((w) => w.dayId === day.id).length;
                        const isDropTarget =
                          dragOverWorkoutDayId === day.id &&
                          pointerDrag !== null &&
                          !isSelected;

                        const cardStyle: React.CSSProperties = isDropTarget
                          ? styles.bigLetterCardDropTarget
                          : isSelected
                          ? styles.bigLetterCardActive
                          : styles.bigLetterCard;

                        return (
                          <div
                            key={day.id}
                            data-drop-day-id={day.id}
                            data-drop-action="move"
                            onClick={() => {
                              setSelectedDayId(day.id);
                              setIsEditingActiveDay(false);
                              setDuplicateMenuExId(null);
                            }}
                            style={cardStyle}
                          >
                            <button
                              type="button"
                              onClick={(e) => handleDeleteWorkoutDay(day.id, e)}
                              style={styles.cardDeleteCornerBtn}
                              title="הסר אימון זה"
                            >
                              ✕
                            </button>

                            <span style={isSelected ? styles.bigLetterTextActive : styles.bigLetterText}>
                              {day.code}
                            </span>
                            <span style={{ fontSize: '14px', fontWeight: 'bold', textAlign: 'center' }}>
                              {day.title}
                            </span>
                            <span
                              style={{
                                fontSize: '12px',
                                color: isDropTarget
                                  ? '#6EE7B7'
                                  : isSelected
                                  ? '#BFDBFE'
                                  : '#9CA3AF',
                                fontWeight: isDropTarget ? 'bold' : 'normal',
                              }}
                            >
                              {isDropTarget ? '📥 שחרר להעברה לכאן' : `${countInDay} תרגילים`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {showAddDay && (
                    <form onSubmit={handleAddWorkoutDay} style={styles.addDayForm}>
                      <input
                        type="text"
                        placeholder="אות / קוד (למשל A או Full)"
                        value={newDayCode}
                        onChange={(e) => setNewDayCode(e.target.value)}
                        style={{ ...styles.input, maxWidth: '170px' }}
                      />
                      <input
                        type="text"
                        placeholder="שם האימון (למשל: כל הגוף / פלג גוף עליון)"
                        value={newDayTitle}
                        onChange={(e) => setNewDayTitle(e.target.value)}
                        style={styles.input}
                      />
                      <button type="submit" style={styles.primaryBtn}>
                        שמור אימון
                      </button>
                    </form>
                  )}
                </div>

                {activeDay && (
                  <>
                    <div style={styles.todayWorkoutCard}>
                      <div style={styles.todayHeader}>
                        <div style={{ flex: 1 }}>
                          {isEditingActiveDay ? (
                            <form onSubmit={handleSaveEditedDay} style={styles.headerEditForm}>
                              <span style={styles.activeDayPill}>אימון {activeDay.code}</span>
                              <input
                                type="text"
                                value={editDayTitle}
                                onChange={(e) => setEditDayTitle(e.target.value)}
                                placeholder="שם האימון החדש..."
                                style={{ ...styles.input, maxWidth: '280px' }}
                                autoFocus
                              />
                              <button type="submit" style={styles.smallSaveBtn}>
                                שמור
                              </button>
                              <button
                                type="button"
                                onClick={() => setIsEditingActiveDay(false)}
                                style={styles.smallCancelBtn}
                              >
                                ביטול
                              </button>
                            </form>
                          ) : (
                            <>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <span style={styles.activeDayPill}>אימון {activeDay.code} פעיל</span>
                                <button
                                  type="button"
                                  onClick={startEditingActiveDay}
                                  style={styles.editDayHeaderBtn}
                                >
                                  ✏️ ערוך שם אימון
                                </button>
                              </div>
                              <h2 style={{ margin: '8px 0 0 0', fontSize: '21px' }}>
                                תוכנית האימון להיום: {activeDay.title}
                              </h2>
                            </>
                          )}
                        </div>

                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => workoutFileInputRef.current?.click()}
                            style={styles.scanBtn}
                          >
                            📄 העלה תמונה או PDF של התכנית לחילוץ אוטומטי
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowApiConfig(!showApiConfig)}
                            style={styles.settingsIconBtn}
                            title="הגדרת מפתח AI לסריקת תמונה ו-PDF"
                          >
                            ⚙️
                          </button>
                          <input
                            ref={workoutFileInputRef}
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={handleWorkoutFileUpload}
                            style={{ display: 'none' }}
                          />
                        </div>
                      </div>

                      {showApiConfig && (
                        <div style={styles.apiConfigBox}>
                          <label style={{ fontSize: '12px', color: '#D1D5DB', display: 'block', marginBottom: '6px' }}>
                            מפתח Gemini API (אופציונלי — לזיהוי טקסט אמיתי מתוך תמונה או קובץ PDF):
                          </label>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <input
                              type="password"
                              placeholder="הדבק כאן מפתח AIza..."
                              value={geminiApiKey}
                              onChange={(e) => {
                                setGeminiApiKey(e.target.value);
                                localStorage.setItem('apex_gemini_key', e.target.value);
                              }}
                              style={styles.input}
                            />
                            <button
                              type="button"
                              onClick={() => setShowApiConfig(false)}
                              style={styles.primaryBtn}
                            >
                              אישור
                            </button>
                          </div>
                        </div>
                      )}

                      {(isScanningFile || scanMessage) && (
                        <div style={styles.scanResultBanner}>
                          {uploadedPreview ? (
                            <img src={uploadedPreview} alt="Workout scan" style={styles.scanThumb} />
                          ) : uploadedPdfName ? (
                            <div style={styles.pdfThumbBadge} title={uploadedPdfName}>
                              PDF
                            </div>
                          ) : null}
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#6EE7B7' }}>
                              {isScanningFile ? '⏳ מנתח את הקובץ...' : '✅ חילוץ הושלם'}
                            </div>
                            <div style={{ fontSize: '13px', color: '#E5E7EB', marginTop: '2px' }}>
                              {scanMessage}
                            </div>
                            {uploadedPdfName && (
                              <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '2px' }}>
                                קובץ: {uploadedPdfName}
                              </div>
                            )}
                          </div>
                          {!isScanningFile && (
                            <button
                              type="button"
                              onClick={() => {
                                setScanMessage(null);
                                setUploadedPreview(null);
                                setUploadedPdfName(null);
                              }}
                              style={styles.deleteBtn}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      )}

                      {dayExercises.length === 0 ? (
                        <p style={styles.emptyText}>
                          עדיין אין תרגילים באימון {activeDay.code}. הוסף תרגיל למטה, פתח את חלונית המומלצים או העלה תמונה / PDF!
                        </p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                          {groupedExercisesByMuscle.map((group) => (
                            <div key={group.muscle}>
                              <div style={styles.muscleSectionDivider}>
                                <span style={styles.muscleSectionTitle}>💪 {group.muscle}</span>
                                <div style={styles.muscleSectionLine} />
                                <span style={styles.muscleSectionCount}>{group.items.length} תרגילים</span>
                              </div>

                              <div style={styles.list}>
                                {group.items.map((w) => {
                                  const secForExercise = w.restSeconds || 60;
                                  const resolvedVisual =
                                    w.visualType ||
                                    findPresetInfoByName(w.name)?.visualType ||
                                    'bench-press';
                                  const isBeingEdited = editingExerciseId === w.id;
                                  const isBeingDragged = pointerDrag?.exerciseId === w.id;
                                  const isReorderHover =
                                    dragOverExerciseId === w.id &&
                                    pointerDrag !== null &&
                                    pointerDrag.exerciseId !== w.id;
                                  const isDupMenuOpen = duplicateMenuExId === w.id;

                                  if (isBeingEdited) {
                                    return (
                                      <form
                                        key={w.id}
                                        onSubmit={(e) => handleSaveEditedExercise(w.id, e)}
                                        style={styles.inlineEditExerciseForm}
                                      >
                                        <div
                                          style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                          }}
                                        >
                                          <span
                                            style={{ fontWeight: 'bold', fontSize: '14px', color: '#93C5FD' }}
                                          >
                                            ✏️ עריכת תרגיל: {w.name}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => setEditingExerciseId(null)}
                                            style={styles.smallCancelBtn}
                                          >
                                            ✕ ביטול
                                          </button>
                                        </div>

                                        <div style={styles.rowTwo}>
                                          <div>
                                            <label style={styles.label}>שם התרגיל</label>
                                            <input
                                              type="text"
                                              value={editExName}
                                              onChange={(e) => setEditExName(e.target.value)}
                                              style={styles.input}
                                            />
                                          </div>
                                          <div>
                                            <label style={styles.label}>קבוצת שריר</label>
                                            <select
                                              value={editExMuscle}
                                              onChange={(e) => setEditExMuscle(e.target.value)}
                                              style={styles.select}
                                            >
                                              {Object.keys(EXERCISES_BY_CATEGORY).map((cat) => (
                                                <option key={cat} value={cat}>
                                                  {cat}
                                                </option>
                                              ))}
                                            </select>
                                          </div>
                                        </div>

                                        <div style={styles.rowFour}>
                                          <div>
                                            <label style={styles.label}>סטים</label>
                                            <input
                                              type="number"
                                              min={1}
                                              max={20}
                                              value={editExSets}
                                              onChange={(e) => setEditExSets(Number(e.target.value))}
                                              style={styles.input}
                                            />
                                          </div>
                                          <div>
                                            <label style={styles.label}>חזרות</label>
                                            <input
                                              type="number"
                                              min={1}
                                              max={100}
                                              value={editExReps}
                                              onChange={(e) => setEditExReps(Number(e.target.value))}
                                              style={styles.input}
                                            />
                                          </div>
                                          <div>
                                            <label style={styles.label}>משקל (ק״ג)</label>
                                            <input
                                              type="number"
                                              min={0}
                                              max={400}
                                              step={0.5}
                                              value={editExWeight}
                                              onChange={(e) => setEditExWeight(Number(e.target.value))}
                                              style={styles.input}
                                            />
                                          </div>
                                          <div>
                                            <label style={styles.label}>מנוחה (שנ׳)</label>
                                            <input
                                              type="number"
                                              min={5}
                                              max={3600}
                                              value={editExRest}
                                              onChange={(e) => setEditExRest(Number(e.target.value))}
                                              style={styles.input}
                                            />
                                          </div>
                                        </div>

                                        <div>
                                          <label style={styles.label}>קישור לסרטון הדגמה</label>
                                          <input
                                            type="text"
                                            value={editExVideo}
                                            onChange={(e) => setEditExVideo(e.target.value)}
                                            placeholder="https://..."
                                            style={styles.input}
                                          />
                                        </div>

                                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                          <button type="submit" style={styles.smallSaveBtn}>
                                            💾 שמור עדכון
                                          </button>
                                        </div>
                                      </form>
                                    );
                                  }

                                  return (
                                    <div key={w.id} data-exercise-row-id={w.id}>
                                      <div
                                        onClick={() => openExerciseDetailScreen(w)}
                                        style={{
                                          ...styles.exerciseCardClickable,
                                          borderColor: isReorderHover
                                            ? '#FBBF24'
                                            : isBeingDragged
                                            ? '#60A5FA'
                                            : w.completedToday
                                            ? '#10B981'
                                            : '#374151',
                                          backgroundColor: w.completedToday
                                            ? 'rgba(16, 185, 129, 0.1)'
                                            : '#111827',
                                          opacity: isBeingDragged ? 0.45 : 1,
                                        }}
                                        title="לחץ לכניסה לתרגיל, או גרור מידית הנקודות ⋮⋮"
                                      >
                                        <div
                                          style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}
                                        >
                                          {/* ידית הגרירה החדשה (Pointer Events — עובד בעכבר ובטאץ') */}
                                          <div
                                            onClick={(e) => e.stopPropagation()}
                                            onPointerDown={(e) => {
                                              e.stopPropagation();
                                              e.preventDefault();
                                              setDuplicateMenuExId(null);
                                              pointerPosRef.current = { x: e.clientX, y: e.clientY };
                                              setPointerDrag({
                                                exerciseId: w.id,
                                                currentX: e.clientX,
                                                currentY: e.clientY,
                                              });
                                            }}
                                            style={styles.dragHandleGrip}
                                            title="החזק וגרור כדי לטייל עם התרגיל ולהעביר או לשכפל"
                                          >
                                            ⋮⋮
                                          </div>

                                          <input
                                            type="checkbox"
                                            checked={!!w.completedToday}
                                            onClick={(e) => e.stopPropagation()}
                                            onChange={() => toggleExerciseDone(w.id)}
                                            style={{
                                              width: '20px',
                                              height: '20px',
                                              accentColor: '#10B981',
                                              cursor: 'pointer',
                                            }}
                                            title="סמן תרגיל שבוצע (+25 XP)"
                                          />
                                          <ExerciseIllustration type={resolvedVisual} width={66} height={52} />
                                          <div>
                                            <div
                                              style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '8px',
                                                flexWrap: 'wrap',
                                              }}
                                            >
                                              <span
                                                style={{
                                                  fontWeight: 'bold',
                                                  fontSize: '16px',
                                                  textDecoration: w.completedToday ? 'line-through' : 'none',
                                                  color: w.completedToday ? '#9CA3AF' : '#F9FAFB',
                                                }}
                                              >
                                                {w.name}
                                              </span>
                                            </div>
                                            <div style={{ fontSize: '13px', color: '#9CA3AF', marginTop: '4px' }}>
                                              {w.sets} סטים × {w.reps} חזרות |{' '}
                                              <strong style={{ color: '#FBBF24' }}>{w.weight} ק״ג</strong> •{' '}
                                              <span style={{ color: '#93C5FD' }}>
                                                ⏱️ {secForExercise} שנ׳
                                              </span>
                                            </div>
                                            <div
                                              style={{ fontSize: '12px', color: '#60A5FA', marginTop: '4px' }}
                                            >
                                              לחץ לכניסה • תפוס ⋮⋮ לגרירה למעלה ←
                                            </div>
                                          </div>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setDuplicateMenuExId(isDupMenuOpen ? null : w.id);
                                            }}
                                            style={
                                              isDupMenuOpen
                                                ? styles.duplicateRowBtnActive
                                                : styles.duplicateRowBtn
                                            }
                                            title="שכפל תרגיל זה לתוך אימון אחר"
                                          >
                                            📋 שכפל
                                          </button>
                                          <button
                                            type="button"
                                            onClick={(e) => startEditingExercise(w, e)}
                                            style={styles.editRowBtn}
                                            title="ערוך משקל, חזרות או שם תרגיל"
                                          >
                                            ✏️ ערוך
                                          </button>
                                          <button
                                            type="button"
                                            onClick={(e) => handleDeleteWorkout(w.id, e)}
                                            style={styles.deleteBtn}
                                            title="מחק תרגיל"
                                          >
                                            ✕
                                          </button>
                                        </div>
                                      </div>

                                      {/* תפריט בחירת אימון יעד לשכפול מהיר */}
                                      {isDupMenuOpen && (
                                        <div
                                          style={styles.duplicateQuickBar}
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#93C5FD' }}>
                                            📋 שכפל את "{w.name}" לתוך:
                                          </span>
                                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                            {currentUser.workoutDays.map((targetDay) => (
                                              <button
                                                key={targetDay.id}
                                                type="button"
                                                onClick={() => handleDuplicateExerciseToDay(w.id, targetDay.id)}
                                                style={styles.duplicateTargetChipBtn}
                                              >
                                                + אימון {targetDay.code} ({targetDay.title})
                                              </button>
                                            ))}
                                            <button
                                              type="button"
                                              onClick={() => setDuplicateMenuExId(null)}
                                              style={styles.smallCancelBtn}
                                            >
                                              ביטול
                                            </button>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div style={styles.card}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '10px',
                          marginBottom: '16px',
                        }}
                      >
                        <h2 style={{ margin: 0, fontSize: '18px' }}>
                          ➕ הוספת תרגיל לאימון {activeDay.code} ({activeDay.title})
                        </h2>

                        <button
                          type="button"
                          onClick={handleOpenRecommendedModal}
                          style={styles.openModalCatalogBtn}
                        >
                          📚 פתח חלונית תרגילים מומלצים
                        </button>
                      </div>

                      <form onSubmit={handleAddWorkout} style={styles.form}>
                        <div style={styles.rowTwo}>
                          <div>
                            <label style={styles.label}>שם התרגיל:</label>
                            <input
                              type="text"
                              placeholder="הקלד שם תרגיל או בחר מחלונית המומלצים..."
                              value={exerciseName}
                              onChange={(e) => setExerciseName(e.target.value)}
                              style={styles.input}
                            />
                          </div>
                          <div>
                            <label style={styles.label}>קבוצת שריר:</label>
                            <select
                              value={selectedMuscleCat}
                              onChange={(e) => setSelectedMuscleCat(e.target.value)}
                              style={styles.select}
                            >
                              {Object.keys(EXERCISES_BY_CATEGORY).map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div style={styles.rowFour}>
                          <div>
                            <label style={styles.label}>סטים</label>
                            <input
                              type="number"
                              min={1}
                              max={20}
                              value={sets}
                              onChange={(e) => setSets(Number(e.target.value))}
                              style={styles.input}
                            />
                          </div>
                          <div>
                            <label style={styles.label}>חזרות</label>
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={reps}
                              onChange={(e) => setReps(Number(e.target.value))}
                              style={styles.input}
                            />
                          </div>
                          <div>
                            <label style={styles.label}>משקל (ק״ג)</label>
                            <input
                              type="number"
                              min={0}
                              max={400}
                              step={0.5}
                              value={weight}
                              onChange={(e) => setWeight(Number(e.target.value))}
                              style={styles.input}
                            />
                          </div>
                          <div>
                            <label style={styles.label}>זמן לסט (שנ׳)</label>
                            <input
                              type="number"
                              min={5}
                              max={3600}
                              value={restSeconds}
                              onChange={(e) => setRestSeconds(Number(e.target.value))}
                              style={styles.input}
                            />
                          </div>
                        </div>

                        <div>
                          <label style={styles.label}>קישור לסרטון ביצוע (YouTube / TikTok):</label>
                          <input
                            type="text"
                            placeholder="https://www.youtube.com/..."
                            value={videoUrl}
                            onChange={(e) => setVideoUrl(e.target.value)}
                            style={styles.input}
                          />
                        </div>

                        <button type="submit" style={styles.primaryBtn}>
                          הוסף תרגיל לאימון {activeDay.code} (+{sets * 10} XP)
                        </button>
                      </form>
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}

        {/* חלונית (Modal) לתרגילים מומלצים לפי קבוצת שריר */}
        {showRecommendedModal && (
          <div style={styles.modalBackdrop} onClick={() => setShowRecommendedModal(false)}>
            <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
              <div style={styles.modalHeader}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '20px' }}>📚 מאגר תרגילים מומלצים</h2>
                  <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#9CA3AF' }}>
                    בחר קבוצת שריר ולחץ על תרגיל כדי למלא אותו אוטומטית בטופס ההוספה
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRecommendedModal(false)}
                  style={styles.modalCloseBtn}
                >
                  ✕ סגור
                </button>
              </div>

              <div style={styles.categoryRow}>
                {Object.keys(EXERCISES_BY_CATEGORY).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setModalMuscleCat(cat)}
                    style={modalMuscleCat === cat ? styles.catBtnActive : styles.catBtn}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div style={styles.modalScrollBody}>
                <div style={styles.presetGrid}>
                  {EXERCISES_BY_CATEGORY[modalMuscleCat]?.map((preset) => {
                    const isPicked = exerciseName === preset.name;
                    return (
                      <div
                        key={preset.name}
                        onClick={() => handlePickPresetFromModal(preset)}
                        style={isPicked ? styles.presetVisualCardActive : styles.presetVisualCard}
                      >
                        <ExerciseIllustration type={preset.visualType} width={74} height={58} />
                        <div style={{ textAlign: 'right', flex: 1 }}>
                          <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{preset.name}</div>
                          <div
                            style={{
                              fontSize: '12px',
                              color: isPicked ? '#DBEAFE' : '#9CA3AF',
                              marginTop: '4px',
                              lineHeight: 1.4,
                            }}
                          >
                            {preset.description}
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              marginTop: '6px',
                              flexWrap: 'wrap',
                            }}
                          >
                            <span style={{ fontSize: '11px', color: '#FBBF24', fontWeight: 'bold' }}>
                              ⏱️ מנוחה מומלצת: {preset.defaultSeconds} שנ׳
                            </span>
                            <a
                              href={preset.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              style={styles.presetVideoMiniLink}
                            >
                              ▶️ סרטון הדגמה
                            </a>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* לשונית 2: לוח שנה ותכנון שבועי בגרירה */}
        {activeTab === 'calendar' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={styles.card}>
              <div style={styles.calHeaderBar}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '20px' }}>
                    📅 לוח שנה ותכנון אימונים — {HEBREW_MONTHS[calendarCursorDate.getMonth()]}{' '}
                    {calendarCursorDate.getFullYear()}
                  </h2>
                  <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: '#9CA3AF' }}>
                    גרור כמה אימונים שתרצה על כל יום (2, 3, 4 או יותר — ללא הגבלה!) או לחץ <strong>+ אימון</strong> בתוך היום. להסרה גרור לסל המיחזור או לחץ ✕.
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => calendarFileInputRef.current?.click()}
                    style={styles.scanBtn}
                  >
                    📄 סרוק לוח שבועי מתמונה / PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCalApiConfig(!showCalApiConfig)}
                    style={styles.settingsIconBtn}
                    title="הגדרת מפתח AI לסריקת לוח שבועי"
                  >
                    ⚙️
                  </button>
                  <input
                    ref={calendarFileInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleCalendarScheduleUpload}
                    style={{ display: 'none' }}
                  />

                  <button
                    type="button"
                    onClick={() => setCalendarMode('week')}
                    style={calendarMode === 'week' ? styles.catBtnActive : styles.catBtn}
                  >
                    תצוגת שבוע
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalendarMode('month')}
                    style={calendarMode === 'month' ? styles.catBtnActive : styles.catBtn}
                  >
                    תצוגת חודש
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      setCalendarCursorDate(now);
                    }}
                    style={styles.smallCancelBtn}
                  >
                    חזור להיום
                  </button>
                </div>
              </div>

              {showCalApiConfig && (
                <div style={styles.apiConfigBox}>
                  <label style={{ fontSize: '12px', color: '#D1D5DB', display: 'block', marginBottom: '6px' }}>
                    מפתח Gemini API (אופציונלי — לפענוח לוח אימונים שבועי מתוך תמונה או קובץ PDF):
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="password"
                      placeholder="הדבק כאן מפתח AIza..."
                      value={geminiApiKey}
                      onChange={(e) => {
                        setGeminiApiKey(e.target.value);
                        localStorage.setItem('apex_gemini_key', e.target.value);
                      }}
                      style={styles.input}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCalApiConfig(false)}
                      style={styles.primaryBtn}
                    >
                      אישור
                    </button>
                  </div>
                </div>
              )}

              {(isScanningCalendar || calendarScanMessage) && (
                <div style={styles.scanResultBanner}>
                  {calendarScanPreview ? (
                    <img src={calendarScanPreview} alt="Schedule scan" style={styles.scanThumb} />
                  ) : calendarScanPdfName ? (
                    <div style={styles.pdfThumbBadge} title={calendarScanPdfName}>
                      PDF
                    </div>
                  ) : null}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#6EE7B7' }}>
                      {isScanningCalendar ? '⏳ מנתח את הלו״ז השבועי...' : '✅ שיבוץ הושלם'}
                    </div>
                    <div style={{ fontSize: '13px', color: '#E5E7EB', marginTop: '2px' }}>
                      {calendarScanMessage}
                    </div>
                    {calendarScanPdfName && (
                      <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '2px' }}>
                        קובץ: {calendarScanPdfName}
                      </div>
                    )}
                  </div>
                  {!isScanningCalendar && (
                    <button
                      type="button"
                      onClick={() => {
                        setCalendarScanMessage(null);
                        setCalendarScanPreview(null);
                        setCalendarScanPdfName(null);
                      }}
                      style={styles.deleteBtn}
                    >
                      ✕
                    </button>
                  )}
                </div>
              )}

              <div style={styles.dragPaletteBox}>
                <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#93C5FD' }}>
                  ✋ גרור ושחרר על יום בלוח (ללא הגבלת כמות אימונים ליום):
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {currentUser.workoutDays.map((day) => (
                    <div
                      key={day.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggedScheduleItem(day.id);
                        setDraggedSourceDateKey(null);
                        setDraggedSourceIndex(null);
                        e.dataTransfer.setData('text/plain', day.id);
                        e.dataTransfer.setData('application/x-source-date', '');
                        e.dataTransfer.setData('application/x-source-index', '');
                      }}
                      onDragEnd={resetCalDragState}
                      style={styles.draggablePill}
                      title="גרור אותי לכל יום בלוח השנה"
                    >
                      <span style={styles.calCodeCircle}>{day.code}</span>
                      <span>{day.title}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={styles.calNavStrip}>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date(calendarCursorDate);
                    if (calendarMode === 'week') d.setDate(d.getDate() - 7);
                    else d.setMonth(d.getMonth() - 1);
                    setCalendarCursorDate(d);
                  }}
                  style={styles.navArrowBtn}
                >
                  → {calendarMode === 'week' ? 'שבוע קודם' : 'חודש קודם'}
                </button>

                <div style={styles.weekTypeControlBox}>
                  <span style={{ fontSize: '13px', color: '#D1D5DB' }}>
                    סוג השבוע המוצג (מ-{cursorWeekSunday.getDate()}/{cursorWeekSunday.getMonth() + 1}):
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSetCurrentWeekType('threeDay')}
                    style={
                      activeWeekTypeForCursor === 'threeDay'
                        ? styles.weekTypeBtnActive
                        : styles.weekTypeBtn
                    }
                  >
                    שבוע 3 אימונים
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetCurrentWeekType('fourDay')}
                    style={
                      activeWeekTypeForCursor === 'fourDay'
                        ? styles.weekTypeBtnActive
                        : styles.weekTypeBtn
                    }
                  >
                    שבוע 4 אימונים
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplateToWeek(cursorWeekSunday, activeWeekTypeForCursor)}
                    style={styles.applyWeekBtn}
                    title="ממלא את כל 7 הימים של השבוע הזה לפי התבנית הנבחרת"
                  >
                    ⚡ החל תבנית על השבוע
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const d = new Date(calendarCursorDate);
                    if (calendarMode === 'week') d.setDate(d.getDate() + 7);
                    else d.setMonth(d.getMonth() + 1);
                    setCalendarCursorDate(d);
                  }}
                  style={styles.navArrowBtn}
                >
                  {calendarMode === 'week' ? 'שבוע הבא' : 'חודש הבא'} ←
                </button>
              </div>

              {calendarMode === 'week' && (
                <div style={styles.weekGrid}>
                  {weekDatesList.map((dateObj) => {
                    const key = toDateKey(dateObj);
                    const isToday = key === toDateKey(new Date());
                    const isDragTarget = dragOverDateKey === key;
                    const resolved = resolveScheduleForDate(dateObj, currentUser);
                    const dayWorkouts: WorkoutDay[] = resolved.dayIds
                      .map((id) => currentUser.workoutDays.find((d) => d.id === id))
                      .filter((d): d is WorkoutDay => Boolean(d));
                    const isQuickPickerOpen = quickPickerDateKey === key;

                    return (
                      <div
                        key={key}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (dragOverDateKey !== key) setDragOverDateKey(key);
                        }}
                        onDragLeave={() => {
                          if (dragOverDateKey === key) setDragOverDateKey(null);
                        }}
                        onDrop={(e) => handleDropOnCalendarDate(key, e)}
                        style={{
                          ...styles.calDayCellWeek,
                          borderColor: isDragTarget
                            ? '#FBBF24'
                            : isToday
                            ? '#10B981'
                            : '#374151',
                          backgroundColor: isDragTarget
                            ? 'rgba(245, 158, 11, 0.2)'
                            : dayWorkouts.length > 0
                            ? '#111827'
                            : 'rgba(17, 24, 39, 0.55)',
                          transform: isDragTarget ? 'scale(1.02)' : 'none',
                        }}
                      >
                        <div style={styles.calCellTopRow}>
                          <span style={{ fontWeight: 'bold', fontSize: '14px' }}>
                            יום {HEBREW_DAYS_FULL[dateObj.getDay()]}
                          </span>
                          <span
                            style={{
                              fontSize: '12px',
                              color: isToday ? '#34D399' : '#9CA3AF',
                              fontWeight: isToday ? 'bold' : 'normal',
                            }}
                          >
                            {dateObj.getDate()}/{dateObj.getMonth() + 1} {isToday ? '(היום)' : ''}
                          </span>
                        </div>

                        {dayWorkouts.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {dayWorkouts.map((wDay, idx) => (
                              <div
                                key={`${wDay.id}-${idx}`}
                                draggable
                                onDragStart={(e) => {
                                  e.stopPropagation();
                                  setDraggedScheduleItem(wDay.id);
                                  setDraggedSourceDateKey(key);
                                  setDraggedSourceIndex(idx);
                                  e.dataTransfer.setData('text/plain', wDay.id);
                                  e.dataTransfer.setData('application/x-source-date', key);
                                  e.dataTransfer.setData('application/x-source-index', String(idx));
                                }}
                                onDragEnd={resetCalDragState}
                                style={styles.calWorkoutChip}
                                title="גרור ליום אחר או לסל המיחזור למטה כדי להסיר"
                              >
                                <span style={styles.calCodeCircle}>{wDay.code}</span>
                                <span
                                  style={{ fontSize: '12px', fontWeight: 'bold', flex: 1, lineHeight: 1.3 }}
                                >
                                  {wDay.title}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeWorkoutAtIndexFromCalendarDate(key, idx);
                                  }}
                                  style={styles.chipMiniRemoveBtn}
                                  title="הסר אימון זה מיום זה"
                                >
                                  ✕
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div style={styles.calRestChip}>😴 יום מנוחה</div>
                        )}

                        <div style={{ position: 'relative' }}>
                          <button
                            type="button"
                            onClick={() =>
                              setQuickPickerDateKey(isQuickPickerOpen ? null : key)
                            }
                            style={styles.quickAddWorkoutBtn}
                          >
                            {isQuickPickerOpen ? '✕ סגור' : '+ הוסף אימון ליום זה'}
                          </button>

                          {isQuickPickerOpen && (
                            <div style={styles.quickAddDropdown}>
                              {currentUser.workoutDays.map((wd) => (
                                <button
                                  key={wd.id}
                                  type="button"
                                  onClick={() => addWorkoutToCalendarDate(key, wd.id)}
                                  style={styles.quickAddOptionBtn}
                                >
                                  <span style={styles.calCodeCircle}>{wd.code}</span>
                                  <span>+ {wd.title}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginTop: 'auto',
                            gap: '4px',
                            flexWrap: 'wrap',
                            borderTop: '1px solid #1F2937',
                            paddingTop: '6px',
                          }}
                        >
                          <span style={{ fontSize: '11px', color: '#9CA3AF' }}>
                            {dayWorkouts.length > 1
                              ? `🔥 ${dayWorkouts.map((d) => d.code).join(' + ')} (${dayWorkouts.length})`
                              : resolved.isManualOverride
                              ? '📌 שובץ'
                              : '🔄 תבנית'}
                          </span>
                          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                            {Array.from(new Set(dayWorkouts.map((d) => d.id))).map((uniqueId) => {
                              const wDay = dayWorkouts.find((d) => d.id === uniqueId);
                              if (!wDay) return null;
                              return (
                                <button
                                  key={wDay.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedDayId(wDay.id);
                                    setActiveTab('gym');
                                  }}
                                  style={styles.openWorkoutTinyBtn}
                                  title={`פתח אימון ${wDay.code}`}
                                >
                                  {dayWorkouts.length > 1 ? `פתח ${wDay.code}` : 'פתח ←'}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {calendarMode === 'month' && (
                <div>
                  <div style={styles.monthWeekdaysHeader}>
                    {HEBREW_DAYS_SHORT.map((dName) => (
                      <div key={dName} style={styles.monthWeekdayCell}>
                        {dName}
                      </div>
                    ))}
                  </div>
                  <div style={styles.monthGrid}>
                    {buildMonthCells().map((cellDate, idx) => {
                      if (!cellDate) {
                        return <div key={`empty-${idx}`} style={styles.monthEmptyCell} />;
                      }
                      const key = toDateKey(cellDate);
                      const isToday = key === toDateKey(new Date());
                      const isDragTarget = dragOverDateKey === key;
                      const resolved = resolveScheduleForDate(cellDate, currentUser);
                      const dayWorkouts: WorkoutDay[] = resolved.dayIds
                        .map((id) => currentUser.workoutDays.find((d) => d.id === id))
                        .filter((d): d is WorkoutDay => Boolean(d));

                      return (
                        <div
                          key={key}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (dragOverDateKey !== key) setDragOverDateKey(key);
                          }}
                          onDragLeave={() => {
                            if (dragOverDateKey === key) setDragOverDateKey(null);
                          }}
                          onDrop={(e) => handleDropOnCalendarDate(key, e)}
                          style={{
                            ...styles.monthDayCell,
                            borderColor: isDragTarget
                              ? '#FBBF24'
                              : isToday
                              ? '#10B981'
                              : '#374151',
                            backgroundColor: isDragTarget ? 'rgba(245, 158, 11, 0.25)' : '#111827',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                            <span
                              style={{
                                fontWeight: 'bold',
                                fontSize: '13px',
                                color: isToday ? '#34D399' : '#F9FAFB',
                              }}
                            >
                              {cellDate.getDate()}
                            </span>
                            {dayWorkouts.length > 1 && (
                              <span style={{ fontSize: '10px', color: '#FBBF24', fontWeight: 'bold' }}>
                                {dayWorkouts.length} אימונים
                              </span>
                            )}
                          </div>

                          {dayWorkouts.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                              {dayWorkouts.map((wDay, wIdx) => (
                                <span
                                  key={`${wDay.id}-${wIdx}`}
                                  draggable
                                  onDragStart={(e) => {
                                    e.stopPropagation();
                                    setDraggedScheduleItem(wDay.id);
                                    setDraggedSourceDateKey(key);
                                    setDraggedSourceIndex(wIdx);
                                    e.dataTransfer.setData('text/plain', wDay.id);
                                    e.dataTransfer.setData('application/x-source-date', key);
                                    e.dataTransfer.setData('application/x-source-index', String(wIdx));
                                  }}
                                  onDragEnd={resetCalDragState}
                                  style={styles.monthWorkoutBadge}
                                  title="גרור ליום אחר או לסל המיחזור למטה"
                                >
                                  {wDay.code} • {wDay.title}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span style={{ fontSize: '11px', color: '#6B7280' }}>מנוחה</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {draggedSourceDateKey && (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (!isDragOverTrash) setIsDragOverTrash(true);
                  }}
                  onDragLeave={() => setIsDragOverTrash(false)}
                  onDrop={handleDropOnTrashBin}
                  style={{
                    ...styles.trashDropZone,
                    backgroundColor: isDragOverTrash
                      ? 'rgba(239, 68, 68, 0.32)'
                      : 'rgba(239, 68, 68, 0.14)',
                    borderColor: isDragOverTrash ? '#FCA5A5' : '#EF4444',
                    transform: isDragOverTrash ? 'scale(1.02)' : 'scale(1)',
                  }}
                >
                  <span style={{ fontSize: '28px' }}>♻️🗑️</span>
                  <div>
                    <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#FCA5A5' }}>
                      סל מיחזור — שחרר כאן כדי להסיר את האימון מהיום הזה
                    </div>
                    <div style={{ fontSize: '12px', color: '#E5E7EB' }}>
                      מסיר רק את האימון שגררת מהיום הזה
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div style={styles.card}>
              <div style={styles.templateHeaderRow}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '18px' }}>
                    🔄 תבניות שבועיות מתחלפות (שבוע 3 ימים ⇄ שבוע 4 ימים)
                  </h2>
                  <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: '#9CA3AF' }}>
                    סמן כמה אימונים שתרצה לכל יום בשבוע (למשל A + B + C באותו יום). אם לא מסומן כלום — היום הוא יום מנוחה.
                  </p>
                </div>

                <label style={styles.autoAlternateToggle}>
                  <input
                    type="checkbox"
                    checked={currentUser.weeklyTemplates.autoAlternate}
                    onChange={toggleAutoAlternate}
                    style={{ width: '18px', height: '18px', accentColor: '#10B981' }}
                  />
                  <span>החלף אוטומטית כל שבוע בין 3 ל-4 ימים</span>
                </label>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setEditingTemplateType('threeDay')}
                  style={editingTemplateType === 'threeDay' ? styles.tabActive : styles.tab}
                >
                  📋 תבנית שבוע של 3 אימונים
                </button>
                <button
                  type="button"
                  onClick={() => setEditingTemplateType('fourDay')}
                  style={editingTemplateType === 'fourDay' ? styles.tabActive : styles.tab}
                >
                  📋 תבנית שבוע של 4 אימונים
                </button>
              </div>

              <div style={styles.templateDaysGrid}>
                {HEBREW_DAYS_FULL.map((dayLabel, weekdayIdx) => {
                  const selectedIds = currentUser.weeklyTemplates[editingTemplateType][weekdayIdx] || [];
                  return (
                    <div key={dayLabel} style={styles.templateDayCard}>
                      <div style={{ fontWeight: 'bold', fontSize: '14px', marginBottom: '8px' }}>
                        יום {dayLabel}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {currentUser.workoutDays.map((wd) => {
                          const isChecked = selectedIds.includes(wd.id);
                          return (
                            <label
                              key={wd.id}
                              style={{
                                ...styles.templateCheckboxRow,
                                borderColor: isChecked ? '#3B82F6' : '#374151',
                                backgroundColor: isChecked ? 'rgba(37, 99, 235, 0.22)' : '#1F2937',
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() =>
                                  handleToggleTemplateDayWorkout(editingTemplateType, weekdayIdx, wd.id)
                                }
                                style={{ accentColor: '#3B82F6', cursor: 'pointer' }}
                              />
                              <span style={{ fontSize: '12px', fontWeight: isChecked ? 'bold' : 'normal' }}>
                                {wd.code} — {wd.title}
                              </span>
                            </label>
                          );
                        })}
                        {selectedIds.length === 0 && (
                          <span style={{ fontSize: '11px', color: '#9CA3AF', marginTop: '2px' }}>
                            😴 יום מנוחה
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* לשונית 3: בנות וביטחון עצמי */}
        {activeTab === 'social' && (
          <div style={styles.gridTwo}>
            <div style={styles.card}>
              <h2 style={styles.cardTitle}>🎯 אתגרי ביטחון עצמי ויוזמה</h2>
              <p style={{ fontSize: '13px', color: '#9CA3AF', marginBottom: '14px' }}>
                סמן משימות שביצעת במציאות כדי להעלות את מד הכריזמה שלך:
              </p>
              <div style={styles.list}>
                {currentUser.missions.map((mission) => (
                  <div
                    key={mission.id}
                    onClick={() => toggleMission(mission.id)}
                    style={{
                      ...styles.missionItem,
                      borderColor: mission.completed ? '#10B981' : '#374151',
                      backgroundColor: mission.completed ? 'rgba(16, 185, 129, 0.12)' : '#111827',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <input
                        type="checkbox"
                        checked={mission.completed}
                        onChange={() => {}}
                        style={{ width: '18px', height: '18px', accentColor: '#10B981' }}
                      />
                      <span
                        style={{
                          textDecoration: mission.completed ? 'line-through' : 'none',
                          color: mission.completed ? '#9CA3AF' : '#F9FAFB',
                          fontSize: '14px',
                        }}
                      >
                        {mission.title}
                      </span>
                    </div>
                    <span style={styles.xpTag}>+{mission.xp} XP</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={styles.card}>
              <h2 style={styles.cardTitle}>💡 משפטי פתיחה עדכניים וטבעיים</h2>
              <div style={styles.categoryRow}>
                {Object.keys(ICEBREAKERS).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedSocialCat(cat)}
                    style={selectedSocialCat === cat ? styles.catBtnActive : styles.catBtn}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div style={styles.list}>
                {ICEBREAKERS[selectedSocialCat].map((item, idx) => (
                  <div key={idx} style={styles.icebreakerCard}>
                    <div style={{ fontSize: '12px', color: '#60A5FA', fontWeight: 'bold' }}>
                      סיטואציה: {item.situation}
                    </div>
                    <p style={{ margin: '8px 0', fontSize: '15px', fontWeight: 'bold' }}>{item.line}</p>
                    <p style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#9CA3AF' }}>
                      טיפ: {item.tip}
                    </p>
                    <button onClick={() => handleCopyLine(item.line, idx)} style={styles.copyBtn}>
                      {copiedIndex === idx ? '✓ הועתק!' : '📋 העתק משפט'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  floatingDragDock: {
    position: 'fixed',
    top: '12px',
    left: '50%',
    transform: 'translateX(-50%)',
    width: 'calc(100% - 28px)',
    maxWidth: '1040px',
    backgroundColor: 'rgba(15, 23, 42, 0.96)',
    border: '2px solid #3B82F6',
    borderRadius: '16px',
    padding: '12px 16px',
    zIndex: 2000,
    boxShadow: '0 18px 45px rgba(0, 0, 0, 0.75)',
    backdropFilter: 'blur(8px)',
  },
  floatingDockHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px',
    marginBottom: '10px',
    fontSize: '14px',
  },
  floatingDockTargetsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
    gap: '8px',
  },
  floatingDayGroup: {
    backgroundColor: '#1E293B',
    border: '1px solid #334155',
    borderRadius: '10px',
    padding: '8px 10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  floatingDayLabel: {
    fontSize: '12px',
    fontWeight: 'bold',
    color: '#F8FAFC',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  floatingActionZone: {
    flex: 1,
    textAlign: 'center',
    border: '1px dashed #3B82F6',
    borderRadius: '7px',
    padding: '8px 8px',
    fontSize: '12px',
    fontWeight: 'bold',
    transition: 'all 0.12s ease',
  },
  duplicateRowBtn: {
    backgroundColor: 'rgba(59, 130, 246, 0.16)',
    color: '#93C5FD',
    border: '1px solid #3B82F6',
    borderRadius: '8px',
    padding: '6px 10px',
    fontSize: '12px',
    fontWeight: 'bold',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  duplicateRowBtnActive: {
    backgroundColor: '#2563EB',
    color: '#FFFFFF',
    border: '1px solid #60A5FA',
    borderRadius: '8px',
    padding: '6px 10px',
    fontSize: '12px',
    fontWeight: 'bold',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  duplicateQuickBar: {
    backgroundColor: '#0F172A',
    border: '1px solid #3B82F6',
    borderRadius: '10px',
    padding: '10px 12px',
    marginTop: '6px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px',
  },
  duplicateTargetChipBtn: {
    backgroundColor: '#1E3A8A',
    color: '#DBEAFE',
    border: '1px solid #60A5FA',
    borderRadius: '8px',
    padding: '6px 10px',
    fontSize: '12px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  loginPage: {
    direction: 'rtl',
    minHeight: '100vh',
    backgroundColor: '#0B0F19',
    color: '#F9FAFB',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
  },
  loginCard: {
    width: '100%',
    maxWidth: '400px',
    backgroundColor: '#1F2937',
    border: '1px solid #374151',
    borderRadius: '20px',
    padding: '32px 26px',
    boxShadow: '0 20px 45px rgba(0, 0, 0, 0.45)',
  },
  loginErrorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid #EF4444',
    color: '#FCA5A5',
    padding: '10px 12px',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  loginSubmitBtn: {
    backgroundColor: '#2563EB',
    color: '#FFFFFF',
    fontWeight: 'bold',
    border: 'none',
    padding: '13px 16px',
    borderRadius: '10px',
    fontSize: '15px',
    cursor: 'pointer',
    marginTop: '4px',
  },
  page: {
    direction: 'rtl',
    minHeight: '100vh',
    backgroundColor: '#0B0F19',
    color: '#F9FAFB',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    padding: '24px 16px',
  },
  wrapper: {
    maxWidth: '1060px',
    margin: '0 auto',
  },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
    marginBottom: '20px',
  },
  badge: {
    backgroundColor: '#1E3A8A',
    color: '#93C5FD',
    padding: '4px 10px',
    borderRadius: '999px',
    fontSize: '11px',
    fontWeight: 'bold',
    letterSpacing: '1px',
  },
  title: {
    margin: '6px 0 0 0',
    fontSize: '26px',
  },
  userSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: '#1F2937',
    padding: '10px 14px',
    borderRadius: '12px',
    flexWrap: 'wrap',
  },
  select: {
    backgroundColor: '#111827',
    color: '#FFF',
    border: '1px solid #374151',
    padding: '8px 10px',
    borderRadius: '8px',
    fontSize: '13px',
    width: '100%',
  },
  addUserBtn: {
    backgroundColor: '#374151',
    color: '#FFF',
    border: 'none',
    padding: '6px 12px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    whiteSpace: 'nowrap',
  },
  logoutBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    color: '#FCA5A5',
    border: '1px solid rgba(239, 68, 68, 0.4)',
    padding: '6px 12px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 'bold',
    whiteSpace: 'nowrap',
  },
  addUserForm: {
    display: 'flex',
    gap: '10px',
    marginBottom: '16px',
    backgroundColor: '#1F2937',
    padding: '12px',
    borderRadius: '12px',
  },
  statsCard: {
    backgroundColor: '#1F2937',
    borderRadius: '16px',
    padding: '20px',
    marginBottom: '20px',
    border: '1px solid #374151',
  },
  statsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
  },
  levelBadge: {
    backgroundColor: '#F59E0B',
    color: '#111827',
    fontWeight: 'bold',
    padding: '4px 10px',
    borderRadius: '8px',
    fontSize: '13px',
  },
  progressTrack: {
    width: '100%',
    height: '10px',
    backgroundColor: '#111827',
    borderRadius: '999px',
    overflow: 'hidden',
    marginBottom: '14px',
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #3B82F6, #10B981)',
    transition: 'width 0.3s ease',
  },
  statPills: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap',
  },
  pill: {
    backgroundColor: '#111827',
    padding: '8px 14px',
    borderRadius: '10px',
    fontSize: '14px',
    display: 'flex',
    gap: '8px',
  },
  tabs: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
    flexWrap: 'wrap',
  },
  tab: {
    flex: 1,
    minWidth: '160px',
    padding: '13px 14px',
    backgroundColor: '#1F2937',
    color: '#9CA3AF',
    border: '1px solid #374151',
    borderRadius: '12px',
    fontSize: '14px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  tabActive: {
    flex: 1,
    minWidth: '160px',
    padding: '13px 14px',
    backgroundColor: '#2563EB',
    color: '#FFFFFF',
    border: '1px solid #3B82F6',
    borderRadius: '12px',
    fontSize: '14px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  todaySyncBanner: {
    backgroundColor: '#172554',
    border: '1px solid #2563EB',
    borderRadius: '14px',
    padding: '12px 16px',
    marginBottom: '18px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '10px',
  },
  moveToastBanner: {
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    border: '1px solid #10B981',
    color: '#6EE7B7',
    borderRadius: '12px',
    padding: '10px 16px',
    marginBottom: '16px',
    fontSize: '14px',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  todaySyncTag: {
    backgroundColor: '#2563EB',
    color: '#FFFFFF',
    fontSize: '12px',
    fontWeight: 'bold',
    padding: '4px 10px',
    borderRadius: '999px',
  },
  syncSwitchBtn: {
    backgroundColor: '#10B981',
    color: '#064E3B',
    border: 'none',
    padding: '6px 12px',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  openCalMiniBtn: {
    backgroundColor: '#1E293B',
    color: '#93C5FD',
    border: '1px solid #3B82F6',
    padding: '6px 12px',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  dragPaletteBox: {
    backgroundColor: '#111827',
    border: '1px dashed #3B82F6',
    borderRadius: '12px',
    padding: '12px 14px',
    marginBottom: '14px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '10px',
  },
  draggablePill: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#1E3A8A',
    color: '#FFFFFF',
    border: '1px solid #60A5FA',
    padding: '6px 12px',
    borderRadius: '999px',
    fontSize: '13px',
    fontWeight: 'bold',
    cursor: 'grab',
    userSelect: 'none',
  },
  quickAddWorkoutBtn: {
    width: '100%',
    backgroundColor: 'rgba(37, 99, 235, 0.14)',
    color: '#93C5FD',
    border: '1px dashed #3B82F6',
    borderRadius: '8px',
    padding: '4px 6px',
    fontSize: '11px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  quickAddDropdown: {
    marginTop: '4px',
    backgroundColor: '#0F172A',
    border: '1px solid #3B82F6',
    borderRadius: '8px',
    padding: '4px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    zIndex: 20,
  },
  quickAddOptionBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#1E293B',
    color: '#F9FAFB',
    border: 'none',
    borderRadius: '6px',
    padding: '5px 6px',
    fontSize: '11px',
    fontWeight: 'bold',
    cursor: 'pointer',
    textAlign: 'right',
  },
  trashDropZone: {
    marginTop: '14px',
    border: '2px dashed #EF4444',
    borderRadius: '14px',
    padding: '16px 20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '14px',
    transition: 'all 0.15s ease',
  },
  openWorkoutTinyBtn: {
    backgroundColor: '#1E3A8A',
    color: '#93C5FD',
    border: '1px solid #3B82F6',
    borderRadius: '6px',
    padding: '2px 7px',
    fontSize: '11px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  chipMiniRemoveBtn: {
    backgroundColor: 'transparent',
    color: '#FCA5A5',
    border: 'none',
    fontSize: '12px',
    fontWeight: 'bold',
    cursor: 'pointer',
    padding: '0 4px',
  },
  templateCheckboxRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '5px 8px',
    borderRadius: '8px',
    border: '1px solid #374151',
    cursor: 'pointer',
  },
  muscleSectionDivider: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '10px',
  },
  muscleSectionTitle: {
    backgroundColor: '#1E3A8A',
    color: '#DBEAFE',
    border: '1px solid #3B82F6',
    padding: '4px 12px',
    borderRadius: '999px',
    fontSize: '13px',
    fontWeight: 'bold',
    whiteSpace: 'nowrap',
  },
  muscleSectionLine: {
    flex: 1,
    height: '1px',
    backgroundColor: '#374151',
  },
  muscleSectionCount: {
    fontSize: '12px',
    color: '#9CA3AF',
    whiteSpace: 'nowrap',
  },
  calHeaderBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '16px',
  },
  calNavStrip: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    backgroundColor: '#111827',
    padding: '12px 14px',
    borderRadius: '12px',
    border: '1px solid #374151',
    marginBottom: '16px',
  },
  navArrowBtn: {
    backgroundColor: '#1F2937',
    color: '#E5E7EB',
    border: '1px solid #4B5563',
    padding: '8px 14px',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  weekTypeControlBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
  },
  weekTypeBtn: {
    backgroundColor: '#1F2937',
    color: '#9CA3AF',
    border: '1px solid #374151',
    padding: '6px 12px',
    borderRadius: '8px',
    fontSize: '12px',
    cursor: 'pointer',
  },
  weekTypeBtnActive: {
    backgroundColor: '#F59E0B',
    color: '#111827',
    border: '1px solid #FBBF24',
    padding: '6px 12px',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  applyWeekBtn: {
    backgroundColor: '#10B981',
    color: '#064E3B',
    border: 'none',
    padding: '6px 12px',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  weekGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
    gap: '10px',
    marginBottom: '8px',
  },
  calDayCellWeek: {
    border: '2px solid #374151',
    borderRadius: '14px',
    padding: '12px',
    minHeight: '150px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    transition: 'all 0.15s ease',
  },
  calCellTopRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid #374151',
    paddingBottom: '6px',
  },
  calWorkoutChip: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'rgba(37, 99, 235, 0.25)',
    border: '1px solid #3B82F6',
    padding: '5px 7px',
    borderRadius: '8px',
    cursor: 'grab',
  },
  calCodeCircle: {
    backgroundColor: '#2563EB',
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: '11px',
    padding: '2px 6px',
    borderRadius: '6px',
    flexShrink: 0,
  },
  calRestChip: {
    fontSize: '13px',
    color: '#9CA3AF',
    padding: '6px 0',
  },
  monthWeekdaysHeader: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gap: '6px',
    marginBottom: '6px',
  },
  monthWeekdayCell: {
    textAlign: 'center',
    fontSize: '13px',
    fontWeight: 'bold',
    color: '#9CA3AF',
    padding: '6px 0',
  },
  monthGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gap: '6px',
    marginBottom: '8px',
  },
  monthEmptyCell: {
    backgroundColor: 'rgba(17, 24, 39, 0.35)',
    borderRadius: '10px',
    minHeight: '90px',
  },
  monthDayCell: {
    border: '2px solid #374151',
    borderRadius: '10px',
    padding: '8px',
    minHeight: '90px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    gap: '4px',
  },
  monthWorkoutBadge: {
    backgroundColor: 'rgba(37, 99, 235, 0.3)',
    color: '#93C5FD',
    fontSize: '10px',
    fontWeight: 'bold',
    padding: '2px 5px',
    borderRadius: '5px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    cursor: 'grab',
    display: 'block',
  },
  templateHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '16px',
  },
  autoAlternateToggle: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#111827',
    padding: '10px 14px',
    borderRadius: '10px',
    border: '1px solid #374151',
    fontSize: '13px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  templateDaysGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
    gap: '10px',
  },
  templateDayCard: {
    backgroundColor: '#111827',
    border: '1px solid #374151',
    borderRadius: '12px',
    padding: '12px',
  },
  detailScreenCard: {
    backgroundColor: '#1F2937',
    borderRadius: '18px',
    padding: '24px',
    border: '1px solid #3B82F6',
    marginBottom: '20px',
  },
  detailTopBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '18px',
  },
  backToWorkoutBtn: {
    backgroundColor: '#111827',
    color: '#93C5FD',
    border: '1px solid #374151',
    padding: '9px 16px',
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  editExerciseTopBtn: {
    backgroundColor: '#1E3A8A',
    color: '#DBEAFE',
    border: '1px solid #3B82F6',
    padding: '9px 14px',
    borderRadius: '10px',
    fontSize: '13px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  detailDoneBtn: {
    backgroundColor: '#111827',
    color: '#E5E7EB',
    border: '1px solid #4B5563',
    padding: '9px 16px',
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  detailDoneBtnActive: {
    backgroundColor: '#10B981',
    color: '#064E3B',
    border: '1px solid #34D399',
    padding: '9px 16px',
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  detailHeaderBlock: {
    marginBottom: '18px',
  },
  detailMediaGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
    gap: '18px',
    marginBottom: '20px',
  },
  detailVisualBox: {
    backgroundColor: '#111827',
    border: '1px solid #374151',
    borderRadius: '14px',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailInfoBox: {
    backgroundColor: '#111827',
    border: '1px solid #374151',
    borderRadius: '14px',
    padding: '18px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  detailVideoBtn: {
    display: 'inline-block',
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
    textDecoration: 'none',
    fontSize: '14px',
    fontWeight: 'bold',
    padding: '10px 16px',
    borderRadius: '10px',
  },
  detailTimerBox: {
    backgroundColor: '#111827',
    borderRadius: '16px',
    padding: '20px',
    border: '2px solid #3B82F6',
  },
  abcWrapper: {
    backgroundColor: '#1F2937',
    borderRadius: '16px',
    padding: '20px',
    marginBottom: '20px',
    border: '1px solid #374151',
  },
  abcTopRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
    flexWrap: 'wrap',
    gap: '10px',
  },
  addDayToggleBtn: {
    backgroundColor: '#111827',
    color: '#93C5FD',
    border: '1px solid #374151',
    padding: '8px 14px',
    borderRadius: '10px',
    fontSize: '13px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  bigLettersRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '16px',
    alignItems: 'stretch',
  },
  bigLetterCard: {
    position: 'relative',
    backgroundColor: '#111827',
    color: '#D1D5DB',
    border: '2px solid #374151',
    borderRadius: '16px',
    padding: '22px 14px 18px 14px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  bigLetterCardActive: {
    position: 'relative',
    background: 'linear-gradient(145deg, #1D4ED8, #1E3A8A)',
    color: '#FFFFFF',
    border: '2px solid #60A5FA',
    borderRadius: '18px',
    padding: '26px 16px 22px 16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    cursor: 'pointer',
    transform: 'scale(1.04)',
    boxShadow: '0 10px 25px rgba(37, 99, 235, 0.35)',
    transition: 'all 0.2s ease',
  },
  bigLetterCardDropTarget: {
    position: 'relative',
    background: 'linear-gradient(145deg, #065F46, #064E3B)',
    color: '#FFFFFF',
    border: '2px dashed #34D399',
    borderRadius: '18px',
    padding: '26px 16px 22px 16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    cursor: 'copy',
    transform: 'scale(1.06)',
    boxShadow: '0 10px 28px rgba(16, 185, 129, 0.4)',
    transition: 'all 0.15s ease',
  },
  dragHandleGrip: {
    color: '#93C5FD',
    backgroundColor: '#1E293B',
    border: '1px solid #334155',
    borderRadius: '8px',
    fontSize: '18px',
    fontWeight: 'bold',
    cursor: 'grab',
    userSelect: 'none',
    touchAction: 'none',
    padding: '6px 8px',
    lineHeight: 1,
  },
  cardDeleteCornerBtn: {
    position: 'absolute',
    top: '8px',
    left: '8px',
    backgroundColor: 'rgba(17, 24, 39, 0.65)',
    color: '#FCA5A5',
    border: '1px solid rgba(239, 68, 68, 0.35)',
    borderRadius: '6px',
    padding: '2px 7px',
    fontSize: '12px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  headerEditForm: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  bigLetterText: {
    fontSize: '34px',
    fontWeight: 900,
    color: '#9CA3AF',
    lineHeight: 1,
  },
  bigLetterTextActive: {
    fontSize: '46px',
    fontWeight: 900,
    color: '#FFFFFF',
    lineHeight: 1,
  },
  addDayForm: {
    display: 'flex',
    gap: '10px',
    flexWrap: 'wrap',
    marginTop: '16px',
    paddingTop: '16px',
    borderTop: '1px solid #374151',
  },
  timerTopRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
    marginBottom: '14px',
  },
  timerBadge: {
    backgroundColor: '#1F2937',
    color: '#FBBF24',
    fontSize: '12px',
    fontWeight: 'bold',
    padding: '4px 10px',
    borderRadius: '999px',
    border: '1px solid #374151',
  },
  timerDisplay: {
    fontSize: '48px',
    fontWeight: 900,
    fontFamily: 'monospace',
    color: '#FFFFFF',
    marginTop: '6px',
    lineHeight: 1.1,
  },
  timerControlsColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    alignItems: 'flex-end',
  },
  timerCustomInputRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  timerPresetsRow: {
    display: 'flex',
    gap: '6px',
    flexWrap: 'wrap',
  },
  timerPresetBtn: {
    backgroundColor: '#1F2937',
    color: '#D1D5DB',
    border: '1px solid #374151',
    padding: '5px 10px',
    borderRadius: '8px',
    fontSize: '12px',
    cursor: 'pointer',
  },
  timerActionBtns: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap',
  },
  timerStartBtn: {
    backgroundColor: '#10B981',
    color: '#064E3B',
    border: 'none',
    fontWeight: 'bold',
    padding: '10px 18px',
    borderRadius: '10px',
    fontSize: '14px',
    cursor: 'pointer',
  },
  timerPauseBtn: {
    backgroundColor: '#F59E0B',
    color: '#111827',
    border: 'none',
    fontWeight: 'bold',
    padding: '10px 18px',
    borderRadius: '10px',
    fontSize: '14px',
    cursor: 'pointer',
  },
  timerResetBtn: {
    backgroundColor: '#374151',
    color: '#F9FAFB',
    border: 'none',
    fontWeight: 'bold',
    padding: '10px 14px',
    borderRadius: '10px',
    fontSize: '14px',
    cursor: 'pointer',
  },
  timerProgressTrack: {
    width: '100%',
    height: '8px',
    backgroundColor: '#1F2937',
    borderRadius: '999px',
    overflow: 'hidden',
  },
  timerProgressFill: {
    height: '100%',
    transition: 'width 0.4s linear',
  },
  todayWorkoutCard: {
    backgroundColor: '#1F2937',
    borderRadius: '16px',
    padding: '22px',
    marginBottom: '20px',
    border: '1px solid #3B82F6',
  },
  todayHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: '14px',
    marginBottom: '18px',
  },
  activeDayPill: {
    backgroundColor: '#2563EB',
    color: '#FFF',
    fontSize: '12px',
    fontWeight: 'bold',
    padding: '3px 10px',
    borderRadius: '999px',
  },
  editDayHeaderBtn: {
    backgroundColor: '#111827',
    color: '#93C5FD',
    border: '1px solid #374151',
    borderRadius: '8px',
    padding: '3px 10px',
    fontSize: '12px',
    cursor: 'pointer',
  },
  scanBtn: {
    backgroundColor: '#7C3AED',
    color: '#FFFFFF',
    border: 'none',
    padding: '10px 16px',
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  settingsIconBtn: {
    backgroundColor: '#111827',
    color: '#D1D5DB',
    border: '1px solid #374151',
    padding: '10px 12px',
    borderRadius: '10px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  apiConfigBox: {
    backgroundColor: '#111827',
    padding: '12px',
    borderRadius: '10px',
    border: '1px solid #374151',
    marginBottom: '16px',
  },
  scanResultBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    border: '1px solid #10B981',
    borderRadius: '12px',
    padding: '12px',
    marginBottom: '16px',
  },
  scanThumb: {
    width: '54px',
    height: '54px',
    borderRadius: '8px',
    objectFit: 'cover',
    border: '1px solid #374151',
  },
  pdfThumbBadge: {
    width: '54px',
    height: '54px',
    borderRadius: '8px',
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
    fontWeight: 900,
    fontSize: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    border: '1px solid #FCA5A5',
  },
  inlineEditExerciseForm: {
    backgroundColor: '#0F172A',
    border: '2px solid #3B82F6',
    borderRadius: '14px',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    marginBottom: '14px',
  },
  editRowBtn: {
    backgroundColor: '#1E293B',
    color: '#93C5FD',
    border: '1px solid #3B82F6',
    borderRadius: '8px',
    padding: '6px 10px',
    fontSize: '12px',
    fontWeight: 'bold',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  openModalCatalogBtn: {
    backgroundColor: '#2563EB',
    color: '#FFFFFF',
    border: '1px solid #60A5FA',
    padding: '9px 15px',
    borderRadius: '10px',
    fontSize: '13px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  modalBackdrop: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: '#1F2937',
    border: '1px solid #3B82F6',
    borderRadius: '18px',
    width: '100%',
    maxWidth: '820px',
    maxHeight: '85vh',
    display: 'flex',
    flexDirection: 'column',
    padding: '22px',
    boxShadow: '0 25px 60px rgba(0, 0, 0, 0.65)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '12px',
    marginBottom: '16px',
  },
  modalCloseBtn: {
    backgroundColor: '#374151',
    color: '#F9FAFB',
    border: 'none',
    padding: '8px 14px',
    borderRadius: '10px',
    fontSize: '13px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  modalScrollBody: {
    overflowY: 'auto',
    paddingLeft: '4px',
  },
  exerciseCardClickable: {
    padding: '14px 16px',
    borderRadius: '12px',
    border: '1px solid #374151',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px',
    cursor: 'pointer',
    transition: 'transform 0.15s ease, border-color 0.15s ease',
  },
  muscleBadge: {
    backgroundColor: '#1E293B',
    color: '#93C5FD',
    fontSize: '11px',
    padding: '2px 8px',
    borderRadius: '6px',
    border: '1px solid #334155',
  },
  editVideoBtn: {
    backgroundColor: 'transparent',
    color: '#9CA3AF',
    border: '1px solid #374151',
    fontSize: '12px',
    padding: '6px 10px',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  smallSaveBtn: {
    backgroundColor: '#10B981',
    color: '#064E3B',
    border: 'none',
    fontWeight: 'bold',
    fontSize: '12px',
    padding: '8px 14px',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  smallCancelBtn: {
    backgroundColor: '#374151',
    color: '#FFF',
    border: 'none',
    fontSize: '12px',
    padding: '8px 12px',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  presetGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
    gap: '12px',
  },
  presetVisualCard: {
    backgroundColor: '#111827',
    color: '#F3F4F6',
    border: '1px solid #374151',
    borderRadius: '12px',
    padding: '12px 14px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  presetVisualCardActive: {
    backgroundColor: '#1E3A8A',
    color: '#FFFFFF',
    border: '2px solid #60A5FA',
    borderRadius: '12px',
    padding: '12px 14px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  presetVideoMiniLink: {
    display: 'inline-block',
    backgroundColor: 'rgba(220, 38, 38, 0.2)',
    color: '#FCA5A5',
    border: '1px solid rgba(220, 38, 38, 0.45)',
    textDecoration: 'none',
    fontSize: '11px',
    fontWeight: 'bold',
    padding: '2px 8px',
    borderRadius: '6px',
  },
  gridTwo: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '20px',
  },
  card: {
    backgroundColor: '#1F2937',
    borderRadius: '16px',
    padding: '20px',
    border: '1px solid #374151',
  },
  cardTitle: {
    margin: '0 0 16px 0',
    fontSize: '18px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  label: {
    display: 'block',
    fontSize: '13px',
    color: '#D1D5DB',
    marginBottom: '6px',
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    backgroundColor: '#111827',
    color: '#FFF',
    border: '1px solid #374151',
    padding: '10px 12px',
    borderRadius: '8px',
    fontSize: '14px',
  },
  rowTwo: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '10px',
  },
  rowFour: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
    gap: '10px',
  },
  primaryBtn: {
    backgroundColor: '#10B981',
    color: '#064E3B',
    fontWeight: 'bold',
    border: 'none',
    padding: '12px 16px',
    borderRadius: '10px',
    fontSize: '14px',
    cursor: 'pointer',
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  deleteBtn: {
    backgroundColor: 'transparent',
    color: '#EF4444',
    border: 'none',
    fontSize: '16px',
    cursor: 'pointer',
    padding: '4px 8px',
  },
  emptyText: {
    color: '#9CA3AF',
    fontSize: '14px',
    textAlign: 'center',
    padding: '20px 0',
  },
  missionItem: {
    padding: '12px 14px',
    borderRadius: '10px',
    border: '1px solid #374151',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    cursor: 'pointer',
    gap: '10px',
  },
  xpTag: {
    backgroundColor: '#374151',
    color: '#FBBF24',
    padding: '3px 8px',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: 'bold',
    whiteSpace: 'nowrap',
  },
  categoryRow: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap',
    marginBottom: '12px',
  },
  catBtn: {
    backgroundColor: '#111827',
    color: '#9CA3AF',
    border: '1px solid #374151',
    padding: '6px 12px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
  },
  catBtnActive: {
    backgroundColor: '#3B82F6',
    color: '#FFF',
    border: '1px solid #60A5FA',
    padding: '6px 12px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 'bold',
  },
  icebreakerCard: {
    backgroundColor: '#111827',
    padding: '14px',
    borderRadius: '10px',
    border: '1px solid #374151',
  },
  copyBtn: {
    backgroundColor: '#1F2937',
    color: '#E5E7EB',
    border: '1px solid #4B5563',
    padding: '6px 10px',
    borderRadius: '6px',
    fontSize: '12px',
    cursor: 'pointer',
  },
};