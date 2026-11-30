/**
 * Manages the Screen Wake Lock API while a game is active.
 */
export class WakeLockManager {
  private sentinel: WakeLockSentinel | null = null;

  async request(): Promise<void> {
    if (this.sentinel && !this.sentinel.released) return;
    try {
      const next = await navigator.wakeLock?.request('screen');
      if (next) {
        this.sentinel = next;
        next.addEventListener('release', () => {
          if (this.sentinel === next) this.sentinel = null;
        });
      }
    } catch {
      // Ignore if unsupported or denied
    }
  }

  async release(): Promise<void> {
    try {
      await this.sentinel?.release();
    } catch {
      // Ignore release errors
    } finally {
      this.sentinel = null;
    }
  }
}
