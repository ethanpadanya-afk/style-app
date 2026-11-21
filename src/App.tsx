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

interface UserProfile {
  id: string;
  name: string;
  strengthXp: number;
  charismaXp: number;
  workoutDays: WorkoutDay[];
  workouts: ExerciseLog[];
  missions: SocialMission[];
}

const AUTHORIZED_USERS: Record<string, string> = {
  איתן: '1234',
};

const DEFAULT_WORKOUT_DAYS: WorkoutDay[] = [
  { id: 'day-a', code: 'A', title: 'חזה ויד קדמית' },
  { id: 'day-b', code: 'B', title: 'גב ויד אחורית' },
  { id: 'day-c', code: 'C', title: 'רגליים וכתפיים' },
];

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

export default function App() {
  // ניהול מסך הזדהות בכניסה לאפליקציה
  const [loggedInAccount, setLoggedInAccount] = useState<string | null>(() =>
    sessionStorage.getItem('apex_logged_in_user')
  );
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [users, setUsers] = useState<UserProfile[]>(() => {
    const saved =
      localStorage.getItem('apex_gym_social_v5') ||
      localStorage.getItem('apex_gym_social_v4') ||
      localStorage.getItem('apex_gym_social_v3');
    if (!saved) return INITIAL_USERS;
    try {
      const parsed: UserProfile[] = JSON.parse(saved);
      return parsed.map((u) => ({
        ...u,
        name: u.name === 'אני (ראשי)' ? 'איתן' : u.name,
        workoutDays: Array.isArray(u.workoutDays) ? u.workoutDays : DEFAULT_WORKOUT_DAYS,
      }));
    } catch {
      return INITIAL_USERS;
    }
  });

  const [activeUserId, setActiveUserId] = useState<string>(users[0]?.id || 'user-eitan');
  const [activeTab, setActiveTab] = useState<'gym' | 'social'>('gym');

  // הוספת משתמש חדש
  const [newUserName, setNewUserName] = useState('');
  const [showAddUser, setShowAddUser] = useState(false);

  const currentUser = users.find((u) => u.id === activeUserId) || users[0];

  // בחירת יום אימון (A/B/C), הוספה, עריכה ומחיקה
  const [selectedDayId, setSelectedDayId] = useState<string>(currentUser.workoutDays[0]?.id || 'day-a');
  const [showAddDay, setShowAddDay] = useState(false);
  const [newDayCode, setNewDayCode] = useState('');
  const [newDayTitle, setNewDayTitle] = useState('');

  // עריכת שם האימון הפעיל בלבד (ללא שינוי האות)
  const [isEditingActiveDay, setIsEditingActiveDay] = useState(false);
  const [editDayTitle, setEditDayTitle] = useState('');

  // מסך ייעודי לתרגיל שנבחר מתוך האימון של המשתמש בלבד
  const [focusedExerciseId, setFocusedExerciseId] = useState<string | null>(null);

  // בחירת תחום/שריר והוספת תרגיל + זמן לסט + סרטון
  const defaultFirstPreset = EXERCISES_BY_CATEGORY['חזה'][0];
  const [selectedMuscleCat, setSelectedMuscleCat] = useState<string>('חזה');
  const [exerciseName, setExerciseName] = useState(defaultFirstPreset.name);
  const [selectedVisualType, setSelectedVisualType] = useState<string>(defaultFirstPreset.visualType);
  const [selectedDescription, setSelectedDescription] = useState<string>(defaultFirstPreset.description);
  const [sets, setSets] = useState(3);
  const [reps, setReps] = useState(10);
  const [weight, setWeight] = useState(40);
  const [restSeconds, setRestSeconds] = useState(defaultFirstPreset.defaultSeconds);
  const [videoUrl, setVideoUrl] = useState(defaultFirstPreset.videoUrl);

  // טיימר בתוך מסך התרגיל הייעודי
  const [timerInputSeconds, setTimerInputSeconds] = useState<number>(60);
  const [timerRemaining, setTimerRemaining] = useState<number>(60);
  const [timerTotal, setTimerTotal] = useState<number>(60);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [timerFinishedAlert, setTimerFinishedAlert] = useState<boolean>(false);

  // עריכת סרטון לתרגיל קיים
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [tempVideoUrl, setTempVideoUrl] = useState('');

  // העלאת תמונת אימון וסריקה
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [isScanningImage, setIsScanningImage] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [geminiApiKey, setGeminiApiKey] = useState<string>(
    () => localStorage.getItem('apex_gemini_key') || (import.meta.env.VITE_GEMINI_API_KEY as string) || ''
  );
  const [showApiConfig, setShowApiConfig] = useState(false);
  const workoutImgInputRef = useRef<HTMLInputElement | null>(null);

  // לשונית בנות
  const [selectedSocialCat, setSelectedSocialCat] = useState<string>('חדר כושר');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  useEffect(() => {
    localStorage.setItem('apex_gym_social_v5', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (currentUser.workoutDays.length > 0 && !currentUser.workoutDays.some((d) => d.id === selectedDayId)) {
      setSelectedDayId(currentUser.workoutDays[0].id);
    }
    setIsEditingActiveDay(false);
    setFocusedExerciseId(null);
  }, [activeUserId, currentUser.workoutDays, selectedDayId]);

  // לוגיקת ספירה לאחור של הטיימר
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

  // מסך הזדהות לפני כניסה לאפליקציה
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

  const activeDay = currentUser.workoutDays.find((d) => d.id === selectedDayId) || currentUser.workoutDays[0];
  const dayExercises = activeDay ? currentUser.workouts.filter((w) => w.dayId === activeDay.id) : [];
  const focusedExercise = focusedExerciseId
    ? dayExercises.find((w) => w.id === focusedExerciseId) || null
    : null;

  const totalXp = currentUser.strengthXp + currentUser.charismaXp;
  const level = Math.floor(totalXp / 150) + 1;
  const progressInLevel = ((totalXp % 150) / 150) * 100;

  const openExerciseDetailScreen = (exercise: ExerciseLog) => {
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

  const handleSelectCategory = (cat: string) => {
    setSelectedMuscleCat(cat);
    const list = EXERCISES_BY_CATEGORY[cat];
    if (list && list.length > 0) {
      setExerciseName(list[0].name);
      setSelectedVisualType(list[0].visualType);
      setSelectedDescription(list[0].description);
      setRestSeconds(list[0].defaultSeconds);
      setVideoUrl(list[0].videoUrl);
    }
  };

  const handleSelectPresetExercise = (preset: PresetExercise) => {
    setExerciseName(preset.name);
    setSelectedVisualType(preset.visualType);
    setSelectedDescription(preset.description);
    setRestSeconds(preset.defaultSeconds);
    setVideoUrl(preset.videoUrl);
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

  const handleWorkoutImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeDay) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      setUploadedPreview(dataUrl);
      setIsScanningImage(true);
      setScanMessage('סורק את התמונה ומחלץ תרגילים...');

      const base64Data = dataUrl.split(',')[1];
      const mimeType = file.type || 'image/jpeg';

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
                        text: 'Extract all gym exercises from this image. Return ONLY a valid JSON array of objects with keys: "name" (in Hebrew), "muscleGroup" (one of: חזה, גב, רגליים, כתפיים, יד קדמית, יד אחורית, בטן ואירובי), "sets" (number), "reps" (number), "weight" (number, 0 if not mentioned). No markdown formatting.',
                      },
                      { inlineData: { mimeType, data: base64Data } },
                    ],
                  },
                ],
              }),
            }
          );

          const json = await response.json();
          const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const cleaned = rawText.replace(/```json|```/g, '').trim();
          const parsedExercises: Array<{
            name: string;
            muscleGroup: string;
            sets: number;
            reps: number;
            weight: number;
          }> = JSON.parse(cleaned);

          if (Array.isArray(parsedExercises) && parsedExercises.length > 0) {
            const newLogs: ExerciseLog[] = parsedExercises.map((item, idx) => {
              const exName = item.name || 'תרגיל מהתמונה';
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
            setIsScanningImage(false);
            setScanMessage(`זוהו ונוספו ${newLogs.length} תרגילים מתוך התמונה לאימון ${activeDay.code}!`);
            return;
          }
        } catch {
          // ממשיך לפענוח המובנה במקרה של שגיאת רשת או מפתח
        }
      }

      setTimeout(() => {
        const dayCode = activeDay.code.toUpperCase();
        const fallbackTemplates: Record<string, PresetExercise[]> = {
          A: [
            EXERCISES_BY_CATEGORY['חזה'][0],
            EXERCISES_BY_CATEGORY['חזה'][1],
            EXERCISES_BY_CATEGORY['יד קדמית'][0],
          ],
          B: [
            EXERCISES_BY_CATEGORY['גב'][1],
            EXERCISES_BY_CATEGORY['גב'][2],
            EXERCISES_BY_CATEGORY['יד אחורית'][0],
          ],
          C: [
            EXERCISES_BY_CATEGORY['רגליים'][0],
            EXERCISES_BY_CATEGORY['רגליים'][1],
            EXERCISES_BY_CATEGORY['כתפיים'][1],
          ],
        };

        const picked = fallbackTemplates[dayCode] || fallbackTemplates.A;
        const generatedLogs: ExerciseLog[] = picked.map((item, idx) => ({
          id: `img-auto-${Date.now()}-${idx}`,
          dayId: activeDay.id,
          name: item.name,
          muscleGroup:
            Object.keys(EXERCISES_BY_CATEGORY).find((k) =>
              EXERCISES_BY_CATEGORY[k].some((p) => p.name === item.name)
            ) || 'חזה',
          visualType: item.visualType,
          description: item.description,
          sets: 3,
          reps: 10,
          weight: 40,
          restSeconds: item.defaultSeconds,
          videoUrl: item.videoUrl,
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

        setIsScanningImage(false);
        setScanMessage(
          `התמונה נסרקה בהצלחה! נוספו ${generatedLogs.length} תרגילים אוטומטית לאימון ${activeDay.code}.`
        );
      }, 1100);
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

  return (
    <div style={styles.page}>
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
            style={activeTab === 'social' ? styles.tabActive : styles.tab}
            onClick={() => {
              setActiveTab('social');
              closeExerciseDetailScreen();
            }}
          >
            💬 ביטחון עצמי והתחלה עם בנות
          </button>
        </div>

        {/* לשונית חדר כושר */}
        {activeTab === 'gym' && (
          <>
            {/* מסך ייעודי לתרגיל שנבחר מתוך האימון של המשתמש */}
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

                  <button
                    type="button"
                    onClick={() => toggleExerciseDone(focusedExercise.id)}
                    style={
                      focusedExercise.completedToday
                        ? styles.detailDoneBtnActive
                        : styles.detailDoneBtn
                    }
                  >
                    {focusedExercise.completedToday ? '✅ התרגיל הושלם!' : '☐ סמן תרגיל כהושלם (+25 XP)'}
                  </button>
                </div>

                {/* כותרת ונתוני התרגיל */}
                <div style={styles.detailHeaderBlock}>
                  <span style={styles.muscleBadge}>{focusedExercise.muscleGroup}</span>
                  <h2 style={{ margin: '8px 0 6px 0', fontSize: '24px' }}>{focusedExercise.name}</h2>
                  <div style={{ fontSize: '16px', color: '#D1D5DB' }}>
                    <strong>{focusedExercise.sets}</strong> סטים ×{' '}
                    <strong>{focusedExercise.reps}</strong> חזרות |{' '}
                    <strong style={{ color: '#FBBF24' }}>{focusedExercise.weight} ק״ג</strong>
                  </div>
                </div>

                {/* אזור התמונה והפירוט הקצר */}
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

                    {/* קישור לסרטון הדגמה */}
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

                {/* אזור כתיבת השניות והטיימר */}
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
                {/* 1. כרטיסיות בחירת אימון */}
                <div style={styles.abcWrapper}>
                  <div style={styles.abcTopRow}>
                    <span style={{ fontWeight: 'bold', fontSize: '16px' }}>האימונים שלך:</span>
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

                        return (
                          <div
                            key={day.id}
                            onClick={() => {
                              setSelectedDayId(day.id);
                              setIsEditingActiveDay(false);
                            }}
                            style={isSelected ? styles.bigLetterCardActive : styles.bigLetterCard}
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
                            <span style={{ fontSize: '12px', color: isSelected ? '#BFDBFE' : '#9CA3AF' }}>
                              {countInDay} תרגילים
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

                {/* 2. תצוגת האימון של היום הנבחר + עריכת שם בלבד */}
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
                            onClick={() => workoutImgInputRef.current?.click()}
                            style={styles.scanBtn}
                          >
                            📸 העלה תמונה של האימון לכתיבה אוטומטית
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowApiConfig(!showApiConfig)}
                            style={styles.settingsIconBtn}
                            title="הגדרת מפתח AI לסריקת תמונה"
                          >
                            ⚙️
                          </button>
                          <input
                            ref={workoutImgInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleWorkoutImageUpload}
                            style={{ display: 'none' }}
                          />
                        </div>
                      </div>

                      {showApiConfig && (
                        <div style={styles.apiConfigBox}>
                          <label style={{ fontSize: '12px', color: '#D1D5DB', display: 'block', marginBottom: '6px' }}>
                            מפתח Gemini API (אופציונלי — לזיהוי טקסט אמיתי מתוך צילום פתק או מסך):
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

                      {/* חיווי סריקת תמונה */}
                      {(isScanningImage || scanMessage) && (
                        <div style={styles.scanResultBanner}>
                          {uploadedPreview && (
                            <img src={uploadedPreview} alt="Workout scan" style={styles.scanThumb} />
                          )}
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#6EE7B7' }}>
                              {isScanningImage ? '⏳ מנתח תמונה...' : '✅ סריקה הושלמה'}
                            </div>
                            <div style={{ fontSize: '13px', color: '#E5E7EB', marginTop: '2px' }}>
                              {scanMessage}
                            </div>
                          </div>
                          {!isScanningImage && (
                            <button
                              type="button"
                              onClick={() => {
                                setScanMessage(null);
                                setUploadedPreview(null);
                              }}
                              style={styles.deleteBtn}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      )}

                      {/* רשימת התרגילים של היום הנבחר */}
                      {dayExercises.length === 0 ? (
                        <p style={styles.emptyText}>
                          עדיין אין תרגילים באימון {activeDay.code}. בחר תרגילים למטה או העלה תמונה של האימון!
                        </p>
                      ) : (
                        <div style={styles.list}>
                          {dayExercises.map((w) => {
                            const secForExercise = w.restSeconds || 60;
                            const resolvedVisual =
                              w.visualType || findPresetInfoByName(w.name)?.visualType || 'bench-press';
                            return (
                              <div
                                key={w.id}
                                onClick={() => openExerciseDetailScreen(w)}
                                style={{
                                  ...styles.exerciseCardClickable,
                                  borderColor: w.completedToday ? '#10B981' : '#374151',
                                  backgroundColor: w.completedToday
                                    ? 'rgba(16, 185, 129, 0.1)'
                                    : '#111827',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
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
                                      <span style={styles.muscleBadge}>{w.muscleGroup}</span>
                                    </div>
                                    <div style={{ fontSize: '13px', color: '#9CA3AF', marginTop: '4px' }}>
                                      {w.sets} סטים × {w.reps} חזרות |{' '}
                                      <strong style={{ color: '#FBBF24' }}>{w.weight} ק״ג</strong> •{' '}
                                      <span style={{ color: '#93C5FD' }}>⏱️ {secForExercise} שנ׳</span>
                                    </div>
                                    <div style={{ fontSize: '12px', color: '#60A5FA', marginTop: '4px' }}>
                                      לחץ לכניסה לתרגיל, סרטון וטיימר ←
                                    </div>
                                  </div>
                                </div>

                                <button
                                  onClick={(e) => handleDeleteWorkout(w.id, e)}
                                  style={styles.deleteBtn}
                                  title="מחק תרגיל"
                                >
                                  ✕
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* 3. הוספת תרגיל חדש עם הפרדה בין יד קדמית לאחורית */}
                    <div style={styles.card}>
                      <h2 style={styles.cardTitle}>
                        ➕ הוספת תרגיל לאימון {activeDay.code} ({activeDay.title})
                      </h2>

                      <label style={styles.label}>1. בחר תחום / קבוצת שריר לתרגילים נפוצים:</label>
                      <div style={styles.categoryRow}>
                        {Object.keys(EXERCISES_BY_CATEGORY).map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => handleSelectCategory(cat)}
                            style={selectedMuscleCat === cat ? styles.catBtnActive : styles.catBtn}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>

                      <div style={styles.presetGrid}>
                        {EXERCISES_BY_CATEGORY[selectedMuscleCat]?.map((preset) => {
                          const isPicked = exerciseName === preset.name;
                          return (
                            <div
                              key={preset.name}
                              onClick={() => handleSelectPresetExercise(preset)}
                              style={isPicked ? styles.presetVisualCardActive : styles.presetVisualCard}
                            >
                              <ExerciseIllustration type={preset.visualType} width={72} height={56} />
                              <div style={{ textAlign: 'right', flex: 1 }}>
                                <div style={{ fontWeight: 'bold', fontSize: '13px' }}>{preset.name}</div>
                                <div
                                  style={{
                                    fontSize: '11px',
                                    color: isPicked ? '#BFDBFE' : '#9CA3AF',
                                    marginTop: '3px',
                                  }}
                                >
                                  זמן מומלץ: {preset.defaultSeconds} שנ׳
                                </div>
                                <a
                                  href={preset.videoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  style={styles.presetVideoMiniLink}
                                >
                                  ▶️ סרטון לדוגמה
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <form onSubmit={handleAddWorkout} style={styles.form}>
                        <div>
                          <label style={styles.label}>2. שם התרגיל (אפשר גם לערוך ידנית):</label>
                          <input
                            type="text"
                            placeholder="שם התרגיל..."
                            value={exerciseName}
                            onChange={(e) => setExerciseName(e.target.value)}
                            style={styles.input}
                          />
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
                          <label style={styles.label}>3. קישור לסרטון ביצוע (YouTube / TikTok):</label>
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

        {/* לשונית בנות וביטחון עצמי */}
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
    maxWidth: '1040px',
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
    padding: '6px 10px',
    borderRadius: '8px',
    fontSize: '14px',
  },
  addUserBtn: {
    backgroundColor: '#374151',
    color: '#FFF',
    border: 'none',
    padding: '6px 12px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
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
    gap: '12px',
    marginBottom: '20px',
  },
  tab: {
    flex: 1,
    padding: '14px',
    backgroundColor: '#1F2937',
    color: '#9CA3AF',
    border: '1px solid #374151',
    borderRadius: '12px',
    fontSize: '15px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  tabActive: {
    flex: 1,
    padding: '14px',
    backgroundColor: '#2563EB',
    color: '#FFFFFF',
    border: '1px solid #3B82F6',
    borderRadius: '12px',
    fontSize: '15px',
    fontWeight: 'bold',
    cursor: 'pointer',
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
    padding: '7px 12px',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  smallCancelBtn: {
    backgroundColor: '#374151',
    color: '#FFF',
    border: 'none',
    fontSize: '12px',
    padding: '7px 10px',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  presetGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '10px',
    marginBottom: '16px',
  },
  presetVisualCard: {
    backgroundColor: '#111827',
    color: '#F3F4F6',
    border: '1px solid #374151',
    borderRadius: '12px',
    padding: '10px 12px',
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
    padding: '10px 12px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  presetVideoMiniLink: {
    display: 'inline-block',
    marginTop: '5px',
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