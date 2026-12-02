import type { FamilyActivityGoal } from "./familyActivityGoal";

export type FamilyJointGoalMode = "manual" | "assignments";

export type ManualFamilyJointGoal = FamilyActivityGoal & {
    mode?: never;
    registration: { id: string; status: "pending" | "confirmed" | "rejected" } | null;
};

export type AssignmentFamilyJointGoal = FamilyActivityGoal & {
    mode: "assignments";
    registration: null;
};

export type FamilyJointGoal = ManualFamilyJointGoal | AssignmentFamilyJointGoal;

export type ParentJointGoalChange =
    | { action: "create"; revision: string | null; title: string; target: number; mode?: FamilyJointGoalMode }
    | { action: "end"; revision: string }
    | { action: "confirm" | "reject"; revision: string; registrationId: string };

export type ChildJointGoalChange = { action: "record"; revision: string };
