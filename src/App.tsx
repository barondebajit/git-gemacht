import { useMemo } from "react";
import { buildGlobalStats, buildHeatmapCells, buildWeeklyReview } from "./lib/analytics";
import { DailyExecution } from "./components/DailyExecution";
import { Heatmap } from "./components/Heatmap";
import { AnalyticsPanel } from "./components/AnalyticsPanel";
import { WeeklyReview } from "./components/WeeklyReview";
import { PlanManager } from "./components/PlanManager";
import { ThemePanel } from "./components/ThemePanel";
import { useGitGemacht } from "./hooks/useGitGemacht";

export function App(): JSX.Element {
  const { data, loading, error, today, getLog, createPlan, savePlan, deletePlan, activatePlan, toggleGoal, setNotes, setTheme } =
    useGitGemacht();

  const today_log = useMemo(() => (data ? getLog(today) : null), [data, getLog, today]);
  const heatmapCells = useMemo(() => (data ? buildHeatmapCells(data, 365) : []), [data]);
  const stats_data = useMemo(() => (data ? buildGlobalStats(data, 365) : null), [data]);
  const weekly = useMemo(() => (data ? buildWeeklyReview(data) : null), [data]);

  if (loading) {
    return (
      <main className="screen loading-screen">
        <h1>Git Gemacht</h1>
        <p>Loading local data...</p>
      </main>
    );
  }

  if (error || !data || !stats_data || !weekly) {
    return (
      <main className="screen loading-screen">
        <h1>Git Gemacht</h1>
        <p>{error ?? "Unable to initialize app state."}</p>
      </main>
    );
  }

  return (
    <main className="screen">
      <header className="app-header">
        <div className="app-header-top">
          <div>
            <h1>Git Gemacht</h1>
            <p>GitHub-style habit execution, scoring, and review workflow.</p>
          </div>
          <ThemePanel selectedThemeId={data.selectedThemeId} onThemeChange={setTheme} />
        </div>
      </header>

      <div className="app-grid">
        <section className="main-column">
          <DailyExecution
            date={today}
            log={today_log}
            onToggleGoal={(goal_id) => toggleGoal(today, goal_id)}
            onNotesChange={(notes) => setNotes(today,notes)}
          />
          <Heatmap cells={heatmapCells} />
          <AnalyticsPanel stats={stats_data} />
          <WeeklyReview summary={weekly} />
          <PlanManager
            plans={data.plans}
            activePlanId={data.activePlanId}
            onCreatePlan={createPlan}
            onSavePlan={savePlan}
            onDeletePlan={deletePlan}
            onActivatePlan={activatePlan}
          />
        </section>
      </div>
    </main>
  );
}
