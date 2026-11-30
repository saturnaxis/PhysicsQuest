import { store } from './safeStorage';
import { DISCOVERIES, type Discovery } from './gameData';
import { RESEARCH_LESSONS } from './researchData';
import { discoverySummary, discoveryDuration, DISCOVERY_FADE_MS } from './discoveryTiming';

const toast = document.querySelector<HTMLElement>('#discovery-toast')!;
export const journal = document.querySelector<HTMLDialogElement>('#discovery-journal')!;
const entries = document.querySelector<HTMLElement>('#journal-entries')!;
const storageKey = 'physicsQuestDiscoveries';

function savedKeys(): string[] {
  try {
    const saved: unknown = JSON.parse(store.getItem(storageKey) ?? '[]');
    return Array.isArray(saved) ? saved.filter((key): key is string => typeof key === 'string') : [];
  } catch {
    return [];
  }
}

const unlocked = new Set(savedKeys());

export function recordDiscovery(key: string) {
  if (unlocked.has(key)) return;
  unlocked.add(key);
  try {
    store.setItem(storageKey, JSON.stringify([...new Set([...savedKeys(), ...unlocked])]));
  } catch {
    // The journal can still be read during this session when storage is unavailable.
  }
}

export function animateDiscovery(discovery: Discovery, recalled = false) {
  const summary = discoverySummary(discovery.body);
  const duration = discoveryDuration(summary, recalled);
  toast.getAnimations().forEach(animation => animation.cancel());
  const title = document.createElement('strong');
  title.textContent = discovery.title;
  const body = document.createElement('p');
  body.textContent = summary;
  const hint = document.createElement('small');
  hint.className = 'discovery-recall-hint';
  hint.textContent = 'Scan to read again';
  toast.replaceChildren(title, body, hint);
  toast.hidden = false;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    toast.animate([{ opacity: 1 }, { opacity: 0 }], { delay: duration - DISCOVERY_FADE_MS, duration: DISCOVERY_FADE_MS, fill: 'forwards' });
  }
  return duration;
}

export function hideDiscovery() {
  toast.getAnimations().forEach(animation => animation.cancel());
  toast.hidden = true;
  toast.replaceChildren();
}

export function openJournal() {
  entries.replaceChildren();
  for (const key of new Set([...savedKeys(), ...unlocked])) {
    const discovery = DISCOVERIES[key] ?? RESEARCH_LESSONS[key];
    if (!discovery?.title) continue;
    const section = document.createElement('section');
    const title = document.createElement('h3');
    title.textContent = discovery.title;
    const body = document.createElement('p');
    body.textContent = discovery.body;
    const note = document.createElement('p');
    note.textContent = discovery.arcade;
    section.append(title, body, note);
    entries.append(section);
  }
  if (!entries.childElementCount) entries.textContent = 'Discoveries you find during expeditions will appear here.';
  journal.showModal();
  entries.scrollTop = 0;
}
