import { dailyScore } from "../lib/analytics";
import { humanDate } from "../lib/date";
import { DIFFICULTY_LABEL } from "../constants";
import type { DailyLog } from "../types";

interface DailyExecutionProps {
  date: string;
  log: DailyLog | null;
  onToggleGoal: (goal_id: string) => void;
  onNotesChange: (notes: string) => void;
  compact?: boolean;
}

export function DailyExecution({
  date,
  log,
  onToggleGoal,
  onNotesChange,
  compact = false
}: DailyExecutionProps): JSX.Element {
  const score = log ? dailyScore(log) : 0;
  const completed = log?.completedGoalIds.length ?? 0;
  const total = log?.goalSnapshot.length ?? 0;

  return (
    <section className={`panel ${compact ? "panel-compact" : ""}`}>
      <div className="section-heading">
        <h2>Daily Execution</h2>
        <span>{humanDate(date)}</span>
      </div>

      <div className="metrics-inline">
        <span>Completed: {completed}/{total}</span>
        <span>Score: {score}</span>
      </div>

      <p className="muted-text">Goal structure is fixed for the day. Only completion and notes can be updated.</p>

      <div className="checklist">
        {log?.goalSnapshot.length ? (
          log.goalSnapshot.map((goal) => {
            const done = log.completedGoalIds.includes(goal.id);
            return (
              <label className={`check-row ${done ? "done" : ""}`} key={goal.id}>
                <input type="checkbox" checked={done} onChange={() => onToggleGoal(goal.id)} />
                <span className="goal-title">{goal.title}</span>
                <small>{DIFFICULTY_LABEL[goal.difficulty]}</small>
              </label>
            );
          })
        ) : (
          <p className="muted-text">No active plan snapshot found for this date.</p>
        )}
      </div>

      <label className="notes-block">
        Notes
        <textarea
          value={log?.notes ?? ""}
          onChange={(event) => onNotesChange(event.target.value)}
          placeholder="What worked, what blocked you, what to adjust tomorrow?"
          rows={compact ? 3 : 5}
          maxLength={1000}
        />
      </label>
    </section>
  );
}
