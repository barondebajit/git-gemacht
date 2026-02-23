import { DEFAULT_GOALS, MAX_GOALS_PER_PLAN } from "../constants";
import type { AppData, DailyLog, Difficulty, Goal, Plan, PlanRevision, ThemeId } from "../types";
import { nowISO, todayISO, isOnOrBefore } from "./date";
import { createId } from "./id";

const SCHEMA_VERSION = 1;

function clampDifficulty(value: number): Difficulty {
  if (value <= 1) return 1;
  if (value === 2) return 2;
  return 3;
}

export function cloneGoals(goals: Goal[]): Goal[] {
  return goals.map((goal) => ({
    id: goal.id,
    title: goal.title,
    difficulty: goal.difficulty
  }));
}

function sanitizeGoals(goals: Goal[]): Goal[] {
  const cleaned: Goal[] = [];
  for (const goal of goals) {
    const title = goal.title.trim();
    if (!title) continue;
    cleaned.push({
      id: goal.id || createId("goal"),
      title,
      difficulty: clampDifficulty(goal.difficulty)
    });
    if (cleaned.length >= MAX_GOALS_PER_PLAN) break;
  }
  return cleaned;
}

function fallbackTheme(value: unknown): ThemeId {
  if (
    value === "neon-terminal" ||
    value === "crimson-breach" ||
    value === "solstice-dark" ||
    value === "solstice-light"
  ) {
    return value;
  }
  return "neon-terminal";
}

export function createDefaultPlan(timestamp: string = nowISO()): Plan {
  return {
    id: createId("plan"),
    name: "Core Routine",
    goals: cloneGoals(DEFAULT_GOALS),
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function createRevision(plan: Plan, effective_from: string, timestamp: string): PlanRevision {
  return {
    id: createId("rev"),
    planId: plan.id,
    name: plan.name,
    goals: cloneGoals(plan.goals),
    effectiveFrom: effective_from,
    createdAt: timestamp
  };
}

export function createInitialData(): AppData {
  const timestamp = nowISO();
  const default_plan = createDefaultPlan(timestamp);
  const revision = createRevision(default_plan, todayISO(), timestamp);
  return {
    schemaVersion: SCHEMA_VERSION,
    plans: [default_plan],
    activePlanId: default_plan.id,
    revisions: [revision],
    logs: {},
    selectedThemeId: "neon-terminal",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function normalizePlan(raw: Partial<Plan>, fallback_name: string): Plan {
  const timestamp = nowISO();
  const goals_input = Array.isArray(raw.goals) ? raw.goals : [];
  const goals = sanitizeGoals(
    goals_input.map((goal) => ({
      id: goal.id ?? createId("goal"),
      title: goal.title ?? "",
      difficulty: clampDifficulty((goal.difficulty as number | undefined) ?? 1)
    }))
  );
  return {
    id: raw.id ?? createId("plan"),
    name: (raw.name ?? fallback_name).trim() || fallback_name,
    goals,
    createdAt: raw.createdAt ?? timestamp,
    updatedAt: raw.updatedAt ?? timestamp
  };
}

function normalizeRevision(raw: Partial<PlanRevision>): PlanRevision | null {
  if (!raw.planId || !raw.effectiveFrom) return null;
  const goals_input = Array.isArray(raw.goals) ? raw.goals : [];
  const goals = sanitizeGoals(
    goals_input.map((goal) => ({
      id: goal.id ?? createId("goal"),
      title: goal.title ?? "",
      difficulty: clampDifficulty((goal.difficulty as number | undefined) ?? 1)
    }))
  );
  return {
    id: raw.id ?? createId("rev"),
    planId: raw.planId,
    name: (raw.name ?? "Plan").trim() || "Plan",
    goals,
    effectiveFrom: raw.effectiveFrom,
    createdAt: raw.createdAt ?? nowISO()
  };
}

function normalizeLog(raw: Partial<DailyLog>, date: string): DailyLog {
  const goal_snapshot_input = Array.isArray(raw.goalSnapshot) ? raw.goalSnapshot : [];
  const goal_snapshot = sanitizeGoals(
    goal_snapshot_input.map((goal) => ({
      id: goal.id ?? createId("goal"),
      title: goal.title ?? "",
      difficulty: clampDifficulty((goal.difficulty as number | undefined) ?? 1)
    }))
  );

  const completed_goal_ids = Array.isArray(raw.completedGoalIds)
    ? raw.completedGoalIds.filter((id): id is string => typeof id === "string")
    : [];

  return {
    date,
    goalSnapshot: goal_snapshot,
    completedGoalIds: completed_goal_ids,
    notes: typeof raw.notes === "string" ? raw.notes : "",
    updatedAt: raw.updatedAt ?? nowISO()
  };
}

export function normalizeAppData(raw: unknown): AppData {
  if (!raw || typeof raw !== "object") {
    return createInitialData();
  }

  const candidate = raw as Partial<AppData>;
  const plans_input = Array.isArray(candidate.plans) ? candidate.plans : [];
  const plans = plans_input.length
    ? plans_input.map((plan, index) => normalizePlan(plan, `Plan ${index + 1}`))
    : [createDefaultPlan()];

  const plan_ids = new Set(plans.map((plan) => plan.id));
  const active_plan_id = candidate.activePlanId && plan_ids.has(candidate.activePlanId)
    ? candidate.activePlanId
    : plans[0]?.id ?? null;

  const revisions_input = Array.isArray(candidate.revisions) ? candidate.revisions : [];
  const revisions = revisions_input
    .map((revision) => normalizeRevision(revision))
    .filter((revision): revision is PlanRevision => Boolean(revision))
    .filter((revision) => plan_ids.has(revision.planId))
    .sort((a, b) => {
      if (a.effectiveFrom === b.effectiveFrom) {
        return a.createdAt.localeCompare(b.createdAt);
      }
      return a.effectiveFrom.localeCompare(b.effectiveFrom);
    });

  const logs: Record<string, DailyLog> = {};
  const logs_input = candidate.logs && typeof candidate.logs === "object" ? candidate.logs : {};
  for (const [date, value] of Object.entries(logs_input)) {
    logs[date] = normalizeLog(value, date);
  }

  let normalized: AppData = {
    schemaVersion: SCHEMA_VERSION,
    plans,
    activePlanId: active_plan_id,
    revisions,
    logs,
    selectedThemeId: fallbackTheme(candidate.selectedThemeId),
    createdAt: candidate.createdAt ?? nowISO(),
    updatedAt: candidate.updatedAt ?? nowISO()
  };

  normalized = ensureRevisionExists(normalized);
  normalized = hydrateMissingSnapshots(normalized);
  return normalized;
}

export function ensureRevisionExists(data: AppData): AppData {
  if (data.revisions.length > 0) return data;
  const active_plan = data.plans.find((plan) => plan.id === data.activePlanId) ?? data.plans[0];
  if (!active_plan) return data;
  const revision = createRevision(active_plan, todayISO(), nowISO());
  return {
    ...data,
    revisions: [revision],
    updatedAt: nowISO()
  };
}

export function getPlanForDate(data: AppData, date: string): PlanRevision | null {
  let selected: PlanRevision | null = null;
  for (const revision of data.revisions) {
    if (!isOnOrBefore(revision.effectiveFrom, date)) continue;
    if (!selected || selected.effectiveFrom <= revision.effectiveFrom) {
      selected = revision;
    }
  }
  return selected;
}

function hydrateMissingSnapshots(data: AppData): AppData {
  let mutated = false;
  const next_logs: Record<string, DailyLog> = { ...data.logs };
  for (const [date, log] of Object.entries(data.logs)) {
    if (log.goalSnapshot.length > 0) continue;
    const revision = getPlanForDate(data, date);
    if (!revision) continue;
    mutated = true;
    next_logs[date] = {
      ...log,
      goalSnapshot: cloneGoals(revision.goals)
    };
  }
  if (!mutated) return data;
  return {
    ...data,
    logs: next_logs,
    updatedAt: nowISO()
  };
}

export function ensureLogForDate(data: AppData, date: string): { data: AppData; log: DailyLog } {
  const existing = data.logs[date];
  if (existing) {
    return { data, log: existing };
  }
  const revision = getPlanForDate(data, date);
  const log: DailyLog = {
    date,
    goalSnapshot: revision ? cloneGoals(revision.goals) : [],
    completedGoalIds: [],
    notes: "",
    updatedAt: nowISO()
  };
  const next: AppData = {
    ...data,
    logs: {
      ...data.logs,
      [date]: log
    },
    updatedAt: nowISO()
  };
  return { data: next, log };
}

export function activatePlanFromToday(data: AppData, plan_id: string): AppData {
  const plan = data.plans.find((item) => item.id === plan_id);
  if (!plan) return data;

  const effective_from = todayISO();
  const timestamp = nowISO();
  const revision = createRevision(plan, effective_from, timestamp);

  const filtered = data.revisions.filter((item) => item.effectiveFrom < effective_from);
  const revisions = [...filtered, revision].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));

  return {
    ...data,
    activePlanId: plan_id,
    revisions,
    updatedAt: timestamp
  };
}

function sameSnapshot(left: Goal[], right: Goal[]): boolean {
  if (left.length !== right.length) return false;
  for (let i = 0; i < left.length; i += 1) {
    const a = left[i];
    const b = right[i];
    if (!a || !b) return false;
    if (a.id !== b.id || a.title !== b.title || a.difficulty !== b.difficulty) {
      return false;
    }
  }
  return true;
}

function sameCompletionIds(left: string[], right: string[]): boolean {
  if (left.length !== right.length) return false;
  for (let i = 0; i < left.length; i += 1) {
    if (left[i] !== right[i]) return false;
  }
  return true;
}

export function refreshLogSnapshotForDate(data: AppData, date: string): AppData {
  const existing_log = data.logs[date];
  if (!existing_log) return data;

  const revision = getPlanForDate(data, date);
  if (!revision) return data;

  const goal_snapshot = cloneGoals(revision.goals);
  const goal_ids = new Set(goal_snapshot.map((goal) => goal.id));
  const completed_goal_ids = existing_log.completedGoalIds.filter((goal_id) => goal_ids.has(goal_id));

  if (
    sameSnapshot(existing_log.goalSnapshot, goal_snapshot) &&
    sameCompletionIds(existing_log.completedGoalIds, completed_goal_ids)
  ) {
    return data;
  }

  const next_log: DailyLog = {
    ...existing_log,
    goalSnapshot: goal_snapshot,
    completedGoalIds: completed_goal_ids,
    updatedAt: nowISO()
  };

  return {
    ...data,
    logs: {
      ...data.logs,
      [date]: next_log
    },
    updatedAt: nowISO()
  };
}

export function updatePlan(data: AppData, next_plan: Plan): AppData {
  const plans = data.plans.map((plan) => (plan.id === next_plan.id ? next_plan : plan));
  return {
    ...data,
    plans,
    updatedAt: nowISO()
  };
}

export function createPlan(data: AppData, name: string): AppData {
  const timestamp = nowISO();
  const plan: Plan = {
    id: createId("plan"),
    name: name.trim() || "Untitled Plan",
    goals: [],
    createdAt: timestamp,
    updatedAt: timestamp
  };
  return {
    ...data,
    plans: [...data.plans, plan],
    updatedAt: timestamp
  };
}

export function deletePlan(data: AppData, plan_id: string): AppData {
  if (data.plans.length <= 1) return data;
  const plans = data.plans.filter((plan) => plan.id !== plan_id);
  if (plans.length === data.plans.length) return data;

  const active_still_exists = data.activePlanId
    ? plans.some((plan) => plan.id === data.activePlanId)
    : false;
  const active_plan_id = active_still_exists ? data.activePlanId : plans[0]?.id ?? null;
  const revisions = data.revisions.filter((revision) => revision.planId !== plan_id);

  let next: AppData = {
    ...data,
    plans,
    activePlanId: active_plan_id,
    revisions,
    updatedAt: nowISO()
  };

  if (next.revisions.length === 0 && active_plan_id) {
    next = activatePlanFromToday(next, active_plan_id);
  }
  return next;
}

export function sanitizePlanGoals(goals: Goal[]): Goal[] {
  return sanitizeGoals(goals);
}
