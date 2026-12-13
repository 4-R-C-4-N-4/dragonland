import { describe, expect, it } from 'vitest';
import { getHudLayout, NARROW_HUD_WIDTH, type HudRect } from '../../src/battle/hudLayout';

const contains = (outer: HudRect, r: HudRect) => r.x >= outer.x && r.y >= outer.y && r.x + r.width <= outer.x + outer.width && r.y + r.height <= outer.y + outer.height;
const intersects = (a: HudRect, b: HudRect) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe('phone HUD layout', () => {
  for (const [width, height] of [[320, 640], [360, 720], [390, 664], [430, 830], [768, 1024], [799, 700]]) {
    it(`fits every control on screen without overlap at ${width}×${height}`, () => {
      const layout = getHudLayout(width!, height!);
      expect(layout.narrow).toBe(true);
      expect(layout.compact).toBe(true);
      const screen = { x: 0, y: 0, width: width!, height: height! };
      const displays = [...layout.generals, layout.timer, layout.detail, layout.orderHeading, layout.approachHeading];
      const hits = [...layout.cards, ...Object.values(layout.buttons)];
      for (const r of [...displays, ...hits]) expect(contains(screen, r)).toBe(true);
      for (const r of [...hits, layout.detail, layout.orderHeading, layout.approachHeading]) expect(contains(layout.bottomBand, r)).toBe(true);
      const all = [...displays, ...hits];
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(intersects(all[i]!, all[j]!)).toBe(false);
      for (const r of hits) expect(r.height).toBeGreaterThanOrEqual(40);
      // Labels such as "Fall Back", "Near Flank" and "Recharge MP" need room to stay readable.
      for (const key of ['advance', 'hold', 'fallBack', 'direct', 'farFlank', 'nearFlank', 'special'] as const) expect(layout.buttons[key].width).toBeGreaterThanOrEqual(68);
      for (const g of layout.generals) expect(g.width).toBeGreaterThanOrEqual(100);
      // Leave at least a third of the screen for the battlefield itself.
      expect(height! - 68 - layout.bottomBand.height).toBeGreaterThanOrEqual(height! / 3);
    });
  }

  it('lays orders and approaches out as rows of three with the squads in a 2×2 grid', () => {
    const { buttons: b, cards } = getHudLayout(390, 664);
    expect(b.advance.y).toBe(b.fallBack.y);
    expect(b.direct.y).toBe(b.nearFlank.y);
    expect(b.direct.y).toBeGreaterThan(b.advance.y);
    expect([b.all.y, b.pause.y, b.speed.y, b.quit.y]).toEqual([b.special.y, b.special.y, b.special.y, b.special.y]);
    expect(cards[0]!.y).toBe(cards[1]!.y);
    expect(cards[2]!.y).toBeGreaterThan(cards[0]!.y);
    expect(cards[2]!.x).toBe(cards[0]!.x);
  });

  it('keeps the desktop layouts unchanged at and above the phone width', () => {
    expect(getHudLayout(NARROW_HUD_WIDTH, 600).narrow).toBe(false);
    expect(getHudLayout(NARROW_HUD_WIDTH, 600).buttons.quit).toMatchObject({ x: NARROW_HUD_WIDTH - 218, width: 96 });
    expect(getHudLayout(1280, 800).bottomBand.height).toBe(256);
  });
});
