import { AudioFrameContext, GameAudioEngine } from '../../audio/GameAudioEngine';

export class StumbleAudioEngine implements GameAudioEngine {
  readonly id = 'stumble-guys-3d';
  private ctx: AudioContext | null = null;
  private muted = false;
  private prevJump = false;
  private prevDive = false;
  private prevGrab = false;

  unlock(): void {
    if (!this.ctx && typeof AudioContext !== 'undefined') {
      this.ctx = new AudioContext();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private playTone(freqStart: number, freqEnd: number, duration: number, type: OscillatorType): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  updateFromController(frame: AudioFrameContext): void {
    const jumpDown = frame.input.drift;
    const diveDown = frame.input.boost;
    const grabDown = frame.input.item;
    if (jumpDown && !this.prevJump) {
      this.playTone(280, 560, 0.14, 'sine');
    }
    if (diveDown && !this.prevDive) {
      this.playTone(440, 210, 0.16, 'triangle');
    }
    if (grabDown && !this.prevGrab) {
      this.playTone(220, 120, 0.12, 'sawtooth');
    }
    this.prevJump = jumpDown;
    this.prevDive = diveDown;
    this.prevGrab = grabDown;
  }

  destroy(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
