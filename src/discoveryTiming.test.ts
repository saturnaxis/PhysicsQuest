import { describe, expect, it } from 'vitest';
import { DiscoverySequence, discoveryDuration, discoverySummary, DISCOVERY_GAP_MS, DISCOVERY_FADE_MS } from './discoveryTiming';

const words = (count: number) => Array(count).fill('word').join(' ');

describe('discovery presentation', () => {
  it('uses word-count thresholds and a longer recall duration', () => {
    expect([12,13,22,23,40].map(n => discoveryDuration(words(n)))).toEqual([3000,4000,4000,5000,5000]);
    expect(discoveryDuration(words(40), true)).toBe(7000);
    expect(discoveryDuration('  one   two\nthree ')).toBe(3000);
    expect(DISCOVERY_FADE_MS).toBe(250);
    expect(discoverySummary('First sentence. Second sentence.')).toBe('First sentence.');
  });
  it('leaves a full gap before the next queued discovery', () => {
    const cards = new DiscoverySequence<string>();
    cards.enqueue('A'); cards.enqueue('B');
    expect(cards.next(0)).toBe('A');
    expect(cards.next(3000)).toBeUndefined();
    cards.finish(3000);
    expect(cards.next(3000 + DISCOVERY_GAP_MS - 1)).toBeUndefined();
    expect(cards.next(3000 + DISCOVERY_GAP_MS)).toBe('B');
  });
  it('recalls the last displayed card only after it disappears', () => {
    const cards = new DiscoverySequence<string>();
    expect(cards.recall()).toBeUndefined();
    cards.enqueue('A'); cards.next(0);
    expect(cards.recall()).toBeUndefined();
    cards.finish(3000);
    expect(cards.recall()).toBe('A');
    expect(cards.recall()).toBeUndefined();
  });
  it('gives newly earned discoveries priority over recall', () => {
    const cards = new DiscoverySequence<string>();
    cards.enqueue('A'); cards.next(0); cards.finish(3000);
    cards.recall();
    expect(cards.enqueue('B')).toBe(true);
    cards.finish(4000);
    expect(cards.recall()).toBeUndefined();
    expect(cards.next(5500)).toBe('B');
    cards.finish(8500);
    expect(cards.recall()).toBe('B');
  });
  it('clears all pending and recalled discoveries on a fresh expedition', () => {
    const cards = new DiscoverySequence<string>();
    cards.enqueue('A'); cards.next(0); cards.enqueue('B');
    cards.reset();
    expect(cards.recall()).toBeUndefined();
    expect(cards.next(10000)).toBeUndefined();
    cards.enqueue('C');
    expect(cards.next(0)).toBe('C');
  });
});
