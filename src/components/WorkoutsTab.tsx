import React, { useEffect, useRef, useState } from 'react';
import type {
  ExerciseLog,
  PointerDragInfo,
  PresetExercise,
  TimeUnit,
  UserProfile,
  WorkoutDay,
} from '../types/workout';
import {
  EXERCISES_BY_CATEGORY,
  detectCategoryForWorkoutDay,
  findPresetInfoByName,
} from '../data/presets';
import {
  formatDurationHebrew,
  formatTimeMMSS,
  playTimerBeep,
  resolveScheduleForDate,
  secondsToUnitValue,
  unitValueToSeconds,
} from '../utils/helpers';
import { ExerciseIllustration } from './ExerciseIllustration';
import { styles } from '../styles/appStyles';

interface WorkoutsTabProps {
  currentUser: UserProfile;
  selectedDayId: string;
  setSelectedDayId: (id: string) => void;
  updateCurrentUser: (updater: (user: UserProfile) => UserProfile) => void;
  onOpenCalendarTab: () => void;
  showToast: (msg: string) => void;
}

export const WorkoutsTab: React.FC<WorkoutsTabProps> = ({
  currentUser,
  selectedDayId,
  setSelectedDayId,
  updateCurrentUser,
  onOpenCalendarTab,
  showToast,
}) => {
  // ניהול ימי אימון (הוספה ועריכת כותרת)
  const [showAddDayForm, setShowAddDayForm] = useState(false);
  const [newDayCode, setNewDayCode] = useState('');
  const [newDayTitle, setNewDayTitle] = useState('');
  const [editingHeaderDayId, setEditingHeaderDayId] = useState<string | null>(null);
  const [editHeaderCode, setEditHeaderCode] = useState('');
  const [editHeaderTitle, setEditHeaderTitle] = useState('');

  // טופס הוספת תרגיל חדש (כולל בחירת שניות/דקות/שעות - דרישה 4)
  const [showAddExerciseForm, setShowAddExerciseForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newMuscleGroup, setNewMuscleGroup] = useState('חזה');
  const [newSets, setNewSets] = useState(3);
  const [newReps, setNewReps] = useState(10);
  const [newWeight, setNewWeight] = useState(20);
  const [newTimeValue, setNewTimeValue] = useState(60);
  const [newTimeUnit, setNewTimeUnit] = useState<TimeUnit>('seconds');
  const [newDescription, setNewDescription] = useState('');

  // עריכה מהירה של תרגיל קיים (כולל בחירת שניות/דקות/שעות - דרישה 4)
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editMuscleGroup, setEditMuscleGroup] = useState('חזה');
  const [editSets, setEditSets] = useState(3);
  const [editReps, setEditReps] = useState(10);
  const [editWeight, setEditWeight] = useState(20);
  const [editTimeValue, setEditTimeValue] = useState(60);
  const [editTimeUnit, setEditTimeUnit] = useState<TimeUnit>('seconds');
  const [editDescription, setEditDescription] = useState('');

  // מודאל שכפול / העברה מרובה בלחיצה אחת (דרישות 1 + 2)
  const [transferExercise, setTransferExercise] = useState<ExerciseLog | null>(null);
  const [transferMode, setTransferMode] = useState<'duplicate' | 'move'>('duplicate');
  const [selectedTargetDayIds, setSelectedTargetDayIds] = useState<string[]>([]);

  // מודאל תרגילים מומלצים (דרישות 3 + 5 + 6)
  const [showRecommendedModal, setShowRecommendedModal] = useState(false);
  const [recCategory, setRecCategory] = useState<string>('חזה');
  const [takenRecommendedNames, setTakenRecommendedNames] = useState<string[]>([]);
  const [autoMatchWorkoutType, setAutoMatchWorkoutType] = useState<boolean>(true);

  // מסך פרטי תרגיל + טיימר מנוחה/ביצוע
  const [focusedExerciseId, setFocusedExerciseId] = useState<string | null>(null);
  const [timerInitialSec, setTimerInitialSec] = useState<number>(60);
  const [timerRemainingSec, setTimerRemainingSec] = useState<number>(60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [customTimerVal, setCustomTimerVal] = useState<number>(60);
  const [customTimerUnit, setCustomTimerUnit] = useState<TimeUnit>('seconds');

  // גרירה לשינוי סדר תרגילים
  const [dragInfo, setDragInfo] = useState<PointerDragInfo | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerRemainingSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playTimerBeep();
          showToast('הטיימר הסתיים!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const activeDay =
    currentUser.workoutDays.find((d) => d.id === selectedDayId) || currentUser.workoutDays[0];
  const activeDayId = activeDay ? activeDay.id : 'day-a';
  const dayExercises = currentUser.workouts.filter((w) => w.dayId === activeDayId);
  const autoDetectedCategory = detectCategoryForWorkoutDay(activeDay, dayExercises);

  // בדיקת אימון מתוכנן להיום מלוח השנה
  const todaySchedule = resolveScheduleForDate(new Date(), currentUser);
  const todayScheduledDays = currentUser.workoutDays.filter((d) =>
    todaySchedule.dayIds.includes(d.id)
  );

  // פתיחת תרגילים מומלצים אוטומטית על סוג האימון הפעיל (דרישה 3)
  const handleOpenRecommended = () => {
    const detected = detectCategoryForWorkoutDay(activeDay, dayExercises);
    setRecCategory(detected);
    setTakenRecommendedNames([]);
    setAutoMatchWorkoutType(true);
    setShowRecommendedModal(true);
  };

  // הוספת תרגיל מומלץ + החלפה אוטומטית + התאמת סוג אוטומטית (דרישות 5 + 6)
  const handleAddRecommendedPreset = (preset: PresetExercise) => {
    const assignedMuscleGroup = autoMatchWorkoutType ? autoDetectedCategory : recCategory;
    const created: ExerciseLog = {
      id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dayId: activeDayId,
      name: preset.name,
      muscleGroup: assignedMuscleGroup,
      visualType: preset.visualType,
      description: preset.description,
      sets: 3,
      reps: 10,
      weight: 0,
      restSeconds: preset.defaultSeconds,
      videoUrl: preset.videoUrl,
      completedToday: false,
      date: new Date().toLocaleDateString('he-IL'),
    };

    updateCurrentUser((u) => ({
      ...u,
      workouts: [...u.workouts, created],
    }));

    setTakenRecommendedNames((prev) => [...prev, preset.name]);
    showToast(`נוסף "${preset.name}" (${assignedMuscleGroup}) והוחלף בהמלצה חדשה!`);
  };

  // פתיחת מודאל שכפול / העברה (דרישות 1 + 2)
  const openTransferModal = (e: React.MouseEvent, exercise: ExerciseLog) => {
    e.stopPropagation();
    setTransferExercise(exercise);
    setTransferMode('duplicate');
    const otherIds = currentUser.workoutDays
      .filter((d) => d.id !== exercise.dayId)
      .map((d) => d.id);
    setSelectedTargetDayIds(otherIds.length > 0 ? [otherIds[0]] : []);
  };

  const toggleTargetDay = (dayId: string) => {
    setSelectedTargetDayIds((prev) =>
      prev.includes(dayId) ? prev.filter((id) => id !== dayId) : [...prev, dayId]
    );
  };

  const handleConfirmTransfer = () => {
    if (!transferExercise || selectedTargetDayIds.length === 0) return;

    updateCurrentUser((u) => {
      const copies: ExerciseLog[] = selectedTargetDayIds.map((targetDayId, index) => ({
        ...transferExercise,
        id: `ex-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
        dayId: targetDayId,
        completedToday: false,
        date: new Date().toLocaleDateString('he-IL'),
      }));

      const baseList =
        transferMode === 'move'
          ? u.workouts.filter((w) => w.id !== transferExercise.id)
          : u.workouts;

      return {
        ...u,
        workouts: [...baseList, ...copies],
      };
    });

    const targetCodes = currentUser.workoutDays
      .filter((d) => selectedTargetDayIds.includes(d.id))
      .map((d) => d.code)
      .join(', ');

    if (transferMode === 'move') {
      showToast(`התרגיל הועבר לאימונים (${targetCodes}) והוסר מאימון המקור`);
    } else {
      showToast(`התרגיל שוכפל בבת אחת ל-${selectedTargetDayIds.length} אימונים (${targetCodes})`);
    }
    setTransferExercise(null);
  };

  // הוספת תרגיל חדש ידנית
  const openCreateExerciseForm = () => {
    setNewName('');
    setNewMuscleGroup(autoDetectedCategory);
    setNewSets(3);
    setNewReps(10);
    setNewWeight(20);
    setNewTimeValue(60);
    setNewTimeUnit('seconds');
    setNewDescription('');
    setShowAddExerciseForm((prev) => !prev);
  };

  const handleCreateExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const preset = findPresetInfoByName(newName.trim());
    const totalSeconds = unitValueToSeconds(newTimeValue, newTimeUnit);

    const created: ExerciseLog = {
      id: `ex-${Date.now()}`,
      dayId: activeDayId,
      name: newName.trim(),
      muscleGroup: newMuscleGroup,
      visualType: preset?.visualType || 'bench-press',
      description: newDescription.trim() || preset?.description || '',
      sets: newSets,
      reps: newReps,
      weight: newWeight,
      restSeconds: totalSeconds,
      videoUrl:
        preset?.videoUrl ||
        `https://www.youtube.com/results?search_query=${encodeURIComponent(newName.trim())}`,
      completedToday: false,
      date: new Date().toLocaleDateString('he-IL'),
    };

    updateCurrentUser((u) => ({
      ...u,
      workouts: [...u.workouts, created],
    }));

    setShowAddExerciseForm(false);
    showToast('תרגיל חדש נוסף לאימון!');
  };

  // עריכת תרגיל קיים
  const startEditingExercise = (e: React.MouseEvent, ex: ExerciseLog) => {
    e.stopPropagation();
    setEditingExerciseId(ex.id);
    setEditName(ex.name);
    setEditMuscleGroup(ex.muscleGroup || autoDetectedCategory);
    setEditSets(ex.sets);
    setEditReps(ex.reps);
    setEditWeight(ex.weight);
    const parsedTime = secondsToUnitValue(ex.restSeconds ?? 60);
    setEditTimeValue(parsedTime.value);
    setEditTimeUnit(parsedTime.unit);
    setEditDescription(ex.description || '');
  };

  const saveEditedExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExerciseId || !editName.trim()) return;
    const totalSeconds = unitValueToSeconds(editTimeValue, editTimeUnit);

    updateCurrentUser((u) => ({
      ...u,
      workouts: u.workouts.map((w) =>
        w.id === editingExerciseId
          ? {
              ...w,
              name: editName.trim(),
              muscleGroup: editMuscleGroup,
              sets: editSets,
              reps: editReps,
              weight: editWeight,
              restSeconds: totalSeconds,
              description: editDescription.trim(),
            }
          : w
      ),
    }));

    setEditingExerciseId(null);
    showToast('התרגיל עודכן בהצלחה');
  };

  const toggleExerciseDone = (ex: ExerciseLog) => {
    const nextDone = !ex.completedToday;
    updateCurrentUser((u) => ({
      ...u,
      strengthXp: Math.max(0, u.strengthXp + (nextDone ? 15 : -15)),
      workouts: u.workouts.map((w) => (w.id === ex.id ? { ...w, completedToday: nextDone } : w)),
    }));
    if (nextDone) showToast('+15 Strength XP!');
  };

  const deleteExercise = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    updateCurrentUser((u) => ({
      ...u,
      workouts: u.workouts.filter((w) => w.id !== id),
    }));
    if (focusedExerciseId === id) setFocusedExerciseId(null);
    showToast('התרגיל נמחק');
  };

  // יצירה / מחיקה / עריכה של יום אימון
  const handleAddWorkoutDay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDayCode.trim() || !newDayTitle.trim()) return;
    const created: WorkoutDay = {
      id: `day-${Date.now()}`,
      code: newDayCode.trim().toUpperCase(),
      title: newDayTitle.trim(),
    };
    updateCurrentUser((u) => ({
      ...u,
      workoutDays: [...u.workoutDays, created],
    }));
    setSelectedDayId(created.id);
    setNewDayCode('');
    setNewDayTitle('');
    setShowAddDayForm(false);
    showToast(`אימון ${created.code} נוסף בהצלחה`);
  };

  const handleDeleteWorkoutDay = (e: React.MouseEvent, dayId: string) => {
    e.stopPropagation();
    if (currentUser.workoutDays.length <= 1) {
      showToast('חייב להישאר לפחות אימון אחד');
      return;
    }
    const remaining = currentUser.workoutDays.filter((d) => d.id !== dayId);
    updateCurrentUser((u) => ({
      ...u,
      workoutDays: remaining,
      workouts: u.workouts.filter((w) => w.dayId !== dayId),
    }));
    if (selectedDayId === dayId) {
      setSelectedDayId(remaining[0].id);
    }
    showToast('האימון נמחק');
  };

  // גרירה לשינוי סדר תרגילים
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragInfo) return;
    setDragInfo({ ...dragInfo, currentX: e.clientX, currentY: e.clientY });
  };

  const handlePointerUp = () => {
    if (!dragInfo) return;
    const draggedId = dragInfo.exerciseId;
    const dropY = dragInfo.currentY;

    let targetId: string | null = null;
    for (const ex of dayExercises) {
      if (ex.id === draggedId) continue;
      const el = cardRefs.current[ex.id];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (dropY >= rect.top && dropY <= rect.bottom) {
        targetId = ex.id;
        break;
      }
    }

    if (targetId) {
      updateCurrentUser((u) => {
        const list = [...u.workouts];
        const fromIdx = list.findIndex((w) => w.id === draggedId);
        const toIdx = list.findIndex((w) => w.id === targetId);
        if (fromIdx !== -1 && toIdx !== -1) {
          const [moved] = list.splice(fromIdx, 1);
          list.splice(toIdx, 0, moved);
        }
        return { ...u, workouts: list };
      });
    }
    setDragInfo(null);
  };

  // מסך פוקוס לתרגיל בודד (כולל טיימר מנוחה/ביצוע מלא)
  const focusedExercise = currentUser.workouts.find((w) => w.id === focusedExerciseId) || null;

  if (focusedExercise) {
    const progressPct =
      timerInitialSec > 0 ? Math.min(100, (timerRemainingSec / timerInitialSec) * 100) : 0;

    return (
      <div style={styles.detailScreenCard}>
        <div style={styles.detailTopBar}>
          <button
            onClick={() => {
              setTimerRunning(false);
              setFocusedExerciseId(null);
            }}
            style={styles.backToWorkoutBtn}
          >
            → חזרה לאימון
          </button>

          <button
            onClick={() => toggleExerciseDone(focusedExercise)}
            style={
              focusedExercise.completedToday ? styles.detailDoneBtnActive : styles.detailDoneBtn
            }
          >
            {focusedExercise.completedToday ? '✅ בוצע היום (+15 XP)' : '⬜ סמן תרגיל כבוצע'}
          </button>
        </div>

        <div style={styles.detailHeaderBlock}>
          <span style={styles.muscleBadge}>{focusedExercise.muscleGroup}</span>
          <h2 style={{ margin: '8px 0 4px 0', fontSize: '24px' }}>{focusedExercise.name}</h2>
          <div style={{ fontSize: '15px', color: '#93C5FD', fontWeight: 'bold' }}>
            {focusedExercise.sets} סטים × {focusedExercise.reps} חזרות • {focusedExercise.weight} ק״ג •
            זמן: {formatDurationHebrew(focusedExercise.restSeconds ?? 60)}
          </div>
        </div>

        <div style={styles.detailMediaGrid}>
          <div style={styles.detailVisualBox}>
            <ExerciseIllustration type={focusedExercise.visualType} width={180} height={140} />
          </div>

          <div style={styles.detailInfoBox}>
            <p style={{ margin: '0 0 14px 0', fontSize: '14px', lineHeight: 1.6, color: '#E5E7EB' }}>
              {focusedExercise.description || 'הקפד על טכניקה מבוקרת ונשימה סדירה לאורך כל הסט.'}
            </p>
            {focusedExercise.videoUrl && (
              <div>
                <a
                  href={focusedExercise.videoUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={styles.detailVideoBtn}
                >
                  ▶ צפה בהדגמת טכניקה ב-YouTube
                </a>
              </div>
            )}
          </div>
        </div>

        {/* טיימר מנוחה / משך ביצוע */}
        <div style={styles.detailTimerBox}>
          <div style={styles.timerTopRow}>
            <div>
              <span style={styles.timerBadge}>⏱ טיימר מנוחה / משך תרגיל</span>
              <div style={styles.timerDisplay}>{formatTimeMMSS(timerRemainingSec)}</div>
            </div>

            <div style={styles.timerControlsColumn}>
              <div style={styles.timerPresetsRow}>
                {[
                  { label: '45 שנ׳', sec: 45 },
                  { label: '60 שנ׳', sec: 60 },
                  { label: '90 שנ׳', sec: 90 },
                  { label: '2 דק׳', sec: 120 },
                ].map((p) => (
                  <button
                    key={p.sec}
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerInitialSec(p.sec);
                      setTimerRemainingSec(p.sec);
                    }}
                    style={styles.timerPresetBtn}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* התאמת זמן אישית בשניות / דקות / שעות */}
              <div style={styles.timerCustomInputRow}>
                <input
                  type="number"
                  min={1}
                  value={customTimerVal}
                  onChange={(e) => setCustomTimerVal(Number(e.target.value))}
                  style={{ ...styles.input, width: '74px', padding: '6px 8px' }}
                />
                <select
                  value={customTimerUnit}
                  onChange={(e) => setCustomTimerUnit(e.target.value as TimeUnit)}
                  style={{ ...styles.select, width: '92px', padding: '6px 8px' }}
                >
                  <option value="seconds">שניות</option>
                  <option value="minutes">דקות</option>
                  <option value="hours">שעות</option>
                </select>
                <button
                  onClick={() => {
                    const sec = Math.max(1, unitValueToSeconds(customTimerVal, customTimerUnit));
                    setTimerRunning(false);
                    setTimerInitialSec(sec);
                    setTimerRemainingSec(sec);
                  }}
                  style={styles.timerPresetBtn}
                >
                  הגדר
                </button>
              </div>

              <div style={styles.timerActionBtns}>
                {!timerRunning ? (
                  <button onClick={() => setTimerRunning(true)} style={styles.timerStartBtn}>
                    ▶ התחל
                  </button>
                ) : (
                  <button onClick={() => setTimerRunning(false)} style={styles.timerPauseBtn}>
                    ⏸ השהה
                  </button>
                )}
                <button
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerRemainingSec(timerInitialSec);
                  }}
                  style={styles.timerResetBtn}
                >
                  ↺ אפס
                </button>
              </div>
            </div>
          </div>

          <div style={styles.timerProgressTrack}>
            <div
              style={{
                ...styles.timerProgressFill,
                width: `${progressPct}%`,
                backgroundColor: timerRemainingSec <= 10 ? '#EF4444' : '#10B981',
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  // סינון מאגר המומלצים (מציג 4 זמינים ומחליף אוטומטית ברגע שלוקחים אחד - דרישה 5)
  const existingDayNames = new Set(dayExercises.map((w) => w.name));
  const takenSet = new Set(takenRecommendedNames);
  const categoryPool = EXERCISES_BY_CATEGORY[recCategory] || [];
  const availableRecommended = categoryPool.filter(
    (item) => !existingDayNames.has(item.name) && !takenSet.has(item.name)
  );
  const visibleRecommended = availableRecommended.slice(0, 4);

  return (
    <div onPointerMove={handlePointerMove} onPointerUp={handlePointerUp}>
      {/* באנר סנכרון מול לוח השנה להיום */}
      <div style={styles.todaySyncBanner}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span style={styles.todaySyncTag}>📅 לו״ז להיום</span>
          {todayScheduledDays.length === 0 ? (
            <span style={{ fontSize: '13px', color: '#CBD5E1' }}>היום מוגדר כיום מנוחה בלוח השנה</span>
          ) : (
            <span style={{ fontSize: '13px', fontWeight: 'bold' }}>
              מתוכנן להיום:{' '}
              {todayScheduledDays.map((d) => `אימון ${d.code} (${d.title})`).join(' + ')}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {todayScheduledDays.length > 0 &&
            !todayScheduledDays.some((d) => d.id === activeDayId) && (
              <button
                onClick={() => setSelectedDayId(todayScheduledDays[0].id)}
                style={styles.syncSwitchBtn}
              >
                עבור לאימון של היום ({todayScheduledDays[0].code})
              </button>
            )}
          <button onClick={onOpenCalendarTab} style={styles.openCalMiniBtn}>
            פתח לוח שנה
          </button>
        </div>
      </div>

      {/* כרטיסיות בחירת אימון (A / B / C / D...) */}
      <div style={styles.abcWrapper}>
        <div style={styles.abcTopRow}>
          <span style={{ fontSize: '15px', fontWeight: 'bold', color: '#E5E7EB' }}>
            בחר תוכנית אימון:
          </span>
          <button
            onClick={() => setShowAddDayForm((prev) => !prev)}
            style={styles.addDayToggleBtn}
          >
            {showAddDayForm ? '✕ סגור' : '+ הוסף אימון חדש'}
          </button>
        </div>

        <div style={styles.bigLettersRow}>
          {currentUser.workoutDays.map((day) => {
            const isActive = day.id === activeDayId;
            return (
              <div
                key={day.id}
                onClick={() => setSelectedDayId(day.id)}
                style={isActive ? styles.bigLetterCardActive : styles.bigLetterCard}
              >
                {currentUser.workoutDays.length > 1 && (
                  <button
                    onClick={(e) => handleDeleteWorkoutDay(e, day.id)}
                    style={styles.cardDeleteCornerBtn}
                    title="מחק אימון"
                  >
                    ✕
                  </button>
                )}
                <div style={isActive ? styles.bigLetterTextActive : styles.bigLetterText}>
                  {day.code}
                </div>
                <div style={{ fontSize: '13px', fontWeight: 'bold', textAlign: 'center' }}>
                  {day.title}
                </div>
              </div>
            );
          })}
        </div>

        {showAddDayForm && (
          <form onSubmit={handleAddWorkoutDay} style={styles.addDayForm}>
            <input
              type="text"
              maxLength={4}
              placeholder="קוד (למשל E)"
              value={newDayCode}
              onChange={(e) => setNewDayCode(e.target.value)}
              style={{ ...styles.input, maxWidth: '130px' }}
              required
            />
            <input
              type="text"
              placeholder="סוג האימון (למשל כתפיים ובטן)"
              value={newDayTitle}
              onChange={(e) => setNewDayTitle(e.target.value)}
              style={{ ...styles.input, flex: 1, minWidth: '180px' }}
              required
            />
            <button type="submit" style={styles.primaryBtn}>
              צור אימון
            </button>
          </form>
        )}
      </div>

      {/* כרטיס האימון הפעיל ורשימת התרגילים */}
      {activeDay && (
        <div style={styles.todayWorkoutCard}>
          <div style={styles.todayHeader}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={styles.activeDayPill}>אימון {activeDay.code}</span>
                {editingHeaderDayId === activeDay.id ? (
                  <div style={styles.headerEditForm}>
                    <input
                      type="text"
                      maxLength={4}
                      value={editHeaderCode}
                      onChange={(e) => setEditHeaderCode(e.target.value)}
                      style={{ ...styles.input, width: '65px', padding: '5px 8px' }}
                    />
                    <input
                      type="text"
                      value={editHeaderTitle}
                      onChange={(e) => setEditHeaderTitle(e.target.value)}
                      style={{ ...styles.input, width: '200px', padding: '5px 8px' }}
                    />
                    <button
                      onClick={() => {
                        if (!editHeaderCode.trim() || !editHeaderTitle.trim()) return;
                        updateCurrentUser((u) => ({
                          ...u,
                          workoutDays: u.workoutDays.map((d) =>
                            d.id === activeDay.id
                              ? {
                                  ...d,
                                  code: editHeaderCode.trim().toUpperCase(),
                                  title: editHeaderTitle.trim(),
                                }
                              : d
                          ),
                        }));
                        setEditingHeaderDayId(null);
                        showToast('שם האימון עודכן');
                      }}
                      style={styles.smallSaveBtn}
                    >
                      שמור
                    </button>
                    <button
                      onClick={() => setEditingHeaderDayId(null)}
                      style={styles.smallCancelBtn}
                    >
                      ביטול
                    </button>
                  </div>
                ) : (
                  <>
                    <h2 style={{ margin: 0, fontSize: '21px' }}>{activeDay.title}</h2>
                    <button
                      onClick={() => {
                        setEditingHeaderDayId(activeDay.id);
                        setEditHeaderCode(activeDay.code);
                        setEditHeaderTitle(activeDay.title);
                      }}
                      style={styles.editDayHeaderBtn}
                    >
                      ✏️ ערוך שם
                    </button>
                  </>
                )}
              </div>
              <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '6px' }}>
                סוג אימון מזוהה להמלצות: <strong style={{ color: '#93C5FD' }}>{autoDetectedCategory}</strong> •{' '}
                {dayExercises.length} תרגילים
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button onClick={handleOpenRecommended} style={styles.openModalCatalogBtn}>
                ✨ תרגילים מומלצים
              </button>
              <button onClick={openCreateExerciseForm} style={styles.primaryBtn}>
                {showAddExerciseForm ? '✕ סגור טופס' : '+ הוסף תרגיל מותאם'}
              </button>
            </div>
          </div>

          {/* טופס הוספת תרגיל חדש עם בחירת שניות / דקות / שעות */}
          {showAddExerciseForm && (
            <form onSubmit={handleCreateExercise} style={styles.inlineEditExerciseForm}>
              <div style={{ fontSize: '15px', fontWeight: 'bold', color: '#93C5FD' }}>
                הוספת תרגיל חדש לאימון {activeDay.code}
              </div>

              <div style={styles.rowTwo}>
                <div>
                  <label style={styles.label}>שם התרגיל</label>
                  <input
                    type="text"
                    required
                    placeholder="לדוגמה: לחיצת חזה במוט"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    style={styles.input}
                  />
                </div>
                <div>
                  <label style={styles.label}>סוג / קבוצת שריר</label>
                  <select
                    value={newMuscleGroup}
                    onChange={(e) => setNewMuscleGroup(e.target.value)}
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
                    value={newSets}
                    onChange={(e) => setNewSets(Number(e.target.value))}
                    style={styles.input}
                  />
                </div>
                <div>
                  <label style={styles.label}>חזרות</label>
                  <input
                    type="number"
                    min={1}
                    value={newReps}
                    onChange={(e) => setNewReps(Number(e.target.value))}
                    style={styles.input}
                  />
                </div>
                <div>
                  <label style={styles.label}>משקל (ק״ג)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={newWeight}
                    onChange={(e) => setNewWeight(Number(e.target.value))}
                    style={styles.input}
                  />
                </div>
                <div>
                  <label style={styles.label}>זמן ויחידה</label>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={newTimeValue}
                      onChange={(e) => setNewTimeValue(Number(e.target.value))}
                      style={{ ...styles.input, width: '70px' }}
                    />
                    <select
                      value={newTimeUnit}
                      onChange={(e) => setNewTimeUnit(e.target.value as TimeUnit)}
                      style={styles.select}
                    >
                      <option value="seconds">שניות</option>
                      <option value="minutes">דקות</option>
                      <option value="hours">שעות</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label style={styles.label}>הערות טכניקה (אופציונלי)</label>
                <input
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  style={styles.input}
                />
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="submit" style={styles.smallSaveBtn}>
                  שמור והוסף לאימון
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddExerciseForm(false)}
                  style={styles.smallCancelBtn}
                >
                  ביטול
                </button>
              </div>
            </form>
          )}

          {/* רשימת התרגילים באימון */}
          {dayExercises.length === 0 ? (
            <div style={styles.emptyText}>
              אין עדיין תרגילים באימון {activeDay.code}. לחץ על <strong>"✨ תרגילים מומלצים"</strong> כדי
              להוסיף תרגילים מתאימים אוטומטית!
            </div>
          ) : (
            <div style={styles.list}>
              {dayExercises.map((ex) => {
                if (editingExerciseId === ex.id) {
                  return (
                    <form key={ex.id} onSubmit={saveEditedExercise} style={styles.inlineEditExerciseForm}>
                      <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#93C5FD' }}>
                        עריכת תרגיל: {ex.name}
                      </div>

                      <div style={styles.rowTwo}>
                        <div>
                          <label style={styles.label}>שם התרגיל</label>
                          <input
                            type="text"
                            required
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            style={styles.input}
                          />
                        </div>
                        <div>
                          <label style={styles.label}>סוג / קבוצת שריר</label>
                          <select
                            value={editMuscleGroup}
                            onChange={(e) => setEditMuscleGroup(e.target.value)}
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
                            value={editSets}
                            onChange={(e) => setEditSets(Number(e.target.value))}
                            style={styles.input}
                          />
                        </div>
                        <div>
                          <label style={styles.label}>חזרות</label>
                          <input
                            type="number"
                            min={1}
                            value={editReps}
                            onChange={(e) => setEditReps(Number(e.target.value))}
                            style={styles.input}
                          />
                        </div>
                        <div>
                          <label style={styles.label}>משקל (ק״ג)</label>
                          <input
                            type="number"
                            min={0}
                            step={0.5}
                            value={editWeight}
                            onChange={(e) => setEditWeight(Number(e.target.value))}
                            style={styles.input}
                          />
                        </div>
                        <div>
                          <label style={styles.label}>זמן ויחידה</label>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <input
                              type="number"
                              min={0}
                              step={0.5}
                              value={editTimeValue}
                              onChange={(e) => setEditTimeValue(Number(e.target.value))}
                              style={{ ...styles.input, width: '70px' }}
                            />
                            <select
                              value={editTimeUnit}
                              onChange={(e) => setEditTimeUnit(e.target.value as TimeUnit)}
                              style={styles.select}
                            >
                              <option value="seconds">שניות</option>
                              <option value="minutes">דקות</option>
                              <option value="hours">שעות</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label style={styles.label}>תיאור / הערות</label>
                        <input
                          type="text"
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          style={styles.input}
                        />
                      </div>

                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button type="submit" style={styles.smallSaveBtn}>
                          שמור שינויים
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingExerciseId(null)}
                          style={styles.smallCancelBtn}
                        >
                          ביטול
                        </button>
                      </div>
                    </form>
                  );
                }

                const isDragged = dragInfo?.exerciseId === ex.id;
                return (
                  <div
                    key={ex.id}
                    ref={(el) => {
                      cardRefs.current[ex.id] = el;
                    }}
                    onClick={() => {
                      const sec = ex.restSeconds ?? 60;
                      setTimerRunning(false);
                      setTimerInitialSec(sec);
                      setTimerRemainingSec(sec);
                      setFocusedExerciseId(ex.id);
                    }}
                    style={{
                      ...styles.exerciseCardClickable,
                      backgroundColor: ex.completedToday ? 'rgba(16, 185, 129, 0.14)' : '#111827',
                      borderColor: ex.completedToday ? '#10B981' : '#374151',
                      opacity: isDragged ? 0.6 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                      <span
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setDragInfo({ exerciseId: ex.id, currentX: e.clientX, currentY: e.clientY });
                        }}
                        onClick={(e) => e.stopPropagation()}
                        style={styles.dragHandleGrip}
                        title="גרור לשינוי סדר"
                      >
                        ⋮⋮
                      </span>

                      <ExerciseIllustration type={ex.visualType} />

                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 'bold', fontSize: '15px' }}>{ex.name}</span>
                          <span style={styles.muscleBadge}>{ex.muscleGroup}</span>
                        </div>
                        <div style={{ fontSize: '13px', color: '#D1D5DB', marginTop: '4px' }}>
                          {ex.sets} סטים × {ex.reps} חזרות • {ex.weight} ק״ג •{' '}
                          <span style={{ color: '#93C5FD' }}>
                            ⏱ {formatDurationHebrew(ex.restSeconds ?? 60)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}
                    >
                      <button
                        onClick={() => toggleExerciseDone(ex)}
                        style={{
                          ...styles.editRowBtn,
                          backgroundColor: ex.completedToday ? '#10B981' : '#1E293B',
                          color: ex.completedToday ? '#064E3B' : '#E5E7EB',
                          borderColor: ex.completedToday ? '#34D399' : '#4B5563',
                        }}
                      >
                        {ex.completedToday ? '✓ בוצע' : 'סמן'}
                      </button>

                      <button
                        onClick={(e) => openTransferModal(e, ex)}
                        style={styles.duplicateRowBtn}
                      >
                        📋 שכפל / העבר
                      </button>

                      <button
                        onClick={(e) => startEditingExercise(e, ex)}
                        style={styles.editRowBtn}
                      >
                        ✏️ ערוך
                      </button>

                      <button
                        onClick={(e) => deleteExercise(e, ex.id)}
                        style={styles.deleteBtn}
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

      {/* מודאל 1: שכפול מרובה בלחיצה אחת או העברה (דרישות 1 + 2) */}
      {transferExercise && (
        <div style={styles.modalBackdrop} onClick={() => setTransferExercise(null)}>
          <div style={styles.transferModalBox} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px' }}>שכפול או העברת תרגיל</h3>
                <div style={{ fontSize: '13px', color: '#9CA3AF', marginTop: '4px' }}>
                  {transferExercise.name}
                </div>
              </div>
              <button onClick={() => setTransferExercise(null)} style={styles.modalCloseBtn}>
                ✕
              </button>
            </div>

            <div style={styles.modeSwitchRow}>
              <button
                type="button"
                onClick={() => setTransferMode('duplicate')}
                style={
                  transferMode === 'duplicate'
                    ? styles.modeSwitchBtnDupActive
                    : styles.modeSwitchBtn
                }
              >
                📋 שכפול (השאר כאן)
              </button>
              <button
                type="button"
                onClick={() => setTransferMode('move')}
                style={
                  transferMode === 'move' ? styles.modeSwitchBtnMoveActive : styles.modeSwitchBtn
                }
              >
                🚚 העברה (מחק מכאן)
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '8px',
              }}
            >
              <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#E5E7EB' }}>
                בחר אימוני יעד (можно לסמן כמה במקביל):
              </span>
              <button
                type="button"
                onClick={() => {
                  const allOther = currentUser.workoutDays
                    .filter((d) => d.id !== transferExercise.dayId)
                    .map((d) => d.id);
                  setSelectedTargetDayIds(
                    selectedTargetDayIds.length === allOther.length ? [] : allOther
                  );
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#93C5FD',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                בחר / נקה הכל
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
              {currentUser.workoutDays.map((day) => {
                const checked = selectedTargetDayIds.includes(day.id);
                const isSource = day.id === transferExercise.dayId;
                return (
                  <label
                    key={day.id}
                    style={checked ? styles.targetCheckItemActive : styles.targetCheckItem}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTargetDay(day.id)}
                    />
                    <span style={styles.calCodeCircle}>{day.code}</span>
                    <span style={{ fontWeight: 'bold', fontSize: '14px', flex: 1 }}>{day.title}</span>
                    {isSource && (
                      <span style={{ fontSize: '11px', color: '#9CA3AF' }}>(אימון נוכחי)</span>
                    )}
                  </label>
                );
              })}
            </div>

            <button
              type="button"
              disabled={selectedTargetDayIds.length === 0}
              onClick={handleConfirmTransfer}
              style={{
                ...styles.primaryBtn,
                width: '100%',
                backgroundColor:
                  selectedTargetDayIds.length === 0
                    ? '#374151'
                    : transferMode === 'move'
                    ? '#7C3AED'
                    : '#2563EB',
                color: selectedTargetDayIds.length === 0 ? '#9CA3AF' : '#FFFFFF',
                cursor: selectedTargetDayIds.length === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              {selectedTargetDayIds.length === 0
                ? 'סמן לפחות אימון אחד'
                : transferMode === 'move'
                ? `העבר ל-${selectedTargetDayIds.length} אימונים שנבחרו`
                : `שכפל ל-${selectedTargetDayIds.length} אימונים בלחיצה אחת`}
            </button>
          </div>
        </div>
      )}

      {/* מודאל 2: תרגילים מומלצים (נפתח אוטומטית על סוג האימון + החלפה אוטומטית + התאמת סוג) */}
      {showRecommendedModal && (
        <div style={styles.modalBackdrop} onClick={() => setShowRecommendedModal(false)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div>
                <h3 style={{ margin: 0, fontSize: '20px' }}>✨ תרגילים מומלצים</h3>
                <div style={{ fontSize: '13px', color: '#9CA3AF', marginTop: '4px' }}>
                  נפתח אוטומטית לפי סוג האימון:{' '}
                  <strong style={{ color: '#93C5FD' }}>{autoDetectedCategory}</strong> (ניתן לשנות
                  לכל קטגוריה)
                </div>
              </div>
              <button onClick={() => setShowRecommendedModal(false)} style={styles.modalCloseBtn}>
                ✕ סגור
              </button>
            </div>

            {/* בחירת קטגוריה */}
            <div style={styles.categoryRow}>
              {Object.keys(EXERCISES_BY_CATEGORY).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setRecCategory(cat)}
                  style={recCategory === cat ? styles.catBtnActive : styles.catBtn}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* התאמת סוג אוטומטית לאימון הפעיל */}
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: '#111827',
                border: '1px solid #374151',
                borderRadius: '10px',
                padding: '9px 12px',
                fontSize: '13px',
                marginBottom: '14px',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={autoMatchWorkoutType}
                onChange={(e) => setAutoMatchWorkoutType(e.target.checked)}
              />
              <span>
                הגדר אוטומטית את סוג התרגיל שנוסף כסוג האימון הנוכחי (
                <strong>{autoDetectedCategory}</strong>)
              </span>
            </label>

            <div style={styles.modalScrollBody}>
              {visibleRecommended.length === 0 ? (
                <div style={styles.emptyText}>
                  כל התרגילים המומלצים בקטגוריית "{recCategory}" כבר נוספו! בחר קטגוריה אחרת למעלה.
                </div>
              ) : (
                <div style={styles.presetGrid}>
                  {visibleRecommended.map((preset) => (
                    <div key={preset.name} style={styles.presetVisualCard}>
                      <ExerciseIllustration type={preset.visualType} width={68} height={54} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{preset.name}</div>
                        <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '3px' }}>
                          {preset.description}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            marginTop: '6px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <span style={{ fontSize: '11px', color: '#93C5FD' }}>
                            ⏱ {formatDurationHebrew(preset.defaultSeconds)}
                          </span>
                          <span style={styles.muscleBadge}>
                            סוג: {autoMatchWorkoutType ? autoDetectedCategory : recCategory}
                          </span>
                          <a
                            href={preset.videoUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={styles.presetVideoMiniLink}
                          >
                            ▶ הדגמה
                          </a>
                        </div>
                      </div>
                      <button
                        onClick={() => handleAddRecommendedPreset(preset)}
                        style={styles.smallSaveBtn}
                      >
                        + הוסף
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {availableRecommended.length > visibleRecommended.length && (
                <div
                  style={{
                    textAlign: 'center',
                    fontSize: '12px',
                    color: '#9CA3AF',
                    marginTop: '12px',
                  }}
                >
                  בחירה באחד התרגילים תוסיף אותו לאימון ותציג מיד תרגיל מומלץ אחר במקומו (עוד{' '}
                  {availableRecommended.length - visibleRecommended.length} זמינים)
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};