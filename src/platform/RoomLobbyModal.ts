import QRCode from 'qrcode';
import { RefreshCw, createElement } from 'lucide';
import { ConnectedPlayer } from '../net/HostNetworkManager';
import { BotLevel, PlatformGame, PlatformPlayer } from '../sdk/GameSDK';
import { renderPlayersGrid } from './PlayersGrid';

export interface RoomQrInfo {
  roomCode: string;
  joinUrl: string;
  lanIp: string;
  lanInterfaceName: string;
}

export interface RoomPlayersViewState {
  players: PlatformPlayer[];
  remotePlayers: ConnectedPlayer[];
  maxSlots: number;
  botLevel: BotLevel;
  canStart: boolean;
}

export interface RoomLobbyModalOptions {
  game: PlatformGame;
  initialRoomCode: string;
  initialMaxSlots: number;
  initialBotLevel: BotLevel;
  onClose: () => void;
  onRefreshQr: () => void;
  onChangeMaxPlayers: (nextMax: number) => void;
  onOpenSimController: () => void;
  onFillBots: (targetCount: number) => void;
  onClearBots: () => void;
  onChangeBotLevel: (nextLevel: BotLevel) => void;
  onRemovePlayer: (player: PlatformPlayer) => void;
  onStartGame: () => void;
}

export interface RoomLobbyModalHandle {
  updateQrAndRoom: (info: RoomQrInfo) => void;
  updateSlotLimit: (maxSlots: number) => void;
  updatePlayers: (state: RoomPlayersViewState) => void;
  close: () => void;
}

const AI_LEVEL_OPTIONS: ReadonlyArray<readonly [BotLevel, string]> = [
  ['easy', 'Mudah'],
  ['medium', 'Sedang'],
  ['hard', 'Sulit'],
  ['god', 'Dewa'],
];

/**
 * Mounts the Room Lobby modal for QR joining, slot/bot configuration, and player readiness.
 */
export function mountRoomLobbyModal(
  root: HTMLElement,
  options: RoomLobbyModalOptions
): RoomLobbyModalHandle {
  const { game } = options;
  root.querySelector('#room-lobby-modal')?.remove();

  const modal = document.createElement('div');
  modal.id = 'room-lobby-modal';
  modal.className = 'room-modal-backdrop';
  modal.innerHTML = `
    <div class="room-modal-card">
      <div class="room-modal-header">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
          <span class="brand-badge" style="background:${game.accentColor};">${game.badge}</span>
          <h2 style="margin:0;font-size:20px;font-weight:900;">${game.title} — Room Lobby</h2>
        </div>
        <button type="button" id="btn-close-room" class="btn btn-secondary" style="padding:6px 12px;font-size:13px;">✕ Tutup Room</button>
      </div>

      <div class="room-modal-body">
        <div class="room-modal-left">
          <div style="font-size:12px;color:var(--muted);line-height:1.45;">
            Scan QR Code pakai kamera HP (pastikan satu Wi-Fi), lalu isi nama dan klik <strong>Gabung</strong>.
          </div>
          <div class="qr-card">
            <button
              id="btn-refresh-qr"
              type="button"
              title="Perbarui QR Code & Room"
              aria-label="Perbarui QR Code & Room"
              style="position:absolute;top:10px;right:10px;border:none;background:#e2e8f0;color:#0f172a;width:32px;height:32px;border-radius:9px;cursor:pointer;display:flex;align-items:center;justify-content:center;"
            ></button>
            <canvas id="qr-canvas"></canvas>
            <div class="room-code-pill" id="room-code">${options.initialRoomCode}</div>
            <div class="join-url-text" id="join-url">Menghubungkan...</div>
            <div id="network-label" style="font-size:11px;color:#0284c7;font-weight:700;">Mendeteksi Wi-Fi...</div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;">
            <div class="max-players-card">
              <div class="max-players-header">
                <span class="max-players-label">Maks Pemain</span>
                <span id="max-players-badge" class="max-players-badge">${options.initialMaxSlots} Pemain</span>
              </div>
              <div class="max-players-stepper">
                <button type="button" id="btn-max-dec" class="max-players-step-btn" aria-label="Kurangi Maks Pemain">−</button>
                <input id="inp-max-players" class="max-players-slider" type="range" min="1" max="${game.maxPlayers}" value="${options.initialMaxSlots}" />
                <button type="button" id="btn-max-inc" class="max-players-step-btn" aria-label="Tambah Maks Pemain">+</button>
              </div>
              <div class="max-players-presets">
                ${[2, 4, 6, 8, 10]
                  .filter((n) => n <= game.maxPlayers)
                  .map(
                    (n) => `
                  <button type="button" data-max-preset="${n}" class="max-players-chip ${
                      options.initialMaxSlots === n ? 'active' : ''
                    }">${n}P</button>
                `
                  )
                  .join('')}
              </div>
            </div>
            <button class="btn btn-secondary" id="btn-open-ctrl">
              + Buka Controller Simulasi (Tab Baru)
            </button>
            <div id="bot-fill-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <button class="btn btn-secondary" id="btn-fill-4">Isi 4P (Bots)</button>
              <button class="btn btn-secondary" id="btn-fill-10">Isi 10P (Bots)</button>
            </div>
            <button class="btn btn-danger" id="btn-clear-bots">Hapus Semua Bot</button>
          </div>
        </div>

        <div class="room-modal-right">
          <div class="section-header" style="flex-wrap:wrap;gap:10px;">
            <h3 class="section-title">Pemain di Room (<span id="player-count">0</span> / <span id="player-max-count">${game.maxPlayers}</span>)</h3>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <span id="ready-summary" class="ready-summary-pill">Menunggu pemain...</span>
              <div id="ai-level-bar" class="ai-level-bar" style="display:none;">
                <span style="font-size:12px;color:var(--muted);font-weight:700;">Level Bot:</span>
                ${AI_LEVEL_OPTIONS.map(
                  ([lvl, label]) => `
                  <button type="button" data-ai-level="${lvl}" class="btn ai-level-btn ${
                      options.initialBotLevel === lvl ? 'btn-primary' : 'btn-secondary'
                    }">${label}</button>
                `
                ).join('')}
              </div>
            </div>
          </div>

          <div class="players-grid" id="players-grid"></div>

          <div class="room-modal-footer">
            <div id="start-status-text" style="font-size:13px;color:var(--muted);font-weight:600;"></div>
            <button type="button" id="btn-start-game" class="btn btn-primary" style="padding:12px 24px;font-size:15px;">
              Mulai Game
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  root.appendChild(modal);

  const qrCanvas = modal.querySelector('#qr-canvas') as HTMLCanvasElement | null;
  const roomCodeEl = modal.querySelector('#room-code') as HTMLElement | null;
  const joinUrlEl = modal.querySelector('#join-url') as HTMLElement | null;
  const networkLabelEl = modal.querySelector('#network-label') as HTMLElement | null;
  const playersGridEl = modal.querySelector('#players-grid') as HTMLElement | null;
  const playerCountEl = modal.querySelector('#player-count') as HTMLElement | null;
  const playerMaxCountEl = modal.querySelector('#player-max-count') as HTMLElement | null;
  const maxInput = modal.querySelector('#inp-max-players') as HTMLInputElement | null;
  const maxBadge = modal.querySelector('#max-players-badge') as HTMLElement | null;
  const botFillGrid = modal.querySelector('#bot-fill-grid') as HTMLElement | null;
  const btnFill4 = modal.querySelector('#btn-fill-4') as HTMLButtonElement | null;
  const btnFill10 = modal.querySelector('#btn-fill-10') as HTMLButtonElement | null;
  const aiLevelBar = modal.querySelector('#ai-level-bar') as HTMLElement | null;
  const startBtn = modal.querySelector('#btn-start-game') as HTMLButtonElement | null;
  const statusText = modal.querySelector('#start-status-text') as HTMLElement | null;
  const summaryEl = modal.querySelector('#ready-summary') as HTMLElement | null;

  let currentMaxSlots = options.initialMaxSlots;

  const refreshBtn = modal.querySelector('#btn-refresh-qr');
  if (refreshBtn) {
    refreshBtn.appendChild(createElement(RefreshCw, { width: 18, height: 18, 'stroke-width': 2.5 }));
    refreshBtn.addEventListener('click', options.onRefreshQr);
  }

  modal.querySelector('#btn-close-room')?.addEventListener('click', options.onClose);

  modal.querySelector('#btn-max-dec')?.addEventListener('click', () => {
    options.onChangeMaxPlayers(currentMaxSlots - 1);
  });
  modal.querySelector('#btn-max-inc')?.addEventListener('click', () => {
    options.onChangeMaxPlayers(currentMaxSlots + 1);
  });
  maxInput?.addEventListener('input', () => {
    options.onChangeMaxPlayers(Number(maxInput.value || game.maxPlayers));
  });
  modal.querySelectorAll<HTMLButtonElement>('[data-max-preset]').forEach((chip) => {
    chip.addEventListener('click', () => {
      options.onChangeMaxPlayers(Number(chip.dataset.maxPreset || game.maxPlayers));
    });
  });

  modal.querySelector('#btn-open-ctrl')?.addEventListener('click', options.onOpenSimController);
  btnFill4?.addEventListener('click', () => options.onFillBots(4));
  btnFill10?.addEventListener('click', () => options.onFillBots(currentMaxSlots));
  modal.querySelector('#btn-clear-bots')?.addEventListener('click', options.onClearBots);

  modal.querySelectorAll<HTMLButtonElement>('[data-ai-level]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextLevel = (btn.dataset.aiLevel || 'medium') as BotLevel;
      modal.querySelectorAll<HTMLButtonElement>('[data-ai-level]').forEach((b) => {
        b.className = `btn ai-level-btn ${
          b.dataset.aiLevel === nextLevel ? 'btn-primary' : 'btn-secondary'
        }`;
      });
      options.onChangeBotLevel(nextLevel);
    });
  });

  startBtn?.addEventListener('click', options.onStartGame);

  const updateStartButtonState = (state: RoomPlayersViewState): void => {
    if (!startBtn || !statusText) return;

    const connectedHumans = state.remotePlayers.filter((p) => p.connected);
    const readyCount = connectedHumans.filter((p) => p.ready).length;

    if (state.players.length === 0) {
      startBtn.disabled = true;
      statusText.textContent =
        'Belum ada pemain yang masuk. Scan QR Code dari HP atau tambah Bot dulu.';
      if (summaryEl) {
        summaryEl.textContent = 'Belum ada pemain';
        summaryEl.className = 'ready-summary-pill waiting';
      }
      return;
    }

    if (connectedHumans.length === 0) {
      startBtn.disabled = false;
      statusText.textContent = 'Siap main solo dengan Keyboard PC & Bot!';
      if (summaryEl) {
        summaryEl.textContent = 'Mode Solo & Bot';
        summaryEl.className = 'ready-summary-pill ready';
      }
      return;
    }

    startBtn.disabled = !state.canStart;
    if (state.canStart) {
      statusText.textContent = `Semua pemain siap (${readyCount}/${connectedHumans.length})! Yuk, mulai gamenya.`;
      if (summaryEl) {
        summaryEl.textContent = `${readyCount}/${connectedHumans.length} Siap`;
        summaryEl.className = 'ready-summary-pill ready';
      }
    } else {
      statusText.textContent = `Menunggu semua pemain menekan Siap (${readyCount}/${connectedHumans.length} sudah siap).`;
      if (summaryEl) {
        summaryEl.textContent = `${readyCount}/${connectedHumans.length} Siap`;
        summaryEl.className = 'ready-summary-pill waiting';
      }
    }
  };

  const updateSlotLimit = (maxSlots: number): void => {
    currentMaxSlots = maxSlots;
    if (maxInput) maxInput.value = String(maxSlots);
    if (maxBadge) maxBadge.textContent = `${maxSlots} Pemain`;
    if (playerMaxCountEl) playerMaxCountEl.textContent = String(maxSlots);

    modal.querySelectorAll<HTMLButtonElement>('[data-max-preset]').forEach((chip) => {
      chip.classList.toggle('active', Number(chip.dataset.maxPreset) === maxSlots);
    });

    if (botFillGrid) {
      botFillGrid.style.gridTemplateColumns = maxSlots > 4 ? '1fr 1fr' : '1fr';
    }
    if (btnFill4) {
      btnFill4.textContent = `Isi ${Math.min(4, maxSlots)}P (Bots)`;
    }
    if (btnFill10) {
      btnFill10.textContent = `Isi ${maxSlots}P (Bots)`;
      btnFill10.style.display = maxSlots > 4 ? '' : 'none';
    }
  };

  updateSlotLimit(options.initialMaxSlots);

  return {
    updateQrAndRoom: (info) => {
      if (roomCodeEl) roomCodeEl.textContent = info.roomCode;
      if (joinUrlEl) joinUrlEl.textContent = info.joinUrl;
      if (networkLabelEl) {
        networkLabelEl.textContent = info.lanInterfaceName
          ? `Wi-Fi / LAN Aktif: ${info.lanIp} (${info.lanInterfaceName})`
          : `Wi-Fi / LAN Aktif: ${info.lanIp}`;
      }
      if (qrCanvas && info.roomCode !== '----') {
        QRCode.toCanvas(qrCanvas, info.joinUrl, {
          width: 180,
          margin: 1,
          color: { dark: '#0f172a', light: '#ffffff' },
        }).catch(() => {});
      }
    },
    updateSlotLimit,
    updatePlayers: (state) => {
      currentMaxSlots = state.maxSlots;
      if (playerCountEl) playerCountEl.textContent = String(state.players.length);
      if (playerMaxCountEl) playerMaxCountEl.textContent = String(state.maxSlots);
      if (aiLevelBar) {
        aiLevelBar.style.display = state.players.some((p) => p.isBot) ? 'flex' : 'none';
      }
      if (playersGridEl) {
        renderPlayersGrid({
          container: playersGridEl,
          gameId: game.id,
          gameMaxPlayers: game.maxPlayers,
          maxSlots: state.maxSlots,
          players: state.players,
          remotePlayers: state.remotePlayers,
          botLevel: state.botLevel,
          onRemovePlayer: options.onRemovePlayer,
          onAddSlot: options.onChangeMaxPlayers,
        });
      }
      updateStartButtonState(state);
    },
    close: () => {
      modal.remove();
    },
  };
}
