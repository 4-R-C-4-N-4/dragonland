// Sideways panning for the world map on a phone: the map is drawn at its own shape, wider than
// the screen, and slides left and right under the finger. Pure state, so it tests without a DOM.

/** Movement under this many pixels is still a tap on a place or a banner. */
export const TAP_SLOP = 8;

export function clampMapPan(x: number, viewW: number, drawW: number): number {
  return Math.min(0, Math.max(Math.min(0, viewW - drawW), x));
}

/** Pan that puts drawn x `focusX` in the middle of the screen, as far as the edges allow. */
export function centerMapPan(focusX: number, viewW: number, drawW: number): number {
  return clampMapPan(viewW / 2 - focusX, viewW, drawW);
}

export class MapPan {
  x = 0;
  /** True from the moment a press moves past the tap slop until the next press. */
  dragged = false;
  private start: { pointer: number; clientX: number; panX: number } | null = null;

  down(pointer: number, clientX: number): void {
    this.dragged = false;
    this.start = { pointer, clientX, panX: this.x };
  }

  /** Returns true when the pan changed. */
  move(pointer: number, clientX: number, viewW: number, drawW: number): boolean {
    if (!this.start || this.start.pointer !== pointer) return false;
    const dx = clientX - this.start.clientX;
    if (!this.dragged && Math.abs(dx) < TAP_SLOP) return false;
    this.dragged = true;
    const next = clampMapPan(this.start.panX + dx, viewW, drawW);
    if (next === this.x) return false;
    this.x = next;
    return true;
  }

  up(pointer?: number): void {
    if (pointer === undefined || this.start?.pointer === pointer) this.start = null;
  }
}
