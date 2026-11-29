import { version } from '../package.json';

const dialog = document.querySelector<HTMLDialogElement>('#game-updates')!;
const menuActions = document.querySelector<HTMLElement>('#menu-top-actions')!;
const checkButton = document.querySelector<HTMLButtonElement>('#check-update')!;
const applyButton = document.querySelector<HTMLButtonElement>('#apply-update')!;
const status = document.querySelector<HTMLElement>('#update-status')!;
const [major, milestone, minor] = version.split('.');
document.querySelector<HTMLElement>('#running-version')!.textContent =
  `Version ${major}.${milestone}.${minor.padStart(2, '0')}`;

const workers = import.meta.env.PROD ? navigator.serviceWorker : undefined;
const registration = workers?.register('./sw.js').catch(error => {
  console.warn('Offline setup failed', error);
  return undefined;
});
let applying: ServiceWorker | undefined;
let reloadPending = false;
let checking = false;

workers?.addEventListener('controllerchange', () => {
  if (!applying || workers.controller !== applying) return;
  reloadPending = true;
  if (!checkButton.hidden) window.location.reload();
});

checkButton.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
});

async function waitForInstall(worker: ServiceWorker) {
  await new Promise<void>(resolve => {
    const onStateChange = () => {
      if (worker.state === 'installing') return;
      worker.removeEventListener('statechange', onStateChange);
      resolve();
    };
    worker.addEventListener('statechange', onStateChange);
    onStateChange();
  });
}

async function checkForUpdate() {
  if (checking || applying) return;
  checking = true;
  applyButton.hidden = true;
  status.textContent = 'Checking…';
  try {
    const app = await registration;
    if (!app) {
      status.textContent = 'Updates unavailable';
      return;
    }

    if (!app.waiting) {
      await app.update();
      const installing = app.installing;
      if (installing) {
        await waitForInstall(installing);
        if (installing.state === 'redundant' && !app.waiting) throw new Error('Installation failed');
      }
    }

    const updateReady = Boolean(app.waiting && workers?.controller);
    applyButton.hidden = !updateReady;
    status.textContent = updateReady ? 'Update available' : 'Up to date';
  } catch {
    status.textContent = navigator.onLine ? 'Could not check. Open the popup to try again.' : 'Offline. Connect and try again.';
  } finally {
    checking = false;
  }
}

checkButton.addEventListener('click', () => {
  if (!dialog.open) dialog.showModal();
  void checkForUpdate();
});

applyButton.addEventListener('click', async () => {
  if (applying) return;
  const app = await registration;
  const worker = app?.waiting;
  if (!worker || !workers?.controller) {
    await checkForUpdate();
    return;
  }

  applying = worker;
  applyButton.disabled = true;
  status.textContent = 'Applying update…';
  worker.postMessage('PHYSICS_QUEST_ACTIVATE_UPDATE');
  window.setTimeout(() => {
    if (reloadPending) return;
    applying = undefined;
    status.textContent = 'Still waiting. Try again or reopen the game online.';
    applyButton.disabled = false;
  }, 8000);
});

export function showGameUpdates(visible: boolean) {
  menuActions.hidden = !visible;
  checkButton.hidden = !visible;
  if (!visible && dialog.open) dialog.close();
  if (visible && reloadPending) window.location.reload();
}
