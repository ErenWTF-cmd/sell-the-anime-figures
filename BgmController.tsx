import React, {useEffect, useLayoutEffect, useRef} from 'react';
import BackgroundMusic from './utils/BackgroundMusic';

/**
 * Minimal track-playback handle managed by `BgmTrackCoordinator` so both
 * real `<audio>` elements and unit-test doubles follow the exact same
 * single-active-track + generation-token cancellation contract.
 */
export interface TrackAudioHandle {
  readonly url: string;
  readonly token: number;
  paused: boolean;
  muted: boolean;
  currentTime: number;
  pause: () => void;
  resetSrc?: () => void;
}

/**
 * Strict single-active-track BGM coordinator.
 *
 * Enforces:
 * 1. Incrementing monotonic `generation` token on every track transition or stop.
 * 2. Synchronous `pause()`, `muted = true`, `currentTime = 0`, and source teardown
 *    for every previously tracked audio handle before a new track becomes active.
 * 3. Race-condition cancellation: if a late-resolving `play()` promise from a
 *    previous track resolves after a transition, `enforceSingleActive()` pauses
 *    and resets it immediately so at most ONE BGM track can ever be playing.
 */
export class BgmTrackCoordinator {
  private generation = 0;
  private activeUrl: string | null = null;
  private readonly handles = new Set<TrackAudioHandle>();

  getGeneration(): number {
    return this.generation;
  }

  getActiveUrl(): string | null {
    return this.activeUrl;
  }

  /**
   * Begins a new track transition: bumps generation and synchronously pauses/resets
   * every previously registered handle.
   */
  transitionTo(nextUrl: string | null): number {
    this.generation += 1;
    this.activeUrl = nextUrl;
    this.pauseAllStale(this.generation);
    return this.generation;
  }

  /**
   * Registers an audio handle bound to a specific generation token.
   * If the handle belongs to an older generation, it is paused & reset immediately.
   */
  registerHandle(handle: TrackAudioHandle): boolean {
    this.handles.add(handle);
    if (handle.token !== this.generation || !this.activeUrl) {
      this.teardownHandle(handle);
      return false;
    }
    // Pause any other handle even if it was somehow left unpaused
    for (const existing of Array.from(this.handles)) {
      if (existing !== handle) {
        this.teardownHandle(existing);
      }
    }
    return true;
  }

  /**
   * Guard invoked whenever an audio handle fires `play`/`playing` or resolves `play()`.
   * Cancels any stale track whose token no longer matches `this.generation`.
   */
  enforceOnPlay(handle: TrackAudioHandle): boolean {
    if (handle.token !== this.generation || !this.activeUrl) {
      this.teardownHandle(handle);
      return false;
    }
    for (const existing of Array.from(this.handles)) {
      if (existing !== handle && !existing.paused) {
        this.teardownHandle(existing);
      }
    }
    return true;
  }

  /**
   * Synchronously pauses and resets every tracked handle and clears active URL.
   */
  stopAll(): void {
    this.generation += 1;
    this.activeUrl = null;
    this.pauseAllStale(this.generation);
  }

  /**
   * Returns the number of handles currently not paused (`paused === false`).
   * Guaranteed to be 0 or 1 under all transitions and async race conditions.
   */
  getPlayingCount(): number {
    let count = 0;
    for (const h of this.handles) {
      if (!h.paused) count += 1;
    }
    return count;
  }

  private pauseAllStale(currentGen: number): void {
    for (const handle of Array.from(this.handles)) {
      if (handle.token !== currentGen) {
        this.teardownHandle(handle);
      }
    }
  }

  private teardownHandle(handle: TrackAudioHandle): void {
    try {
      handle.muted = true;
      handle.pause();
      handle.currentTime = 0;
      handle.resetSrc?.();
    } catch {
      // Ignore media teardown errors
    }
    this.handles.delete(handle);
  }
}

/**
 * Window-wide singleton coordinator so overlapping BGM across remounts or
 * screen transitions (`START <-> PLAYING <-> Shop <-> START`) can never happen.
 */
const singletonCoordinator = new BgmTrackCoordinator();

export interface SingleTrackBgmProps {
  readonly url: string;
  readonly isPlaying: boolean;
  readonly isMuted?: boolean;
  readonly volume?: number;
}

/**
 * Wraps the platform `BackgroundMusic` component with:
 * 1. Keyed clean remounting per track URL so switching from a CORS-fallback `<audio>`
 *    track (e.g. remote room BGM) back to a Web Audio track (e.g. local `bgm_menu.mp3`)
 *    NEVER triggers the `<audio autoPlay>` + Web Audio simultaneous double-playback bug.
 * 2. Synchronous `useLayoutEffect` + `MutationObserver` teardown that pauses, mutes,
 *    resets `currentTime = 0`, and strips `src` from any fallback `<audio>` element
 *    BEFORE React detaches refs on unmount, plus a `'play'` listener backed by
 *    `BgmTrackCoordinator` to cancel any late-resolving `audio.play()` promise.
 */
export function SingleTrackBgm({
  url,
  isPlaying,
  isMuted = false,
  volume = 0.25,
}: SingleTrackBgmProps): React.ReactElement {
  const hostRef = useRef<HTMLDivElement>(null);
  const currentTokenRef = useRef<number>(0);
  const effectiveUrl = isPlaying ? url : '';

  // Synchronous pre-detach teardown whenever the track URL changes or playback stops
  useLayoutEffect(() => {
    const token = singletonCoordinator.transitionTo(effectiveUrl || null);
    currentTokenRef.current = token;

    const host = hostRef.current;
    const cleanupFns: Array<() => void> = [];

    const bindAudioElement = (audio: HTMLAudioElement) => {
      if (audio.dataset.bgmBoundToken === String(token)) return;
      audio.dataset.bgmBoundToken = String(token);

      const handle: TrackAudioHandle = {
        url: effectiveUrl,
        token,
        get paused() {
          return audio.paused;
        },
        set paused(val: boolean) {
          if (val) audio.pause();
        },
        get muted() {
          return audio.muted;
        },
        set muted(val: boolean) {
          audio.muted = val;
        },
        get currentTime() {
          return audio.currentTime;
        },
        set currentTime(val: number) {
          try {
            audio.currentTime = val;
          } catch {
            // Ignore seek errors on unloaded media
          }
        },
        pause: () => {
          try {
            audio.pause();
          } catch {
            // Ignore pause errors
          }
        },
        resetSrc: () => {
          try {
            audio.removeAttribute('src');
            audio.load();
          } catch {
            // Ignore reset errors
          }
        },
      };

      singletonCoordinator.registerHandle(handle);

      const onPlayEvent = () => {
        singletonCoordinator.enforceOnPlay(handle);
      };
      audio.addEventListener('play', onPlayEvent);
      audio.addEventListener('playing', onPlayEvent);
      cleanupFns.push(() => {
        audio.removeEventListener('play', onPlayEvent);
        audio.removeEventListener('playing', onPlayEvent);
      });
    };

    const scanHost = () => {
      if (!host) return;
      const audioNodes = host.querySelectorAll('audio');
      audioNodes.forEach((node) => bindAudioElement(node));
    };

    scanHost();

    let observer: MutationObserver | null = null;
    if (host && typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(() => scanHost());
      observer.observe(host, {childList: true, subtree: true});
    }

    return () => {
      observer?.disconnect();
      cleanupFns.forEach((fn) => fn());
      // Synchronously pause & reset every audio element BEFORE React unmounts it
      if (host) {
        host.querySelectorAll('audio').forEach((audio) => {
          try {
            audio.muted = true;
            audio.pause();
            audio.currentTime = 0;
            audio.removeAttribute('src');
            audio.load();
          } catch {
            // Ignore cleanup errors
          }
        });
      }
      if (singletonCoordinator.getGeneration() === token) {
        singletonCoordinator.stopAll();
      }
    };
  }, [effectiveUrl]);

  // Safety net on full unmount
  useEffect(() => {
    return () => {
      if (singletonCoordinator.getGeneration() === currentTokenRef.current) {
        singletonCoordinator.stopAll();
      }
    };
  }, []);

  return (
    <div ref={hostRef} data-bgm-host="true" className="hidden" aria-hidden="true">
      {effectiveUrl ? (
        <BackgroundMusic
          key={effectiveUrl}
          url={effectiveUrl}
          isPlaying={isPlaying}
          isMuted={isMuted}
          volume={volume}
        />
      ) : null}
    </div>
  );
}
