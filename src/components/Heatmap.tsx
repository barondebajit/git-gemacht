import { useMemo, useState } from "react";
import { humanDate, monthLabel, weekday, weekIndexFromStart } from "../lib/date";
import type { HeatmapCell } from "../types";

interface HeatmapProps {
  cells: HeatmapCell[];
}

function tooltipText(cell: HeatmapCell): string {
  const notes = cell.notesPreview ? `Notes: ${cell.notesPreview}` : "Notes: (none)";
  return [
    humanDate(cell.date),
    `Goals completed: ${cell.completedGoals}`,
    `Points: ${cell.score}/${cell.maxScore}`,
    notes
  ].join("\n");
}

export function Heatmap({ cells }: HeatmapProps): JSX.Element {
  const [hovered, setHovered] = useState<HeatmapCell | null>(null);
  const layout = useMemo(() => {
    if (!cells.length) {
      return {
        total_columns: 0,
        month_ticks: [] as Array<{ key: string; label: string; column: number }>,
        positioned_cells: [] as Array<HeatmapCell & { column: number; row: number }>
      };
    }

    const start_date = cells[0].date;
    const month_boundary_weeks: number[] = [];
    let previous_month_key: string | null = null;

    for (const cell of cells) {
      const month_key = cell.date.slice(0, 7);
      if (month_key === previous_month_key) continue;
      const week = weekIndexFromStart(start_date, cell.date);
      if (previous_month_key !== null && month_boundary_weeks[month_boundary_weeks.length - 1] !== week) {
        month_boundary_weeks.push(week);
      }
      previous_month_key = month_key;
    }

    const offsetForWeek = (week: number): number =>
      month_boundary_weeks.reduce(
        (count, boundary_week) => (boundary_week <= week ? count + 1 : count),
        0
      );

    const positioned_cells = cells.map((cell) => {
      const base_week = weekIndexFromStart(start_date, cell.date);
      const column = base_week + offsetForWeek(base_week) + 1;
      return {
        ...cell,
        column,
        row: weekday(cell.date) + 1
      };
    });

    const month_ticks: Array<{ key: string; label: string; column: number }> = [];
    let last_tick_column = -99;
    const seen_months = new Set<string>();
    for (const cell of cells) {
      const month_key = cell.date.slice(0, 7);
      if (seen_months.has(month_key)) continue;
      seen_months.add(month_key);
      const base_week = weekIndexFromStart(start_date, cell.date);
      const column = base_week + offsetForWeek(base_week) + 1;
      if (column - last_tick_column < 2) continue;
      month_ticks.push({
        key: month_key,
        label: monthLabel(cell.date),
        column
      });
      last_tick_column = column;
    }

    const total_columns = positioned_cells[positioned_cells.length - 1]?.column ?? 0;
    return {
      total_columns,
      month_ticks,
      positioned_cells
    };
  }, [cells]);

  const grid_columns = layout.total_columns > 0 ? `repeat(${layout.total_columns}, 14px)` : undefined;

  return (
    <section className="panel">
      <div className="section-heading">
        <h2>365-Day Heatmap</h2>
        <span>{cells.length} days</span>
      </div>

      <div className="heatmap-wrapper">
        <div className="heatmap-canvas">
          <div className="month-row" style={{ gridTemplateColumns: grid_columns }}>
            {layout.month_ticks.map((tick) => (
              <span key={tick.key} style={{ gridColumnStart: tick.column }}>
                {tick.label}
              </span>
            ))}
          </div>
          <div className="heatmap-grid" style={{ gridTemplateColumns: grid_columns }}>
            {layout.positioned_cells.map((cell) => (
              <button
                type="button"
                key={cell.date}
                title={tooltipText(cell)}
                className={`heat-cell level-${cell.level}`}
                style={{
                  gridColumnStart: cell.column,
                  gridRowStart: cell.row
                }}
                onMouseEnter={() => setHovered(cell)}
                onFocus={() => setHovered(cell)}
              />
            ))}
          </div>
        </div>
      </div>

      {hovered ? (
        <div className="hover-card">
          <strong>{humanDate(hovered.date)}</strong>
          <span>
            {hovered.completedGoals} goals, {hovered.score}/{hovered.maxScore} points
          </span>
          <small>{hovered.notesPreview || "No notes"}</small>
        </div>
      ) : (
        <p className="muted-text">Hover a day to inspect completion details and notes preview.</p>
      )}
    </section>
  );
}
