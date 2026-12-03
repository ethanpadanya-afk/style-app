import React, { useEffect, useRef, useState } from 'react';
import type { UserProfile } from '../types/workout';
import {
  HEBREW_DAYS_FULL,
  HEBREW_DAYS_SHORT,
  HEBREW_MONTHS,
} from '../data/presets';
import {
  getSundayOfWeek,
  normalizeDayIdList,
  toDateKey,
} from '../utils/helpers';
import { styles } from '../styles/appStyles';

interface CalendarTabProps {
  currentUser: UserProfile;
  updateCurrentUser: (updater: (user: UserProfile) => UserProfile) => void;
  onOpenWorkoutDay: (dayId: string) => void;
  showToast: (msg: string) => void;
}

interface ActiveWorkoutDrag {
  dayId: string;
  code: string;
  title: string;
  fromDateKey?: string;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  isDragging: boolean;
}

const WEEK_DAY_SPREAD_PATTERNS: Record<number, number[]> = {
  0: [],
  1: [0],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 6],
};

const getWeeksDiff = (targetSunday: Date, anchorSundayStr: string): number => {
  const parts = anchorSundayStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return 0;
  const anchorUtc = Date.UTC(parts[0], parts[1] - 1, parts[2]);
  const targetUtc = Date.UTC(
    targetSunday.getFullYear(),
    targetSunday.getMonth(),
    targetSunday.getDate()
  );
  const msPerWeek = 7 * 24 * 60 * 60 * 1000;
  return Math.round((targetUtc - anchorUtc) / msPerWeek);
};

const countWorkoutsInTemplateMap = (map: Record<number, string[]>): number => {
  let total = 0;
  for (let i = 0; i < 7; i++) {
    total += normalizeDayIdList(map[i]).length;
  }
  return total;
};

export const CalendarTab: React.FC<CalendarTabProps> = ({
  currentUser,
  updateCurrentUser,
  onOpenWorkoutDay,
  showToast,
}) => {
  const [viewMode, setViewMode] = useState<'week' | 'month'>('week');
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [quickAddDateKey, setQuickAddDateKey] = useState<string | null>(null);
  const [dragState, setDragState] = useState<ActiveWorkoutDrag | null>(null);
  const [dragOverDateKey, setDragOverDateKey] = useState<string | null>(null);

  const dragStateRef = useRef<ActiveWorkoutDrag | null>(null);
  const dragOverKeyRef = useRef<string | null>(null);

  dragStateRef.current = dragState;
  dragOverKeyRef.current = dragOverDateKey;

  const todayKey = toDateKey(new Date());

  const getTemplateKeyForWeek = (
    sundayDate: Date,
    user: UserProfile
  ): 'threeDay' | 'fourDay' => {
    const anchorStart =
      user.weeklyTemplates.anchorWeekStart || toDateKey(getSundayOfWeek(new Date()));
    const anchorType = user.weeklyTemplates.anchorWeekType || 'threeDay';

    if (!user.weeklyTemplates.autoAlternate) {
      return anchorType;
    }

    const diff = Math.abs(getWeeksDiff(sundayDate, anchorStart));
    if (diff % 2 === 0) {
      return anchorType;
    }
    return anchorType === 'threeDay' ? 'fourDay' : 'threeDay';
  };

  const getResolvedSchedule = (dateObj: Date, user: UserProfile) => {
    const key = toDateKey(dateObj);
    if (Object.prototype.hasOwnProperty.call(user.calendarSchedule, key)) {
      return {
        dayIds: normalizeDayIdList(user.calendarSchedule[key]),
        isManualOverride: true,
        activeTemplate: null as 'threeDay' | 'fourDay' | null,
      };
    }

    const sunday = getSundayOfWeek(dateObj);
    const sundayKey = toDateKey(sunday);
    const weekMode = user.weeklyTemplates.weekModes?.[sundayKey];

    if (weekMode === 'threeDay' || weekMode === 'fourDay') {
      return {
        dayIds: normalizeDayIdList(user.weeklyTemplates[weekMode][dateObj.getDay()]),
        isManualOverride: false,
        activeTemplate: weekMode,
      };
    }

    const autoTpl = getTemplateKeyForWeek(sunday, user);
    return {
      dayIds: normalizeDayIdList(user.weeklyTemplates[autoTpl][dateObj.getDay()]),
      isManualOverride: false,
      activeTemplate: autoTpl,
    };
  };

  const buildTemplateMapForCount = (
    count: number,
    workoutDays: UserProfile['workoutDays']
  ): Record<number, string[]> => {
    const nextMap: Record<number, string[]> = {
      0: [],
      1: [],
      2: [],
      3: [],
      4: [],
      5: [],
      6: [],
    };
    const chosenWeekdays = WEEK_DAY_SPREAD_PATTERNS[count] || [];
    if (workoutDays.length === 0) return nextMap;

    chosenWeekdays.forEach((weekdayIdx, idx) => {
      const picked = workoutDays[idx % workoutDays.length];
      nextMap[weekdayIdx] = [picked.id];
    });
    return nextMap;
  };

  // שינוי כמות האימונים של תבנית ברירת המחדל (A או B) מעדכן אוטומטית את הפריסה ואת הלוח
  const setDefaultTemplateWorkoutCount = (
    tplKey: 'threeDay' | 'fourDay',
    count: number
  ) => {
    updateCurrentUser((u) => {
      const nextMap = buildTemplateMapForCount(count, u.workoutDays);
      return {
        ...u,
        weeklyTemplates: {
          ...u.weeklyTemplates,
          [tplKey]: nextMap,
          ...(tplKey === 'threeDay'
            ? { weekACount: count }
            : { weekBCount: count }),
        },
      };
    });

    const label = tplKey === 'threeDay' ? 'תבנית שבוע A' : 'תבנית שבוע B';
    showToast(`${label} עודכנה אוטומטית ל-${count} אימונים בשבוע`);
  };

  // החלת ברירת המחדל המתחלפת על כל השבועות בלוח
  const applyDefaultCycleToAllWeeks = () => {
    const sunday = getSundayOfWeek(currentDate);
    updateCurrentUser((u) => ({
      ...u,
      calendarSchedule: {},
      weeklyTemplates: {
        ...u.weeklyTemplates,
        autoAlternate: true,
        anchorWeekStart: u.weeklyTemplates.anchorWeekStart || toDateKey(sunday),
        weekModes: {},
        weeklyTargets: {},
      },
    }));
    showToast('ברירת המחדל הוחלה על כל הלוח — השבועות יתחלפו אוטומטית');
  };

  const addWorkoutToDate = (dateKey: string, dayId: string) => {
    const targetDate = new Date(`${dateKey}T12:00:00`);
    const resolved = getResolvedSchedule(targetDate, currentUser);
    const nextIds = resolved.dayIds.includes(dayId)
      ? resolved.dayIds
      : [...resolved.dayIds, dayId];

    updateCurrentUser((u) => ({
      ...u,
      calendarSchedule: {
        ...u.calendarSchedule,
        [dateKey]: nextIds,
      },
    }));
    setQuickAddDateKey(null);
    const dayObj = currentUser.workoutDays.find((d) => d.id === dayId);
    if (dayObj) {
      showToast(`אימון ${dayObj.code} שובץ ל-${targetDate.getDate()}/${targetDate.getMonth() + 1}`);
    }
  };

  const moveWorkoutBetweenDates = (
    fromDateKey: string,
    toDateKeyTarget: string,
    dayId: string
  ) => {
    if (fromDateKey === toDateKeyTarget) return;

    const fromDate = new Date(`${fromDateKey}T12:00:00`);
    const toDate = new Date(`${toDateKeyTarget}T12:00:00`);

    updateCurrentUser((u) => {
      const fromResolved = getResolvedSchedule(fromDate, u);
      const toResolved = getResolvedSchedule(toDate, u);

      const nextFromIds = fromResolved.dayIds.filter((id) => id !== dayId);
      const nextToIds = toResolved.dayIds.includes(dayId)
        ? toResolved.dayIds
        : [...toResolved.dayIds, dayId];

      return {
        ...u,
        calendarSchedule: {
          ...u.calendarSchedule,
          [fromDateKey]: nextFromIds,
          [toDateKeyTarget]: nextToIds,
        },
      };
    });

    const dayObj = currentUser.workoutDays.find((d) => d.id === dayId);
    if (dayObj) {
      showToast(
        `אימון ${dayObj.code} הועבר ליום ${HEBREW_DAYS_FULL[toDate.getDay()]} (${toDate.getDate()}/${toDate.getMonth() + 1})`
      );
    }
  };

  const removeWorkoutFromDate = (dateKey: string, dayId: string) => {
    const targetDate = new Date(`${dateKey}T12:00:00`);
    const resolved = getResolvedSchedule(targetDate, currentUser);
    const nextIds = resolved.dayIds.filter((id) => id !== dayId);

    updateCurrentUser((u) => ({
      ...u,
      calendarSchedule: {
        ...u.calendarSchedule,
        [dateKey]: nextIds,
      },
    }));
  };

  const resetDateToTemplate = (dateKey: string) => {
    updateCurrentUser((u) => {
      const nextSchedule = { ...u.calendarSchedule };
      delete nextSchedule[dateKey];
      return { ...u, calendarSchedule: nextSchedule };
    });
    showToast('היום אופס לתבנית ברירת המחדל');
  };

  const resetCurrentWeekToDefault = () => {
    const sunday = getSundayOfWeek(currentDate);
    const weekKey = toDateKey(sunday);

    updateCurrentUser((u) => {
      const nextSchedule = { ...u.calendarSchedule };
      const nextWeekModes = { ...(u.weeklyTemplates.weekModes || {}) };
      const nextTargets = { ...(u.weeklyTemplates.weeklyTargets || {}) };

      for (let i = 0; i < 7; i++) {
        const d = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + i);
        delete nextSchedule[toDateKey(d)];
      }
      delete nextWeekModes[weekKey];
      delete nextTargets[weekKey];

      return {
        ...u,
        calendarSchedule: nextSchedule,
        weeklyTemplates: {
          ...u.weeklyTemplates,
          weekModes: nextWeekModes,
          weeklyTargets: nextTargets,
        },
      };
    });

    showToast('השבוע אופס לתבנית ברירת המחדל האוטומטית');
  };

  const startPointerWorkoutDrag = (
    e: React.PointerEvent,
    dayId: string,
    fromDateKey?: string
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const dayObj = currentUser.workoutDays.find((d) => d.id === dayId);
    if (!dayObj) return;

    setDragState({
      dayId,
      code: dayObj.code,
      title: dayObj.title,
      fromDateKey,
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
      const becameActive = current.isDragging || dist > 6;

      if (becameActive) {
        e.preventDefault();
        const elemUnderPointer = document.elementFromPoint(e.clientX, e.clientY);
        const cellEl = elemUnderPointer?.closest('[data-date-key]') as HTMLElement | null;
        const hoveredKey = cellEl?.getAttribute('data-date-key') || null;
        setDragOverDateKey(hoveredKey);
      }

      setDragState((prev) =>
        prev
          ? {
              ...prev,
              currentX: e.clientX,
              currentY: e.clientY,
              isDragging: becameActive,
            }
          : null
      );
    };

    const handlePointerUp = () => {
      const finished = dragStateRef.current;
      const targetKey = dragOverKeyRef.current;

      if (finished && finished.isDragging && targetKey) {
        if (finished.fromDateKey) {
          moveWorkoutBetweenDates(finished.fromDateKey, targetKey, finished.dayId);
        } else {
          addWorkoutToDate(targetKey, finished.dayId);
        }
      }

      setDragState(null);
      setDragOverDateKey(null);
    };

    const handlePointerCancel = () => {
      setDragState(null);
      setDragOverDateKey(null);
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

  const toggleTemplateSlot = (
    templateType: 'threeDay' | 'fourDay',
    weekdayIdx: number,
    dayId: string
  ) => {
    updateCurrentUser((u) => {
      const targetMap = { ...u.weeklyTemplates[templateType] };
      const currentList = normalizeDayIdList(targetMap[weekdayIdx]);
      const nextList = currentList.includes(dayId)
        ? currentList.filter((id) => id !== dayId)
        : [...currentList, dayId];
      targetMap[weekdayIdx] = nextList;

      const updatedCount = countWorkoutsInTemplateMap(targetMap);
      return {
        ...u,
        weeklyTemplates: {
          ...u.weeklyTemplates,
          [templateType]: targetMap,
          ...(templateType === 'threeDay'
            ? { weekACount: updatedCount }
            : { weekBCount: updatedCount }),
        },
      };
    });
  };

  const sundayOfCurrentWeek = getSundayOfWeek(currentDate);
  const currentWeekKey = toDateKey(sundayOfCurrentWeek);

  const weekDays: Date[] = Array.from({ length: 7 }, (_, idx) => {
    return new Date(
      sundayOfCurrentWeek.getFullYear(),
      sundayOfCurrentWeek.getMonth(),
      sundayOfCurrentWeek.getDate() + idx
    );
  });

  // בחירת מספר אימונים חד-פעמי לשבוע הנוכחי
  const setWorkoutCountForCurrentWeek = (count: number) => {
    const templateACount = countWorkoutsInTemplateMap(currentUser.weeklyTemplates.threeDay);
    const templateBCount = countWorkoutsInTemplateMap(currentUser.weeklyTemplates.fourDay);

    updateCurrentUser((u) => {
      const nextSchedule = { ...u.calendarSchedule };
      const nextWeekModes = { ...(u.weeklyTemplates.weekModes || {}) };
      const nextWeeklyTargets = {
        ...(u.weeklyTemplates.weeklyTargets || {}),
        [currentWeekKey]: count,
      };

      if (count === templateACount) {
        for (let i = 0; i < 7; i++) {
          const d = new Date(
            sundayOfCurrentWeek.getFullYear(),
            sundayOfCurrentWeek.getMonth(),
            sundayOfCurrentWeek.getDate() + i
          );
          delete nextSchedule[toDateKey(d)];
        }
        nextWeekModes[currentWeekKey] = 'threeDay';
      } else if (count === templateBCount) {
        for (let i = 0; i < 7; i++) {
          const d = new Date(
            sundayOfCurrentWeek.getFullYear(),
            sundayOfCurrentWeek.getMonth(),
            sundayOfCurrentWeek.getDate() + i
          );
          delete nextSchedule[toDateKey(d)];
        }
        nextWeekModes[currentWeekKey] = 'fourDay';
      } else {
        nextWeekModes[currentWeekKey] = 'custom';
        const generatedMap = buildTemplateMapForCount(count, u.workoutDays);
        for (let i = 0; i < 7; i++) {
          const d = new Date(
            sundayOfCurrentWeek.getFullYear(),
            sundayOfCurrentWeek.getMonth(),
            sundayOfCurrentWeek.getDate() + i
          );
          nextSchedule[toDateKey(d)] = generatedMap[i] || [];
        }
      }

      return {
        ...u,
        calendarSchedule: nextSchedule,
        weeklyTemplates: {
          ...u.weeklyTemplates,
          weekModes: nextWeekModes,
          weeklyTargets: nextWeeklyTargets,
        },
      };
    });

    showToast(
      count === 0
        ? 'השבוע הוגדר כשבוע מנוחה (0 אימונים)'
        : `השבוע הנוכחי עודכן ל-${count} אימונים`
    );
  };

  const hasWeekManualOverrides = weekDays.some((d) =>
    Object.prototype.hasOwnProperty.call(currentUser.calendarSchedule, toDateKey(d))
  );

  const scheduledWorkoutsInWeek = weekDays.reduce((sum, d) => {
    return sum + getResolvedSchedule(d, currentUser).dayIds.length;
  }, 0);

  const selectedWeekTarget =
    currentUser.weeklyTemplates.weeklyTargets?.[currentWeekKey] ?? scheduledWorkoutsInWeek;

  const autoTemplateForThisWeek = getTemplateKeyForWeek(sundayOfCurrentWeek, currentUser);
  const templateACount =
    currentUser.weeklyTemplates.weekACount ??
    countWorkoutsInTemplateMap(currentUser.weeklyTemplates.threeDay);
  const templateBCount =
    currentUser.weeklyTemplates.weekBCount ??
    countWorkoutsInTemplateMap(currentUser.weeklyTemplates.fourDay);

  const buildMonthCells = (): (Date | null)[] => {
    const y = currentDate.getFullYear();
    const m = currentDate.getMonth();
    const firstDay = new Date(y, m, 1).getDay();
    const totalDays = new Date(y, m + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) cells.push(new Date(y, m, d));
    return cells;
  };

  return (
    <div>
      {/* תגית צפה בזמן גרירה */}
      {dragState && dragState.isDragging && (
        <div
          style={{
            position: 'fixed',
            left: dragState.currentX,
            top: dragState.currentY,
            transform: 'translate(-50%, -130%)',
            zIndex: 9999,
            pointerEvents: 'none',
            backgroundColor: '#2563EB',
            color: '#FFFFFF',
            padding: '8px 14px',
            borderRadius: '999px',
            fontWeight: 'bold',
            fontSize: '13px',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.55)',
            border: '2px solid #93C5FD',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            whiteSpace: 'nowrap',
          }}
        >
          <span>{dragState.code}</span>
          <span>•</span>
          <span>{dragState.title}</span>
        </div>
      )}

      <div style={styles.card}>
        <div style={styles.calHeaderBar}>
          <div>
            <h2 style={{ margin: 0, fontSize: '20px' }}>📅 לוח אימונים שבועי וחודשי</h2>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#9CA3AF' }}>
              גרור אימון מיום ליום, או הגדר למטה תבנית ברירת מחדל שתתחלף אוטומטית כל שבוע
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setViewMode('week')}
              style={viewMode === 'week' ? styles.weekTypeBtnActive : styles.weekTypeBtn}
            >
              תצוגת שבוע
            </button>
            <button
              onClick={() => setViewMode('month')}
              style={viewMode === 'month' ? styles.weekTypeBtnActive : styles.weekTypeBtn}
            >
              תצוגת חודש
            </button>
          </div>
        </div>

        {/* פלטת אימונים לגרירה מהירה */}
        <div style={styles.dragPaletteBox}>
          <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#93C5FD' }}>
            גרור אימון חדש ליום בלוח:
          </span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {currentUser.workoutDays.map((day) => (
              <div
                key={day.id}
                onPointerDown={(e) => startPointerWorkoutDrag(e, day.id)}
                style={{
                  ...styles.draggablePill,
                  touchAction: 'none',
                  userSelect: 'none',
                }}
              >
                <span style={{ color: '#9CA3AF', fontSize: '12px' }}>⠿</span>
                <span style={styles.calCodeCircle}>{day.code}</span>
                <span>{day.title}</span>
              </div>
            ))}
          </div>
        </div>

        {/* סרגל ניווט שבועי / חודשי */}
        <div style={styles.calNavStrip}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              onClick={() => {
                if (viewMode === 'week') {
                  setCurrentDate(
                    new Date(
                      currentDate.getFullYear(),
                      currentDate.getMonth(),
                      currentDate.getDate() - 7
                    )
                  );
                } else {
                  setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
                }
              }}
              style={styles.navArrowBtn}
            >
              → הקודם
            </button>
            <button onClick={() => setCurrentDate(new Date())} style={styles.navArrowBtn}>
              היום
            </button>
            <button
              onClick={() => {
                if (viewMode === 'week') {
                  setCurrentDate(
                    new Date(
                      currentDate.getFullYear(),
                      currentDate.getMonth(),
                      currentDate.getDate() + 7
                    )
                  );
                } else {
                  setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
                }
              }}
              style={styles.navArrowBtn}
            >
              הבא ←
            </button>
          </div>

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 'bold', fontSize: '15px' }}>
              {viewMode === 'week'
                ? `שבוע ${weekDays[0].getDate()}/${weekDays[0].getMonth() + 1} - ${weekDays[6].getDate()}/${weekDays[6].getMonth() + 1}`
                : `${HEBREW_MONTHS[currentDate.getMonth()]} ${currentDate.getFullYear()}`}
            </div>
            {viewMode === 'week' && (
              <div style={{ fontSize: '11px', color: '#93C5FD', marginTop: '2px' }}>
                {hasWeekManualOverrides
                  ? 'מצב שבוע: מותאם אישית'
                  : currentUser.weeklyTemplates.autoAlternate
                  ? `מחזור אוטומטי: ${
                      autoTemplateForThisWeek === 'threeDay'
                        ? `תבנית A (${templateACount} אימונים)`
                        : `תבנית B (${templateBCount} אימונים)`
                    }`
                  : `ברירת מחדל קבועה: תבנית A (${templateACount} אימונים)`}
              </div>
            )}
          </div>

          {viewMode === 'week' && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                backgroundColor: '#111827',
                padding: '10px 12px',
                borderRadius: '12px',
                border: '1px solid #374151',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  fontSize: '12px',
                }}
              >
                <span style={{ color: '#D1D5DB', fontWeight: 'bold' }}>
                  אימונים בשבוע זה:
                </span>
                <span
                  style={{
                    color:
                      scheduledWorkoutsInWeek === selectedWeekTarget ? '#34D399' : '#FBBF24',
                    fontWeight: 'bold',
                  }}
                >
                  {scheduledWorkoutsInWeek} / {selectedWeekTarget}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                {[0, 1, 2, 3, 4, 5, 6, 7].map((num) => {
                  const isSelected = selectedWeekTarget === num;
                  return (
                    <button
                      key={num}
                      onClick={() => setWorkoutCountForCurrentWeek(num)}
                      style={{
                        minWidth: '30px',
                        height: '28px',
                        borderRadius: '8px',
                        border: '1px solid',
                        borderColor: isSelected ? '#3B82F6' : '#374151',
                        backgroundColor: isSelected ? '#2563EB' : '#1F2937',
                        color: '#FFFFFF',
                        fontWeight: 'bold',
                        fontSize: '12px',
                        cursor: 'pointer',
                      }}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>

              {hasWeekManualOverrides && (
                <button
                  onClick={resetCurrentWeekToDefault}
                  style={{
                    marginTop: '2px',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    border: '1px solid #F59E0B',
                    backgroundColor: 'rgba(245, 158, 11, 0.15)',
                    color: '#FBBF24',
                    fontSize: '11px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                  }}
                >
                  ↺ החזר שבוע לברירת המחדל האוטומטית
                </button>
              )}
            </div>
          )}
        </div>

        {/* תצוגה שבועית */}
        {viewMode === 'week' ? (
          <div style={styles.weekGrid}>
            {weekDays.map((dateObj) => {
              const key = toDateKey(dateObj);
              const isToday = key === todayKey;
              const isDragOver = dragOverDateKey === key && dragState?.isDragging;
              const resolved = getResolvedSchedule(dateObj, currentUser);

              return (
                <div
                  key={key}
                  data-date-key={key}
                  style={{
                    ...styles.calDayCellWeek,
                    backgroundColor: isDragOver
                      ? 'rgba(16, 185, 129, 0.16)'
                      : isToday
                      ? '#172554'
                      : '#111827',
                    borderColor: isDragOver ? '#10B981' : isToday ? '#3B82F6' : '#374151',
                    transition: 'border-color 0.15s ease, background-color 0.15s ease',
                  }}
                >
                  <div style={styles.calCellTopRow}>
                    <span style={{ fontWeight: 'bold', fontSize: '13px' }}>
                      יום {HEBREW_DAYS_FULL[dateObj.getDay()]}
                    </span>
                    <span style={{ fontSize: '12px', color: '#9CA3AF' }}>
                      {dateObj.getDate()}/{dateObj.getMonth() + 1}
                    </span>
                  </div>

                  {resolved.dayIds.length === 0 ? (
                    <div style={styles.calRestChip}>😴 יום מנוחה</div>
                  ) : (
                    resolved.dayIds.map((dId) => {
                      const dayObj = currentUser.workoutDays.find((d) => d.id === dId);
                      if (!dayObj) return null;
                      const isBeingDragged =
                        dragState?.isDragging &&
                        dragState.fromDateKey === key &&
                        dragState.dayId === dId;

                      return (
                        <div
                          key={dId}
                          onPointerDown={(e) => startPointerWorkoutDrag(e, dayObj.id, key)}
                          style={{
                            ...styles.calWorkoutChip,
                            cursor: 'grab',
                            touchAction: 'none',
                            userSelect: 'none',
                            opacity: isBeingDragged ? 0.4 : 1,
                          }}
                          title="גרור ליום אחר כדי להזיז את האימון"
                        >
                          <span style={{ color: '#93C5FD', fontSize: '12px' }}>⠿</span>
                          <span style={styles.calCodeCircle}>{dayObj.code}</span>
                          <span
                            style={{
                              fontSize: '12px',
                              fontWeight: 'bold',
                              flex: 1,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {dayObj.title}
                          </span>
                          <button
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => onOpenWorkoutDay(dayObj.id)}
                            style={styles.openWorkoutTinyBtn}
                            title="פתח אימון"
                          >
                            פתח
                          </button>
                          <button
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => removeWorkoutFromDate(key, dayObj.id)}
                            style={styles.chipMiniRemoveBtn}
                            title="הסר מיום זה"
                          >
                            ✕
                          </button>
                        </div>
                      );
                    })
                  )}

                  <div style={{ marginTop: 'auto' }}>
                    <button
                      onClick={() =>
                        setQuickAddDateKey((prev) => (prev === key ? null : key))
                      }
                      style={styles.quickAddWorkoutBtn}
                    >
                      + שבץ אימון
                    </button>

                    {quickAddDateKey === key && (
                      <div style={styles.quickAddDropdown}>
                        {currentUser.workoutDays.map((d) => (
                          <button
                            key={d.id}
                            onClick={() => addWorkoutToDate(key, d.id)}
                            style={styles.quickAddOptionBtn}
                          >
                            <span style={styles.calCodeCircle}>{d.code}</span>
                            <span>{d.title}</span>
                          </button>
                        ))}
                        {resolved.isManualOverride && (
                          <button
                            onClick={() => resetDateToTemplate(key)}
                            style={{
                              ...styles.quickAddOptionBtn,
                              color: '#FBBF24',
                              justifyContent: 'center',
                            }}
                          >
                            ↺ חזור לברירת מחדל
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* תצוגה חודשית */
          <div>
            <div style={styles.monthWeekdaysHeader}>
              {HEBREW_DAYS_SHORT.map((d) => (
                <div key={d} style={styles.monthWeekdayCell}>
                  {d}
                </div>
              ))}
            </div>
            <div style={styles.monthGrid}>
              {buildMonthCells().map((cellDate, idx) => {
                if (!cellDate) return <div key={`empty-${idx}`} style={styles.monthEmptyCell} />;
                const key = toDateKey(cellDate);
                const isToday = key === todayKey;
                const isDragOver = dragOverDateKey === key && dragState?.isDragging;
                const resolved = getResolvedSchedule(cellDate, currentUser);

                return (
                  <div
                    key={key}
                    data-date-key={key}
                    style={{
                      ...styles.monthDayCell,
                      backgroundColor: isDragOver
                        ? 'rgba(16, 185, 129, 0.16)'
                        : isToday
                        ? '#172554'
                        : '#111827',
                      borderColor: isDragOver ? '#10B981' : isToday ? '#3B82F6' : '#374151',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 'bold', fontSize: '13px' }}>{cellDate.getDate()}</span>
                      <button
                        onClick={() =>
                          setQuickAddDateKey((prev) => (prev === key ? null : key))
                        }
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#93C5FD',
                          cursor: 'pointer',
                          fontSize: '14px',
                          fontWeight: 'bold',
                        }}
                      >
                        +
                      </button>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      {resolved.dayIds.map((dId) => {
                        const dayObj = currentUser.workoutDays.find((d) => d.id === dId);
                        if (!dayObj) return null;
                        return (
                          <div
                            key={dId}
                            onPointerDown={(e) => startPointerWorkoutDrag(e, dayObj.id, key)}
                            onClick={() => {
                              if (!dragState?.isDragging) onOpenWorkoutDay(dayObj.id);
                            }}
                            style={{
                              ...styles.monthWorkoutBadge,
                              cursor: 'grab',
                              touchAction: 'none',
                              userSelect: 'none',
                            }}
                            title="גרור ליום אחר או לחץ לפתיחה"
                          >
                            ⠿ {dayObj.code}: {dayObj.title}
                          </div>
                        );
                      })}
                    </div>

                    {quickAddDateKey === key && (
                      <div style={styles.quickAddDropdown}>
                        {currentUser.workoutDays.map((d) => (
                          <button
                            key={d.id}
                            onClick={() => addWorkoutToDate(key, d.id)}
                            style={styles.quickAddOptionBtn}
                          >
                            +{d.code}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* הגדרות תבניות ברירת מחדל מתחלפות אוטומטית */}
      <div style={{ ...styles.card, marginTop: '20px' }}>
        <div style={styles.templateHeaderRow}>
          <div>
            <h3 style={{ margin: 0, fontSize: '18px' }}>
              🔄 תבניות ברירת מחדל (מחזור שבועי מתחלף)
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#9CA3AF' }}>
              בחר כמה אימונים יהיו בכל שבוע במחזור — והלוח יחליף ביניהם אוטומטית כל שבוע
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <label style={styles.autoAlternateToggle}>
              <input
                type="checkbox"
                checked={currentUser.weeklyTemplates.autoAlternate}
                onChange={(e) =>
                  updateCurrentUser((u) => ({
                    ...u,
                    weeklyTemplates: {
                      ...u.weeklyTemplates,
                      autoAlternate: e.target.checked,
                    },
                  }))
                }
              />
              <span>
                החלף אוטומטית כל שבוע ({templateACount} ↔ {templateBCount} אימונים)
              </span>
            </label>

            <button
              onClick={applyDefaultCycleToAllWeeks}
              style={{
                padding: '9px 14px',
                borderRadius: '10px',
                border: '1px solid #10B981',
                backgroundColor: '#047857',
                color: '#FFFFFF',
                fontWeight: 'bold',
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              ✓ החל ברירת מחדל על כל הלוח
            </button>
          </div>
        </div>

        {(['threeDay', 'fourDay'] as const).map((tplKey) => {
          const isWeekA = tplKey === 'threeDay';
          const currentCount = isWeekA ? templateACount : templateBCount;

          return (
            <div
              key={tplKey}
              style={{
                marginTop: '18px',
                padding: '14px',
                borderRadius: '14px',
                backgroundColor: '#0F172A',
                border: '1px solid #1E293B',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  marginBottom: '12px',
                }}
              >
                <div style={{ fontSize: '15px', fontWeight: 'bold', color: '#93C5FD' }}>
                  {isWeekA
                    ? `תבנית שבוע A — ${currentCount} אימונים בשבוע:`
                    : `תבנית שבוע B — ${currentCount} אימונים בשבוע:`}
                </div>

                {/* בורר כמות אימונים שמעדכן אוטומטית את הפריסה למטה ואת הלוח */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '12px', color: '#9CA3AF' }}>כמות אימונים:</span>
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((num) => {
                    const active = currentCount === num;
                    return (
                      <button
                        key={num}
                        onClick={() => setDefaultTemplateWorkoutCount(tplKey, num)}
                        style={{
                          minWidth: '30px',
                          height: '28px',
                          borderRadius: '8px',
                          border: '1px solid',
                          borderColor: active ? '#3B82F6' : '#374151',
                          backgroundColor: active ? '#2563EB' : '#1F2937',
                          color: '#FFFFFF',
                          fontWeight: 'bold',
                          fontSize: '12px',
                          cursor: 'pointer',
                        }}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={styles.templateDaysGrid}>
                {HEBREW_DAYS_FULL.map((dayName, dayIdx) => {
                  const assignedIds = normalizeDayIdList(currentUser.weeklyTemplates[tplKey][dayIdx]);
                  return (
                    <div key={dayIdx} style={styles.templateDayCard}>
                      <div style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: '8px' }}>
                        יום {dayName}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        {currentUser.workoutDays.map((wDay) => {
                          const checked = assignedIds.includes(wDay.id);
                          return (
                            <label
                              key={wDay.id}
                              style={{
                                ...styles.templateCheckboxRow,
                                backgroundColor: checked ? 'rgba(37, 99, 235, 0.25)' : 'transparent',
                                borderColor: checked ? '#3B82F6' : '#374151',
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleTemplateSlot(tplKey, dayIdx, wDay.id)}
                              />
                              <span style={{ fontSize: '12px', fontWeight: 'bold' }}>
                                {wDay.code} ({wDay.title})
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};