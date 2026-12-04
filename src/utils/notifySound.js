// The Motaa notification sound (public/sounds/motaa-notify.mp3: the chime twice) for new messages, notifications and
// pushes that arrive while the site is open. Browsers only allow sound after the visitor has interacted with the page,
// so the first tap or key press "unlocks" it; before that, playing quietly does nothing.
// Several sources can report the same event (a push, the unread poll, the live chat), so plays within GAP_MS of each
// other count as one.

export const SOUND_URL = '/sounds/motaa-notify.mp3';
export const GAP_MS = 4000;

let audio = null;
let lastPlayed = 0;

function player() {
  if (typeof Audio === 'undefined') return null;
  if (!audio) {
    audio = new Audio(SOUND_URL);
    audio.preload = 'auto';
  }
  return audio;
}

/** Play the notification sound (at most once every GAP_MS). Returns true when a play was started. */
export function playNotifySound(now = Date.now()) {
  if (now - lastPlayed < GAP_MS) return false;
  const sound = player();
  if (!sound) return false;
  lastPlayed = now;
  try {
    sound.currentTime = 0;
    const started = sound.play();
    if (started && typeof started.catch === 'function') started.catch(() => {}); // not unlocked yet: stay quiet
  } catch {
    return false;
  }
  return true;
}

/** Count a sound played elsewhere (e.g. by a system notification) so the next GAP_MS stays quiet. */
export function markNotifySoundPlayed(now = Date.now()) {
  lastPlayed = now;
}

/** True when `next` is more than `previous` (a known earlier count): something new arrived. */
export function countIncreased(previous, next) {
  return previous !== null && previous !== undefined && Number(next) > Number(previous);
}

/** Load the sound on the first interaction so a later play starts instantly (and is allowed by the browser). */
export function primeNotifySound() {
  if (typeof window === 'undefined') return;
  const prime = () => {
    window.removeEventListener('pointerdown', prime);
    window.removeEventListener('keydown', prime);
    const sound = player();
    if (!sound) return;
    sound.muted = true;
    const started = sound.play();
    const reset = () => { sound.pause(); sound.currentTime = 0; sound.muted = false; };
    if (started && typeof started.then === 'function') started.then(reset, () => { sound.muted = false; });
    else reset();
  };
  window.addEventListener('pointerdown', prime);
  window.addEventListener('keydown', prime);
}

/** Play the sound when the service worker reports a push that arrived while the site is open (see public/sw.js). */
export function listenForPushSounds() {
  if (typeof navigator === 'undefined' || !navigator.serviceWorker) return;
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event?.data?.type === 'motaa:push-sound') playNotifySound();
  });
}

/** For tests. */
export function resetNotifySound() {
  audio = null;
  lastPlayed = 0;
}
