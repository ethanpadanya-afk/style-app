export type TimeUnit = 'seconds' | 'minutes' | 'hours';

export interface WorkoutDay {
  id: string;
  code: string;
  title: string;
}

export interface PresetExercise {
  name: string;
  visualType: string;
  defaultSeconds: number;
  description: string;
  videoUrl: string;
}

export interface ExerciseLog {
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

export interface SocialMission {
  id: string;
  title: string;
  difficulty: 'קל' | 'בינוני' | 'מתקדם';
  xp: number;
  completed: boolean;
}

export interface WeeklyTemplates {
  threeDay: Record<number, string[]>;
  fourDay: Record<number, string[]>;
  anchorWeekStart: string;
  anchorWeekType: 'threeDay' | 'fourDay';
  autoAlternate: boolean;
  weekACount?: number;
  weekBCount?: number;
  weeklyTargets?: Record<string, number>;
  weekModes?: Record<string, 'threeDay' | 'fourDay' | 'custom'>;
}

export interface UserProfile {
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

export interface PointerDragInfo {
  exerciseId: string;
  currentX: number;
  currentY: number;
}