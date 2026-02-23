import type { AppData, DailyLog, GlobalStats, Goal, HeatmapCell, WeeklyReviewSummary } from "../types";
import { addDays, getLastNDates, todayISO } from "./date";
import { getPlanForDate } from "./domain";

function unique<T>(values: T[]): T[] {
  return Array.from(new Set(values));
}

export function dailyScore(log: DailyLog): number {
  const difficulty_by_goal_id = new Map(log.goalSnapshot.map((goal) => [goal.id, goal.difficulty]));
  const completed_goal_ids = unique(log.completedGoalIds).filter((goal_id) =>
    difficulty_by_goal_id.has(goal_id)
  );
  return completed_goal_ids.reduce((sum, goal_id) => sum + (difficulty_by_goal_id.get(goal_id) ?? 0), 0);
}

export function completedGoals(log: DailyLog): Goal[] {
  const completed_ids = new Set(unique(log.completedGoalIds));
  return log.goalSnapshot.filter((goal) => completed_ids.has(goal.id));
}

function buildVirtualLog(data: AppData, date: string): DailyLog {
  const existing = data.logs[date];
  if (existing) return existing;
  const revision = getPlanForDate(data, date);
  return {
    date,
    goalSnapshot: revision?.goals ?? [],
    completedGoalIds: [],
    notes: "",
    updatedAt: ""
  };
}

function maxScoreForLog(log: DailyLog): number {
  return log.goalSnapshot.reduce((sum, goal) => sum + goal.difficulty, 0);
}

function intensityFromScore(score: number, max_score: number): 0 | 1 | 2 | 3 | 4 {
  if (score <= 0 || max_score <= 0) return 0;
  const ratio = score / max_score;
  if (ratio < 0.25) return 1;
  if (ratio < 0.5) return 2;
  if (ratio < 0.75) return 3;
  return 4;
}

export function buildHeatmapCells(data: AppData, days: number = 365): HeatmapCell[] {
  const dates = getLastNDates(days);
  return dates.map((date) => {
    const log = buildVirtualLog(data, date);
    const score = dailyScore(log);
    const max_score = maxScoreForLog(log);
    const completed_count = completedGoals(log).length;
    const notes_preview = log.notes.trim().slice(0, 80);
    return {
      date,
      level: intensityFromScore(score, max_score),
      score,
      maxScore: max_score,
      completedGoals: completed_count,
      notesPreview: notes_preview
    };
  });
}

export function buildGlobalStats(data: AppData, days: number = 365): GlobalStats {
  const dates = getLastNDates(days);
  let total_goals_accomplished = 0;
  let total_points = 0;
  let active_days = 0;
  let current_streak = 0;
  let longest_streak = 0;
  let rolling_streak = 0;
  const ranking_map = new Map<string, { title: string; completions: number }>();

  for (const date of dates) {
    const log = buildVirtualLog(data, date);
    if (log.goalSnapshot.length > 0) {
      active_days += 1;
    }
    const completed_goals = completedGoals(log);
    const completed_count = completed_goals.length;
    total_goals_accomplished += completed_count;
    total_points += dailyScore(log);

    if (completed_count > 0) {
      rolling_streak += 1;
      longest_streak = Math.max(longest_streak, rolling_streak);
      for (const goal of completed_goals) {
        const trimmed_title = goal.title.trim() || goal.title;
        const key = trimmed_title.toLowerCase();
        const current = ranking_map.get(key);
        if (current) {
          ranking_map.set(key, { ...current, completions: current.completions + 1 });
        } else {
          ranking_map.set(key, { title: trimmed_title, completions: 1 });
        }
      }
    } else {
      rolling_streak = 0;
    }
  }

  for (let index = dates.length - 1; index >= 0; index -= 1) {
    const log = buildVirtualLog(data, dates[index]);
    if (completedGoals(log).length > 0) {
      current_streak += 1;
    } else {
      break;
    }
  }

  const goal_rankings = Array.from(ranking_map.values())
    .map((item) => ({
      goalTitle: item.title,
      completions: item.completions
    }))
    .sort((a, b) => {
      if (a.completions === b.completions) {
        return a.goalTitle.localeCompare(b.goalTitle);
      }
      return b.completions - a.completions;
    });

  return {
    totalGoalsAccomplished: total_goals_accomplished,
    totalPoints: total_points,
    averageGoalsPerDay: active_days > 0 ? total_goals_accomplished / active_days : 0,
    currentStreak: current_streak,
    longestStreak: longest_streak,
    goalRankings: goal_rankings
  };
}

function sumLogs(
  data: AppData,
  dates: string[]
): { points: number; goals: number; hard_completion_rate: number; zero_days: number } {
  let points = 0;
  let goals = 0;
  let hard_completed = 0;
  let hard_total = 0;
  let zero_days = 0;

  for (const date of dates) {
    const log = buildVirtualLog(data, date);
    const complete = completedGoals(log);
    if (complete.length === 0) {
      zero_days += 1;
    }
    goals += complete.length;
    points += dailyScore(log);
    hard_completed += complete.filter((goal) => goal.difficulty === 3).length;
    hard_total += log.goalSnapshot.filter((goal) => goal.difficulty === 3).length;
  }

  const hard_completion_rate = hard_total > 0 ? hard_completed / hard_total : 1;
  return { points, goals, hard_completion_rate, zero_days };
}

export function buildWeeklyReview(data: AppData): WeeklyReviewSummary {
  const end = todayISO();
  const current_week = getLastNDates(7, end);
  const previous_start = addDays(current_week[0], -7);
  const previous_week = getLastNDates(7, addDays(previous_start, 6));

  const current = sumLogs(data, current_week);
  const previous = sumLogs(data, previous_week);

  const point_delta = current.points - previous.points;
  const goal_delta = current.goals - previous.goals;

  const improvements: string[] = [];
  const regressions: string[] = [];
  const suggestions: string[] = [];

  if (point_delta > 0) {
    improvements.push(`Weekly points increased by ${point_delta}.`);
  } else if (point_delta < 0) {
    regressions.push(`Weekly points dropped by ${Math.abs(point_delta)}.`);
  }

  if (goal_delta > 0) {
    improvements.push(`Completed goals increased by ${goal_delta}.`);
  } else if (goal_delta < 0) {
    regressions.push(`Completed goals decreased by ${Math.abs(goal_delta)}.`);
  }

  if (current.zero_days <= 1) {
    improvements.push("Consistency is strong with minimal zero-output days.");
  } else if (current.zero_days >= 3) {
    regressions.push("Regression alert: 3 or more low-output days this week.");
  }

  if (current.points === 0) {
    suggestions.push("Restart momentum by completing one Light goal each day for the next 3 days.");
  } else {
    if (point_delta <= 0) {
      suggestions.push("Time-box your highest impact goal in the first 90 minutes of your day.");
    }
    if (current.hard_completion_rate < 0.35) {
      suggestions.push("Split Hard goals into smaller milestones to reduce resistance.");
    }
    if (current.zero_days >= 2) {
      suggestions.push("Create a non-negotiable fallback habit to keep streak continuity.");
    }
  }

  if (suggestions.length === 0) {
    suggestions.push("Maintain the current plan and raise one Light goal to Medium next week.");
  }

  return {
    currentWeekPoints: current.points,
    previousWeekPoints: previous.points,
    pointDelta: point_delta,
    currentWeekGoals: current.goals,
    previousWeekGoals: previous.goals,
    goalDelta: goal_delta,
    improvements,
    regressions,
    suggestions
  };
}
