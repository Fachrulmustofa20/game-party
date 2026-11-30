import { Plus, createElement } from 'lucide';
import { ConnectedPlayer } from '../net/HostNetworkManager';
import { BotLevel, PlatformPlayer } from '../sdk/GameSDK';
import { getCharacterDisplayName } from './GameRegistry';

export interface PlayersGridRenderOptions {
  container: HTMLElement;
  gameId: string;
  gameMaxPlayers: number;
  maxSlots: number;
  players: PlatformPlayer[];
  remotePlayers: ConnectedPlayer[];
  botLevel: BotLevel;
  onRemovePlayer: (player: PlatformPlayer) => void;
  onAddSlot: (nextMaxSlots: number) => void;
}

const BOT_LEVEL_LABELS: Record<BotLevel, string> = {
  easy: 'Mudah',
  medium: 'Sedang',
  hard: 'Sulit',
  god: 'Dewa',
};

/**
 * Renders the room lobby player slots grid, including empty slots and add-slot button.
 */
export function renderPlayersGrid(options: PlayersGridRenderOptions): void {
  const {
    container,
    gameId,
    gameMaxPlayers,
    maxSlots,
    players,
    remotePlayers,
    botLevel,
    onRemovePlayer,
    onAddSlot,
  } = options;

  container.style.gridTemplateColumns =
    maxSlots <= 2 ? 'repeat(2, minmax(0, 1fr))' : 'repeat(auto-fill, minmax(175px, 1fr))';

  const bySlot = new Map(players.map((p) => [p.slot, p]));
  const aiLevelLabel = BOT_LEVEL_LABELS[botLevel] ?? 'Sedang';

  container.innerHTML = '';

  for (let slot = 0; slot < maxSlots; slot++) {
    const p = bySlot.get(slot);
    const cell = document.createElement('div');

    if (!p) {
      cell.className = 'player-slot empty';
      cell.textContent = `Slot P${slot + 1}`;
    } else {
      cell.className = 'player-slot active';
      const badgeClass =
        p.transport === 'webrtc' ? 'badge-rtc' : p.transport === 'bot' ? 'badge-bot' : 'badge-ws';
      const badgeLabel =
        p.id === 'local_p1'
          ? 'Keyboard PC'
          : p.transport === 'webrtc'
          ? 'WebRTC P2P'
          : p.transport === 'bot'
          ? `AI Bot • ${aiLevelLabel}`
          : p.transport === 'ws-fallback'
          ? 'WS Relay'
          : 'Connecting...';
      const pingLabel = p.isBot ? '0 ms' : `${p.pingMs} ms`;
      const charName = p.characterId
        ? getCharacterDisplayName(gameId, p.characterId, slot)
        : 'Lagi pilih karakter...';
      const remoteMatch =
        !p.isBot && p.id !== 'local_p1'
          ? remotePlayers.find((rp) => rp.id === p.id)
          : undefined;
      const isReady = p.isBot || p.id === 'local_p1' ? true : Boolean(remoteMatch?.ready);
      const readyBadge = isReady
        ? '<span class="slot-ready-badge ready">Siap</span>'
        : '<span class="slot-ready-badge waiting">Belum Siap</span>';

      cell.innerHTML = `
        <div class="slot-top">
          <span class="color-dot" style="background:${p.color};"></span>
          <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">P${slot + 1} ${p.name}</span>
          <button type="button" class="slot-delete-btn" title="Hapus ${p.name}" aria-label="Hapus ${p.name}">✕</button>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0;">
          <span style="font-size:11px;color:var(--muted);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${charName}</span>
          ${readyBadge}
        </div>
        <div class="slot-meta">
          <span class="${badgeClass}">${badgeLabel}</span>
          <span>${pingLabel}</span>
        </div>
      `;
      cell.querySelector('.slot-delete-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        onRemovePlayer(p);
      });
    }

    container.appendChild(cell);
  }

  if (maxSlots < gameMaxPlayers) {
    const addCell = document.createElement('button');
    addCell.type = 'button';
    addCell.className = 'player-slot add-slot';
    addCell.title = `Tambah Maks Slot ke ${maxSlots + 1}`;
    addCell.setAttribute('aria-label', `Tambah Maks Slot ke ${maxSlots + 1}`);
    const plusWrap = document.createElement('span');
    plusWrap.className = 'slot-plus-icon';
    plusWrap.appendChild(createElement(Plus, { width: 16, height: 16, 'stroke-width': 2.5 }));
    const label = document.createElement('span');
    label.textContent = `Tambah Slot (P${maxSlots + 1})`;
    addCell.appendChild(plusWrap);
    addCell.appendChild(label);
    addCell.addEventListener('click', () => {
      onAddSlot(maxSlots + 1);
    });
    container.appendChild(addCell);
  }
}
