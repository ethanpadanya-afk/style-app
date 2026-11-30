import React, { useState } from 'react';
import type { UserProfile } from '../types/workout';
import {
  HEBREW_DAYS_FULL,
  HEBREW_DAYS_SHORT,
  HEBREW_MONTHS,
} from '../data/presets';
import {
  getSundayOfWeek,
  normalizeDayIdList,
  resolveScheduleForDate,
  toDateKey,
} from '../utils/helpers';
import { styles } from '../styles/appStyles';

interface CalendarTabProps {
  currentUser: UserProfile;
  updateCurrentUser: (updater: (user: UserProfile) => UserProfile) => void;
  onOpenWorkoutDay: (dayId: string) => void;
  showToast: (msg: string) => void;
}

export const CalendarTab: React.FC<CalendarTabProps> = ({
  currentUser,
  updateCurrentUser,
  onOpenWorkoutDay,
  showToast,
}) => {
  const [viewMode, setViewMode] = useState<'week' | 'month'>('week');
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [quickAddDateKey, setQuickAddDateKey] = useState<string | null>(null);
  const [draggedDayId, setDraggedDayId] = useState<string | null>(null);
  const [dragOverDateKey, setDragOverDateKey] = useState<string | null>(null);

  const todayKey = toDateKey(new Date());

  const addWorkoutToDate = (dateKey: string, dayId: string) => {
    const targetDate = new Date(`${dateKey}T12:00:00`);
    const resolved = resolveScheduleForDate(targetDate, currentUser);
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
    if (dayObj) showToast(`אימון ${dayObj.code} שובץ ל-${dateKey}`);
  };

  const removeWorkoutFromDate = (dateKey: string, dayId: string) => {
    const targetDate = new Date(`${dateKey}T12:00:00`);
    const resolved = resolveScheduleForDate(targetDate, currentUser);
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
    showToast('היום אופס לתבנית השבועית האוטומטית');
  };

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
      return {
        ...u,
        weeklyTemplates: {
          ...u.weeklyTemplates,
          [templateType]: targetMap,
        },
      };
    });
  };

  const applyWeekTypeToCurrentWeek = (weekType: 'threeDay' | 'fourDay') => {
    const sunday = getSundayOfWeek(currentDate);
    updateCurrentUser((u) => {
      const nextSchedule = { ...u.calendarSchedule };
      for (let i = 0; i < 7; i++) {
        const d = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + i);
        delete nextSchedule[toDateKey(d)];
      }
      return {
        ...u,
        calendarSchedule: nextSchedule,
        weeklyTemplates: {
          ...u.weeklyTemplates,
          anchorWeekStart: toDateKey(sunday),
          anchorWeekType: weekType,
        },
      };
    });
    showToast(
      weekType === 'threeDay'
        ? 'השבוע הוגדר כתבנית 3 אימונים בשבוע'
        : 'השבוע הוגדר כתבנית 4 אימונים בשבוע'
    );
  };

  const sundayOfCurrentWeek = getSundayOfWeek(currentDate);
  const weekDays: Date[] = Array.from({ length: 7 }, (_, idx) => {
    return new Date(
      sundayOfCurrentWeek.getFullYear(),
      sundayOfCurrentWeek.getMonth(),
      sundayOfCurrentWeek.getDate() + idx
    );
  });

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
      <div style={styles.card}>
        <div style={styles.calHeaderBar}>
          <div>
            <h2 style={{ margin: 0, fontSize: '20px' }}>📅 לוח אימונים שבועי וחודשי</h2>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#9CA3AF' }}>
              גרור אימון לתאריך או לחץ על "+ שבץ" בכל יום כדי לעדכן את הלו״ז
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
            גרור אימון ליום בלוח:
          </span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {currentUser.workoutDays.map((day) => (
              <div
                key={day.id}
                draggable
                onDragStart={() => setDraggedDayId(day.id)}
                onDragEnd={() => {
                  setDraggedDayId(null);
                  setDragOverDateKey(null);
                }}
                style={styles.draggablePill}
              >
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

          <div style={{ fontWeight: 'bold', fontSize: '15px' }}>
            {viewMode === 'week'
              ? `שבוע ${weekDays[0].getDate()}/${weekDays[0].getMonth() + 1} - ${weekDays[6].getDate()}/${weekDays[6].getMonth() + 1}`
              : `${HEBREW_MONTHS[currentDate.getMonth()]} ${currentDate.getFullYear()}`}
          </div>

          {viewMode === 'week' && (
            <div style={styles.weekTypeControlBox}>
              <button
                onClick={() => applyWeekTypeToCurrentWeek('threeDay')}
                style={styles.applyWeekBtn}
              >
                החל שבוע 3 אימונים
              </button>
              <button
                onClick={() => applyWeekTypeToCurrentWeek('fourDay')}
                style={styles.applyWeekBtn}
              >
                החל שבוע 4 אימונים
              </button>
            </div>
          )}
        </div>

        {/* תצוגה שבועית */}
        {viewMode === 'week' ? (
          <div style={styles.weekGrid}>
            {weekDays.map((dateObj) => {
              const key = toDateKey(dateObj);
              const isToday = key === todayKey;
              const isDragOver = dragOverDateKey === key;
              const resolved = resolveScheduleForDate(dateObj, currentUser);

              return (
                <div
                  key={key}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverDateKey(key);
                  }}
                  onDragLeave={() => setDragOverDateKey(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (draggedDayId) addWorkoutToDate(key, draggedDayId);
                    setDraggedDayId(null);
                    setDragOverDateKey(null);
                  }}
                  style={{
                    ...styles.calDayCellWeek,
                    backgroundColor: isToday ? '#172554' : '#111827',
                    borderColor: isDragOver ? '#10B981' : isToday ? '#3B82F6' : '#374151',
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
                      return (
                        <div key={dId} style={styles.calWorkoutChip}>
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
                            onClick={() => onOpenWorkoutDay(dayObj.id)}
                            style={styles.openWorkoutTinyBtn}
                            title="פתח אימון"
                          >
                            פתח
                          </button>
                          <button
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
                            ↺ חזור לתבנית אוטומטית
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
                const resolved = resolveScheduleForDate(cellDate, currentUser);

                return (
                  <div
                    key={key}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverDateKey(key);
                    }}
                    onDragLeave={() => setDragOverDateKey(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (draggedDayId) addWorkoutToDate(key, draggedDayId);
                      setDraggedDayId(null);
                      setDragOverDateKey(null);
                    }}
                    style={{
                      ...styles.monthDayCell,
                      backgroundColor: isToday ? '#172554' : '#111827',
                      borderColor:
                        dragOverDateKey === key ? '#10B981' : isToday ? '#3B82F6' : '#374151',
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
                            onClick={() => onOpenWorkoutDay(dayObj.id)}
                            style={styles.monthWorkoutBadge}
                            title={`${dayObj.code} - ${dayObj.title}`}
                          >
                            {dayObj.code}: {dayObj.title}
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

      {/* הגדרות תבניות שבועיות מתחלפות (3 אימונים / 4 אימונים) */}
      <div style={{ ...styles.card, marginTop: '20px' }}>
        <div style={styles.templateHeaderRow}>
          <div>
            <h3 style={{ margin: 0, fontSize: '17px' }}>🔄 תבניות שבועיות מתחלפות</h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#9CA3AF' }}>
              קבע אילו אימונים משובצים אוטומטית בשבוע של 3 אימונים ובשבוע של 4 אימונים
            </p>
          </div>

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
            <span>החלף אוטומטית כל שבוע (3 / 4 אימונים)</span>
          </label>
        </div>

        {(['threeDay', 'fourDay'] as const).map((tplKey) => (
          <div key={tplKey} style={{ marginTop: '14px' }}>
            <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#93C5FD', marginBottom: '8px' }}>
              {tplKey === 'threeDay' ? 'תבנית שבוע A — 3 אימונים:' : 'תבנית שבוע B — 4 אימונים:'}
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
        ))}
      </div>
    </div>
  );
};