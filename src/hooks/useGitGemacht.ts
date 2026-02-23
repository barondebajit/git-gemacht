import { useCallback, useEffect, useMemo, useState } from "react";
import type { AppData, DailyLog, Goal, Plan, ThemeId } from "../types";
import { nowISO, todayISO } from "../lib/date";
import {
  activatePlanFromToday,
  createPlan,
  deletePlan,
  ensureLogForDate,
  normalizeAppData,
  refreshLogSnapshotForDate,
  sanitizePlanGoals,
} from "../lib/domain";
import { bootstrapAppData, saveAppData } from "../lib/storage";

interface UseGitGemachtResult {
  data: AppData | null;
  loading: boolean;
  error: string | null;
  today: string;
  getLog: (date: string) => DailyLog | null;
  createPlan: (name: string) => string | null;
  savePlan: (planId: string, plan_name: string, goals: Goal[]) => void;
  deletePlan: (plan_id: string) => void;
  activatePlan: (planId: string) => void;
  toggleGoal: (date: string, goal_id: string) => void;
  setNotes: (date: string, notes: string) => void;
  setTheme: (themeId: ThemeId) => void;
}

export function useGitGemacht(): UseGitGemachtResult {
  const [data, setData] = useState<AppData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const today = useMemo(() => todayISO(),[]);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const loadedData = await bootstrapAppData();
        //const is_newly_bootstrapped = !loadedData.updatedAt;
        const normalized_data = normalizeAppData(loadedData);
        const { data: withToday } = ensureLogForDate(normalized_data, today);
        await saveAppData(withToday);
        if (!mounted) return;
        setData(withToday);
      } catch (unknown_error) {
        if (!mounted) return;
        setError(unknown_error instanceof Error ? unknown_error.message : "Failed to load data.");
      } finally {
        if (mounted) setLoading(false)
      }
    })();
    return () => {
      mounted = false;
    };
  }, [today]);

  const commit = useCallback((updater: (current: AppData) => AppData) => {
    setData((current) => {
      if (!current) return current;
      const next_state = updater(current);
      void saveAppData(next_state);
      return next_state;
    });

    //const next_state = updater(data ?? ({} as AppData));
    //void saveAppData(next_state);
  }, []);

  const getLog = useCallback(
    (date: string): DailyLog | null => {
      if (!data) return null;
      return data.logs[date] ?? null;
    },
    [data]
  );

  const handleCreatePlan = useCallback(
    (name: string) => {
      if (!data) return null;
      let createdPlan_id: string | null = null;
      commit((current) => {
        const fresh_plan = createPlan(current, name);
        createdPlan_id = fresh_plan.plans[fresh_plan.plans.length - 1]?.id ?? null;
        return fresh_plan;
      });
      return createdPlan_id;
    },
    [commit, data]
  );

  const handleSavePlan = useCallback(
    (planId: string, name: string, goals: Goal[]) => {
      commit((current) => {
        const plan = current.plans.find((item) => item.id === planId);
        if (!plan) return current;
        const sanitizedGoals = sanitizePlanGoals(goals);
        const edit_timestamp = nowISO();
        const next_plan: Plan = {
          ...plan,
          name: name.trim() || "Untitled Plan",
          goals: sanitizedGoals,
          updatedAt: edit_timestamp
        };

        let next_data: AppData = {
          ...current,
          plans: current.plans.map((item) => (item.id === next_plan.id ? next_plan : item)),
          updatedAt: edit_timestamp
        };

        if (next_data.activePlanId === planId) {
          next_data = activatePlanFromToday(next_data, planId);
          next_data = refreshLogSnapshotForDate(next_data, today);
        }
        return next_data;
      });
    },
    [commit, today]
  );

  const handleDeletePlan = useCallback((plan_id: string) => { commit((current) => deletePlan(current, plan_id)); }, [commit]);

  const handleActivatePlan = useCallback(
    (planId: string) => {
      commit((current) => {
        let next_data = activatePlanFromToday(current, planId);
        next_data = refreshLogSnapshotForDate(next_data, today);
        return next_data;
      });
    },
    [commit, today]
  );

  const handleToggleGoal = useCallback(
    (date: string, goal_id: string) => {
      commit((current) => {
        const ensuredLog = ensureLogForDate(current,date);
        const goal_exists = ensuredLog.log.goalSnapshot.some((goal) => goal.id === goal_id);
        if (!goal_exists) return ensuredLog.data;

        const alreadyCompleted = ensuredLog.log.completedGoalIds.includes(goal_id);
        const completed_goal_ids = alreadyCompleted
          ? ensuredLog.log.completedGoalIds.filter((id) => id !== goal_id)
          : [...ensuredLog.log.completedGoalIds, goal_id];

        const next_log: DailyLog = {
          ...ensuredLog.log,
          completedGoalIds: completed_goal_ids,
          updatedAt: nowISO()
        };

        return {
          ...ensuredLog.data,
          logs: {
            ...ensuredLog.data.logs,
            [date]: next_log
          },
          updatedAt: nowISO()
        };
      });
    },
    [commit]
  );

  const handleSetNotes = useCallback(
    (date: string, notes: string) => {
      commit((current) => {
        const ensured_data = ensureLogForDate(current, date);
        const nextLog: DailyLog = {
          ...ensured_data.log,
          notes,
          updatedAt: nowISO()
        };
        return {
          ...ensured_data.data,
          logs: {
            ...ensured_data.data.logs,
            [date]: nextLog
          },
          updatedAt: nowISO()
        };
      });
    },
    [commit]
  );

  const handleSetTheme = useCallback(
    (themeId: ThemeId) => {
      commit((current) => ({
        ...current,
        selectedThemeId: themeId,
        updatedAt: nowISO()
      }));
    },
    [commit]
  );

  useEffect(() => {
    if (!data) return;
    document.documentElement.setAttribute("data-theme", data.selectedThemeId);
  }, [data]);

  return {
    data,
    loading,
    error,
    today,
    getLog,
    createPlan: handleCreatePlan,
    savePlan: handleSavePlan,
    deletePlan: handleDeletePlan,
    activatePlan: handleActivatePlan,
    toggleGoal: handleToggleGoal,
    setNotes: handleSetNotes,
    setTheme: handleSetTheme
  };
}
