import {
  CharacterOption,
  CharacterPickerContext,
  GameCharacterView,
  mountStandardCharacterPicker,
} from '../../controller/GameCharacterView';
import { STUMBLE_CHARACTERS, StumbleCharacterDef } from '../../sdk/StumbleCharacters';

function renderSuperheroSvg(hero: StumbleCharacterDef, size: number): string {
  const cape = hero.hasCape
    ? `<path d="M16 26 L10 54 L54 54 L48 26 Z" fill="${hero.capeColor ?? hero.accentColor}" opacity="0.85"/>`
    : '';
  const ears = hero.hasBatEars
    ? `<polygon points="21,16 18,4 27,13" fill="${hero.color}"/><polygon points="43,16 46,4 37,13" fill="${hero.color}"/>`
    : '';
  const mask = hero.hasMask
    ? `<rect x="20" y="16" width="24" height="9" rx="4.5" fill="${hero.accentColor}" opacity="0.92"/>`
    : '';
  return `
    <svg viewBox="0 0 64 64" width="${size}" height="${size}" style="display:block;" aria-hidden="true">
      ${cape}
      ${ears}
      <rect x="18" y="12" width="28" height="42" rx="14" fill="${hero.color}" stroke="#ffffff" stroke-width="2"/>
      ${mask}
      <circle cx="26" cy="20.5" r="2.2" fill="#0f172a"/>
      <circle cx="38" cy="20.5" r="2.2" fill="#0f172a"/>
      <circle cx="32" cy="36" r="6" fill="${hero.accentColor}" stroke="#ffffff" stroke-width="1.5"/>
      <rect x="19" y="43" width="26" height="4" rx="2" fill="${hero.accentColor}"/>
    </svg>
  `;
}

const ITEMS: CharacterOption[] = STUMBLE_CHARACTERS.map((h) => ({
  id: h.id,
  name: h.name,
  subtitle: h.subtitle,
  color: h.color,
}));

export class StumbleCharacterView implements GameCharacterView {
  readonly id = 'stumble-guys-3d';
  private handle: { update: (ctx: CharacterPickerContext) => void; unmount: () => void } | null = null;

  getRoster(): ReadonlyArray<CharacterOption> {
    return ITEMS;
  }

  mount(container: HTMLElement, ctx: CharacterPickerContext): void {
    this.unmount();
    this.handle = mountStandardCharacterPicker(container, ctx, {
      selectedTitle: 'Superhero Terpilih',
      pickerTitle: 'Pilih Superhero (1 Karakter per Pemain)',
      emptyNoun: 'superhero',
      items: ITEMS,
      renderCardVisual: (item) => {
        const hero = STUMBLE_CHARACTERS.find((h) => h.id === item.id) ?? STUMBLE_CHARACTERS[0];
        return renderSuperheroSvg(hero, 46);
      },
      renderPreviewVisual: (item) => {
        const hero = STUMBLE_CHARACTERS.find((h) => h.id === item.id) ?? STUMBLE_CHARACTERS[0];
        return renderSuperheroSvg(hero, 54);
      },
    });
  }

  update(ctx: CharacterPickerContext): void {
    this.handle?.update(ctx);
  }

  unmount(): void {
    this.handle?.unmount();
    this.handle = null;
  }
}
