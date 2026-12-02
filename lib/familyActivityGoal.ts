import { familyDeviceApi } from "./familyDevice";

export const FAMILY_GOAL_TITLE_LIMIT = 100;
export const FAMILY_GOAL_TARGET_LIMIT = 100;

export type FamilyActivityGoal = {
    revision: string;
    title: string;
    target: number;
    done: number;
    status: "active" | "completed" | "ended";
};

export function familyActivityGoalApi(spaceId: string, parent: boolean, goal: "personal-goal" | "joint-goal") {
    const room = parent ? "/api/parent/spaces/" + encodeURIComponent(spaceId) : familyDeviceApi(spaceId);
    return room + "/" + goal;
}
