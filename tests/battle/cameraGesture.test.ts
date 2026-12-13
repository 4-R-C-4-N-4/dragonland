import { describe, expect, it } from 'vitest';
import { coverCamera, fitCamera, screenToWorld, worldToScreen, zoomAt } from '../../src/battle/camera';
import { CameraGesture } from '../../src/battle/cameraGesture';

// The real field projects to 1600×450; a portrait phone leaves a strip about 390×290.
const phone = { fieldW: 1600, fieldH: 450, viewportW: 390, viewportH: 290, minZoom: 0.3, maxZoom: 3 };

describe('phone camera framing', () => {
  it('fills the strip height and starts on the player edge instead of shrinking the field', () => {
    const cam = coverCamera(phone);
    expect(cam.zoom).toBeCloseTo(290 / 450, 6);
    expect(cam.zoom).toBeGreaterThan(fitCamera(phone).zoom * 2);
    const [left] = worldToScreen(0, 0, cam, phone.viewportW, phone.viewportH);
    expect(left).toBeCloseTo(0, 6);
    // The field keeps its shape: it is far wider than the screen, so there is room to pan.
    expect(phone.fieldW * cam.zoom).toBeGreaterThan(phone.viewportW * 2.5);
  });

  it('never zooms past 1:1 on a tall screen', () => {
    expect(coverCamera({ ...phone, viewportW: 768, viewportH: 650 }).zoom).toBe(1);
  });

  it('zooms around an anchor point and stays inside the field', () => {
    const cam = coverCamera(phone);
    const anchor: [number, number] = [200, 140];
    const before = screenToWorld(anchor[0], anchor[1], cam, phone.viewportW, phone.viewportH);
    const zoomed = zoomAt(cam, cam.zoom * 1.5, anchor[0], anchor[1], phone);
    const after = screenToWorld(anchor[0], anchor[1], zoomed, phone.viewportW, phone.viewportH);
    expect(after[0]).toBeCloseTo(before[0], 6);
    expect(after[1]).toBeCloseTo(before[1], 6);
    const out = zoomAt(cam, 0.01, 0, 0, phone);
    expect(out.zoom).toBe(0.3);
    expect(out.x).toBeGreaterThanOrEqual(390 / 2 / 0.3);
    expect(out.x).toBeLessThanOrEqual(1600 - 390 / 2 / 0.3);
  });
});

describe('camera gesture', () => {
  it('pans with one finger, clamped to the field edges', () => {
    const g = new CameraGesture();
    const cam = coverCamera(phone);
    g.down(1, 300, 150, cam);
    const moved = g.move(1, 100, 150, phone)!;
    expect(moved.x).toBeCloseTo(cam.x + 200 / cam.zoom, 6);
    expect(moved.zoom).toBe(cam.zoom);
    const far = g.move(1, -10000, 150, phone)!;
    const [right] = worldToScreen(1600, 0, far, phone.viewportW, phone.viewportH);
    expect(right).toBeCloseTo(phone.viewportW, 6);
    expect(g.move(2, 0, 0, phone)).toBeNull();
  });

  it('pinches around the fingers midpoint and hands back to one finger without a jump', () => {
    const g = new CameraGesture();
    let cam = { ...coverCamera(phone), x: 800 };
    g.down(1, 150, 145, cam);
    g.down(2, 250, 145, cam);
    const mid = screenToWorld(200, 145, cam, phone.viewportW, phone.viewportH);
    cam = g.move(2, 350, 145, phone)!; // fingers 100 → 200 apart, midpoint moves to 250
    expect(cam.zoom).toBeCloseTo(coverCamera(phone).zoom * 2, 6);
    const [mx, my] = worldToScreen(mid[0], mid[1], cam, phone.viewportW, phone.viewportH);
    expect(mx).toBeCloseTo(250, 6);
    expect(my).toBeCloseTo(145, 6);
    g.up(2, cam);
    expect(g.active).toBe(true);
    const still = g.move(1, 150, 145, phone)!;
    expect(still.x).toBeCloseTo(cam.x, 6);
    expect(still.zoom).toBeCloseTo(cam.zoom, 6);
    g.up(1, still);
    expect(g.active).toBe(false);
  });

  it('ignores a third finger and resets cleanly', () => {
    const g = new CameraGesture();
    const cam = coverCamera(phone);
    g.down(1, 10, 10, cam); g.down(2, 20, 10, cam); g.down(3, 30, 10, cam);
    expect(g.move(3, 300, 10, phone)).toBeNull();
    g.reset();
    expect(g.active).toBe(false);
    expect(g.move(1, 50, 10, phone)).toBeNull();
  });
});
