import { nearestEnteredStop, type GuidePosition } from "./arrival";
import type { GuideStop } from "./guide";

// One live walk or one uninterrupted stretch of a simulation. Only stop IDs
// are kept. The preview can deliver many fixes before React renders again.
export class WalkArrivals {
  private zone = "";
  private readonly stops = new Map<string, "visited" | "played">();

  enter(stops: GuideStop[], fix: GuidePosition) {
    const stop = nearestEnteredStop(stops, fix);
    if (!stop) {
      // An inaccurate fix inside a zone does not prove the walker left it.
      if (this.zone && !nearestEnteredStop(stops, { ...fix, accuracy: 0 })) this.leave();
      return;
    }
    if (this.zone === stop.id) return;
    this.zone = stop.id;
    const first = !this.stops.has(stop.id);
    if (first) this.stops.set(stop.id, "visited");
    return { stop, first };
  }

  leave() {
    this.zone = "";
  }

  markPlaying(id: string) {
    if (this.stops.has(id)) this.stops.set(id, "played");
  }

  canPlay(id: string) {
    return this.zone === id && this.stops.get(id) === "visited";
  }
}
