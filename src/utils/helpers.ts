import type { TimeUnit, UserProfile, WeeklyTemplates } from '../types/workout';

export const toDateKey = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const parseDateKey = (key: string): Date => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

export const getSundayOfWeek = (date: Date): Date => {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() - copy.getDay());
  return copy;
};

export const normalizeDayIdList = (val: unknown): string[] => {
  if (Array.isArray(val)) {
    return val.filter((v): v is string => typeof v === 'string' && v !== '' && v !== 'REST');
  }
  if (typeof val === 'string' && val !== '' && val !== 'REST') {
    return [val];
  }
  return [];
};

export const secondsToUnitValue = (totalSeconds: number): { value: number; unit: TimeUnit } => {
  const safe = Math.max(0, Math.round(totalSeconds));
  if (safe >= 3600 && safe % 3600 === 0) {
    return { value: safe / 3600, unit: 'hours' };
  }
  if (safe >= 60 && safe % 60 === 0) {
    return { value: safe / 60, unit: 'minutes' };
  }
  return { value: safe, unit: 'seconds' };
};

export const unitValueToSeconds = (value: number, unit: TimeUnit): number => {
  const clean = Math.max(0, Number.isFinite(value) ? value : 0);
  if (unit === 'hours') return Math.round(clean * 3600);
  if (unit === 'minutes') return Math.round(clean * 60);
  return Math.round(clean);
};

export const formatDurationHebrew = (totalSeconds: number): string => {
  const { value, unit } = secondsToUnitValue(totalSeconds);
  if (unit === 'hours') return value === 1 ? 'שעה אחת' : `${value} שעות`;
  if (unit === 'minutes') return value === 1 ? 'דקה אחת' : `${value} דקות`;
  return `${value} שניות`;
};

export const formatTimeMMSS = (totalSec: number): string => {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const playTimerBeep = (): void => {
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

export const getTemplateTypeForDate = (
  date: Date,
  templates: WeeklyTemplates
): 'threeDay' | 'fourDay' => {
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

export const resolveScheduleForDate = (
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

  const templateMap =
    weekType === 'threeDay' ? user.weeklyTemplates.threeDay : user.weeklyTemplates.fourDay;
  const rawTplList = normalizeDayIdList(templateMap[date.getDay()]);
  const validTplIds = rawTplList.filter((id) => user.workoutDays.some((d) => d.id === id));
  return { dayIds: validTplIds, isManualOverride: false, weekType };
};