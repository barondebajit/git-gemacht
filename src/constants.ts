import type { Goal, ThemeOption } from "./types";

export const STORAGE_KEY = "git-gemacht:data:v1";

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: "neon-terminal",
    name: "Neon Terminal",
    description: "Default black and green hacker-inspired interface."
  },
  {
    id: "crimson-breach",
    name: "Crimson Breach",
    description: "High-contrast black and red cyber aesthetic."
  },
  {
    id: "solstice-dark",
    name: "Solstice Dark",
    description: "Dark gradient theme with blue tones."
  },
  {
    id: "solstice-light",
    name: "Solstice Light",
    description: "Light blue-toned palette with soft contrast."
  }
];

export const MAX_GOALS_PER_PLAN = 10;

export const DEFAULT_GOALS: Goal[] = [
  { id: "goal-deep-work", title: "Deep work session (60m)", difficulty: 3 },
  { id: "goal-workout", title: "Workout or mobility", difficulty: 2 },
  { id: "goal-reading", title: "Read 20+ minutes", difficulty: 1 }
];

export const DIFFICULTY_LABEL: Record<number, string> = {
  1: "Light",
  2: "Medium",
  3: "Hard"
};
