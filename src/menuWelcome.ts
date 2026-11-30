import { store } from './safeStorage';
const tip = document.querySelector<HTMLDialogElement>('#first-launch-tip')!;
const portrait = matchMedia('(orientation: portrait)');
const tipKey = 'physicsQuestFirstLaunchTipSeen';
let menuVisible = false;
let seen = false;
try {
  seen = store.getItem(tipKey) === '1';
} catch {
  // Keep the tip to one appearance per page if storage is blocked.
}

function maybeShowTip() {
  if (!menuVisible || seen || document.querySelector('dialog[open]')) return;
  if (portrait.matches && document.documentElement.classList.contains('touch-layout')) return;
  tip.showModal();
  seen = true;
  try {
    store.setItem(tipKey, '1');
  } catch {
    // The in-memory flag still covers the current visit.
  }
}

portrait.addEventListener('change', maybeShowTip);

export function showFirstLaunchTip(visible: boolean) {
  menuVisible = visible;
  if (visible) maybeShowTip();
  else if (tip.open) tip.close();
}
