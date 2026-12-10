import type { SortActivity, SortAnswers } from "./sortTogether";

export type SortPhase = "lobby" | "collecting" | "closed" | "finished";
export type SortResult = { cardId: string; total: number; groups: { id: string; label: string; count: number; percent: number }[] };
export type SortSessionView = {
  id: string;
  revision: number;
  code: string;
  activity: SortActivity;
  phase: SortPhase;
  round: 1 | 2;
  resultsVisible: boolean;
  participantCount: number;
  responseCount: number;
  expiresAt: number;
  results: { first: SortResult[]; second: SortResult[] } | null;
  participant: { submitted: boolean; answers: SortAnswers | null } | null;
};
export type SortControl = "start" | "reveal" | "hide" | "retry" | "finish";
