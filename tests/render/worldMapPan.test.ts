import { describe, expect, it } from 'vitest';
import { buildWorldData, createWar, rawWorldData } from '../../src/world';
import { worldMapNaturalWidth, worldMapPositions } from '../../src/render/worldMap';
import { MapPan, TAP_SLOP, centerMapPan, clampMapPan } from '../../src/ui/world/mapPan';

const war = createWar(buildWorldData(rawWorldData), { seed: 17, heroId: 'paladin', heroName: 'Ivy' });

describe('phone world map shape', () => {
  it('draws a phone-height map wide enough to keep the authored layout from squashing', () => {
    const height = 396;
    const width = worldMapNaturalWidth(war, height);
    expect(width).toBeGreaterThan(390);
    const xs = war.nodes.map(n => n.x), ys = war.nodes.map(n => n.y);
    const authored = (Math.max(...xs) - Math.min(...xs)) / (Math.max(...ys) - Math.min(...ys));
    const drawn = [...worldMapPositions(war, width, height).values()];
    const dx = Math.max(...drawn.map(p => p.x)) - Math.min(...drawn.map(p => p.x));
    const dy = Math.max(...drawn.map(p => p.y)) - Math.min(...drawn.map(p => p.y));
    expect(dx / dy).toBeCloseTo(authored, 1);
  });
});

describe('map pan', () => {
  it('clamps to the drawn map and centres a place where the edges allow', () => {
    expect(clampMapPan(50, 390, 620)).toBe(0);
    expect(clampMapPan(-1000, 390, 620)).toBe(-230);
    expect(clampMapPan(-40, 390, 390)).toBe(0); // nothing to pan on a wide screen
    expect(centerMapPan(400, 390, 620)).toBe(-205);
    expect(centerMapPan(20, 390, 620)).toBe(0);
  });

  it('treats a small wobble as a tap and a real drag as a pan', () => {
    const pan = new MapPan();
    pan.down(1, 200);
    expect(pan.move(1, 200 - (TAP_SLOP - 1), 390, 620)).toBe(false);
    expect(pan.dragged).toBe(false);
    expect(pan.move(1, 120, 390, 620)).toBe(true);
    expect(pan.x).toBe(-80);
    expect(pan.dragged).toBe(true);
    expect(pan.move(2, 0, 390, 620)).toBe(false); // another pointer is not this drag
    pan.up(1);
    expect(pan.move(1, 0, 390, 620)).toBe(false);
    expect(pan.dragged).toBe(true); // the tap that ends this drag is ignored
    pan.down(1, 0);
    expect(pan.dragged).toBe(false);
  });
});
