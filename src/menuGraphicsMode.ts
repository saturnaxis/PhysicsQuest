import { store } from './safeStorage';
import { GRAPHICS_MODE_KEY, readGraphicsMode, toggleGraphicsMode } from './graphicsMode';

const button = document.querySelector<HTMLButtonElement>('#graphics-mode')!;
const label = button.querySelector<HTMLElement>('[data-mode-label]')!;
let mode = readGraphicsMode(store);

export const currentGraphicsMode = () => mode;

function refresh() {
  label.textContent = mode === 'enhanced' ? 'Enhanced' : 'Classic';
  button.setAttribute('aria-pressed', String(mode === 'enhanced'));
  button.title = `${label.textContent} graphics · Enhanced backgrounds are available in all eight expeditions`;
}
button.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
});
button.addEventListener('click', () => {
  if (button.hidden || document.querySelector('dialog[open]')) return;
  mode = toggleGraphicsMode(mode);
  try { store.setItem(GRAPHICS_MODE_KEY, mode); } catch { /* current session still works */ }
  refresh();
});

export function showGraphicsMode(visible: boolean) {
  button.hidden = !visible;
  if (visible) refresh();
}
