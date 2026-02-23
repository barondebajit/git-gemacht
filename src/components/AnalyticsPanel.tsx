import type { GlobalStats } from "../types";

interface AnalyticsPanelProps {
  stats: GlobalStats;
}

function formatAverage(value: number): string {
  return Number.isFinite(value) ? value.toFixed(2) : "0.00";
}

function metricLabel(label: string): string { return label; }

export function AnalyticsPanel({ stats }: AnalyticsPanelProps): JSX.Element {
  const top_rankings = stats.goalRankings.slice(0, 10);
  const hasRankings = top_rankings.length > 0;

  return (
    <section className="panel">
      <div className="section-heading">
        <h2>Analytics</h2>
        <span>Rolling 365 days </span>
      </div>

      <div className="metric-grid">
        <article className="metric-card">
          <strong>{stats.totalGoalsAccomplished}</strong>
          <span>{metricLabel("Total Goals Accomplished")}</span>
        </article>
        <article className="metric-card">
          <strong>{stats.totalPoints}</strong>
          <span>Total Points Earned</span>
        </article>
        <article className="metric-card">
          <strong>{formatAverage(stats.averageGoalsPerDay)}</strong>
          <span>Average Goals / Day</span>
        </article>
        <article className="metric-card">
          <strong>{stats.currentStreak}</strong>
          <span>Current Streak</span>
        </article>
        <article className="metric-card">
          <strong>{stats.longestStreak}</strong>
          <span>Longest Streak</span>
        </article>
      </div>

      <div className="rankings">
        <h3>Goal Completion Ranking</h3>
        {!hasRankings ? (
          <p className="muted-text">No completed goals yet.</p>
        ) : (
          <ol>
            {top_rankings.map((item) => (
              <li key={item.goalTitle}>
                <span>{item.goalTitle}</span>
                <strong>{item.completions}</strong>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
