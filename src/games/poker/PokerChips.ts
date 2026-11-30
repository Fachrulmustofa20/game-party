export interface ChipDenom {
  value: number;
  fill: string;
  rim: string;
}

const CHIP_DENOMS: readonly ChipDenom[] = [
  { value: 500, fill: '#9333ea', rim: '#f3e8ff' },
  { value: 100, fill: '#1e293b', rim: '#e2e8f0' },
  { value: 25, fill: '#16a34a', rim: '#dcfce7' },
  { value: 5, fill: '#dc2626', rim: '#fee2e2' },
  { value: 1, fill: '#2563eb', rim: '#dbeafe' },
];

export function renderPokerChipSvg(
  fill = '#dc2626',
  rim = '#f8fafc',
  size = 22,
  centerGlyph = '♠'
): string {
  return `
    <svg viewBox="0 0 36 36" width="${size}" height="${size}" style="display:block;flex-shrink:0;filter:drop-shadow(0 2px 2px rgba(0,0,0,0.5));" aria-hidden="true">
      <circle cx="18" cy="18" r="16.5" fill="${fill}" stroke="#0f172a" stroke-width="1.4"/>
      <circle cx="18" cy="18" r="14.2" fill="none" stroke="${rim}" stroke-width="3.2" stroke-dasharray="5.2 6.0" stroke-linecap="butt"/>
      <circle cx="18" cy="18" r="10.8" fill="${fill}" stroke="rgba(255,255,255,0.72)" stroke-width="1.2" stroke-dasharray="2.4 2.2"/>
      <circle cx="18" cy="18" r="8.2" fill="rgba(15,23,42,0.28)"/>
      <text x="18" y="21.5" text-anchor="middle" fill="#ffffff" font-family="Inter,system-ui,sans-serif" font-weight="900" font-size="10.5">${centerGlyph}</text>
    </svg>
  `;
}

export function renderChipStackHtml(amount: number, maxChips = 4, size = 20): string {
  if (amount <= 0) {
    return `<span class="pk-chip-stack" aria-hidden="true">${renderPokerChipSvg('#334155', '#94a3b8', size, '0')}</span>`;
  }

  let rem = amount;
  const chips: ChipDenom[] = [];
  for (const d of CHIP_DENOMS) {
    while (rem >= d.value && chips.length < maxChips) {
      chips.push(d);
      rem -= d.value;
    }
    if (chips.length >= maxChips) break;
  }
  if (chips.length === 0) chips.push(CHIP_DENOMS[CHIP_DENOMS.length - 1]);

  return `
    <span class="pk-chip-stack" aria-hidden="true">
      ${chips
        .map(
          (c, i) =>
            `<span class="pk-chip-layer" style="margin-left:${i === 0 ? 0 : -Math.round(size * 0.52)}px;z-index:${
              i + 1
            };">${renderPokerChipSvg(c.fill, c.rim, size)}</span>`
        )
        .join('')}
    </span>
  `;
}
