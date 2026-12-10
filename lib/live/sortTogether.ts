export type SortActivity = {
  title: string;
  groups: { id: string; label: string }[];
  cards: { id: string; label: string }[];
};
export type SortAnswers = Record<string, string>;
export type SortResponse = { id: string; answers: SortAnswers };
export type SortDraft = { title: string; groups: string[]; cards: string };
export type SortValidation = "title" | "groups" | "cards";

export function prepareSortActivity(draft: SortDraft): { activity: SortActivity; error?: never } | { error: SortValidation; activity?: never } {
  const clean = (text: string) => text.trim().replace(/\s+/g, " ");
  const title = clean(draft.title);
  const groups = draft.groups.map(clean);
  const cards = draft.cards.split(/\r?\n/).map(clean).filter(Boolean);
  if (!title || title.length > 140) return { error: "title" };
  if (groups.length < 2 || groups.length > 4 || groups.some(label => !label || label.length > 40) || new Set(groups.map(label => label.toLocaleLowerCase())).size !== groups.length) return { error: "groups" };
  if (cards.length < 2 || cards.length > 12 || cards.some(label => label.length > 110)) return { error: "cards" };
  return { activity: { title, groups: groups.map((label, index) => ({ id: "group-" + index, label })), cards: cards.map((label, index) => ({ id: "card-" + index, label })) } };
}

export function completeSort(activity: SortActivity, answers: SortAnswers): boolean {
  return activity.cards.every(card => activity.groups.some(group => group.id === answers[card.id]));
}

export function sortDistribution(activity: SortActivity, responses: SortResponse[], cardId: string) {
  const counts = activity.groups.map(group => ({ ...group, count: 0, percent: 0 }));
  for (const response of responses) {
    const group = counts.find(group => group.id === response.answers[cardId]);
    if (group) group.count += 1;
  }
  const total = counts.reduce((sum, group) => sum + group.count, 0);
  return { total, groups: counts.map(group => ({ ...group, percent: total ? Math.round(group.count / total * 100) : 0 })) };
}

/** Synthetic answers for the design preview, never classroom submissions. */
export function exampleSortResponses(activity: SortActivity, round: number): SortResponse[] {
  return Array.from({ length: 12 }, (_, person) => ({
    id: "example-" + person,
    answers: Object.fromEntries(activity.cards.map((card, index) => {
      const uncertain = round === 1 ? person % (index === 3 ? 2 : 5) === 0 : person === 11;
      const group = (index + (uncertain ? 1 : 0)) % activity.groups.length;
      return [card.id, activity.groups[group].id];
    })),
  }));
}
