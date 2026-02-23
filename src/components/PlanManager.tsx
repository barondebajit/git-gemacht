import { useEffect, useMemo, useState } from "react";
import { DIFFICULTY_LABEL, MAX_GOALS_PER_PLAN } from "../constants";
import { createId } from "../lib/id";
import type { Goal, Plan } from "../types";

interface PlanManagerProps {
  plans: Plan[];
  activePlanId: string | null;
  onCreatePlan: (name: string) => string | null;
  onSavePlan: (plan_id: string, name: string, goals: Goal[]) => void;
  onDeletePlan: (plan_id: string) => void;
  onActivatePlan: (plan_id: string) => void;
}

export function PlanManager({
  plans,
  activePlanId: active_plan_id,
  onCreatePlan,
  onSavePlan,
  onDeletePlan,
  onActivatePlan
}: PlanManagerProps): JSX.Element {
  const [selected_plan_id, setSelectedPlanId] = useState<string | null>(active_plan_id);
  const [new_plan_name, setNewPlanName] = useState("");
  const [draft_name, setDraftName] = useState("");
  const [draft_goals, setDraftGoals] = useState<Goal[]>([]);
  const [status_message, setStatusMessage] = useState("");

  const selected_plan = useMemo(
    () => plans.find((plan) => plan.id === selected_plan_id) ?? plans[0] ?? null,
    [plans, selected_plan_id]
  );

  useEffect(() => {
    if (!selected_plan) return;
    setSelectedPlanId(selected_plan.id);
    setDraftName(selected_plan.name);
    setDraftGoals(selected_plan.goals.map((goal) => ({ ...goal })));
  }, [selected_plan]);

  const createPlan = () => {
    const created_id = onCreatePlan(new_plan_name);
    setNewPlanName("");
    if (created_id) {
      setSelectedPlanId(created_id);
      setStatusMessage("New plan created.");
    }
  };

  const addGoal = () => {
    if (draft_goals.length >= MAX_GOALS_PER_PLAN) return;
    setDraftGoals((current) => [
      ...current,
      {
        id: createId("goal"),
        title: "",
        difficulty: 1
      }
    ]);
  };

  const removeGoal = (goal_id: string) => {
    setDraftGoals((current) => current.filter((goal) => goal.id !== goal_id));
  };

  const updateGoal = (goal_id: string, field: "title" | "difficulty", value: string) => {
    setDraftGoals((current) =>
      current.map((goal) => {
        if (goal.id !== goal_id) return goal;
        if (field === "title") {
          return { ...goal, title: value };
        }
        return {
          ...goal,
          difficulty: Number(value) === 3 ? 3 : Number(value) === 2 ? 2 : 1
        };
      })
    );
  };

  const save = () => {
    if (!selected_plan) return;
    onSavePlan(selected_plan.id, draft_name, draft_goals);
    setStatusMessage(
      selected_plan.id === active_plan_id ? "Saved. Active plan updated for today." : "Plan saved."
    );
  };

  const activate = () => {
    if (!selected_plan) return;
    onActivatePlan(selected_plan.id);
    setStatusMessage("Active plan updated for today.");
  };

  const removePlan = () => {
    if (!selected_plan) return;
    onDeletePlan(selected_plan.id);
    setStatusMessage("Plan deleted.");
  };

  return (
    <section className="panel">
      <div className="section-heading">
        <h2>Plan Management</h2>
        <span>{plans.length} plan(s)</span>
      </div>

      <div className="plan-create-row">
        <input
          type="text"
          value={new_plan_name}
          onChange={(event) => setNewPlanName(event.target.value)}
          placeholder="New reusable plan name"
          maxLength={60}
        />
        <button type="button" onClick={createPlan}>
          Add Plan
        </button>
      </div>

      <div className="plan-shell">
        <div className="plan-list">
          {plans.map((plan) => {
            const active = plan.id === active_plan_id;
            const selected = plan.id === selected_plan?.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setSelectedPlanId(plan.id)}
                className={`plan-list-item ${selected ? "selected" : ""}`}
              >
                <span>{plan.name}</span>
                <small>{active ? "Active" : "Template"}</small>
              </button>
            );
          })}
        </div>

        {selected_plan ? (
          <div className="plan-editor">
            <label>
              Plan Name
              <input
                type="text"
                value={draft_name}
                onChange={(event) => setDraftName(event.target.value)}
                maxLength={60}
              />
            </label>

            <div className="goal-header">
              <h3>Goals ({draft_goals.length}/{MAX_GOALS_PER_PLAN})</h3>
              <button type="button" onClick={addGoal} disabled={draft_goals.length >= MAX_GOALS_PER_PLAN}>
                + Goal
              </button>
            </div>

            <div className="goal-list">
              {draft_goals.length === 0 ? (
                <p className="muted-text">No goals yet. Add at least one goal to activate this plan.</p>
              ) : null}
              {draft_goals.map((goal) => (
                <div className="goal-row" key={goal.id}>
                  <input
                    type="text"
                    value={goal.title}
                    onChange={(event) => updateGoal(goal.id, "title", event.target.value)}
                    placeholder="Goal title"
                    maxLength={80}
                  />
                  <select
                    value={goal.difficulty}
                    onChange={(event) => updateGoal(goal.id, "difficulty", event.target.value)}
                  >
                    <option value={1}>{DIFFICULTY_LABEL[1]}</option>
                    <option value={2}>{DIFFICULTY_LABEL[2]}</option>
                    <option value={3}>{DIFFICULTY_LABEL[3]}</option>
                  </select>
                  <button type="button" onClick={() => removeGoal(goal.id)} className="danger">
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="button-row">
              <button type="button" onClick={save}>
                Save Plan
              </button>
              <button type="button" onClick={activate} disabled={selected_plan.id === active_plan_id}>
                Set Active
              </button>
              <button type="button" onClick={removePlan} className="danger" disabled={plans.length <= 1}>
                Delete
              </button>
            </div>
            <p className="muted-text">Edits to the active plan and activation changes apply immediately from today.</p>
            {status_message ? <p className="inline-status">{status_message}</p> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
