import {
  bindHoldButton,
  ControllerOutput,
  ControllerViewContext,
  GameControllerView,
  updateTransportBadge,
} from '../../controller/GameControllerView';
import { TelemetryPacket } from '../../net/BinaryProtocol';
import { TransportMode } from '../../net/HostNetworkManager';

export class StumbleController implements GameControllerView {
  readonly id = 'stumble-guys-3d';

  private container: HTMLElement | null = null;
  private transportBadgeEl: HTMLElement | null = null;
  private steer = 0;
  private gas = false;
  private brake = false;
  private jump = false;
  private dive = false;
  private cleanups: Array<() => void> = [];

  mount(container: HTMLElement, ctx: ControllerViewContext): void {
    this.container = container;
    this.releaseAllInputs();

    container.innerHTML = `
      <div style="width:100%;height:100%;display:flex;flex-direction:column;background:linear-gradient(135deg,#0f172a,#1e1b4b);color:#fff;font-family:system-ui,sans-serif;user-select:none;touch-action:none;padding:12px;box-sizing:border-box;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="width:12px;height:12px;border-radius:50%;background:${ctx.color};display:inline-block;"></span>
            <strong style="font-size:14px;">P${ctx.slot + 1} • Stumble Rush</strong>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span id="stumble-transport-badge" class="badge-ws">Connecting...</span>
            <button id="stumble-fs-btn" style="padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.25);background:rgba(255,255,255,0.1);color:#fff;font-size:11px;font-weight:700;">Fullscreen</button>
          </div>
        </div>
        <div style="flex:1;display:flex;align-items:center;justify-content:space-between;gap:16px;">
          <div id="stumble-joy-zone" style="width:170px;height:170px;border-radius:50%;background:rgba(255,255,255,0.08);border:2px solid rgba(255,255,255,0.22);position:relative;display:flex;align-items:center;justify-content:center;">
            <div id="stumble-joy-knob" style="width:66px;height:66px;border-radius:50%;background:${ctx.color};box-shadow:0 4px 14px rgba(0,0,0,0.45);position:relative;pointer-events:none;"></div>
          </div>
          <div style="display:flex;gap:14px;align-items:center;">
            <button id="stumble-dive-btn" style="width:92px;height:92px;border-radius:50%;border:3px solid #fde047;background:#f59e0b;color:#0f172a;font-weight:900;font-size:15px;box-shadow:0 6px 18px rgba(245,158,11,0.4);">DIVE</button>
            <button id="stumble-jump-btn" style="width:108px;height:108px;border-radius:50%;border:3px solid #86efac;background:#22c55e;color:#052e16;font-weight:900;font-size:17px;box-shadow:0 6px 18px rgba(34,197,94,0.4);">JUMP</button>
          </div>
        </div>
      </div>
    `;

    this.transportBadgeEl = container.querySelector('#stumble-transport-badge');
    updateTransportBadge(this.transportBadgeEl, ctx.transportMode);

    const fsBtn = container.querySelector('#stumble-fs-btn') as HTMLButtonElement | null;
    if (fsBtn) {
      const onFs = () => {
        ctx.onUnlockAudio();
        ctx.onToggleFullscreen();
      };
      fsBtn.addEventListener('click', onFs);
      this.cleanups.push(() => fsBtn.removeEventListener('click', onFs));
    }

    const jumpBtn = container.querySelector('#stumble-jump-btn') as HTMLElement | null;
    if (jumpBtn) {
      bindHoldButton(jumpBtn, (down) => {
        if (down) ctx.onUnlockAudio();
        this.jump = down;
      });
    }

    const diveBtn = container.querySelector('#stumble-dive-btn') as HTMLElement | null;
    if (diveBtn) {
      bindHoldButton(diveBtn, (down) => {
        if (down) ctx.onUnlockAudio();
        this.dive = down;
      });
    }

    const joyZone = container.querySelector('#stumble-joy-zone') as HTMLElement | null;
    const joyKnob = container.querySelector('#stumble-joy-knob') as HTMLElement | null;
    if (joyZone && joyKnob) {
      let activePointerId: number | null = null;
      const maxR = 52;

      const updateJoy = (clientX: number, clientY: number) => {
        const rect = joyZone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        const nx = dx / maxR;
        const ny = dy / maxR;
        this.steer = Math.abs(nx) < 0.14 ? 0 : Math.max(-1, Math.min(1, nx));
        this.gas = ny < -0.22;
        this.brake = ny > 0.28;
      };

      const resetJoy = () => {
        activePointerId = null;
        joyKnob.style.transform = 'translate(0px, 0px)';
        this.steer = 0;
        this.gas = false;
        this.brake = false;
      };

      const onDown = (e: PointerEvent) => {
        e.preventDefault();
        ctx.onUnlockAudio();
        activePointerId = e.pointerId;
        joyZone.setPointerCapture(e.pointerId);
        updateJoy(e.clientX, e.clientY);
      };
      const onMove = (e: PointerEvent) => {
        if (activePointerId !== e.pointerId) return;
        updateJoy(e.clientX, e.clientY);
      };
      const onUp = (e: PointerEvent) => {
        if (activePointerId !== e.pointerId) return;
        resetJoy();
      };

      joyZone.addEventListener('pointerdown', onDown);
      joyZone.addEventListener('pointermove', onMove);
      joyZone.addEventListener('pointerup', onUp);
      joyZone.addEventListener('pointercancel', onUp);
      this.cleanups.push(() => {
        joyZone.removeEventListener('pointerdown', onDown);
        joyZone.removeEventListener('pointermove', onMove);
        joyZone.removeEventListener('pointerup', onUp);
        joyZone.removeEventListener('pointercancel', onUp);
      });
    }

    ctx.onBindLandscapeGuard();
  }

  updateTelemetry(_t: TelemetryPacket): void {
    // Optional telemetry hook
  }

  updateTransport(mode: TransportMode): void {
    updateTransportBadge(this.transportBadgeEl, mode);
  }

  getOutput(): ControllerOutput {
    return {
      steer: this.steer,
      gas: this.gas,
      brake: this.brake,
      drift: this.jump,
      boost: this.dive,
      item: false,
    };
  }

  releaseAllInputs(): void {
    this.steer = 0;
    this.gas = false;
    this.brake = false;
    this.jump = false;
    this.dive = false;
  }

  unmount(): void {
    for (const fn of this.cleanups) fn();
    this.cleanups = [];
    this.releaseAllInputs();
    if (this.container) this.container.innerHTML = '';
    this.container = null;
    this.transportBadgeEl = null;
  }
}
