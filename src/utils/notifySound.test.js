import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GAP_MS, SOUND_URL, countIncreased, markNotifySoundPlayed, playNotifySound, resetNotifySound } from './notifySound';
import { newNotificationIds } from '../hooks/useNotificationSound';

describe('notification sound', () => {
  let plays;
  beforeEach(() => {
    resetNotifySound();
    plays = [];
    vi.stubGlobal('Audio', class {
      constructor(src) { this.src = src; this.currentTime = 5; }
      play() { plays.push({ src: this.src, from: this.currentTime }); return Promise.resolve(); }
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('plays the Motaa sound from the start', () => {
    expect(playNotifySound(10_000)).toBe(true);
    expect(plays).toEqual([{ src: SOUND_URL, from: 0 }]);
  });

  it('counts events that arrive together as one', () => {
    playNotifySound(10_000);
    expect(playNotifySound(10_000 + GAP_MS - 1)).toBe(false);
    expect(playNotifySound(10_000 + GAP_MS)).toBe(true);
    expect(plays).toHaveLength(2);
  });

  it('stays quiet just after a sound played elsewhere', () => {
    markNotifySoundPlayed(10_000);
    expect(playNotifySound(10_500)).toBe(false);
  });

  it('never throws when the browser blocks sound', () => {
    vi.stubGlobal('Audio', class { play() { return Promise.reject(new Error('NotAllowedError')); } });
    resetNotifySound();
    expect(() => playNotifySound(10_000)).not.toThrow();
  });

  it('only a rise in the unread count is new', () => {
    expect(countIncreased(null, 3)).toBe(false); // first check: just learning the count
    expect(countIncreased(2, 3)).toBe(true);
    expect(countIncreased(3, 3)).toBe(false);
    expect(countIncreased(3, 1)).toBe(false); // read elsewhere
  });

  it('only notifications that appear after the first check are new', () => {
    expect(newNotificationIds(null, [{ uuid: 'a' }])).toEqual([]);
    expect(newNotificationIds(new Set(['a']), [{ uuid: 'a' }, { uuid: 'b' }])).toEqual(['b']);
    expect(newNotificationIds(new Set(['a']), [])).toEqual([]);
  });
});
