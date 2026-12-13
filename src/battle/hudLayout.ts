/** Screen-space geometry only. No renderer or simulation state is needed. */
export interface HudRect { x: number; y: number; width: number; height: number }
export type HudButton = 'all' | 'advance' | 'hold' | 'fallBack' | 'direct' | 'farFlank' | 'nearFlank' | 'pause' | 'speed' | 'special' | 'quit';
export interface HudLayout {
  compact: boolean;
  /** Phone-width layout: stacked rows sized to the screen, no keyboard hints. */
  narrow: boolean;
  bottomBand: HudRect;
  generals: [HudRect, HudRect];
  timer: HudRect;
  cards: HudRect[];
  detail: HudRect;
  orderHeading: HudRect;
  approachHeading: HudRect;
  buttons: Record<HudButton, HudRect>;
}

/** Below this width the HUD stacks into phone rows and the camera fills the field's height. */
export const NARROW_HUD_WIDTH = 800;

/** Four deployment slots. Widths under 800 get the phone layout (tested down to 320 wide). */
export function getHudLayout(width: number, height: number): HudLayout {
  if (width < NARROW_HUD_WIDTH) return getNarrowHudLayout(width, height);
  const compact = width < 1100;
  const bandHeight = compact ? 230 : 256;
  const y = height - bandHeight;
  const rect = (x: number, top: number, w: number, h = 40): HudRect => ({ x, y: top, width: w, height: h });
  const controlY = y + (compact ? 176 : 202);
  const cardWidth = compact ? (width - 108) / 4 : 146;
  return {
    compact,
    narrow: false,
    bottomBand: rect(0, y, width, bandHeight),
    generals: [rect(14, 6, 260, 60), rect(width - 274, 6, 260, 60)],
    timer: rect(width / 2 - 90, 6, 180, 54),
    cards: Array.from({ length: 4 }, (_, i) => rect(10 + i * (cardWidth + 8), y + 8, cardWidth, compact ? 54 : 108)),
    detail: rect(10, y + (compact ? 70 : 124), width - (compact ? 20 : 270), 44),
    orderHeading: rect(10, controlY - 22, 250, 18),
    approachHeading: rect(280, controlY - 22, 268, 18),
    buttons: {
      all: rect(width - 66, y + 8, 56),
      advance: rect(10, controlY, 84), hold: rect(102, controlY, 66), fallBack: rect(176, controlY, 84),
      direct: rect(280, controlY, 84), farFlank: rect(372, controlY, 84), nearFlank: rect(464, controlY, 84),
      pause: rect(width - 146, y + (compact ? 120 : 124), 72),
      speed: rect(width - 66, y + (compact ? 120 : 124), 56),
      quit: rect(width - 218, controlY, 96),
      special: rect(width - 110, controlY, 100),
    },
  };
}

/**
 * Phone rows, top to bottom: squad cards in a 2×2 grid, the selection detail, the three orders,
 * the three approaches, then All / Pause / speed / Quit / Special. Every hit target stays 40px tall.
 */
function getNarrowHudLayout(width: number, height: number): HudLayout {
  const pad = 8, gap = 6, row = 40, cardH = 50, detailH = 38, labelW = 62;
  const bandHeight = pad + cardH * 2 + gap + gap + detailH + (gap + row) * 3 + pad;
  const y = height - bandHeight;
  const rect = (x: number, top: number, w: number, h = row): HudRect => ({ x, y: top, width: w, height: h });
  const inner = width - pad * 2;
  const timerW = 76;
  const generalW = (inner - timerW - gap * 2) / 2;
  const cardW = (inner - gap) / 2;
  const cardsY = y + pad;
  const detailY = cardsY + cardH * 2 + gap * 2;
  const orderY = detailY + detailH + gap;
  const approachY = orderY + row + gap;
  const controlY = approachY + row + gap;
  const third = (inner - labelW - gap * 3) / 3;
  const rowButtons = (top: number): [HudRect, HudRect, HudRect] => [0, 1, 2].map((i) => rect(pad + labelW + gap + i * (third + gap), top, third)) as [HudRect, HudRect, HudRect];
  const [advance, hold, fallBack] = rowButtons(orderY);
  const [direct, farFlank, nearFlank] = rowButtons(approachY);
  // Fixed widths for the short labels; Special takes what is left.
  const allW = 46, pauseW = 64, speedW = 44, quitW = 56;
  const specialW = inner - allW - pauseW - speedW - quitW - gap * 4;
  let x = pad;
  const next = (w: number): HudRect => { const r = rect(x, controlY, w); x += w + gap; return r; };
  const all = next(allW), pause = next(pauseW), speed = next(speedW), quit = next(quitW), special = next(specialW);
  return {
    compact: true,
    narrow: true,
    bottomBand: rect(0, y, width, bandHeight),
    generals: [rect(pad, 6, generalW, 60), rect(width - pad - generalW, 6, generalW, 60)],
    timer: rect(width / 2 - timerW / 2, 6, timerW, 54),
    cards: Array.from({ length: 4 }, (_, i) => rect(pad + (i % 2) * (cardW + gap), cardsY + Math.floor(i / 2) * (cardH + gap), cardW, cardH)),
    detail: rect(pad, detailY, inner, detailH),
    orderHeading: rect(pad, orderY + 11, labelW, 18),
    approachHeading: rect(pad, approachY + 11, labelW, 18),
    buttons: { all, advance, hold, fallBack, direct, farFlank, nearFlank, pause, speed, quit, special },
  };
}
