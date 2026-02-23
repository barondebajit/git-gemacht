export type Difficulty = 1 | 2 | 3;

export interface Goal {
  id: string;
  title: string;
  difficulty: Difficulty;
}

export interface Plan {
  id: string;
  name: string;
  goals: Goal[];
  createdAt: string;
  updatedAt: string;
}

export interface PlanRevision {
  id: string;
  planId: string;
  name: string;
  goals: Goal[];
  effectiveFrom: string;
  createdAt: string;
}

export interface DailyLog {
  date: string;
  goalSnapshot: Goal[];
  completedGoalIds: string[];
  notes: string;
  updatedAt: string;
}

export interface AppData {
  schemaVersion: number;
  plans: Plan[];
  activePlanId: string | null;
  revisions: PlanRevision[];
  logs: Record<string, DailyLog>;
  selectedThemeId: ThemeId;
  createdAt: string;
  updatedAt: string;
}

export type ThemeId =
  | "neon-terminal"
  | "crimson-breach"
  | "solstice-dark"
  | "solstice-light";

export interface ThemeOption {
  id: ThemeId;
  name: string;
  description: string;
}

export interface HeatmapCell {
  date: string;
  level: 0 | 1 | 2 | 3 | 4;
  score: number;
  maxScore: number;
  completedGoals: number;
  notesPreview: string;
}

export interface GlobalStats {
  totalGoalsAccomplished: number;
  totalPoints: number;
  averageGoalsPerDay: number;
  currentStreak: number;
  longestStreak: number;
  goalRankings: Array<{ goalTitle: string; completions: number }>;
}

export interface WeeklyReviewSummary {
  currentWeekPoints: number;
  previousWeekPoints: number;
  pointDelta: number;
  currentWeekGoals: number;
  previousWeekGoals: number;
  goalDelta: number;
  improvements: string[];
  regressions: string[];
  suggestions: string[];
}
