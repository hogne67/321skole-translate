import type { FamilyActivityGoal } from "./familyActivityGoal";

export type FamilyPersonalGoal = FamilyActivityGoal & { reading?: true };

type PersonalGoalDetails = { title: string; target: number; reading?: boolean };

export type PersonalGoalChange =
    | ({ action: "create"; revision: string | null } & PersonalGoalDetails)
    | ({ action: "edit"; revision: string } & PersonalGoalDetails)
    | { action: "record" | "complete" | "end"; revision: string };
