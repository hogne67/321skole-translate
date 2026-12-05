import type { AssignmentDoc, ParentReviewDoc, SubmissionDoc } from "./familyAssignments";
import type { FamilyGoalProgress } from "./parentGoals";

export const FAMILY_INVITE_MINUTES = 30;
export const FAMILY_QR_IMAGE_SIZE = 512;
export const FAMILY_DEVICE_DAYS = 90;
export const FAMILY_DEVICE_RENEWAL_WINDOW_DAYS = 7;
export const FAMILY_DEVICE_LIMIT = 12;
export const FAMILY_DEVICE_NAME_MAX_LENGTH = 40;
export const FAMILY_LINK_TOKEN = /^[A-Za-z0-9_-]{43}$/;
export const CHILD_START_URL_KEY = "321skole.childStartUrl";

export type FamilyDevice = {
    id: string;
    createdAt: number;
    expiresAt: number;
    name?: string;
    lastUsedAt?: number;
    renewed?: true;
};
export type FamilyDeviceStatus = {
    inviteExpiresAt: number | null;
    inviteName?: string;
    inviteReplacesDeviceId?: string;
    devices: FamilyDevice[];
};
export type FamilyRoomSummary = { title?: string; activeLessonId?: string; activeGoalId?: string };
export type FamilyGreetingStatus = "waiting" | "opened" | null;
export const FAMILY_GREETING_REPLIES = ["thanks", "together"] as const;
export type FamilyGreetingReply = typeof FAMILY_GREETING_REPLIES[number];
export type FamilyGreetingReceipt = { status: FamilyGreetingStatus; reply?: FamilyGreetingReply };
type FamilyGreetingReplyState = { revision: string; reply: FamilyGreetingReply | null };

export function readFamilyGreetingReply(value: unknown): FamilyGreetingReply | null {
    return value === "thanks" || value === "together" ? value : null;
}

export type FamilyGreetingSummary = {
    id: string;
    title: string;
    sentAt: number;
    excerpt?: string;
    unread: boolean;
};

export type FamilyRoomData = {
    room: FamilyRoomSummary;
    device: { number: number; name?: string; expiresAt: number };
    goals: FamilyGoalProgress[];
    archivedGreetings?: FamilyGreetingSummary[];
    assignments: Array<{
        id: string;
        data: AssignmentDoc & { updatedAt: number; createdAt: number };
        progress: {
            status: string | null;
            hasAiFeedback: boolean;
            autoSummary: string | null;
            updatedAtMillis: number;
        };
        hasParentFeedback: boolean;
        unreadFeedbackAt: number | null;
        greetingAt?: number;
        greetingExcerpt?: string;
    }>;
};

export type FamilyAssignmentData = {
    room: FamilyRoomSummary;
    assignment: AssignmentDoc;
    submission: SubmissionDoc | null;
    parentReview: ParentReviewDoc | null;
    unreadFeedbackRevision: string | null;
    greeting?: FamilyGreetingReplyState;
    revision: string | null;
};

export type FamilyGreetingData = {
    review: ParentReviewDoc;
    unreadFeedbackRevision: string | null;
    greeting?: FamilyGreetingReplyState;
};

export const FAMILY_GREETING_ID = "parent-greeting";
export const CHILD_PREVIEW_PARAM = "preview";

export function childRoomHref(spaceId: string, assignmentId?: string, preview = false) {
    const room = "/child/spaces/" + encodeURIComponent(spaceId);
    const path = assignmentId ? room + "/assignments/" + encodeURIComponent(assignmentId) : room;
    return preview ? path + "?" + CHILD_PREVIEW_PARAM + "=parent" : path;
}

export function familyDeviceDaysLeft(expiresAt: number, now: number) {
    return Math.ceil((expiresAt - now) / 86_400_000);
}

export function familyDeviceApi(spaceId: string) {
    return "/api/child/rooms/" + encodeURIComponent(spaceId);
}

export function rememberChildRoom() {
    try {
        window.localStorage.setItem(CHILD_START_URL_KEY, window.location.pathname);
    } catch {
        // The device session works even when local storage is unavailable.
    }
}
