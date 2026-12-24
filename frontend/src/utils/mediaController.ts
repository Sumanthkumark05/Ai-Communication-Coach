/**
 * Global single-active-media coordinator for TwinAI.
 *
 * Ensures:
 * - Only one playback <audio> or <video> element can play at a time across the app.
 * - Live camera/mic preview elements (marked with data-live-preview="true") are muted
 *   and excluded from playback interference.
 * - Navigating between modules or unmounting players stops playback immediately and
 *   releases buffered media sources.
 */

const activePlaybackElements = new Set<HTMLMediaElement>();

function isLivePreviewElement(el: HTMLMediaElement): boolean {
  return el.getAttribute("data-live-preview") === "true" || el.srcObject instanceof MediaStream;
}

export function registerPlaybackElement(el: HTMLMediaElement | null): void {
  if (!el || isLivePreviewElement(el)) return;
  activePlaybackElements.add(el);
}

export function unregisterPlaybackElement(el: HTMLMediaElement | null): void {
  if (!el) return;
  activePlaybackElements.delete(el);
}

export function stopElementPlayback(
  el: HTMLMediaElement | null,
  options: { clearSource?: boolean } = {}
): void {
  if (!el || isLivePreviewElement(el)) return;
  try {
    el.pause();
    if (!Number.isNaN(el.currentTime) && el.currentTime > 0) {
      el.currentTime = 0;
    }
    if (options.clearSource) {
      const currentSrc = el.getAttribute("src");
      if (currentSrc && currentSrc.startsWith("blob:")) {
        try {
          URL.revokeObjectURL(currentSrc);
        } catch {
          // Ignore revoke errors
        }
      }
      el.removeAttribute("src");
      el.load();
    }
  } catch {
    // Ignore media teardown errors on detached elements
  }
}

/**
 * Pauses every active playback element other than `currentEl` so only one
 * audio/video player can play at a time across the entire application.
 */
export function pauseOtherMediaElements(currentEl: HTMLMediaElement | null): void {
  if (typeof document !== "undefined") {
    document.querySelectorAll("audio, video").forEach((node) => {
      const mediaEl = node as HTMLMediaElement;
      if (mediaEl !== currentEl && !isLivePreviewElement(mediaEl) && !mediaEl.paused) {
        try {
          mediaEl.pause();
        } catch {
          // Ignore pause errors
        }
      }
    });
  }

  activePlaybackElements.forEach((mediaEl) => {
    if (mediaEl !== currentEl && !isLivePreviewElement(mediaEl) && !mediaEl.paused) {
      try {
        mediaEl.pause();
      } catch {
        // Ignore pause errors
      }
    }
  });
}

/**
 * Immediately stops all audio/video playback across all modules and DOM nodes
 * (excluding live camera preview streams).
 */
export function stopAllMediaPlayback(): void {
  activePlaybackElements.forEach((mediaEl) => {
    stopElementPlayback(mediaEl);
  });

  if (typeof document !== "undefined") {
    document.querySelectorAll("audio, video").forEach((node) => {
      const mediaEl = node as HTMLMediaElement;
      if (!isLivePreviewElement(mediaEl)) {
        stopElementPlayback(mediaEl);
      }
    });
  }
}
