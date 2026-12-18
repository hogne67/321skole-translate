import type { Guide, GuideStop } from "./guide";

// Editor metadata belongs to the private teacher draft, never to the shared guide.
export type Reviews = Record<string, "reviewed" | "changed">;

export function reviewKey(stop: Pick<GuideStop, "id">, language: string) {
  return JSON.stringify([stop.id, language]);
}

export function canReview(stop: GuideStop, language: string) {
  const variant = stop.translations?.[language];
  return Boolean(variant && (variant.title.trim() || variant.text.trim())
    && (!stop.title.trim() || variant.title.trim()) && (!stop.text.trim() || variant.text.trim()));
}

export function markReviews(reviews: Reviews, stops: GuideStop[], language: string, checked: boolean) {
  const next = { ...reviews };
  for (const stop of stops) {
    const key = reviewKey(stop, language);
    if (checked && canReview(stop, language)) next[key] = "reviewed";
    else if (!checked) delete next[key];
  }
  return next;
}

export function reconcileReviews(before: Guide, after: Guide, reviews: Reviews): Reviews {
  const next: Reviews = {};
  for (const stop of after.stops) {
    if (!stop.translations) continue;
    const prior = before.stops.find(item => item.id === stop.id);
    if (!prior) continue;
    for (const [language, variant] of Object.entries(stop.translations)) {
      const previous = prior.translations?.[language];
      if (!previous || (!variant.title.trim() && !variant.text.trim())) continue;
      const key = reviewKey(stop, language);
      if (stop.title !== prior.title || stop.text !== prior.text || reviews[key] === "changed") {
        next[key] = "changed";
      } else if (reviews[key] === "reviewed" && variant.title === previous.title && variant.text === previous.text
        && canReview(stop, language)) {
        next[key] = "reviewed";
      }
    }
  }
  return next;
}
