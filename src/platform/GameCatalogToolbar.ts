import { ArrowUpDown, Check, ChevronDown, Search, SlidersHorizontal, X, createElement } from 'lucide';
import { PlatformGame } from '../sdk/GameSDK';

export type GameFilterKey = 'all' | 'solo' | 'party' | '3d' | 'board';
export type GameSortKey = 'default' | 'az' | 'za' | 'players-desc' | 'players-asc';

export interface GameCatalogQuery {
  search: string;
  filter: GameFilterKey;
  sort: GameSortKey;
}

export interface GameCatalogToolbarHandle {
  reset: () => void;
}

const FILTER_OPTIONS: ReadonlyArray<readonly [GameFilterKey, string]> = [
  ['all', 'Semua'],
  ['solo', 'Bisa Solo'],
  ['party', '5+ Pemain'],
  ['3d', '3D'],
  ['board', 'Papan & Kartu'],
];

const SORT_OPTIONS: ReadonlyArray<readonly [GameSortKey, string]> = [
  ['default', 'Urutkan: Default'],
  ['az', 'Nama: A → Z'],
  ['za', 'Nama: Z → A'],
  ['players-desc', 'Pemain: Terbanyak'],
  ['players-asc', 'Pemain: Tersedikit'],
];

export function filterAndSortGames(
  games: ReadonlyArray<PlatformGame>,
  query: GameCatalogQuery
): PlatformGame[] {
  const q = query.search.trim().toLowerCase();
  const filtered = games.filter((game) => {
    if (q) {
      const hay = `${game.title} ${game.subtitle} ${game.badge}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (query.filter === 'solo') return game.minPlayers === 1;
    if (query.filter === 'party') return game.maxPlayers >= 5;
    if (query.filter === '3d') {
      return game.title.toUpperCase().includes('3D') || game.badge.toUpperCase().includes('3D');
    }
    if (query.filter === 'board') {
      return /PAPAN|KARTU|DADU/i.test(game.badge);
    }
    return true;
  });

  const sorted = [...filtered];
  if (query.sort === 'az') {
    sorted.sort((a, b) => a.title.localeCompare(b.title));
  } else if (query.sort === 'za') {
    sorted.sort((a, b) => b.title.localeCompare(a.title));
  } else if (query.sort === 'players-desc') {
    sorted.sort((a, b) => b.maxPlayers - a.maxPlayers || a.title.localeCompare(b.title));
  } else if (query.sort === 'players-asc') {
    sorted.sort((a, b) => a.maxPlayers - b.maxPlayers || a.title.localeCompare(b.title));
  }
  return sorted;
}

export function mountGameCatalogToolbar(
  container: HTMLElement,
  initialQuery: GameCatalogQuery,
  onChange: (next: GameCatalogQuery) => void
): GameCatalogToolbarHandle {
  const state: GameCatalogQuery = { ...initialQuery };

  container.innerHTML = `
    <div class="hub-toolbar">
      <div class="hub-search-wrap">
        <span id="hub-search-icon" class="hub-search-icon" aria-hidden="true"></span>
        <input
          id="hub-search-input"
          type="text"
          class="hub-search-input"
          placeholder="Cari game..."
        />
        <button
          id="hub-search-clear"
          type="button"
          class="hub-search-clear"
          aria-label="Hapus pencarian"
          style="display:none;"
        ></button>
      </div>
      <div class="hub-filter-group" role="group" aria-label="Filter game">
        <span id="hub-filter-icon" class="hub-toolbar-icon" aria-hidden="true"></span>
        ${FILTER_OPTIONS.map(
          ([key, label]) => `
          <button type="button" data-game-filter="${key}" class="hub-filter-chip ${
            state.filter === key ? 'active' : ''
          }">${label}</button>`
        ).join('')}
      </div>
      <div class="hub-sort-wrap" id="hub-sort-dropdown">
        <button
          id="hub-sort-trigger"
          type="button"
          class="hub-sort-trigger"
          aria-haspopup="listbox"
          aria-expanded="false"
        >
          <span id="hub-sort-icon" class="hub-toolbar-icon" aria-hidden="true"></span>
          <span id="hub-sort-label">${
            SORT_OPTIONS.find(([key]) => key === state.sort)?.[1] ?? SORT_OPTIONS[0][1]
          }</span>
          <span id="hub-sort-chevron" class="hub-sort-chevron" aria-hidden="true"></span>
        </button>
        <div id="hub-sort-menu" class="hub-sort-menu" role="listbox" aria-label="Urutkan game">
          ${SORT_OPTIONS.map(
            ([key, label]) => `
            <button
              type="button"
              role="option"
              data-sort-option="${key}"
              aria-selected="${state.sort === key}"
              class="hub-sort-option ${state.sort === key ? 'active' : ''}"
            >
              <span>${label}</span>
              <span class="hub-sort-check" aria-hidden="true"></span>
            </button>`
          ).join('')}
        </div>
      </div>
    </div>
  `;

  container.querySelector('#hub-search-icon')?.appendChild(
    createElement(Search, { width: 15, height: 15, 'stroke-width': 2.2 })
  );
  container.querySelector('#hub-search-clear')?.appendChild(
    createElement(X, { width: 14, height: 14, 'stroke-width': 2.4 })
  );
  container.querySelector('#hub-filter-icon')?.appendChild(
    createElement(SlidersHorizontal, { width: 15, height: 15, 'stroke-width': 2.2 })
  );
  container.querySelector('#hub-sort-icon')?.appendChild(
    createElement(ArrowUpDown, { width: 15, height: 15, 'stroke-width': 2.2 })
  );
  container.querySelector('#hub-sort-chevron')?.appendChild(
    createElement(ChevronDown, { width: 15, height: 15, 'stroke-width': 2.2 })
  );
  container.querySelectorAll('.hub-sort-check').forEach((el) => {
    el.appendChild(createElement(Check, { width: 14, height: 14, 'stroke-width': 2.5 }));
  });

  const searchInput = container.querySelector('#hub-search-input') as HTMLInputElement;
  const clearBtn = container.querySelector('#hub-search-clear') as HTMLButtonElement;
  const sortWrap = container.querySelector('#hub-sort-dropdown') as HTMLElement;
  const sortTrigger = container.querySelector('#hub-sort-trigger') as HTMLButtonElement;
  const sortLabel = container.querySelector('#hub-sort-label') as HTMLElement;
  const sortOptions = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-sort-option]'));
  const filterBtns = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-game-filter]'));

  const syncClearBtn = () => {
    clearBtn.style.display = searchInput.value.length > 0 ? 'inline-flex' : 'none';
  };

  searchInput.value = state.search;
  syncClearBtn();

  const syncChips = () => {
    for (const b of filterBtns) {
      b.classList.toggle('active', b.dataset.gameFilter === state.filter);
    }
  };

  const setSortOpen = (open: boolean) => {
    sortWrap.classList.toggle('open', open);
    sortTrigger.setAttribute('aria-expanded', String(open));
  };

  const syncSortUi = () => {
    sortLabel.textContent =
      SORT_OPTIONS.find(([key]) => key === state.sort)?.[1] ?? SORT_OPTIONS[0][1];
    for (const opt of sortOptions) {
      const active = opt.dataset.sortOption === state.sort;
      opt.classList.toggle('active', active);
      opt.setAttribute('aria-selected', String(active));
    }
  };

  searchInput.addEventListener('input', () => {
    state.search = searchInput.value;
    syncClearBtn();
    onChange({ ...state });
  });

  clearBtn.addEventListener('click', () => {
    state.search = '';
    searchInput.value = '';
    syncClearBtn();
    searchInput.focus();
    onChange({ ...state });
  });

  for (const btn of filterBtns) {
    btn.addEventListener('click', () => {
      state.filter = (btn.dataset.gameFilter || 'all') as GameFilterKey;
      syncChips();
      onChange({ ...state });
    });
  }

  sortTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    setSortOpen(!sortWrap.classList.contains('open'));
  });

  for (const opt of sortOptions) {
    opt.addEventListener('click', (e) => {
      e.stopPropagation();
      state.sort = (opt.dataset.sortOption || 'default') as GameSortKey;
      syncSortUi();
      setSortOpen(false);
      onChange({ ...state });
    });
  }

  const onDocClick = (e: MouseEvent) => {
    if (!sortWrap.isConnected) {
      document.removeEventListener('click', onDocClick);
      return;
    }
    if (!sortWrap.contains(e.target as Node)) {
      setSortOpen(false);
    }
  };
  document.addEventListener('click', onDocClick);

  sortWrap.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setSortOpen(false);
      sortTrigger.focus();
    }
  });

  return {
    reset: () => {
      state.search = '';
      state.filter = 'all';
      state.sort = 'default';
      searchInput.value = '';
      syncClearBtn();
      syncSortUi();
      setSortOpen(false);
      syncChips();
      onChange({ ...state });
    },
  };
}
