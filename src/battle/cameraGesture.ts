// Touch and mouse camera gestures in pure math: one pointer pans, two pointers pinch-zoom
// around their midpoint and pan with it. Positions are viewport-relative (the field strip).
import { clampCamera, clampZoom, screenToWorld, type Camera, type CameraClampOpts } from './camera';

interface Point { x: number; y: number }

export class CameraGesture {
  private points = new Map<number, Point>();
  private startCam: Camera | null = null;
  private startPoints: Point[] = [];

  get active(): boolean {
    return this.points.size > 0;
  }

  /** A pointer went down on the field. Each change in finger count restarts from the current camera. */
  down(id: number, x: number, y: number, cam: Camera): void {
    if (this.points.size >= 2) return; // a third finger is ignored
    this.points.set(id, { x, y });
    this.rebase(cam);
  }

  /** Returns the new camera, or null when this pointer is not part of the gesture. */
  move(id: number, x: number, y: number, opts: CameraClampOpts): Camera | null {
    if (!this.points.has(id) || !this.startCam) return null;
    this.points.set(id, { x, y });
    const now = [...this.points.values()];
    const start = this.startCam;
    if (now.length === 1) {
      const dx = (now[0]!.x - this.startPoints[0]!.x) / start.zoom;
      const dy = (now[0]!.y - this.startPoints[0]!.y) / start.zoom;
      return clampCamera({ x: start.x - dx, y: start.y - dy, zoom: start.zoom }, opts);
    }
    const [a0, b0] = this.startPoints as [Point, Point];
    const [a1, b1] = now as [Point, Point];
    const d0 = Math.max(1, Math.hypot(b0.x - a0.x, b0.y - a0.y));
    const d1 = Math.max(1, Math.hypot(b1.x - a1.x, b1.y - a1.y));
    const m0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 };
    const m1 = { x: (a1.x + b1.x) / 2, y: (a1.y + b1.y) / 2 };
    const zoom = clampZoom(start.zoom * (d1 / d0), opts);
    // The field point that was under the starting midpoint follows the fingers' midpoint.
    const [wx, wy] = screenToWorld(m0.x, m0.y, start, opts.viewportW, opts.viewportH);
    return clampCamera({ x: wx - (m1.x - opts.viewportW / 2) / zoom, y: wy - (m1.y - opts.viewportH / 2) / zoom, zoom }, opts);
  }

  /** A pointer lifted or was cancelled; the remaining finger (if any) keeps panning smoothly. */
  up(id: number, cam: Camera): void {
    if (!this.points.delete(id)) return;
    if (this.points.size) this.rebase(cam);
    else this.reset();
  }

  reset(): void {
    this.points.clear();
    this.startCam = null;
    this.startPoints = [];
  }

  private rebase(cam: Camera): void {
    this.startCam = { ...cam };
    this.startPoints = [...this.points.values()].map((p) => ({ ...p }));
  }
}
