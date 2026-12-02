import { familyDeviceApi } from "./familyDevice";

export const PERSONAL_GOAL_TITLE_LIMIT = 100;
export const PERSONAL_GOAL_TARGET_LIMIT = 100;

export type FamilyPersonalGoal = {
    revision: string;
    title: string;
    target: number;
    done: number;
    status: "active" | "completed" | "ended";
};

export type PersonalGoalChange =
    | { action: "create"; revision: string | null; title: string; target: number }
    | { action: "edit"; revision: string; title: string; target: number }
    | { action: "record" | "complete" | "end"; revision: string };

export function familyPersonalGoalApi(spaceId: string, parent: boolean) {
    const room = parent ? "/api/parent/spaces/" + encodeURIComponent(spaceId) : familyDeviceApi(spaceId);
    return room + "/personal-goal";
}
