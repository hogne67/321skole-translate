import type { FamilyActivityGoal } from "./familyActivityGoal";

export type FamilyJointGoal = FamilyActivityGoal & {
    registration: { id: string; status: "pending" | "confirmed" | "rejected" } | null;
};

export type ParentJointGoalChange =
    | { action: "create"; revision: string | null; title: string; target: number }
    | { action: "end"; revision: string }
    | { action: "confirm" | "reject"; revision: string; registrationId: string };

export type ChildJointGoalChange = { action: "record"; revision: string };
