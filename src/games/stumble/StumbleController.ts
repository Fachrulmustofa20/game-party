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
  private grab = false;
  private dance = false;
  private cleanups: Array<() => void> = [];

  mount(container: HTMLElement, ctx: ControllerViewContext): void {
    this.container = container;
    this.releaseAllInputs();

    container.innerHTML = `
      <div style="width:100%;height:100%;display:flex;flex-direction:column;background:linear-gradient(135deg,#0f172a,#1e1b4b);color:#fff;font-family:system-ui,sans-serif;user-select:none;touch-action:none;padding:10px 14px;box-sizing:border-box;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="width:12px;height:12px;border-radius:50%;background:${ctx.color};display:inline-block;"></span>
            <strong style="font-size:14px;">P${ctx.slot + 1} • Stumble Rush</strong>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span id="stumble-transport-badge" class="badge-ws">Connecting...</span>
          </div>
        </div>
        <div style="flex:1;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 6px;">
          <div id="stumble-joy-zone" style="width:clamp(180px,38vh,235px);height:clamp(180px,38vh,235px);border-radius:50%;background:rgba(255,255,255,0.09);border:3px solid rgba(255,255,255,0.25);position:relative;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <div id="stumble-joy-knob" style="width:clamp(72px,15vh,92px);height:clamp(72px,15vh,92px);border-radius:50%;background:${ctx.color};box-shadow:0 6px 18px rgba(0,0,0,0.5);position:relative;pointer-events:none;border:2px solid rgba(255,255,255,0.45);"></div>
          </div>
          <div style="display:flex;align-items:center;gap:clamp(10px,2.2vw,18px);">
            <div style="display:flex;flex-direction:column;gap:clamp(8px,2vh,14px);align-items:center;">
              <button id="stumble-grab-btn" style="width:clamp(88px,19vh,116px);height:clamp(88px,19vh,116px);border-radius:50%;border:3px solid #f472b6;background:linear-gradient(145deg,#ec4899,#be185d);color:#fff;font-weight:900;font-size:clamp(13px,2.5vh,15px);line-height:1.15;box-shadow:0 8px 20px rgba(236,72,153,0.45);display:flex;flex-direction:column;align-items:center;justify-content:center;">
                <span>PUSH</span>
                <span style="font-size:10px;opacity:0.9;font-weight:700;">HOLD: LIFT</span>
              </button>
              <button id="stumble-dive-btn" style="width:clamp(88px,19vh,116px);height:clamp(88px,19vh,116px);border-radius:50%;border:3px solid #fde047;background:linear-gradient(145deg,#f59e0b,#d97706);color:#0f172a;font-weight:900;font-size:clamp(15px,3vh,19px);box-shadow:0 8px 20px rgba(245,158,11,0.45);">DIVE</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:clamp(8px,2vh,14px);align-items:center;">
              <button id="stumble-dance-btn" style="width:clamp(88px,19vh,116px);height:clamp(88px,19vh,116px);border-radius:50%;border:3px solid #c084fc;background:linear-gradient(145deg,#a855f7,#7e22ce);color:#fff;font-weight:900;font-size:clamp(13px,2.5vh,16px);box-shadow:0 8px 20px rgba(168,85,247,0.45);">GOYANG</button>
              <button id="stumble-jump-btn" style="width:clamp(112px,24vh,148px);height:clamp(112px,24vh,148px);border-radius:50%;border:4px solid #86efac;background:linear-gradient(145deg,#22c55e,#16a34a);color:#052e16;font-weight:900;font-size:clamp(18px,3.6vh,24px);box-shadow:0 10px 24px rgba(34,197,94,0.45);">JUMP</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.transportBadgeEl = container.querySelector('#stumble-transport-badge');
    updateTransportBadge(this.transportBadgeEl, ctx.transportMode);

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

    const grabBtn = container.querySelector('#stumble-grab-btn') as HTMLElement | null;
    if (grabBtn) {
      bindHoldButton(grabBtn, (down) => {
        if (down) ctx.onUnlockAudio();
        this.grab = down;
      });
    }

    const danceBtn = container.querySelector('#stumble-dance-btn') as HTMLElement | null;
    if (danceBtn) {
      bindHoldButton(danceBtn, (down) => {
        if (down) ctx.onUnlockAudio();
        this.dance = down;
      });
    }

    const joyZone = container.querySelector('#stumble-joy-zone') as HTMLElement | null;
    const joyKnob = container.querySelector('#stumble-joy-knob') as HTMLElement | null;
    if (joyZone && joyKnob) {
      let activePointerId: number | null = null;

      const updateJoy = (clientX: number, clientY: number) => {
        const rect = joyZone.getBoundingClientRect();
        const maxR = Math.max(46, rect.width * 0.34);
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
      gas: this.dance ? true : this.gas,
      brake: this.dance ? true : this.brake,
      drift: this.jump,
      boost: this.dive,
      item: this.grab,
    };
  }

  releaseAllInputs(): void {
    this.steer = 0;
    this.gas = false;
    this.brake = false;
    this.jump = false;
    this.dive = false;
    this.grab = false;
    this.dance = false;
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
