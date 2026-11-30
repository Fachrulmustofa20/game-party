import { ConnectedPlayer, HostNetworkManager } from '../net/HostNetworkManager';
import { BotLevel, HostSDKContext, PlatformGame, PlatformPlayer } from '../sdk/GameSDK';
import { GameCatalogQuery } from './GameCatalogToolbar';
import { BOT_COLORS, createPlatformGames, getActiveRoster } from './GameRegistry';
import { showHelpModal } from './HelpModal';
import { mountHubView } from './HubView';
import { KeyboardFallbackInput } from './KeyboardFallbackInput';
import { RoomLobbyModalHandle, mountRoomLobbyModal } from './RoomLobbyModal';
import { WakeLockManager } from './WakeLockManager';

const ROOM_STORAGE_KEY = 'nitro_host_room_code';
const DONATION_URL = 'https://saweria.co/fachrulmustofa';
const DEVELOPER_URL = 'https://fachrulmustofa.site/';

export class PlatformApp {
  private root: HTMLElement;
  private net: HostNetworkManager;
  private roomCode = '----';
  private lanIp = window.location.hostname;
  private lanInterfaceName = '';
  private remotePlayers: ConnectedPlayer[] = [];
  private bots: PlatformPlayer[] = [];
  private botLevel: BotLevel = 'medium';
  private customMaxPlayers: number | null = null;
  private activeGame: PlatformGame | null = null;
  private games: PlatformGame[] = createPlatformGames();
  private selectedGame: PlatformGame = this.games[0];
  private catalogQuery: GameCatalogQuery = { search: '', filter: 'all', sort: 'default' };

  private roomModal: RoomLobbyModalHandle | null = null;
  private wakeLock = new WakeLockManager();
  private keyboard = new KeyboardFallbackInput();

  constructor(root: HTMLElement) {
    this.root = root;
    this.net = new HostNetworkManager({
      onRoomCreated: (code) => {
        this.roomCode = code;
        localStorage.setItem(ROOM_STORAGE_KEY, code);
        this.updateQrAndRoom();
        this.net.syncSelectedGame(this.selectedGame.id);
        this.syncBotsToServer();
      },
      onPlayersChanged: (players) => {
        this.remotePlayers = players;
        if (players.some((p) => p.connected)) {
          this.bots = this.bots.filter((b) => b.id !== 'local_p1');
        }
        if (this.activeGame) {
          this.net.sendReliableEvent('*', {
            type: 'game_started',
            gameId: this.activeGame.id,
            layout: this.activeGame.controllerLayout,
          });
        }
        this.syncPlayersUi();
      },
      onReliableEvent: (playerId, event) => {
        if (event.type === 'launch_game' && typeof event.gameId === 'string') {
          const g = this.games.find((x) => x.id === event.gameId);
          if (g) this.launchGame(g);
        } else if (event.type === 'exit_game' && this.activeGame) {
          this.exitToHub();
        } else if (event.type === 'ping_vibrate') {
          this.net.sendReliableEvent(playerId, { type: 'vibrate', pattern: [40] });
        }
      },
    });
  }

  mount(): void {
    this.renderHub();
    void this.fetchLanInfo();
    this.keyboard.bind();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.activeGame !== null) {
        void this.wakeLock.request();
      }
    });
  }

  private async fetchLanInfo(): Promise<void> {
    try {
      const res = await fetch('/api/network-info', { cache: 'no-store' });
      const data = (await res.json()) as {
        ips?: string[];
        primaryInterface?: { name: string; address: string } | null;
      };
      const nextIp = data.primaryInterface?.address || data.ips?.[0];
      const nextName = data.primaryInterface?.name || '';
      if (nextIp && (nextIp !== this.lanIp || nextName !== this.lanInterfaceName)) {
        this.lanIp = nextIp;
        this.lanInterfaceName = nextName;
        this.updateQrAndRoom();
      }
    } catch {
      // keep current hostname/IP
    }
  }

  private getJoinUrl(): string {
    const portPart = window.location.port ? `:${window.location.port}` : '';
    const host =
      this.lanIp && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
        ? this.lanIp
        : window.location.hostname;
    return `${window.location.protocol}//${host}${portPart}/?mode=controller&room=${this.roomCode}`;
  }

  private updateQrAndRoom(): void {
    this.roomModal?.updateQrAndRoom({
      roomCode: this.roomCode,
      joinUrl: this.getJoinUrl(),
      lanIp: this.lanIp,
      lanInterfaceName: this.lanInterfaceName,
    });
  }

  private getSlotLimit(): number {
    const gameMax = (this.activeGame ?? this.selectedGame).maxPlayers;
    return this.customMaxPlayers ? Math.min(gameMax, Math.max(1, this.customMaxPlayers)) : gameMax;
  }

  private getMergedPlayers(maxSlots = this.getSlotLimit()): PlatformPlayer[] {
    const list: PlatformPlayer[] = this.remotePlayers
      .filter((p) => p.connected)
      .slice(0, maxSlots)
      .map((p, idx) => ({
        id: p.id,
        slot: p.slot < maxSlots ? p.slot : idx,
        name: p.name,
        color: p.color,
        characterId: p.characterId,
        isBot: false,
        connected: p.connected,
        transport: p.transport,
        pingMs: p.pingMs,
      }));

    const usedSlots = new Set(list.map((p) => p.slot));
    for (const bot of this.bots) {
      if (list.length >= maxSlots) break;
      let slot = 0;
      while (usedSlots.has(slot) && slot < maxSlots) slot++;
      if (slot < maxSlots) {
        usedSlots.add(slot);
        list.push({ ...bot, slot });
      }
    }
    return list.sort((a, b) => a.slot - b.slot);
  }

  private addBotsToFill(targetCount: number): void {
    const maxSlots = this.getSlotLimit();
    const cappedTarget = Math.min(maxSlots, targetCount);
    const activeHumans = this.remotePlayers.filter((p) => p.connected).slice(0, maxSlots);
    const usedSlots = new Set(activeHumans.map((p, idx) => (p.slot < maxSlots ? p.slot : idx)));
    this.bots = [];

    const roster = getActiveRoster((this.activeGame ?? this.selectedGame).id);

    // If no phone controllers are connected, assign Slot 0 to PC Keyboard (P1) so user can play vs AI
    if (activeHumans.length === 0 && cappedTarget >= 1) {
      usedSlots.add(0);
      this.bots.push({
        id: 'local_p1',
        slot: 0,
        name: 'PC Driver',
        color: BOT_COLORS[0],
        characterId: roster[0].id,
        isBot: false,
        connected: true,
        transport: 'bot',
        pingMs: 0,
      });
    }

    const usedChars = new Set(
      activeHumans.map((p) => p.characterId).filter((c): c is string => Boolean(c))
    );
    const needed = Math.max(0, cappedTarget - usedSlots.size);
    for (let i = 0; i < needed; i++) {
      let slot = 0;
      while (usedSlots.has(slot) && slot < maxSlots) slot++;
      if (slot >= maxSlots) break;
      usedSlots.add(slot);
      const freeChar =
        roster.find((c) => !usedChars.has(c.id)) ?? roster[slot % roster.length];
      usedChars.add(freeChar.id);
      this.bots.push({
        id: `bot_${i + 1}`,
        slot,
        name: `Bot ${i + 1}`,
        color: BOT_COLORS[slot % BOT_COLORS.length],
        characterId: freeChar.id,
        isBot: true,
        botLevel: this.botLevel,
        connected: true,
        transport: 'bot',
        pingMs: 0,
      });
    }
    this.syncPlayersUi();
  }

  private remapBotsToActiveRoster(): void {
    const roster = getActiveRoster((this.activeGame ?? this.selectedGame).id);
    const used = new Set(
      this.remotePlayers
        .filter((p) => p.connected)
        .map((p) => p.characterId)
        .filter((c): c is string => Boolean(c))
    );
    for (const bot of this.bots) {
      const valid = bot.characterId && roster.some((c) => c.id === bot.characterId);
      if (!valid || used.has(bot.characterId!)) {
        const free = roster.find((c) => !used.has(c.id)) ?? roster[bot.slot % roster.length];
        bot.characterId = free.id;
      }
      if (bot.characterId) used.add(bot.characterId);
    }
  }

  private renderHub(): void {
    this.roomModal = null;
    mountHubView(this.root, {
      games: this.games,
      query: this.catalogQuery,
      onQueryChange: (next) => {
        this.catalogQuery = next;
      },
      onSelectGame: (game) => this.openRoomModal(game, true),
      onDonate: () => {
        window.open(DONATION_URL, '_blank', 'noopener,noreferrer');
      },
      onHelp: () => {
        showHelpModal(this.root, {
          developerUrl: DEVELOPER_URL,
          donationUrl: DONATION_URL,
        });
      },
    });
  }

  private openRoomModal(game: PlatformGame, createNewConnection: boolean): void {
    this.selectedGame = game;

    if (createNewConnection) {
      this.roomCode = '----';
      this.remotePlayers = [];
      this.bots = [];
      this.customMaxPlayers = game.maxPlayers;
    } else {
      this.customMaxPlayers = Math.min(
        game.maxPlayers,
        Math.max(1, this.customMaxPlayers ?? game.maxPlayers)
      );
      this.remapBotsToActiveRoster();
    }

    this.roomModal = mountRoomLobbyModal(this.root, {
      game,
      initialRoomCode: this.roomCode,
      initialMaxSlots: this.getSlotLimit(),
      initialBotLevel: this.botLevel,
      onClose: () => this.closeRoomModal(),
      onRefreshQr: () => {
        localStorage.removeItem(ROOM_STORAGE_KEY);
        this.net.regenerateRoom();
        void this.fetchLanInfo();
      },
      onChangeMaxPlayers: (nextMax) => this.setCustomMaxPlayers(nextMax),
      onOpenSimController: () => {
        window.open(`/?mode=controller&room=${this.roomCode}`, '_blank');
      },
      onFillBots: (targetCount) => this.addBotsToFill(targetCount),
      onClearBots: () => {
        this.bots = [];
        this.syncPlayersUi();
      },
      onChangeBotLevel: (nextLevel) => {
        this.botLevel = nextLevel;
        this.bots = this.bots.map((b) => (b.isBot ? { ...b, botLevel: nextLevel } : b));
        this.syncPlayersUi();
      },
      onRemovePlayer: (player) => this.removePlayer(player),
      onStartGame: () => {
        if (!this.canStartGame()) return;
        this.launchGame(this.selectedGame);
      },
    });

    if (createNewConnection) {
      localStorage.removeItem(ROOM_STORAGE_KEY);
      this.net.connect();
      void this.fetchLanInfo();
    } else {
      this.net.syncSelectedGame(game.id);
      this.updateQrAndRoom();
    }

    this.syncPlayersUi();
  }

  private closeRoomModal(): void {
    localStorage.removeItem(ROOM_STORAGE_KEY);
    this.net.closeRoom();
    this.remotePlayers = [];
    this.bots = [];
    this.roomCode = '----';
    this.roomModal?.close();
    this.roomModal = null;
  }

  private canStartGame(): boolean {
    const merged = this.getMergedPlayers();
    if (merged.length === 0) return false;
    const connectedHumans = this.remotePlayers.filter((p) => p.connected);
    if (connectedHumans.length === 0) return true;
    return connectedHumans.every((p) => p.ready);
  }

  private setCustomMaxPlayers(nextVal: number): void {
    const clamped = Math.min(this.selectedGame.maxPlayers, Math.max(1, Math.round(nextVal)));
    this.customMaxPlayers = clamped;

    const humansCount = this.remotePlayers.filter((p) => p.connected).length;
    const maxBotsAllowed = Math.max(0, clamped - humansCount);
    if (this.bots.length > maxBotsAllowed) {
      this.bots = this.bots.slice(0, maxBotsAllowed);
    }

    this.roomModal?.updateSlotLimit(clamped);
    this.syncPlayersUi();
  }

  private syncBotsToServer(): void {
    const botChars = this.bots
      .map((b) => b.characterId)
      .filter((c): c is string => Boolean(c));
    this.net.syncBotCharacters(botChars);
  }

  private syncPlayersUi(): void {
    this.syncBotsToServer();
    const maxSlots = this.getSlotLimit();
    this.roomModal?.updatePlayers({
      players: this.getMergedPlayers(maxSlots),
      remotePlayers: this.remotePlayers,
      maxSlots,
      botLevel: this.botLevel,
      canStart: this.canStartGame(),
    });
  }

  private removePlayer(player: PlatformPlayer): void {
    if (player.isBot || player.id === 'local_p1') {
      this.bots = this.bots.filter((b) => b.id !== player.id);
      this.syncPlayersUi();
      return;
    }
    this.net.removePlayer(player.id);
  }

  private launchGame(game: PlatformGame): void {
    this.selectedGame = game;
    this.net.syncSelectedGame(game.id);
    const maxSlots = game.maxPlayers;
    const current = this.getMergedPlayers(maxSlots);
    const roster = getActiveRoster(game.id);

    // Ensure at least 1 local player + bots up to game capacity (max 4 default for 10P, 2 for 2P)
    if (current.length === 0) {
      const botCount = Math.min(maxSlots - 1, 3);
      this.bots = [
        {
          id: 'local_p1',
          slot: 0,
          name: 'PC Driver',
          color: BOT_COLORS[0],
          characterId: roster[0].id,
          isBot: false,
          connected: true,
          transport: 'bot',
          pingMs: 0,
        },
        ...Array.from({ length: botCount }, (_, i) => ({
          id: `bot_${i + 1}`,
          slot: i + 1,
          name: `Bot ${i + 1}`,
          color: BOT_COLORS[i + 1],
          characterId: roster[(i + 1) % roster.length].id,
          isBot: true,
          botLevel: this.botLevel,
          connected: true,
          transport: 'bot' as const,
          pingMs: 0,
        })),
      ];
      this.syncBotsToServer();
    } else if (current.length < game.minPlayers) {
      this.addBotsToFill(game.minPlayers);
    }

    this.activeGame = game;
    this.roomModal = null;
    void this.wakeLock.request();
    this.root.innerHTML = '';
    const stage = document.createElement('div');
    stage.className = 'game-stage';
    this.root.appendChild(stage);

    this.net.sendReliableEvent('*', {
      type: 'game_started',
      gameId: game.id,
      layout: game.controllerLayout,
    });

    const sdk: HostSDKContext = {
      getPlayers: () => this.getMergedPlayers(),
      getInput: (playerId: string) => {
        if (playerId === 'local_p1') {
          return this.keyboard.getInput();
        }
        return this.net.getInputMap().get(playerId);
      },
      sendTelemetry: (playerId, packet) => {
        if (playerId !== 'local_p1' && !playerId.startsWith('bot_')) {
          this.net.sendTelemetry(playerId, packet);
        }
      },
      sendVibrate: (playerId, pattern) => {
        if (playerId !== 'local_p1' && !playerId.startsWith('bot_')) {
          this.net.sendReliableEvent(playerId, { type: 'vibrate', pattern });
        }
      },
      sendReliableEvent: (playerId, event) => {
        this.net.sendReliableEvent(playerId, event);
      },
      exitToHub: () => this.exitToHub(),
    };

    game.mount(stage, sdk);
  }

  private exitToHub(): void {
    if (this.activeGame) {
      this.activeGame.unmount();
      this.activeGame = null;
    }
    void this.wakeLock.release();
    this.net.sendReliableEvent('*', { type: 'returned_to_hub' });
    this.net.resetPlayersReady();
    const hasConnectedHumans = this.remotePlayers.some((p) => p.connected);
    this.renderHub();
    if (hasConnectedHumans) {
      this.openRoomModal(this.selectedGame, false);
    } else {
      this.net.closeRoom();
      this.remotePlayers = [];
      this.bots = [];
      this.roomCode = '----';
    }
  }
}
