import { useMemo } from "react";
import { buildGlobalStats } from "./lib/analytics";
import { useGitGemacht } from "./hooks/useGitGemacht";
import { DailyExecution } from "./components/DailyExecution";

function openDashboard(): void {
  if (typeof chrome !== "undefined" && chrome.runtime?.openOptionsPage) {
    chrome.runtime.openOptionsPage();
    return;
  }
  window.open("options.html", "_blank");
}

export function PopupApp(): JSX.Element {
  const { data, loading, error, today, getLog, toggleGoal, setNotes } = useGitGemacht();
  const today_log = useMemo(() => (data ? getLog(today) : null), [data, getLog, today]);
  const stats = useMemo(() => (data ? buildGlobalStats(data, 30) : null), [data]);

  if (loading) {
    return (
      <main className="popup-root">
        <p>Loading...</p>
      </main>
    );
  }

  if (error || !data || !stats) {
    return (
      <main className="popup-root">
        <p>{error ?? "Failed to load extension data."}</p>
      </main>
    );
  }

  return (
    <main className="popup-root">
      <header className="popup-header">
        <h1>Git Gemacht</h1>
        <button type="button" onClick={openDashboard}>
          Open Dashboard
        </button>
      </header>

      <div className="popup-metrics">
        <span>30d Points: {stats.totalPoints}</span>
        <span>Current Streak: {stats.currentStreak}</span>
      </div>

      <DailyExecution
        date={today}
        log={today_log}
        compact
        onToggleGoal={(goal_id) => toggleGoal(today, goal_id)}
        onNotesChange={(notes) => setNotes(today, notes)}
      />
    </main>
  );
}
