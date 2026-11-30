import { store } from './safeStorage';
import { resetProgress } from './progressReset';

const button = document.querySelector<HTMLButtonElement>('#reset-progress')!;
const dialog = document.querySelector<HTMLDialogElement>('#reset-progress-dialog')!;
const confirm = document.querySelector<HTMLButtonElement>('#confirm-reset-progress')!;
const status = document.querySelector<HTMLElement>('#reset-progress-status')!;

// Keep native button activation from launching a Phaser expedition at the same time.
const stopMenuKey = (event: KeyboardEvent) => {
  if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') event.stopPropagation();
};
button.addEventListener('keydown', stopMenuKey);
dialog.addEventListener('keydown', event=>event.stopPropagation());
dialog.addEventListener('keyup', event=>event.stopPropagation());
button.addEventListener('click', () => {
  if (document.querySelector('dialog[open]')) return;
  status.textContent = '';
  dialog.showModal();
});
confirm.addEventListener('click', () => {
  if (!dialog.open || button.hidden || confirm.disabled) return;
  confirm.disabled = true;
  try {
    resetProgress(store);
    // Reload the shell to discard in-memory journal entries and refresh all menu state.
    // The installed PWA's service worker already caches this navigation offline.
    window.location.reload();
  } catch {
    status.textContent = 'Could not finish resetting progress. Some records may remain. Please try again.';
    confirm.disabled = false;
  }
});

export function showProgressReset(visible: boolean) {
  button.hidden = !visible;
  if (!visible && dialog.open) dialog.close();
}
