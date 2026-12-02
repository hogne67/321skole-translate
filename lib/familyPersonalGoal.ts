import type { FamilyActivityGoal } from "./familyActivityGoal";

export type FamilyPersonalGoal = FamilyActivityGoal;

export type PersonalGoalChange =
    | { action: "create"; revision: string | null; title: string; target: number }
    | { action: "edit"; revision: string; title: string; target: number }
    | { action: "record" | "complete" | "end"; revision: string };
