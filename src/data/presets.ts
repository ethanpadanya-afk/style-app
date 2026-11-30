import type {
  ExerciseLog,
  PresetExercise,
  SocialMission,
  UserProfile,
  WeeklyTemplates,
  WorkoutDay,
} from '../types/workout';
import { getSundayOfWeek, toDateKey } from '../utils/helpers';

export const STORAGE_KEY = 'apex_gym_social_v13';

export const AUTHORIZED_USERS: Record<string, string> = {
  איתן: '1234',
};

export const HEBREW_DAYS_SHORT = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
export const HEBREW_DAYS_FULL = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
export const HEBREW_MONTHS = [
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

export const DEFAULT_WORKOUT_DAYS: WorkoutDay[] = [
  { id: 'day-a', code: 'A', title: 'חזה ויד קדמית' },
  { id: 'day-b', code: 'B', title: 'גב ויד אחורית' },
  { id: 'day-c', code: 'C', title: 'רגליים וכתפיים' },
  { id: 'day-d', code: 'D', title: 'פלג גוף עליון / חיזוק' },
];

export const DEFAULT_WEEKLY_TEMPLATES: WeeklyTemplates = {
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

export const EXERCISES_BY_CATEGORY: Record<string, PresetExercise[]> = {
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
    {
      name: 'פרפר במשקולות יד על ספסל שטוח',
      visualType: 'cable-fly',
      defaultSeconds: 60,
      description: 'שכב על ספסל ישר, פתח ידיים לצדדים עם כיפוף קל במרפקים עד מתיחה נעימה בחזה וסגור למעלה.',
      videoUrl: 'https://www.youtube.com/results?search_query=dumbbell+chest+fly+proper+form',
    },
    {
      name: 'לחיצת חזה בשיפוע שלילי (Decline Press)',
      visualType: 'bench-press',
      defaultSeconds: 75,
      description: 'הורד את המשקל לחלק התחתון של החזה בשליטה מלאה ודחוף חזרה מעלה לכיווץ החזה התחתון.',
      videoUrl: 'https://www.youtube.com/results?search_query=decline+bench+press+form',
    },
    {
      name: 'מקבילים לחזה בהטיה קדימה',
      visualType: 'pushups',
      defaultSeconds: 60,
      description: 'הטה את פלג הגוף העליון מעט קדימה, רד מבוקר עד מתיחה בחזה ודחוף למעלה.',
      videoUrl: 'https://www.youtube.com/results?search_query=chest+dips+proper+form',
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
    {
      name: 'חתירת T-Bar עם תמיכת חזה',
      visualType: 'seated-row',
      defaultSeconds: 75,
      description: 'הצמד חזה למשענת, משוך את הידיות לכיוון הבטן תוך קירוב שכמות והורד לאט.',
      videoUrl: 'https://www.youtube.com/results?search_query=chest+supported+t+bar+row+form',
    },
    {
      name: 'פייס פולס בחבל (Face Pulls)',
      visualType: 'seated-row',
      defaultSeconds: 45,
      description: 'משוך את החבל לכיוון המצח תוך סיבוב חיצוני של הכתפיים לחיזוק הגב העליון והיציבה.',
      videoUrl: 'https://www.youtube.com/results?search_query=face+pulls+proper+form',
    },
    {
      name: 'פשיטת גב בכיסא רומי (Hyperextensions)',
      visualType: 'db-row',
      defaultSeconds: 60,
      description: 'רד מבוקר עם גב ישר ועלה עד קו הגוף תוך כיווץ זוקפי הגב והישבן.',
      videoUrl: 'https://www.youtube.com/results?search_query=back+hyperextensions+proper+form',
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
    {
      name: 'לאנג׳ים בהליכה עם משקולות (Lunges)',
      visualType: 'squat',
      defaultSeconds: 75,
      description: 'צעד קדימה בצעד רחב, הורד את הברך האחורית לכיוון הרצפה ודחוף דרך הרגל הקדמית.',
      videoUrl: 'https://www.youtube.com/results?search_query=dumbbell+walking+lunges+form',
    },
    {
      name: 'דדליפט רומני עם משקולות (RDL)',
      visualType: 'squat',
      defaultSeconds: 90,
      description: 'הוצא אגן לאחור עם ברכיים מעט כפופות וגב ישר עד מתיחה בהמסטרינגס וחזור לעמידה.',
      videoUrl: 'https://www.youtube.com/results?search_query=dumbbell+romanian+deadlift+form',
    },
    {
      name: 'סקוואט בולגרי (Bulgarian Split Squat)',
      visualType: 'squat',
      defaultSeconds: 75,
      description: 'הנח רגל אחורית על ספסל, רד אנכית עם האגן ודחוף חזרה מעלה דרך העקב הקדמי.',
      videoUrl: 'https://www.youtube.com/results?search_query=bulgarian+split+squat+proper+form',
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
    {
      name: 'הרחקת כתף בכבל תחתון',
      visualType: 'lateral-raise',
      defaultSeconds: 45,
      description: 'הרם את הידית הצידה תחת מתח רציף של הכבל עד גובה הכתף והורד לאט.',
      videoUrl: 'https://www.youtube.com/results?search_query=cable+lateral+raise+form',
    },
    {
      name: 'לחיצת ארנולד (Arnold Press)',
      visualType: 'shoulder-press',
      defaultSeconds: 60,
      description: 'התחל עם כפות הידיים פונות אליך וסובב אותן החוצה תוך כדי דחיפת המשקולות מעל הראש.',
      videoUrl: 'https://www.youtube.com/results?search_query=arnold+press+proper+form',
    },
    {
      name: 'פרפר הפוך במכונה (Reverse Pec Deck)',
      visualType: 'rear-delt',
      defaultSeconds: 45,
      description: 'שב הפוך מול המכונה ופתח ידיים לאחור לבידוד הכתף האחורית.',
      videoUrl: 'https://www.youtube.com/results?search_query=reverse+pec+deck+rear+delt+form',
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
    {
      name: 'כפיפת כומר במכונה / ספסל (Preacher Curl)',
      visualType: 'ez-curl',
      defaultSeconds: 60,
      description: 'הנח את הזרועות על כרית הכומר למניעת תנופה וכופף עד כיווץ שיא.',
      videoUrl: 'https://www.youtube.com/results?search_query=preacher+curl+proper+form',
    },
    {
      name: 'כפיפת מרפקים לסירוגין עם סיבוב (Supination)',
      visualType: 'hammer-curl',
      defaultSeconds: 60,
      description: 'סובב את כף היד כלפי מעלה תוך כדי עלייה לכיווץ מקסימלי של ראש הבייספס.',
      videoUrl: 'https://www.youtube.com/results?search_query=alternating+dumbbell+bicep+curl+form',
    },
    {
      name: 'כפיפת פטישים בחבל בפולי תחתון',
      visualType: 'hammer-curl',
      defaultSeconds: 45,
      description: 'אחוז בקצות החבל בפולי תחתון וכופף מרפקים תחת מתח קבוע לאורך כל התנועה.',
      videoUrl: 'https://www.youtube.com/results?search_query=rope+hammer+curl+cable+form',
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
    {
      name: 'פשיטת מרפק מעל הראש בחבל בפולי',
      visualType: 'tricep-rope',
      defaultSeconds: 60,
      description: 'הסתובב עם הגב לפולי ויישר את הידיים קדימה ומעלה למתיחה עמוקה של הראש הארוך.',
      videoUrl: 'https://www.youtube.com/results?search_query=overhead+cable+tricep+extension+form',
    },
    {
      name: 'קיק-בק בכבל יד אחת (Cable Kickback)',
      visualType: 'tricep-rope',
      defaultSeconds: 45,
      description: 'החזק את המרפק צמוד לגוף ויישר את האמה לאחור עד נעילה מלאה.',
      videoUrl: 'https://www.youtube.com/results?search_query=cable+tricep+kickback+form',
    },
    {
      name: 'לחיצת חזה באחיזה צרה (Close-Grip Bench)',
      visualType: 'bench-press',
      defaultSeconds: 75,
      description: 'אחוז במוט ברוחב כתפיים, שמור מרפקים צמודים לגוף ודחוף למעלה בעומס גבוה.',
      videoUrl: 'https://www.youtube.com/results?search_query=close+grip+bench+press+form',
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
    {
      name: 'גלגל בטן (Ab Wheel Rollout)',
      visualType: 'plank',
      defaultSeconds: 45,
      description: 'התגלגל קדימה תוך שמירה על בטן מכווצת וגב ניטרלי וחזור בעזרת שרירי הליבה.',
      videoUrl: 'https://www.youtube.com/results?search_query=ab+wheel+rollout+proper+form',
    },
    {
      name: 'רוסיאן טוויסט עם משקולת (Russian Twist)',
      visualType: 'crunches',
      defaultSeconds: 45,
      description: 'שב בהטיה קלה לאחור וסובב את פלג הגוף העליון מצד לצד לחיזוק האלכסונים.',
      videoUrl: 'https://www.youtube.com/results?search_query=russian+twist+proper+form',
    },
    {
      name: 'הליכה מהירה בשיפוע (15 דקות)',
      visualType: 'treadmill',
      defaultSeconds: 900,
      description: 'כוון שיפוע גבוה בהליכון ושמור על קצב הליכה נמרץ לשריפת קלוריות יעילה.',
      videoUrl: 'https://www.youtube.com/results?search_query=incline+treadmill+walk+form',
    },
  ],
};

export const DEFAULT_MISSIONS: SocialMission[] = [
  { id: 'm1', title: 'ליצור קשר עין ולחייך למישהי שעוברת לידך', difficulty: 'קל', xp: 20, completed: false },
  { id: 'm2', title: 'לזרוק שאלה קלילה וטבעית (במכון, בתור או בהפסקה)', difficulty: 'קל', xp: 30, completed: false },
  { id: 'm3', title: 'לתת מחמאה כנה על סטייל, נעליים או וייב', difficulty: 'בינוני', xp: 50, completed: false },
  { id: 'm4', title: 'לזרום עם שיחה של 2-3 דקות על משהו משותף', difficulty: 'בינוני', xp: 70, completed: false },
  { id: 'm5', title: 'לבקש אינסטגרם או מספר בצורה קלילה וישירה', difficulty: 'מתקדם', xp: 100, completed: false },
];

export const ICEBREAKERS: Record<string, { situation: string; line: string; tip: string }[]> = {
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

export const INITIAL_USERS: UserProfile[] = [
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

export const findPresetInfoByName = (name: string): PresetExercise | undefined => {
  for (const cat of Object.keys(EXERCISES_BY_CATEGORY)) {
    const match = EXERCISES_BY_CATEGORY[cat].find((p) => p.name === name);
    if (match) return match;
  }
  return undefined;
};

export const detectCategoryForWorkoutDay = (
  day: WorkoutDay | undefined,
  dayExercises: ExerciseLog[]
): string => {
  const categories = Object.keys(EXERCISES_BY_CATEGORY);
  if (!day) return categories[0];

  const title = day.title || '';
  for (const cat of categories) {
    if (title.includes(cat)) return cat;
  }
  if (title.includes('בטן') || title.includes('אירובי')) return 'בטן ואירובי';

  const existingMatch = dayExercises.find((ex) => categories.includes(ex.muscleGroup));
  if (existingMatch) return existingMatch.muscleGroup;

  return categories[0];
};