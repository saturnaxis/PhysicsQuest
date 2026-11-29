export const DISCOVERY_GAP_MS = 1500;
export const DISCOVERY_RECALL_MS = 7000;
export const DISCOVERY_FADE_MS = 250;

export function discoverySummary(body: string): string {
  return body.split(/(?<=[.!?])\s/, 1)[0];
}

export function discoveryDuration(summary: string, recalled = false): number {
  if (recalled) return DISCOVERY_RECALL_MS;
  const words = summary.trim().split(/\s+/).filter(Boolean).length;
  return words <= 12 ? 3000 : words <= 22 ? 4000 : 5000;
}

// Per-expedition presentation state only: journal recording and rewards are separate.
export class DiscoverySequence<T> {
  private pending: T[] = [];
  private latest?: T;
  private active?: 'automatic' | 'recall';
  private readyAt = 0;

  reset() {
    this.pending = [];
    this.latest = undefined;
    this.active = undefined;
    this.readyAt = 0;
  }

  // Return true when a newly earned discovery should interrupt a recalled card.
  enqueue(item: T): boolean {
    this.pending.push(item);
    return this.active === 'recall';
  }

  next(now: number): T | undefined {
    if (this.active || now < this.readyAt || !this.pending.length) return;
    const item = this.pending.shift()!;
    this.latest = item;
    this.active = 'automatic';
    return item;
  }

  recall(): T | undefined {
    if (this.active || this.pending.length || this.latest === undefined) return;
    this.active = 'recall';
    return this.latest;
  }

  finish(now: number) {
    if (!this.active) return;
    this.active = undefined;
    this.readyAt = now + DISCOVERY_GAP_MS;
  }
}
