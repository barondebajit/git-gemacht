import type { WeeklyReviewSummary } from "../types";

interface WeeklyReviewProps {
  summary: WeeklyReviewSummary;
}

function deltaClass(value: number): string {
  if (value > 0) return "delta-positive";
  if (value < 0) return "delta-negative";
  return "delta-neutral";
}

function isZero(items: string[]): boolean { return items.length === 0; }

export function WeeklyReview({ summary }: WeeklyReviewProps): JSX.Element {
  const points_delta = summary.pointDelta;
  const goalDelta = summary.goalDelta;

  return (
    <section className="panel">
      <div className="section-heading">
        <h2>Weekly Review</h2>
        <span>7-day summary</span>
      </div>

      <div className="weekly-deltas">
        <article>
          <h3>Points</h3>
          <p>{summary.currentWeekPoints} this week</p>
          <small className={deltaClass(points_delta)}>
            {points_delta > 0 ? "+" : ""}
            {points_delta} vs previous week ({summary.previousWeekPoints})
          </small>
        </article>
        <article>
          <h3>Goals</h3>
          <p>{summary.currentWeekGoals} completed</p>
          <small className={deltaClass(goalDelta)}>
            {goalDelta > 0 ? "+" : ""}
            {goalDelta} vs previous week ({summary.previousWeekGoals})
          </small>
        </article>
      </div>

      <div className="weekly-columns">
        <div>
          <h3>Improvement Indicators</h3>
          {isZero(summary.improvements) ? (
            <p className="muted-text">No positive movement detected this week.</p>
          ) : (
            <ul>
              {summary.improvements.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3>Regression Alerts</h3>
          {isZero(summary.regressions) ? (
            <p className="muted-text">No regression alerts.</p>
          ) : (
            <ul>
              {summary.regressions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="weekly-suggestions">
        <h3>Rule-Based Suggestions</h3>
        <ul>
          {summary.suggestions.map((suggestion) => (
            <li key={suggestion}>{suggestion}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
