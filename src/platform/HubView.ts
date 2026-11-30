import { PlatformGame } from '../sdk/GameSDK';
import {
  GameCatalogQuery,
  GameCatalogToolbarHandle,
  filterAndSortGames,
  mountGameCatalogToolbar,
} from './GameCatalogToolbar';

export interface HubViewOptions {
  games: ReadonlyArray<PlatformGame>;
  query: GameCatalogQuery;
  onQueryChange: (next: GameCatalogQuery) => void;
  onSelectGame: (game: PlatformGame) => void;
  onDonate: () => void;
  onHelp: () => void;
}

export interface HubViewHandle {
  renderGamesGrid: () => void;
}

/**
 * Mounts the hub landing header, catalog toolbar, and game cards grid.
 */
export function mountHubView(root: HTMLElement, options: HubViewOptions): HubViewHandle {
  let currentQuery: GameCatalogQuery = { ...options.query };

  root.innerHTML = `
    <div class="hub-landing">
      <header class="hub-topbar">
        <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
          <div class="brand-title">
            <img src="/gaming-party-icon.svg" alt="Gaming Party" style="width:34px;height:34px;border-radius:9px;display:block;" />
            <span>GAMING PARTY</span>
            <span class="brand-badge">Multiplayer 10P</span>
          </div>
          <span style="font-size:13px;color:var(--muted);">
            Pilih game favoritmu untuk bikin room dan sambungkan HP sebagai kontroler.
          </span>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <button
            class="btn"
            id="btn-donate"
            style="background:linear-gradient(135deg,#f59e0b,#ec4899);color:#fff;font-weight:800;border:none;"
          >
            ♥ Donasi / Dukung Developer
          </button>
          <button class="btn btn-secondary" id="btn-help">
            ? Bantuan &amp; Panduan
          </button>
        </div>
      </header>

      <main class="hub-main" style="max-width:1360px;width:100%;margin:0 auto;">
        <div>
          <div class="section-header" style="margin-bottom:12px;">
            <h2 class="section-title">Pilih Game</h2>
            <span id="hub-games-count" style="font-size:12px;color:var(--muted);">Klik tombol Buat Room &amp; Main di game yang ingin dimainkan</span>
          </div>
          <div id="hub-toolbar-root"></div>
          <div class="games-grid" id="games-grid"></div>
        </div>
      </main>
    </div>
  `;

  root.querySelector('#btn-donate')?.addEventListener('click', options.onDonate);
  root.querySelector('#btn-help')?.addEventListener('click', options.onHelp);

  let toolbar: GameCatalogToolbarHandle | null = null;

  const renderGamesGrid = (): void => {
    const gamesGrid = root.querySelector('#games-grid');
    if (!gamesGrid) return;
    gamesGrid.innerHTML = '';

    const sorted = filterAndSortGames(options.games, currentQuery);

    const countEl = root.querySelector('#hub-games-count');
    if (countEl) {
      countEl.textContent = `Menampilkan ${sorted.length} dari ${options.games.length} game`;
    }

    if (sorted.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'hub-empty-state';
      empty.innerHTML = `
        <div style="font-size:15px;font-weight:800;color:var(--text);">Tidak ada game yang cocok</div>
        <div style="font-size:12px;">Coba ubah kata kunci pencarian atau reset filter.</div>
        <button type="button" id="btn-reset-game-filter" class="btn btn-secondary" style="padding:8px 14px;font-size:12px;">Reset Filter</button>
      `;
      empty.querySelector('#btn-reset-game-filter')?.addEventListener('click', () => {
        toolbar?.reset();
      });
      gamesGrid.appendChild(empty);
      return;
    }

    for (const game of sorted) {
      const card = document.createElement('div');
      card.className = 'game-card';

      card.innerHTML = `
        <div style="border-radius:12px;overflow:hidden;aspect-ratio:16/9;background:#070b14;border:1px solid rgba(255,255,255,0.08);">
          <img src="${game.coverImage}" alt="${game.title}" style="width:100%;height:100%;object-fit:cover;display:block;" />
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="brand-badge" style="background:${game.accentColor};">${game.badge}</span>
          <span style="font-size:12px;color:var(--muted);">${game.minPlayers}–${game.maxPlayers} Pemain</span>
        </div>
        <h3>${game.title}</h3>
        <p>${game.subtitle}</p>
        <button class="btn btn-primary btn-play" style="margin-top:auto;">Buat Room</button>
      `;

      card.querySelector('.btn-play')?.addEventListener('click', (e) => {
        e.stopPropagation();
        options.onSelectGame(game);
      });

      if (game.mountCardOverlay) {
        const sheet = document.createElement('div');
        sheet.className = 'game-card-hover-sheet';
        card.appendChild(sheet);
        game.mountCardOverlay(sheet, () => options.onSelectGame(game));
      }
      gamesGrid.appendChild(card);
    }
  };

  const toolbarRoot = root.querySelector('#hub-toolbar-root') as HTMLElement | null;
  if (toolbarRoot) {
    toolbar = mountGameCatalogToolbar(toolbarRoot, currentQuery, (next) => {
      currentQuery = next;
      options.onQueryChange(next);
      renderGamesGrid();
    });
  }

  renderGamesGrid();

  return { renderGamesGrid };
}
