const card = document.querySelector<HTMLElement>('#game-card')!;
const title = document.querySelector<HTMLElement>('#card-title')!;
const body = document.querySelector<HTMLElement>('#card-body')!;
const note = document.querySelector<HTMLElement>('#card-note')!;
const visual = document.querySelector<HTMLElement>('#card-visual')!;
const buttons = document.querySelector<HTMLElement>('#card-buttons')!;

let selection = 0;
let confirmHeld = false;

function cardControls() {
  return [...card.querySelectorAll<HTMLButtonElement>('button:not([hidden]):not(:disabled)')];
}

function highlightCardButton(index: number, focus = false) {
  const controls = cardControls();
  if (!controls.length) return;
  selection = ((index % controls.length) + controls.length) % controls.length;
  controls.forEach((button, i) => button.classList.toggle('selected', i === selection));
  if (focus) controls[selection].focus();
}

export function moveCardSelection(direction: number) {
  if (!card.hidden) highlightCardButton(selection + direction, true);
}

export function activateCardSelection() {
  if (!card.hidden) cardControls()[selection]?.click();
}

card.addEventListener('focusin', event => {
  const index = cardControls().findIndex(control => control === event.target);
  if (index >= 0) highlightCardButton(index);
});

window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const confirm = event.key.toLowerCase() === 'e';
  const direction = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1
    : event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : 0;
  if (!confirm && !direction) return;
  // Keep a held confirmation key from reaching the scanner after a dialog closes.
  if (card.hidden && !(confirm && confirmHeld)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (direction) moveCardSelection(direction);
  if (confirm && !confirmHeld) {
    confirmHeld = true;
    if (!event.repeat) activateCardSelection();
  }
}, true);
window.addEventListener('keyup', event => {
  if (event.key.toLowerCase() === 'e') confirmHeld = false;
}, true);
window.addEventListener('blur', () => { confirmHeld = false; });

export function showCard(heading: string, content: string, detail: string, actions: Array<{ label: string; run: () => void }>, illustration?: HTMLElement) {
  title.textContent = heading;
  body.textContent = content;
  note.textContent = detail;
  visual.replaceChildren(...(illustration ? [illustration] : []));
  buttons.replaceChildren();
  for (const action of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = action.label;
    button.addEventListener('click', action.run);
    const keepActivationOnButton = (event: KeyboardEvent) => {
      if (event.key === ' ' || event.key === 'Enter') event.stopPropagation();
    };
    button.addEventListener('keydown', keepActivationOnButton);
    button.addEventListener('keyup', keepActivationOnButton);
    buttons.append(button);
  }
  card.hidden = false;
  card.querySelector('.card-content')!.scrollTop = 0;
  // Focus the heading so Enter cannot activate a new card's first choice by default.
  title.focus({ preventScroll: true });
  highlightCardButton(0);
}

export function setCardNote(detail: string) {
  note.textContent = detail;
}

export function hideCard() {
  card.hidden = true;
  visual.replaceChildren();
  buttons.replaceChildren();
}
