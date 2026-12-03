import React, { useEffect, useRef, useState } from 'react';
import type { ExerciseLog, UserProfile, WorkoutDay } from '../types/workout';
import { styles } from '../styles/appStyles';

interface WorkoutsTabProps {
  currentUser: UserProfile;
  updateCurrentUser: (updater: (user: UserProfile) => UserProfile) => void;
  selectedDayId?: string;
  setSelectedDayId?: (dayId: string) => void;
  activeDayId?: string;
  setActiveDayId?: (dayId: string) => void;
  showToast: (msg: string) => void;
  [key: string]: unknown;
}

interface RecommendedItem {
  name: string;
  muscleGroup: string;
  sets: number;
  reps: number;
  weight: number;
  restSeconds: number;
  description: string;
}

interface ExerciseDragState {
  exerciseId: string;
  exerciseName: string;
  fromDayId: string;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  isDragging: boolean;
}

const RECOMMENDED_BY_CATEGORY: Record<string, RecommendedItem[]> = {
  חזה: [
    {
      name: 'לחיצת חזה במוט (Bench Press)',
      muscleGroup: 'חזה',
      sets: 4,
      reps: 8,
      weight: 60,
      restSeconds: 90,
      description: 'שכיבה על ספסל ישר, הורדה מבוקרת למרכז החזה ודחיפה מלאה.',
    },
    {
      name: 'לחיצת חזה בשיפוע חיובי עם משקולות',
      muscleGroup: 'חזה עליון',
      sets: 3,
      reps: 10,
      weight: 22,
      restSeconds: 75,
      description: 'ספסל בשיפוע 30 מעלות, דגש על סיבי החזה העליונים.',
    },
    {
      name: 'פרפר בכבלים (Cable Fly)',
      muscleGroup: 'חזה',
      sets: 3,
      reps: 12,
      weight: 15,
      restSeconds: 60,
      description: 'כיווץ חזק במרכז החזה עם מרפקים מעט כפופים.',
    },
    {
      name: 'כפיפת מרפקים במוט W (EZ Bar Curl)',
      muscleGroup: 'יד קדמית',
      sets: 3,
      reps: 12,
      weight: 25,
      restSeconds: 60,
      description: 'מרפקים צמודים לגוף, עלייה מבוקרת ללא תנופה.',
    },
  ],
  גב: [
    {
      name: 'משיכת פולי עליון (Lat Pulldown)',
      muscleGroup: 'גב רחב',
      sets: 4,
      reps: 10,
      weight: 50,
      restSeconds: 75,
      description: 'אחיזה רחבה, משיכה לכיוון החזה העליון תוך קירוב שכמות.',
    },
    {
      name: 'חתירה בישיבה בכבל (Seated Row)',
      muscleGroup: 'אמצע גב',
      sets: 3,
      reps: 12,
      weight: 45,
      restSeconds: 75,
      description: 'גב ישר, משיכת הידית לבטן התחתונה וכיווץ שכמות.',
    },
    {
      name: 'חתירה עם משקולת יד אחת (Dumbbell Row)',
      muscleGroup: 'גב',
      sets: 3,
      reps: 10,
      weight: 24,
      restSeconds: 60,
      description: 'תמיכה על ספסל, משיכת המרפק צמוד לגוף.',
    },
    {
      name: 'פשיטת מרפקים בחבל (Triceps Pushdown)',
      muscleGroup: 'יד אחורית',
      sets: 3,
      reps: 12,
      weight: 20,
      restSeconds: 60,
      description: 'מרפקים נעולים לצדי הגוף ופתיחת החבל מטה.',
    },
  ],
  רגליים: [
    {
      name: 'סקוואט חופשי במוט (Barbell Squat)',
      muscleGroup: 'רגליים',
      sets: 4,
      reps: 8,
      weight: 70,
      restSeconds: 120,
      description: 'ירידה מבוקרת מתחת לקו המקביל ודחיפה דרך העקבים.',
    },
    {
      name: 'לחיצת רגליים במכונה (Leg Press)',
      muscleGroup: 'ארבע ראשי',
      sets: 3,
      reps: 12,
      weight: 110,
      restSeconds: 90,
      description: 'כפות רגליים ברוחב כתפיים, ללא נעילת ברכיים בסוף.',
    },
    {
      name: 'לחיצת כתפיים בישיבה עם משקולות',
      muscleGroup: 'כתפיים',
      sets: 3,
      reps: 10,
      weight: 18,
      restSeconds: 75,
      description: 'דחיפה ישרה מעל הראש ושליטה בירידה.',
    },
    {
      name: 'הרחקת כתפיים לצדדים (Lateral Raise)',
      muscleGroup: 'כתף צדדית',
      sets: 4,
      reps: 15,
      weight: 10,
      restSeconds: 60,
      description: 'הרמה לגובה הכתפיים עם מרפקים מעט כפופים.',
    },
  ],
  כללי: [
    {
      name: 'מתח באחיזה רחבה (Pull-Ups)',
      muscleGroup: 'פלג גוף עליון',
      sets: 3,
      reps: 8,
      weight: 0,
      restSeconds: 90,
      description: 'עלייה מלאה עד שהסנטר עובר את המוט וירידה איטית.',
    },
    {
      name: 'מקבילים לחזה ויד אחורית (Dips)',
      muscleGroup: 'חזה ויד אחורית',
      sets: 3,
      reps: 10,
      weight: 0,
      restSeconds: 75,
      description: 'הטיה קלה קדימה וירידה ל-90 מעלות במרפקים.',
    },
    {
      name: 'פלאנק סטטי (Plank)',
      muscleGroup: 'ליבה ובטן',
      sets: 3,
      reps: 60,
      weight: 0,
      restSeconds: 45,
      description: 'גוף ישר כקו אחד, כיווץ שרירי הבטן והישבן.',
    },
    {
      name: 'פייס פולס בכבל (Face Pulls)',
      muscleGroup: 'כתף אחורית',
      sets: 3,
      reps: 15,
      weight: 15,
      restSeconds: 60,
      description: 'משיכת החבל לכיוון המצח עם סיבוב חיצוני של הכתפיים.',
    },
  ],
};

const formatRestLabel = (seconds?: number): string => {
  const sec = seconds ?? 60;
  if (sec === 60) return 'דקה אחת';
  if (sec < 60) return `${sec} שניות`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem === 0 ? `${mins} דקות` : `${mins}:${String(rem).padStart(2, '0')} דק׳`;
};

const detectCategoryFromTitle = (title: string): string => {
  if (title.includes('חזה')) return 'חזה';
  if (title.includes('גב')) return 'גב';
  if (title.includes('רגל') || title.includes('כתפ')) return 'רגליים';
  return 'כללי';
};

export const WorkoutsTab: React.FC<WorkoutsTabProps> = ({
  currentUser,
  updateCurrentUser,
  selectedDayId,
  setSelectedDayId,
  activeDayId,
  setActiveDayId,
  showToast,
}) => {
  const externalDayId = selectedDayId ?? activeDayId;
  const [internalDayId, setInternalDayId] = useState<string>(
    () => externalDayId || currentUser.workoutDays[0]?.id || ''
  );

  useEffect(() => {
    if (externalDayId && externalDayId !== internalDayId) {
      setInternalDayId(externalDayId);
    }
  }, [externalDayId]);

  useEffect(() => {
    const exists = currentUser.workoutDays.some((d) => d.id === internalDayId);
    if (!exists && currentUser.workoutDays.length > 0) {
      selectWorkoutDay(currentUser.workoutDays[0].id);
    }
  }, [currentUser.workoutDays]);

  const selectWorkoutDay = (id: string) => {
    setInternalDayId(id);
    if (setSelectedDayId) setSelectedDayId(id);
    if (setActiveDayId) setActiveDayId(id);
  };

  const activeDay: WorkoutDay | undefined =
    currentUser.workoutDays.find((d) => d.id === internalDayId) ||
    currentUser.workoutDays[0];

  // מצבי מודאלים ופעולות
  const [showAddDayModal, setShowAddDayModal] = useState(false);
  const [newDayTitle, setNewDayTitle] = useState('');

  const [editingDayTitle, setEditingDayTitle] = useState(false);
  const [dayTitleDraft, setDayTitleDraft] = useState('');

  const [showCustomExerciseModal, setShowCustomExerciseModal] = useState(false);
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);
  const [exName, setExName] = useState('');
  const [exMuscle, setExMuscle] = useState('');
  const [exSets, setExSets] = useState(3);
  const [exReps, setExReps] = useState(12);
  const [exWeight, setExWeight] = useState(20);
  const [exRest, setExRest] = useState(60);
  const [exDesc, setExDesc] = useState('');

  const [showRecommendedModal, setShowRecommendedModal] = useState(false);
  const [transferExercise, setTransferExercise] = useState<ExerciseLog | null>(null);

  // חלונית אישור מחיקה לפני מחיקת תרגיל
  const [exercisePendingDelete, setExercisePendingDelete] = useState<ExerciseLog | null>(null);

  // גרירת תרגיל בין כרטיסי אימון (A, B, C, D)
  const [dragState, setDragState] = useState<ExerciseDragState | null>(null);
  const [hoveredTargetDayId, setHoveredTargetDayId] = useState<string | null>(null);

  const dragStateRef = useRef<ExerciseDragState | null>(null);
  const hoveredDayRef = useRef<string | null>(null);
  dragStateRef.current = dragState;
  hoveredDayRef.current = hoveredTargetDayId;

  const moveExerciseToWorkoutDay = (exerciseId: string, targetDayId: string) => {
    const exObj = currentUser.workouts.find((w) => w.id === exerciseId);
    const targetDayObj = currentUser.workoutDays.find((d) => d.id === targetDayId);
    if (!exObj || !targetDayObj || exObj.dayId === targetDayId) return;

    updateCurrentUser((u) => ({
      ...u,
      workouts: u.workouts.map((w) =>
        w.id === exerciseId ? { ...w, dayId: targetDayId } : w
      ),
    }));

    showToast(`התרגיל "${exObj.name}" הועבר לאימון ${targetDayObj.code} (${targetDayObj.title})`);
  };

  const duplicateExerciseToWorkoutDay = (exercise: ExerciseLog, targetDayId: string) => {
    const targetDayObj = currentUser.workoutDays.find((d) => d.id === targetDayId);
    if (!targetDayObj) return;

    const cloned: ExerciseLog = {
      ...exercise,
      id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dayId: targetDayId,
      completedToday: false,
      date: new Date().toISOString().split('T')[0],
    };

    updateCurrentUser((u) => ({
      ...u,
      workouts: [...u.workouts, cloned],
    }));

    setTransferExercise(null);
    showToast(`התרגיל שוכפל לאימון ${targetDayObj.code} (${targetDayObj.title})`);
  };

  const startExerciseDrag = (e: React.PointerEvent, exercise: ExerciseLog) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    setDragState({
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      fromDayId: exercise.dayId,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      isDragging: false,
    });
  };

  useEffect(() => {
    if (!dragState) return;

    const handlePointerMove = (e: PointerEvent) => {
      const current = dragStateRef.current;
      if (!current) return;

      const dist = Math.hypot(e.clientX - current.startX, e.clientY - current.startY);
      const active = current.isDragging || dist > 6;

      if (active) {
        e.preventDefault();
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const targetCard = el?.closest('[data-workout-day-id]') as HTMLElement | null;
        const dayIdFound = targetCard?.getAttribute('data-workout-day-id') || null;
        setHoveredTargetDayId(dayIdFound);
      }

      setDragState((prev) =>
        prev
          ? {
              ...prev,
              currentX: e.clientX,
              currentY: e.clientY,
              isDragging: active,
            }
          : null
      );
    };

    const handlePointerUp = () => {
      const finished = dragStateRef.current;
      const targetDayId = hoveredDayRef.current;

      if (
        finished &&
        finished.isDragging &&
        targetDayId &&
        targetDayId !== finished.fromDayId
      ) {
        moveExerciseToWorkoutDay(finished.exerciseId, targetDayId);
      }

      setDragState(null);
      setHoveredTargetDayId(null);
    };

    const handlePointerCancel = () => {
      setDragState(null);
      setHoveredTargetDayId(null);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [Boolean(dragState)]);

  const handleAddWorkoutDay = () => {
    const trimmed = newDayTitle.trim();
    if (!trimmed) return;

    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const usedCodes = new Set(currentUser.workoutDays.map((d) => d.code.toUpperCase()));
    let nextCode = 'E';
    for (let i = 0; i < letters.length; i++) {
      if (!usedCodes.has(letters[i])) {
        nextCode = letters[i];
        break;
      }
    }

    const newDay: WorkoutDay = {
      id: `day-${Date.now()}`,
      code: nextCode,
      title: trimmed,
    };

    updateCurrentUser((u) => ({
      ...u,
      workoutDays: [...u.workoutDays, newDay],
    }));

    selectWorkoutDay(newDay.id);
    setNewDayTitle('');
    setShowAddDayModal(false);
    showToast(`תוכנית אימון ${newDay.code} (${newDay.title}) נוספה`);
  };

  const handleDeleteWorkoutDay = (day: WorkoutDay) => {
    if (currentUser.workoutDays.length <= 1) {
      showToast('חייבת להישאר לפחות תוכנית אימון אחת');
      return;
    }
    const confirmed = window.confirm(
      `האם אתה בטוח שברצונך למחוק את אימון ${day.code} (${day.title}) ואת כל התרגילים שבו?`
    );
    if (!confirmed) return;

    updateCurrentUser((u) => ({
      ...u,
      workoutDays: u.workoutDays.filter((d) => d.id !== day.id),
      workouts: u.workouts.filter((w) => w.dayId !== day.id),
    }));
    showToast(`אימון ${day.code} נמחק`);
  };

  const openNewExerciseModal = () => {
    setEditingExerciseId(null);
    setExName('');
    setExMuscle(activeDay ? detectCategoryFromTitle(activeDay.title) : 'חזה');
    setExSets(3);
    setExReps(12);
    setExWeight(20);
    setExRest(60);
    setExDesc('');
    setShowCustomExerciseModal(true);
  };

  const openEditExerciseModal = (ex: ExerciseLog) => {
    setEditingExerciseId(ex.id);
    setExName(ex.name);
    setExMuscle(ex.muscleGroup);
    setExSets(ex.sets);
    setExReps(ex.reps);
    setExWeight(ex.weight);
    setExRest(ex.restSeconds ?? 60);
    setExDesc(ex.description ?? '');
    setShowCustomExerciseModal(true);
  };

  const handleSaveExercise = () => {
    if (!activeDay || !exName.trim()) return;

    if (editingExerciseId) {
      updateCurrentUser((u) => ({
        ...u,
        workouts: u.workouts.map((w) =>
          w.id === editingExerciseId
            ? {
                ...w,
                name: exName.trim(),
                muscleGroup: exMuscle.trim() || 'כללי',
                sets: Number(exSets) || 1,
                reps: Number(exReps) || 1,
                weight: Number(exWeight) || 0,
                restSeconds: Number(exRest) || 60,
                description: exDesc.trim(),
              }
            : w
        ),
      }));
      showToast('התרגיל עודכן בהצלחה');
    } else {
      const created: ExerciseLog = {
        id: `ex-${Date.now()}`,
        dayId: activeDay.id,
        name: exName.trim(),
        muscleGroup: exMuscle.trim() || 'כללי',
        sets: Number(exSets) || 1,
        reps: Number(exReps) || 1,
        weight: Number(exWeight) || 0,
        restSeconds: Number(exRest) || 60,
        description: exDesc.trim(),
        completedToday: false,
        date: new Date().toISOString().split('T')[0],
      };

      updateCurrentUser((u) => ({
        ...u,
        workouts: [...u.workouts, created],
      }));
      showToast(`התרגיל "${created.name}" נוסף לאימון ${activeDay.code}`);
    }

    setShowCustomExerciseModal(false);
    setEditingExerciseId(null);
  };

  const handleAddRecommendedExercise = (item: RecommendedItem) => {
    if (!activeDay) return;
    const created: ExerciseLog = {
      id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dayId: activeDay.id,
      name: item.name,
      muscleGroup: item.muscleGroup,
      sets: item.sets,
      reps: item.reps,
      weight: item.weight,
      restSeconds: item.restSeconds,
      description: item.description,
      completedToday: false,
      date: new Date().toISOString().split('T')[0],
    };

    updateCurrentUser((u) => ({
      ...u,
      workouts: [...u.workouts, created],
    }));
    showToast(`"${item.name}" נוסף לאימון ${activeDay.code}`);
  };

  const confirmDeleteExercise = () => {
    if (!exercisePendingDelete) return;
    const target = exercisePendingDelete;
    updateCurrentUser((u) => ({
      ...u,
      workouts: u.workouts.filter((w) => w.id !== target.id),
    }));
    setExercisePendingDelete(null);
    showToast(`התרגיל "${target.name}" נמחק`);
  };

  const toggleExerciseCompleted = (ex: ExerciseLog) => {
    const nextDone = !ex.completedToday;
    updateCurrentUser((u) => ({
      ...u,
      strengthXp: Math.max(0, u.strengthXp + (nextDone ? 25 : -25)),
      workouts: u.workouts.map((w) =>
        w.id === ex.id ? { ...w, completedToday: nextDone } : w
      ),
    }));
    if (nextDone) showToast('+25 XP כוח! כל הכבוד 💪');
  };

  const dayExercises = activeDay
    ? currentUser.workouts.filter((w) => w.dayId === activeDay.id)
    : [];

  const detectedCategory = activeDay ? detectCategoryFromTitle(activeDay.title) : 'כללי';
  const recommendedList =
    RECOMMENDED_BY_CATEGORY[detectedCategory] || RECOMMENDED_BY_CATEGORY['כללי'];

  return (
    <div>
      {/* תגית צפה בזמן גרירת תרגיל מאימון לאימון */}
      {dragState && dragState.isDragging && (
        <div
          style={{
            position: 'fixed',
            left: dragState.currentX,
            top: dragState.currentY,
            transform: 'translate(-50%, -135%)',
            zIndex: 9999,
            pointerEvents: 'none',
            backgroundColor: '#2563EB',
            color: '#FFFFFF',
            padding: '8px 14px',
            borderRadius: '999px',
            fontWeight: 'bold',
            fontSize: '13px',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.6)',
            border: '2px solid #93C5FD',
            whiteSpace: 'nowrap',
          }}
        >
          🏋️ {dragState.exerciseName}
        </div>
      )}

      {/* כרטיס עליון: בחירת תוכנית אימון (A, B, C, D...) + יעד לגרירת תרגילים */}
      <div style={styles.card}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '14px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '16px' }}>בחר תוכנית אימון:</h3>
            <span style={{ fontSize: '12px', color: '#9CA3AF' }}>
              אפשר לגרור תרגיל מלמטה ישירות לכרטיסי האימון כדי להעביר אותו
            </span>
          </div>

          <button
            onClick={() => setShowAddDayModal(true)}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: '1px solid #374151',
              backgroundColor: '#111827',
              color: '#E5E7EB',
              fontWeight: 'bold',
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            + הוסף אימון חדש
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '12px',
          }}
        >
          {currentUser.workoutDays.map((day) => {
            const isSelected = activeDay?.id === day.id;
            const isDropTarget =
              dragState?.isDragging &&
              hoveredTargetDayId === day.id &&
              dragState.fromDayId !== day.id;

            return (
              <div
                key={day.id}
                data-workout-day-id={day.id}
                onClick={() => selectWorkoutDay(day.id)}
                style={{
                  position: 'relative',
                  padding: '18px 12px',
                  borderRadius: '14px',
                  border: '2px solid',
                  borderColor: isDropTarget
                    ? '#10B981'
                    : isSelected
                    ? '#60A5FA'
                    : '#1F2937',
                  background: isDropTarget
                    ? 'rgba(16, 185, 129, 0.22)'
                    : isSelected
                    ? 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)'
                    : '#111827',
                  color: '#FFFFFF',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: isSelected
                    ? '0 8px 20px rgba(37, 99, 235, 0.35)'
                    : 'none',
                }}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteWorkoutDay(day);
                  }}
                  style={{
                    position: 'absolute',
                    top: '8px',
                    left: '8px',
                    width: '22px',
                    height: '22px',
                    borderRadius: '6px',
                    border: '1px solid rgba(239, 68, 68, 0.45)',
                    backgroundColor: 'rgba(127, 29, 29, 0.45)',
                    color: '#FCA5A5',
                    fontSize: '11px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  title="מחק תוכנית אימון"
                >
                  ✕
                </button>

                <div style={{ fontSize: '28px', fontWeight: 900, lineHeight: 1.1 }}>
                  {day.code}
                </div>
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: 'bold',
                    marginTop: '6px',
                    color: isSelected ? '#EFF6FF' : '#D1D5DB',
                  }}
                >
                  {isDropTarget ? `📥 שחרר להעברה ל-${day.code}` : day.title}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* כרטיס תחתון: רשימת התרגילים של האימון הנבחר */}
      {activeDay && (
        <div
          style={{
            ...styles.card,
            marginTop: '18px',
            border: '1px solid #2563EB',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
              marginBottom: '16px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    backgroundColor: '#2563EB',
                    color: '#FFFFFF',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 'bold',
                  }}
                >
                  אימון {activeDay.code}
                </span>

                {editingDayTitle ? (
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <input
                      value={dayTitleDraft}
                      onChange={(e) => setDayTitleDraft(e.target.value)}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '8px',
                        border: '1px solid #3B82F6',
                        backgroundColor: '#0F172A',
                        color: '#FFFFFF',
                        fontSize: '15px',
                        fontWeight: 'bold',
                      }}
                    />
                    <button
                      onClick={() => {
                        if (dayTitleDraft.trim()) {
                          updateCurrentUser((u) => ({
                            ...u,
                            workoutDays: u.workoutDays.map((d) =>
                              d.id === activeDay.id
                                ? { ...d, title: dayTitleDraft.trim() }
                                : d
                            ),
                          }));
                          showToast('שם האימון עודכן');
                        }
                        setEditingDayTitle(false);
                      }}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: '#10B981',
                        color: '#FFFFFF',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                      }}
                    >
                      שמור
                    </button>
                  </div>
                ) : (
                  <>
                    <h2 style={{ margin: 0, fontSize: '20px' }}>{activeDay.title}</h2>
                    <button
                      onClick={() => {
                        setDayTitleDraft(activeDay.title);
                        setEditingDayTitle(true);
                      }}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '8px',
                        border: '1px solid #374151',
                        backgroundColor: '#111827',
                        color: '#D1D5DB',
                        fontSize: '12px',
                        cursor: 'pointer',
                      }}
                    >
                      ✏️ ערוך שם
                    </button>
                  </>
                )}
              </div>

              <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '6px' }}>
                סוג אימון מזוהה להמלצות: {detectedCategory} • {dayExercises.length} תרגילים
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={openNewExerciseModal}
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#34D399',
                  color: '#064E3B',
                  fontWeight: 'bold',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                + הוסף תרגיל מותאם
              </button>

              <button
                onClick={() => setShowRecommendedModal(true)}
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#60A5FA',
                  color: '#0F172A',
                  fontWeight: 'bold',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                ✨ תרגילים מומלצים
              </button>
            </div>
          </div>

          {dayExercises.length === 0 ? (
            <div
              style={{
                padding: '28px',
                textAlign: 'center',
                borderRadius: '12px',
                border: '1px dashed #374151',
                color: '#9CA3AF',
                fontSize: '14px',
              }}
            >
              עדיין אין תרגילים באימון זה. לחץ על &quot;תרגילים מומלצים&quot; או גרור לכאן תרגיל מאימון אחר.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {dayExercises.map((ex) => {
                const isBeingDragged =
                  dragState?.isDragging && dragState.exerciseId === ex.id;

                return (
                  <div
                    key={ex.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      backgroundColor: ex.completedToday
                        ? 'rgba(16, 185, 129, 0.12)'
                        : '#111827',
                      border: '1px solid',
                      borderColor: ex.completedToday ? '#10B981' : '#1F2937',
                      opacity: isBeingDragged ? 0.45 : 1,
                    }}
                  >
                    {/* צד ימין: ידית גרירה + אייקון + פרטי תרגיל */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                      <div
                        onPointerDown={(e) => startExerciseDrag(e, ex)}
                        style={{
                          width: '32px',
                          height: '38px',
                          borderRadius: '8px',
                          backgroundColor: '#1F2937',
                          border: '1px solid #374151',
                          color: '#93C5FD',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'grab',
                          touchAction: 'none',
                          userSelect: 'none',
                          fontSize: '16px',
                          flexShrink: 0,
                        }}
                        title="גרור תרגיל זה לכרטיס אימון אחר (A / B / C / D)"
                      >
                        ⠿
                      </div>

                      <div
                        style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '10px',
                          backgroundColor: '#0F172A',
                          border: '1px solid #1E293B',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '22px',
                          flexShrink: 0,
                        }}
                      >
                        🏋️
                      </div>

                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontWeight: 'bold',
                              fontSize: '15px',
                              textDecoration: ex.completedToday ? 'line-through' : 'none',
                            }}
                          >
                            {ex.name}
                          </span>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '999px',
                              backgroundColor: '#1E293B',
                              color: '#93C5FD',
                              fontSize: '11px',
                              fontWeight: 'bold',
                            }}
                          >
                            {ex.muscleGroup}
                          </span>
                        </div>

                        <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '4px' }}>
                          {ex.sets} סטים × {ex.reps} חזרות • {ex.weight} ק״ג •{' '}
                          <span style={{ color: '#60A5FA' }}>
                            🕒 {formatRestLabel(ex.restSeconds)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* צד שמאל: כפתורי פעולה */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => toggleExerciseCompleted(ex)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: '1px solid',
                          borderColor: ex.completedToday ? '#10B981' : '#374151',
                          backgroundColor: ex.completedToday ? '#059669' : '#1F2937',
                          color: '#FFFFFF',
                          fontWeight: 'bold',
                          fontSize: '12px',
                          cursor: 'pointer',
                        }}
                      >
                        {ex.completedToday ? '✓ בוצע' : 'סמן'}
                      </button>

                      <button
                        onClick={() => setTransferExercise(ex)}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '8px',
                          border: '1px solid #2563EB',
                          backgroundColor: 'rgba(37, 99, 235, 0.15)',
                          color: '#93C5FD',
                          fontWeight: 'bold',
                          fontSize: '12px',
                          cursor: 'pointer',
                        }}
                      >
                        📋 שכפל / העבר
                      </button>

                      <button
                        onClick={() => openEditExerciseModal(ex)}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '8px',
                          border: '1px solid #3B82F6',
                          backgroundColor: '#1E293B',
                          color: '#E5E7EB',
                          fontWeight: 'bold',
                          fontSize: '12px',
                          cursor: 'pointer',
                        }}
                      >
                        ✏️ ערוך
                      </button>

                      <button
                        onClick={() => setExercisePendingDelete(ex)}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '8px',
                          border: '1px solid rgba(239, 68, 68, 0.4)',
                          backgroundColor: 'rgba(127, 29, 29, 0.25)',
                          color: '#FCA5A5',
                          fontSize: '14px',
                          cursor: 'pointer',
                        }}
                        title="מחק תרגיל"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* מודאל אישור מחיקת תרגיל */}
      {exercisePendingDelete && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            zIndex: 9998,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#111827',
              border: '1px solid #EF4444',
              borderRadius: '16px',
              padding: '20px',
              maxWidth: '380px',
              width: '100%',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>⚠️</div>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '18px' }}>
              האם אתה בטוח שברצונך למחוק את התרגיל?
            </h3>
            <p style={{ margin: '0 0 18px 0', fontSize: '14px', color: '#D1D5DB' }}>
              &quot;{exercisePendingDelete.name}&quot; יוסר מתוכנית האימון.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button
                onClick={confirmDeleteExercise}
                style={{
                  padding: '10px 18px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#EF4444',
                  color: '#FFFFFF',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                כן, מחק תרגיל
              </button>
              <button
                onClick={() => setExercisePendingDelete(null)}
                style={{
                  padding: '10px 18px',
                  borderRadius: '10px',
                  border: '1px solid #374151',
                  backgroundColor: '#1F2937',
                  color: '#E5E7EB',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                ביטול
              </button>
            </div>
          </div>
        </div>
      )}

      {/* מודאל הוספת תוכנית אימון חדשה */}
      {showAddDayModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            zIndex: 9998,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#111827',
              border: '1px solid #374151',
              borderRadius: '16px',
              padding: '20px',
              maxWidth: '380px',
              width: '100%',
            }}
          >
            <h3 style={{ margin: '0 0 12px 0' }}>+ הוסף תוכנית אימון חדשה</h3>
            <input
              value={newDayTitle}
              onChange={(e) => setNewDayTitle(e.target.value)}
              placeholder="לדוגמה: כתפיים ובטן / פול בודי"
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 12px',
                borderRadius: '10px',
                border: '1px solid #374151',
                backgroundColor: '#0F172A',
                color: '#FFFFFF',
                marginBottom: '14px',
              }}
            />
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowAddDayModal(false)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid #374151',
                  backgroundColor: '#1F2937',
                  color: '#E5E7EB',
                  cursor: 'pointer',
                }}
              >
                ביטול
              </button>
              <button
                onClick={handleAddWorkoutDay}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#2563EB',
                  color: '#FFFFFF',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                הוסף אימון
              </button>
            </div>
          </div>
        </div>
      )}

      {/* מודאל הוספת / עריכת תרגיל */}
      {showCustomExerciseModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            zIndex: 9998,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#111827',
              border: '1px solid #374151',
              borderRadius: '16px',
              padding: '20px',
              maxWidth: '420px',
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <h3 style={{ margin: 0 }}>
              {editingExerciseId ? '✏️ עריכת תרגיל' : '+ הוסף תרגיל מותאם'}
            </h3>

            <input
              value={exName}
              onChange={(e) => setExName(e.target.value)}
              placeholder="שם התרגיל"
              style={{
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #374151',
                backgroundColor: '#0F172A',
                color: '#FFFFFF',
              }}
            />

            <input
              value={exMuscle}
              onChange={(e) => setExMuscle(e.target.value)}
              placeholder="קבוצת שריר (לדוגמה: חזה / יד קדמית)"
              style={{
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #374151',
                backgroundColor: '#0F172A',
                color: '#FFFFFF',
              }}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <label style={{ fontSize: '12px', color: '#9CA3AF' }}>
                סטים:
                <input
                  type="number"
                  value={exSets}
                  onChange={(e) => setExSets(Number(e.target.value))}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    marginTop: '4px',
                    padding: '8px',
                    borderRadius: '8px',
                    border: '1px solid #374151',
                    backgroundColor: '#0F172A',
                    color: '#FFFFFF',
                  }}
                />
              </label>

              <label style={{ fontSize: '12px', color: '#9CA3AF' }}>
                חזרות:
                <input
                  type="number"
                  value={exReps}
                  onChange={(e) => setExReps(Number(e.target.value))}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    marginTop: '4px',
                    padding: '8px',
                    borderRadius: '8px',
                    border: '1px solid #374151',
                    backgroundColor: '#0F172A',
                    color: '#FFFFFF',
                  }}
                />
              </label>

              <label style={{ fontSize: '12px', color: '#9CA3AF' }}>
                משקל (ק״ג):
                <input
                  type="number"
                  value={exWeight}
                  onChange={(e) => setExWeight(Number(e.target.value))}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    marginTop: '4px',
                    padding: '8px',
                    borderRadius: '8px',
                    border: '1px solid #374151',
                    backgroundColor: '#0F172A',
                    color: '#FFFFFF',
                  }}
                />
              </label>

              <label style={{ fontSize: '12px', color: '#9CA3AF' }}>
                מנוחה (שניות):
                <input
                  type="number"
                  value={exRest}
                  onChange={(e) => setExRest(Number(e.target.value))}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    marginTop: '4px',
                    padding: '8px',
                    borderRadius: '8px',
                    border: '1px solid #374151',
                    backgroundColor: '#0F172A',
                    color: '#FFFFFF',
                  }}
                />
              </label>
            </div>

            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '6px' }}>
              <button
                onClick={() => setShowCustomExerciseModal(false)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid #374151',
                  backgroundColor: '#1F2937',
                  color: '#E5E7EB',
                  cursor: 'pointer',
                }}
              >
                ביטול
              </button>
              <button
                onClick={handleSaveExercise}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#10B981',
                  color: '#FFFFFF',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                שמור תרגיל
              </button>
            </div>
          </div>
        </div>
      )}

      {/* מודאל תרגילים מומלצים */}
      {showRecommendedModal && activeDay && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            zIndex: 9998,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#111827',
              border: '1px solid #3B82F6',
              borderRadius: '16px',
              padding: '20px',
              maxWidth: '480px',
              width: '100%',
              maxHeight: '80vh',
              overflowY: 'auto',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '12px',
              }}
            >
              <h3 style={{ margin: 0 }}>✨ תרגילים מומלצים לאימון {activeDay.code}</h3>
              <button
                onClick={() => setShowRecommendedModal(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#9CA3AF',
                  fontSize: '18px',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {recommendedList.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '12px',
                    borderRadius: '12px',
                    backgroundColor: '#0F172A',
                    border: '1px solid #1E293B',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{item.name}</div>
                    <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '3px' }}>
                      {item.muscleGroup} • {item.sets}×{item.reps} • {item.weight} ק״ג
                    </div>
                  </div>
                  <button
                    onClick={() => handleAddRecommendedExercise(item)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#2563EB',
                      color: '#FFFFFF',
                      fontWeight: 'bold',
                      fontSize: '12px',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    + הוסף
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* מודאל שכפול / העברת תרגיל */}
      {transferExercise && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            zIndex: 9998,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#111827',
              border: '1px solid #3B82F6',
              borderRadius: '16px',
              padding: '20px',
              maxWidth: '400px',
              width: '100%',
            }}
          >
            <h3 style={{ margin: '0 0 8px 0', fontSize: '17px' }}>
              📋 שכפל או העבר: {transferExercise.name}
            </h3>
            <p style={{ margin: '0 0 14px 0', fontSize: '12px', color: '#9CA3AF' }}>
              בחר לאיזה אימון לשכפל או להעביר (אפשר גם לגרור ישירות לכרטיסי A / B / C / D):
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {currentUser.workoutDays
                .filter((d) => d.id !== transferExercise.dayId)
                .map((d) => (
                  <div
                    key={d.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px',
                      borderRadius: '10px',
                      backgroundColor: '#0F172A',
                      border: '1px solid #1E293B',
                    }}
                  >
                    <span style={{ fontWeight: 'bold', fontSize: '13px' }}>
                      {d.code} — {d.title}
                    </span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        onClick={() => duplicateExerciseToWorkoutDay(transferExercise, d.id)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '6px',
                          border: '1px solid #3B82F6',
                          backgroundColor: '#1E293B',
                          color: '#93C5FD',
                          fontSize: '12px',
                          cursor: 'pointer',
                        }}
                      >
                        שכפל
                      </button>
                      <button
                        onClick={() => {
                          moveExerciseToWorkoutDay(transferExercise.id, d.id);
                          setTransferExercise(null);
                        }}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '6px',
                          border: 'none',
                          backgroundColor: '#2563EB',
                          color: '#FFFFFF',
                          fontWeight: 'bold',
                          fontSize: '12px',
                          cursor: 'pointer',
                        }}
                      >
                        העבר
                      </button>
                    </div>
                  </div>
                ))}
            </div>

            <button
              onClick={() => setTransferExercise(null)}
              style={{
                marginTop: '14px',
                width: '100%',
                padding: '8px',
                borderRadius: '8px',
                border: '1px solid #374151',
                backgroundColor: '#1F2937',
                color: '#E5E7EB',
                cursor: 'pointer',
              }}
            >
              סגור
            </button>
          </div>
        </div>
      )}
    </div>
  );
};